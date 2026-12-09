# Terrain Tool Studio

One desktop program for making maps and buildings for **Easy Red 2**, **Operation: Harsh Doorstop** and **Squad / Unreal Engine**.
It started as an Easy Red 2 terrain tool and has grown into a full map and building kit.

Unofficial tools, not affiliated with any game or engine maker. **Exports have not yet been tested inside the games or engines themselves**
(the tools are tested in a headless browser; Unreal, Unity and Visual Studio steps are checked by hand on a PC).

## Install

Download the installer for your system from the [Releases page](../../releases) (the `studio-latest` pre-release follows the newest work):

- **Windows:** the setup `.exe`. It updates itself.
- **Mac:** the `.dmg`; drag to Applications. Not signed, so the first time right-click it and choose Open.
- **Linux:** the `.AppImage` (make it executable) or the `.deb`.

It runs in its own window and needs no browser or internet.

## What is in it

The start screen lets you pick an edition, the Building Maker, or the setup page.

### Terrain editions: Easy Red 2, Operation: Harsh Doorstop, Squad SDK, Unreal

- **Map:** sizes up to 6000 m, preset landscapes (farmland, hills, mountains, valleys, islands, desert), save/open projects, autosave.
- **Sculpt, lines, texture, foliage:** raise/lower/smooth/flatten/terrace/erode brushes; rivers, roads, trenches, ramps and embankments; manual and automatic ground painting; foliage painting with per-plant filters.
- **Villages and cities:** hamlets to cities in many regional styles (Normandy, English, Chernarus and Russian villages, Soviet blocks, European and American towns, and more), with streets, street furniture, gardens, fields and woods.
- **Sites:** docks, quarries, timber yards, power plants, airports, farms, hospitals, school campuses, market squares, fuel stations, military bases, garage blocks, car parks, railways, power lines, harbours and piers, dams.
- **Planning:** markers, gameplay layer and a layout-to-terrain tool; damage brush for ruins.
- **Your own buildings:** buildings made in the Building Maker can be sent to the terrain library and placed singly or used by village styles.
- **Views:** orbit, top, front and a **fly camera** (hold right mouse, W A S D, as in Unreal) with a move/rotate/scale gizmo to place assets.
- **Export:** heightmaps (16-bit PNG, 8-bit PNG, RAW16), paint/splat/colour maps, foliage and buildings as CSV and scripts, plus edition-specific exports for the Unreal and Unity importers.

### Building Maker

- **Procedural buildings** in 15 styles, a **plan editor** for custom buildings (walls, rooms, doors, windows, roof and facade editor) with 16 interior themes and furnishing.
- **Modular kit builder:** drag modular pieces from a content browser into the viewport, move them with the gizmo on a snap grid, group them, save your own prefabs into folders, and export single pieces or whole assemblies.
- **Props and streets** (traffic, lamps, benches and more).
- **Walk and fly modes** to check scale and interiors.
- **Destruction physics:** blast buildings, with chunks, rubble, collapse and settling, to test how they break.
- **Export as FBX** with one material and a colour atlas, collision shapes that follow the real form, and ZIP bundles.

## Unreal and Unity helpers

- `TerrainToolStudio/desktop/plugin/` — Python Unreal plugin; `TerrainToolStudio/desktop/plugin_native/` — native C++ plugin (written, not yet fully built and tested; see `TerrainToolStudio/docs/UNREAL_PLUGIN.md`).
- `unity/Editor/` and `TerrainToolStudio/unity/` — Unity editor scripts for importing exported heightmaps, paint, foliage and buildings (menu **ER2** in an Easy Red 2 SDK project, Unity 2022.3). These have not been compiled against a real SDK project.

## Build it yourself

```
cd TerrainToolStudio
python build.py                 # generates the editor pages into desktop/app (needs Python 3)
cd desktop
npm install
npm start                       # run it
npm run dist                    # make an installer for your system
node ../tests/run_tests.js      # test suite (needs Playwright with Chromium)
```

The GitHub workflow `.github/workflows/release-studio.yml` builds the Windows, Mac and Linux installers on every push to the working branch.

## Documentation

All in `TerrainToolStudio/`:

- `README.md`: install and layout
- `docs/HANDOFF.md`: current state, history and open issues
- `docs/ARCHITECTURE.md`: how the code is organised
- `docs/UNREAL_PLUGIN.md`: the Unreal plugins
- `docs/RELEASES.md`: releases, updates and signing
- `TESTING_TODO.md`: things still to check by hand

## Known limits

- Nothing has been tested inside Easy Red 2, Operation: Harsh Doorstop, Squad or a real Unreal/Unity project yet.
- Easy Red 2 prop IDs and spawn API are unknown: exported Lua uses `REPLACE_ME_*` IDs and stub spawn functions.
- Buildings are block-out models; map exported names to real prefabs in your game or SDK.
- Large foliage counts and very detailed library buildings may hurt in-game performance (untested).
- The destruction physics is an approximation; occasional chunks can still jam or hang in piles.

## Old single-file page

`er2-terrain-tool.html` is the original browser-only Easy Red 2 terrain tool (`index.html` redirects to it for GitHub Pages). It is kept as it was; the desktop program above is the maintained version.
