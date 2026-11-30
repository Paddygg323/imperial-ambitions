# Claude combat review — 30 November 2026

The first review could not access the canonical checkout. A temporary packet of
exact source and screenshots was provided inside Claude's allowed workspace;
the next two reviews inspected that packet. This is the final response.

Now I've confirmed the actual state across the screenshots and all four CSS files. Here's the honest final assessment.

**What the screenshots and code confirm:**
- `military-art.mjs:48` — the formation markup is now a single `.formation-figure` at `width:95%;height:95%` for every category (infantry, cavalry, guns), replacing the old multi-figure clusters. This matches the stated change exactly; no animation logic was touched.
- `battle-view.css:36` / `campaign-polish.css:35` and `battle-presentation.css:13-15` — `.battle-formation::before` (contact shadow) already exists and is now applied per-figure.
- `campaign-polish.css:40-42` — the pennant pole (`::before`, gradient "wood" line) and shaped cloth (`::after`, clipped polygon with nation color + highlight/shadow insets) already exist. Confirmed, not something to "add."
- `campaign-polish.css:20-39` — `.painted-cover` and `.fort-paint` (with `.fort-level-2/3` and `.damaged` states) are real, state-driven classes keyed to tile class (`wall`, `breach`) and CSS custom properties (`--cover-size`, `--cover-x`, `--cover-y`), not placeholders.
- `field-1448.png` / `field-412.png` — both show the single larger figure per tile, pennants, health/morale bars, and wooded terrain tiles rendering correctly at desktop and mobile widths. Neither screenshot happens to show a wall/breach tile in view, but the CSS confirms that art is wired to real state rather than aspirational.

**Final prioritized list (5 items, post-packet):**

1. **Presentation refinement — terrain tile-edge blending.** The forest clusters in `field-1448.png` sit on uniform grass with a visible hard edge at tile boundaries (`.battle-cell` stroke is faint but the tree sprite silhouette ends abruptly). A soft blend/mask between terrain art and the base grass tile would read less "stamped."
2. **Presentation refinement — pennant legibility on the broken/spent states.** `.battle-tile.broken .battle-pennant{transform:rotate(20deg)}` and `.spent .battle-pennant{opacity:.55}` are good state cues but at the 44–56px roster/overview scale they're nearly indistinguishable from the normal flag at a glance; a slightly stronger droop angle or color desaturation would carry the signal better at small sizes.
3. **New asset — wounded/damaged figure variant.** Health bars already shrink correctly, but the figure art itself doesn't visually change with damage (only forts get a `.damaged` filter). A torn/slumped pose variant for low-health figures would need new atlas frames — this is genuinely new art, not CSS.
4. **Presentation refinement — overview-mode pennant suppression.** `.battle-board.overview` already hides captions and shrinks health bars, but leaves full-size pennants, which clutter the zoomed-out view given the larger single figure now draws more eye attention. Suggest shrinking or hiding pennants in `.overview` the same way captions are hidden.
5. **New asset — breach/rubble transition art.** `.breach .fort-paint{opacity:.92}` reuses the same `fort-parts.png` sprite rather than a distinct rubble state, so a breached wall currently looks like a slightly faded intact wall rather than visibly broken. A dedicated breach sprite would be new art, not a CSS tweak.

**Release judgement (single-figure change only):** The single-larger-figure change itself is complete, consistent across all 33 tested appearances, and safe to ship as-is.

## Maintainer assessment

The requested single-figure change is implemented; these further ideas are not
part of this release. Calmer ground texture, better blending of cover artwork,
clearer damaged/spent poses and bespoke melee/ranged poses are useful directions.
Keep faction identity visible at overview: do not adopt pennant removal without
an equivalent readable owner cue. Do not infer troop count from the one figure.

The proposed missing breach asset is a mistaken inference from CSS alone:
`battleWallArt` already selects a separate ruined frame (index 3) for zero-health
walls. Improve its presentation only after inspecting that existing art, rather
than adding duplicate state or claiming breach artwork is absent.

