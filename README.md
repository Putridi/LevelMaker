# LevelMaker — Easy Red 2 terrain tools

Helpers for building Easy Red 2 maps faster: sculpt terrain, auto-paint ground textures, scatter foliage.

## Terrain tool (browser)

Open **`er2-terrain-tool.html`** in Chrome, Edge or Firefox (double-click it; no install, no internet needed — three.js is bundled in `vendor/`).
`index.html` just redirects to it, so it also works from GitHub Pages.

- **Map**: size 500–6000 m, 257/513/1025 resolution, auto-landscape presets (farmland, hills, mountains, valleys, islands, desert), save/open `.er2terrain` projects (also autosaved in the browser).
- **Sculpt**: raise, lower, smooth, flatten, set height, roughen, terrace, erode.
- **Lines**: click points, apply river, road bed, trench, ramp, ridge or embankment.
- **Texture**: manual painting plus auto rules by height and slope (coverage, patch size, ragged edges).
- **Foliage**: paint, erase, single, hedgerow, fill map. Per-plant filters (ground texture, height, slope, above water, density, spacing). 150,000 plant limit; Fill map scales density down automatically.
- **Export**: heightmap (16-bit PNG, 8-bit PNG, RAW16), paint index/splat/colour PNGs, foliage CSV + Lua.

Controls: right-drag orbit, middle/Shift+right-drag pan, wheel zoom, left-drag use tool, Ctrl+Z/Y undo/redo, `[` `]` brush size.

## Unity SDK importers

Copy `unity/Editor/*.cs` into `Assets/Editor/` of your Easy Red 2 SDK project (Unity 2022.3). Menu **ER2** appears:

| Menu | What it does |
|---|---|
| ER2 → Auto Height Landscape | Import the RAW16 heightmap (set the same size/max height as the tool) and/or paint layers from an `AutoLandscapeProfile` asset (Create → ER2) |
| ER2 → Import Painted Textures | Apply `paint_index_*.png` to terrain layers (order: Grass, Dirt, Forest floor, Gravel, Sand, Rock, Snow, Mud) |
| ER2 → Import Foliage | Place `foliage.csv` as terrain trees or prefab instances |

## Known limits (be aware)

- **Untested against real Easy Red 2 / Unity.** The tool was tested in a headless browser; the Unity scripts have not been compiled or run.
- The in-game editor's accepted heightmap format and size are not confirmed (community-documented import by file path). The 6000 px case is untested.
- The in-game editor cannot import painted textures or foliage directly; the SDK importers are the workaround.
- Easy Red 2 prop IDs and spawn API are unknown: the exported Lua uses `REPLACE_ME_*` IDs and a stub `SpawnProp()`.
- Large foliage counts may hurt in-game performance (untested).
