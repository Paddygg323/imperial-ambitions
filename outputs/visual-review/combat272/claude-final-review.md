Checked the updated `battle-view.mjs` / `battle-presentation.css` against the three screenshots.

**Verdict: the scoped blocker (invisible local grid) is resolved.**

- CSS: base stroke went from `#2537201b` (~11% alpha, effectively invisible on the grass texture) to `#293e326b` at 1.05px for local/zoomed-in cells (`battle-presentation.css:92`), with a separate, more specific override for `.overview .battle-cell` (`#253d3260`, 1px) at line 136 — so local and overview now genuinely diverge instead of sharing one faint rule.
- The hex `<path>` itself and tile positioning math (`battle-view.mjs:53,89`) are untouched — only the SVG's own box (`top:-7.333%; height:114.667%`) was adjusted, which is what makes adjacent hex edges join into a continuous tessellation rather than floating fragments.
- Confirmed visually in all three images: `opportunity-fire.png`, `clear-battle-result.png`, and `critical-local-412.png` (the phone/412px-wide wounded-frame shot) all show a clearly legible, continuous hex outline against the grass, including on the narrow phone layout. This was the specific "faint to invisibility" complaint from the fort-battle review, and it reads fine now.

Two side effects worth noting (not asked for, but landed with this pass): the opportunity-fire shot shows an explicit on-screen "Opportunity fire" callout where previously that was JSON-only, and the result screen now buckets outcomes as "remaining on field / withdrew / killed" instead of lumping routed units into "surviving."

**Remaining non-blocking items from the original three-battle list that this patch didn't touch (by design, per your note — no gameplay/stat changes):**
- No screenshot of the actual zoomed-out overview was included, so the overview-specific stroke (`#253d3260`) is a code-level improvement I can confirm by reading the CSS but haven't visually verified rendered.
- Per-tile numeric HP/morale still isn't shown on the sprite itself (`unit-caption` stays `display:none`) — you still need the side panel for exact numbers.
- Gate vs. plain wall is now only distinguished when the caption renders on gate tiles specifically; it's a text label fix, not a distinct art asset, so legibility at a glance (vs. reading the word "Gate") is still limited.

None of these are the grid-visibility blocker you scoped this review around — that one's fixed. I didn't reopen or replay a battle.
