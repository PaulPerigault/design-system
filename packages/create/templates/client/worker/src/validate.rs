//! Validation pure du formulaire de contact : aucune dépendance au runtime.

pub const NAME_MAX: usize = 100;
pub const EMAIL_MAX: usize = 254;
pub const MESSAGE_MIN: usize = 10;
pub const MESSAGE_MAX: usize = 5000;

/// Caractères refusés dans une adresse : ils servent à écrire un nom + adresse (`Nom <a@b>, c@d`).
const FORBIDDEN_IN_EMAIL: &str = "<>,;:\"()[]\\";

#[derive(Debug, PartialEq)]
pub struct Contact {
    pub name: String,
    pub email: String,
    pub message: String,
}

#[derive(Debug, PartialEq)]
pub enum Rejected {
    /// Le champ piège est rempli : un robot ; on répond comme si tout allait bien.
    Honeypot,
    Fields(Vec<(&'static str, &'static str)>),
}

fn field<'a>(pairs: &'a [(String, String)], key: &str) -> &'a str {
    pairs
        .iter()
        .find(|(k, _)| k == key)
        .map_or("", |(_, v)| v.trim())
}

fn has_control(text: &str) -> bool {
    text.chars().any(char::is_control)
}

fn email_ok(email: &str) -> bool {
    let mut parts = email.split('@');
    let (Some(local), Some(domain), None) = (parts.next(), parts.next(), parts.next()) else {
        return false;
    };
    let dotted = domain.contains('.') && !domain.starts_with('.') && !domain.ends_with('.');
    let plain = !email
        .chars()
        .any(|c| c.is_whitespace() || FORBIDDEN_IN_EMAIL.contains(c));
    !local.is_empty() && dotted && plain && email.chars().count() <= EMAIL_MAX
}

fn check(c: &Contact) -> Vec<(&'static str, &'static str)> {
    let mut errors = Vec::new();
    let name_len = c.name.chars().count();
    if name_len == 0 || name_len > NAME_MAX || has_control(&c.name) {
        errors.push(("name", "Le nom est obligatoire (100 caractères au plus)."));
    }
    if !email_ok(&c.email) || has_control(&c.email) {
        errors.push(("email", "L'adresse de courriel n'est pas valide."));
    }
    let message_len = c.message.chars().count();
    if !(MESSAGE_MIN..=MESSAGE_MAX).contains(&message_len) {
        errors.push(("message", "Le message fait entre 10 et 5000 caractères."));
    }
    errors
}

/// Valeur non vide d'un champ du corps (jeton Turnstile, par exemple), sans le valider.
pub fn field_value(body: &str, key: &str) -> Option<String> {
    form_urlencoded::parse(body.as_bytes())
        .find(|(k, v)| k == key && !v.is_empty())
        .map(|(_, v)| v.into_owned())
}

/// Lit un corps `application/x-www-form-urlencoded`.
pub fn parse(body: &str) -> Result<Contact, Rejected> {
    let pairs: Vec<(String, String)> = form_urlencoded::parse(body.as_bytes())
        .map(|(k, v)| (k.into_owned(), v.into_owned()))
        .collect();
    if !field(&pairs, "website").is_empty() {
        return Err(Rejected::Honeypot);
    }
    let contact = Contact {
        name: field(&pairs, "name").to_string(),
        email: field(&pairs, "email").to_string(),
        message: field(&pairs, "message").to_string(),
    };
    let errors = check(&contact);
    if errors.is_empty() {
        Ok(contact)
    } else {
        Err(Rejected::Fields(errors))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const OK: &str = "name=Ada&email=ada%40exemple.fr&message=Bonjour+tout+le+monde";

    fn fields(body: &str) -> Vec<&'static str> {
        match parse(body) {
            Err(Rejected::Fields(list)) => list.iter().map(|(f, _)| *f).collect(),
            other => panic!("attendu des erreurs de champ, reçu {other:?}"),
        }
    }

    #[test]
    fn accepts_a_valid_form() {
        let c = parse(OK).expect("valide");
        assert_eq!(
            (c.name.as_str(), c.email.as_str()),
            ("Ada", "ada@exemple.fr")
        );
    }

    #[test]
    fn rejects_each_field() {
        assert_eq!(
            fields("name=&email=ada%40exemple.fr&message=Bonjour+tout+le+monde"),
            ["name"]
        );
        assert_eq!(
            fields("name=Ada&email=ada&message=Bonjour+tout+le+monde"),
            ["email"]
        );
        assert_eq!(
            fields("name=Ada&email=a%40b%40c.fr&message=Bonjour+tout+le+monde"),
            ["email"]
        );
        assert_eq!(
            fields("name=Ada&email=ada%40exemple.fr&message=court"),
            ["message"]
        );
    }

    #[test]
    fn rejects_characters_that_build_address_lists() {
        for bad in [
            "a%3Cb%40exemple.fr",
            "a%40exemple.fr%2Cb%40exemple.fr",
            "%22a%22%40exemple.fr",
            "a%40exemple.fr%3B",
        ] {
            assert_eq!(
                fields(&format!(
                    "name=Ada&email={bad}&message=Bonjour+tout+le+monde"
                )),
                ["email"],
                "{bad}"
            );
        }
        assert!(
            parse("name=Ada&email=ada.b%2Bnote%40exemple.fr&message=Bonjour+tout+le+monde").is_ok()
        );
    }

    #[test]
    fn rejects_header_injection() {
        assert_eq!(
            fields("name=Ada%0D%0ABcc%3Ax&email=ada%40exemple.fr&message=Bonjour+tout+le+monde"),
            ["name"]
        );
        assert_eq!(
            fields("name=Ada&email=ada%0A%40exemple.fr&message=Bonjour+tout+le+monde"),
            ["email"]
        );
    }

    #[test]
    fn rejects_too_long_input() {
        let long = "x".repeat(MESSAGE_MAX + 1);
        assert_eq!(
            fields(&format!("name=Ada&email=ada%40exemple.fr&message={long}")),
            ["message"]
        );
        let name = "n".repeat(NAME_MAX + 1);
        assert_eq!(
            fields(&format!(
                "name={name}&email=ada%40exemple.fr&message=Bonjour+tout+le+monde"
            )),
            ["name"]
        );
    }

    #[test]
    fn honeypot_wins() {
        assert_eq!(
            parse(&format!("{OK}&website=http%3A%2F%2Fspam")),
            Err(Rejected::Honeypot)
        );
    }
}
