# AI temperaments, research spending, expeditions and New World trade

10 December 2026. `balance_policy_id: ai-temperaments`, revision 3 (revision 2:
7 December). Also `ai-minor-partnerships` revision 3 (see
`AI-TRADE-PARTNERS.md` for revision 2).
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

## Revision 3: growth chain, ports, timber and Old World war

### Owner direction (December 2026)

- Iron first: about 4 iron a turn in the medium term, bought for the first
  10–20 turns, with Italy or Switzerland as favoured iron partners; home iron
  before the New World. Wool follows a couple of iron mines. Workers come from
  food and fabric, and builders grow with the economy.
- Military-minded powers get a riches hint. The AI recruits slightly faster
  than a good player. Computer powers start with $12,000, as in the original
  (`0x503585..0x5035c1`); no extra funds.
- No ports until New World provinces are conquered: they are expensive, and
  homeland resources connect to the capital by road. The one homeland use is
  late-game fishing when livestock to develop runs short.
- Powers should not be short of cash; they should export goods and take New
  World provinces. Old tests written for the old economic rules were scrapped.
- Every nation plays a different timber strategy. If all of them bid for
  timber, the price rises and kills the strategy of buying timber, milling it
  into lumber and selling it. A power with easy timber of its own should not
  buy it.

### What changed

- **Ports**: computer powers build ports only in overseas provinces, plus one
  homeland fishing port during a grain or meat emergency once no homeland farm
  or ranch can be developed further (`ai-infrastructure.mjs`).
- **Timber** (`ai-timber-strategy.mjs`): the two computer powers with the
  fewest homeland timber tiles are lumber traders. They buy timber (stock 10)
  only while lumber or paper sells for at least $40 over two timber, mill it
  and export lumber. Others mill their own timber with idle labour, and bid
  only when they have none left or as an emergency below 2.
- **Research**: the lead goal project is funded first, keeping $1,000; other
  projects at the minimum step when they are on the goal path, rival-known or
  money is plentiful. Military powers take Road Construction right after Horse
  Artillery.
- **Army growth**: the next standing-army regiment's goods are kept in stock,
  except fabric, which workers need. Tribal landings use five regiments
  (traces showed three-regiment landings losing about half the time, each loss
  costing a worker). Stale beachhead orders release their ships.
- **Old World war**: a power with Road Construction, a Horse Artillery regiment
  and its campaign strength turns to Europe after securing any missing
  skilled-workforce crop, instead of taking tribal coasts indefinitely. It
  prefers a European border or reachable European coast; a rival's colony only
  when Europe offers no target.
- **Siege goods**: every Old World province has a fort, so a campaign needs three
  Horse Artillery (4 bronze, 3 horses) and a firearm regiment. Once Horse
  Artillery is known and the army reserve wants bronze, copper and tin are bid
  first. Upgrades leave one gun's goods while the objective lacks guns, and a
  missing gun is not replaced by cheaper arquebusiers.
- **Siege battles** (`battle-ai.mjs`, no rule changes): attacking infantry meets
  defenders who sally outside an intact wall. The manual's bait diversion
  applies whenever a live emplacement remains. Siege guns fire on a live
  emplacement (native `LaFireOn`: a broken emplacement collapses the wall in
  front of it) instead of bombarding a full 150-point section at 5 a shot.
- **Campaign state**: a war counts as an Old World war only against a living
  power or a minor that still holds Old World land; `s.wars` keeps pairs with
  eliminated powers, which had kept every winner on a permanent war footing
  (two guards in every province). Old World seas are charted from the start
  (`seaKnowledge`); the declaration and invasion route checks no longer require
  them in `seenSea`, which records only discoveries.
- **Staging**: the siege line plus the declaration's two-regiment reserve is
  counted apart from the guns, and line regiments are brought from Old World
  provinces above their guard.
- **Market prices**: computer powers do not bid for or buy a good priced above
  three times its starting price, and every purchase keeps $2,000. By turn 200
  iron had reached $3,917 and cast iron $1,285, and powers bought into debt.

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

Revision 3 full games (10 December): all six powers computer-controlled,
`ports` transport, seeds 777 and 5091, every campaign battle resolved by the
battle AI, branch at `818a344`.

| Measure | Seed 777 | Seed 5091 |
| --- | --- | --- |
| Winner (42 of 83 Old World provinces) | Sweden, turn 370 | Holland, turn 379 |
| Powers eliminated by capital loss | Portugal, Holland, England | England, Portugal, Spain, France |
| Battles (captures), turns 1–100 | 3 (3) | 5 (1) |
| Battles (captures), turns 101–200 | 19 (15) | 23 (8) |
| Battles (captures), turns 201–300 | 38 (27) | 40 (25) |
| Battles (captures), whole game | 88 (56) | 111 (63) |

- First Old World declarations come at turns 81–88 (Spain on Portugal on both
  seeds). Before revision 3, no power won by turn 300, and the leader held
  20 provinces with $70,000 unspent.
- Two engine crashes after turn 270 (alliance and call-to-war ratings
  forecasting an eliminated ally) were fixed on the branch.
- Victory needs about 370–380 turns; 300 turns is not enough on either seed.
