# Attack confirmation and tribal artwork — 0.2.69

30 November 2026. Isolated synthetic campaigns; no player saves, original PC
files or installed Android app were changed.

## Delivered

Human map/menu province attacks show a parchment prompt naming the province,
with cross/Cancel and tick/Attack. Tactical attacks name the regiment and country;
bombardment names the fort wall. Movement and automatic enemy actions do not ask.
No command, RNG advance or save mutation occurs until confirmation. Cancel,
Escape and external close restore focus/selection. Existing arrows, receipts and
Undo/Rescind still follow a confirmed campaign order. Automatic side handover
and AI stay paused while a human confirmation is open.

Keyboard focus stays between the two choices. Android Back now dismisses the
last open dialog, preserving a menu underneath. The exact Java-host script was
executed in a browser test; no physical-device test or APK install was performed.

Tribal clubmen, archers and spearmen use new painted figures for idle formations,
roster portraits and action playback. Appearance follows the owner's home-country
classification, never combat location. European overseas armies retain their art.
Three variants are also in the army sprite-review library. These are shared role
designs, not ten independently researched tribal costumes. Combat numbers and
campaign strength settings are unchanged by this release.

## Defence parity audit

The 96 native executions in `outputs/Native-minor-garrisons-audit.json` intercepted
regiment construction. They proved initial type/count selection, **not every
tribal stat modifier**.

| Military-strength setting | Ordinary province | Tribal capital | Nominal per-regiment composition |
| --- | --- | --- | --- |
| Low (0) | 1–2 | 2 or 4 | 40% archers, 50% clubmen, 10% spearmen |
| Middle (1), currently used | 2–4 | 4, 6 or 8 | 40% archers, 20% clubmen, 40% spearmen |
| High (2) | 2–6 | 4, 6, 8, 10 or 12 | 50% archers, 5% clubmen, 45% spearmen |

Count is a random draw modulo the setting's range, doubled for a capital.
Composition takes another draw per regiment. It does not adapt to the invader's
army. Full campaign RNG-sequence parity and the original menu-to-setting mapping
were not established. Our setup always uses the middle minor-military setting.
New World provinces start without forts; Old World provinces start at level 1.
Surviving armies and later fort construction determine actual campaign defence.

`original-tribal-stats.json` records six executions of the original unit-info
arithmetic and GetArmor, using the unmodified installed binary matching the
original extraction hash. It supplies the tribal UI flag/country, intercepts
numeric formatting, and does not execute Windows UI or a complete battle.

| Original unit | Melee | Durability | Movement | Ranged |
| --- | ---: | ---: | ---: | ---: |
| European levy | 3 | 3 | 3 | 0 |
| Tribal clubman | 2 | 3 | 4 | 0 |
| European pikeman | 5 | 5 | 3 | 0 |
| Tribal spearman | 4 | 5 | 4 | 0 |
| European bowman | 1 | 2 | 3 | 3 |
| Tribal archer | 1 | 2 | 4 | 2 |

The spearman has **one less melee, not one less durability**. Both use 0.4 armour
vulnerability in the original. Our simulation still uses the European base stats
for these owners. Tribal attack, movement, terrain and retreat adjustments need
separate native-backed rules work; this visual release does not claim that parity.
The original manual (printed page 16) also links Native Horsemen upgrades to an
embassy and the associated Great Power's light-artillery technology. That later
progression is not implemented here.

## Checks and assets

- All 996 unit tests pass, including the initial-garrison reference.
- `attack-confirmation-browser.mjs`: real map/menu commands, exact saved-state
  preservation, focus, Android Back, melee/shot/wall confirmation, AI bypass,
  native idle/playback art, actual native campaign battle reload, external close,
  Escape callback counts, teardown and four screen sizes.
- Existing combat-feedback, battle-polish, turn-flow and royal-battle browser
  checks pass: all 30 European types, commands/effects, handover, saved battle
  reload/retreat and campaign return. No browser errors or missing runtime files.
- Asset mappings and game-only export pass; main's workflow repeats unit and
  delivery checks before publication.
- The army library shows 33 designs, including all three native roles, and shares
  the game's clipped formation layers. Enlarged portraits fit the preview stage;
  the phone layout has no horizontal overflow.

Claude reviewed a self-contained implementation and test summary, then two
follow-ups. The review raised cancellation reentry and native ownership after
reload; both have explicit browser coverage. The final review found no concrete
blocker in the supplied implementation. Its remaining focus-restoration check
was inspected: the original element is captured locally before the stored
reference is cleared. This was a source/evidence review, not Claude playing or
visually approving the artwork.

Built-in image generation produced `game/assets/native-regiments-v1.png`, using
the European atlas solely as a style reference. The RGBA image is 2172×724;
original alpha is preserved. CSS rectangles isolate three figures with consistent
body scale and foot anchors. Full prompt: `native-regiments-prompt.txt`.
Screenshots here are actual runtime captures. The wider combat-art backlog,
owner art acceptance and physical Pixel review remain open.
