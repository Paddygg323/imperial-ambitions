# Imperial Ambitions development backlog

Updated 3 December 2026. This is the shared work list for Paddy, Codex and the
designer. Items 1–10 are Paddy's original requests. Items 11–20 now record his
review of the additional suggestions: 11 and 14 have specific replacement briefs,
12 and the original 13 are rejected, 13 now records the requested end-turn
simplification, and 15–20 are approved. Keep the numbering stable. Approval is
not completion; record implementation and verification evidence before marking
work done.

Completed ocean discovery (9) has been removed from the active list at Paddy's
request; its scope and evidence remain in the completion record. Later numbers
are unchanged. Additional owner requests start at 21.

The existing game, saves and original gameplay relationships remain the starting
point. Audit existing functionality before replacing it. A task below may be an
improvement to something already present, rather than a wholly missing feature.

## Requested work

1. [ ] **Full combat graphical design.** Establish a coherent battlefield style
   for terrain, regiments, formations, fortifications, attacks, damage and victory
   or defeat. Units and effects must remain readable at phone scale.
   Version 0.2.75 corrects combat strength to one proportional green/yellow/red
   bar: effective fighters, living broken troops and physical casualties. Actual
   General rallies move yellow back to green without restoring red losses.
   Board, animated actors and selected-unit detail share the same calculation.
   Tactical attacks/bombardment execute directly; the tick/cross confirmation is
   only for campaign province attacks. Existing surrender rules are retained:
   blocked broken troops surrender; nearby pursuit applies a strength-based
   chance, not unconditional death on adjacency. Evidence:
   `outputs/visual-review/combat-strength275/README.md`.
   Version 0.2.67 adds movement for all 30 regiment types, separate melee, bow,
   gun and cannon playback, a continuous meadow battlefield, clear health bands
   and a brief white surrender outline. Commands still commit before visuals;
   subsequent input/AI and results wait for the animation. Existing portraits
   use clipped-layer rigs, not bespoke painted frame sequences. Owner art/motion
   review and physical Pixel checks remain open. Evidence:
   `outputs/visual-review/combat267/README.md`.
   Version 0.2.68 adds **End unit turn** and automatic side handover after
   playback once no deployed regiment has a usable action. Legal attacks,
   cavalry's post-fire movement, wall bombardment and useful rallies remain
   available. This changes turn interaction, not combat statistics or art.
   Evidence: `outputs/visual-review/turn-flow268/README.md`.
   Version 0.2.69 adds tribal clubman/archer/spearman artwork and names for idle,
   roster and action playback, plus tick/cross confirmation before human attacks.
   Version 0.2.70 closes the verified tribal combat-rule gap: weaker attacks,
   unchanged durability, rough-terrain cover, original tactical movement and
   surrender strength. AI calculations and displayed attack values use the same
   owner-adjusted stats. Older battles migrate once without resetting spent turns.
   Evidence: `outputs/tribal-combat270/README.md`. Later embassy/artillery-triggered
   horse-warrior upgrades remain unimplemented. Do not treat initial garrison
   counts or these combat modifiers as full native campaign parity.
   Artwork evidence: `outputs/visual-review/attack269/README.md`.
   Version 0.2.71 replaces infantry/cavalry clusters with one larger figure per
   regiment, retaining artillery, approved sprites, animation timing and combat
   rules. All 33 appearances checked at local/overview zoom and through actual
   movement/attacks; phone/desktop and mixed terrain reviewed with Claude.
   Version 0.2.72 quiets ground texture, softens cover, adds spent/wounded cues
   and weapon-specific rig motion. The surround samples the attacked province's
   actual terrain, with full-field overview framing. No rules change. Claude
   issues actual battle orders through a browser input relay; evidence and limits
   are in `outputs/visual-review/combat272/README.md`. Bespoke painted attack
   frames, owner acceptance and physical Pixel motion checks remain open.
   Evidence: `outputs/visual-review/single-figures271/README.md`.
   Version 0.2.74 adds stoppable fast Auto battle and Flee all. Both use ordinary
   tactical commands; retreating regiments move towards exits and do not charge
   back into the enemy when blocked. Tests cover both armies across multiple
   turns, held-click Stop, mixed-regiment escape and ordinary animation playback.
   Evidence: `outputs/visual-review/map-combat274/README.md`.
2. [ ] **Army and navy orders view overhaul.** Make selecting units, inspecting
   their situation, issuing orders and reviewing or cancelling orders clear and
   consistent with the original game's direct interaction.
   Version 0.2.69 confirms named province attacks from both map and menu before
   issuing orders. Cancel/Escape/Back preserve the save, and confirmed orders
   retain the existing arrow and rescind controls. Movement and AI do not prompt.
   The 26 November naval art audit found that the map and fleet/shipbuilding
   portraits reuse one generic ship despite twelve library concepts. The
   role/silhouette brief and integration acceptance checks are in
   `VISUAL_DESIGN.md`. On 27 November twelve painted ship drafts were added to
   `outputs/sprite-library-review/ships.html`, with small-size comparisons and
   per-ship review notes. Version 0.2.66 refines the Fluyte/Galleon at Paddy's
   request and integrates all twelve painted classes into the main map, with
   selected-class precedence in mixed fleets, owner pennants, full-sail click
   targets and unchanged fleet orders. Evidence: `outputs/visual-review/ships266`.
   The complete set still awaits owner acceptance; fleet-list, shipbuilding and
   cabinet portraits, plus animations, remain separate work.
   This does not complete the orders-view work; gameplay is unchanged.
   Version 0.2.73 shows friendly redeployments (including overseas) with selectable
   destination-local arrows, unit counts, origin/target inspection and cancellation.
   Verified with two knights London → Arawak, save/reload and four screen sizes.
   Evidence: `outputs/visual-review/unit-orders273/README.md`.
   Version 0.2.74 adds a selectable departure arrow as well as the arrival arrow,
   verified through actual two-knight London-to-Arawak UI orders and automatic
   next-unit selection. The earlier check focused the destination manually and
   missed this visibility problem. Both markers cancel the same saved order.
3. [ ] **Contextual side-panel buttons.** Show the actual orders available to the
   selected unit. Explain unavailable orders and their requirements; keep the
   currently selected unit and its order obvious.
   Version 0.2.73 implements the owner-selected four commands: Next unit, No orders
   this turn, Sleep until deliberately selected, and Cancel orders. Civilian/army/
   fleet persistence, automatic queue and trade-fleet eligibility are tested.
   Controls remain visible on phone portrait/landscape. Full productive-order
   artwork/context and physical Pixel comfort remain open. Evidence as above.
   Version 0.2.74 adds explorer-only red crosses for empty surveyed mineral tiles.
   It contains phone cabinet overflow and makes notices/icons non-intercepting;
   navigation/command hit grids and actual top/middle/bottom End turn taps pass.
   The reported top-only issue was not reproduced on the player's live battle;
   these checks are not a claim about every browser host or physical device.
4. [ ] **Improved civilian animations.** Give each role recognisable, appropriate
   work and idle animations: explorer surveying with a looking glass, builder
   hammering and engineer working on plans. Keep the established period style.
   Version 0.2.65 supplies six painted productive-work poses per role, including
   merchant and spy; shared map/cabinet rendering, fixed foot anchors, per-role
   timing, cancellation and reduced-motion behavior are verified. Waiting and
   ordinary movement still use standing art; idle animation and physical Pixel
   comfort remain separate work. See CIVILIAN-WORK-ART.md and the evidence below.
5. [ ] **Confirm nonproductive civilian movement.** Ask for confirmation when a
   click would move a civilian rather than issue a productive order. State the
   action and destination clearly; cancelling must preserve the civilian's
   position and previous orders. Do not add confirmation to routine productive
   work.
6. [ ] **Remove zoom lag.** Profile pinch, wheel, zoom buttons and panning with
   realistic map and unit loads. Keep the map responsive through continuous
   zooming on the Pixel and browser, including transitions to strategic views.
7. [ ] **Overhaul every menu using the perfected diplomacy theme.** Finish and
   review diplomacy first, then apply its parchment, frames, typography, buttons,
   icons and interaction conventions to the other menus. Diplomacy's primary
   action remains choosing a treaty and then its recipient on the map.
   Version 0.2.59 introduces a diplomacy-only shared theme for review: parchment
   and enamel materials, treaty seals, a map with a separate nation dossier,
   responsive phone layout and a wrapping nation directory. Power rankings and
   the separate favoured-partners tab were removed from diplomacy at Paddy's
   direction. Partner details remain in the nation dossier. See
   `MENU-DESIGN.md` and `outputs/visual-review/diplomacy259`. Owner visual review
   and conversion of the other menus are still outstanding.
   Version 0.2.60 follows Paddy's correction: one continuous, scrollable world
   map replaces the Europe/New World/World buttons. Dragging is kept separate
   from treaty selection. Evidence: `outputs/visual-review/diplomacy260`.
   Version 0.2.61 adds all major-power shields to the relation scale, clearer
   subsidy artwork, an off/on recurring-grant switch and illustrated major
   exports in Information, following Paddy's review. Evidence:
   `outputs/visual-review/diplomacy261`. Version 0.2.62 removes the rejected
   horizontal flag clustering, reduces marker size and replaces the subsidy
   percentage boxes with illustrated coin choices. Evidence:
   `outputs/visual-review/diplomacy262`. Version 0.2.63 applies a shared visual
   layer across the main menus, following the owner's broader Unslop request.
   Owner acceptance and further research-screen art polish remain open. See the
   completion record below.
8. [ ] **Images for trade and industry.** Provide consistent illustrations for
   resources, manufactured goods and production processes, alongside readable
   amounts, inputs, outputs and labour requirements.

<!-- Item 9 is complete; restart the list at 10 to retain its visible number. -->

10. [ ] **Skippable guided starting tutorial.** Guide players through the tasks
    and menus they actually use each turn: civilians, development, transport,
    food and workers, industry, research, trade, diplomacy, armies and fleets.
    Use short prompts attached to real actions, progressing when the action is
    completed. Explain one thing at a time and omit filler text. Skip must be
    available throughout; allow the tutorial to be restarted from Help.

## Reviewed additions and corrections

11. [ ] **Audit the existing warnings against the original rules.** Some
    warnings already work; inspect them before changing them. The researchers
    are idle warning belongs at the start of a turn after research was idle for
    the previous turn. It is not a new pre-emptive end-turn warning. The food
    warning appears only when the player can ship more food in AND will hit zero
    food if they do not. Test both conditions independently and together. Do not
    introduce the proposed generic end-turn review or expand the economic report.
    Version 0.2.68 verifies the actionable food condition for both transport
    models, including replacing material cargo with food. Research is not a
    pre-emptive End turn warning; its start-of-turn audit remains open.
12. **Rejected: supply-network overlay.** Do not add the proposed economic
    overlay as part of this work. Paddy wants less economic reporting, not more.
13. [x] **Simplify the existing end-turn screen.** The proposed next-turn
    economy forecast is rejected. Remove the excessive economy breakdown already
    on the end-turn screen instead of adding forecasts or further summaries.
    Preserve necessary trading decisions, turn resolution and the specific
    warnings in item 11. Keep detailed economy information in its relevant menu.
    Version 0.2.68 bypasses review on ordinary turns. A compact prompt appears
    only for living troops of a wartime enemy bordering the capital, or food
    reaching zero when additional connected food can actually be shipped.
    Neutral neighbours, routine economy details and idle-order reminders do
    not interrupt. Trading, incoming diplomacy and pre-turn recovery snapshots
    remain functional. No speculative extra danger categories were added.
    Evidence: `outputs/visual-review/turn-flow268/README.md`.
    **News follow-up completed, 4 December:** AI powers now initiate paid minor
    consulates, embassies, pacts and eligible invitations; foreign pacts are
    public news naming both parties. News opens after the final battle as well
    as ordinary turn resolution. Phone turn-start and post-battle browser checks
    passed, alongside AI command/save-resume tests. The diplomatic target/budget
    policy is a rebuild adaptation, not verified original AI parity; autonomous
    grants remain outside this news fix. Evidence: docs/WORLD-NEWS-AUDIT.md.
14. [ ] **Builder resource finder in the bottom-right panel.** When a builder
    is selected, fill the available bottom-right space with images of resource
    types they can improve. Beside each image, show the number of eligible tiles
    of that type in the player's kingdom. Clicking an image centres on an
    improvable tile of that type; repeated clicks cycle through the other
    eligible tiles. Keep the builder selected and do not issue an order merely
    by browsing. Counts must reflect current improvement eligibility and update
    as it changes. Never expose undiscovered resources. This replaces the
    proposed general resource/development overlay.
15. [ ] **Unified order feedback on the map.** Give civilians, armies and fleets
    consistent selection highlights, legal destination previews, planned routes
    and completion estimates. Make selecting and rescinding a pending order
    straightforward; do not change what orders the rules permit.
16. [ ] **Save slots and recovery.** Audit and strengthen manual saves,
    pre-turn recovery snapshots and save export/import. Show nation, year and
    timestamp clearly; ensure a failed load or update cannot replace a good save.
17. [ ] **Useful battle reports.** Explain casualties, damaged or lost units,
    retreats, captured territory and the principal reasons for the outcome.
    Link reports to the location and surviving army or fleet.
18. [ ] **Consistent sound feedback.** Add restrained period-appropriate sounds
    for selection, accepted/rejected orders, completed work and combat, with
    separate music/effects controls and a clear mute option.
19. [ ] **Accessibility and phone comfort.** Check text scaling, touch targets,
    contrast, optional symbols alongside nation colours, and reduced motion.
    Verify portrait and landscape layouts without losing important actions.
20. [ ] **Complete campaign and device validation.** Play through to verified
    victory and defeat, including late-game performance, AI competition,
    overseas supply disruption, interrupted turns and save/load. Verify offline
    play, Android background/resume and longer sessions on the Pixel.

## Additional owner requests

21. [ ] **Power rankings redesign.** Redesign the rankings screen for clear
    comparisons and consistency with the agreed menu style. Retain the eight
    ranking categories, including army and navy strength, using readable bars
    rather than exposing exact hidden AI strength scores. Verify phone layouts.
    This does not reinstate the removed rankings button on the diplomacy screen.
