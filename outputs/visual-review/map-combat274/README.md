# Map feedback and combat controls — 0.2.74

All runtime work is from the canonical checkout. Browser fixtures are disposable;
the player's open campaign/battle was inspected read-only and never reloaded.

## Changes

- Friendly transfer and attack orders show local arrows at departure and arrival.
  The previous arrival-only implementation could immediately leave the viewport
  when automatic selection returned to the next home civilian. Both arrows open
  the same order inspector and cancellation. No world-spanning line is drawn.
- Selected explorers see red crosses on empty surveyed mineral terrain. Existing
  Old World knowledge and per-nation New World surveys are respected. Pending
  exploration, concealed tiles and known resources are never marked empty.
- Auto battle runs both armies through the existing legal command/AI path, quickly
  and without extended animation playback. Stop restores manual player orders;
  the enemy may finish its current turn. Progress still saves after each command.
  Reloading resumes saved combat in manual mode. No statistical autoresolve or
  guaranteed victory is substituted for the battle.
- Flee all uses remaining movement and battlefield exits, including across later
  turns. Enemy opportunity fire still applies. Blocked troops try again rather
  than switching to an attacking plan. Built-in fort guns remain immobile.
- The automation row and its ancestors stay connected during AI redraw. Testing
  caught and fixed swallowed Stop clicks when a pointer was held across repaints.
- Phone cabinet overflow uses one scroll region. Notices and decorative SVG
  icons cannot intercept taps. Mouse/touch buttons retain their complete targets.

## Verification

- `game/test/map-combat-browser.mjs`: real menu clicks, End turn touch at 10%, 50%
  and 90% button height, 3x3 hit grids at five sizes, actual two-knight redeployment
  issuance/automatic selection, departure/arrival inspection, cancellation and
  explorer overlay. Combat controls at four sizes, Stop during a held pointer,
  both sides running over multiple turns, quick mop-up, saved results and all
  three mixed regiments fleeing. See `browser-result.json` and screenshots.
- `game/test/battle-polish-browser.mjs`: real movement/attack playback, unchanged
  committed state during effects, reduced motion and cleanup still pass.
- New exploration and withdrawal tests plus existing battle/AI/availability:
  37 targeted checks pass.
- Full 1,021-test suite: 1,020 passed on the first run; it caught the new survey
  module missing from offline precache. That entry was added and both offline
  dependency tests pass. The publication workflow reruns the complete suite.
- 51 runtime sprite mappings / 135 library entries validated. All five delivery
  checks pass. Export includes 424 runtime files, excluding tests/private data.

The live battle's action buttons passed read-only top/middle/bottom hit inspection.
The exact reported top-only behaviour was not reproduced there. The browser checks
and containment corrections do not substitute for physical Pixel/host testing.
No claim of whole-game visual acceptance, original AI parity or store readiness.
