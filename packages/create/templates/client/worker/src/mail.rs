//! Corps de la requête vers l'API Resend (https://resend.com/docs/api-reference/emails/send-email).
use crate::validate::Contact;

const SUBJECT_PREFIX: &str = "Contact du site : ";

fn one_line(text: &str) -> String {
    text.chars()
        .map(|c| if c.is_control() { ' ' } else { c })
        .collect()
}

pub fn resend_payload(c: &Contact, from: &str, to: &str) -> String {
    serde_json::json!({
        "from": from,
        "to": [to],
        "reply_to": c.email,
        "subject": format!("{SUBJECT_PREFIX}{}", one_line(&c.name)),
        "text": format!("De : {} <{}>\n\n{}", one_line(&c.name), c.email, c.message),
    })
    .to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn contact() -> Contact {
        Contact {
            name: "Ada".into(),
            email: "ada@exemple.fr".into(),
            message: "Bonjour \"toi\"".into(),
        }
    }

    #[test]
    fn builds_valid_json_with_reply_to() {
        let value: serde_json::Value =
            serde_json::from_str(&resend_payload(&contact(), "site@a.fr", "moi@a.fr"))
                .expect("json");
        assert_eq!(value["reply_to"], "ada@exemple.fr");
        assert_eq!(value["to"][0], "moi@a.fr");
        assert!(value["text"].as_str().unwrap_or("").contains("\"toi\""));
    }

    #[test]
    fn subject_has_no_line_break() {
        let mut c = contact();
        c.name = "A\nB".into();
        let value: serde_json::Value =
            serde_json::from_str(&resend_payload(&c, "f", "t")).expect("json");
        assert!(!value["subject"].as_str().unwrap_or("").contains('\n'));
    }
}
