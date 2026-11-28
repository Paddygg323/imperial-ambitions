# Combat feedback and charted seas — 0.2.67

28 November 2026. Scope: the owner's two requests for distinct combat movement /
attacks, better ground and health/surrender feedback, plus correct sea discovery
and appearance. The original Windows game and saves were not touched. All browser
checks used disposable isolated contexts and generated campaigns, not Paddy's save.

## Implemented

- All 30 regiment types animate movement. Infantry steps, cavalry canters and
  artillery moves as a carriage. Melee lunges/steel contact, bow arcs, firearm
  volleys and cannon shots have different playback. Reserved fire and counterfire
  follow the committed event order and position; casualties disappear at impact.
- The existing portrait atlas supplies fixed-scale clipped body/leg layers.
  These are procedural rigs, **not 30 newly painted animation sheets**. The accepted
  artillery/ship sprite-library designs are not replaced by this work.
- Continuous painted meadow, existing painted cover/forts, clearer green/amber/red
  health tracks and critical hatching. Surrender uses a white silhouette outline
  and flag with two gentle pulses; reduced motion keeps a static cue.
- Battle rules and saves commit before playback. The next command, AI step and
  result screen wait until it ends. Skip, hidden tabs, teardown and a watchdog
  release playback; effects never alter damage, RNG or issue orders.
- Only known seas are order destinations or route segments. End-turn observation
  reveals the current sea's direct neighbours, fully, without recursively revealing
  further seas. Ordering, cancellation and loading do not reveal neighbours.
- AI exploration uses the same restriction. Invalid old uncharted routes are
  cancelled at resolution. A legacy occupied sea can be displayed without granting
  adjacent knowledge. Known water has an opaque blue base; unknown water has no
  frontier labels or click targets. Player resource/army rules remain unchanged.

## Verification

- `npm test`: **985 passed, zero failed**, including actual tactical rules,
  move/counterfire logs, lethal-hit ordering, retreat exit positions, health-band
  boundaries, charted detours, unknown route rejection, one-hop resolution and
  save/load without premature discovery.
- `node game/test/combat-feedback-browser.mjs`: all 30 types issued real move and
  attack commands; distinct effects; committed state unchanged by playback;
  surrender outline, reduced motion, skip/teardown cleanup, delayed victory;
  desktop 1448×1000, portrait 412×915 and landscape 915×412; no page errors.
  `checks.json` records computed colours, including the red critical gradient.
- `node game/test/sea-exploration-browser.mjs`: actual map taps reject unknown
  water; charted voyages reach newly discovered land; queued orders do not reveal
  seas; resolved turns reveal only the occupied sea and its neighbours. Full known
  sea colour sampled at scales 26, 52 and 78, plus a phone capture; no black cells.
  See `sea-checks.json`. The test starts from the home port's sea and includes an
  initial observation turn before the two subsequent sailing turns.
- `battle-polish-browser.mjs`, `battle-theme-browser.mjs`, `battle-browser.mjs`:
  deployment/undeployment, movement, attack, AI handover, overview/local view,
  terrain, bombardment, fort damage/breaches, reduced motion and cleanup passed.
- `royal-battle-browser.mjs`: real campaign deployment/save/reload, retreat,
  result/reload and return to campaign passed at three viewport sizes.
- `npm run check:assets`: 51 runtime mappings and 135 library assets passed.
- `npm run build:web`, `npm run test:delivery` (5 checks) and `npm run test:smoke`:
  runtime publication boundary, local serving and desktop/phone startup passed.

Browser fixtures run headless Chrome via Playwright. Some old integration tests
use a loopback server; the all-regiment and sea tests instead route local files
through an isolated appassets test origin. Environment paths belong in ignored
work files, not project configuration. Screenshot captures demonstrate the real
rendered code; a still image cannot prove animation quality or cadence.

## Independent review and remaining limits

Claude's initial plan review identified snapshot, AI timing, cancellation and
route-discovery risks. A subsequent review of pasted code identified death-event
ordering and retreat/legacy event coordinates; these were corrected and covered
by tests. A suggested multi-exit port problem did not apply: this game exposes a
single canonical port sea. These were code reviews, not a screenshot art rating.
The final review of the full playback/view modules found no release blockers:
input/AI gating, committed-state snapshots and abort/teardown paths were checked.
Its remaining notes concern legacy passive-death fallback ordering and wall damage
outside an explicit bombard command. Ordinary attacks already animate their shot
and impact (including attacks through walls); they must not create a second cannon
shot merely because the same attack also damages a wall.

No physical Pixel check was performed. Owner acceptance of the art and motion is
still open. This scoped change is not a claim that the whole game is perfect or
store-ready, or that the full combat-art backlog is complete.

## Artwork provenance

New asset: `game/assets/battle-meadow.png`, generated with the built-in image tool,
1536×1024. No references or third-party images were used for this texture.

SHA-256:
`49BFA14830B05025F9B3E4AFC993A7A04C2ADC5BD3F737D368135B194778E3D0`.

Unchanged regiment source: `game/assets/royal-regiments.png`.
SHA-256:
`DAE91E1563D46BAEDD2D70987DE8F9D63195F6C53BAED28A44E094155E2505D0`.

Generation prompt:

> Create one production-ready landscape background texture for the tactical battlefield of Imperial Ambitions, a polished hand-painted late-1990s historical strategy game. Top-down/isometric ground plane viewed from high above, absolutely no horizon. A continuous natural green meadow: broad irregular patches of muted moss-green fine grass, slightly golden dry grass, small subtle earth scuffs, extremely sparse tiny wildflowers. Match painterly miniature units with warm ivory highlights, brown leather and muted coats. Rich quality from brush texture and believable irregular ground colour, but very low visual contrast and no dense noise so tiny military figures remain immediately readable. Entire center is open traversable ground, no trees, hills, rocks, roads, fences, buildings, rivers, shadows from unseen objects, grids, units, text or borders. All-over edge-to-edge terrain, not a diorama or hexagon. The image will be used as a single board-sized backdrop under tactical cells. Soft daylight, no vignette. Landscape format, beautifully painted, restrained mid olive/green base with warm straw undertones. This is a new texture, not a screenshot.
