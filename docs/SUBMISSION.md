# OpenGame Game Jam #1 submission copy

## Title
Gaiwan: A Chengdu Teahouse

## Category
Simulation & management

## Short description
Keep a Chengdu lane's living room alive for 28 days: seat neighbours with intention, brew gaiwan tea by feel, manage stock, prices, staff and upgrades, and shape six neighbours' stories toward the Lantern Tea Gathering.

## Long description
You have inherited a weathered Chengdu teahouse. Money matters, but so do memory, mercy, music and where the elders sit.

Every day begins with stock, prices, staff and upgrades. Then the doors open: elders arrive for chess, students hunt for window light, poets ask for quiet, couriers need twenty warm minutes, and visitors want the cup they will remember. Where you seat each party changes satisfaction, noise, tips and who might meet. Brewing is a timing craft — choose the water temperature, stop the needle in the pale zone, and remember that delicate leaves fear boiling water. Guests linger, ask for refills, leave reviews in the lane's voice, and remember how the room treated them.

Across 28 days, six story arcs unfold: a retired Sichuan-opera singer, a teacher writing to a student from forty years ago, a delivery rider, the Mengding tea grower whose name may or may not reach the menu, a barber of forty-one years deciding who inherits his razor, and a young woman home from Shanghai recording the lane's sounds before they change. Fourteen random events, weather, market days, ten teas and six snacks unlocking across the month, staff training and ten room upgrades all pull on the same ledger — and the room visibly remembers your choices, from a barber's pole by the door to a cat asleep by the counter. The final Lantern Tea Gathering judges cash, reputation, culture, harmony and completed stories, with multiple endings.

The game is bilingual (English/中文), keyboard-and-mouse friendly, responsive to window size, and fully playable with no login, payment, advertising or network connection. All artwork is procedural Canvas/CSS and all sound is synthesized in Web Audio.

## Controls
- Mouse: select guests, tables, orders, management cards and story choices.
- 1–8: select the numbered party card. Shift+1–8: select/seat at a table.
- Space/B: start/stop the brew needle, or refill when a guest asks. Esc closes dialogs.
- P: pause/resume. F: service speed. S: save. L: language.

## Build notes
- Original game created during the jam period; no earlier game, level, art or audio reused.
- Dependency-free static site; `index.html` is at the package root.
- Deterministic simulation engine separated from rendering, with Node logic tests and Playwright browser checks.
- Autosave in localStorage; restart and three difficulties included.

## Suggested tags
simulation, management, narrative, cozy, tea, chengdu, bilingual, story-rich
