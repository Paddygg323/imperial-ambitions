# The original's random and reward events

Backlog item 87. Paddy, 21 December 2026: "I havent seen any random events in the news.
Has anyone had one?" None had: the rebuild had no event system.

## Sources and how sure this is

- **Read from the machine code.** The GOG release `Imperialism II.exe` was disassembled in
  place (capstone) on 21 December 2026, using the 1999 debug symbol map
  `Imperialism II.map` for names. Nothing was copied into the repository. The map's
  addresses are shifted against the release build; in `UEvents.obj` the release address is
  the map address + 0x7030 (generator) or + 0x7050 (event classes). The addresses below
  are release addresses.
- **Text.** Headlines and messages are the original's strings 43713 + type and
  43777 + type (`str#enu.gob` groups 0xe31 and 0xe32), already in
  `game/test/fixtures/strings.json`. The headline index is the generator type + 1;
  this matches every class (for example type 4 is the only one whose message names a
  province, and only the earthquake's text does).
- **Not checked in play.** Nobody has watched these events happen in the original. Where a
  rule below is a guess or an assumption, it says so.

## How the original runs them

- `TNewsMgr::InitRandomOrRewardTable` 0x5a97b0 creates 18 generators with
  `(type, random?, chance %, threshold, step)`.
- `TSimMgr::StartNextPhase`, turn phase 8 (0x5f81c6): if setting 42 (Random Events,
  simulation+0xb0) is on, `TNewsMgr::DoRandomEvents` 0x5a9ec0 runs. It reseeds every
  generator from the turn number, then for each random generator rolls
  `LCG % 100 < chance` and gives the event to a Great Power chosen with `LCG % 6`,
  retried (up to 1000 times) until that power is still in the game.
- Reward generators are **not** gated by the setting. `TNewsMgr::CheckReward` 0x5aa090
  (type, country, amount) adds the amount to a per-country counter (country+0xbf8) and
  fires only when `CalculateInterval` 0x534320 rises: below the threshold 0, with step 0
  always 1, otherwise (x − threshold) / step + 1. With chance 100 it always fires,
  otherwise `LCG % 10000 < chance × 100`. Threshold −1 means no counter, a plain
  `LCG % 100 < chance` roll each call.
- LCG: `x = x × 0x15a4e35 + 1`, value `(x >> 12) & 0x7fff`.
- Both run only when simulation+0x58 is 0 or 1 (the game mode; meaning assumed: not a
  network client).

## The 18 events

| Type | Class | Kind | Chance | Trigger (caller) | Effect (DoEvent) | Here |
|---|---|---|---|---|---|---|
| 0 | TRORWedding 0x5346c0 | random | 2%/turn | random Great Power | another Great Power in the game at random; relation +10 (cap 255) through the two-way setter 0x524030 | implemented |
| 1 | TRORDiplomaticInsult 0x5348f0 | random | 2% | same | relation −10 (floor 0, then the setter's peacetime floor 50) | implemented |
| 2 | TRORFamine 0x534b20 | random | 2% | same; only when the turn number is above 50 | capital stock of good 20 (grain) halved | implemented (turn = `s.turn`; whether the original's turn counter starts at 0 or 1 is not checked) |
| 3 | TRORTransportDisaster 0x534cd0 | random | 2% | same | **news only**: no state change in DoEvent, and no transport code reads the news manager | implemented as news only. The text claims −1 per land-transported good; that is not what the code does |
| 4 | TROREarthQuake 0x534e00 | random | 2% | same | provinces where the power owns a mine at level 2+; one at random; every such mine there −1 level. "Mine" = resource codes 2–5 and 24–27, which in the original's own numbering (`resource-categories.mjs` NATIVE_GOODS) are tin, copper, iron, coal, silver, gold, gems, diamonds | implemented |
| 5 | TRORImmigration 0x535110 | random | 2% | same; does nothing for a computer power (human flag country+0x210) | two untrained workers (labour pool `AddWorkers(0, 2)`) | implemented (two peasants) |
| 6 | TRORNewColony 0x535280 | reward | 100% | **no caller found** | would launch two of the newest trade ships (ship line 3) | not implemented: never triggered in the original |
| 7 | TRORPlague 0x535430 | reward | 100% | **no caller found** | would cut the capital's recruiting stock | not implemented: never triggered |
| 8 | TRORArmyVictories 0x5355c0 | reward | 100%, threshold 10, step 0 | `TGreatPower` add-province 0x50f180: +1 per province gained | news once at the 10th; from then `HasReward(8)` in `TCity::Produce` 0x4d9935 gives every new regiment 100 experience (one medal) | implemented, counting provinces conquered. Which acquisitions the original counts (purchase, joining minors, the starting provinces) is not checked |
| 9 | TRORNavyVictories 0x5356f0 | reward | 100%, 10/10 | `TCity::Produce` 0x4d9886: +1 per ship production order completed (not per ship); `TCity::CreateShips` 0x4d9c0c also +1 | every 10th: the newest heavy warship it can build (ship line 0), else ship type 10 | implemented: +1 per ship type completed in a turn |
| 10 | TRORGPCapitol 0x535880 | reward | 100%, 1/0 | `TArmyMgr::DoOwnershipChanges` 0x4bd3f4: a captured capital whose old owner is country 0–5 | conqueror's capital fort +1 if below 3; once per game | implemented |
| 11 | TRORNSCapitol 0x535a00 | reward | 100%, 1/0 | same, old owner country 6–11 | the newest heavy-infantry regiment (`TechLevel(8, 1)`, army line 1) at the capital; once | implemented |
| 12 | TRORNWCapitol 0x535c20 | reward | 100%, 1/0 | same, old owner country 12+ | a New World nation still in the game that the conqueror does not know (country+0xb28 bit), at random; its capital tile and six neighbours revealed; once | implemented; "does not know" = its capital is not in `revealed` |
| 13 | TRORPrivateer 0x535eb0 | reward | 50%, 3/0 | `TNavyMgr::ResolveStrategicBattle` 0x5a4674 after goods are taken from enemy cargo, if `TechLevel(15)` (TTechNation+0x6c4) is above 50 | the newest light warship (ship line 1), else type 10; a single 50% roll at the 3rd raid | implemented **without the technology gate**: the value starts at 50 (0x635c83) and is raised by a technology effect in `BenefitFromDiscovery` 0x635ed9, but which technology was not found |
| 14 | TRORDiscoverNWCapitol 0x536050 | reward | 50%, 1/1 | no caller; DoEvent is empty; its text says "not used" | – | not implemented |
| 15 | TRORSpyTurning 0x536110 | reward | 25% each time | `TCivMgr::DoSpying` 0x4f3475: a Great Power's spy is caught by a Great Power that has its own spy in the spy owner's country (`TGreatPower::SpyInOtherCountry` 0x50faf0) | the captor gains a spy where the enemy spy was | implemented |
| 16 | TRORArmySize 0x5362e0 | reward | 100%, 10/10 | `TCity::Produce` 0x4d995c: +1 per regiment recruited | every 10th: a general (unit 0x10) at the capital | **not implemented**: this is the original's general award. Paddy's rule (one per 12, `generals.mjs`) stands until he decides |
| 17 | TRORBumperCrop 0x5364b0 | reward | 100%, 1/1 | `TCity::Eat` 0x4dbf61: computer powers only, before turn 50, when the capital is short of food | capital grain and meat (goods 20 and 22) set to 30 and the shortage skipped; **no news text** | not implemented: a silent computer food aid, not a news event; it would change the computer economy |

## Differences from the original, on purpose

- The event stream is this campaign's own (`state.eventSeed`, the original's LCG), so the
  draws never match the original's and do not move `state.seed` (other systems keep their
  sequences).
- The original passes the defeated country's number as the capital-reward amount, so
  taking country 0's capital adds 0 and never counts. Here every capital counts once.
- Spelling in two texts is corrected (dessert, capital).
