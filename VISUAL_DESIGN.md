# Naval visual direction

Updated 27 November 2026. Scope: ship-library audit and artwork review. No gameplay
or runtime artwork is changed by this document. The existing menu, terrain and
civilian design documents remain authoritative for their respective areas.

## 1. Direction

Concept-derived tags: **painted naval miniatures**, **readable technological
progression**, **wood, canvas and iron**.

Visual phrase: period strategy miniatures whose hull, rig and machinery identify
their role before the player reads their name. Match the accepted painted unit
style, with a consistent elevated three-quarter camera and upper-left lighting.
Avoid photographic textures, oversized gold trim and decorative sail emblems.

## 2. Verified audit

- The library contains twelve ship concepts in
  `outputs/sprite-library-review/originals/04-ships.png` (IDs 049–060).
- The live map currently calls the same `sprite(10, ...)` for every fleet in
  `game/map.mjs`. Fleet cards, recruitment, naval research and the selected-fleet
  cabinet use the same `.ship-portrait` atlas image. Therefore the twelve library
  concepts are not twelve distinct ship designs in the running game.
- Map ship widths are approximately 35px minimum, 49px at scale 52 and 73px at
  scale 78. At strategic scale below 20 the map deliberately uses nation dots.
- Carrack/Galleon and Indiaman/Ship-of-the-Line are the weakest library pairs.
  Flags and painted sails carry too much of their distinction. Frigate and
  Trader also need stronger role-specific profiles at small scale.
- Sloop, Clipper and the steam silhouettes are more recognisable, but all
  concepts need consistent perspective, faction-neutral construction and
  transparent export rather than their baked blue water hexagons.

Evidence: read-only original manual, PDF pages 24–25 (printed pages 43–46),
the repository's `SHIPS` table and current renderer. The original manual groups
ships into battle, fast-war, bulk-merchant and fast/general-merchant roles.
Its later ships still include sailing rigs; do not invent modern battleships.
No claim is made that the current library passes small-size recognition testing.

The existing concepts were also rendered at 120, 73, 50 and 35px reference-tile
widths. The baked water takes some of that space, so these are not exact final
hull-footprint tests. Several sailing silhouettes collapse into similar canvas
clusters at the smaller sizes. Evidence:
`outputs/sprite-library-review/revisions/ship-audit/existing-ships-scales.png`.
Original artwork is unchanged; final transparent ships still need the full
acceptance checks below.

## 3. Twelve distinct identities

These are design targets, not approved replacement artwork. The twelve drafts
now live in `outputs/sprite-library-review/revisions/ships-v1`, with a dedicated
`ships.html` review page. Every design awaits owner review. Families describe
roles and successive technology, not a new in-place upgrade mechanic.

| Family | Ship | Structural identity required |
| --- | --- | --- |
| Fast/general merchant | Carrack | Short, deep, rounded hull; conspicuously high fore and aft castles; unequal sail heights. Broad and old-fashioned, not a stretched Galleon. |
| Fast/general merchant | Trader | Medium-length workhorse; lower castles, restrained rig and a visible open cargo working area. Neither the tiny Sloop nor the tall Clipper. |
| Fast/general merchant | Clipper | Exceptionally long, slender hull, sharp projecting bow and tall layered canvas. Low hull under a tall rig makes speed legible. |
| Bulk merchant | Fluyte | Pear-shaped, broad-bellied hull, narrow upper deck and rounded high stern. Cargo volume is the main shape; few visible gun ports. |
| Bulk merchant | Indiaman | Large, full-bodied cargo hull with substantial deckhouses and visible cargo hatches. A merchant's working deck, not continuous stacked gun batteries. |
| Bulk merchant | Merchant Steamship | Broad, long cargo hull with conspicuous paddle machinery, funnel, cargo hatches and auxiliary rig. More deck volume and less weaponry than Raider. |
| Fast warship | Sloop | Small low hull, one dominant mast and a strong triangular-sail silhouette; scant superstructure. |
| Fast warship | Frigate | Long, lean hull with a single clear gun-deck band, low stern and three-masted rig. Much lower and slimmer than Ship-of-the-Line. |
| Fast warship | Raider | Lean steam warship with a prominent funnel and readable propulsion machinery, minimal cargo superstructure and sparse auxiliary canvas. Original unlock is Paddlewheels; confirm the original colour sprite before choosing the final mechanism. |
| Battle | Galleon | Long beaked bow, tall stepped stern and a substantial early gun battery. The long hull and stern steps must separate it from round, short Carrack. |
| Battle | Ship-of-the-Line | Broad, tall-sided hull with multiple stacked gun-deck bands and a heavy three-masted rig. Its gun decks, rather than cargo buildings, dominate. |
| Battle | Ironclad | Broad armoured steam warship, dark iron sides, clear battery and funnel. Preserve period auxiliary masts/rig where supported by the original; no invented twentieth-century turrets. Distinguish through armour and hull mass, not a grey repaint. |

