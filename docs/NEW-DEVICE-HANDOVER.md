# Imperial Ambitions new device handover

Prepared for Paddy and the next developer/Codex session on **4 December 2026**.
Implementation baseline: `a9dccf81024e3fd50525f1e0d9be7ced05e36730` on `main`.
Fetch before working: later commits may supersede this snapshot.

This is a standalone browser/Android strategy game inspired by Imperialism II,
not an emulator or Windows wrapper. It is playable development software. The
overall appearance is not owner-approved, and complete campaign, physical-device
and store-readiness validation remain unfinished.

## Start on the new device

1. Clone the authoritative repository:

   ```sh
   git clone https://github.com/Paddygg323/imperial-ambitions.git
   cd imperial-ambitions
   ```

2. Read `AGENTS.md`, this document, `docs/DEVELOPMENT-BACKLOG.md` and
   `docs/DEVELOPMENT.md`. Use the checkout on the new device; do not recreate the
   old absolute Windows directory structure just to run the game.
3. Install Node 24 for development and the multiplayer SQLite preview. Run
   `npm ci` for the locked development dependencies.
4. Run `npm start`, then open `http://127.0.0.1:8774/`. This serves current files
   without pulling. `npm run play` updates a clean main checkout before launching.
5. Run `npm run sprites` in a second terminal; open `http://127.0.0.1:8790/`.
   Both the full game and sprite library are in the repository.
6. For browser tests, set `CHROME_BIN` to an installed Chrome executable or use
   the Playwright installation described in the README. Some older test scripts
   still contain old-machine absolute paths; fix those paths when needed rather
   than copying the old runtime installation.

The public game is at
https://imperial-ambitions-playtest-paddy.paddygarrettb.chatgpt.site/.
The source repo is public; collaborator permission is still needed to push.
Otherwise fork and submit a pull request.

## Transfer separately from Git

| Item | What to do |
| --- | --- |
| Solo campaigns | In the old browser/app, restore controls with a map tap, then Menu → Export save. Keep the JSON backup; use Load save on the new device. Check nation/year before continuing. |
| Browser saves | They belong to that browser profile and origin. Cloning Git or opening the same URL on another device does not transfer them. |
| Android saves | Separate from Chrome. Export/import the campaign; install updates without uninstalling or clearing app data. |
| Online seats | Private seat keys belong to the browser/app that joined. Cross-device seat recovery is not implemented. A room code does not reclaim an existing seat. Retain the old profile/device for existing rooms. |
| Sprite-review annotations | Export them from the old library browser. Browser annotations are not automatically Git commits. |
| Android signing identity | Securely transfer the existing keystore and required configuration outside Git. Do not generate a replacement identity for updates to the existing app. |
| SDK/local configuration | Recreate SDK/JDK/browser paths. `work/android-local.json` and ignored `work/` state are machine-local; see `docs/ANDROID.md`. Never commit signing credentials. |
| Services and tools | Reconnect GitHub, Sites and Claude on the new device as needed. Local Codex skills/plugins and their credentials are not installed by cloning the repo. |
| Original-game research | Some original manual/data/executable investigations depended on the old PC installation. Committed audit outputs are available; the installed original and old hotseat workspace are not part of this repo. |

Do not abandon the old device until important saves and signing material have
been transferred and checked. No personal saves or secrets belong in this public
repository.

## Which project is which

- Authoritative old-machine checkout:
  `C:/Users/paddy/Documents/Codex/2026-11-19/imperial-ambitions`.
- `2026-10-05/imperialism-ii-phone` is archival. Do not continue development there.
- `2026-09-29/referenced-chatgpt-conversation-this-is-an` is the separate original
  Windows/hotseat project. Preserve its builds and saves; do not merge it here.
- A Sites source checkout is generated deployment material, not a second source
  of truth. Author changes in this Git repository.
- The old England/Portugal co-play and its turn-monitor instructions are not a
  current instruction to take control of a game on the new device.

## What we learned about the game

The rejected first prototype invented simplified systems. Do not rebuild it as
generic district development, abstract resource income or decorative menus.
Preserve the relationships between actual tiles, civilian work, connectivity,
shipping, workers, industry, research and military forces.

- **Early growth depends on iron and lumber for infrastructure.** The owner's
  key lesson was that a road section and basic resource development each require
  iron and lumber. Secure the development/transport cycle before spending those
  materials on expansion. Check actual recipe keys: raw iron ore and manufactured
  cast iron are distinct in code; user-facing terminology must not confuse them.
