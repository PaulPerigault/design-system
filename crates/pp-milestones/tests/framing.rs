//! Cadrage selon la hauteur de la scène (issue #412) : part de la hauteur que couvre le badge actif.
use pp_milestones::camera::{Framing, camera_for, project};
use pp_milestones::layout::{MEDAL_RADIUS, path_point};

/// Part du diamètre du support que couvre le badge (`BADGE_SPAN` du comportement Astro).
const BADGE_SPAN: f32 = 0.88;

/// Largeur du badge actif rapportée à la hauteur du canevas, pour l'étape `index` sur 10.
fn badge_share(framing: Framing, index: u16) -> f32 {
    let s = f32::from(index);
    let camera = camera_for(s, framing, 10);
    let matrix = camera.view_projection(framing.aspect);
    let at = path_point(s);
    let (centre, _) = project(at, matrix).unwrap();
    let (edge, _) = project(at + camera.right() * MEDAL_RADIUS, matrix).unwrap();
    assert!(
        centre.x.abs() <= 1.0 && centre.y.abs() <= 1.0,
        "centre hors cadre"
    );
    BADGE_SPAN * (edge.x - centre.x).abs() * framing.aspect
}

fn framing(aspect: f32, compact: bool, short: bool) -> Framing {
    Framing {
        aspect,
        compact,
        short,
    }
}

/// Plus petite part sur quelques étapes (début, milieu, fin d'un parcours de 10).
fn least(framing: Framing) -> f32 {
    [0_u16, 3, 8]
        .map(|index| badge_share(framing, index))
        .into_iter()
        .fold(f32::MAX, f32::min)
}

/// Formats de scène plus larges que hauts ou presque carrés (scène d'un téléphone sous le panneau).
const ASPECTS: [f32; 5] = [0.95, 1.16, 1.4, 1.8, 2.5];

#[test]
fn shares_justify_the_css_pixel_thresholds_of_the_wrapper() {
    // `COMPACT_MAX_CSS_PX` (480) : 0,32 × 480 px ≈ 154 px en cadrage groupé.
    // `SHORT_MAX_CSS_PX` (320) : 0,47 × 320 px ≈ 150 px en compact avec place d'étiquette.
    // Scène basse : 0,56 × 268 px (40svh à 667 px de haut) ≈ 150 px.
    for aspect in ASPECTS {
        assert!(
            least(framing(aspect, false, false)) >= 0.32,
            "groupé, {aspect}"
        );
        assert!(
            least(framing(aspect, true, false)) >= 0.47,
            "compact, {aspect}"
        );
        assert!(
            least(framing(aspect, true, true)) >= 0.56,
            "compact bas, {aspect}"
        );
    }
}

#[test]
fn a_short_compact_scene_gives_the_active_badge_more_of_its_height() {
    for aspect in [0.5, 0.8, 0.95, 1.16, 2.5] {
        let roomy = least(framing(aspect, true, false));
        let short = least(framing(aspect, true, true));
        assert!(short >= roomy, "aspect {aspect} : {short} < {roomy}");
    }
    // Avant l'issue #412, 375 x 667 : scène de 309 x 137 px, badge de 66 px (0,48 de la hauteur).
    assert!(least(framing(1.16, true, true)) > least(framing(1.16, true, false)) + 0.1);
}

#[test]
fn short_only_changes_the_compact_framing() {
    for aspect in ASPECTS {
        let wide = badge_share(framing(aspect, false, false), 3);
        let wide_short = badge_share(framing(aspect, false, true), 3);
        assert!((wide - wide_short).abs() < 1e-6, "aspect {aspect}");
    }
}
