//! Entrée du Worker (wasm32). Ne journalise ni le courriel ni le message.
use std::cell::RefCell;

use worker::*;

use crate::cors::{self, Sent};
use crate::mail::resend_payload;
use crate::newsletter::as_contact_body;
use crate::pipeline::{process, Limiter, Mailer, NoCheck, Verdict, Verifier};
use crate::turnstile;
use crate::validate::Contact;
use crate::window::Window;

const BODY_MAX: usize = 16 * 1024;
const SEE_OTHER: u16 = 303;
const RESEND_URL: &str = "https://api.resend.com/emails";
const FORM_TYPE: &str = "application/x-www-form-urlencoded";
const LIMITER_BINDING: &str = "CONTACT_LIMITER";
const FALLBACK_LIMIT: u32 = 5;
const FALLBACK_SECONDS: u64 = 60;
const MILLIS: u64 = 1000;

thread_local! {
    static FALLBACK: RefCell<Window> = RefCell::new(Window::new(FALLBACK_LIMIT, FALLBACK_SECONDS));
}

fn var(env: &Env, name: &str) -> String {
    env.var(name).map(|v| v.to_string()).unwrap_or_default()
}

fn header(req: &Request, name: &str) -> Option<String> {
    req.headers().get(name).ok().flatten()
}

fn to_page(env: &Env, path: &str) -> Result<Response> {
    let url = Url::parse(&format!("{}{path}", var(env, "SITE_URL")))?;
    Response::redirect_with_status(url, SEE_OTHER)
}

async fn post_form(url: &str, headers: Headers, body: String) -> Result<Response> {
    let mut init = RequestInit::new();
    init.with_method(Method::Post)
        .with_headers(headers)
        .with_body(Some(body.into()));
    Fetch::Request(Request::new_with_init(url, &init)?)
        .send()
        .await
}

/// Binding de débit de Cloudflare ; sans lui (ou en cas d'erreur), compteur par instance.
struct CfLimiter<'a>(&'a Env);

impl Limiter for CfLimiter<'_> {
    async fn allow(&self, key: &str) -> bool {
        if let Ok(limiter) = self.0.rate_limiter(LIMITER_BINDING) {
            if let Ok(outcome) = limiter.limit(key.to_string()).await {
                return outcome.success;
            }
        }
        let now = Date::now().as_millis() / MILLIS;
        FALLBACK.with(|window| {
            let mut window = window.borrow_mut();
            window.sweep(now);
            window.hit(key, now)
        })
    }
}

/// Courriel par Resend. Remplacer cette structure pour changer de fournisseur.
struct ResendMailer<'a>(&'a Env);

impl Mailer for ResendMailer<'_> {
    async fn send(&self, contact: &Contact) -> bool {
        let env = self.0;
        let Ok(key) = env.secret("RESEND_API_KEY") else {
            return false;
        };
        let payload = resend_payload(contact, &var(env, "MAIL_FROM"), &var(env, "MAIL_TO"));
        let headers = Headers::new();
        let set = headers
            .set("Authorization", &format!("Bearer {key}"))
            .is_ok()
            && headers.set("Content-Type", "application/json").is_ok();
        let Some(status) = (if set {
            post_form(RESEND_URL, headers, payload).await.ok()
        } else {
            None
        })
        .map(|response| response.status_code()) else {
            return false;
        };
        if status >= 300 {
            // Code HTTP seul : jamais d'adresse ni de message dans les journaux.
            console_error!("resend a répondu {status}");
        }
        status < 300
    }
}

/// Turnstile : actif seulement quand le secret `TURNSTILE_SECRET` existe.
struct SiteVerify {
    secret: String,
    ip: String,
}

impl Verifier for SiteVerify {
    async fn verify(&self, token: Option<&str>) -> bool {
        let Some(token) = token else {
            return false;
        };
        let ip = (!self.ip.is_empty()).then_some(self.ip.as_str());
        let body = turnstile::request_body(&self.secret, token, ip);
        let headers = Headers::new();
        if headers.set("Content-Type", FORM_TYPE).is_err() {
            return false;
        }
        match post_form(turnstile::SITEVERIFY_URL, headers, body).await {
            Ok(mut response) => response
                .text()
                .await
                .is_ok_and(|t| turnstile::is_success(&t)),
            Err(_) => false,
        }
    }
}

/// Origine, type et taille annoncée : contrôlés avant de lire le corps.
fn acceptable(req: &Request, env: &Env) -> bool {
    let (origin, fetch_site) = (header(req, "Origin"), header(req, "Sec-Fetch-Site"));
    let (kind, length) = (header(req, "Content-Type"), header(req, "Content-Length"));
    let sent = Sent {
        origin: origin.as_deref(),
        fetch_site: fetch_site.as_deref(),
        content_type: kind.as_deref(),
        content_length: length.as_deref(),
    };
    cors::acceptable(&sent, &var(env, "ALLOWED_ORIGIN"), BODY_MAX)
}

/// Formulaire traité : le contact ou l'inscription à la lettre (mêmes contrôles, autres pages).
#[derive(Clone, Copy)]
enum Kind {
    Contact,
    Newsletter,
}

impl Kind {
    fn base(self) -> &'static str {
        match self {
            Kind::Contact => "/contact",
            Kind::Newsletter => "/newsletter",
        }
    }
}

async fn contact(mut req: Request, env: &Env, kind: Kind) -> Result<Response> {
    let base = kind.base();
    if !acceptable(&req, env) {
        return to_page(env, &format!("{base}/erreur/"));
    }
    let key = header(&req, "CF-Connecting-IP").unwrap_or_default();
    let raw = req.text().await?;
    if raw.len() > BODY_MAX {
        return to_page(env, &format!("{base}/erreur/"));
    }
    let body = match kind {
        Kind::Contact => raw,
        Kind::Newsletter => as_contact_body(&raw),
    };
    let (limiter, mailer) = (CfLimiter(env), ResendMailer(env));
    // Turnstile ne protège que le contact : le formulaire de lettre n'a pas de place pour le widget.
    let secret = match kind {
        Kind::Contact => env.secret("TURNSTILE_SECRET").ok(),
        Kind::Newsletter => None,
    };
    let verdict = match secret {
        Some(secret) => {
            let verifier = SiteVerify {
                secret: secret.to_string(),
                ip: key.clone(),
            };
            process(&body, &key, (&limiter, &verifier, &mailer)).await
        }
        None => process(&body, &key, (&limiter, &NoCheck, &mailer)).await,
    };
    match verdict {
        Verdict::Thanks => to_page(env, &format!("{base}/merci/")),
        Verdict::Failure(reason) => {
            // Un mot, jamais une donnée du visiteur.
            console_log!("refus ({base}) : {}", reason.code());
            to_page(env, &format!("{base}/erreur/"))
        }
        Verdict::TooMany => {
            console_log!("refus ({base}) : débit");
            to_page(env, &format!("{base}/erreur/"))
        }
    }
}

#[event(fetch)]
async fn fetch(req: Request, env: Env, _ctx: Context) -> Result<Response> {
    match (req.method(), req.path().as_str()) {
        (Method::Post, "/api/contact") => contact(req, &env, Kind::Contact).await,
        (Method::Post, "/api/newsletter") => contact(req, &env, Kind::Newsletter).await,
        (_, "/api/contact" | "/api/newsletter") => Response::error("méthode non permise", 405),
        _ => Response::error("introuvable", 404),
    }
}
