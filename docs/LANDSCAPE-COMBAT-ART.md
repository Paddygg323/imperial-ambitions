# Landscape and combat presentation

## 0.2.75: corrected troop-strength bar and attack scope

The older health-band and separate-morale presentation below is superseded.
Green now measures fighting troops, yellow living troops that can be rallied,
and red physical casualties. All three portions share one fixed-length bar.
The selected-unit panel labels the portions, and animated actors use the same
values. Rally restores yellow to green without changing red. Attack confirmation
is restricted to campaign province orders; tactical attacks execute directly.
See `outputs/visual-review/combat-strength275/README.md` for checks and screenshots.

## 0.2.67: readable combat playback and sea discovery

Movement, melee/counterattacks, bows, firearm volleys, artillery and surrender now
have distinct playback. All 30 regiment types use the existing painted figures,
with fixed layered rigs and stable anchors. The battle background is a continuous
meadow painting; authored cover and fortifications still represent actual terrain.
Green/amber/red health bars have clear boundaries, dark empty tracks and critical
hatching. Surrender briefly outlines the unit in white and adds a white flag.

Commands and saves commit immediately. Presentation now deliberately gates the
next AI/input action and result screen so effects cannot disappear under the next
render. It preserves damage, RNG and tactical rules. Skip, teardown, tab visibility
and a watchdog cancel playback safely. Reduced motion retains a static surrender
cue and skips movement/attack effects. This supersedes the old instantaneous AI
presentation timing described under 0.2.65 below.

Known water has an opaque blue underlay and full-region rendering. Fleet routes
cannot enter or cross unknown seas. End-turn resolution reveals the occupied sea
and its direct neighbours; placement/cancellation of orders and save/load do not
reveal neighbours. AI exploration follows the same restriction. This discovery
correction was explicitly requested alongside the presentation work.

See `VISUAL_DESIGN.md` and `outputs/visual-review/combat267/README.md` for the runtime
palette, timings, source provenance, test evidence and remaining art/device limits.

## 0.2.65: earlier landscape and combat pass

The direction remains painted historical miniatures, quiet ground, navy enamel,
warm gold and readable vellum. This pass changes presentation only. Turn timing,
combat resolution, terrain costs, resource rules, AI decisions and save formats
are unchanged.

## Artwork and rendering

- Shared matte grass and restrained slate-blue water replace conspicuous
  repeating surface patterns. Existing approved resource silhouettes are kept;
  runtime colour grading and grassy-edge feathering bring their bases together.
- Town lighting no longer flips on alternating tiles. Gold, silver, gems and
  diamonds have distinct resource artwork instead of sharing a generic ore icon.
- Five civilians now have six painted work poses each, with measured foot
  anchors, stable scale and different working rhythms. See CIVILIAN-WORK-ART.md.
- Battle cover uses six painted vegetation/rock subjects with deterministic
  placement. Fort levels, gates, towers, damage and breaches use painted parts
  selected from actual battle state. Unit grounding and cloth pennants clarify
  the miniature formations; health and morale remain readable at phone size.
- Movement, recoil, impact and loss feedback follows committed battle commands.
  In 0.2.65 effects did not delay AI presentation; 0.2.67 replaces that timing as
  described above. Neither version's effects alter RNG or write saves.
- Wide battle layouts put the command cabinet beside the field. Phone controls
  remain below it. Army and navy rows are compact, illustrated and selectable.
- Research paintings retain their full colour. Unknown portions of the single
  diplomacy atlas get restrained compass/rhumb decoration, without revealing land.
- Startup keeps the application hidden until the map images, civilian sheets,
  reviewed sprites and fonts are decoded and the map has drawn. Failed loads
  retain an actionable retry screen without replacing a saved campaign.

Generated raster files are in `game/assets/landscape/` and
`game/assets/civilians/`. Prompts and review evidence are preserved in
`outputs/visual-review/landscape-combat265/`. Atlas coordinates are explicitly
defined in the corresponding renderer; do not change dimensions without updating
the renderer and checking actual screenshots. Runtime colour adjustments do not
replace the approved sprite-library source assets.

## Validation and independent review

970 unit tests passed. Browser checks cover 60 desktop/phone/landscape/narrow
screens, six work poses for every civilian, actual work orders and cancellation,
hidden/covered map pause, reduced motion, research funding/goal/reload, continuous
diplomacy-map gestures, battle deployment/movement/damage/breaches/results/reload,
and loading with a deliberately held or failed image request. Presentation tests
compare saved state before and after UI-only interactions and animation playback.

Three read-only Claude reviews drove revisions to cover repetition, fort artwork,
formation grounding, roster density, resource consistency and research colour.
The final review found no release blockers. Its two minor notes about flat
faction markers and regiment selection boxes prompted cloth pennants and enamel
selection seals. These were checked again in the real rendered screens.

This is evidence for this release, not a claim that subjective appearance is
perfect or the game is store-ready. Owner art acceptance, physical Pixel comfort,
idle civilian animation and complete campaign/device validation remain open.

Design critique used **Unslop by Damir Sokolovsky (@heydamir), CC BY 4.0**:
https://github.com/heydamir/unslop .
