//! Inscription à la lettre d'information : le formulaire n'a qu'un champ utile (`email`).
//! Il est converti en formulaire de contact pour passer par la même chaîne (débit, piège,
//! validation, jeton, courriel au propriétaire) : aucune règle n'est écrite deux fois.
use crate::pipeline::TURNSTILE_FIELD;
use crate::validate::field_value;

const NAME: &str = "Inscription à la lettre d'information";
const MESSAGE: &str = "Demande d'inscription à la lettre d'information, depuis le site.";
const HONEYPOT: &str = "website";

/// Corps `application/x-www-form-urlencoded` équivalent à un message de contact.
pub fn as_contact_body(form: &str) -> String {
    let mut out = form_urlencoded::Serializer::new(String::new());
    out.append_pair("name", NAME)
        .append_pair("email", &field_value(form, "email").unwrap_or_default())
        .append_pair("message", MESSAGE);
    for key in [HONEYPOT, TURNSTILE_FIELD] {
        if let Some(value) = field_value(form, key) {
            out.append_pair(key, &value);
        }
    }
    out.finish()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::validate::{parse, Rejected};

    #[test]
    fn a_valid_signup_becomes_a_valid_contact() {
        let contact = parse(&as_contact_body("email=ada%40exemple.fr")).expect("valide");
        assert_eq!(contact.email, "ada@exemple.fr");
        assert!(contact.name.starts_with("Inscription"));
    }

    #[test]
    fn extra_fields_cannot_change_the_message() {
        let body = as_contact_body("email=ada%40exemple.fr&message=autre&name=x");
        let contact = parse(&body).expect("valide");
        assert_eq!(contact.message, MESSAGE);
    }

    #[test]
    fn a_missing_or_bad_email_is_rejected() {
        assert!(matches!(
            parse(&as_contact_body("")),
            Err(Rejected::Fields(_))
        ));
        assert!(matches!(
            parse(&as_contact_body("email=oups")),
            Err(Rejected::Fields(_))
        ));
    }

    #[test]
    fn the_honeypot_and_the_token_are_kept() {
        let body = as_contact_body("email=a%40b.fr&website=spam&cf-turnstile-response=tok");
        assert!(matches!(parse(&body), Err(Rejected::Honeypot)));
        assert_eq!(field_value(&body, TURNSTILE_FIELD).as_deref(), Some("tok"));
    }
}
