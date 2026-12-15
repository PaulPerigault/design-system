//! Contrôle d'origine (OWASP, CSRF Prevention Cheat Sheet) : l'origine configurée, sinon
//! `Sec-Fetch-Site: same-origin` quand `Origin` est absent ou `null`. Jamais `*`.

pub fn origin_allowed(origin: Option<&str>, allowed: &str) -> bool {
    !allowed.is_empty() && origin == Some(allowed)
}

/// `origin` : en-tête `Origin` ; `fetch_site` : en-tête `Sec-Fetch-Site`.
pub fn request_allowed(origin: Option<&str>, fetch_site: Option<&str>, allowed: &str) -> bool {
    match origin {
        None | Some("null") => fetch_site == Some("same-origin"),
        Some(_) => origin_allowed(origin, allowed),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const SITE: &str = "https://a.fr";

    #[test]
    fn exact_match_only() {
        assert!(origin_allowed(Some(SITE), SITE));
        assert!(!origin_allowed(Some("https://a.fr.evil.io"), SITE));
        assert!(!origin_allowed(None, SITE));
        assert!(!origin_allowed(Some("*"), "*x"));
        assert!(!origin_allowed(Some(""), ""));
    }

    #[test]
    fn falls_back_to_fetch_metadata_when_origin_is_missing_or_null() {
        assert!(request_allowed(None, Some("same-origin"), SITE));
        assert!(request_allowed(Some("null"), Some("same-origin"), SITE));
        assert!(!request_allowed(None, Some("cross-site"), SITE));
        assert!(!request_allowed(Some("null"), None, SITE));
        assert!(!request_allowed(
            Some("https://evil.io"),
            Some("same-origin"),
            SITE
        ));
        assert!(request_allowed(Some(SITE), None, SITE));
    }
}
