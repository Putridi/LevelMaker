# Dev harness scripts

Run from `TerrainToolStudio/` after `python build.py`. They need Playwright (`npm i playwright`, then `npx playwright install chromium`).
If Node can't find playwright, run with `NODE_PATH=$(npm root -g)`.

| Script | What it does |
|---|---|
| `col.js <style> <scenario> <tag> "<times>" <pitch>` | Builds a 2-3 floor building, starts physics, applies a scenario (`remove`, `collapse`, `weak`, `corner`) and saves screenshots at the listed times (seconds) to `$OUT` (default `./out`). Needs WebGL (SwiftShader works). |
| `sheet.py <tag> <style> <scenario> <names>` | Joins the screenshots from `col.js` into one contact sheet (needs Pillow). Example names: `0,1.2,1.8,2.4`. |
| `idle.js [styles]` | Builds each style in physics mode, steps 200 frames, and prints body counts: an undamaged building must not lose any static bodies. |
| `reach.js`, `themes9.js` | Flood-fill reachability harness for the interiors: every room on every floor must be reachable from the front door / start. Same logic as the `maker walkable interiors` test suite. |

These are debugging aids, not part of the test suite (`tests/run_tests.js` is).
