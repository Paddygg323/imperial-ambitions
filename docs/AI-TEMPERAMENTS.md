# AI temperaments, research spending and early income

7 December 2026. `balance_policy_id: ai-temperaments`, revision 1. Also
`ai-minor-partnerships` revision 3 (see `AI-TRADE-PARTNERS.md` for revision 2).
Scope: computer Great Powers in solo and multiplayer. Human orders and the
research, trade, development and diplomacy rules are unchanged. This is an
authored rebuild policy, not recovered original AI.

## Owner direction

Paddy's review of the revision 2 audit: spending $900 a turn on research from
the start is wasteful, because an early technology lead means little and income
takes roughly twenty turns to become reliable. Powers should behave slightly
differently: some chase favoured trade partners harder, others push technology.
The AI should find a gold, gem or diamond province. Follow-up correction: early
on every power should fund all three research projects at the minimum step,
raising spending only once income is stable; and selling early is usually a bad
play, so powers should sell only surplus harvests or when in financial difficulty.

## Findings that motivated the change

Baseline: unmodified `main` at `be6a903`, all six powers computer-controlled,
`ports` transport, seeds 123 and 777, 48 turns.

- `planEconomy` funded every research slot at three steps ($300 per slot, $900 a
  turn) whenever cash exceeded $500, regardless of income. Every power spent
  $11,800–14,700 on research in turns 1–20, more than its $12,000 start; cash
  fell below $1,000 by turn 11–14. Research then went unfunded for 11–26 of 48
  turns and powers spent 2–14 turns in debt. All powers had 12–14 technologies
  at turn 21: no variety.
- Research progress grows with log2(1 + funding steps). Three steps cost three
  times as much for twice the speed, so each technology costs 1.5x. Technologies
  that other powers already know progress faster for followers.
- The revision 2 diplomacy reserve protected 20 turns of research, but the
  separate economy planner ignored it.
- AI builders gave no development value to silver, gold, gems or diamonds, so
  they never mined them. Riches exist only in New World tribal provinces, and
  explorers ranked overseas tiles only by how much new map they reveal.
- Early income is mostly blocked by having little to sell: food is not a trade
  good and starting stocks of tradeable goods sit at their reserves. The native
  export routine sells little while starting cash is high.

## Temperaments

`game/ai-temperament.mjs` derives each power's profile from the campaign seed.
No save data is added; the assignment is stable across reloads and differs
between campaigns. Older saves without a preference seed use the fixed seed
`0`. Multiplayer views already blank the seed, so players cannot
compute rivals' profiles. Each campaign uses all six profiles once:

| Profile | Research drive | Trade drive |
| --- | --- | --- |
| Scholarly | high | cautious |
| Inventive | high | normal |
| Balanced (2) | normal | normal |
| Mercantile | low | mercantile |
| Thrifty | low | normal |

## Research spending

`aiResearchFunding` in `game/ai-research.mjs`:

- **Before income is established**: every power funds each of its research
  projects at the minimum step above zero, whatever its temperament (owner
  correction: this is clearly optimal early). At $100 a step this is about
  $300 a turn instead of $900. Drive matters only once income is stable.
- **Established income**: at least three consecutive recorded turns each
  earning $300 or more (`incomeEstablished`). Then the research budget is 20%,
  35% or 50% of conservative income (the lowest of the last four turns), plus
  1/20 of cash above a $4,000 development reserve. It is never less than the
  early plan. Every project receives one step; further steps, up to 1, 2 or 3
  per project, go only to goal-path technologies.
- The funding planner reserves $2,000 in working cash and uses no credit.
  Turn settlement uses the shared research rule, `spendableCash`, which
  includes credit. Later purchases in the same turn can bring cash below
  $2,000.
- Human research funding is unchanged.

Each nation's last four turns of receipts (sales, riches and overseas profits)
are recorded in `incomeHistory`, validated on load and removed from other
players' multiplayer views. For older saves, diplomacy can use the last turn's
income while history is empty. Income establishment requires at least three
recorded turns that meet the receipts threshold.