22. [ ] **Computer power economy and personalities.** Paddy, 4–7 December:
    early research should fund every project at the minimum step, rising only
    once income is stable; selling early is usually bad play, so powers sell
    only surplus harvests or when short of money; powers should differ (some
    chase favoured trade partners, some technology); and powers should find and
    exploit gold, gem or diamond provinces. Branch `ai-temperaments` implements
    revision 1: seed-derived temperaments, minimum-step early research, an
    income history, trade drive in minor diplomacy, riches mining value,
    New World mineral surveying and a riches conquest objective. 1,048 tests and
    48-turn all-AI audits on two seeds: early research spending fell from
    $11.8–14.7k to about $7k, cash at turn 21 rose from about $0 to $3.4–6.3k
    and debt turns fell from 2–14 to 0–3.
    Paddy, 7 December (revision 2 direction): personalities stay mild and
    finance-led (minimum step normally, zero and rival-known technologies when
    tight, one decisive technology when plentiful); less mercantile powers
    favour military technology and are slightly readier for sensible wars; the
    New World conquest gates (Road Construction, strength 14, home garrison)
    were invented and are removed for tribal targets; two mercantile powers get
    a Merchant early and a rough tribal-capital location, consulate around turn
    5, then embassy, land purchase, development and overseas profits.
    Revision 2 is implemented on the branch with 1,071 passing tests. 48-turn
    all-AI audits on two seeds, with battles resolved: the first New World
    conquests come at turns 5–10 instead of none. Mercantile consulates open at
    turns 2–4. Embassies and first purchases come at turns 21–24 (one at turn
    48). Overseas profits start at turns 36 and 46 (seed 123 only). Open:
    conquered riches are not yet mined within 48 turns; France and Sweden run
    short of cash; no Old World wars occur.
    Paddy, 8–10 December (revision 3 direction): iron first and bought early;
    wool after iron; no homeland ports until New World provinces are held;
    powers export goods and take New World land rather than run short of cash;
    powers must not all bid timber; keep iterating until Old World wars and
    victory happen. Revision 3 is on the branch with 1,109 passing tests.
    300–400-turn all-AI games on two seeds, battles resolved: Sweden won at
    turn 370 (seed 777) and Holland at turn 379 (seed 5091), after three and
    four powers lost their capitals; 88 and 111 battles. Before revision 3 no
    power won by turn 300. Not yet reviewed in play by Paddy. Policy and evidence:
    `docs/AI-TEMPERAMENTS.md`. Server rules change: needs a Sites backend deploy
    for multiplayer.
    Paddy, 10 December (tournament review): surplus cash is usually a mistake;
    spend it on trade before it piles up, and once large, on technology. 15
    regiments is a mid-game army, not a maximum. Attacks on minor nations
    should rarely fail: follow the AI rules and use 3 guns (the manual's three
    mobile guns and a firearm regiment); cavalry with guns can be the firearm;
    Old World minors have extra defenders, so bring slightly more. Implemented
    on the branch: every fort siege needs 3 mobile guns plus a firearm regiment
    (two Light Artillery or heavy guns no longer count); one more line regiment
    against Old World minors; standing army 0.5 of the workforce (was 0.3);
    purchase stock targets 8 instead of 4 while cash is at least $10,000;
    plentiful-cash research funds every open project up to six steps. Earlier
    evidence: tournament rounds 1–2 found attacks on Old World minors won 67%
    and on Great Powers 39%; hoards of $37,000–$86,000 with 12–25 regiments.
    Also fixed: a power with no timber income develops its own timber first
    (Portugal starved and was eliminated in 5 of 10 round 1 games).
    Verification pending: tournament rounds 3–5.
23. [ ] **Instant battle results and a manual/automatic battles setting.** Like
    the original, let the computer settle a land battle and report the result,
    and let the player choose manual or automatic battles in a settings menu.
    Implemented 10 December 2026 (branch `claude/busy-roentgen-584833`) and
    merged to main for browser publication at Paddy's request ("add it to the
    main game"). The battle screen offers **Instant result** from
    deployment; Game menu → Land battles switches manual/automatic. Resolution
    reuses the tactical battle AI and rules headlessly (no new formula), so an
    instant result equals Auto battle from the same position; verified
    byte-identical in the real game and in unit tests. Online, every human in the
    battle must agree. Evidence: `outputs/visual-review/instant-battle/README.md`.
    Headless callers can use `resolveNextLandBattle(state)` in
    `game/campaign-battle.mjs`. Online instant results appear only after the
    Sites backend is redeployed; until then the client hides the option. Owner
    visual review, that backend deployment and physical Pixel timing remain open.
24. [ ] **Order units from the map without the menus; see base resources in
    Industry.** Paddy, 10 December 2026, while playing Portugal: "I want to be
    able to order my engeneer without the menus filling the screen", "When I
    click the screen to order my civilians it opens the menu but that's not
    intended", and "On the industry page I need to be able to see my base
    resources available". Implemented 10 December 2026: in the map-only view, a
    tap on a unit, or a tile while a civilian, army or fleet awaits a destination,
    now gives the order instead of restoring the controls. A slim strip under the
    map keeps the selected unit's order buttons, and **Show controls** brings the
    rest back. The Industry page opens with **Base resources available**: each
    workshop input that no workshop makes, as store plus this turn's connected
    deliveries and the amount left after planned orders. Checked in a separate
    browser copy at 770×1004 (engineer road order by one tap with menus hidden;
    ledger figures). Paddy also asked: "When a boat makes a beachhead we need
    the boat to move to a new position next to the proviince to show the order
    has been given". A fleet with a beachhead order is now drawn at the sea cell
    of its zone nearest the target coast (wrapping east–west), with the dashed
    order ring; the saved ship location is unchanged (`map-markers.test.mjs`).
    Owner review in play remains open.
25. [ ] **Native capitals carry their nation's name.** Paddy, 10 December 2026:
    "I thought the capital of cherokee was cherokee the province" and "I can tell
    you the first names on the list are the capitals". Before this change, names
    were dealt in province-record order and capitals chosen separately, so no
    tribe's capital had its own name (Cherokee → Bronco, Aztecs → Texcoco, Incas
    → Pachacamac). New campaigns now give the established capital the first name
    from the original str#enu list (Cherokee, Tenochitlan, Cuzco, Iroquois…), the
    other provinces the rest in record order. Saved campaigns keep their names.
    Test: `map-province-names.test.mjs` (seeds 1500 and 1501).
26. [ ] **Reserved fire before the enemy's attack lands.** Paddy, 10 December 2026:
    "When ranged troops attack because they didnt attack last turn that should
    happen as soon as the enemy enters the range they can damage an allied troop.
    the attack should not wait for the enemy to complete their attack". The manual
    (p.61) rule fired only at a mover threatening the shooter itself, otherwise at
    the end of the enemy's turn. Now a regiment with an unused shot fires when a
    moving enemy is within reach of any allied troop, and before an enemy attack
    (moving or not) resolves; a routed or destroyed attacker does not attack.
    Test: `battle.test.mjs` (fails on the previous rule).
27. [ ] **Regiments are not pinned by an enemy to their east.** Paddy, 10
    December 2026, after a broken pikeman surrendered at Nyack with a clear
    route ("its not as the origional had it", "if it was I'd be ready for it")
    and units could not move round to attack from behind. The step rule tested
    neighbour 1 as one flank of every move, so an enemy directly east pinned a
    regiment. That matched the recorded CalculateMoveMap cases
    (`outputs/Native-movement-audit.json`, 26 of 26), but the owner rejects it
    as not the original's play, and asked to flank enemies. Owner's choice
    (option 1 of three): a step is blocked only when enemies hold both tiles
    flanking it, so regiments walk round a single enemy and retreat freely but
    cannot squeeze through a one-tile gap. The audit file is kept as evidence of
    the deviation. Tests: `battle.test.mjs` (Nyack position; flanking; gap).
    Replaying the Nyack rout 200 times: the pikeman fled every time.
28. [ ] **Computer powers move on from minors a rival has won.** Paddy, 10
    December 2026: "all the AIs are too focussed on the same minor nations ...
    I've won switzerland and holland has won italy so the other nations should
    move on. Especially the diplomacy focussed ones". On turn 9 all five powers
    held consulates only in Italy and Switzerland (the iron exporters); Ireland,
    Scotland, Denmark and Germany had none. A minor whose favoured partner is a
    rival at least 5 relation points ahead is now conceded: no subsidy, and its
    office no longer fills a partner slot. Each rival office at a minor divides
    its attraction, so powers spread out, and mercantile powers court three
    minors instead of two. Replaying turn 9: Holland opens a consulate in
    Germany and Spain then turns to Ireland and Denmark. Test:
    `ai-diplomacy.test.mjs`.
29. [ ] **Computer powers manufacture what pays.** Paddy, 10 December 2026: "the
    prices of good are fluctuatin like crazy fabric is up a huge %" and "If
    fabric is 436 and wool 100 its a no brainer to start producing it". The
    original price arithmetic (Native646820) was unchanged; four or five powers
    bid for fabric every turn against one offer, so it rose 265 → 436 in ten
    turns, while their labour went to lumber and cast iron. Owner refinement:
    "priority is still what they lack, but when the profit is over a certain
    threshold". A recipe whose output sells for at least 60% over its inputs at
    current prices (normal is about 30%; `AI_PROFIT_PRIORITY_MARKUP`) goes
    first and makes at least one unit; other labour follows what the power
    lacks. A computer power does not bid for a good when what it makes that
    turn already brings its stock up to the target. Replaying turn 10: England and Sweden weave fabric and stop bidding
    for it; France and Holland, without wool, bid for wool and fabric. Test:
    `ai-imports.test.mjs`.
30. [ ] **Cancelling a civilian's order the same turn gives its cost back.**
    Paddy, 11 December 2026: "If I give a civilian an order and then cancel it
    for another order it seems the resources are consumed." Orders paid their
    lumber, cast iron or cash when given, and cancelling only cleared the order;
    builders, engineers and merchants also stayed on the target tile. An order now
    records what it cost, the turn it was given and where the civilian stood;
    cancelling it that turn refunds the cost and returns the civilian. Work under
    way from an earlier turn is not refunded. A ledger of the recorded turns
    showed two losses, each 1 lumber and 1 cast iron: turn 12 (builder left on
    78,48) and turn 13 (engineer left on 80,50). Test:
    `civilian-deployment-cancel.test.mjs`.
31. [ ] **Three regiments take an ordinary native province.** Paddy, 11 December
    2026: "Why do they need 5 regiments? None capital new world provinces are
    easiliy defeated with 3". The 5 was a rebuild tuning choice (tournament
    traces), not the original or an owner rule. `TRIBAL_LINE` is now 3 and a
    native capital keeps 5 (`TRIBAL_CAPITAL_LINE`). On Paddy's turn 13 every
    power had beached carracks and 3 regiments but waited for 5; replaying it,
    England, Sweden, Holland and Spain land 3. Test: `ai-expedition.test.mjs`.
    Correction, 11 December 2026 (Paddy: "3 regiments being able to take out a
    capital sounds sus"): native capitals carry the original's town flag as
    `startingCapital`, not `capital`, so the five-regiment rule had never
    applied. Holland in fact took Gazit, the Sioux capital, with 5 (three knights)
    against 6 defenders. The check now reads `startingCapital`; Seneca, the
    Iroquois capital, needs 5.
32. [ ] **Computer powers hold no aimless reserves.** Paddy, 11 December 2026:
    "Why does the AI hold any resources in reserve? ... resources are for using.
    making a plan to hold some to save for specific thing but a reserve thats
    aimless is pointless - they should instantly be using their 4 to make 2
    workers". Removed: the 2 fabric kept back from worker hiring; the 4 fabric,
    lumber and cast iron kept back from regiment recruitment; and the +4 (or +6)
    added on top of a planned regiment's, merchant ship's or upgrade's cost.
    Planned holds keep exactly the planned item's cost. Peacetime army growth
    leaves the fabric for the workers food allows that turn, so workers come
    first. Regiment recruitment checks unallocated stock (production orders
    already claim theirs). Replaying turn 13, every power hires a worker; under
    the old rules only Sweden did. Tests: `ai-army-upgrades`, `ai-war-readiness`,
    `economy`.
33. [ ] **Food rations view and food news.** Paddy, 11 December 2026: "We need a
    clear view of our food rations not just our supply the amount we have in
    stock. If we run out we need to be notified with a message in our news ...
    so we can act before we lose any workers" and "get a message if workers get
    sick form lack of one food type". The Industry page shows a Food rations
    table: grain eaters and meat-and-fish eaters, arriving, in store (meat and
    fish separately) and left after the meal, with the first turn a worker
    will be unfit or anyone will starve (`food-outlook.mjs` replays
    `feed()` turn by turn). At the end of each turn the news warns when that
    happens within two turns, and reports workers who ate the wrong food or
    starved. On Paddy's turn 17 save the forecast matched the game: 1 worker
    unfit each turn because meat and fish (7 arriving) fall one short of 8
    eaters; no worker has starved. Test: `food-outlook.test.mjs`.
34. [ ] **Workshop amounts show what will be made.** Paddy, 11 December 2026: "When
    insufficient resources limit an amount made that number should drop to
    reflect reality". A standing order of 2 lumber showed 2 while only 3 timber
    were available, so 1 would be made. The workshop stepper now shows the
    amount that will be made, and a note gives the order and the missing input
    ("2 ordered · only 1 possible: short of Timber"). The standing order itself
    is kept and resumes when supplies allow. Checked on Paddy's turn 22 save.
35. [ ] **Battles without the player resolve out of sight.** Paddy, 11 December
    2026: "It's making my watch the AI battle! ... in the real game the AI battles
    should auto resolve". A battle with no human side was mounted and played on
    screen. It is now resolved in the background with the instant resolver and
    its result goes to the news. Checked on Paddy's turn 24 save (England
    against the Taino at Ciboney): no battle screen, turn 25 opens with
    "england won the battle for Ciboney."
36. [ ] **Each solo campaign gets a new New World.** Paddy, 11 December 2026, on
    finding diamonds in both of their first two provinces: owner chose "Yes,
    random maps". Every solo campaign had used map seed 1500, so the New World was
    identical in every game. The original generates a new New World per game and
    keeps the historical Old World. New, recovery and first-run campaigns now use
    a random 32-bit seed (multiplayer rooms already did). Checked: the Old World
    is identical across seeds while the New World differs; 30 random seeds all
    generated valid worlds (about 80 ms each). Across 40 maps, 5.7% of New World
    provinces have diamonds, and two neighbouring provinces both have them about
    1 time in 200.
37. [ ] **Computer powers buy raw materials only when processing pays.** Paddy, 11
    December 2026: "Iron now costs 212 which is more than half the cost of cast
    iron that seems highly ineficient". Two iron make one cast iron (391), so
    smelting lost money, yet all five powers bid for iron every turn against two
    units on sale (Holland with 17 in store): the iron-first rule bid below 20
    iron, and item 22's scarce-material rule allowed three times the target. A
    raw material is now bid for (and bought under the iron-first rule) only if a
    product the power can make from it sells for more than its inputs; when none
    does, only a real shortage of a product nobody sells justifies a bid.
    Replaying turn 26: no iron bids; France and Spain bid for cast iron instead.
    Test: `ai-imports.test.mjs`.
38. [ ] **Computer powers anticipate food shortages.** Paddy, 11 December 2026:
    "The AI should be able to anticipate starvation and stop it ... France making
    such a drastic mistake so early is not viable". France had 6 grain a turn
    for 7–10 grain eaters from turn 4; its grain ran out on turn 18, four workers
    were unfit for eight turns and three starved (8 workers to 4). Causes: the
    iron-first development rule scored every non-iron tile 0 while no iron
    arrived, so the builder stood idle from turn 10 beside about 30 undeveloped
    grain farms; and worker hiring and recruitment counted 30 fish in store as
    food for grain eaters. Now a food type short of its eaters outranks the iron
    rule for development and is bid for first when anyone sells it; hiring and
    recruitment count room per food type (`game/ai-food.mjs`). Replaying turns
    4–21 all-AI: France had no unfit or starving workers and kept about 19 grain
    in store. Test: `ai-food.test.mjs`.
39. [ ] **AI keeps developing while its iron route is built.** Paddy, 11 December
    2026: "once the builder has developed iron he should certainly develop other
    things ... some resources do need to be saved for the engineer to connect the
    iron ... if road going to the iron has naturally connected some food it seems
    a no brainer for it to be developed"; and "Why would france want bronze over
    iron in their current predicament?" France, with one production slot and no
    cast iron, made bronze (121% markup) while every development needs lumber
    and cast iron. Now: below 2 lumber or cast iron, making it comes before
    profitable goods (item 28); and while no iron arrives, a computer builder
    develops other connected resources from construction goods above the
    3 lumber / 3 cast iron reserve kept for the iron route, iron first. Replay of
    turn 32: France orders cast iron, not bronze.
