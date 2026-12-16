//! Chaîne de traitement d'un envoi : débit, validation, piège, Turnstile (facultatif), courriel.
//! Aucune dépendance au runtime : le débit, la vérification et l'envoi sont des interfaces
//! (`Limiter`, `Verifier`, `Mailer`), remplaçables par un fournisseur au choix et par des
//! doubles dans les tests.
#![allow(async_fn_in_trait)] // futures non `Send` : le runtime wasm32 est mono-thread

use crate::validate::{field_value, parse, Contact, Rejected};

/// Champ du jeton Turnstile dans le formulaire (nom fixé par le widget Cloudflare).
pub const TURNSTILE_FIELD: &str = "cf-turnstile-response";

/// Étape qui a refusé : sert au journal (un mot, jamais une donnée du visiteur).
#[derive(Debug, PartialEq, Clone, Copy)]
pub enum Reason {
    Fields,
    Token,
    Send,
}

impl Reason {
    pub fn code(self) -> &'static str {
        match self {
            Reason::Fields => "champs",
            Reason::Token => "jeton",
            Reason::Send => "envoi",
        }
    }
}

/// Issue d'un envoi, traduite par le runtime en page de destination.
#[derive(Debug, PartialEq)]
pub enum Verdict {
    /// Envoyé, ou piège rempli (le robot ne doit rien apprendre).
    Thanks,
    /// Refusé : champs invalides, vérification échouée ou envoi impossible.
    Failure(Reason),
    /// Trop de demandes pour cette clé dans la fenêtre.
    TooMany,
}

pub trait Limiter {
    /// `true` si la clé (par exemple l'adresse IP) peut encore envoyer.
    async fn allow(&self, key: &str) -> bool;
}

pub trait Verifier {
    /// `true` si le jeton est valide. `None` : aucun jeton reçu.
    async fn verify(&self, token: Option<&str>) -> bool;
}

pub trait Mailer {
    /// `true` si le courriel est parti. Aucun fournisseur n'est imposé.
    async fn send(&self, contact: &Contact) -> bool;
}

/// Vérificateur par défaut : aucune vérification (Turnstile désactivé, site sans JavaScript).
pub struct NoCheck;

impl Verifier for NoCheck {
    async fn verify(&self, _token: Option<&str>) -> bool {
        true
    }
}

/// Ordre : débit, validation (le piège répond « merci »), jeton, envoi.
pub async fn process<L: Limiter, V: Verifier, M: Mailer>(
    body: &str,
    key: &str,
    (limiter, verifier, mailer): (&L, &V, &M),
) -> Verdict {
    if !limiter.allow(key).await {
        return Verdict::TooMany;
    }
    let contact = match parse(body) {
        Ok(contact) => contact,
        Err(Rejected::Honeypot) => return Verdict::Thanks,
        Err(Rejected::Fields(_)) => return Verdict::Failure(Reason::Fields),
    };
    if !verifier
        .verify(field_value(body, TURNSTILE_FIELD).as_deref())
        .await
    {
        return Verdict::Failure(Reason::Token);
    }
    if mailer.send(&contact).await {
        Verdict::Thanks
    } else {
        Verdict::Failure(Reason::Send)
    }
}

#[cfg(test)]
mod tests;
