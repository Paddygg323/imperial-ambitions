# AI temperaments, research spending, expeditions and New World trade

7 December 2026. `balance_policy_id: ai-temperaments`, revision 2. Also
`ai-minor-partnerships` revision 3 (see `AI-TRADE-PARTNERS.md` for revision 2).
Scope: computer Great Powers in solo and multiplayer. Human orders and the
research, trade, development, diplomacy and combat rules are unchanged. This is
an authored rebuild policy, not recovered original AI.

## Owner direction

Revision 1 (review of the minor-partnerships revision 2 audit): spending $900 a
turn on research from the start is wasteful, because an early technology lead
means little and income takes roughly twenty turns to become reliable. Early on
every power should fund all three research projects at the minimum step,
raising spending only once income is stable. Selling early is usually a bad
play, so powers sell only surplus harvests or when short of money. The AI should
find a gold, gem or diamond province.

Revision 2 (review of revision 1):

- Personalities must not be drastically different. A power's financial and
  strategic situation comes first. Paddy funds the minimum step more than half
  the time, drops to zero and researches what rivals already know when money is
  tight, and raises spending on one decisive technology when money is plentiful.
- Some powers are more mercantile than others. The less mercantile powers
  favour military technology and are slightly readier to declare wars that make
  sense, against Great Powers and minors alike.
- The New World conquest gates were invented. Road Construction (tech 45) only
  doubles road capacity, and no original rule requires a strength of 14. There
  is no Old World war early, so all starting regiments can sail. Paddy takes a
  first province after 4–5 turns with the three starting regiments; the
  original AI is slower, but not by 30 turns.
- Two Old World powers per campaign should be merchant-minded: they get a
  Merchant as soon as possible and roughly know where one New World tribal
  capital lies. Their ship sails from turn 1, finds that tribe, and they build
  the relationship from about turn 5, then buy and develop land for overseas
  profits.

## Temperaments

`game/ai-temperament.mjs` derives each power's profile from the campaign seed.
No save data is added; the assignment is stable across reloads and differs
between campaigns. Older saves without a preference seed use the fixed seed
`0`. Multiplayer views already blank the seed, so players cannot compute
rivals' profiles. Each campaign uses all six profiles once:

| Profile | Research drive | Trade drive | Military-minded |
| --- | --- | --- | --- |
| Martial | normal | cautious | yes |
| Mercantile | normal | mercantile | no |
| Mercantile | low | mercantile | no |
| Inventive | high | cautious | yes |
| Steady (2) | normal | normal | yes |

Drive only nudges thresholds by about 20–25%.

## Research spending

`aiResearchPlan` in `game/ai-research.mjs` chooses a financial state each turn.
The cash thresholds are multiplied by 1.25, 1 or 0.8 for low, normal and high
research drive.

- **Tight**: cash below $3,000, or below $6,000 while each of the last two
  turns' receipts was below the committed research funding. Only projects that
  another living power already knows are funded, at the minimum step, so the
  diffusion bonus does the work. Others pause at zero.
- **Normal** (most of the game): every project at the minimum step above zero.
- **Plentiful**: income established (three recorded turns with at least $300
  in receipts) and cash of $10,000 or more. The first goal-path project gets up
  to three steps, within 35% of conservative income plus 1/20 of cash above
  $4,000.
- The planner never commits the last $2,000 of cash and never borrows.
- Research goals: mercantile powers research Merchant Companies (22) and then
  Diplomatic Expertise (12) first. Military-minded powers pursue the earliest
  army upgrade before Road Construction. Others keep Road Construction first.
- Human research funding is unchanged.

Each nation's last four turns of receipts (sales, riches and overseas profits)
are recorded in `incomeHistory`, validated on load and removed from other
players' multiplayer views.

## New World expeditions (no invented gates)

`game/ai-campaign.mjs`, `ai-military.mjs`, `ai-siege.mjs`, `ai-invasion.mjs`.

- Without an Old World war, a power with a charted tribal coast reachable by
  fleet targets the richest surveyed riches province, otherwise the weakest
  tribal coast (no fort, then the smallest visible garrison). Tribes with a
  pact, or with a living investor other than the power itself, are excluded.
