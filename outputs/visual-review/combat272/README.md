# Province battlefield scenery and feedback — 0.2.72

The province perimeter is sampled from its actual terrain tiles, outside the
existing playable tactical cells. Continuous quieter ground, softened woodland
cover, distinct weapon rig motions and separated health/figure spacing are
presentation changes. No new source sprite or hand-painted pose sequence is
claimed. See VISUAL_DESIGN.md for hierarchy, roles and remaining limitations.

## Actual Claude play

Claude's direct browser tools were unavailable and its connector shell failed.
Instead Claude independently read observations and wrote UI commands to a file
relay. Codex's isolated Chromium executed those clicks, movement destinations,
attacks (including confirmation), end-unit/end-army commands and returned the
actual next position. The opposing side used the game's normal AI. Codex did not
choose Claude's tactics or substitute human-side AI. All were disposable battle
fixtures, not player campaigns. No existing save or browser profile was touched.

The observations include static screenshots and live structured battle state.
This verifies actual orders and responses, but is NOT a claim that Claude saw
continuous animation, used a physical phone, or played an entire campaign.
The unit/motion browser tests independently observe playback and cancellation.

- Baseline open field: England victory, round 7.
- Updated tribal encounter: Cherokee victory, round 9; both English regiments fled.
- Updated fortified encounter: France victory, round 6; England's artillery
  and rifle infantry fled. France's emplacement held the position.

Commands and actual resulting observations are in `play/`. First two sessions
exposed relay-batching mistakes: a redundant Done was applied after automatic
selection, or attempted during automatic handover. The relay was corrected to
wait for that transition and reject unavailable commands; no game rule changed.

## Verification

- All 33 European/tribal appearances: one figure through movement/attacks,
  health states, surrender, skip/cleanup, reduced motion and three layouts.
- Existing mixed-terrain movement/shot presentation checks passed.
- New province scenery checks: five actual province terrain profiles; inert
  surround; full overview fits; 412px phone; critical pose; aim/reload states;
  unchanged battle/campaign state and no browser errors.
- Actual saved campaign load, overview and reload retain the correct province
  surround and unchanged battle state.
- The legacy `campaign-battle-browser.mjs` uses removed diplomacy controls and
  fails before battle at its old declaration assertion. It is not counted as a
  passing check; the new focused campaign-load check above verifies this change.
- Automatic post-animation side handover/per-unit Done: four layouts pass.
- All 1,007 unit tests pass, including three new province sample tests. A missing
  new-module precache entry found during the first run was fixed before this full
  successful rerun. Final CI/public revision is checked before publication is
  declared complete.
- Asset references: 51 runtime mappings and 135 library entries validated.
- Delivery: five checks pass. Initial localhost networking was blocked by the
  shell sandbox; rerunning with network permission passed.
- rules-unchanged.json records twelve unchanged core rule-module hashes against
  the previous release. Changes do not alter terrain obstacles or outcomes.

Owner visual acceptance and physical Pixel comfort remain outstanding. This is
not a whole-game/store-readiness claim. Existing fort art and civilian animation
are outside this scoped refinement.

## Follow-up from actual play

The original critique is preserved in claude-play-review.md, including its
mistakes. Escaped regiments are surviving campaign troops, not permanent losses;
armyEliminated refers to removal from the field. The result view now explicitly
separates field/reserve/withdrew/killed/captured, retaining existing results.
Opportunity fire and counterattacks receive a named callout, including a static
reduced-motion notice. A second thin morale strip and wavering pennant communicate
morale separately from HP, without a wall of numbers under every unit. Gates get
a stronger text label and overview grid contrast increases slightly. Terrain
help explains the existing cost/C cover overlay. Retreat text explicitly states
that withdrawal is exposed to enemy fire; no invulnerability or rule change.
Finished battles no longer say the opponent is still taking its turn.

The dropped post-finish command was the relay's batch stop, not a game defect.
The reusable relay now reports subsequent queued orders as skipped and allows
post-result view controls. Root setup/stop commands are identified in play/index.json.
The final corrections are verified through real UI actions in the focused browser
check; Claude's full completed battles preceded these last text/feedback changes.

Final local-grid refinement: stronger normal-view outlines now meet at the
existing cell positions, with no movement or hit-target changes. Gate-caption
visibility is asserted on a real loaded/reloaded fortified campaign fixture.
