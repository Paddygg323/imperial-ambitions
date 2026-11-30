I reviewed all five code files plus the two screenshots against the eight findings from the actual 3-battle relay playtest. Here's what's verifiable fact vs. what I can't confirm from these files alone.

## Confirmed fixed (code + screenshot evidence)

**1. "Surviving, 0 lost" misleading tally — fixed.** `battle-result.mjs` now buckets units into `field` / `reserve` / `escaped` / `destroyed` / `surrendered`, and `battle-view.mjs`'s `outcomeText()` renders exactly those as "remaining on field · in reserve · withdrew · killed · captured." `clear-battle-result.png` confirms it live: "England: 1 remaining on field · 1 withdrew / France: 1 killed" — no more "surviving" language glued to routed units. Escaped units are still counted in `survivors`, not `losses`, matching the "escaped = surviving campaign troops" clarification.

**2. Opportunity fire invisible — fixed.** `battle-effects.mjs`'s `reactionNotice()` renders an on-screen label ("Opportunity fire" / "Counterattack by `<unit>`") and pushes it into the `aria-live` announcement region. `opportunity-fire.png` shows this literally on screen: a labeled callout box above the firing unit. The opportunity flag is correctly matched back to the specific flagged log entry (via `findLast` on unit+target), so it won't mislabel the ordinary shot alongside it — which is exactly the double-shot scenario I hit in the actual battle.

**3. Reduced-motion still shows the reaction label.** Confirmed in code: the `reduced` branch in `playBattleEffect` skips full animation but still flashes `reactionNotice()` for opportunity/counter events before continuing. Ordinary attacks skip visual playback entirely in reduced motion (expected — final bars still reflect the real committed state via the next `render()`).

**4. Retreat fire-risk is now documented, not fixed mechanically (as instructed).** Button has `title="Withdraw toward the edge; enemy fire can still hit retreating troops."`, and there's a persistent (non-hover) hint paragraph with the same text while `state.retreating` is active. Mechanics are unchanged, which is correct per your constraint. Minor caveat: the `title` attribute itself is hover-only and won't surface on touch — but the persistent hint paragraph covers the same info for all users, so this isn't a gap in practice.

**5. Gate labeling has dedicated styling in code.** `.gate .wall-label` gets a boxed/bordered/bold treatment distinct from plain wall labels. I can't confirm how distinct this reads visually, though — no fort/wall screenshot is in this set.

## One thing that still looks like the original problem

**Hex-grid readability at normal zoom is still close to invisible in the actual screenshots.** The CSS only meaningfully boosts contrast for the **overview** mode (`.overview .battle-cell{stroke:#253d3260;stroke-width:1}`, ~38% alpha). The base `.battle-cell` rule used at normal/local zoom only moved from `#2537201b` (~10% alpha, stroke-width .55) to `#2f432d35` (~21% alpha, stroke-width .65) — and both `clear-battle-result.png` and `opportunity-fire.png` are local-zoom shots where hex boundaries are, in fact, essentially invisible except for the one tile with an explicit `.selected` highlight stroke. Your original finding wasn't scoped to "zoomed-out only" — it was about judging exposure before moving — so this looks like a partial fix: overview got stronger lines, the default play view did not get a comparably readable bump.

## Can't verify from what's given (not a deficiency claim, just unobserved)

- Whether the separate health/morale bars (now two visually distinct strips per the CSS) actually read as two separate bars at normal game scale — in both screenshots the full-health/full-morale unit shows what looks like one green bar; at 100/100 both bars are near-full width and the 3px morale strip may simply be too thin to distinguish from the health strip in a flat screenshot. I'd want a wounded/wavering-unit screenshot to actually confirm separation; this one is genuinely inconclusive, not a confirmed pass or fail.
- Gate vs. plain-wall visual distinction (styling exists in CSS; no wall/fort screenshot provided to confirm legibility).
- `scenery-checks.json` is a self-reported all-green checklist (`errors: []`) — consistent with the scenery code I read (decorative edge scenery is `pointer-events:none`, `aria-hidden`, kept outside the clickable board per the code comment), but it's an automated check file, not independent confirmation.
- The dropped-queued-action and phone-layout findings aren't addressed by anything in this file set — expected, since those are relay/layout concerns outside this scoped visual release, not claimed as fixed here.

## Bottom line for this scoped release

Four of the eight original findings (misleading tally, invisible opportunity fire, gate labels claim, retreat-risk documentation) have concrete, verifiable fixes in these files. The terrain/hex contrast fix is real but narrower than the original ask — it strengthened overview mode and left the default play view close to where it started. I'd call that a remaining blocker worth a second pass before calling the visual pass done, not a nitpick.
