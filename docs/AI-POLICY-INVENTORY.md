# Computer player policy inventory

7 December 2026. Working tree of branch `ai-temperaments`, including the
uncommitted riches-mining, turn-1 conquest scouting and horse-artillery changes.

Paddy's rule: every computer-player behaviour must come from the original game
or be approved by Paddy. This document lists every authored AI rule and labels
it:

- **O**: original. The code cites a recovered original routine (address) or the
  manual.
- **A**: approved direction. Paddy asked for this behaviour (chat, backlog items
  11–22, `AI-TEMPERAMENTS.md` owner direction).
- **A+I**: the direction is approved, but the numbers or method were chosen by
  us (Claude or Codex), not by Paddy.
- **I**: invented. Neither original nor approved. Needs Paddy's decision.

Classification was done by reading the code and documents (four read-only Codex
reviews, checked by Claude). "Documented" in `AI-TRADE-PARTNERS.md` or
`AI-TEMPERAMENTS.md` is not approval unless the owner-direction section says so.

## Summary

Approximate count of distinct rules found by the review:

| Area | Original | Approved direction | Direction approved, numbers invented | Invented |
| --- | --- | --- | --- | --- |
| Army recruitment, upgrades, war and invasion | 8 | 0 | 9 | 21 |
| Economy, research, trade, transport, building | 3 | 0 | 17 | 22 |
| Diplomacy, exploration, merchants, investment | 0 | 0 | 24 | 13 |
| Tactical battle AI | 6 | 1 | 0 | 21 |

Original AI exists mainly for: call-to-war decisions and responses, alliance
and territorial scoring, naval battle range/retreat decisions, retreat
destinations, beachhead rules, same-category regiment upgrades, the native
export saleable-amount and price check, AI training material advances, and the
manual's fort tactic (three mobile guns plus a firearm unit; infantry draws fire
before guns move in). Almost everything else that decides what a computer power
builds, researches, buys, sells, targets and when it declares war is rebuild
policy.

## Most important invented rules

1. **Army recruitment builds only infantry and bowmen** (`ai-military.mjs`
   recruitment pool: unit categories 0–3). Cavalry is never recruited, and
   artillery only when a fort must be besieged. This directly contradicts
   Paddy: infantry and bowmen are almost useless; light and heavy cavalry are
   useful; light artillery is essential.
2. **Tribal attacks need three line regiments, four elsewhere**, and only
   non-artillery units count towards the line (`ai-siege.mjs`). Three is taken
   from Paddy's example of three starting units, but the hard floor is ours.
3. **Conquest hint targets the nearest tribal capital** (`ai-new-world-trade.mjs`).
   Paddy approved a capital hint for the two mercantile powers and turn-1
   sailing for military powers. Using the capital as the conquest target was
   our choice. On seed 777 Holland attacked the Huron capital on turn 4 with its
   three starting regiments and lost. It then had only two regiments, below the
   three-regiment floor; it rebuilt slowly with infantry and lost again on
   turn 27. No other power took Huron land.
4. **Old World war stack**: Road Construction, 6 workers, workers plus
   regiments of 12 (military) or 14, a mobile gun (approved: horse artillery),
   $1,200/$1,500 cash, two regiments left per source, four line regiments, and
   siege readiness. Only horse artillery is approved. No Old World war has
   occurred in any 48-turn audit.
5. **Capital threat** counts any foreign army next to the capital, even in
   peacetime, and can hold back the starting army (`ai-campaign.mjs`).
6. **Siege readiness** counts short-range guns that the attack check then
   rejects, which can stop recruitment while leaving the army unable to attack.
7. **Economy floors**: stock targets (8 lumber/cast iron/fabric, 3 paper,
   4 bronze/steel), bid order and the $500 bid floor, the "no iron, develop
   iron only" gate, export manufacturing from spare labour, and the worker
   recruitment food tests are all ours.
