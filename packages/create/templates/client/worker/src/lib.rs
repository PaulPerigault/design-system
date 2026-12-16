//! Worker de contact : reçoit le formulaire du site, le valide, l'envoie par courriel.
//! Les modules purs se testent sur l'hôte (`cargo test`) ; le runtime ne compile qu'en wasm32.
pub mod cors;
pub mod mail;
pub mod newsletter;
pub mod pipeline;
pub mod turnstile;
pub mod validate;
pub mod window;

#[cfg(target_arch = "wasm32")]
mod runtime;
