# Architecture notes

## Build pipeline
- `build.py` runs the `src/build_*.py` scripts and the patch scripts (`patch_*.py`), which assemble the editions' HTML from a base file plus patches, then `src/studio/build_studio.py` builds the Studio pages (`index`, `maker`, editions) into `desktop/app/`.
- Source of truth for the Building Maker is `src/studio/maker.html` + `maker.js` + `physics.js` + `glview.js` + `dock.js`; the terrain editions' editor frame is `shell.js/css` + `dock.js`. Never edit `desktop/app/*.html` by hand; they are generated (but committed).

## Building Maker
**Procedural generator**: `maker.js` `makeBuilding(P)`.
- `STYLES` table per style (windows, roof type, overhang, balcony, stairs, porch, chimney, shapes).
- Volumes (`vols`, with a `front` volume), `cores` (switchback stair core for the front volume) and a **stair hall** for other floors (`hall`), `ops` (openings), `slab` and `slabHoles` (holes cut for stairs), `thr` (entrance threshold height).
- Roofs: `gable`, `hip`, `pyr`, `mono` solids. `put(shape,x,y,z,len,depth,height,colour,opts)` appends a piece. Piece kinds: `wall`, `slab`, `roof`, `col`, `rubble`, and detail kinds.

**Custom / interior buildings**: `maker.html` `cusExample(kind)` builds plans for the 16 interior themes (`THEMES`, `RTYPES`): rooms placed in 0.5 m cells (`CG`), openings `{t,x,y}` (`DOORT` = walkable door types; windows are `win`, `big`, `glass`), stairs `{kind:'U'|'S'|'L'|'H',x,y,dir}`. `makeCustom` turns a plan into pieces (`stairGeom`, `stairXf`, `customHoles`).
- Themes using the `corr({...})` helper: hospital, school, hotel, office, prison, laboratory. Others are hand-authored.
- Rule learned the hard way: furniture, ribs, pillars and glass "walls" must stay clear of doors and stairs (guards in the per-room loop).

**Walk mode**: `walkBuild` builds a collision grid from pieces that have `collide` (glass always, doors unless open > 0.6); `walkPush/walkGround/walkCeil`; player radius 0.3, step height 0.45, head 1.8. Boxes whose top is within a step of the feet are steppable.

**Reachability test**: BFS over (x,y,z) using the walk functions, union of grid sizes 0.3/0.22/0.12, doors forced open, bounding box, loop-based max/min. Lives in `tests/run_tests.js` (suite `maker walkable interiors`) and `tools/dev/reach.js`.

## Furnishing (`src/studio/furnish.js`, `FURNISH`)
`FURNISH.rooms(pieces)` finds floor levels (flat pieces), rasterises walls on a 0.2 m grid just under each floor's ceiling and at knee height (a cell solid high but free low is a doorway), flood-fills rooms and marks cells within about 1 m of a door as keep-clear. `types` names rooms (hall, bath, kitchen, bedroom, living; office/store for office styles). `place` puts each room's list against the room box sides only where the wall behind is solid both low and at the piece's height (so tall pieces avoid windows, nothing covers a door), with a clear strip in front. `run(it,opt)` first removes pieces with `auto:'furnish'`. Your own pieces (`studioMyFurniture`) get `swap:<mesh path>`; `fbxOf` leaves them out and the export writes `Gameplay/<name>_props.csv` for the Unreal import script.