8. **Scout ship gates**: 75% hull and 3 spare cargo at home (and a 12-worker
   floor for the separate scout request) can block the approved turn-1 sailing.
9. **Planner order**: diplomacy, then military, merchants, invasion fleets,
   exploration, economy, declaration each turn. No original source.
10. **Tactical battle AI** is almost entirely rebuild scoring: deployment
    ranking and formation, attack scoring, the general penalty, automatic
    retreat, bombardment targets and reserved-fire target choice.

## Decisions needed from Paddy

### Army composition (Paddy, 7 December: infantry and bowmen useless; cavalry useful; light artillery essential)

Available units, cost and era (from the game data):

| Unit | Type | Available | Cost |
| --- | --- | --- | --- |
| Squire / Cossack | light cavalry | start / tech 37 | fabric, cast iron, horses 1–2 |
| Knight / Lancer | heavy cavalry | start / tech 27 | fabric, bronze 2, horses 2–3 |
| Harquebusier | firing cavalry | tech 57 | fabric, bronze 2, horses 2 |
| Horse Artillery | mobile gun, range 7 | tech 59 | fabric, bronze 4, horses 3 |
| Light Artillery | mobile gun | tech 90 (needs 56, 59, 66) | fabric, steel 9, horses 4 |
| Culverin / Royal Artillery | siege gun, range 5 / 8 | start / tech 53 | fabric, bronze 4 / 6 |
| Levy, Pikeman, Arquebusier, Bowman, and later infantry | infantry, bowmen | start onwards | fabric plus cast iron or bronze |

Paddy's answers (7 December):

- "Light artillery" means all mobile guns; Horse Artillery is the first.
- Light artillery and cavalry are the most important. The mix varies too much
  with need to give a ratio.
- When out of horses, buy grenadiers (the arquebusier, musketeer, grenadier and
  guard line).
- Forts are taken with cavalry and light artillery.
- Grenadiers are for New World units and fighting in unfortified provinces.
- Heavy artillery is for defending.

Implemented in `game/ai-army-composition.mjs` (uncommitted):

- Attacks recruit mobile guns and cavalry; the grenadier line also for
  unfortified and New World targets; heavy artillery only when no mobile gun
  exists for a fort. Home defence at war recruits heavy artillery first.
- No horses in stock: the grenadier line instead of mounted units.
- Levy, pikeman, bowman and general lines are never recruited.
- Siege guns are counted and recruited only if they can pass the fort check
  (range 7 + fort level), so Horse Artillery serves wooden forts and Light or
  Field Artillery the stronger ones. The fort-readiness numbers themselves are
  still invented (see below).
- **Rebuild choice for review:** between guns and cavalry, recruit a mobile gun
  while the army has fewer mobile guns than cavalry, otherwise cavalry. Between
  cavalry types, the higher era and stronger one; heavy on a tie.
- Not yet decided: whether existing infantry should be upgraded or replaced.

**Army size (audit finding, 7 December).** How many regiments the AI recruits
is set by an invented rule: it recruits only to fill the gaps for its current
target (staging line, guns, guards), at most two a turn. In 48-turn all-AI
audits on seeds 123 and 777, every power had 0–3 regiments at turns 12, 24, 36
and 48, roughly its starting army. That is why conquests stall after the first
province or two and why no Old World war happens. How large an army a power
should build, and how fast, needs Paddy's direction.

### Rules to approve, change or remove

For each invented rule above and in the tables below: keep, change (give the
number or behaviour), or remove. Recommended starting points:

- Remove: the infantry-only recruitment pool; the peacetime capital threat;
  counting short-range guns as siege-ready; the scout's spare-cargo and worker
  gates.
- Decide: the three-regiment tribal floor; whether conquest hints should point
  at a weak tribal province instead of a capital; each Old World war condition
  beyond horse artillery.

## Full inventory

### Army, war and invasion

