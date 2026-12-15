//! Compteur à fenêtre fixe, horloge injectée. Repli quand le binding de débit de Cloudflare
//! manque (compteur par instance du Worker : approximatif, mais jamais « sans limite »).
use std::collections::HashMap;

pub struct Window {
    limit: u32,
    seconds: u64,
    hits: HashMap<String, (u64, u32)>,
}

impl Window {
    pub fn new(limit: u32, seconds: u64) -> Self {
        Self {
            limit,
            seconds,
            hits: HashMap::new(),
        }
    }

    /// Compte un passage de `key` à l'instant `now` (secondes) ; `false` au-delà de la limite.
    pub fn hit(&mut self, key: &str, now: u64) -> bool {
        let start = now - now % self.seconds;
        let entry = self.hits.entry(key.to_owned()).or_insert((start, 0));
        if entry.0 != start {
            *entry = (start, 0);
        }
        entry.1 += 1;
        entry.1 <= self.limit
    }

    /// Oublie les fenêtres échues : borne la mémoire d'une instance longue.
    pub fn sweep(&mut self, now: u64) {
        let start = now - now % self.seconds;
        self.hits.retain(|_, (window, _)| *window == start);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn blocks_after_the_limit_then_resets_next_window() {
        let mut window = Window::new(2, 60);
        assert!(window.hit("a", 0));
        assert!(window.hit("a", 59));
        assert!(!window.hit("a", 59));
        assert!(window.hit("a", 60));
    }

    #[test]
    fn keys_are_independent_and_sweep_drops_old_windows() {
        let mut window = Window::new(1, 10);
        assert!(window.hit("a", 0));
        assert!(window.hit("b", 0));
        assert!(!window.hit("a", 5));
        window.sweep(25);
        assert!(window.hit("a", 25));
    }
}