## Physics (`src/studio/physics.js`, `PHYS.create(pieces, opts)`)
Pipeline inside `create`:
1. **Cut** big boxes into cells (default 1.8 m). Roof solids (`gable/hip/pyr/mono` ≥ 3 m) become **shells** via `roofShell`: each slope is a thin slab (0.24 m), cut on a 2.2 m plan grid; gable ends are thin plates. Panels carry `rf` data (slope id, normal, mass) and are light (480 kg/m³).
2. One **body** per structural/loose piece; details (frames, trim, glass) ride on the nearest body.
3. **Welds** between touching bodies (`nb`), storeys (`tier`), and a stress model: `stressOf` (per storey strength / load; `capScale` makes the weakest storey equal the "Structure strength" slider).
4. `updateCarry`: what is really supported. Slabs: wall/column under them or a short cantilever chain (2 cells). Roof panels: Dijkstra over neighbours, cost 1 along the slope or across the ridge, 2 sideways, max 3. Walls: need something under them (`holds`: overlap in plan, top near bottom, itself carrying) or hang from neighbours for two pieces (`held`). `gf` = unsupported from the start, stays until damaged.
5. `settleStress` (every 0.25 s while dirty): cut off from ground, crushed storeys (ratio < 1), unsupported slabs/roofs (`hang`), overhangs, unsupported walls. Failing groups are scheduled in `sim.pend` (spreading outward, upper floors after lower ones), then `groupChunks` + `chunkify` turn them into rigid compound bodies. Roof panels are chunked separately in 4.6 m bins.
6. Chunks tip and slump, then `splitChunk`/`shed` on hard impacts; walls crumble into bricks (`brickify`), concrete shows rebar; `frag`/`fragNow` fracture on impact into Voronoi convex cells (with hulls). Timber (`timber()`: roof panels) gets its Voronoi seeds squeezed along the longest side, so it breaks into long splinters; every fracture of more than 0.3 m³ puffs out dust in the material's colour.
7. Collision: boxes, balls, compound `sub` boxes, **convex hulls** (`hullOf`, `hullTest` SAT on face normals). Contacts solved by sequential impulses with friction `sqrt(muA*muB)` from `MU` per kind (rubble and bricks grip, rebar and glass slide, ground 0.8).
8. Tools: explode, collapse (one side of the ground floor), quake, wrecking ball, dropped objects. `explode` works outwards from the charge; `shielding()` cuts the blast on a part by 0.3 for each standing wall, column or floor (0.6 for a roof panel) the line from the charge crosses through its thin side (`segBox`), down to 0.15. A wall the charge sits in, or one the blast has already broken, does not shield.
9. **Broad phase**: moving parts go in a 3 m hash grid (`hash`), standing parts in `shash` (rebuilt when 10% of them have come loose). A part spanning more than 24 cells (`BIGC`: a fallen floor, a storey chunk) stays out of the grid and goes in the `big` list: it checks the standing and resting parts itself, and moving parts check the `big` list. Who is awake (`b.aw`) is fixed at the start of the pair loop, so a part woken by an earlier pair is still found by the awake parts touching it.
10. **Waking and rest**: a resting part is only woken by something with enough momentum (`wakes`: more than 0.35 of its own mass times speed, or any tool). Slow parts in contact are damped (velocity 2.2/s, spin 4.5/s) so piles settle instead of jittering.
11. **Crushing**: a heavy loose part (≥ 3 t and ≥ 6× the other) pressing down hard on a light loose part fractures it (`frag`, over 150 kg) or squeezes it out sideways (no contact with that part for 2 s). Counted in `sim.nCrush`.
12. **Hinges** (`hingeUp`, `addHinge`): when a floor comes loose while still sitting on one straight line of walls or columns, it swings about that line (bilateral solver rows `c.jt`, `c.b3`) until it has turned 60°, 4 s have passed, a support goes, or the hinge tears (force over 2.5× its weight). At most 24 at once.
13. **Effects** (`sim.dust`, at most `sim.pmax` = 340 alive): kinds `flash`, `fire`, `smoke`, `dust`, `chip`, `spark`. `blastFx` (explosions), `jets` (dust blown out from under a landing floor), `dustRing`, `chips` (at most 150, in the colour of what broke), `plume` (Smoke and fire on). They use their own random numbers (`frand`), never `Math.random`, so turning effects off or the budget being full never changes the physics (a test checks this).

Debug hooks: `sim.supportInfo()` returns unsupported slabs/roofs and the support map; `PHYS.roofShell` is exported for testing; `sim.pairCheck = true` makes the next step compare the broad phase against every overlapping pair (result in `sim.pairCheck`); `sim.pmax = 0` turns effects off; `sim.addHinge(X, p1, p2, supports)`.

## Rendering
`projectOne` in `maker.html` projects pieces to polygons with simple sun shading; the WebGL2 viewport is in `glview.js`. Effects are drawn by `drawParts` in the software view only (the GPU view is off while physics runs): soft billboards sorted far to near, depth-tested against the z-buffer with a soft edge, shaped by a 64×64 noise texture (`PNOISE`), fire with a hot core; flash and sparks add light, the rest blend over (`pmix`). For `mesh` pieces the outward direction of each face is judged from the middle of the mesh's corners (the box centre lies on the surface of thin slanted slabs).

## Tests (`tests/run_tests.js`)
Playwright + Chromium (SwiftShader). Suites: pages, styles and rendering, interiors, exports, walkable interiors, physics (4 styles collapse, idle stability, no NaN, floaters, hulls), walk and camera, terrain tool. `seed()` makes `Math.random` deterministic.