40. [ ] **Battle screen: compact bottom bar.** Paddy, 11 December 2026: "The battle
    screen is dominated by the buttons so I can barely see the battlefield. The
    buttons should be small and all down the very bottom with the troop details
    in line with the buttons". Below 800px wide, one bar at the bottom holds the
    regiment details, the regiment list and 28px buttons, with the view buttons
    beneath (`game/battle-compact.css`); wide screens keep the side cabinet. On
    the owner's 669×669 window the battlefield grew from about 90px to 442px;
    checked at 390×800 too. `royal-battle-browser.mjs` now accepts the roster
    beside the details (not run: its Playwright runtime is missing here).
41. [ ] **War targets weigh New World borders and weak armies, with units weighted
    by strength.** Paddy, 11 December 2026: "Adjacency in the new world should be
    a war influencer - so should weak army"; "1 unit is not equal to one unit -
    more advanced units need to count more. to deduce the exact counting run
    sims of various combats". Battles here do not vary with the seed (18 repeats
    always agreed) and same-type fights go to the larger side even at 4 against
    3, so win/loss tallies say little. Instead, for each regiment type, the
    number of reference regiments needed to beat two of it, attacking and
    defending, on three terrains; references levy, pikeman, musketeer, knight
    and culverin, combined geometrically because matchups differ (cavalry beats
    more than ten levies but loses to two musketeers). Weights, levy = 1:
    musketeer 2.3, knight 2.4, horse artillery 2.4, regular 3.0, grenadier 3.9,
    guard 5.4, field artillery 4.9 (all in `game/ai-army-strength.mjs`; scripts
    `simulate-regiment-equivalence.mjs` and `fit-regiment-weights.mjs`). Old
    World war targets now rank owners by weighted army strength against ours,
    made more attractive by a shared European border (×0.6) or a New World
    border (×0.75); minors still come before Great Powers unless the war policy
    says otherwise, and an ally is never a target. Test: `ai-campaign.test.mjs`.
    Follow-up, 12 December 2026: "cossacks mobility maybe they are more useful
    than you basic test suggests I feel like field artillary are worth more than
    4.9 levies ... Forts should count for something". A second measurement adds
    four of each type to six regiments of a period army against ten enemy
    regiments (ten deploy a side: 10, 12 with Nationalism, plus the best general's
    medals) and scores health kept (`simulate-regiment-marginal.mjs`,
    `fit-regiment-weights-mixed.mjs`). Infantry and artillery now use the mean of
    both: musketeer 3.2, culverin 3.4, horse artillery 3.4, royal artillery 4.4,
    guard 4.7, field artillery 4.8. In automatic battles cavalry added to a mixed
    army did no better than levies (cossack 0.7), so cavalry keeps its
    head-to-head weights; the battle AI does not use speed the way a commander
    does. Forts, against four musketeers: unfortified needs 5 musketeers; level 1
    needs guns (1 field artillery + 2 musketeers, or 1 royal artillery + 6); no
    mix of culverins and musketeers up to ten takes level 3 and it needs 10 royal
    artillery, but 1 heavy artillery + 2 musketeers or 1 field artillery + 6 do. War
    targets now multiply an owner's strength by 1 + 0.45 × the lowest fort level
    among its reachable provinces. Test: `ai-campaign.test.mjs`.
    Second follow-up, 12 December 2026: "Levies are basiaclly not a real unit -
    they are useless for me a 1 is a pikeman but cavalrys extra move speed is
    something that can be abused in combat to draw ranged units auto attacks - chase
    fleeing units and flee so I think Cavalry will be under rated in your tests".
    Six cossacks beat seven to ten levies attacking or defending; the mixed-army
    result reflected the battle AI's use of cavalry. Weights are now on a pikeman =
    1 scale (levy 0.56, musketeer 1.78, cossack 1.25, knight 1.67, field artillery
    2.67, guard 2.61), and cavalry carries a 25% premium over its head-to-head
    measurement for speed a commander uses: the owner's judgement, not a
    simulation. Note: the three "terrains" in these simulations gave identical
    results, so the battles were effectively fought on one battlefield.
    Third follow-up, same day: "Your numbers are so bad. The levy, cossack, knight,
    musket are fine. A guard is a late game unit. do 2 guards vs 10 pikemen and have
    the guarts kite backwards while shooting . Field artillary should also be about
    a 10 but we will focus on guard for now". `scripts/simulate-kiting.mjs` steers
    one side by hand: step to the tile that keeps an enemy in range while staying
    out of a pikeman's reach, then fire. Under the battle AI 2 guards lose to 10
    pikemen attacking and defending; kiting, they win both. One kiting guard beats 7
    pikemen both ways (60–80% health left) and loses to 8: guard = 7.5 pikemen.
    Fourth follow-up: "Now test guards against field artillary and other late game
    units" (`scripts/simulate-guard-matchups.mjs`): the most of each type that 2,
    then 4, guards beat attacking and defending, guards steered by kiting or the
    battle AI (better of the two), the other side by the battle AI. 4 guards beat 2
    field artillery, 2 heavy artillery, 1 siege gun, 3 light artillery, 4 rifle
    infantry or sharpshooters, 5 grenadiers, 6 regulars, scouts, cuirassiers or
    carbine cavalry, 7 horse artillery or skirmishers, 8 hussars. Weights (pikemen):
    field and heavy artillery 12.5, siege gun 15, light artillery 7.5, rifle
    infantry and sharpshooter 6.75, grenadier 5, regular 4.65, horse artillery 4,
    skirmisher 3.75; late cavalry with the 25% speed premium: hussar 4.44, scout,
    cuirassier and carbine cavalry 5.81. The other side was not steered by hand, so
    long-range guns may still be undervalued.
42. [ ] **One "No orders this turn" in each menu mode.** Paddy, 11 December 2026:
    "with the menus minimised my army has 0 no orders this turn buttons - with the
    menus enlarged there are 2 ... it should be 1 and 1". The army panel's "Done
    this turn" duplicated the order bar's "No orders this turn" (both mark the
    army done); it is removed. The minimised order bar for a selected army or
    fleet now carries "No orders this turn" (shown only in that mode).
43. [ ] **Tap one of our port provinces to dock a ship.** Paddy, 11 December 2026:
    "if we just click on a province of ours with a port while the ship is
    selected it should dock". Any tile of a province with an anchorage now
    returns the selected ships there (the capital first); before, only the port
    tile itself worked. Test: `fleet-map-target.test.mjs`.
44. [ ] **Full menus in the minimised bar's vellum.** Paddy, 11 December 2026: "The
    beige menu when menus are minimised looks nice - the green menu when menus
    are maximised looks horrible". Header, order buttons, cabinet and menu bar
    now use the vellum, ink and brass of the minimised bar
    (`game/menu-vellum.css`); disabled order buttons stay opaque. Visual only;
    checked at 669×669 on a copy of turn 37.
    Follow-up, same day: "Theres still a green overlay that looks out of place".
    The order receipt (View / Undo / ×) was still green; it now uses the vellum
    and, in the stacked portrait cabinet, takes its own row under the orders
    instead of covering them.
45. [ ] **Better port design.** Paddy, 11 December 2026: "ports need a better
    design". A port was a blue anchor character beside the town. It is now a
    timber quay with a T-head, mooring posts and a cargo crane, pointing from the
    town towards the anchorage ships use (`drawPort` in `game/map-markers.mjs`),
    running beside the anchorage so a docked fleet does not hide it; far out it
    is a small anchor badge. Visual only. Follow-up, 12 December 2026: "Ports don't
    look good enough still": the drawn quays floated off the coast as thin lines
    beside painted art. With Paddy's approval a painted harbour (stone quay,
    treadwheel crane, warehouses, timber jetty) was generated with ElevenLabs
    (Seedream 5.5, transparent background, about $0.02), cropped and scaled to
    720 x 403 (`game/assets/harbour.png`); it sits on the town's sea side,
    mirrored so the jetty faces the water. Checked on Lisbon and two New World
    ports in a copy of turn 48. Codex, which painted the earlier art, could not
    run through its bridge (the app had updated; its old path remained).
    Second follow-up, same day: "it looks a little bit glued onto the map ... drag
    it a little bit into the sea ... a tiny bit more basic ... not matching the tone
    of the rest of the map ... get Codex to look at the other sprites ... slightly
    smaller, but nowhere near as small as the previous version". Codex (run
    directly, given towns-forts.png, ships.png and the old harbour) repainted
    `harbour.png` (720 x 451): one warehouse, a wooden crane, crates, a short
    jetty on a stone quay with a rocky shoreline base. It is drawn about 20%
    smaller, over the water at the coast rather than on the town tile, so towns
    and resources stay clear. Checked on two New World ports in a copy of turn 48.
    Third follow-up: "They look terrible. the shore is a line that cuts through
    the dock" — the harbour straddled the coast. It now stands wholly in the sea
    beyond the shoreline (halfway to the anchorage), upright and mirrored only;
    Paddy: "Now the dock is fully in the sea I think it looks pretty good".
    Still open: "The docks also still look too detailed compared to the ground".
46. [ ] **Automatic labour only at end of turn.** Paddy, 12 December 2026: "auto
    assingnment of unused labour might be getting in the way - auto assingnment
    should only happen at the end of turns not during". At end of turn the
    automatic picks were written into the standing orders, so they returned the
    next turn as the player's own orders, and Industry counted them as working
    ("22 / 22 labour working · 0 idle") while only 12 labour was ordered. Spare
    labour is now put to work at end of turn for that turn only; Industry shows
    labour ordered and free labour, noting what will be put to work if still
    free. Follow-up, same day: "I've taken off all my cast iron and I'm trying
    to add one back right now and its not letting me". Raising an order checked
    only goods in store (1 iron) while Industry counted this turn's deliveries
    (1 + 2 arriving) and deliveries reach the stockpile before the workshops
    run. Orders now count arriving deliveries too. Test: `production-plan.test.mjs`.
47. [ ] **Recruit with up and down counts; say what is lacking.** Paddy, 12 December
    2026: "when we recruit units we should have up and down buttons instead of a
    recruit button so we can easily select how many we want and reverse our
    desicion - having to scroll down to see what you have recruited is bad. If we
    can afford the unit what we are lacking should be displayed in a pop up
    message". Each Recruitment card shows how many are recruited this turn with
    − and +; − returns the last one with its goods, cash and worker (new engine
    order `cancelRecruit`). When + cannot recruit, a pop-up lists every missing
    requirement: research, cash, goods not reserved by workshop orders, workers,
    free labour (`game/recruit-shortfall.mjs`). Tests: `recruit-count.test.mjs`;
    checked in a copy of turn 48, where a second knight reported "Free labour:
    need 1, have 0".

48. [ ] **A strong army on a weak economy goes to war early.** Paddy, 12 December
    2026: "For Spain to have any chance it has to start using its army to gain an
    advaage imiediatly"; "Spains positition of having a strong military and weak
    production should make them favour a war. They should be attaching new world
    provinces until they border another nation and then they should attack there.
    AI nations should mostly be peacful before they discover horse artillary but in
    this spot Spain's only way to stay competitive is to start a war"; "These early
    wars should be rare and just in this exact position where they have the
    strongest army but less than half the work force of another nation".
    `desperateForWar` (`game/ai-campaign.mjs`): the strongest weighted army of all
    living Great Powers and fewer than half the workers of at least one. Such a
    power, before Horse Artillery, targets a non-allied rival colony beside its own
    (weakest army first), and otherwise the tribal coast that would border one.
    Turn 51 of Paddy's game: only Spain qualifies (13.9 army, 10 workers against
    Holland's 24); its target moves from Running Bear (Sioux) to Hobart (Holland),
    beside Spanish Mayapan, and stays there on recorded turns 52 to 54 (Portugal's
    army reaches 12.6 against Spain's 12.7 by turn 54; once it is larger, Spain no
    longer qualifies). Test: `ai-campaign.test.mjs` (exactly half the workforce, a
    stronger rival army or an ally all keep the peace).
    Follow-up, same day: "They will make no progress on amsterdam as they dont have
    horse artillary"; "New world combat is their only option". A replay from turn
    51 had Spain declare on Holland at turn 54 and then aim at Amsterdam: once at
    war, a European land front came first (map 5091 fix, where Spain had guns). A
    power with no guns at all now takes an enemy colony beside one of its own
    before any fortified European target; with a gun, or against an unfortified
    European province, Europe still comes first. Test: `ai-campaign.test.mjs`.

49. [ ] **End of turn carries on after diplomatic decisions.** Paddy, 12 December
    2026: "When you end turn and get a diplomatic decision it takes you back to
    your turn the ending of the turn should just continue". Answering the last
    peace offer, alliance offer or call to arms now continues the end of turn
    (solo games; multiplayer is unchanged), as the Diplomacy screen's Continue
    turn button did (`game/app.mjs`). Checked in a copy of turn 56 with an
    English alliance offer: Reject went straight on to the trade offers.

50. [ ] **Show regiments' medals.** Paddy, 12 December 2026: "When units earn
    medals lets have them display". Experience (checked in a simulated battle:
    every surviving regiment gets 35 for a win and 20 for a loss, none if
    destroyed, up to 400) gives one medal per 100: +10% attack each and better
    rallying; a general's medals add one deployed regiment each. Gold pips now
    show under the regiment's name on Army cards and on the battle roster, with
    "next medal at N" beside the experience (`game/medal-badge.mjs`). Checked in a
    copy of turn 56: 210, 95 and 400 experience showed 2, no and 4 medals.

51. [ ] **Town sizes on the map show rank.** Paddy, 12 December 2026: "To ma Broncco
    looks basically the same size as Tappan. I think we need some more
    differentiation". Both are small towns in the rules; Bronco was the native
    capital. Drawn widths (hexes): Great Power capital 1.30 (was 1.04), upgraded
    town 1.04, former native or minor capital 0.86 (was 0.72), small town 0.64
    (was 0.72) (`townWidth`, `game/map-art249.mjs`). Picture only: town level
    still drives the economy. Checked at Bronco, Tappan and Lisbon in a copy of
    turn 56. Correction, same day: "native capitals are large towns in the rules
    100%". New World native capitals now start as large towns (town level 1),
    giving their owner the large-town province production and picture; older saves,
    including Paddy's, are brought into line on load (`game/native-capitals.mjs`;
    test `native-capitals.test.mjs`). Bronco's province (1 tin, 3 timber) yields
    nothing yet.
    Follow-up, same day: "I'm still getting no lumber from Broncco being a large
    town"; "I dont think you need to be shipping the wood to qualify for the lumber
    - you need to ship the lumber". Confirmed on the turn 60 save: as a large town
    Bronco makes 1 lumber from its six developed timber (a quarter, rounded down),
    shown as connected at Bronco's port whether or not timber is shipped; ordering
    1 lumber ships it. Paddy's tab had not been reloaded since an older build, so it
    lacked the large-town rule; no code change.

