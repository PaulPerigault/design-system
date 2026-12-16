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

/// En-têtes de la requête qui comptent pour le contrôle avant lecture du corps.
pub struct Sent<'a> {
    pub origin: Option<&'a str>,
    pub fetch_site: Option<&'a str>,
    pub content_type: Option<&'a str>,
    pub content_length: Option<&'a str>,
}

const FORM_TYPE: &str = "application/x-www-form-urlencoded";

/// Origine, type et taille annoncée. Une taille absente passe (le corps est mesuré ensuite) ;
/// une taille illisible ou trop grande est refusée.
pub fn acceptable(sent: &Sent, allowed: &str, body_max: usize) -> bool {
    let typed = sent.content_type.is_some_and(|t| t.starts_with(FORM_TYPE));
    let small = sent
        .content_length
        .is_none_or(|n| n.trim().parse::<usize>().is_ok_and(|n| n <= body_max));
    typed && small && request_allowed(sent.origin, sent.fetch_site, allowed)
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

    fn sent<'a>(length: Option<&'a str>, kind: Option<&'a str>) -> Sent<'a> {
        Sent {
            origin: Some(SITE),
            fetch_site: None,
            content_type: kind,
            content_length: length,
        }
    }

    const FORM: Option<&str> = Some("application/x-www-form-urlencoded; charset=UTF-8");

    #[test]
    fn accepts_a_small_form_from_the_site() {
        assert!(acceptable(&sent(Some("120"), FORM), SITE, 1024));
        assert!(acceptable(&sent(None, FORM), SITE, 1024));
    }

    #[test]
    fn refuses_a_wrong_or_missing_content_type() {
        assert!(!acceptable(
            &sent(Some("1"), Some("application/json")),
            SITE,
            1024
        ));
        assert!(!acceptable(&sent(Some("1"), None), SITE, 1024));
        assert!(!acceptable(
            &sent(Some("1"), Some("multipart/form-data")),
            SITE,
            1024
        ));
    }

    #[test]
    fn refuses_a_too_big_or_unreadable_length() {
        assert!(acceptable(&sent(Some("1024"), FORM), SITE, 1024));
        assert!(!acceptable(&sent(Some("1025"), FORM), SITE, 1024));
        assert!(!acceptable(&sent(Some("abc"), FORM), SITE, 1024));
        assert!(!acceptable(&sent(Some("-1"), FORM), SITE, 1024));
    }

    #[test]
    fn refuses_a_foreign_origin_even_with_a_good_form() {
        let mut foreign = sent(Some("1"), FORM);
        foreign.origin = Some("https://evil.io");
        assert!(!acceptable(&foreign, SITE, 1024));
    }
}
