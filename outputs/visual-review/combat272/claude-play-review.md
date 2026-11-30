# Imperial Ambitions — Fortified Battle Playtest (commandfiles 0201–0208)

Played via the file relay only (Write on `commands/02NN.json`, Read on the resulting `02NN.json` +
`latest.json` + `02NN.png`). No shell/browser tools were used or available; every move below is a
real relayed UI action and its real logged result, not a simulated or guessed outcome.

## Scenario

England (2 units: `e0` Field Artillery, `e1` Rifle Infantry) attacking a French fortification
(level 1, 9 wall segments @150 HP each, 3 gate sections) defended by `d0` Musketeer and an emplaced
`royalArtillery` fort gun. Starting state: `0200-updated-fort.json`.

## Result: **France wins, round 6, reason `armyEliminated`**

Both English units ended the battle at 0 morale and fled the map ("Escaped"); the fort was not
breached (wall segments still 150/150 except one at 145/150 from a single stray shot) and the
Royal Artillery survived the battle at 63/100 HP, 24/100 morale.

## Turn-by-turn (actual relayed actions and actual logged results)

1. **0201** — `select e0`, `attack` musketeer (tile 216): hit for 24 physical / 49 effective
   (morale) damage, plus 5 incidental wall damage to an adjacent gate. Selection auto-advanced to
   `e1`.
2. **0202** — `e1 attack` Royal Artillery (tile 302): hit for 15/30. In the enemy phase that
   followed, the Royal Artillery fired on `e0` (not `e1`) **twice** — one regular shot plus one
   flagged `"opportunity"` shot, 26/53 each — while the musketeer closed from tile 216 to 213 and
   landed a third hit (18/37) on `e0`. That's 143 morale damage in one enemy phase against a unit
   that hadn't even been the one to act. `e0`'s morale hit 0, it fled to tile 234 (`state: fleeing`).
3. **0203** — `e1 attack` musketeer (tile 213): 31/63, breaking the musketeer's morale; it fled
   back toward 216. Royal Artillery retaliated on `e1` for 16/32. `e0` continued fleeing and
   escaped the map entirely (`tile: null`, removed from play) — permanent loss of that unit.
4. **0204** — `e1 attack` Royal Artillery: 12/25. The already-routed musketeer escaped off-map on
   its own. Royal Artillery retaliated on `e1` again: 13/27 (`e1` now 71 HP / 41 morale).
5. **0205** — `e1 attack` Royal Artillery: 10/21 (gun down to 63 HP / 24 morale). Royal Artillery
   retaliated: 11/23, dropping `e1` to 60 HP / **18 morale** — critical.
6. **0206** — Given `e1`'s critical morale and the gun still at 63 HP with no reinforcements
   available, I called `retreat` rather than risk one more exchange. The Royal Artillery still got
   a free ranged shot mid-withdrawal (11/23) that finished breaking `e1`'s morale; it then
   auto-fled and escaped the map the same way `e0` had. **Outcome: France wins, `armyEliminated`.**
7. **0207–0208** — Post-battle, non-mutating UI inspection only (`phone`, `desktop`, `terrain`) to
   evaluate layout at different viewports; no combat state changed.

Tactical note for anyone replaying this exact setup: the Royal Artillery's return fire is
consistently 1.5–2x harder-hitting in effective (morale) terms than in raw HP terms, and it is not
a "my turn, your turn" exchange — it can land multiple shots against whichever English unit is
exposed in a single enemy phase, independent of who attacked it. Opening with the mobile artillery
piece in the open, as I did round 1, is what got it focus-fired down almost immediately; in
hindsight I'd have screened it behind the rifle infantry or kept it at maximum range from the start
rather than advancing it to point-blank range of an emplaced gun turn one.

## Critical UI/visual findings (be skeptical of all of these — no invented scores)

1. **Misleading post-battle summary.** The result screen reads "France wins / England: 2
   surviving, 0 lost / France: 1 surviving, 0 lost." Both English units are flagged `"Escaped"`
   with 0 morale in the exact same screen — i.e., routed off the battlefield in defeat — yet
   "surviving, 0 lost" reads like a draw or a minor win. "Surviving" needs to mean something
   different from "routed off the map," or the label needs to change (e.g. "Escaped (routed)" vs.
   "Destroyed" vs. "Held the field").