52. [ ] **The AI builds galleons once discovered.** Paddy, 12 December 2026: "The AI
    should be building galleons once discovered they are probably the best most
    versitile units in the game". The AI built only merchant classes and never a
    warship. Its ship choice now scores cargo + firepower (galleon 13, indiaman 12,
    fluyte 7, carrack 5) and its exploration and supply fleets may use galleons
    (`game/ai-ship-roles.mjs`). A galleon counts as naval strength and adds 6 holds
    while at home without orders. Test: `ai-merchants.test.mjs`.
    Follow-up, same day: "Galleons are not great for exploring due to their speed
    but they are great for using as your home fleet that will trade and protect
    your port". Exploration again uses only merchant classes; when a ship is
    wanted only for exploring, the AI builds the fastest merchant ship, and
    galleons are built for trade and supply, staying in the home fleet. Test:
    `ai-merchants.test.mjs`.

53. [ ] **Spoils of conquest: native capital prizes and captured technology.** Paddy,
    12 December 2026: "When we take a new world capital do we get some money?";
    "When we take a province from a rival major power is there a chance to steal a
    technology from them?"; "Yes, add both"; "see if yo ucan find anything in the
    manual so we can match the origional on these"; "prizes ive seen are 1k-3.5k so
    25% of them looks on the large side"; "go 17.5%"; "And then give me my rewards
    for the two capitals I've taken". The manual PDFs are not on this machine
    (docs/PROVENANCE.md keeps them out of the project), so these follow Paddy's
    account. A Great Power taking a New World native capital seizes 17.5% of the
    tribe's treasury (nearest $50, $1,000–3,500, never more than it holds). Taking
    a province from another Great Power has a 25% chance to capture one technology
    the loser knows and the winner lacks whose prerequisites the winner has; an
    active project for it ends. Capitals taken earlier are paid once on load:
    Paddy's turn 58 save gains $2,900 for Seneca (Iroquois) and $2,100 for Bronco
    (Cherokee); Holland $1,550 for Gazit (Sioux). Native treasuries grow by about
    $200 a turn and dip only when a tribe buys goods; an eliminated tribe's stays
    frozen. `game/conquest-spoils.mjs`; test `conquest-spoils.test.mjs`.
    Follow-up: "sometimes when taking a province from a major power you get some
    tiny amount of resources or money. lets have 15% of tech for new world province
    25% on old world. When taking a province you have 25% of taking some money when
    its an old world province - around 1k for a normal province and 3-4k for a
    capital. 25% of taking resources local to that province including grain meat
    etc". From a Great Power: technology 25% (Old World) or 15% (New World); in the
    Old World a 25% chance of $800–1,200, or $3,000–4,000 for the capital, from the
    loser's treasury; anywhere a 25% chance of one turn of the province's own
    output (each resource at its level, e.g. Madrid 6 grain, 4 meat, 1 horse, 1
    wool) from the loser's warehouse. Never more than the loser holds; both sides
    get a report. Tests cover each rate over 400 seeded trials.
    Second follow-up: "Make the rewards scale down as the conqored nations stores run
    low". A native capital's prize is 17.5% of the treasury with no $1,000 minimum
    (still at most $3,500); Great Power money scales in proportion below a $20,000
    treasury (at $5,000, a quarter); seized goods are at most a quarter of the
    loser's stock of each good. Paddy's back pay is unchanged ($2,900 and $2,100).
    Third follow-up: "You get about 2k for old world minor captures and 4k ish for
    their capital". An Old World minor's province always pays $1,800–2,200, its
    capital $3,600–4,400, from the minor's treasury, scaled down below $10,000.

54. [ ] **A research goal empties once reached.** Paddy, 12 December 2026: "MY goal is
    still showing as galleons after I have unlocked it - goal should empty once its
    achieved". The goal now clears when its technology completes or is captured,
    and on load (Paddy's turn 58 goal, Convoying, was already known)
    (`game/research-goal.mjs`; test `conquest-spoils.test.mjs`).

55. [ ] **Attacking costs $100 a regiment, backdated.** Paddy, 12 December 2026: "It
    should cost $100 per unit that attacks is this implemented currently?" (it was
    not); "Add the 100 per unit attack and backdate it"; "Actually since you have a
    confirm screen just have the cost on there". The cost is paid when the attack
    order is given, refunded if the player cancels it, and an order the nation
    cannot afford is refused (the AI's attack then simply fails). The confirmation
    shows "Cost $N ($100 a regiment)". Backdating: saves keep no attack history, so
    the recorded turns 0–60 were counted (each battle's attacking side, each
    unopposed occupation's arriving regiments): Portugal 55 regiments, England 13,
    Holland 12, Spain 10, France 10, Sweden 3. These are charged once when Paddy's
    campaign next loads (turn 60 save: Portugal $5,514 → $5,014 after $5,000 of
    native prizes and the $5,500 charge). `game/attack-cost.mjs`; tests in
    `conquest-spoils.test.mjs`.

56. [ ] **New World ownership is readable at a glance.** Paddy, 12 December 2026:
    "Borders still need work. I'm looking at my new world provinces and its hard to
    make out which ones I have and which I need to take still". Portugal's colour
    (#4b956c) is close to the grass, so the option 5 colour band alone could not
    separate Portuguese and tribal land. Visual only: New World land tribes still
    hold is now shaded sepia and finely hatched; Great Power colonies keep their
    artwork with a faint tint of the owner's colour; the Old World and the option 5
    borders are unchanged (`drawNewWorldOwnership` in `game/map-borders.mjs`).
    Checked in the browser on Paddy's turn 60 save around Bronco and Tappan; awaiting
    Paddy's review.

57. [ ] **New World expansion costs relations with smaller powers.** Paddy, 12
    December 2026: "Does new world expansion come with diplomatic penalties in the old
    world" (it did not: only trade, war declarations, broken alliances and peace moved
    relations); "New world expansion should have small diplomacy penalities maybe 2
    per land taken. for any power you have more land than". Each New World province
    a Great Power takes costs 2 points of relations, both ways, with every living
    Great Power that then holds fewer provinces; never below the peacetime floor of
    50 (`game/new-world-envy.mjs`; test `conquest-spoils.test.mjs`).
    Follow-up, same day: "The new world expansion penalty doesnt apply when taking
    land from another major power. Will this lead to relations always trending
    down do we need anything to counterbalance?" Only tribal land now counts; a
    colony taken from another Great Power has no envy penalty (test in
    `conquest-spoils.test.mjs`). Relations have no drift towards a baseline: they
    rise one point per accepted deal between two Great Powers, ten for a pact and
    by grants. In Paddy's campaign trade moved Great Power pairs from 90 to 90–100
    by turn 60, so heavy expansion will outpace it; the floor of 50 bounds the fall.
    No counterbalance added; awaiting Paddy's decision.

58. [ ] **Minor nations are named and told apart by shades of grey.** Paddy, 12
    December 2026: "On the diplomacy screen the minor nations need names. We need to
    use different shades of grey on the main map and diplomacy map for minor
    nations so we can see the difference between them". Each Old World minor keeps
    one neutral grey (Ireland #d2d2cd, Scotland #6e706b, Denmark #e9e9e4, Germany
    #4f514d, Italy #8f918b, Switzerland #b3b4af), alternating light and dark so
    neighbours differ. It is used for the diplomacy map fill and emblem, the main
    map's zoomed-out atlas and its zoomed-in border colour. The diplomacy map names
    every minor and New World tribe in small italic beneath the Great Powers' labels.
    Tribes keep their sepia (`game/minor-shades.mjs`, `game/diplomacy-map.mjs`,
    `game/map.mjs`; test `minor-shades.test.mjs`). Checked in the browser on Paddy's
    turn 60 save; awaiting Paddy's review.

59. [ ] **Workers use the recruitment + and −.** Paddy, 12 December 2026: "The + - on
    recruitment should apply to workers too". Industry → Workers now shows the cost
    ("Recruit · 2 Fabric"; "Train · $100, 1 Paper, 1 Peasant") and the same count
    stepper as regiments: + recruits a peasant or trains the next rank, − undoes the
    last one ordered this turn and returns its fabric or paper, cash and the worker
    being trained. What is lacking appears in the same pop-up. AI material-advance
    training cannot be undone (`game/app.mjs`, `game/engine.mjs`,
    `game/recruit-shortfall.mjs`; test `recruit-count.test.mjs`). Checked in the
    browser on Paddy's turn 60 save: + took 2 fabric (19 → 17), − returned it.

60. [ ] **Research register overhaul: every technology, by subject, packed tighter.**
    Paddy, 12 December 2026: "I wans to do a full overhaul of the research view - I
    feel like I can only find some tech using the search function and new players
    wont know the names. lets introduce so slight color variations. Lets also pack
    the page closer together so we can see more techs at once". The register now
    opens on All, not Available: all 96 technologies grouped under Gathering, Army,
    Finance, Industry and Navy. Each subject has a faint tint of its own (green, red,
    gold, slate, blue) on its heading, subject button and cards. Within a subject come
    projects in progress, then what can be researched now, then locked technologies
    (muted) naming the prerequisites they still need; each name finds that
    technology. One line lists the discoveries. Cards are compact (36px art, two
    lines of description) in an auto-fitting grid, two or three to a row on wider
    screens; the goal path is starred and outlined in gold. Every unknown technology
    has Set goal on its card. Views: All, Ready now, Discovered; search unchanged
    (`game/research-screen.mjs`, `game/research-register.css`, `researchFind` in
    `game/app.mjs`). Awaiting Paddy's review.

61. [ ] **Offers are edged in the offering nation's colour.** Paddy, 12 December 2026:
    "When nations offer you diplomacy decisions or trade decisions the egde of the
    offer box should be the colour of the nation making the offer". Trade offers,
    alliance and peace offers and calls to war are framed in the offering country's
    colour: a Great Power's own colour, an Old World minor's grey (item 58), a
    tribe's sepia (`offerFrame` in `game/app.mjs`; `.nation-offer` in
    `game/campaign-polish.css`). Follow-up: Paddy saw no edge on an alliance offer from
    Sweden. Diplomacy decisions wear a parchment frame whose border `royal.css` forces
    transparent, so there the colour rings the parchment and runs down its left edge as
    an outline and shadow. Awaiting Paddy's review.

62. [x] **Unexplored land and sea fade into fog.** Paddy, 12 December 2026: "The
    unexplored map needs a graphical update - I think a gloomy black would look
    better"; then "I dont like the unexplored land being jet black instantly it looks
    too abrupt can we insteak make is gradually fade into foggyness?". Unexplored
    cells are covered by fog that thickens with distance from anything explored: a
    pale mist at the frontier, deepening to near-black about five cells out, over a
    misty grey chart (sepia in the zoomed-out atlas). The fog is painted once per
    change of knowledge into a small world-sized canvas, softened, and drawn scaled
    up, so panning costs one image draw (`game/map-fog.mjs`; `unexploredGloom` in
    `game/map.mjs`). The map hint now reads "dark chart is unexplored". Visual only.
    Checked on Paddy's turn 60 save at local and world zoom. Follow-up, 14 December:
    "I still am not loving the look of the unexplored territory - maybe sometimes we
    should see a detail around the edges but covered in mist?". Land one or two cells
    beyond the frontier is glimpsed: its ground and forest or hill artwork is drawn
    beneath uneven mist (each cell's density varies), never its resource, town or
    owner. Second follow-up, 14 December: "now the whole map feels misty we need another
    change of direction. Im finding it hard to decide where to attack next"; Paddy chose
    a dark chart with a narrow edge "but with glimpsed terrain that includes towns and
    resources". Now only the first ring beyond the frontier is glimpsed, in full (ground,
    artwork, native towns, surface resources; minerals still need prospecting; no owners
    or borders) under a thin, slightly uneven veil, and everything further out is
    near-black. Third follow-up, 14 December: "Look at my province Lamania - is there a
    borders bug? I cant see where it ends and tribe lands begin" (the glimpsed Maya land
    beside Lamanai had no border), then "75% of the time no glimpsed terrain 15% one tile
    of mist with a slight glimpse of what is behind (we can attack there with troops
    without exploring) 10% 1 tile fully revealed. All instances should have the clear
    cloured border shown". Each frontier cell draws a lot fixed by its position and the
    campaign (`frontierLot` in `game/map-fog.mjs`): dark, misted with a faint glimpse, or
    fully revealed (minerals still need prospecting). Province and national borders are
    drawn over the fog wherever explored land meets any other land, so the frontier always
    shows its coloured edge. Then: "it should be done by border not by cell as itll look
    bazarre if we have 1/4 tiles showing on a border". The lot belongs to the unexplored
    province (or sea zone) beyond the border (`borderLot`), so a whole border is dark,
    misted or revealed together. Glimpsed tiles can be tapped, so an army attacks there
    without exploring first (checked: the attack prompt opens). Tests in
    `map-borders.test.mjs`; checked on Paddy's turn 66 save. Paddy approved it on 14
    December 2026: "This looks really good".

63. [ ] **World exports rank the last 10 turns and all time equally.** Paddy, 12
    December 2026: "On the power ranking world exports should be 50% the last 10
    turns and 50% all time". Each nation keeps its sales receipts for the last ten
    markets and a running total; the ranking scores each half against that half's
    leader and adds them equally (`game/export-history.mjs`,
    `game/power-rankings.mjs`). Paddy's campaign predates the history, so its
    recorded turns 0–62 are backfilled once on load. At turn 62: Sweden first,
    then Spain, Portugal, England, France, Holland. Test
    `catch-up-and-rankings.test.mjs`.

64. [ ] **One-off catch-up for the computer powers.** Paddy, 12 December 2026: "Give
    all the AI powers 5000 to help them. That will be the last help they get but I
    want you to some up with some semi competitive strategy. give each AI nation 5 of
    one good of their choosing that will help them get back into the game". At turn 60
    every computer power was food-capped with one Builder beside dozens of undeveloped
    farms: a Builder is recruited only with $2,500 in hand, which France, England and
    Spain could not reach. On load, Paddy's campaign (only) gives each living computer
    power $5,000 and 5 of one good, once (`s.aiCatchUp`; `game/ai-catch-up.mjs`):
    France grain, England, Sweden and Holland fabric, Spain lumber. Each good was the
    best of lumber, cast iron, paper, fabric and grain in 30-turn simulations from turn
    60. France ("Feed the nation": at least three Builders, double food weight, three
    workers a turn) and Holland ("Merchant fleet": at least three Builders, three
    workers a turn) keep a strategy for the rest of the campaign; a new `minBuilders`
    policy floor (`game/ai-iron-economy.mjs`) lets Builders exceed it when iron allows.
    A second simulation (two seeds, 30 turns from turn 62) against the gift alone
    gave France 14–20 workers instead of 6–8 and Holland more technologies and
    regiments; overrides for England, Sweden (10 workers instead of 21) and Spain did
    worse, so those three take the gift alone. Test `catch-up-and-rankings.test.mjs`.

65. [ ] **Fewer alliances, and diplomacy with an element of chance.** On turn 68 Spain's
    war on Holland set off calls to arms that broke six of eight alliances. Paddy, 14
    December 2026: "Alliances only being honored some of the time is intended - I think a
    minor issue is that there were a few too many alliances made it shouldn't be that
    everyone is linked to everyone so maybe we need to tone down the rate of alliance
    propositions slightly and have 2 per nation as a hard max. France might have though I
    wouldn't join the war but logically given me and holland are strong I most likely
    would so perhaps France should have rejected joining the war. All these decisions
    should have an element of chance as we dont want the war logic to be predictable".
    Campaign policy over the recovered original evaluations (`game/diplomacy-chance.mjs`):
    no Great Power holds more than two alliances (proposals, acceptance and settlement all
    enforce it, for human and computer powers); a computer power wanting an ally proposes
    70% of the time; an enemy's allies weigh 75% of their strength in a call to war (the
    original weighs 25%); and calls to war and alliance offers are answered by a roll
    weighted by the evaluation's margin over its threshold (level: even odds; clamped to
    10–90%). Rolls derive from the campaign seed, turn and parties, so saves replay
    identically. Replaying France's turn 68 decision: it scored 2.00 against the 2.50
    required (enough to join under the old 25% weight), so it would now join only 25% of
    the time; its roll that turn says no. Test `diplomacy-chance.test.mjs`.
