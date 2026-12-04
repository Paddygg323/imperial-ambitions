# AI trade partnerships and spending

4 December 2026. `balance_policy_id: ai-minor-partnerships`, revision 2.
Scope: computer Great Powers in solo and multiplayer, early and later campaigns.
Human orders, trade settlement, research costs and diplomatic acceptance rules
are unchanged. This is an authored rebuild policy, not recovered original AI.

## Objective and policy

Concentrate diplomatic spending on at most two useful independent Old World
minors, preserving starting capital rather than treating it as spare income.
Revision 1 ranked developed tiles and relations, allowed one overture every
turn across unlimited targets and reserved only $2,000 plus one research turn.
Revision 2 changes these decisions:

- Rank connected minor exports against shortfalls in the AI's domestic incoming
  goods and warehouse buffers. Only value advanced inputs once the corresponding
  manufacturing technology is available. Hidden New World deposits are not read.
- Existing offices occupy the two partnership slots, limiting repeated new
  openings as shortages fluctuate. Existing legacy offices are preserved, but
  only two selected useful relationships receive new attention. War, elimination
  or subjection can remove an eligible partner. Boycotts are retained.
- Keep $4,000 for development/expeditions plus 20 turns of net research spending.
  Research uses the larger of current funding or $300. Income offsets use half
  the lower of current and previous recorded receipts; credit is not income.
  This is a conservative spending threshold, not a guarantee that the separate
  economy/research planner preserves that balance after this planner returns.
- Pay $500 for a consulate only from surplus above that reserve. Embassy upgrades
  additionally need relations 150+, conservative income covering research, the
  existing technology prerequisite and $2,000 surplus beyond their $1,000 cost.
- Offer pacts through normal rules. Invite a minor only at relations 250+, with
  no live rival within 10 relation points and no third-party war. This avoids the
  earlier repeated invitations at relations 200–249 that could never succeed.

## Trade subsidies

Established selected partners can receive 5% or 10%. Compare the existing
relation/office/subsidy preference scores, choosing the smaller affordable step
that beats rivals, or the best affordable capped step if neither wins. Ties are
not a guaranteed favoured-partner result; the game's existing tie rules apply.

The maximum estimated per-turn cost is free merchant cargo multiplied by the
highest current commodity price and the subsidy percentage. Its allowance is the
smaller of one twentieth of surplus or 10% of conservative income plus $25. Using
the full cargo bound for each candidate is intentionally conservative; the same
cargo cannot all be spent with both partners simultaneously. Without free cargo
or budget the rate is zero. Unselected surviving minors lose old subsidies; dead
countries' inert policies are left alone. No grant or upfront subsidy charge is
invented. Actual deals use existing prices: at 5%, a $100 import costs $105 and a
$100 export earns $95. At 10%, those become $110 and $90.

## Evidence and limits

Primary metric: diplomatic office outlay per AI nation over the first 24 planning
turns without income. Guardrails: at most two selected partners, no early embassy
spree, no borrowing for diplomacy, research/expedition reserve checks, no human
orders, normal trade prices and save/resume without duplicate spending.

Focused fixed-state scenario: France with starting cash, no receipts and embassy
technology completed 24 planning iterations with two consulates, $1,000 office
outlay, no embassies and no third partner. This holds the economy constant to
isolate diplomacy; it is not a full campaign survival test.

A separate seeded campaign ran 24 full turns (120 AI-nation turns). Every power
had one or two consulates, no embassies and no subsidised partners during this
cash-constrained run. Funded fixtures separately verified positive subsidies,
actual import/export price changes, cancellation and human protection. The
1,040-test rules suite passed; focused policy tests were rerun after the final
technology/retired-country guards.

The full campaign also exposed a separate economic limitation: France and Spain
had zero research funding at turn 24, while other powers had little cash. The
existing economy planner's research spending and income development need a
separate long-horizon audit. This change prevents diplomatic proliferation; it
does not certify overall AI economic competence or a complete balanced campaign.
The 24-turn run preceded the final advanced-input/retired-country guards; those
guards have focused rerun coverage rather than another complete campaign run.