## Modular kit builder (`maker.html`, search for `kitAsmItem` and `KIT`)

In kit mode `build()` makes the generated parts with `makeKit` and puts an editable assembly item first (`kitAsm:true`). The assembly's pieces, undo stacks and a group counter live in the global `KIT` because the item list is rebuilt from the settings on every change; `touch()` calls `kitSync`, which copies the item's pieces and undo stacks back and saves `studioKitAsm`. Pieces may carry `g` (group id): selection code goes through `grpOf`. The content browser (`#kitDock`, `kdRender`, `kdTile`) reads the parts from `items` and the prefab library from `localStorage['studioKitLib']`. Drag and drop uses plain HTML5 drag events on `#stage`, and `planeAt(e,C,0)` for the ground point. Exports reuse `exportAllRun` with a list of items.

## Sites and library buildings (`src/sites.js`, `src/patch_sites.py`)

`build.py` runs `patch_sites.py` after the biome patch. It injects `sites.js` before the military bases block and patches `emptyFeatures`/`upgrade` (`features.libs`), `change()` (calls `adoptLibs()`), `setTool` (re-reads the library), `buildingKit` (dispatches `t.custom` to `customKit` and `t.site` to `siteKit`), the wall pieces (dam walls) and the tool panel (`fsite`). `SITES[kind].gen(S)` receives helpers `B` (building), `M` (main building, may be a library building), `Rd` (road), `Wl` (wall) in the site's local frame; roads must be added before buildings because a new road clears buildings in its way. The Building Maker side is `bakeForTerrain` in `maker.html`. `src/sites_art.js` is appended after `sites.js`: it adds the detailed site part types (`siteArt`, tried first by `siteKit`) and the current `gen` layouts. `BUILD[type].flat` (markings, hard standing) and `.soft` (trees, lamps, vehicles) keep parts out of damage and the walk-into checks.

## Editor frame and docking (`src/studio/dock.js`)
`Dock.create(host,opt)` owns a layout tree and moves the registered panel elements into it (they are moved, never recreated, so their event handlers and ids stay). `render()` rebuilds the split/tab DOM, parks closed panels in a hidden `.dk-park`, saves to localStorage and fires a window `resize` so canvases refit. Tree edits (`apply` on drop, `hide`, `show`) are followed by `tidy`, which removes empty stacks, collapses single-child splits and merges nested splits of the same direction. `askText()` (also from `dock.js`) is the in-page replacement for `prompt()`, which Electron does not support.

## Studio kit, tab host and desktop bridge
- `src/studio/studio.js` (global `Studio`) is shared by every page. A page calls `Studio.init({page, hooks})`. The hooks used are title, dirty, save/saveAs/open, openFile, template, wizard, palette, go, home, command and help. The kit draws menus from commands (`Studio.menuSource`), owns Ctrl+K, Preferences, progress, Problems, recent projects and the wizard. Every new command should be a command object (label, icon, key, run), so it shows in menus and search and can be rebound.
- `src/studio/index.html` is the tab host and start screen; each tool runs in an iframe. When hosted (`.st-hosted`), a tool hides its own logo, search and gear and posts `state`/`key`/`recent` to the host. The host forwards Preferences and search to the tab in front.
- `desktop/preload.js` exposes `window.studioDesk` through `contextBridge`, in the main page and every iframe (`nodeIntegrationInSubFrames`; the pages still get no Node). The calls are saveFile, openFile, readFile (project and picture files only), addRecent, setZoom, setSettings, chooseFolder, progress, checkUpdates, pluginInfo, installPlugin and onCommand.
- Menu items in `main.js` send `studio-command` (id, arg) to the main page; the host handles or forwards them.
- Updates come through `electron-updater`, using the generic provider pointed at the `studio-latest` release (see `RELEASES.md`).

## Street details (`src/details.js`, `src/patch_details.py`)
`DET` is an IIFE injected before the building kits block of the terrain page.
- **Shapes:** `SHAPES` lists the extra solids (`wheel`, `rod`, `wedge`, `cab`, `bevel`, `taper`, `tri`). `shapeOf(shape)` returns `{v,f}` one unit in size with the base at 0, as the box does: x is the length, y the height, z the depth, and faces wind anticlockwise from outside. `prism()` shades them from their Newell normals. The page's `solid()` and `prism()` delegate to `DET` for these shapes and for `ball`, and the 3D view has one instanced batch per shape. The Building Maker copies `solid()`, so that hook checks `typeof DET` first.
- **Assets:** `ASSETS[name](add,o,rng)` adds parts in the item's own frame, with z up:
  - for street furniture, x points to the road; for vehicles, x is the driving direction;
  - `o` carries the theme, detail level, wear and variant;
  - `build()` bakes and caches `{label,parts,wires,vehicle,box,height}`, and the footprint box counts only parts below 2.2 m, so a lamp's arm over the road does not block it.
