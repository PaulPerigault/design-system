//! Entrée du Worker (wasm32). Ne journalise ni le courriel ni le message.
use worker::*;

use crate::cors::request_allowed;
use crate::mail::resend_payload;
use crate::validate::{parse, Rejected};

const BODY_MAX: usize = 16 * 1024;
const SEE_OTHER: u16 = 303;
const RESEND_URL: &str = "https://api.resend.com/emails";

fn var(env: &Env, name: &str) -> String {
    env.var(name).map(|v| v.to_string()).unwrap_or_default()
}

fn to_page(env: &Env, path: &str) -> Result<Response> {
    let url = Url::parse(&format!("{}{path}", var(env, "SITE_URL")))?;
    Response::redirect_with_status(url, SEE_OTHER)
}

async fn send(env: &Env, payload: String) -> Result<bool> {
    let key = env.secret("RESEND_API_KEY")?.to_string();
    let headers = Headers::new();
    headers.set("Authorization", &format!("Bearer {key}"))?;
    headers.set("Content-Type", "application/json")?;
    let mut init = RequestInit::new();
    init.with_method(Method::Post)
        .with_headers(headers)
        .with_body(Some(payload.into()));
    let response = Fetch::Request(Request::new_with_init(RESEND_URL, &init)?)
        .send()
        .await?;
    let status = response.status_code();
    if status >= 300 {
        // Code HTTP seul : jamais d'adresse ni de message dans les journaux.
        console_error!("resend a répondu {status}");
    }
    Ok(status < 300)
}

const FORM_TYPE: &str = "application/x-www-form-urlencoded";

fn header(req: &Request, name: &str) -> Option<String> {
    req.headers().get(name).ok().flatten()
}

/// Origine, type et taille annoncée : contrôlés avant de lire le corps.
fn acceptable(req: &Request, env: &Env) -> bool {
    let allowed = var(env, "ALLOWED_ORIGIN");
    let sent = header(req, "Origin");
    let origin_ok = request_allowed(
        sent.as_deref(),
        header(req, "Sec-Fetch-Site").as_deref(),
        &allowed,
    );
    let typed = header(req, "Content-Type").is_some_and(|t| t.starts_with(FORM_TYPE));
    let small = header(req, "Content-Length")
        .and_then(|n| n.parse::<usize>().ok())
        .is_none_or(|n| n <= BODY_MAX);
    origin_ok && typed && small
}

async fn contact(mut req: Request, env: &Env) -> Result<Response> {
    if !acceptable(&req, env) {
        return to_page(env, "/contact/erreur/");
    }
    let body = req.text().await?;
    if body.len() > BODY_MAX {
        return to_page(env, "/contact/erreur/");
    }
    match parse(&body) {
        Err(Rejected::Honeypot) => to_page(env, "/contact/merci/"),
        Err(Rejected::Fields(_)) => to_page(env, "/contact/erreur/"),
        Ok(c) => {
            let payload = resend_payload(&c, &var(env, "MAIL_FROM"), &var(env, "MAIL_TO"));
            let page = if send(env, payload).await.unwrap_or(false) {
                "merci"
            } else {
                "erreur"
            };
            to_page(env, &format!("/contact/{page}/"))
        }
    }
}

#[event(fetch)]
async fn fetch(req: Request, env: Env, _ctx: Context) -> Result<Response> {
    match (req.method(), req.path().as_str()) {
        (Method::Post, "/api/contact") => contact(req, &env).await,
        (_, "/api/contact") => Response::error("méthode non permise", 405),
        _ => Response::error("introuvable", 404),
    }
}
