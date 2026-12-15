//! Entrée du Worker (wasm32). Ne journalise ni le courriel ni le message.
use worker::*;

use crate::cors::origin_allowed;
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
    Ok(response.status_code() < 300)
}

async fn contact(mut req: Request, env: &Env) -> Result<Response> {
    let origin = req.headers().get("Origin")?;
    if !origin_allowed(origin.as_deref(), &var(env, "ALLOWED_ORIGIN")) {
        return Response::error("origine refusée", 403);
    }
    let body = req.text().await?;
    if body.len() > BODY_MAX {
        return Response::error("corps trop grand", 413);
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