- **Themes:** `THEMES[k]` lists which asset kinds and palettes a theme uses. `themeOf(area)` votes using `CITY_THEME`, `STYLE_THEME` and `TYPE_THEME`.
- **Layout:** `lay(out)` runs at the end of `pieces()`, which is cached, so it runs once per change.
  - It builds a grid over all detail areas. Obstacles grow by half a cell and roads by 0.15 of a cell; details mark only their own cells.
  - It samples roads with `spline(pts,2)`.
  - `put(asset,variant,x,y,yaw,mode)` tests the footprint against the grid. Mode 0 is off the road, 1 on the road, 2 either. A failed test is counted in `why`.
  - Each kind uses its own stream `rr(c)`, seeded from the area seed and the road index.
  - Parts become pieces with `det:1` and wires with `det:2`. `items` keeps `{mesh,x,y,z,yaw,pitch}` for the exports.
- **Exports:**
  - `DET.unreal(add)` registers one library entry per baked kind and one placement row per item;
  - `unrealMeshes` skips `det` pieces;
  - the 2D map skips detail parts smaller than a pixel.
- **UI:** `DET.panel(kit,live,rows)` serves both the selected area (`sel.type==='details'`) and the `fdetail` tool. The `controls()` sliders call `apply`, which runs `change()`. Note that `change()` is asynchronous (it waits for `busy()`), so code that selects a new area does it inside the `change` callback.

### Building Maker notes (2026-12-08)
- Physics sleep: a body only sleeps if it had a contact in the last 0.15 s (`b.tc`, set from the contact list each step). `gf`/`gfr`/`nb0`/`touch0` mark parts that hung or leaned at the start; `settleStress` drops them once what held them is gone.
- `#phWith` is the one destroy list; hidden `#phTool`/`#phObj` are driven from it by `phWith()`.
- Walk mode keyboard: `Studio.grabKeys(on)` posts `{t:'grab'}` to the tab host, which then ignores Ctrl+W / close-tab for that tab.
- Export: `mergeBoxes` (cm) joins stair steps into one sloped 8-point hull per flight; `MATMODES.three` gives 2 building colours + glass; `UE_PY` sets `CTF_USE_SIMPLE_AS_COMPLEX`.
- `makeBuilding.doorways` lists interior doorways; a post-pass cuts thin partitions in front of them.
- `src/patch_options.py` (after `patch_gizmo.py`): garden range (`gardenOf`, `villageGarden`), `handMoved(b)`, site areas (`placeSiteArea` in `sites.js`), `mapContext`/`mapMenu` right-click menu on the map.
- Plan editor: `TOOLHELP`, `drawBarSync` (grouped Draw row driving hidden `[data-t]` buttons), `cusPickAt`, `gizFrame`/`gizHit`/`gizDraw`, `selRotate`, `opLock`, `cusEraseAt(raw,dry)`, `cusCtx`.