- **A resource on the map is not a delivered resource.** Builders develop tiles;
  engineers connect roads and ports. Test deliveries reaching industry, including
  transport capacity and the delay before completed work supplies goods.
- **Food and workforce must remain coherent.** Recruitment needs sustainable
  food, not just a temporary stockpile. Apprentices and later workers depend on
  luxury supply. Losing sugar-producing provinces can disable labour, stall
  manufacturing and prevent replacement armies while workers still consume food.
- **Colonial overextension has consequences.** Protect essential ports, road
  junctions and supply provinces. More territory is not automatically better.
- **Trade is competitive and scarce.** Early major powers should not all offer
  plentiful iron/timber. Minor exporters and favoured-partner competition matter.
  Relations belong to each country pair; identical figures are not evidence that
  the relationship system is correct.
- **Research needs real prerequisites, funding, goals and unlocks.** New projects
  start with base funding. Avoid decorative progress or inventing substitutes for
  the original research functionality.
- **Exploration is knowledge-gated.** Home territory is explored; overseas
  deposits require exploration. Never expose undiscovered resources through UI,
  overlays or multiplayer views. Oceans reveal one adjacency layer when a ship
  ends its turn; the whole discovered region becomes normal blue water. Unknown
  seas are not legal destinations or intermediate route regions.
- **Direct orders are preferred.** Select a civilian, army tent or fleet, then
  select the target. Pending orders need visible, selectable feedback and a way
  to rescind them. Preserve trade ships deliberately left at home.

Original-game playtest notes are observations, not an authoritative specification.
The early assistant playthrough neglected roads, food and workers and advanced
many turns without demonstrating competent play. Native arithmetic fixtures are
strong evidence for the particular functions tested, not proof of complete
campaign equivalence. Identify adaptations explicitly.

## Product decisions to preserve

- Historical Europe with overseas exploration and the New World; useful local
  action zoom, accessible nation/world views, and no accidental globe wrapping.
- Diplomacy centres on selecting a treaty, then its recipient on one scrollable
  world map. Secondary tools are subsidies, grants, exports and favoured partners.
  Recurring grants use a clear off/on toggle. Do not restore the rejected rankings
  button inside Diplomacy; power rankings have their own redesign task.
- Map controls start hidden on campaign entry and every new turn. One tap reveals
  them without issuing an order; drag/pinch keeps them hidden. Required decisions
  and news must still appear.
- Four unit buttons: **Next unit**, **No orders this turn**, **Sleep**, **Cancel
  orders**. Sleep lasts until deliberately selecting the unit.
- The owner rejected extra economic end-turn forecasts/overlays. Ordinary turns
  should not be interrupted by a verbose review. Actionable exceptions include
  wartime enemies bordering the capital, or zero food when more can be shipped.
- World news means diplomatic events, major threats, relevant discoveries and
  research attention. Unit healing and routine civilian work are not headlines.
  The idle-research warning should report a missed research turn, not become a
  generic pre-emptive end-turn nag; this audit is still backlog item 11.
- Campaign attacks ask “Do you wish to attack [province]?” with accept/cancel.
  Individual tactical attacks do not prompt. Strategic attack arrows are local
  to the destination and point toward its town, not across the entire world.
- Battle strength is segmented **green fighting / yellow fleeing / red dead**,
  not green/yellow/red thresholds for remaining HP. Rally moves yellow to green
  without resurrecting red. Native surrender behaviour is conditional, not an
  unconditional adjacent-enemy suicide rule.
- Tactical units have End unit turn, automatic side handover when spent, fast
  stoppable Auto battle and Flee all. A regiment is one larger figure, rather
  than a cluster; tribe and European art must remain distinct.

## Art direction and mistakes to avoid

Read `docs/DESIGNER-HANDOVER.md`, `VISUAL_DESIGN.md`, `docs/MENU-DESIGN.md` and
`docs/ARCHITECTURE.md` before painting or integrating sprites. The target is the
owner's ornate navy/gold reference with parchment menus, minimap, contextual
cabinet and readable illustrated commands. Original-game references guide
interaction and composition; they do not mean every generated image is approved.

- Landscape should flow naturally, with common grass at terrain edges. Keep
  empty ground simple and flowers sparse. Hills are green; mountains are more
  overhead; swamps are boggy green; deserts are flatter and yellower.
