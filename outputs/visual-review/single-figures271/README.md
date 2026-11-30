# One figure per regiment — 0.2.71

Owner request: represent each combat regiment with one larger figure, and consult
Claude on further combat/scenery improvements. Gameplay and approved artwork stay
unchanged. Infantry changes from three 59% figures to one 95% figure, cavalry
from two 73% riders to one 95% rider. Generals and guns remain a single 95% sprite.
Atlas proportions, faction identity, limbs, effects and timings are retained.
The current military sprite-library catalogue uses the same renderer.

## Verification

- `game/test/combat-feedback-browser.mjs`: all 30 European and three tribal
  appearances use one figure at local/overview zoom and in moving actors. Real
  movement and attacks, committed-state stability, health colours, surrender,
  skip/cleanup, reduced motion and 1448/412/915px layouts pass.
- `game/test/battle-polish-browser.mjs`: mixed terrain, real command/effect
  sequencing, reduced motion, cleanup and desktop/phone layouts pass.
- `game/test/tribal-combat-browser.mjs`: original-derived tribal damage and
  movement/display checks still pass. No tribal statistics changed.
- Library check: all 33 entries load, native atlas/presentation and phone layout
  work. Source artwork hashes are unchanged.
- Asset check, game-only web build and five delivery-boundary checks pass.
- Complete gameplay suite: 1,004 tests pass, zero failures/skips.

`phone.png` and `mixed-field.png` are screenshots of the actual battle component
in isolated test browsers, not painted mock-ups. They do not use player saves.
`combat-checks.json` records the animation/representation checks.

## Claude discussion and remaining work

Claude inspected exact copies of the source and screenshots in an accessible
review packet after its initial canonical-path access failed. Its scoped release
judgement found no blocker. The full final critique and corrections are in
`claude-review.md`; earlier feedback also identified overly busy meadow texture
and cramped caption/health placement.

Next art directions: calmer ground, softer cover edges, clearer spent/wounded
states, distinct painted melee/ranged poses. Do not blindly remove overview
pennants (owner identity matters), or add a duplicate breach asset: the renderer
already selects a separate ruined-wall frame. No scenery replacement, new poses
or combat-rule changes are included in this release. Physical Pixel comfort and
owner acceptance remain open; this is not a whole-game/store-readiness claim.
