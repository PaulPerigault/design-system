//! Turnstile côté serveur : corps de la requête `siteverify` et lecture de la réponse.
//! Sert seulement si le widget est ajouté à la page (il demande du JavaScript : le site
//! reste sans JavaScript tant que `TURNSTILE_SECRET` n'est pas défini).
//! https://developers.cloudflare.com/turnstile/get-started/server-side-validation/

pub const SITEVERIFY_URL: &str = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/// Corps `application/x-www-form-urlencoded` ; `ip` (facultative) renforce le contrôle.
pub fn request_body(secret: &str, token: &str, ip: Option<&str>) -> String {
    let mut form = form_urlencoded::Serializer::new(String::new());
    form.append_pair("secret", secret)
        .append_pair("response", token);
    if let Some(ip) = ip {
        form.append_pair("remoteip", ip);
    }
    form.finish()
}

/// `true` seulement pour `{"success": true}` ; tout le reste (JSON invalide inclus) refuse.
pub fn is_success(response: &str) -> bool {
    serde_json::from_str::<serde_json::Value>(response)
        .ok()
        .and_then(|value| value["success"].as_bool())
        .unwrap_or(false)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn body_is_form_encoded_with_optional_ip() {
        assert_eq!(request_body("s", "t", None), "secret=s&response=t");
        assert_eq!(
            request_body("s&x", "a b", Some("1.2.3.4")),
            "secret=s%26x&response=a+b&remoteip=1.2.3.4"
        );
    }

    #[test]
    fn only_explicit_success_passes() {
        assert!(is_success(r#"{"success":true}"#));
        assert!(!is_success(
            r#"{"success":false,"error-codes":["timeout-or-duplicate"]}"#
        ));
        assert!(!is_success(r#"{"success":"true"}"#));
        assert!(!is_success("<html>502</html>"));
        assert!(!is_success(""));
    }
}
