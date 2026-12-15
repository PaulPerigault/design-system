//! Worker de contact : reçoit le formulaire du site, le valide, l'envoie par courriel.
//! Les modules purs se testent sur l'hôte (`cargo test`) ; le runtime ne compile qu'en wasm32.
pub mod cors;
pub mod mail;
pub mod validate;

#[cfg(target_arch = "wasm32")]
mod runtime;
