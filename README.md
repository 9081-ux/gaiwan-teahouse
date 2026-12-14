# Gaiwan: A Chengdu Teahouse

An original desktop-browser simulation and management game created for OpenGame Game Jam #1 during the jam period.

You inherit a weathered Chengdu teahouse for 28 days. Seat neighbours well, brew each gaiwan at the right moment, set a menu that keeps the lights on, hire and train staff, and decide what kind of gathering place the old room should become.

## Play

The game is a static site built with ES modules, so it must be served over HTTP — opening `index.html` directly from disk (`file://`) will not work, because browsers block module loading from local files. Serve this folder with any static file server:

```bash
python3 -m http.server 4173
```

Then visit `http://localhost:4173`. No account, payment, advertising or network connection is required to play; progress autosaves in the browser.

## Controls

- Mouse: select guests, tables, orders, management cards and story choices. Selecting a waiting party stays selected while an order is pending, so you can seat several tables in parallel.
- `1`–`8`: select the party card with that number. `Shift+1`–`8`: select/seat at that table.
- `Space` / `B`: start/stop the brew needle, or refill when a guest asks. The needle freezes while paused.
- `P`: pause/resume. `F`: service speed. `S`: save. `L`: language. `Esc`: close a dialog.
- Fully keyboard playable: Tab focus survives the live re-rendering, and dialogs trap Tab until closed.

## Development

Dependency-free HTML, CSS, Canvas and JavaScript. The deterministic simulation engine is separated from rendering so it can be tested in Node:

```bash
npm test               # engine logic + save-validation tests
npm run browser-check  # Playwright: five viewports, full-day UI flow, P0 regressions
npm run cover          # recapture the full-house cover art
npm run package        # build dist/gaiwan-teahouse.zip (index.html at zip root)
```

All artwork is drawn procedurally in Canvas/CSS and all sound is synthesized with Web Audio. No third-party game assets are used.
