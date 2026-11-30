# Combat corrections — 0.2.75

- Campaign map/menu province attacks retain tick/cross confirmation. Individual
  tactical melee, ranged attacks and wall bombardments now execute directly.
- One fixed-length bar shows green fighting strength, yellow surviving broken
  strength, red physical casualties. Its portions are `effective`, `hp-effective`
  and `100-hp`, clamped for presentation only. Low HP does not recolour survivors.
- The battlefield, moving/attacking actors and selected-unit panel share this
  calculation. The panel has labelled percentages; yellow has subtle hatching.
- Actual General rallies return yellow to green; red casualties stay unchanged.
  No tactical damage, morale, RNG, retreat or save-schema changes.

## Original surrender behaviour

The installed Imperialism II manual, printed page 60, describes surrender when
surrounded, with living broken troops otherwise fleeing and being rallyable.
It calls the rallyable segment grey; the owner explicitly requested yellow here.
The existing native reference captures in `game/test/native-flee-reference.json`
include adjacent enemies with both surviving and surrendering results. The
audited `FleeUnit` routine (0x61a790) surrenders blocked broken units and applies
strength-based pursuit pressure after movement. Adjacency alone is not automatic
death. The existing `tactical.mjs` implementation and reference tests are retained.
This does not assert complete native retreat-pathfinding parity.

## Verification

`battle-strength-browser.mjs` passes at 1280×900, 360×800, 412×915 and 915×412:
proportional segment widths and colours, low-HP fighters remaining green, visible
yellow for broken survivors, overview readability, actual successful rallies,
unchanged casualties, saved-battle restoration and matching bars during and after
a real attack. Screenshots and `checks.json` are in this folder.

`attack-confirmation-browser.mjs` passes campaign map/menu confirmation and safe
cancellation, direct melee/ranged/wall attacks, native art playback and phone
dialog layouts. Targeted tests include original damage, rally and surrender
reference cases. The player's open browser campaign was not controlled/reloaded.

All 1,024 unit tests pass. Existing battle movement/shot playback checks pass,
including immutable committed state, reduced motion and cleanup. Asset validation
passes (51 runtime mappings, 135 library entries), as do all five publication
boundary/local-serving checks. The web export contains 425 runtime files.
