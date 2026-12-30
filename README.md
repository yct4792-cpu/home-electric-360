# 家电 360 · Home Electrics 360

A 3D encyclopedia of 100 home electrical items for a family with children, in 中 / 中+EN / EN, light view.
Each item has its own moving 3D scene (play, pause, replay, speed, rotate, zoom, full screen, synthesised sound,
a control that changes the result, X-ray view, step captions), plus facts, safety, a 3-question quiz and pop-ups
for Wikipedia, photos, videos and a map. One extra scene follows electricity from the power station to the socket.
Built 29 Dec 2026.

- The installable phone app is at the repo root (same as `app/` after a build): any https host, e.g. GitHub Pages.
- `src/`: page and styles; `js/kit.js` 3D shapes and materials; `js/engine.js` simulator and sound;
  `js/app.js` pages; `js/a-air.js` … `js/e-power.js` the items; `js/j-journey.js` the journey scene.
- `AUTHORS.md`: how to add an item.
- Build: `node tools/thumbs.js` then `python3 -I tools/build.py` (Pillow). Test: `node tools/shot.js`, `node tools/ui.js`
  (need `playwright`, `@sparticuz/chromium` under `/home/user/deps`). 3D library: three.js r149 (MIT).
  World outlines: Natural Earth via world-atlas.

## Only illustrations
All 3D models are simplified drawings, not real products, not to scale. Current dots, magnetic field, air, heat,
sound and radio waves are drawn to be seen. Speeds and times are changed. Sounds are synthesised.

## Not checked
Numbers, years, inventors, places and other text are from general knowledge, not checked against sources.
The Wikipedia, photo, video and map pop-ups need internet and could not be tried where this was built.
Tried in a headless browser at phone size only, not on a real phone.

## The walkable house (Dec 30 2026)

The home page is a first-person living room and kitchen (`src/js/w-house.js`): walk, look, jump, pick up and throw balls, switch about 20 things, and finish five missions (cooling a room, boiling a kettle, night lighting, an overloaded power strip, following the wiring with X-ray). Expand fills the screen and Close returns.

Illustration only: the room, the wiring runs, the water and air effects, the temperature and watt readings, and the sounds (made in code). The watt and temperature figures are round example values, not measurements.

Tests: `node tools/ui.js` (encyclopedia), `node tools/controls.js` (house controls, Expand, Close), `node tools/reach.js` (every touchable thing), `node tools/house.js` (screenshots). Checked with a software-rendered phone-size browser, not on a real phone.