## 4. Palette and shared construction

Five material roles: dark brown for hull/rig outlines; warm oak for wooden hull
volume; ivory for canvas; cool iron-grey for machinery/armour; pale sea-green for
restrained wake highlights. Nation colour is a separate flag/selection overlay,
not baked into the ship's permanent sails or hull. It must not determine class.

Use the same camera, light direction, waterline anchor and scale convention.
Retain meaningful size differences: a Sloop must not be enlarged to the bulk of
a Ship-of-the-Line just to fill its card. Preserve safe padding around spars,
bowsprits and flags. Avoid tiny rigging that disappears or flickers on a phone.

## 5. Asset handoff and eventual integration

Painted assets: type-specific hull, rig, guns and machinery. Transparent exports
contain no sea tile, typography, nation crest or selection border. Procedural
layers: nation flag, existing selection/order indicators, count and restrained
wake. Maintain one waterline pivot and stable bounds across future animation.

After artwork review, replace the shared icon through one type-to-asset mapping
used by map, fleet list, shipbuilding, research and selected-unit cabinet. Mixed
fleet representation needs a documented deterministic display rule; counts and
selection must remain accurate. Keep the existing strategic dot representation.
Do not change movement, cargo, mission rules, costs, combat, discovery or saves.

## 6. Acceptance checks before integration

1. Review twelve named large designs first, in the four role families.
2. Then hide labels/flags and compare at 35, 50 and 73px ship footprints, plus
   70–96px menu portraits. Ask whether role and class can be identified in two
   seconds; do not declare this passed from a large contact sheet.
3. Specifically pair Carrack/Galleon, Trader/Frigate, Fluyte/Indiaman,
   Indiaman/Ship-of-the-Line, Clipper/Frigate and Merchant Steamship/Raider.
4. Repeat silhouette-only and greyscale comparisons. If differentiation depends
   on colour or a tiny emblem, change structure rather than adding decoration.
5. Inspect against the actual ocean at local and national zoom and on a phone
   layout, including selected/unselected and mixed-fleet states. Check no crop,
   anchor jump, unreadable hit target or baked water rectangle.
6. Owner approval of concepts is separate from animation, runtime integration
   and gameplay-regression verification. Those steps remain outstanding for
   ships. The review page provides the small-size, greyscale and silhouette
   comparisons; its availability is not a passed blind-recognition test.

## 7. AI-Generated Look Suppression Rules

### 7.1 Visual Hierarchy Rules
- Protagonist: the selected fleet's readable hull and rig.
- Threat: an enemy fleet's recognisable warship structure and ownership marker,
  shown only when the existing visibility rules permit it.
- Reward: a clearly reached destination and retained cargo/mission state, using
  existing game feedback rather than invented celebration effects.
- 2-second recognition check: identify class without the name or national flag;
  pending until replacement art exists and is tested at actual size.

### 7.2 Limits on Familiar Template Symbols
- Adopted familiar elements (max 2): national pennant and existing selection ring.
- Replaced unique element: the universal sailing-ship icon, replaced eventually
  by a coherent vocabulary of twelve hull/rig/machinery silhouettes.

### 7.3 UI-Independent Feedback
| Event | Non-UI visual response | Intensity (Low/Med/High) |
| :---- | :--------------------- | :----------------------- |
| Selection | Existing selection outline around the actual ship footprint | Med |
| Sailing order | Existing destination/route feedback; identity retained | Med |
| Idle at home | Calm waterline, no exaggerated sailing or combat motion | Low |