- Sheep hills are the normal hills with sheep overlaid. Developed grain retains
  exactly the undeveloped grass colour. Fields are substantial rectangles, fully
  contained, with no roads/trees baked into the field sprite.
- Grain progression: one red-roof building; two close buildings on the field;
  two buildings and a period plough; one larger building and a plough. No tractor.
- Minerals must be obvious at real play scale. Tin silver, iron dark grey,
  copper reddish, coal black. Spices are low bushes with substantial coverage.
- Small towns must look like towns, not villages. London alone is large within
  starting England. Avoid circular town silhouettes; show fort walls and taller
  higher-level forts. Preserve actual province fort data.
- The approved province border treatment is **option 5, Colour band** in the
  controlling nation's colour, with a dark keyline. Old comparison-widget state
  must not override this explicit choice.
- Sprites must fit as a scene: consistent scale, lighting, perspective and detail.
  Highly detailed ships can look wrong on an under-detailed map. Assess local,
  nation and world zooms and phone sizes, not only enlarged contact sheets.
- Forests, horses and grain repeatedly suffered clipping. Ground feathering and
  feature clipping are different operations. Preserve full canopy/animal/field
  silhouettes; inspect the runtime pipeline before repainting the source.
- Artillery upgrades must have drastically different silhouettes across eras;
  the latest designs were accepted. Twelve ship designs were made, with specific
  Fluyte/Galleon revisions. Do not replace approved concepts casually.
- Civilian animations are role-specific. Current productive-work poses and
  clipped-layer combat rigs are progress, not finished bespoke animation.

Use the sprite library for approval when requested. Do not publish a whole-game
sprite replacement while the owner is still reviewing individual library drafts.
Claude can provide useful criticism, including actual interaction tests. Its
rating is not owner acceptance, and screenshots alone do not verify playability.

## Current implementation and verification

Recent changes include the opening main menu, explicit campaign entry, safe solo
save replacement, simultaneous-turn multiplayer, hidden turn-start controls,
fullscreen Android shell, direct map order feedback and combat interaction work.

The latest news fix adds paid AI consulates/embassies, minor pacts and eligible
empire invitations. Foreign pacts are public reports naming both parties; the
final battle opens News when the year advances. Browser regressions checked
ordinary turns and final-battle news. The 1,037-test run had one obsolete total
report-count assertion; that was corrected to count war reports, and the affected
test file passed on rerun. See `docs/WORLD-NEWS-AUDIT.md`.

That AI target/budget policy is a **rebuild adaptation**, not recovered original
AI code. Autonomous grants and full diplomatic parity remain future work. Do not
claim item 13 proves all AI diplomacy is complete.

The subsequent owner correction limits AI attention to two useful minor partners,
uses a 20-turn research reserve plus development/expedition funds, delays embassy
upgrades, and permits budgeted 5%/10% trade subsidies. See
`docs/AI-TRADE-PARTNERS.md` for the current policy and evidence. The longer test
also found that the separate research/economy AI can exhaust early funds; review
its spending and income development next. The earlier one-turn reserve policy
must not be restored.

The latest published Android download remains **0.2.78** and predates this news
fix. The browser source package version also still says 0.2.78, while its service
worker cache is 280. Use commit/build-info and release evidence to identify the
actual runtime, not a version label alone. Build a fresh signed APK to put the
new rules into offline Android solo play.

`docs/STATUS.md` is a historical runtime-254 snapshot. Many older screenshots and
audits are similarly dated. Use the backlog, commit history and relevant latest
evidence for current state. No full owner-approved 10/10 visual pass, complete
campaign certification or Play Store readiness has been established.

## Remaining work

The authoritative numbered list is `docs/DEVELOPMENT-BACKLOG.md`; retain its IDs.

