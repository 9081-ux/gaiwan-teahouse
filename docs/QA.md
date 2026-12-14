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

## 2026-12-14 — phase 2: content, balance, visuals, sound, tutorial
- Content: six story arcs x 4 beats (24 scheduled beats; barber Zhou and Lin Xiaoman added), 14 random events, 10 teas, 6 snacks, 10 upgrades (canvas awning, bamboo chairs wired into patience/seating/linger), 9 achievements. Content-integrity test asserts bilingual completeness, unique ids, story scheduling, and that every printed ¥ amount equals the money applied.
- Balance (`node scripts/balance-sim.mjs`, 20 seeds x 10 strategies, full 28-day runs): perfect 83.9 (money 9614, reputation 81, culture 73, harmony 79), normal 72.5, beginner 65.0, upgrade 73.1, add-table 72.0, +15% price 68.9, low price 71.7, single-SKU 47.6 (closed: one tea cannot cover rent; recoverable by restocking variety), bad brew 52.3, max price 35.5. Adversarial probes: ±5% pricing 71.4/73.7 (no dominant price), upgrade rush 46.0, max staff 31.9 (wage bleed), always-money choices 76.0 (prosperous) vs always-kind 72.6 (living room), hard+perfect 75.4, relaxed+beginner 71.3. Story/event metric gains now diminish with headroom so no metric pins near 100.
- Visuals: guest diversity (patterns, glasses, beards, grey hair, archetype props, children), weather reads (market-day bunting/crowd, frost, heat glare/shimmer, rain sheen/ripples), ceiling fans, lantern light pools, dusk sign glow, upgrade and story-memory decor (awning, cushions, copper kettle, tea jars, barber pole, named menu board, photo string, child's drawing, folded costume, teahouse cat). Cover/thumbnail recaptured with the new scene.
- Sound: story/event/settlement/ending/achievement/door-bell/lost-guest cues plus ambient room sounds, all synthesized, all under the mute toggle.
- Tutorial: fourth welcome/help card covers the full day loop; objective card guides event and settlement phases.
- Performance: static room layer cached offscreen + dynamic layer; worst-case scene 13.5 -> 9.4 ms/frame measured in-page; header/banner signature-gated, panel rebuilds 1/second, canvas layout reads cached. Browser check exit 0, 51-53 FPS at 1366x768 headless (57-58 direct), five viewports no overflow, letterbox uniform, P0 regressions all true. Engine tests 12/12.
- Known limits: balance is bot-tuned, no human playtest yet; single-SKU and max-price strategies fail by design; cultural-house ending needs culture-focused choices; audio starts only after a user gesture.