These are presentation constraints on existing events, not authorisation to
change order behaviour or introduce new effects in this audit.

### 27 November: main-map integration, version 0.2.66

Paddy requested a distinct Fluyte, a stronger Galleon still subordinate to the
Ship-of-the-Line, and matching main-map art. The current index is
`outputs/sprite-library-review/revisions/ships-v2/catalog.json`; the other ten
designs retain their version-one PNGs. Neither source set was overwritten.
`scripts/pack-ships.py` creates the 1.35 MB transparent runtime atlas and source
geometry in `game/ship-atlas.mjs`. Class IDs are explicit, rotation is disabled,
and proportional scaling preserves complete rigs and waterline anchors.

Mixed fleets display the selected ship class; with multiple selected ships (or
none), the highest native firepower wins, followed by hull size, then stable
fleet order. This is a display choice only. Counts, sea/port placement, pending
destinations, strategic dots and simulation data retain their existing behavior.
The ship owner's pennant is drawn separately. Click targets include the whole
sprite as well as the previous minimum touch area.

Headless checks render all twelve classes through the real map, assert the
expected atlas regions and unchanged state, and inspect desktop, phone-sized
and strategic views. Review notes survive reload; changed designs have their
approval status reset without deleting old text. No physical Pixel check or
owner acceptance is implied. Fleet-list, building/research/cabinet portraits
and animations are not integrated by this change.

### 7.4 Composition and Gaze Guidance
- Initial focal point: hull/rig silhouette, then nation marker, then fleet count.
- Visual flow: ship, selected destination, contextual orders.
- Anti-center-clutter implementation: no ornamental water hex, oversize smoke
  plume or repeated sail crest; keep sea names and neighbouring fleets readable.

## 28 November: combat feedback and charted seas, version 0.2.67

Visual phrase: **painted formations on quiet ground, readable action and condition**.
The active regiment and its opponent take priority over the grid, ground texture
and cabinet. Continuous meadow artwork supplies broad grass variation; existing
cover, walls and breaches remain tied to the actual tactical terrain. The painting
does not add obstacles. Existing unit artwork, roles and combat calculations stay
unchanged. This is a presentation pass, plus the owner's explicit sea-discovery fix.

The runtime palette is exposed on `.battle-view` in `battle-presentation.css`:
`--health-healthy`, `--health-wounded`, `--health-critical`, `--surrender-outline`
and `--selected-regiment`. Healthy green, wounded amber and critical red use dark
tracks and visible third divisions; critical health also has diagonal hatching.
Blue morale remains separate. HUD anchors are `.battle-viewport`, `.battle-command`,
`.battle-tools` and `.battle-health`, with the cabinet beside a wide field and below
a narrow one. Selection remains a cell outline, ownership a cloth pennant.

| Committed event | Visual response | Duration / scope |
| --- | --- | --- |
| Infantry movement | Staggered stepping, following the actual tile path | 320–1500 ms |
| Cavalry movement | Quicker canter and separate lower-leg motion | 320–1500 ms |
| Artillery movement | Restrained carriage movement along the actual path | 320–1500 ms |
| Melee or counterattack | Wind-up, lunge, swept steel and contact impact | About 660 ms |
| Bow shot | Draw movement and arcing arrows | About 900 ms including impact |
| Gun volley | Recoil, staggered shots and muzzle smoke | About 800 ms including impact |
| Cannon shot | Stronger recoil, cannonball, smoke and dust | About 850 ms including impact |
| Surrender | White silhouette outline and white flag, then removal | Two gentle pulses over 1100 ms; static 850 ms with reduced motion |

Combat commits and saves before playback; the next input/AI action and final result
screen wait until playback finishes. Skip, teardown, a hidden tab and a bounded
watchdog release the gate. Counterfire is shown at the actual interrupted movement
step; a lethal hit removes its target before later events. Animations never run RNG,
change damage or issue commands. Reduced motion skips travel/attacks and retains a
static surrender cue. Current character motion is a fixed, clipped-layer rig made
from the existing portrait atlas, not a newly painted pose sheet for every regiment.
Owner review of the resulting motion and physical Pixel comfort remain open.