2. **Opportunity fire is invisible in the UI.** The Royal Artillery landed a double hit on `e0`
   (regular + `"opportunity"`) in a single enemy phase. This is a huge swing (an extra ~50 morale
   damage) and the only place it's visible at all is the raw JSON event log — there is no on-screen
   callout distinguishing a bonus/opportunity shot from an ordinary one. A player relying on the
   visible health/morale bars going into the enemy phase has no way to anticipate this.
3. **Ground/terrain readability at zoom-out.** Hex boundaries are faint almost to the point of
   invisibility against the grass texture at the standard zoomed-out view (see `0201.png`); there's
   no cover/sightline overlay, so I could not visually judge whether `e0` was exposed before it got
   punished for exactly that. Scattered bush/tree clusters are purely decorative — they don't
   visibly correspond to any terrain-cost or cover value shown on-screen.
4. **Single-figure units vs. imposing fort art.** Each "regiment" is one sprite (one cannon, one
   musket-man) standing next to a multi-section crenellated wall — readable, but the health/morale
   indicators under each figure are thin, low-contrast slivers with no numeric label on the map
   itself; you must click the unit and read the right-hand panel to get real numbers. For a game
   about tracking attrition closely (which is exactly what decided this battle), that's a real
   friction point.
5. **Gates are visually indistinguishable from plain wall.** The only way I could tell tile 214 was
   a "Defender gate" and not a generic "Fort wall, bombard here" segment was the text label in the
   JSON `targets` array — on the map itself the gatehouses and the crenellated wall sections use
   near-identical art at mid-zoom.
6. **Phone layout (tested via `{"action":"phone"}`): works well.** It reflows cleanly into a single
   vertical column (banner → summary → map → unit roster → help text), the map stays legible at a
   reduced width, and nothing gets clipped or overlapped. This is the one unambiguous "good" finding
   from this session — no corrections needed here.
7. **A queued action was silently dropped.** Command `0208.json` requested two actions,
   `[{"action":"desktop"},{"action":"terrain"}]`. The `results` array in the response only contains
   the `desktop` result (`ok: true`); `terrain` neither appears as executed nor as an error, and the
   screenshot is visually identical to the prior desktop view. If an action can't run in a given
   phase, it should be reported as a no-op/error, not silently vanish from the results array — this
   could hide a real action failure during a longer play session.
8. **"Retreat" doesn't behave like a safer alternative to just continuing to fight.** Calling the
   explicit `retreat` action on a unit at critical (18) morale still let the stationary enemy gun
   get one more full-power ranged shot at it mid-withdrawal, which is what actually broke its
   morale and triggered the same automatic flee/escape sequence as an ordinary in-combat rout. If
   retreat is meant to reduce risk relative to continuing to attack, nothing in the log or the UI
   indicates that it does — functionally the outcome here was identical to doing nothing and losing
   a straight morale check.

## Recommended concrete corrections

- Rename/recategorize the post-battle tally so routed/escaped units in a loss aren't reported as
  "surviving" alongside the "X wins" banner.
- Surface opportunity/bonus attacks explicitly in the event feed and on-screen (not just as a
  `"kind": "opportunity"` field buried in raw JSON).
- Raise hex-grid line contrast at the default zoomed-out view, and add a cover/exposure indicator
  per tile so a player can judge risk before advancing a unit into the open.
- Put numeric HP/morale directly under each battlefield sprite, not only in the side panel.
- Give fort gates a distinct icon/color from plain wall segments so breach points are identifiable
  without reading a data label.
- Make dropped/invalid queued actions appear explicitly in `results` (e.g. `"skipped"` or an error
  reason) instead of being omitted.
- Either give `retreat` real mechanical protection (reduced hit chance/damage while withdrawing) or
  document clearly that it doesn't prevent a final shot, so the player isn't misled into thinking
  it's a safer move than it is.