66. [ ] **Ports on coastal swamps.** Paddy's engineer on the Alentejo swamp at 78,56 could
    not build a port. Paddy, 14 December 2026: "hes not on a mountain its a swamp - why are
    ports not allowed on swamps?", and later a photo of his original game showing a port on
    that very swamp (and another on the scrub forest at 81,56). Our recorded reading of the
    original eligibility check (`Native-engineer-port-audit.json`) refuses every swamp, so
    that reading is contradicted by the original game itself; the cause is not known.
    Paddy: "Allow them". `canBuildPort` now excludes only hills and mountains; a swamp
    passes the same coast, sea-claim and river test as plains. On the historical map 49 of
    71 swamp tiles become port sites, including 78,56 in Paddy's turn-68 save. Tests:
    `port-construction.test.mjs` keeps every non-swamp audit decision and checks swamps
    against the plains rule.

67. [ ] **Handicap / custom difficulty menu for a new campaign.** Paddy, 14 December
    2026, asked for the custom difficulty menu to be built from his spec
    `Handicap-start-menu.md` (only this menu and the handicap settings it applies).
    New campaign now has a **Difficulty** button: the five presets with the original's
    ratings (Introductory 25, Easy 50, Normal 100, Hard 200, Nigh-On Impossible 400)
    and **Custom**, which opens every row of the original custom menu. Edits stay in a
    draft until **Apply · back to setup**; **Cancel** (or Back) restores the settings the
    menu opened with; editing a row marks the bundle Custom and keeps the other rows;
    picking a preset replaces the whole bundle. Tapping a row's name, or focusing it,
    explains it and says whether it changes you, the computer powers, or everyone.
    **Begin campaign** applies the settings once. They are saved in the campaign
    (`s.handicap`, semantic ids) and shown read-only under Game menu → Difficulty;
    older saves show Normal with the values their save records. Multiplayer rooms
    still start at Normal (unchanged). Code: `game/handicap.mjs` (rows, presets,
    rating), `game/handicap-view.mjs`, `game/main-menu.mjs`, `createGame({handicap})`.

    Checked against the installed original (static reading of the release exe's code
    and data, read in place; nothing copied into the repo). How sure: the row labels
    and choices are the original's own strings; the preset scores are its printed
    preset names; the rest is my reading of its machine code, not a run of the game.
    - Presets: `SetCustomPrefsToFitDifficulty` at 0x5fb4f0 and its table at
      0x74f90c. Ten five-level rows (and Diplomatic Penalty) take the preset level;
      Special AI Rules and Exploration Advantage take level÷2; Food, Luxury and City
      Site are Simple/Automatic at Introductory and Easy; Foraging, Cost of Attacking
      and both military strengths reset to Off/Normal; Random Events, Cavalry Timing
      and Personalities are left as they were. Matches the manual (Introductory and
      Easy use simple food and luxuries).
    - Rating: `CalculateDifficultyRating` at 0x5fb470 multiplies 100 by a factor per
      rated row (table 0x74f840) and rounds. Over the menu's rows it gives exactly
      25/50/100/200/400. **Open question for Paddy:** the original presets
      Introductory and Easy also switch on two hidden flags that are not menu rows,
      +400 credit income for humans (simulation+0xba) and civilian idling for the
      computer powers (+0xbc). The original's own formula also rates those, which
      would make those presets 10 and 20, unlike their printed names. They are not
      applied by this menu; say whether they should be.
    - Mapping: setting n lives at simulation+0x5c+2n; value 0 is "Intro". This agrees
      with every field the earlier audits traced (cash +0x8e, stock +0x90, tech +0x88/
      +0x8a, army +0x8c, minors +0x96/+0x98).
    - Wired rows and their source: Food and Luxury Economy (human only, original checks
      at 0x4db89b/0x4db9a8); Diplomatic Head Start with Great Powers and with New World
      Nations (starting relations audit, reads at 0x522225/0x52227c); with Old World
      Minors (0x522446..0x52255e: Intro gives humans a consulate in each Old World
      minor; Hard/Impossible give computer powers +5 relations with them); Research
      Rate (human only, 0x638763, ×1.4/1.2/1/0.95/0.9 from 0x712748); both Tech Head
      Starts, Warehouse, Treasury (existing audits); Military Head Start (all five
      levels of the InitialMilitia audit); Credit Spending (every Great Power, as the
      original's credit set-up at 0x503107 applies it to all); Old World and New World
      military strength (minor garrison audit).
    - Shown as "Not in this version", never as controls: Select Your Own City Site,
      Random Events, Diplomatic Penalty for Human Expansion, Computer Player
      Personalities, Foraging Rules, Cost of Attacking, New World Cavalry Unit Timing,
      Special AI Rules, Exploration Advantage. The rated ones follow the preset and
      still count in the rating, as in the original. Unused rows (Initial Diplomacy
      Relationships, Navy Battles) and preferences are not shown.

    Verification: `game/test/handicap.test.mjs` (labels and choices against the
    original strings, preset bundles and ratings, Custom edits, tamper rejection, every
    Military Head Start level against the InitialMilitia executions, the Normal preset
    identical to the previous new campaign apart from the recorded settings and opening
    notice, every wired row's effect, save/load
    without reapplying, read-only inspection of old saves); full `npm test` 1185/1185 passed.
    `scripts/test-main-menu-offline.mjs` (Edge, 412×915) precaches the new files and
    starts, reloads and continues a campaign offline, then fails at its last step
    (the Research button is not visible); unmodified main fails at the same step.
    Checked in the real game in the browser at 375×812, 412×915 and 915×412 (landscape):
    presets, Custom edits, Cancel, Apply, Begin campaign as Spain with a custom bundle
    (50,000 cash, normal army, consulates in the six Old World minors, simple
    luxuries), reload, and Game menu → Difficulty read-only.

68. [ ] **Per-player handicaps for human players in a multiplayer room.** Paddy, 16
    December 2026, clarified that item 67's spec missed what he meant: the per-player
    handicaps from his own mod of the original, "Imperialism II – Family Hotseat",
    described in `Family-Hotseat-Two-Player-Handicaps.md`. In the mod each human player
    gets their own Starting balance, Starting tech and Resources; they apply once at
    the start, on top of the shared campaign rules, and computer nations are unchanged.
    This is the mod's design, not the unmodified original, which applies its difficulty
    settings to every human alike. Imperial Ambitions has no same-device hotseat mode,
    so Paddy chose to put the handicaps in online rooms. The host sets each player's
    row in the lobby; every player sees every row, live; the values are fixed when the
    host starts and remain visible on the Room screen afterwards. Shared rules in a room
    stay Normal, as before. Code: `game/player-handicaps.mjs`, room action `handicap`
    in `server/room.mjs`, `createGame({playerHandicaps})` (saved as
    `s.playerHandicaps`, validated on load), lobby controls in
    `game/multiplayer-client.mjs`.
    - Starting balance replaces the treasury: Very low $5,000, Low $8,000, Normal
      $12,000, High $25,000, Very high $50,000, or Custom $0–$1,000,000 (whole dollars).
      The five fixed amounts are exactly the original's five human Treasury Head Start
      values, which the game already used.
    - Resources: Shared rules, +30% or +60% of each of the 28 opening commodities,
      rounded up per commodity (integer arithmetic, so 10 becomes 13, not 14); zero
      stays zero. Opening stock only.
    - Starting tech: Reduced tech (no head-start discoveries), Shared rules (Normal
      gives Land Enclosure and Crop Rotation), and Some/Large/Very large advantage: a
      total of 2/4/6 discoveries, replacing the shared grant. Paddy, 16 December 2026:
      they "can be anything that's discoverable in the early game" and "don't need to
      be the same every game". So each is drawn at random from the first two research
      tiers (divisions 1–2; every head start the original itself grants lies there),
      leaving out technologies that need an overseas find such as Sugar Cane or
      Spices, directly or through another technology (so Navigation and Convoying,
      which need Improved Sea Routes and so Spices, are out): 18 technologies.
      Military among them: Organized Regiments (Lancers), Recruit Steppe Horsemen
      (Cossacks) and Mine Engineering (level-2 forts). Each draw only offers a technology whose prerequisites are already in
      the set. The draw is private to the nation and fixed by the room's map seed, so
      each player usually gets a different set, a new room gets a new set, and the
      shared campaign random stream is untouched. Examples: seed 11 gave Diplomatic
      Expertise, Mine Engineering, Iron Mining, Land Enclosure, Organized Regiments,
      Merchant Companies; seed 222 gave Diplomatic Expertise, Saw Mill, Superior Hull
      Design, Mine Engineering, Wind Saw Mill, Iron Mining. Neither the mod's
      `family_tech.py` nor its exact list was seen; this follows Paddy's description.
    - Older lobbies with no handicap rows start everyone at Normal.

    Verification: `game/test/player-handicaps.test.mjs` (the mod's tables and worked
    stock examples, strict validation, host-only lobby edits, rows visible to every
    player and fixed after the start, effects on each human with every computer nation
    unchanged, all-Normal rows identical to the previous room start, save/load without
    reapplying, tampered saves rejected; head starts of 2/4/6 distinct early-game
    discoveries with prerequisites respected over 200 seeds, more than ten different
    pairs, the same draw for the same seed and nation, a different one for another
    seed, computer nations and the campaign seed unchanged); full `npm test`
    1191/1191 passed. Checked in the real game
    with the local room server (`npm run multiplayer:dev`) at 375×812 in two isolated
    browser tabs: the host set the guest (Portugal) to Custom $30,000 / Reduced tech /
    Slightly increased; the guest saw it update live; after the start Portugal had
    $30,000, no head-start discoveries and +30% stock (timber 20→26, grain 30→39,
    fabric 4→6, cast iron 8→11), England had the Normal start, and the Room screen
    showed both rows read-only. Keyboard focus stays on a field after its change saves.
    Random head starts, checked the same way: the host set England to Very large
    advantage and Portugal to Some advantage, and the guest saw both live. After the
    start England knew Superior Hull Design, Mine Engineering, Iron Mining, Saw Mill,
    Land Enclosure, Copper and Tin Mining; Portugal knew Crop Rotation and Diplomatic
    Expertise; France (computer) kept Land Enclosure and Crop Rotation.
69. [ ] **Diplomacy map shows whole nations whose capital we can see.** Paddy, 16
    December 2026: "On the diplomacy map we should see all of nations we have vision on
    their capital". `diplomacyShownTiles` in `game/diplomacy-map.mjs`: a Great Power,
    minor or tribe whose capital tile is visible to the player, and which still owns
    that capital, is drawn whole; other land still appears only where it has been seen.
    Only the diplomacy map changes; the terrain map's fog is untouched. Because every Old
    World capital is visible, the Great Powers' New World colonies now show in full.
    A tribe whose capital was conquered (Iroquois, Cherokee, Sioux in Paddy's save) shows
    only seen land. Paddy's turn-68 save, checked in the game: the Incas (18 of 53 tiles
    before), Kwakiutl (9 of 34) and Pueblo (35 of 64) now show whole.
    Test `diplomacy-map-capitals.test.mjs`.
70. [ ] **Beaten armies retreat from battle.** Paddy, 16 December 2026: "When an old
    world power is in a clearly lost fight they should retreat. The Spanish knight moved
    forwards and so died when he could have run away", then "The AI should retreat if
    its under half strength or if it cant kill any more enemy units." and "no its just
    own strength vs enemy strength how the fight started is irrelevant". Rebuild policy in
    `clearlyLost` (`game/battle-ai.mjs`), not the original's battle AI. On each of its
    moves a non-tribal army orders the normal retreat when its fighting strength
    (firepower + melee + defence per regiment, scaled by the share still fighting) is
    under half the enemy's, or when none of its regiments can damage any enemy regiment left
    (a lone general always retreats). A general rallies adjacent wounded first. Tribal
    armies fight on, and battles at a fort keep the existing siege rules. The same
    battle AI also plays the player's army in Auto battle and instant results, so a
    beaten player army retreats there too. Test `battle-retreat-ai.test.mjs` (lone
    knight against three pikemen retreats and heads for its edge; two equally mauled
    armies fight on).
71. [ ] **Choose regiments lists only the tapped garrison.** Paddy, 16 December 2026:
    "theres an issue when selecting units when I clikc my brisbane tent my units from
    elsewhere are in the list". The Army panel opened by Choose regiments now lists only
    the regiments in the selected group's province, headed "Regiments in <province>",
    with a Show all regiments button; the Army button in the toolbar still lists every
    regiment (`armyRosterProvince` in `game/app.mjs`). Checked in the game with
    Paddy's turn-70 save: the Uri garrison listed its 3 regiments; Show all regiments
    added the 4 in Popocatepetl.
72. [ ] **A computer power without a siege train fights on its New World border.**
    Paddy, 16 December 2026: "why isnt spain attacking in the new world? The reason for
    the war was that they shared a new world border with holland. Taking a capital is
    ideal but without horse artillary its not an option" and "The reason they have no
    armies is that they have no food/workforce". Spain declared on Holland on turn 67 and
    never attacked: it aimed at Amsterdam (fort 1), whose siege rule needs 3 mobile guns,
    while it held 1 Horse Artillery (the item 12-December check only asked for any gun).
    `campaignObjective` now counts a fortified target only when `siegeGunsReady`
    (`game/ai-siege.mjs`) finds the guns that siege needs; otherwise an enemy colony
    beside one of its own comes first. Replaying Paddy's turn-70 save: Spain turned to
    Hobart, then Popocatepetl, and gathered 5 regiments in Ixtacihuatl by turn 76, but
    with 2 kept there on guard only 3 could march against the 4 required, so it still
    did not attack by turn 77. Tests in `ai-campaign.test.mjs` (one gun is still the
    colony; a full siege train turns to Europe).
73. [ ] **Garrison tents, and computer powers that defend by threat and attack weak points.**
    Paddy, 18 December 2026: "The AI needs to think critically about defending. all
    troops should be used wisely to attack and defend. The AI should look for weaknesses
    in the enemies defence and commit troops there, The AI should look at key provinces
    to defend"; "Adjacent enemy provinces should have a number of small tents that gives
    a clue to the number of enemy troops there. undefended provinces should have 0 tents.
    1-4 units is one tent 4-8 2 and 8+ 3 tents."; "When assessing weakenesses the AI
    should consider forts."; defend provinces "that gives it access to multiple new
    provnces", "defend a province with a diamond in more", "Provinces that border the
    capital are also important to defend"; "The AI should be actively looking to capture
    key provinces from the enemy and be proactive in waging war".
    - `game/garrison-clue.mjs`: 0 tents for none, 1 for 1–4, 2 for 5–7, 3 for 8+, for any
      foreign province bordering one of ours. The map draws them in the owner's colour
      and the province panel names the band. Computer powers see only these clues.
      Correction, Paddy 18 December 2026: "If a province's town is still unexplored we
      should not see the tent" — no clue until the town is revealed (the first version
      drew it on the nearest visible land); a computer power allows one tent's worth of
      threat from such a neighbour.
    - `game/ai-front.mjs` `defenceNeeds`: in an Old World war each province's guard follows
      the tents beside it, raised by its gateways (our provinces no enemy touches yet),
      riches (a diamond mine counts 4) and bordering the capital, lowered one per fort
      level; no enemy tents, no guard (the capital keeps 2). Tribes and anarchy are not
      threats. Replaces the flat 2 per front.
    - `attackScore`: wartime border targets ranked by worth, enemy provinces opened and a
      capital, against tents plus two per fort level. `attackLine`: 2 for an empty
      province, else at least 4, 7 or 10 by tents; an attack commits up to twice that and
      leaves no guard against the province it attacks.
    - Replay of Paddy's turn-70 save: Holland attacked Spain's Mayapan on turn 71 and won;
      Spain attacked Popocatepetl with 8 on turn 76 and took it, then the empty Lamanai
      with 2 on turn 78 and turned to Taz. Tests: `ai-front.test.mjs` (6); one `ai-military.test.mjs` and one
      `ai-expedition.test.mjs` expectation changed (with no enemy tents a source keeps no
      guard; survivors attack again instead of regrouping). Full suite 1,205 pass.
