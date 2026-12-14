# QA record

## 2026-12-14 — playable core
- Engine tests: 8/8 pass (`npm test`).
- Full-day bot: opens, seats, brews, refills, handles story/event choices, settles.
- 28-day competent bot: reaches an ending, completes 16/16 story beats, no soft-lock.
- Browser check (`node tests/browser-check.mjs`): five viewports (1920×1080, 1366×768, 1024×768, 800×600, 390×844), no horizontal overflow, Canvas non-blank, no console/page errors.
- Interaction check: welcome → open doors → seat → brew → serve → buy stock → language toggle → save → reload/continue.
- Performance observed in headless Chromium: about 53–54 FPS at 1366×768; full simulated day benchmark completed in single-digit milliseconds in-page (engine only, excluding rendering).
- Screenshots and machine-readable results are generated under `test-results/` (ignored by git).

## Known limits to re-check before publishing
- Balance still needs human playtesting: a perfect bot can push culture/harmony very high.
- Audio is synthesized and starts only after a user gesture, per browser policy.
- The public deployment and OpenGame handle claim require the account holder.

## 2026-12-14 — P0 interaction fixes
- Selection/brew-target split: selecting a waiting party while an order is pending now sticks; parallel seating verified in browser check.
- Keyboard: focus preserved across timed rebuilds (party-card focus held 1.4s), Shift+Digit table selection via `event.code`, digit keys match card numbers, Space activates focused buttons natively, `B` brews/refills.
- Modals: Tab trap, Esc closes help/confirm, `aria-labelledby`, focus restored on close; difficulty cancel leaves the current game untouched.
- Saves: `deserialize` deep-validates every field (tamper + cross-reference tests); engine tests 10/10 pass.
- Debug isolation: `?demo`/`?bench` never load or overwrite the real save (sentinel test); no `window.__gaiwan` in normal play.
- Layout: canvas letterboxed (uniform scale asserted at all five viewports); no banner/objective overlap; brew station inside viewport at 1366x768 and 1024x768; 800x600 and 390x844 scroll (single column) with no horizontal overflow. 53 FPS at 1366x768 headless.
- Full-day UI flow: welcome -> open -> seat -> brew -> serve -> manage -> save -> reload/continue -> event/settlement modals -> Day 2.
- Cover/thumbnail recaptured as a full-house golden-hour scene (`npm run cover`).
