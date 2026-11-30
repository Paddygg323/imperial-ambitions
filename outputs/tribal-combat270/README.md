# Original tribal combat rules — 0.2.70

30 November 2026. User instruction: “Match the original please.” Scope is tribal
regiment combat behaviour, following the durability/melee question. The separate
single-figure-versus-formation discussion is a recommendation, not an approved
visual change; formations and artwork are unchanged here.

## Rules and evidence

Policy ID `original-tribal-combat`, revision 1. Population: single-player tactical
battles, mobile tribal units and their European opponents. Objective: match the
original owner's stat adjustments, not competitive symmetry or new balancing.
Primary metric: exact matches / 1,364 isolated executable reference cases, with
zero mismatches required. Guardrails: unchanged European combat references,
no campaign save reset, no new casualties/RNG on load, existing commands and
animations still function. The previous revision used European values for tribes.

Read-only source: installed Imperialism II executable SHA256
`63346490c488d2a4ef528e3c0884d823e60ac59f602fa82657b39aa040253279`.
The executable itself is not included or changed. Captures are in
`game/test/native-tribal-reference.json`:

- 912 FireOn (`0x61c5d0`) cases: all 30 base regiment definitions, owner IDs
  below/above 12, healthy/broken targets, early infantry and mounted units in
  varied source/target terrain. Captured melee/ranged choice and physical/morale
  losses. Adjacency, fort crossing and empty general iteration supplied by harness.
- 180 actual turn-reset calculations (`0x61a176..0x61a1c7`): all base types,
  owners 11/12/21, healthy/broken states.
- 144 CalculateMoveMap (`0x618960`) executions: early infantry, European/tribal,
  healthy/broken, six terrain types, full/reduced allowance. Actual reachable-cell
  costs compared, with neighbour geometry supplied and UI refresh stubbed.
- 128 FleeUnit (`0x61a790`) cases: both fleeing and pursuing owner adjustments,
  four regiment types, fixed random draws, blocked/successful movement. Supplied
  movement and iterator stubs; this does not establish whole-game RNG parity.

| Unit | Melee | Ranged | Durability | Actual tactical allowance |
| --- | ---: | ---: | ---: | ---: |
| Tribal clubman | 2 | 0 | 3 | 3.1 |
| Tribal spearman | 4 | 0 | 5 | 3.1 |
| Tribal archer | 1 | 2 | 2 | 3.1 |
| European levy | 3 | 0 | 3 | 3 |
| European pikeman | 5 | 0 | 5 | 3 |
| European bowman | 1 | 3 | 2 | 3 |

**Correction to the earlier information-screen audit:** the original screen says
movement 4 for those tribal units, but both the actual turn reset and move-map
routine use base movement ×10 +1, giving 31 internal tenths rather than 40.
This release follows the executable's actual gameplay. That fractional remainder
normally does not buy another whole open-ground step. Broken European levy double
their allowance; tribal clubmen do not. Emplacements cannot move.

Tribal attack is base minus one, floored at zero ranged / one melee. Durability
and range are unchanged. All tribal defenders receive 20% damage reduction on
tactical terrain 1 and 2, where European trained light infantry already had cover.
Pursuit/surrender calculations use adjusted ranged power for both sides. Source
terrain costs and attack penalties retain the original category rules.

## Integration and limits

Campaign battle creation classifies each owner's original capital as Old/New
World; a European army overseas stays European. That classification is shared
with the art path. Current conquest of the capital does not change its original
continent. Tactical state persists the flag; campaign load restores it from the
country identity. Legacy remaining movement is adjusted once, preserving the
amount spent. HP, morale, fire/done flags, campaign orders and RNG are preserved.
The next normal side reset uses the corrected allowance. Repeated reloads do not
give additional movement. Tenths remain exact when consuming movement.

The tactical AI's existing policy now evaluates the same attack values as combat;
this does not claim the original AI strategy was reproduced. Unit information
shows the real remaining movement and corrected attack values. Armour arithmetic
still uses the unchanged base durability.

The existing initial garrison type/count audit remains valid. Embassy-dependent
Native Horsemen progression, full campaign RNG sequencing, and original setup
difficulty-to-minor-strength mapping remain separate gaps. These captures do not
claim a complete original-game emulator or entire-campaign parity.

## Validation

`tribal-combat.test.mjs` checks the native captures, actual campaign creation,
classification after conquest, command damage and movement, and legacy save
migration/idempotence. `tribal-combat-browser.mjs` checks all three native roles'
displayed stats, original captured casualties through the real attack prompt,
native art and desktop/phone layouts. Attack-confirmation browser regression
also exercises actual campaign battle save/reload. Screenshots are real runtime
captures in isolated browser contexts; no user save or installed app is touched.

All 1,004 unit tests passed. After the review tightened the shared movement
accessor to expose actual allowance, all 40 affected tactical/campaign tests
passed again; those include the 1,364 captured reference cases. Asset mappings,
the game-only export, and both browser checks passed. Claude reviewed supplied
source/diff and evidence, then a follow-up resolving its four concerns. No
remaining concrete blocker was identified in that evidence review. It was not
an independent visual playtest or a claim of complete campaign parity.
