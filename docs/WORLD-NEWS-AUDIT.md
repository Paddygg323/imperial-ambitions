# World news and AI diplomacy audit

## Follow-up implementation — 4 December 2026

The implementation branch adds an AI minor-diplomacy planner. It pays ordinary
consulate/embassy costs, honours technology and war restrictions, protects humans
and research funding, and makes at most one overture per nation per turn.
Targets are ranked by developed exports and relations. Offices progress to
pacts and eligible empire invitations. This target/budget policy is a rebuild
adaptation, not recovered original AI code; autonomous grants remain future work.
Foreign pacts are now public news with both parties named. The last battle now
explicitly opens News when it advances the campaign turn.

New tests verify autonomous turn initiation, paid office progression, visible
pacts, human/budget protection and save/resume without duplicate expenditure.
The 1,037-test suite had one obsolete assertion expecting only two diplomatic
reports (now two war reports plus five AI consulates). That assertion was narrowed
to war reports and its complete six-test file passed; offline dependency tests
also passed. The existing phone browser regression passed two new turns, news
display, hidden controls, portrait and landscape. A separate isolated browser regression also completed the final battle, advanced
the year, and verified that News opened with a foreign pact visible.

The original findings below describe the earlier 0.2.78 runtime.

3 December 2026. Audited runtime: 0.2.78, commit
`528f9a793aa802b9354021632a5c2de1204cf4ba`.

## Findings

The absence of minor-nation diplomatic news is primarily a missing AI planning
feature. It is not evidence that consulates are being established secretly and
all their reports discarded.

- `game/engine.mjs::beginTurn` runs autonomous Great Power alliance and peace
  seeking, then military, shipping, exploration, economic and war-declaration
  planning. It settles pending minor-nation offices, pacts, grants and empire
  invitations, but no AI planner initiates those minor-nation orders.
- `game/diplomacy.mjs::openDiplomaticOffices` generates a report for an opened
  consulate or embassy. `game/news-priority.mjs::publicDiplomacy` includes these
  events for other players. Accepted Great Power alliances, war declarations,
  peace and minor annexations are also recognised as public events.
- `game/diplomatic-aid.mjs::issuePacts` generates an accepted non-aggression pact
  report, but `publicDiplomacy` omits its `pact` flag. A pact between another
  power and a minor is therefore filtered out. Its existing text also addresses
  the proposer as “You”; a public version must name the actual parties.
- Great Power alliance seeking is conditional on strategic threat and candidate
  selection (`game/campaign-alliance-seeking.mjs`), not a scheduled news event.
  Its existence does not imply regular minor-nation diplomatic competition.
- A separate code-inspection concern needs a browser regression: battle entry
  closes the news panel, while `app.mjs::completeCampaignBattle` calls render
  without explicitly reopening news after the final battle advances the year.
  The ordinary no-battle end-turn path explicitly selects Reports. This concern
  was not browser-reproduced in this audit and is not claimed fixed.

## Reproduction

An isolated Node campaign used the unmodified current engine with
`createGame({transportModel:'ports', seed:123, preferenceSeed:123})` and twelve
ordinary `beginTurn` / `resolveTurn` cycles. No player orders were added. It
advanced from 1500 to 1524 with no pending battles or decisions. Each turn had
zero consulates/embassies, pacts, alliances, diplomatic reports or important
world-news entries. This is a diagnostic simulation, not competent campaign
play, a balance assessment or an inspection of Paddy's personal save.

Three separate fixtures used ordinary validated `command` orders for France
with Italy, supplying the required Diplomatic Expertise/previous offices where
needed. After ordinary turn resolution, the counts were:

| Deliberately queued event | Reports generated | Visible to England as world news |
| --- | ---: | ---: |
| Trade consulate | 1 | 1 |
| Embassy | 1 | 1 |
| Accepted non-aggression pact | 1 | 0 |

Those fixture orders were deliberately issued by the audit. They do **not**
demonstrate autonomous AI diplomacy. The missing initiation was established by
tracing the runtime command callers and the complete turn-planning call chain.

The 18 existing tests in `news-priority`, `diplomatic-offices`, `diplomatic-aid`,
`campaign-alliance-seeking` and `campaign-peace-seeking` all passed. Those tests
verify the implemented commands and Great Power behaviour; they do not cover
the missing autonomous minor-nation policy or public pact visibility.

## Follow-up

Implement minor-nation diplomatic competition from verified original-game
behaviour, including recipient choice, funding/prerequisites and timing. Do not
fabricate treaties or alter AI policy merely to fill the news screen. Correct
public pact filtering and party names, and verify automatic news after battles
and separately for each multiplayer player. Preserve the approved removal of
economic end-turn waffle and private rejected proposals.

This change updates the backlog and records the investigation only. It does not
change the game runtime, fix these gaps or touch campaign saves.
