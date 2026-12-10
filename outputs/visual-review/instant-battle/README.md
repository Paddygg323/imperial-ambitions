# Instant battle results and the Land battles setting (review build)

Branch `claude/busy-roentgen-584833`, 10 December 2026. Not on main; awaiting
owner review.

## What changed

- **Instant result** button on the land battle screen, from deployment onwards.
  The existing battle AI (`chooseBattleAction`) commands both armies through the
  normal `commandLandBattle` path with no playback, then the normal
  `finishLandBattle` applies the outcome. No new formula: same rules, seeded RNG,
  regiments and campaign consequences as a battle fought on screen.
- The result appears at once: winner, whether the province was captured or held,
  each side's regiments on field / withdrawn / killed / captured, and strength lost
  (regiment health before the battle versus survivors' health).
- **Game menu → Land battles**: *Battles: manual* (default) or *Battles: automatic*.
  Automatic settles each of your land battles as soon as it opens and shows the
  result screen. It is a device preference (`localStorage`), not part of the save.
- Multiplayer: an instant result commands both armies, so every human in that
  battle must ask for it. The other player sees "England asks to settle this
  battle with an instant result" and an **Agree to instant result** button; the
  requester can cancel until then. A human facing a computer army decides alone.
  With the automatic setting, the client asks once per battle; the other human
  must still agree. Server rule changes need a Sites backend deployment before a
  client using them is published.
- Auto battle, Flee all and manual tactical play are unchanged; Auto battle and
  the AI-versus-AI spectator view now share the same "who acts next" helper
  (`autoBattleCommand` in `game/battle-ai.mjs`).

## Verification

Real game, built-in browser, England (4 regiments) attacking Scotland's Edinburg
(3 regiments):

| Check | Result |
| --- | --- |
| Instant result at deployment | England wins, captures Edinburg; England 3 on field, 1 withdrew, strength lost 101 of 400; Scotland 2 withdrew, 1 killed, 253 of 300. `solo-instant-result.jpg` |
| Continue campaign | Edinburg owned by England, survivors keep damage, battle reports written, turn advanced to 1. |
| Same hand-deployed position, Auto battle vs Instant result | Saved battle JSON byte-identical (89 log entries each). Auto battle 4.8 s on screen, instant 1.3 s. |
| Battles: automatic | Ending the turn opened the battle, showed "Resolving…", result after 0.4 s, saved. `menu-battles-setting.jpg` |
| Multiplayer, two seats (local SQLite preview, separate origins) | England's request shows "Waiting for Portugal"; Portugal sees the request; after agreeing both get the result and Continue; turn advanced to 1502. `multiplayer-instant-result.jpg` |
| Multiplayer with automatic setting | England's seat asked automatically on rejoin and waited for Portugal. |

Unit tests: `game/test/instant-battle.test.mjs` (instant equals a scripted Auto
battle from deployment and from mid-combat for the same seed and state; sliced
UI resolution identical; fortified battle deterministic; guards; setting
storage) and three new cases in `game/test/multiplayer.test.mjs` (consent from
both humans, server result equals headless resolution, single human vs computer,
manual orders blocked once agreed).

Not checked: physical Pixel timing (a nine-regiment battle took about 1.8 s of
AI work in Node; the screen runs it in slices so it can repaint), the live Sites
backend, and very large late-game battles.