- Road Construction and the strength/worker thresholds apply only to Old World
  targets. There, military-minded powers declare at strength 12 and $1,200;
  others need strength 14 and $1,500.
- No home garrison is kept unless the power is at war in the Old World or an
  enemy army stands next to its capital. An unfortified tribal target needs a
  three-regiment line (four otherwise), so the starting regiments can sail.

## Mercantile New World trade and investment

`game/ai-new-world-trade.mjs`, `ai-exploration.mjs`, `ai-diplomacy.mjs`,
`ai-investment.mjs`, `ai-explorers.mjs`, `ai-infrastructure.mjs`.

- Each mercantile power is given the rough area of one New World tribal
  capital: the closest by sea, with the two powers taking different tribes.
  This is a deliberate AI advantage and never reveals deposits. Its exploration
  ship heads there from turn 1 through charted seas.
- Once the tribe is discovered, a consulate opens when the diplomacy budget
  allows (in addition to the two Old World partners). Once Diplomatic Expertise
  is known, an embassy opens when cash covers the $1,000 cost plus $3,000. The
  research reserve does not apply, because the embassy is what allows land
  purchase. There is no relation threshold and no trade subsidy for the tribe.
- A mercantile power with Merchant Companies recruits one Merchant when it
  keeps $2,000 after paying. Other powers recruit one only with an established
  income and a New World embassy.
- With the consulate or embassy, the explorer surveys the tribe's revealed
  mineral land first. The Merchant buys the best eligible tile while keeping
  $2,000: tiles already inside the tribe's transport catchment first, riches
  before other resources, then the town.
- Builders develop purchased land with the same scores as owned land. Engineers
  extend tribal roads toward developed purchases outside the tribe's catchment,
  after domestic connection work. Overseas profits need delivered output there.

## Selling and riches (unchanged from revision 1)

- No early-sales supplement: the native export routine already sells surpluses
  and sells more when short of money.
- Builders value prospected silver, gold, gems and diamonds at 30 plus one
  tenth of the unit price once iron and timber are flowing. After home mineral
  surveys, explorers survey revealed New World hills and mountains nearest
  first.

## Evidence

Unit tests: `ai-temperament`, `ai-research-policy`, `ai-expedition`,
`ai-new-world-trade` and `ai-investment` in `game/test/`, plus updated military,
research-goal and economy tests. The full suite passes.

All-AI audits: 48 turns, `ports` transport, seeds 123 and 777, with every
campaign battle resolved by the battle AI. Baseline: `main` at `be6a903`.
Revision 1 runs stopped at the first pending battle, but none occurred within
48 turns.

| Measure (both seeds, all six powers) | Baseline | Revision 1 | Revision 2 |
| --- | --- | --- | --- |
| Research spending, turns 1–20 | $11,800–14,700 | $7,000–7,500 | $4,800–8,000 |
| Cash at turn 21 | −$393 to $865 | $3,406–6,308 | $2,643–5,856 |
| Turns in debt (of 48) | 2–14 | 0–3 | 0–5 |
| Technologies at turn 48 | 15–23 | 15–18 | 15–18 |
| Developed tiles at turn 48 | 19–29 | 20–24 | 20–29 |
| First New World conquest | none | none | turn 5–7 |
| Powers holding New World land at turn 48 | 0 | 0 | 4 of 6 (seed 123), 3 of 6 (seed 777) |
| Mercantile consulate with its tribe | none | none | turn 2–4 |
| Mercantile embassy and first purchase | none | none | turn 21–24 (one at 48) |
| First overseas profit | none | none | turn 36 and 46 (seed 123) |

- Conquests by turn: seed 123 Portugal 7, Sweden 8, France 10, England 15;
  seed 777 England 5, Spain 8, France 9. 25 battles a run, almost all tribal.
- Holland (seed 123) earned riches income from turn 34 from purchased land.
- Open: conquered riches deposits are not yet mined within 48 turns (six
  owned and none mined across both seeds); France and Sweden still run short of
  cash; Merchant Companies and Diplomatic Expertise delay embassies to about
  turn 21; no Old World wars occur within 48 turns.
- The audit harness converts England to computer control and assigns its
  historical ministers. The results diagnose AI behaviour and do not certify
  competent play.