## Trade drive (minor partnerships revision 3)

Normal drive keeps revision 2's thresholds. Diplomacy now budgets with half
the lowest receipts from the last four recorded turns. Revision 2 used the
just-completed turn. This deliberately more conservative measure can delay
embassies and subsidies.

- **Cautious**: courts one partner and offers no subsidies until its income is
  established; then behaves as normal.
- **Mercantile**: keeps a smaller reserve ($3,000 plus 12 turns of net research
  instead of $4,000 plus 20), has twice the subsidy allowance, takes the larger
  affordable 10% subsidy to secure a clear lead, and upgrades to an embassy at
  relations 120 with a $1,000 buffer instead of 150 and $2,000.
- The limit of two selected partners, the pact and empire-invitation rules and
  human protection are unchanged for every drive.

## Early sales and riches

- **Selling**: no early-sales supplement. Owner correction: selling early is a
  bad play, because resources should snowball the economy. Powers sell only
  what they harvest beyond their needs, or more when short of money. The
  existing native export routine already does both (its money-want factor
  rises as available cash falls), so it is unchanged. Keeping research spending
  low preserves the cash that would otherwise force distress sales.
- **Mining riches**: builders value prospected silver, gold, gems and diamonds
  at 30 plus one tenth of the unit price, above ordinary buffers, once iron and
  timber are flowing. Engineers use the same scores to connect them.
- **Finding riches**: after home mineral surveys, explorers survey revealed New
  World hills and mountains (mineral terrain) nearest first, before scouting
  further. Only visible terrain is used; the deposit's identity stays hidden
  until surveyed.
- **Acquiring riches**: after the skilled-workforce crop objective, the overseas
  campaign objective targets the tribal province with the most valuable surveyed
  precious deposits, unless the power already owns an unmined one. The existing
  readiness, investor, war and fleet conditions still apply, so this is a
  mid-game target. Buying land through an embassy is not yet used by the AI.

## Evidence

See the comparison table in the section below. Unit tests:
`game/test/ai-temperament.test.mjs` (assignment, research budget, income
history and validation, cautious and mercantile diplomacy, explorer surveying,
riches objective). The existing diplomacy tests use the normal temperament.

## Results

All-AI audits ran for 48 turns with `ports` transport and seeds 123 and 777.
The baseline was `main` at `be6a903`.

| Measure (both seeds, all six powers) | Baseline | Revision 1 |
| --- | --- | --- |
| Research spending, turns 1–20 | $11,800–14,700 | $7,000–7,500 |
| Cash at turn 21 | −$393 to $865 | $3,406–6,308 |
| Turns with no research funded (of 48) | 11–26 | 0–14 |
| Turns in debt | 2–14 | 0–3 |
| Technologies at turn 21 | 12–14 | 12–15 |
| Technologies at turn 48 | 15–23 | 15–18 |
| Developed tiles at turn 48 | 19–29 | 20–24 |
| Riches deposits surveyed | 0–1 | 0–8 |
| Riches deposits owned or mined | 0 | 0 |
| First sale | turn 4–5 | turn 8–11 |

- France has four workers at turn 21 and still runs out of research money for
  13–14 turns. Its weak economy needs separate attention.
- Powers hold roughly $3,000–6,000 at turn 21. Development at turn 48 is
  similar or slightly lower. How powers should spend those reserves on
  development remains open.
- No power conquers or mines a riches province within 48 turns. The conquest
  planner's readiness conditions target the mid-game, and the AI does not yet
  buy land through an embassy.
- Technology totals are lower at turn 48 because powers reach established
  income (three consecutive turns with at least $300 in receipts) late or
  intermittently.
- The audit harness converts England to computer control and assigns its
  historical ministers. The results diagnose AI behavior and do not certify
  competent play.
