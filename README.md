# Gaiwan: A Chengdu Teahouse

An original desktop-browser simulation and management game created for OpenGame Game Jam #1 during the jam period.

You inherit a weathered Chengdu teahouse for 28 days. Seat neighbours well, brew each gaiwan at the right moment, set a menu that keeps the lights on, hire and train staff, and decide what kind of gathering place the old room should become.

## Play

Open `index.html` in a desktop browser, or serve this folder with any static file server:

```bash
python3 -m http.server 4173
```

Then visit `http://localhost:4173`.

## Controls

- Mouse: select guests, tables, orders, management cards and story choices.
- `1`–`8`: select a waiting party or table shortcut shown in the interface.
- `Space`: start/stop the brew timing needle when an order is selected.
- `P`: pause/resume. `F`: cycle service speed. `S`: save. `L`: toggle language.
- The layout responds to window size; no account, payment, advertising or network connection is required.

## Development

The game uses dependency-free HTML, CSS, Canvas and JavaScript. The deterministic simulation engine is separated from rendering so it can be tested in Node:

```bash
npm test
```

All artwork is drawn procedurally in Canvas/CSS and all sound is synthesized with Web Audio. No third-party game assets are used.