74. [ ] **Computer powers fortify key, resource-rich provinces.** Paddy, 18 December
    2026: "A fort level is worth more than 1 unit but counting it as one is fine for now.
    The AI should build forts more often in key provinces with lots of resources."
    Computer engineers never built forts before. `game/ai-forts.mjs`: a province's case
    is its riches (a diamond mine 4, gold 2, other resources a quarter, at most 4), the
    capital (3) or bordering it (1) and, in an Old World war, its visible threat; an
    inland province other than the capital counts half. Level 1 needs a case of 2,
    level 2 3.5 and level 3 5 (with the techs the rules already require). An engineer with
    no transport work moves to the best town and builds when the goods are in stock
    beyond the army's and a port's reserve; the best fort's goods join the supply
    reserve so production and bids stock them. Replay of Paddy's turn-70 save: England
    raised London from 1 to 2 on turn 80; Spain has no engineer and Holland no bronze.
    Tests: `ai-forts.test.mjs` (3).
75. [ ] **Online players can resign; late-game turns are cheaper for the room server.**
    Paddy, 18 December 2026: "I'm hoping to play a game with 4-5 human players tomorrow -
    What final tweaks need doing for us to be able to achieve that? Will the mulitplayer
    system bug out with many players playing a full game? If a player needs to leave can
    they resign to leave the nation in the hands of the AI?" and "build and deploy it. Can
    we fix the server issue as well please".
    Resign: `server/room.mjs` `handToComputer` answers the nation's waiting peace and
    alliance offers as the computer would (`campaignPeaceDecision`,
    `computerAllianceResponse`), gives it the historical ministers and full war support
    computer powers start with, removes it from `humanPlayers` and marks the seat
    `resigned`; resigned seats no longer hold the turn, and a room with no seats left
    ends. New actions: `resign` (own nation) and host-only `handOver`. The room screen
    has a "Leaving the campaign" section with confirmation; the seat list says
    "Computer (resigned)". Tests: 3 in `multiplayer.test.mjs` (turns resolve for four
    turns after a resignation; a waiting alliance offer is answered; only the host can
    hand over; the room ends when everyone has gone). Browser check on the local SQLite
    preview: host handed the guest's England over, the guest saw the resigned message,
    and the host's lone End turn moved the room to the next planning step.
    Server load: the turn's slowest step was `campaignTransportPotential` (1.87 s of
    2.5 s with five humans at turn 75). It is now memoised on the transport map, the
    tiles that feed it and the nation's network, and repeated calls return a copy:
    a three-turn replay of Paddy's turn-70 save gives a byte-identical final state, in
    25 s instead of 64 s; the five-human turn start fell from 2.8 s to 1.8 s.
    Not verified: the room server on the public site still runs the older rules until it
    is redeployed (only possible from the Codex app's Sites tools), the host's CPU limit
    for one request is unknown, and a full online campaign has never been played.
76. [ ] **Host online games on the owner's computer for free.** Paddy, 18 December 2026:
    "Can we not take over the hosting here?  maybe you can doa better job than codex?",
    "Is there nothing we can do for free?" and "Yes, host on my PC".
    `npm run multiplayer:host` (`scripts/multiplayer-host.mjs`) runs the room server with its
    own SQLite store (`work/multiplayer-host`) and a free Cloudflare quick tunnel, replaces a
    tunnel that has not registered within a minute, and prints an invite link for the
    public play page. `game/multiplayer-client.mjs` accepts `?server=` (only
    `*.trycloudflare.com` or local addresses; `?server=public` goes back), keeps the
    server with the seat, moves an existing hosted seat to a new tunnel address, fills in
    `?room=`, and shows the host an invite link. `server/api.mjs` accepts extra page
    origins from `MULTIPLAYER_ORIGINS`. Checked: health and cross-origin rules through the
    tunnel (public page allowed, other origins 403); a room created and a turn played by
    two browsers through the tunnel; the seat kept after switching to a second tunnel.
    Found on this PC's connection: QUIC tunnels sometimes fail to register and the TCP
    fallback is blocked by an intercepting certificate (cause unknown; Paddy has no VPN), so a new tunnel can
    take a few attempts. Long game, 18 December: two browsers (Chrome as England and host,
    the built-in browser as Portugal) played room ZXN8DQ4R5Z through the tunnel for 113
    turns with no client errors; the room stayed near 70KB. Exercised: an alliance between
    the humans, peace offers accepted and declined, war warnings, a human battle through
    the shared battle screen (Instant result and Auto battle), England eliminated by
    Holland with the room continuing for Portugal, and reconnecting after interruptions.
    Found and fixed: playing at the tunnel's own address was refused as a foreign origin
    (`scripts/multiplayer-dev.mjs` now trusts its forwarded trycloudflare host); after the
    PC slept for 35 minutes Cloudflare had dropped the tunnel while cloudflared kept
    running, so the host never replaced it. The host command now keeps Windows awake,
    checks the address every minute and replaces a dead tunnel, and prints the invite
    only once the address answers, because cloudflared can report a registered
    connection for an address Cloudflare never publishes. After that sleep every new
    quick tunnel on this connection registered but was never published (Cloudflare's
    status page showed Tunnel operational); the cause is unknown (Paddy confirmed he has no
    VPN), possibly quick-tunnel limits or filtering on this connection. Not verified: real players on other networks, a
    reliable tunnel after that failure, Android (still on the public server).
    Paddy, 18 December 2026: "maybe find a better more reliable way to host?" After four
    more quick tunnels failed to connect, `npm run multiplayer:lan` (`scripts/multiplayer-lan.mjs`)
    serves the game to devices on the same Wi-Fi with no tunnel (`MULTIPLAYER_LAN=1` in
    `scripts/multiplayer-dev.mjs` listens on all interfaces and accepts private addresses
    as the page's origin). Over plain http `crypto.randomUUID` does not exist, so orders
    could never have been sent; the client now falls back to random bytes. Checked: room
    BC2L5B6NTK created in the built-in browser and joined from Chrome, both at
    `http://10.10.45.135:8787/`, and a turn resolved from 1500 to 1502. Not verified: a
    second physical device, which needs the Windows Firewall rule in docs/MULTIPLAYER.md.
77. [ ] **Play a full online game as two nations and fix what looks wrong.** Paddy,
    18 December 2026: "play a full game where you are doing everything a real player would
    so play a full game please a look out for bugs especially visual one/ things that look
    bad or out of place", then "make the game mulirplayer", "no single player" and "you play
    2 nations at the same time". Room BA5BZL43UD on the local room server: France in the
    built-in browser (1280x800) and England in Chrome (1280x631), each played turn by turn
    with production, recruiting, research, civilians, trade bids and sales, treaties and
    the shared trade and decision screens. Fixed from what that play turned up:
    - Lobby text ran into the parchment frame and "Rejoin saved room" touched "Back"
      (`multiplayer.css` padding, `.multiplayer-actions`); buttons now dim while a request
      is in flight; handicap lines show only in the lobby and planning screens.
    - The materials drawer kept a navy background under dark ink, so only the icons could
      be read; it is now vellum like the cabinet (`menu-vellum.css`).
    - The map hint sat under the map frame (`royal.css`); civilian names floated mid-row
      (`royal.css`); research icons covered the start of technology names
      (`research-register.css`); the diplomacy atlas drew Europe about 490px wide on a
      1280px desk and now uses the free height (`scholar-council.css`); an unchosen nation
      turned navy with dark text on hover in the start menu (`main-menu.css`).
    - Reports and accounts printed ids such as "castIron", "italy to england" and
      lowercase sentence starts; they now use the goods' and countries' names
      (`location-label.mjs`). The shortage toast also names the good (`engine.mjs`).
    - Develop and road buttons now show their lumber and cast iron cost and say why
      develop is unavailable (research needed, or fully developed) (`app.mjs`). An
      explorer sent to an already searched tile still explores: the order also reveals the
      province interior, so the tests caught a draft that skipped it and it was withdrawn.
    - Recruiting with labour already over-committed said "Free labour: need 0, have 0";
      it now says how much the workshop orders are over (`recruit-shortfall.mjs`). The
      seat note under "Leave screen" no longer runs into the corner flourish.
    - A sale offer could not be lowered once its goods were used or shipped ("These goods
      are reserved for manufacturing or absent"); lowering is now always allowed
      (`trade.mjs`).
    - The header said "supply shortfall" in red while the rations table said stores cover
      ten turns; it now says "drawing on stores" until the stores are forecast to run out.
    Left as designed: each turn opens in map-only view and an order moves the map to the
    next waiting unit (`app.mjs` turn-start attention). Not fixed: the Tile register is
    long and noisy. The room server keeps the rules it
    loaded at start, so the running game still has the old sale rule until it restarts.
78. [ ] **A Full screen button in the game.** Paddy, 21 December 2026: "can I make this game
    full screen?" and "add a full screen button to the game f11 is not working". The game
    Menu now has "Full screen" (and "Leave full screen" while it is on), using the browser's
    full-screen request on the whole page; it is hidden where the browser offers none
    (iPhone Safari) and shows a toast if the browser refuses (`app.mjs`). Checked: the
    button appears in the Menu of Paddy's Portugal campaign served live from `game/`.
    Not verified: switching to full screen inside the Claude app's browser pane, in
    Chrome or on Android.
79. [ ] **Printing press picture, civilian order panel and the fort order.** Paddy,
    21 December 2026: "The printing press picture in research makes no sense. When
    selecting a civilian and cancelling an order the menus dont look great. I had to
    scroll down on my engeneer to build a fort which wasnt ideal".
    - Printing Press showed iron ore because research pictures are matched on words in
      the name and "printing" contains "tin"; it now shows paper and "tin" must be a
      whole word (`research-art.mjs`). No other technology had an accidental match.
    - At 1280x720 a civilian's orders started at y=920, below the atlas, unit buttons,
      portrait, materials and construction costs. While giving orders on a desktop-sized
      screen the order panel now follows the portrait and the materials drawer goes last
      (`royal.css`); the orders come before Cancel / Wait / Sleep / Deselect, and on a town
      tile the engineer's Fort order comes first (`app.mjs`). Checked headlessly at
      1280x720: Fort level 2 is on screen without scrolling.
    - With a civilian selected after giving an order, the "Fort ordered · View · Undo"
      receipt repeated the panel's own Cancel order and was hidden; after cancelling, the
      panel stayed scrolled into the middle of the new buttons. The receipt now stays
      hidden for the selected civilian and the panel scrolls back to its top (`app.mjs`).
    Not verified: Paddy's own screen size and the phone layout, which these CSS changes
    do not apply to.
80. [ ] **Tents by the enemy town; build-up and invasion warnings in the news.** Paddy,
    21 December 2026, after missing Castile's three tents beside Braganza: "The tents need
    to be closer to the town the troops are in. We should get an enemy build up along
    border warning in the turn news with the name of the province they are built up in.
    We also need a warning saying enemy is invading wit the name of the province if they
    establish a beachead with a boat on one of our provinces".
    - Tents were drawn about a hex down and left of the enemy town, so Castile's looked
      like they were in another province. They now stand directly under the town, above its
      name label (`map.mjs`). Checked headlessly at the local and two zoomed-out scales.
    - At the end of each turn every human player's visible tents are compared with the
      previous turn (`border-warnings.mjs`, stored as `borderTents` on the nation). A rise
      to two or more tents, or any rise from a power at war with us, is urgent news naming
      the province, its owner, what the tents mean and which of our provinces it borders.
      Players still learn only what the tents show. The first turn after this change only
      records the tents, so warnings start the turn after.
    - A foreign fleet whose beachhead on one of our provinces is established (the turn its
      regiments can land) is urgent news: "Invasion warning: Spain has established a
      beachhead on X with N ships"; while it stays, the news says it still holds it.
    - Tests: `game/test/border-warnings.test.mjs`.
    Not verified: in Paddy's own campaign; the warnings need a real turn to end.
81. [ ] **Battle: fort walls, unit stats on click, reserved fire only at a real threat.**
    Paddy, 21 December 2026: "Are you happy with the way forts look in battles? The walls
    arent even facing the right way. In battle we should be able to see the stats of units
    by clicking on them. The auto fire is not working properly. It should fire when an
    enemy enters the range they can do damage to an ally unit. Auto fire hit my knight as
    he moved even though he wasnt in range to hit them. My forts auto fire also seemed to
    hit their arquebusier when he was miles out of range of damaging me."
    - Reserved (auto) fire counted an enemy as a threat if it could reach an ally *after
      its remaining movement*, so a knight with movement left drew fire from far off; and
      every unused shot fired at the end of the enemy's turn at anything in range. Both
      now require the enemy, where it stands, to be in striking range of one of our
      regiments: adjacent with no intact wall between, or a firearm within its range and
      line of fire (`inStrikingRange`, `battle.mjs`). This departs from the manual's
      end-of-turn offer of all unused shots (p.61) at Paddy's request. Four battle tests
      that encoded the old rule were rewritten for the new one.
    - Clicking an enemy your selected regiment cannot strike now shows that enemy's stats;
      an enemy it can strike is still attacked on click. The panel lists ranged, melee,
      defence, range, move and experience (`battle-view.mjs`).
    - The painted wall sections faced the defenders (down and right). They are mirrored to
      face the attackers, who always deploy on the left (`campaign-polish.css`). Checked
      headlessly. Still not right: each section is a diagonal piece, so a fort line reads
      as a row of slats rather than one wall running north to south; that needs new art.
    - Paddy approved new wall art ("Yes, new wall art"). `assets/landscape/fort-walls.png`
      (generated for this project, 21 December 2026: plain wall, gatehouse and breach, each
      running top to bottom with its outer face on the left) is resampled into straight
      strips of constant width. The wall is now laid along the fort line: from each wall
      hex's centre a section runs to the next row's centre, so the line reads as one
      zigzag curtain wall; each half shows its own row's section, intact, damaged or
      breached. Gatehouses stand on rows 5, 7 and 9 and the corner towers on rows 1 and 13
      keep the earlier painted tower (`battleFortWalls`, `battle-art.mjs`). Checked
      headlessly at local and overview zoom, intact and with a breach.
82. [ ] **Making peace with an ally's enemy ends the alliance, for the proposer too.** Paddy,
    21 December 2026, after Holland (his ally) made peace with Spain (his enemy) and kept
    the alliance while Spain, accepting, had to leave France: "Why would spains alliance
    with France break and not mine and hollands? If holland made peace with my enemy their
    alliance with me is over and they should get a small diplomatic penalty".
    - Only the nation accepting peace broke alliances with allies still at war with the
      other side; the proposer kept them (a code comment noted the proposer side was never
      finished, and the original's proposer behaviour is not recovered). The proposer now
      also leaves every ally still at war with the nation it makes peace with, with the same
      alliance-break relations penalty (relations 150 fall to 105; at 90 or below there is
      no further fall) and a news report to both (`peace-settlement.mjs`).
    - A player offering peace is told in the confirmation which alliances end if it is
      accepted (`diplomacy-screen.mjs`).
    - Tests: `game/test/peace-proposer-alliance.test.mjs`.
    - Paddy's campaign, same day: he then accepted France's peace on turn 84, which (under
      the old rule) broke the Portugal–Holland alliance with Portugal as the breaker:
      Holland–Portugal relations fell 128 → 104 and Italy–Portugal 97 → 93. At his
      request ("please reverse it as I shouldnt have as the alliance was already broken
      by holland") both were restored to 128 and 97 in his turn-85 save; the alliance
      itself stays ended.
83. [ ] **An ally offered the same peace can keep the alliance.** Paddy, 21 December 2026:
    "if Spain offer me and holland a peace offer the person offered second should be told
    they can accept to keep the alliance going".
    - When one ally makes peace while the other still has an unanswered offer from the
      same enemy, the alliance is held (`jointPeace`) instead of broken, and both are told:
      accepting keeps it; refusing ends it, with the usual penalty to the ally that made
      peace first (`peace-settlement.mjs`). Computer offers issued in one batch keep the
      later offers visible so this applies between computer powers too
      (`peace-offers.mjs`); a lapsed offer settles the hold (`settleJointPeace`).
    - The player's peace card says when an ally has already made peace ("Accept and your
      alliance continues; reject and it ends") or has been offered the same peace
      (`app.mjs`).
    - Tests: `game/test/peace-proposer-alliance.test.mjs` (human pair accepting and
      refusing; two war-weary computer allies offered peace in one batch keep their
      alliance).

84. [ ] **Compact regiment picker.** Paddy, 21 December 2026: "Choosing regiments out of
    many units it would be better if the units were more compact and several to a row so
    I can see many at once." The Army roster now opens as a grid of small chips (portrait,
    name, medals, health, province, order), eight to a row on a laptop and three on a
    phone, with "N of M selected", Select all (regiments without orders), Clear, and
    Details for the full cards with upgrades and cancel (`app.mjs`, `menu-vellum.css`).
    Same day: "Once I have ordered troops out of a garrison they should no longer appear
    in the list unless I cancel their order so I can easily order the ones without an
    order. There should also be a select all option". The compact picker lists only
    regiments without orders; the rest are counted ("5 regiments have orders this turn
    and are hidden") with a Cancel their orders button, and Details still shows all.
    Checked headless on a copy of his turn-85 save at 1280×720 (7 of 12 shown, 5 with
    attack orders hidden; Select all picked the 7) and 390×800.
85. [ ] **Generals: one for every 10 regiments recruited** (first 12; see the last point). Paddy, 21 December 2026, asked
    "When will I get my first general?" Nothing in the rebuild ever awarded one, though
    battles already used them (rallying; one more deployed regiment per medal). The
    original manual says only "Generals are automatically awarded to you as regiment and
    army size increases", with no thresholds. Paddy's rule: "Give one general every 12
    troops recruited".
    - Each Great Power counts regiments recruited; every twelfth brings a general to the
      capital, defending, with a construction report (`game/generals.mjs`, `engine.mjs`).
      Saves from before the rule start counting from the regiments the nation has, so a
      long campaign gets its due generals at the next turn end. Generals do not count
      towards the computer's regiment target (`ai-military.mjs`).
    - Tests: `game/test/generals.test.mjs`. Checked on a copy of Paddy's turn-84 save:
      at turn end Portugal (12 counted), Spain (15) and Holland (15) each got one; France,
      England and Sweden, under 12, did not.
    - Same day: "Why does the computer keep generals in the capital? They are useful in
      war. Especially once they level up. They keep your troups fighting longer, have the
      rally power and let you attach with more units at once". The computer now sends its
      most decorated idle general to the province where its attack army gathers, and the
      general marches with the attack from there (`ai-military.mjs`). Generals no longer
      count as garrison or get moved as garrison filler. Checked over ten turns from
      Paddy's turn-84 save: Holland's general went to Zeeland, Spain's to Braganza (its
      staging province against Portugal), England's to Northumberland and then with a
      ten-unit attack that took the Highlands.
    - Same day, after item 87 found the original's own rule (ArmySize: one general per
      10 regiments recruited, TCity::Produce 0x4d995c): "Change the general to every 10
      recruitments rather than 12". `REGIMENTS_PER_GENERAL` is now 10; on branch
      `claude/focused-kirch-ee875b` with item 87.
86. [ ] **Skilled workers eat first.** Paddy, 21 December 2026, with 21 labour and two sick
    workers (a peasant and an apprentice, 5 labour lost): "Shouldn't my apprentice get fed
    before one of by workers? If I am 2 food short that should be 2 workers out". Workers
    ate in hiring order, so a recent apprentice went hungry while older peasants ate. Now
    they eat most skilled first (master, journeyman, apprentice, peasant; hiring order among
    equals), so a shortage idles peasants first; the food forecast uses the same order
    (`mealOrder`, `economy.mjs`, `food-outlook.mjs`). The original's meal order is not
    recovered; this is the owner's rule. Test: `game/test/meal-order.test.mjs`.
87. [ ] **Random and reward events in the news.** Paddy, 21 December 2026: "I havent seen
    any random events in the news. Has anyone had one?" Nobody had: the rebuild had no
    event system, and the Random Events setting was greyed out. The original manual says
    "Random events, both good and bad, occur and are reported on the Turn Summary".
    - Evidence: the original's 18 event generators read from the release exe in place
      (TNewsMgr::InitRandomOrRewardTable 0x5a97b0, DoRandomEvents 0x5a9ec0, CheckReward
      0x5aa090, each TROR*::DoEvent) and the original's own headlines and messages
      (strings 43713+ and 43777+). Full table, addresses and the guesses:
      `docs/ORIGINAL-RANDOM-EVENTS.md`. Not checked by playing the original.
    - Random events (2% each per turn, a random Great Power): royal wedding (+10
      relations), diplomatic insult (−10), rats eat half the grain (after turn 50),
      transport disaster (that turn, every ordinary good received by land arrives one
      short; shipped goods are not reduced), earthquake (one province's level-2+ mines
      lose a level), immigration (two peasants; the original gives them to human powers
      only, here to computer powers too at Paddy's request). The events roll before that
      turn's deliveries and production, as phase 8 comes before phase 12 in the original. The Random Events setting is now available, default On, and stops these six,
      as setting 42 does in the original (`handicap.mjs`).
    - Rewards (not gated by the setting, as in the original): a medal for every recruit
      after 10 provinces conquered; a flagship every 10th ship order; the first enemy
      capital of each kind taken brings home fortifications (Great Power), a free infantry
      regiment (Old World minor) or reveals another New World nation; a privateer ship on
      a single 50% roll at the third raid that took goods (the original's technology gate
      for this was not recovered and is left out); a caught enemy spy changes sides 25%
      of the time if we have a spy in its country (`game/random-events.mjs`, hooks in
      `engine.mjs`, `conquest.mjs`, `merchant-battle-cargo.mjs`, `espionage.mjs`).
    - Paddy, same day: "Yes add Plague and new colony" (two events the original sets up
      but never triggers). Plague is a seventh 2% random event: a power's worker recruits
      for that turn are cancelled and the fabric paid for them is lost (TRORPlague
      0x535430: order 10 set to 0, up to 2 fabric a recruit removed). NewColony: every
      minor that joins an empire brings two of the newest trading ships (carrack, trader,
      clipper line) with the original's "[country] Joins Empire" news (TRORNewColony
      0x535280). Tests in `random-events.test.mjs` and `minor-join-offers.test.mjs`.
    - Not implemented: DiscoverNWCapitol (empty, its own text says "not used"; the New
      World capital reward does its job); BumperCrop (a silent food top-up for computer powers before turn 50, with no
      news). ArmySize is the original's general award, one for every 10 regiments; item 85
      now uses 10.
    - Paddy, 21 December 2026, on the first version: "Transport disaster reduces everything
      imported by land by 1. So if you have 4 wood, 1 iron and 3 sheep coming in BY LAND.
      you instead recieve 3 wood, 0 iron and 2 sheep. Shipped resources are not reduced.
      Why would you think it could be news only". He was right: the deduction is in the
      country's delivery (0x508c30), which finds the queued news (FindQueuedEvent 0x5a9710,
      kind 8, detail 3); the first search only looked at callers of the event generators.
      `country-delivery.mjs` already modelled the deduction but was always given no event.
      Fixed; test reproduces his example.
    - Tests: `game/test/random-events.test.mjs`. On branch
      `claude/focused-kirch-ee875b`, not on main until Paddy approves.
88. [ ] **Auto deploy without auto battle.** Paddy, 21 December 2026: "At the start of
    battles we need an auto deploy button that doesnt auto do the whole fight". The
    deployment panel has an Auto deploy button: it fills your remaining deployment slots
    where the computer would place them (regiments you already placed stay), then stops
    before Ready so you can move them and fight yourself. In multiplayer it sends the same
    deploy orders one by one. Deployment ranking now counts firepower by range, so guns are
    no longer left in reserve behind pikemen; the computer uses the same ranking
    (`autoDeployActions`, `deployValue`, `battle-ai.mjs`; `battle-view.mjs`). Checked in the
    browser: 13 Portuguese regiments with an 11-slot limit put both Horse Artillery on the
    field and left two pikemen in reserve. Test: `game/test/auto-deploy.test.mjs`.
89. [ ] **Danger squares in battle.** Paddy, 21 December 2026: "In battles we need to see
    dangerous squares where you can be attacked as red". Squares an enemy regiment could
    attack on its next turn are tinted red: it moves its full allowance over the current
    field (your regiments block it), then fights at close quarters with no intact wall
    between, or fires within range and line of fire. Heavy and emplaced guns fire only from
    where they stand, and a regiment with one of yours beside it cannot fire further than
    close quarters. A Danger button turns the tint off and on; the square's label adds "in
    enemy reach" (`dangerTiles`, `battle.mjs`). This is a guide drawn from the rules, not a
    promise: enemies that move first can open new paths. Checked in the browser on a
    29-column field. Test: `game/test/battle-danger.test.mjs`.
90. [ ] **Computer powers take empty provinces with one regiment.** Paddy, 21 December
    2026, after Spain sat in Castile beside his empty Gallicia: "Gallicia can be taken with
    1 unit. Spain can send a unit from Castile no problem. If I was to attack castile they
    can fire a few shots and then retreat potentially losing one province should paralyse
    them from attacking if targets are weak." An Old World province showing no tents is an
    open target: the attack still brings two when it can, but one regiment is enough, and a
    bordering province short of its own guard may send up to two, keeping at least one
    behind (`openTarget`, `ai-front.mjs`; `ai-military.mjs`). Spain had 8 regiments in
    Castile against a guard of 10 (Portugal's 13 regiments next door) and so sent none. From
    Paddy's turn-93 save with Gallicia empty, Spain now sends an arquebusier, a cossack and
    its general at Gallicia and keeps 6 in Castile. With only wounded line regiments left it
    still holds: a gun alone does not take a province.
    Iron (same day): "I'm finding a crazy amount of iron in my new world provinces, is that
    good luck or could you be overdoing it?" No change. The New World resource tables in
    `map-resources.mjs` were checked against the stack tables of the original's resource
    routine (0x54e5e0) in Imperialism II.exe and match: hills and mountains get a mineral
    on 45 draws in 100, iron on 20 of them. Portugal's New World land is 67 of 225 tiles hill
    or mountain, with 12 iron deposits.
91. [ ] **Battle AI: hit ranged units, hold forts, run when the fort falls.** Paddy, 21
    December 2026, asked whether the computer goes for ranged units and uses fort cover:
    "They should aim for ranged units if they can reach them"; "Defenders should ride out
    if they have less than 66% of the ranged force than the enemy but have more overall
    force"; "If otherwise they should sit in and defend. and units should run if the fort
    is destroyed and they cant win the fight". Before this, targets were scored only by
    damage dealt, and fort defenders marched out to meet attackers. Now an attack on a
    ranged regiment (firepower with range over 1, guns included) scores 50 more, and a
    regiment that can reach a square to strike one this turn moves there. Fort defenders
    compare forces (firepower, melee and defence, scaled by troops still fighting; the fort's
    guns count for the garrison): ranged force under 66% of the attacker's and more force
    overall rides out; otherwise they hold, with ranged regiments shooting from inside and
    the rest waiting for an enemy who gets in. A fort counts as destroyed once a wall section
    is breached and none of its guns can fire; then a weaker garrison retreats
    (`fortStance`, `isRanged`, `battle-ai.mjs`). Rebuild policy, not the original's battle
    AI. Tests: `game/test/battle-fort-stance.test.mjs`; the siege test now accepts a
    garrison that holds or runs. A copy of England's fort-1 attack on Scotland from
    Paddy's turn-93 save plays as hold, then flee after the breach.

92. [ ] **Capital guard only within reach; computer takes calculated risks on bait.** Paddy,
    24 December 2026, after Spain kept two regiments in Madrid: "Capital guard should only
    stay if the enemy can reach it". On an empty Gallicia: "I could now deliberatly leave
    Gallica unguarded for a turn to tempt an attack and then move my troops back in to
    create a battle - It would be better if the AI was smarter and took so calculated
    risks"; "should work sometimes but my issue is with the being perfectly effective to
    the point I could waste $300 of Spains every 2 turns moving my troops in and out at no
    cost to me". Checked first: Spain planned turn 93 while Gallicia was empty, but with
    the code from before item 90, so it held back. A computer capital now keeps its two-
    regiment guard only when an enemy at war holds a province beside it, has a loaded fleet
    in a sea zone on its coast, or has ordered a landing there (`capitalReachable`,
    `ai-front.mjs`; also the planner's home guard and the garrison goods reserve). The
    first version (7f80a3a) sized bait attacks by the tents visible along the borders.
    Paddy, the same day: "Troops can travel form anywhere so looking at bordered tents is
    not a good idea - remove any element of that"; "The randomness strategy with a shift for
    if its been baited recently is very good"; "Maybe we also need a chance of a sudden
    switch of target province to make it even more unpredictable"; "I dont like the idea of
    the AI regularly sending 5 troops to an unguarded province as that will be too expensive
    and quickly bankrupt them. They should mostly send 1 70% of the time. 20% 2 10% 5". Now
    an empty target gets 1, 2 or 5 regiments at 70/20/10% by a draw fixed by campaign, turn,
    power and target; no troops elsewhere are counted. An empty province with a fort is
    a siege, not an open target ("A fort level is worth more than 1 unit"). A raid that met troops and lost
    halves the weight of sending one and adds a 10% chance of waiting, per ambush by that
    enemy in the last ten turns (`ai-raid.mjs`, kept in the nation's `aiRaids`). The
    source keeps a third of its guard, so five may become fewer; a general rides only with
    the five. Each turn there is a 15% chance of switching to another enemy province on the
    front that is unfortified or within reach of the guns held (`campaignAlternatives`,
    `switchObjective`); that turn's attack, if any, goes there. Rebuild policy, not the
    original AI. Tests: `game/test/ai-raid.test.mjs`; four older tests (military, army
    composition, war trade) now check no guard when unreachable, then give the enemy a
    landing so the capital needs its guard; two attack tests expect raid sizes on empty
    targets; military and expedition tests turn the switch off (`setSwitchChance`). Full
    suite 1257 passed. Replayed from Paddy's turn-92 save over 200
    draws: Gallicia with 1 regiment 120 times, 2 regiments 30, 4 and the general 18; 32
    times it switched to Andalusia, which shows 2 tents and needs more than Spain could
    send, so no attack went. On his turn-94 save, all four fit regiments in Madrid march to
    Castile.

93. [ ] **Computer powers strike wherever they find weakness; temperament shapes research
    and army size.** Paddy, 24 December 2026, on no battles anywhere: "Okay this aiming at
    one province thing needs to go. The AI should be trying to take a province wherever it
    identifies a weakness. If France cant take Zeeland it should just attack somewhere
    else. there should be no getting stuck one one province unless that province is the
    only way in and then an ai might build up units to try to force a way in. The AI should
    also resort to sending boats if it cant get through on the ground border. And should
    consider sending a boat to the new world"; "Fall back to boats, including New World
    provinces captured by your enemy already"; "Holland should not have build 12 cossacks
    with nothing to do with them. Now that its done they should fight the new world minor
    powers to at least get some benefit from them"; "Yes Take what they can should be a
    consideration"; "No research guns first should not be an all the time thing. Military
    focussed powers should research guns quickly. The diplomacy focussed ones shouldnt but
    they should not put lots of resource into military units they cant use they should
    focus their resources on snowballing their economy - a few defensive tropps are needed
    to not look an easy target but a large amount of cossacks just holds back their
    workforce". Found on turn 97: every power at war was aimed at a fortified province it
    could not take (Spain at Lisbon one gun short, France at Zeeland needing 10 line,
    Holland at Lorraine with no guns and researching Siege Engineering). Now:
    - The objective (where reinforcements gather) is a province it can take now:
      unfortified or within its guns' reach, needing no more line than its fit regiments.
      Order: land border, then enemy coasts by sea (Old World, then colonies the enemy
      holds), then a breachable border province to gather against. Failing those, a
      martial power that can field the guns builds up at the best fortified border
      province; others (and a martial one without guns) take the army to New World tribes,
      and only then gather at a fort (`campaignObjective`, `ai-campaign.mjs`).
    - Each turn, after the objective, every other enemy border province it can breach is
      struck, best first, with fit regiments its sources can spare above their guard; empty
      ones get the raid sizes of item 92 (`planMilitary`, `ai-military.mjs`).
    - Only martial powers research the gun that breaches a fort, and only when every enemy
      border province is fortified beyond their guns. A power without the military flag
      drops a unit goal and researches the cheapest economic technology instead
      (`ai-research-goals.mjs`), and keeps at most a fifth of its workforce as army
      (`DIPLOMATIC_ARMY_SHARE`). Existing regiments are not disbanded.
    Rebuild policy, not the original AI. Tests: `game/test/ai-weakness.test.mjs`; research
    tests now follow a martial France plus one mercantile test; the strike test checks
    several provinces each with its raid size; the invasion test raises London's fort so
    taking the capital does not end its two-power game; the expedition test opens Spain's
    forts. Replay of Paddy's turn-92 save (100 draws): Spain raids Gallicia (1 regiment 69
    times, 2 19, 4 or 5 12); England strikes the Highlands with 10 (86 times); France aims
    at the Dutch colony Gazit and Holland at the French colony Tlaxcala, both by sea.
    Turn 97: Holland's next research is Tobacco Planting instead of Siege Engineering and
    its army target drops to 8 (it holds 16). Full suite: 1261 passed.

94. [ ] **Phone-size playtest: things covering each other.** Paddy, 25 December 2026: "Play
    a game with Frnemy on a phone sized screen (as if playing on the app) and look for
    graphical issues where things cover each other and fix them." At first read as France;
    on 27 December Paddy explained "Frnemy means Frenemy the skill to talk to ChatGPT" (the
    Codex bridge, see the last point). Played a new France campaign to 1508 at 375×812
    portrait, 812×375 and 740×360 landscape: every panel and tab, the game menu, unit
    orders, a war with Spain and two battles at Asturias (deploy, fight, overview, result).
    An in-page check listed overlapping, cut and clipped elements on each screen. Fixed:
    - Map screen (portrait): the selected-tile panel's grid row could shrink below its
      content (royal.css gives `#selection` `min-height:0`), so its buttons spilled out of
      the box and were cut by the bottom navigation, and "Tile details & supply" was hidden.
      It now sizes to its content and the cabinet scrolls (`campaign-polish.css`).
    - "N units / groups awaiting orders" ran into the right-hand frame (padding).
    - A tapped tab (Industry › Workers and others) lost its label: a phone keeps `:hover`
      after a tap and the hover background painted over the selected tab's dark fill,
      leaving light text on light. Hover styles now apply only on devices that hover, and
      never to a selected tab (`visual-craft.css`, `menu-vellum.css`).
    - Food rations table cut off its last column ("Left after meal") on a 375px screen.
    - Game menu buttons touched each other when they wrapped.
    - Battle hint line was light text on a light strip (unreadable); it now sits on the
      dark command bar as designed (`battle-compact.css`).
    - Battle overview: "Gate" plates stayed full size while the board shrank, covering the
      wall and its defenders; hidden in overview (`battle-presentation.css`).
    - Battle sideways (800px+ wide, short): the regiment list was squeezed to one row and
      "Instant result" went under the footer; actions now sit in compact rows of three.
    - Battle result on short screens pushed the regiment bar under the footer, leaving
      slivers showing; the report is now two compact columns.
    Visual only; no gameplay change. Not changed, for review: the map hint caption ("Drag
    to pan…") permanently covers part of the map and its labels; the diplomacy country
    strip scrolls sideways on purpose; at 740×360 the battle board is about 120px tall.
    - Frenemy review, 27 December 2026. The bridge had stopped working because the Codex
      app updated (its configured path pointed at the old version's folder); called with
      the new path, ChatGPT (read-only) reviewed twelve phone screenshots of the current
      build (portrait and landscape: map, cabinet, Industry, Trade, Diplomacy, Army,
      Research, game menu, main menu). It found nothing covering a control, and three
      smaller problems, all fixed and checked in the game: diplomacy map country names were
      6–8px tall at phone size (now 10–13px on small screens only, no two labels touching;
      `country-label` classes in `diplomacy-map.mjs`, `style.css`); the main menu was 32px
      taller than an 812px screen so the bottom frame cut the footer (tighter gaps,
      `main-menu.css`); the Research "!" badge sat on the quill in landscape (moved into the
      corner, 14px). Battles were not in this review.
95. [ ] **Map hint disappears after the first pan.** Paddy, 27 December 2026, choosing
    "Hide after first pan" for the "Drag to pan · pinch to zoom · dark chart is unexplored"
    caption that covered part of the map on phones. The first drag of the map marks it
    panned for good on that device (`map-panned`, localStorage, `map.mjs`); on screens up to
    849px wide or 550px tall the caption is then hidden (`style.css`). Map-only mode keeps
    its own caption, which explains how to bring the controls back. Checked at 375×812:
    shown before any drag, gone after one, still gone after a reload, shown in map-only.
96. [ ] **News names minor nations with capitals.** Paddy, 27 December 2026, "fix it", on
    news such as "Trade consulate opened in italy". Minor nations are stored with lower-case
    names; the News panel now capitalises every country name it shows, so reports already
    in a save are fixed too (`reportText`, `location-label.mjs`). Test:
    `game/test/location-label.test.mjs`. Checked: "England: Trade consulate opened in
    Germany", "Holland: … in Iroquois".

## Suggested sequence

First address accidental movement and zoom responsiveness (5, 6); ocean discovery
(9) is complete. Establish diplomacy as the agreed menu reference (7), then carry the
theme into orders, contextual controls, trade and industry (2, 3, 8). Develop
combat art and civilian animation in parallel with those interface improvements
where the designer's work is independent (1, 4).

Items 11–20 have been reviewed: use the corrected scope above and do not revive
the rejected reports. Implement the builder finder (14) alongside the contextual
side panel (3). End-turn simplification (13) is complete; its world-news follow-up
is also complete. Warning corrections (11) remain separate.
Include power rankings (21) in the menu work.
Build the tutorial against the settled interfaces so its guidance does not
immediately become outdated; test it with someone new to the game.

## Accepted design decisions

- **Information belongs where the player acts.** Prefer contextual controls and
  useful visual information over extra end-turn economy reporting. On 23 November
  Paddy rejected the supply overlay and forecast, specified the warning rules
  and builder finder above, and approved suggestions 15–20.
- **Province borders:** Paddy selected **option 5, Colour band**, on 23 November
  2026. Use the controlling nation's colour for a crisp line with a dark keyline
  and a broader translucent band. National frontiers keep each country's colour
  on its respective side. This is separate from the open items above.

## Completion record

For each completed item, add its commit or pull request, screenshots where
relevant, the checks performed and any remaining limitations. A visual preview,
passing unit test or historical approval flag alone does not close a task that
still requires gameplay or device verification.

- **9 — Correct ocean discovery and appearance, completed; removed from the
  active list on 3 December 2026 at Paddy's request.** Unknown oceans reveal
  only when a ship ends a turn adjacent, and reveal the whole sea region. Known
  seas render like Old World seas without fading. Version 0.2.67 blocks unknown
  targets and intermediate route regions, removes discovery on load, and gives
  known water an opaque blue underlay. Player and AI exploration reveal one
  adjacency layer per resolved turn. Isolated browser voyages and unit tests
  cover placement/cancellation, resolution, legacy orders, save/load and fully
  blue regions at three zoom levels. Evidence:
  `outputs/visual-review/combat267/README.md`.

- **0.2.63 — broad visual pass, partial progress on 1, 2, 7, 8 and 19.** Shared
  navy/vellum controls, spacing, typography and selected states; illustrated
  trade and grants; corrected atlas clipping; compact research vacancies;
  illustrated army/navy rosters; quieter map surfaces; painted battle cover,
  clearer formations and connected fortifications. Phone minimap/control overlap
  and landscape battle height corrected. Save data and rules are unchanged.
  Evidence and limitations: `outputs/visual-review/visual-craft263/verification.txt`.
  Browser interaction tests cover research, production, transport, trade,
  diplomacy, fleet selection, map-only mode and tactical combat. These items
  remain open: new battle effects/animation, broader order-view work, owner art
  review, physical Pixel comfort and complete campaign/device validation are
  not completed by this presentation pass. Claude's independent visual review
  improved from 6.5 to 7/10; this is not an app-store-ready claim.

- **0.2.64 — research folio, civilian productive-work cycles and diplomacy B.**
  Owner-selected B now uses a continuous atlas above the command strip. Research
  has a journal/catalogue composition, phone page switch, illustrated subjects,
  country knowledge shields and restrained controls. Five roles have painted
  work cycles; explorer/merchant/spy were redrawn after Claude's critical review.
  Its final verdict cleared this scoped visual update with minor pose-spacing
  notes, while explicitly excluding motion cadence and whole-game readiness.
  Research orders/funding/reload, diplomatic orders/refunds, native map swipes,
  animation/cancel/reduced motion and unchanged save bytes were checked in
  isolated browsers. The complete 967-test gameplay suite passed.
  Evidence: outputs/visual-review/scholar-council264/verification.txt.
  Minor review notes: explorer's last pose can read as raising/lowering in
  isolation; merchant's two writing poses remain the closest pair. Neither was
  identified as a publishing blocker. Owner review and physical-device checks
  remain open; these changes do not mark the full backlog complete.

- **0.2.65 — landscape, six-pose civilian work and battlefield refinement.**
  Partial progress on 1, 2, 4, 7, 8 and 19: shared ground/water materials,
  resource-base blending, distinct precious resources, consistent town lighting,
  six work poses per role, painted cover and forts, movement/shot feedback,
  cloth faction pennants, compact rosters, colour research art and continuous
  atlas decoration. Startup now waits for a fully drawn map instead of showing
  staged asset loading. Three Claude review rounds found no remaining publishing
  blockers; owner acceptance is still required before calling the art finished.
  970 unit tests, 60 screen captures, work-order/reduced-motion/cancellation,
  research/diplomacy controls, real campaign battle save/load and deliberately
  delayed/failed startup checks passed. Evidence and limits:
  `outputs/visual-review/landscape-combat265/verification.txt` and
  `docs/LANDSCAPE-COMBAT-ART.md`. Physical Pixel testing, civilian idle animations
  and the other open gameplay/device items are not completed by this pass.

- **0.2.76 — online simultaneous-turn multiplayer (additional owner request).**
  Implemented 2–6 human seats, independent planning, an all-ready barrier,
  diplomacy then battles then trade, per-player waiting screens, and shared
  human battles with alternating combat turns. Server-owned state and validated
  commands preserve trade priority, ownership and once-only economy resolution;
  reconnect and lost-response retries retain seats and orders. Independent
  battle/trade decisions can proceed concurrently; dependent ones retain order.
  Existing solo saves remain separate. The Android build adds narrowly scoped
  HTTPS multiplayer access. All 1,034 rules tests, five delivery tests, asset
  checks, and desktop/phone browser flows passed; signed Android APK built.
  Physical Pixel, six-device and full multiplayer campaign testing remain open.
  This does not complete the visual backlog or establish store readiness.
  Workflow and limitations: docs/MULTIPLAYER.md. Evidence:
  outputs/visual-review/multiplayer/verification.txt.

- **0.2.77 — opening main menu (additional owner request).**
  Opening the app now waits for the atlas, then presents Continue, New campaign,
  Load save and Multiplayer in the existing navy/gold/parchment theme. Continue
  identifies the saved nation/year; New allows all six Great Powers. Campaigns,
  including saved tactical battles, remain dormant until explicitly opened.
  New/imported saves preserve the old campaign before committing the replacement;
  corrupt-save recovery retains priority. Online rejoin is explicit and leaving
  the online screen returns to the title with the separate solo save available.
  Evidence: outputs/visual-review/main-menu277/verification.txt. Browser checks
  cover portrait, landscape, desktop, offline use, save/import failures, native
  Back handling and multiplayer battle/trade reconnect. Signed Android APK built;
  physical Pixel checks and the existing visual/gameplay backlog remain open.

- **0.2.78 — map-only turn starts and downloadable Android playtest.**
  Map HUD controls now start hidden on campaign entry and every new solo/online
  turn. The existing reveal tap consumes the input without issuing an order;
  dragging/pinching leaves the HUD hidden. News and required turn phases are
  preserved. Multiplayer's status strip also hides in map-only view. Android is
  labelled Imperial Ambitions and uses immersive display with safe-area insets
  and transient system bars. Tests exercised two solo turns, online turn/rejoin,
  save preservation, portrait/landscape and publication boundaries. APK signature
  and 430 bundled assets verified; physical Pixel validation remains open.
  See docs/ANDROID-PLAYTEST.md and outputs/visual-review/turn-start278/verification.txt.