| Item | Outstanding scope |
| --- | --- |
| 1 | Finish combat art, scenery and animations; owner/physical-device review. |
| 2 | Finish army/navy orders views and consistent ship portraits/feedback. |
| 3 | Contextual command artwork and usable phone cabinet beyond the four implemented commands. |
| 4 | Finish civilian idle/movement animation and device comfort. |
| 5 | Confirm accidental nonproductive civilian movement; cancel preserves prior state. |
| 6 | Profile and remove zoom/pan lag on realistic campaigns and Pixel. |
| 7 | Perfect diplomacy, then finish the common theme across all menus/research. |
| 8 | Complete consistent trade/industry illustrations and readable production controls. |
| 9 | Complete; archived from active work. Preserve ocean rules. |
| 10 | Succinct, skippable, replayable tutorial attached to real player actions. |
| 11 | Finish warning audit, especially previous-turn idle researchers. |
| 12 | Rejected supply-network overlay; do not implement. |
| 13 | End-turn simplification and news fix complete within the scope above. |
| 14 | Builder resource images/counts; cycle eligible improvements without ordering work. |
| 15 | Consistent selection, orders, cancellation and route feedback. |
| 16 | Stronger save-slot/recovery experience and failure protection. |
| 17 | Useful battle reports and links to affected locations/forces. |
| 18 | Restrained period sound feedback, music/effects controls and mute. |
| 19 | Phone comfort, text/touch/contrast/reduced-motion accessibility. |
| 20 | Full campaigns to victory/defeat, offline/lifecycle/late-game/device tests. |
| 21 | Power rankings redesign; eight comparison categories with bars, not hidden AI scores. |

Additional known limits: cross-device multiplayer seat recovery, resignation/
takeover, account recovery, room expiry, and sustained multi-device/disconnect
testing. Original tribal late upgrades and several native campaign parity areas
remain incomplete; consult their specific audit notes before claiming parity.

For store work, the owner chose independent branding and suggested Imperial
Ambitions. A developer account exists; publisher/support details and public
support/privacy pages were not completed in this conversation. Review
`docs/PROVENANCE.md`: independent naming alone does not settle extracted text,
data and artwork distribution questions. Do not represent the project as ready
for submission until these and the product/device checks are resolved.

## Development and publication

Work on branches for unfinished changes. Fetch first, inspect incoming work and
local modifications, preserve others' edits, and never force-push main. Completed
checked changes are authorised to merge/push to main. Saving locally alone does
not share changes with the designer or update the public game.

Useful checks:

```sh
npm test
npm run check:assets
npm run build:web
npm run test:delivery
npm run test:smoke
```

Run relevant focused tests while iterating. Use isolated browser profiles and
test campaigns. Inspect actual actions and resulting state, not just screenshots
or assertions that mirror implementation. Cache new runtime dependencies in
`game/sw.js` and advance its cache identifier. Publish only `build:web` output,
never the repository root or references.

Main pushes run the GitHub workflow and update the runtime-only
`Paddygg323/imperial-ambitions-web` mirror. Failed checks keep the previous build.
The stable public Site proxies that runtime and hosts authoritative multiplayer
rules with D1 storage. **Rules/server changes also require a Sites backend deploy**;
client-only artwork changes normally need only the main push. Preserve the URL,
database, migrations and source project identity.

Existing Sites project: `appgprj_6afcc3b78e2c8191b7011d8d184a4ed9`.
News backend deployment succeeded as Site version 14 on 4 December 2026.
Use the currently installed Sites skill: open the existing source, prepare it
with `node scripts/prepare-site.mjs <opened-checkout>`, package and publish through
the supported helper. Do not create a replacement Site. Full details are in
`docs/MULTIPLAYER.md`.

For local multiplayer: `npm run build:web`, then `npm run multiplayer:dev` on
Node 24. Open `http://127.0.0.1:8786` in separate profiles. Test SQLite data stays
under ignored `work/multiplayer/`. Human players plan simultaneously, then resolve
diplomacy → battles → trade, waiting for all players before the next turn. Shared
human battles alternate combat turns. Never let AI planning act for human seats.

## Suggested first session on the new machine

Confirm clean checkout, launch game/library, import a copy of a solo save and
check its nation/year. Establish an isolated test profile before running checks.
Confirm signing material and existing online seat access before retiring the old
device. Then agree which open backlog item to tackle; accidental movement (5),
zoom performance (6) and the diplomacy-led menu work (7) remain useful priorities.

Tell the next Codex session:

> Work in this Imperial Ambitions checkout. Read AGENTS.md and
> docs/NEW-DEVICE-HANDOVER.md, then the current backlog. Preserve saves and approved
> gameplay/art decisions. Treat historical audits as scoped evidence, not proof of
> store readiness. Fetch and inspect changes before editing. Use isolated tests,
> keep unfinished work on a branch, and publish completed changes through the
> repository workflow, updating the Sites backend too when rules change.