Sea presentation now uses an opaque slate-blue base beneath the existing water
texture, including its fallback path. Known seas are fully coloured at every local
zoom; unknown regions remain a uniform uncharted area without frontier labels or
click targets. Every segment of an issued route must be known. Only resolution of
a turn reveals the occupied sea's immediate neighbours; ordering, cancelling and
loading do not grant this information. AI exploration obeys the same rule. Legacy
saves may display an actually occupied sea, but do not acquire its neighbours early.

Evidence, source hashes, image-generation prompt and limitations are recorded in
`outputs/visual-review/combat267/README.md`. No new battlefield asset replaces the
accepted ship or sprite-library designs.

## 30 November: tribal defenders and deliberate attacks, version 0.2.69

Visual phrase: **readable painted formations, explicit commitment**. Concept-derived
tags: woven cloth, distinct weapon silhouettes, quiet parchment. The selected
regiment is primary, its named target the danger, and an unmistakable issued
order is the feedback. Navy/gold retain their cabinet roles; parchment holds
the decision, soft red marks Cancel and pale green marks Attack. Symbols and
labels accompany colour. Large touch choices and safe bounds take priority.

Native clubmen (club/shield), archers (bow/quiver) and spearmen (long angled spear)
use a transparent painted atlas with ochre/cream woven clothing and restrained
rust/turquoise details. European regiments remain unchanged. Identity follows
ownership, not location. Shared foot anchors maintain body scale through the
existing clipped-leg, lunge, arrow and surrender animation. The pennant stays
separate. These are shared role designs, not region-specific historical costumes.

Runtime anchors remain `.battle-formation`, `.formation-figure` and
`.military-portrait`; `.native-regiment` exposes the variant. The modal anchor
`.attack-confirmation` supplies labelled tick/cross, safe Cancel focus, keyboard
cycling and Escape/Back support. Confirmation invokes the existing command;
cancellation leaves simulation state untouched. AI actions do not prompt.
No new terrain obstacles or combat-stat changes are part of this artwork.

Evidence and newly established original-rule gaps are documented in
`outputs/visual-review/attack269/README.md`. Tribal stat modifiers and later horse
warrior upgrades remain separate rules work, not implicit claims of this art.

## 30 November: one figure per combat regiment, version 0.2.71

Visual phrase: **a clear individual silhouette for each regiment**. Concept-derived
tags: painted soldier, grounded stance, readable weapons. The selected soldier
remains primary, the outlined enemy the danger, and the existing impact/surrender
feedback communicates the result. Selection gold, faction-coloured pennants and
green/amber/red health retain their existing roles; no palette or rule changes.

Each foot regiment now has one figure instead of three, and each cavalry regiment
one rider instead of two. Their common framing grows from 59%/73% to 95%; the
approved atlas bounds still determine the visible silhouette and proportions.
Generals and artillery retain their single 95% representation. The same markup
is used at rest, in movement, during attacks and surrender, and in the sprite
library. Three clipped upper/leg layers still form ONE visible character and
retain existing motion timing. Campaign army tents are unchanged.

Acceptance: all 30 European and three tribal appearances remain single at local
and overview zoom and during movement; actual attack playback preserves committed
state. Check long spears, bows, mounted riders and gun barrels, small-screen
health/flags, reduced motion and effect teardown. Existing runtime anchors
`.formation-figure`, `.battle-pose` and `.native-regiment` remain stable.

Claude reviewed real phone/desktop and mixed-terrain screenshots and found no
blocker for this scoped change. Further recommendations are recorded separately:
quieter ground texture, softer cover transitions, clearer spent/wounded states
and bespoke attack poses. These remain future work. Retain nation identification
in overview; existing fort art already has a separate ruined frame. No new
assets are required for this release. Evidence and critique corrections:
`outputs/visual-review/single-figures271/README.md`.

## 30 November: province scenery and combat feedback, version 0.2.72

Visual phrase: **a readable battle within its province's landscape**. Quiet
painted ground holds the soldiers; woodland, ridges, marsh, pale tundra and sand
form a soft outer surround sampled from the attacked province's actual tiles.
This is a contextual backdrop, not a new tactical map or source of cover. The
existing terrain, deployment, movement, damage and battle outcomes are unchanged.
Mineral/resource discovery is not consulted or revealed by the backdrop.