| Rule | Source | Note |
| --- | --- | --- |
| Recruits by purpose: mobile guns and cavalry; grenadier line without horses or for open/New World fights; heavy artillery to defend | A+I | Paddy, 7 December. Gun/cavalry alternation is ours. |
| Siege guns counted and recruited only if they can pass the fort check | I | Fixes guns that could never breach. Fort readiness numbers still ours. |
| One mobile gun (horse, light or field artillery) recruited for Old World readiness | A+I | Horse artillery for war approved; substitutes and gates are ours. |
| Fort attack: at least max(2, fort+1) guns with range 7+fort | I | |
| Wooden fort: three mobile guns plus a firearm unit | O | Manual. Code accepts any non-artillery unit with firepower. |
| Tribal attack needs 3 line regiments (4 elsewhere); artillery does not count | A+I | |
| No home garrison unless an Old World war or a threat next to the capital | A+I | Approved: no early garrison. Two-regiment guard size is ours. |
| Capital threat includes peacetime foreign armies | I | Likely a bug. |
| Reserve 6 fabric/cast iron/lumber for a home guard; gun goods plus 4 | I | |
| Units below 75% health do not attack, stage or upgrade | I | |
| Stage at one province; prefer the capital; two extra staging slots for non-tribal targets | I | |
| Recruit needs one turn of incoming food, two in stock, 6 workers and 6 labour left; up to two recruits per turn | I | |
| Overseas attackers limited to an established beachhead's cargo | O | Manual naval checklist. |
| Fleet: idle ships at 75% hull, smallest holds first, keep 3 cargo free, shortest charted route | I | |
| Targets: existing enemy first; else New World riches province, conquest-hint tribe, weakest charted tribal coast | A+I | Riches and early expeditions approved; order and hint target are ours. |
| Workforce crop provinces (sugar, tobacco, furs) targeted before riches | I | |
| Weakest coast = no fort, then fewest visible tiles | I | Visible size stands in for hidden defenders. |
| Tribes with a pact or a third-party investor are excluded | I | |
| Old World target conditions: tech 45, 6 workers, strength 12/14, mobile gun, $1,200/$1,500 | A+I | Only the horse artillery and the "slightly readier" direction are approved. |
| Old World targets: neighbours first, minors before Great Powers, smaller owners, weaker forts | I | |
| One war at a time; no declaration while one is pending | I | |
| Overseas declaration needs charted passage and enough holds plus a 3-hold reserve | I | |
| Regiment upgrades: same category, higher era, full goods cost | O | Native upgrade routines. |
| Upgrade choice: largest era jump, then experience; reserve goods plus 4; up to two per turn | I | |
| Call-to-war decision, response, queue order and scoring | O | Native 5197c0, 50eb80, 5255ff and helpers. |

### Economy, research, trade and building

| Rule | Source | Note |
| --- | --- | --- |
| Research: minimum step on every project normally | A+I | Approved. $2,000 cash floor and goal-first order are ours. |
| Research when tight (cash below $3,000, or $6,000 with falling income): fund only technologies rivals know | A+I | Approved direction; numbers ours. |
| Research when plentiful (established income, $10,000): speed one goal technology up to three steps | A+I | Approved direction; numbers ours. |
| Research drive scales those thresholds by 1.25 / 1 / 0.8 | A+I | Mild differences approved; factors ours. |
| Income established: three turns with at least $300 receipts | A+I | Paddy estimated about 20 turns; numbers ours. |
| Research goals: mercantile 22 then 12; military army upgrade then 59; others roads (45) first; later 56, 66 | A+I | Merchant early and military tech approved; sequence ours. |
| Research goal switches to a siege gun for a fortified target | I | |
| Six temperament profiles shuffled by campaign seed | A+I | Two mercantile, four military-minded approved; profile values ours. |
| Worker recruitment: food deliveries above needs, 4 fabric | I | |
| Production stock targets: 8 lumber/cast iron/fabric, 3 paper, 4 bronze/steel | I | |
| Worker training: one batch at a time, luxury stock and $500 floor, 4 peasants left | I | |
| AI training on a material advance, repaid later | O | Original 4d93c0. |
| Selling: native saleable amount and price check | O | Recovered routine; Paddy approved surplus-only selling. |
| Selling floors (6 inputs, 4 manufactures, 3 paper) and legacy iron/timber gates | A+I | Surplus-only approved; floors ours. |
| Manufacturing for export from spare labour at best price margin | I | No cash-short gate. |
| Buying: bid with cash above $500 and stock below 4; construction inputs first | I | |
| Transport: food first, then luxuries, industry, riches by score bands | I | |
| Builder scores: food deficit x5, others x3; no iron means iron only; riches 30 + price/10 | A+I | Riches approved; scores ours. |
| Builders develop purchased tribal land | A+I | Approved; ranking ours. |
| Engineers: roads from the network, scored by value per tile; ports for isolated holdings; riches ports first with goods reserved | A+I | Riches approved; method ours. |
| Engineers extend tribal roads to purchased land | A+I | Approved development; routing ours. |
| Town upgrade after tech 60 | I | |

