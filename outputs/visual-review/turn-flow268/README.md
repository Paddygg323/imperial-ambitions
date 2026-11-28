# Turn handover and urgent warnings — 0.2.68

28 November 2026. Isolated synthetic campaigns; the player's browser save,
Android installation and Windows game were not touched.

## Result

- **End unit turn** spends none of the regiment's remaining movement and keeps
  unused reserved fire available for the enemy's turn. It selects the next
  available regiment. **End army turn** remains available to finish early.
- When no deployed regiment has a usable action, the existing side-handover
  command runs after the last animation. An attack with zero movement, light
  cavalry's remaining movement after firing, wall bombardment, useful general
  rally and retreat exit all keep their existing eligibility. Two trapped armies
  still reach the established battle time limit instead of looping forever.
- Ordinary campaign End turn starts resolution immediately. Only wartime enemy
  troops bordering the capital or an actionable zero-food situation open the
  compact warning. Research, labour, treasury, diet and waiting-unit ledgers are
  removed from that prompt. The player can return to act or end the turn anyway.
- Food checks combine existing stock, actual connected deliveries, already-paid
  inbound food and recruited consumers. More food must be connected and usable
  shipping must exist, including cargo reassignable from materials. Future trade
  bids alone do not count. No warning for shortages that shipping cannot fix.
- Trade remains locked during resolution. Incoming peace can be answered and
  resolution resumed; doing so retains the original pre-turn recovery snapshot.

## Verification

- `npm test`: complete unit suite passed; two additional boundary cases then
  passed with the final 11-case focused run. Main's release workflow repeats the
  complete suite before publication.
- `game/test/turn-flow-browser.mjs`: real touch commands in isolated Chromium;
  ordinary/neutral/urgent turns, cancel without state mutation, incoming peace
  and continuation, locked trade, per-unit end, final move/attack handover,
  exhausted-side reload and four layouts (320, 412, 915 and 1448 pixels).
- `game/test/combat-feedback-browser.mjs`: all 30 unit types move and attack;
  playback, surrender, health bands, skip, reduced motion, cleanup and results.
- `game/test/battle-polish-browser.mjs`: movement/shot effects use real commands
  without changing committed state; terrain controls and two layouts.
- `game/test/royal-battle-browser.mjs`: saved campaign battle, deployment,
  reload, retreat, results and return to campaign in three layouts.
- Asset mappings, game-only web build and all five delivery checks pass.
- Claude reviewed pasted changes and dependency excerpts. The first response
  could not inspect the checkout; follow-up evidence resolved its hypothetical
  concerns and found no concrete blocker. This was a code review, not visual or
  physical-device verification. Ports, timeout and diplomacy paths were checked
  by our executable tests; reserved enemy-turn fire intentionally remains.

The compact prompts and battle controls were inspected in browser screenshots.
Physical Pixel interaction and the wider unfinished art/store-readiness backlog
are not claimed complete. This update introduces no new combat statistics,
economic rules or generic warnings for unspecified dangers.

![Capital warning](capital-warning-phone.png)
![Actionable food warning](food-warning-phone.png)
![Unit turn control on a narrow phone](battle-320.png)