The same accepted atlases supply the scenery. Larger overlapping terrain forms
and fading edges avoid a row of isolated miniature ornaments. Overview now fits
the field and surround within both phone and desktop viewports; Local view keeps
the established figure scale. Camera focus and effect follow account for the
surround's offset. Decorative scenery cannot intercept an order.

Health bars have clearer space below the feet; cramped abbreviated unit names
are removed from tiles while full names remain in the roster, detail and accessible
labels. Wounded/critical figures bend slightly, spent pennants dip, and broken
pennants fall farther. These cues supplement existing health colours and patterns.
Weapon-specific wind-up/thrust/swing, aim, shot, reload and hit recoil use rigid
transforms of existing clipped sprite parts. They are NOT new hand-painted pose
frames. Reduced motion, animation cancellation and existing state commitment
remain supported. Owner judgement and physical-device comfort remain open.

Evidence and Claude's actual battle orders/outcomes (via an isolated input relay,
not its unavailable direct browser tools): outputs/visual-review/combat272/README.md.

Actual play follow-up: explicit result dispositions, reaction-fire labels,
a thin blue-grey morale strip under HP, a dipped pennant at low morale, stronger
overview grid and gate captions. Terrain help explains the two bars and cover.
Retreat explains exposure to enemy fire. Text and cues expose existing mechanics;
they do not change retreat, damage, morale or survival. Reduced motion retains
static reaction notices. Finished battles use completed-state text.

The local tactical grid is also strengthened; its SVG aspect now joins adjacent
hex outlines at the unchanged cell centres. Tile order targets remain unchanged.


## 0.2.73 — Unit command row and friendly redeployment

Keep four labelled enamel controls immediately below the minimap on desktop,
above the unit inspector on portrait phones: Next unit, No orders this turn,
Sleep, Cancel orders. Use the existing gilt stroke SVG vocabulary and explicit
labels, with 44px minimum targets and retained keyboard focus. Disable unavailable
commands instead of replacing a pending productive order implicitly.

Use the existing local tactical arrow for friendly troop redeployment too.
Teal denotes transfer, red denotes attack; the inspector spells out the order,
origin, destination, types and regiment count. Point toward the destination town,
never draw a route across the Atlantic. Pending arrows remain selectable and
cancellable after reload. Evidence: outputs/visual-review/unit-orders273/README.md.

## 0.2.74 — Survey results, visible departure orders and combat automation

Empty surveyed mineral terrain has a small red cross with a pale keyline only
while the player's explorer is selected, at local/planning zoom. Never mark a
concealed or unsearched tile, or a known resource. Old World survey knowledge and
saved New World surveys use the existing data; this overlay changes no discovery.

Pending army orders now have a short departure arrow as well as the destination
arrow. The automatic next-unit camera can return home immediately, so a distant
arrival marker alone is insufficient feedback. Both ends inspect/cancel the same
order. Keep arrows local to their towns and a readable minimum size at overview;
never connect them with a line across the world. Arrived/cancelled orders disappear.

Combat gains labelled Auto battle / Stop auto battle and Flee all controls in the
command cabinet. Fast play skips extended playback, not legal turns or damage.
Retreat still uses movement and battlefield exits under enemy fire. Keep these
buttons and their ancestors connected during repaint so a held click is not lost.
One scroll owner contains the phone cabinet; decorative icons and toast notices
must not intercept button taps. Evidence: outputs/visual-review/map-combat274/README.md.

## 0.2.75 — Fighting, fleeing and casualties

This supersedes the earlier HP colour thresholds and separate blue morale strip.
Use one constant-length bar: green is effective strength, yellow is surviving
strength minus effective strength, red is 100 minus surviving strength. A broken
unit has no green, but all living soldiers remain visible in yellow. Never turn
the whole bar yellow/red merely because HP crosses a threshold. Yellow hatching
and the selected-unit legend supplement colour. Keep the three portions visible
on tiles, at overview zoom, on animated actors and in the command cabinet.
Rally transfers yellow to green; red physical casualties cannot be recovered.

Only campaign province attacks ask for confirmation. Direct tactical attacks,
including wall bombardment, commit on selection with their existing playback.
No damage, rally, retreat, surrender or campaign-save rules are changed.