## Terrain patches added on 2026-12-08 (run in this order after patch_damage.py)
- `patch_presets.py`: `presetTarget()` and a `Studio.presets` row in `showFields` (villages, sites, buildings, towns, road plots).
- `patch_infra.py`: railway path kind and `railPieces`; power line wall kind, `powerPieces`, `powerNetwork`; harbour wall and breakwater wall kinds (`LINE_ONLY`); pier bridge style. Car parks live in `details.js` (`parkLot`, `addLot`).
- `patch_gameplay.py`: marker zone shapes, capture order and line of play, main bases, `gameplayChecks`, `gameplayJSON` (written by `markerFiles`).
- Shared Studio kit (`studio.js`): `keySheet` (? / F1), `tour`, `presets` with export/import commands.
- `patch_atlas.py`: `FBX_ATLAS` / `atlasNew()` in the shared FBX writer: one material with a palette texture, colour UVs on channel 0, world UVs on channel 1. The palette is fixed (4096 colours, `atlasRGB` / `atlasCanvas` / `atlasPNGBytes`), so every export shares one texture and one material.
- `patch_materials.py` (after `patch_perf.py`): the terrain level's meshes are written with the atlas, the PNG goes in the zip once, and build_level.py's `setup_atlas` makes `M_TT_AtlasMaster`.
- `patch_swaps.py` (after `patch_pluginhooks.py`): things in the Unreal level that differ only in colour share one mesh. `swapSlots(parts, ways)` turns the parts whose colour changes between copies into material slots `M_TT_rrggbb_S<k>` (parts that change together share a slot); `addAll(name, make, list, most)` in `unrealLevel` adds the mesh once with `swap` (slot names) and `slots` (their FBX material index), and gives each row a 10th value, the colour (`rrggbb`) of every slot for that copy. Used for container stacks (one `SM_TT_Container`, a row per level), street details (`DET.unreal(add, addAll)` groups copies by shape), buildings with an own mesh of exactly the same shape, and walls/rocks/blocks (one mesh per kind). The FBX writer's `KEY(p)` gives a slotted part its own material beside the atlas. build_level.py: `colour_slots`, `colour_instance` (MI_TT_rrggbb from M_TT_Master on demand), `paint` per actor, a foliage type per colouring with `override_materials`. Paste files set `OverrideMaterials(i)` from the materials in `Colours/SM_TT_Colours.fbx`.
- `patch_dams.py` + `dams.js`: the Dam tool (dams are walls with a `style`), `damPlan` / `damPieces` (swept closed meshes via `DMESH`, with convex hulls exported as UCX), height set by moving the mouse after the line is drawn; no water is built.
- `gameplay_setup.py`: Unreal editor script written beside gameplay.json (embedded by `patch_gameplay.py`); tested against `tests/mock_unreal/unreal.py`.

## Big terrain maps (`src/patch_perf.py`, last patch)
Every terrain edit rebuilds the whole map (`refresh`). Three changes keep that fast without changing the result: road junction search uses a 16 m grid of earlier roads' points (`ROADGRID`, same tie-break as before); `each()` (the circle walk under brushes and splines) tests squared distance before any square root and skips rows outside the circle; two-number `Math.hypot` calls become `hyp(a,b)` (a plain square root; three-number and spread calls are left alone); the river shaper skips cells that are already nearer than a segment could make them, before reading the wobble noise. Checked on a heavy map (93 roads, 60 walls, about 6k pieces, 15k plants): same heights, pieces and plants as before, a rebuild 4.1-4.5 s down to 0.42-0.5 s.
## Collision for the engines
- Building Maker: `colKeep` / `collisionParts` / `mergeBoxes` make the collision solids; layout `game` (default) writes them as a separate `<Name>_Col` mesh that unreal_import.py sets as the Complex Collision Mesh (complex as simple). Layouts compiled / single / raw still write UCX_ shapes. `collisionCheck` compares collision with the visible pieces by ray casting.
- Terrain level: `src/patch_collision.py` marks library items `collision:'complex'` (bridges, dams: own triangles) or `'mesh'` (library buildings with `_Col`); `setup_collision()` in build_level.py applies it and writes collision_report.csv.

## Terrain editor additions (2026-12-10)
- `patch_*.py` scripts assert the text they replace. When you change source text a patch matches (the `zip()` body broke `patch_sites.py` once), update or delete the patch. Always read the build output and exit status.
- Height boost: slider `#vert` runs 0 to 10; `vboost()` maps it to 0..1 below 5 and 1..6 above. `vscale()` = `vboost()*maxH()/mapM()`.
- Create terrain / size readout live in `shell.js` (`createTerrain`, `sizeTags`, `labelSize`). `shell.js` is in the terrain page's scope, so expose anything the tests need through `Studio.content`.
- Big maps: `CITY_LIMIT` 30000 with thinning, `MAXPLANTS` 400000, site cap 60000, `placeSiteArea` tiles copies, `rotateSite` turns a placed site, big cities smooth the ground (`flat`, `reachCap`).
- Exports: `zip()` deflates; `landscapePack()` in `ohd_export.js` writes `.r16` only up to 2017.
- Walk mode: `F.placing` shows the figure on the cursor (`figPlacing`, `renderFigure`); a click starts walking.
- Building Maker: `makeBuilding.joins` records wing doorways; `rooms()` forces the neighbouring corridor to meet them.
- Level export colours: `patch_palette.py` snaps colours to `LEVEL_COLOURS` (10) in `fbx()` and `swapSlots()`. `fbx` guards with `typeof LEVEL_PAL` because the Building Maker page shares the function without the palette.
