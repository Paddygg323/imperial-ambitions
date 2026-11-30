# Unit controls and redeployment markers — 0.2.73

- Below the minimap: Next unit, No orders this turn, Sleep, Cancel orders.
- Next cycles available groups without spending a turn. No orders resumes next turn.
- Sleep persists through saves/turns until the player explicitly selects that civilian, army or fleet. Automatic selection does not wake sleeping units.
- Home fleets stay excluded from automatic prompting. Waiting/sleeping leaves merchant cargo eligibility intact.
- Friendly redeployment, including overseas orders, now uses a destination-local teal tactical arrow; attacks retain red. Unit count and source/target inspection use actual pending orders. Cancellation removes the marker without moving the troops.
- Existing saves need no order migration. The player's active browser was not attached or changed.

## Verified

- 1,017 unit tests passed, including ten new order/queue/save/turn tests.
- Browser input tests: cycling, civilian sleep/reload/wake, one-turn wait, two knights London → Arawak, clicking the destination arrow, cancelling, army sleep/wake and home ship waiting.
- Screenshots inspected at 1280×900, 412×915, 360×800 and 915×412. Every new control has at least a 44×44 CSS-pixel target; no page overflow or browser errors.
- 51 runtime asset mappings / 135 library entries checked; all five publication-boundary/server tests passed (localhost access required for the server test).
- Browser fixture uses a disposable generated save. No claim to have inspected the owner's current campaign. Physical Pixel testing and whole-game visual approval remain open.

Reproduce: npm test; npm run check:assets; npm run build:web; npm run test:delivery; node game/test/unit-orders-browser.mjs (Playwright and Chrome via environment variables if not locally installed).