### Diplomacy, exploration, merchants and investment

| Rule | Source | Note |
| --- | --- | --- |
| Diplomacy reserve: $4,000 + 20 turns of research ($3,000 + 12 mercantile) | A+I | |
| Old World partners: two, chosen by supply of goods the power is short of | I | Documented in `AI-TRADE-PARTNERS.md`, not owner-approved. |
| Cautious: one partner, no subsidy until income established | A+I | |
| Subsidy: 5% or 10% against rivals; mercantile takes the larger | A+I | Chasing favoured partners approved; ladder ours. |
| Old World embassy: relation 150 (120 mercantile), income covers research, buffer | A+I | |
| Pacts and join invitations (relation 250, no close rival) | A+I | Backlog 13 records AI pacts/invitations; gates ours. |
| Mercantile powers: rough area of nearest tribal capital, distinct tribes | A | Approved. Nearest-by-sea choice is ours. |
| Military powers: conquest hint to nearest tribal capital | A+I | Turn-1 sailing approved; capital as target ours. |
| Tribal consulate when affordable; embassy at $4,000 cash, no relation gate | A+I | Approved sequence (about turn 5); gates ours. |
| Scout ship: 75% hull, 3 cargo free at home; frontier search; return home | A+I | Turn-1 sailing approved; gates ours. |
| Extra scout ship request at 12 workers | I | |
| Merchant ships: 8 workers, material buffers, food gates | I | |
| Merchant civilian: mercantile, tech 22, keep $2,000; others need established income and embassy | A+I | Merchant ASAP approved; gates ours. |
| Land purchase: connected tiles first, riches, then others, town last; keep $2,000 | A+I | |
| Explorers: own New World minerals, then home, then partner tribe, then frontier | A+I | |
| Planner order each turn | I | |

### Tactical battle AI

| Rule | Source | Note |
| --- | --- | --- |
| Retreat strategy switch and withdrawal at the edge | O | 0x619c74 / 0x612189. |
| Blocked retreating troops wait | A | Backlog 1. |
| Fort tactic: infantry draws fire before light artillery moves in | O | Manual p63. |
| Reserved shots during enemy movement and at turn end | O | Manual p61. |
| Naval range choice, retreat and closing | O | Native 0x5a3b58. |
| Defeated defenders retreat to one random adjacent friendly province | O | Native 0x4bcdf0. |
| Deployment order, formation rows and fill-to-cap | I | |
| Attack scoring, retaliation weights, +40 for breaking, -50 for generals | I | |
| Rally with a general first | I | |
| Bait choice and gun paths in the fort tactic | I | |
| Automatic attacker retreat at an intact fort | I | |
| Bombardment targets, breach choice and gun positions | I | |
| Movement order and paths, siege holdback, general escort | I | |
| Reserved-fire threat filter and lowest-health target | I | |
| Broken units' exit path with random ties | I | |
