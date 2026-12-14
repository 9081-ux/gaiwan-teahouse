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
