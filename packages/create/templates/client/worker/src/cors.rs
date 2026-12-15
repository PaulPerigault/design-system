//! Origine autorisée : égalité stricte avec une seule valeur configurée, jamais `*`.

pub fn origin_allowed(origin: Option<&str>, allowed: &str) -> bool {
    !allowed.is_empty() && origin == Some(allowed)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exact_match_only() {
        assert!(origin_allowed(Some("https://a.fr"), "https://a.fr"));
        assert!(!origin_allowed(
            Some("https://a.fr.evil.io"),
            "https://a.fr"
        ));
        assert!(!origin_allowed(None, "https://a.fr"));
        assert!(!origin_allowed(Some("*"), "*x"));
        assert!(!origin_allowed(Some(""), ""));
    }
}
