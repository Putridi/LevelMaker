# Test list for the PC (nothing below has been run in Unreal yet)

Branch: `terrain-tool-studio-gr120u`. Tick items off as you go and write what you see next to anything that fails.
For any failure copy the red lines from the build window or the Output Log (filter on `LogPython`).

## 0zz. Latest session (2026-12-10): terrain editor (PC checks)
- Create terrain... opens a window with size, resolution and height; the new landscape appears at the size you chose.
- After importing a heightmap, click the size label (bottom left of the viewport) and set the real size and height of white. Check the land looks right.
- 3D height boost slider: 0 flat, 5 true, 10 six times; 5 should match what Unreal shows.
- Walk: click Walk, move the figure, click to start walking; Esc cancels.
- Foliage: density, clustering and size variation sliders under Spawn from layers.
- Big map (10 km or more): draw a large city and a large site area; check they fill and the speed is acceptable; fly mode shows no white blocks.
- Turn a placed site (selected panel) and check the whole site rotates.
- (Done by the user, works) Rebuild the native plugin. In the Level tab press 1 Foliage, then 2 Buildings, then 3 Details on a big map: each should import only its own meshes, the PC should stay responsive, and running a batch again should replace only that batch.
- Re-export the level and count materials in the Content Browser: about 10 `M_TT_...` colour materials plus the atlas and master, not hundreds. Check the colours still look right (everything is rounded to ten shared colours).
- Export a big landscape pack: size should be far below the old 450 MB; import it into Unreal and check memory.

## 0. Get the latest build
- [ ] Install the newest installer from the `studio-latest` pre-release (or `python build.py` in `TerrainToolStudio`).
- [ ] Studio > Install Unreal plugin... and pick `F:\OHDcoreModKit\HDEngine`. Restart Unreal.
- [ ] Open Studio > Unreal / SDK setup guide and check it matches what you see (note anything wrong).

## 0. Engine-wide install (UE 5.8)
- [ ] Delete any `Plugins\TerrainToolStudio*` folders in the test project. Run `BUILD_NATIVE.bat`, choose E. If the engine is in Program Files, Windows asks for administrator rights and a second window carries on.
- [ ] It ends with INSTALLED into `<engine>\Engine\Plugins\Marketplace\TerrainToolStudioNative`.
- [ ] Open the test project AND a brand-new project: both show the Terrain Tool toolbar button and Tools > Terrain Tool Studio entries, with no ticking in Edit > Plugins.
- [ ] Output Log shows "Terrain Tool Studio: menu added." once (not twice).
- [ ] Desktop app: Unreal > Install native Unreal plugin... > Into the engine does the same.

## 0x. Content Browser (one browser, folders, drag to move)
1. Building Maker, "Modular kit": the Content Browser shows Engine / Kit parts with pictures; the kit buttons sit above it. Save as prefab, then find it under Content / Prefabs.
2. Right-click empty space: New folder, Paste. Right-click a prefab or building: Copy, Duplicate, Move, Rename, Delete.
3. Open two Content Browsers (Window menu) and drag an asset from one folder to a folder in the other.
4. Terrain page, File menu: save a heightmap, a colour map and a map preset to the content browser, then double-click the heightmap and the preset to use them.
5. Terrain page 3D view: Walk button (Alt+W), WASD to walk, Alt+W to leave. Game view (G) hides splines and nodes.

## 0y. Reusing meshes in a second map (needs the C++ plugin rebuilt)
1. Export map 1 as an Unreal kit, "Import and place everything" in a project. Export map 2 with the same cars and containers and do the same into the same folders.
2. Expect the status line to say how many meshes were reused, only new meshes in the Content Browser, and everything placed.
3. Change a building's shape, export again: it should arrive as `<name>_<six letters>` and the old mesh stays.
4. In the Details page, move "All vehicles" to 0 and check no cars, traffic or wrecks appear.

## 0z. Latest session (2026-12-09): Content Browser, one menu bar, import crash
- [ ] Reinstall the newest exe. Run `BUILD_NATIVE.bat "F:\UE_5.8"` (or Help > Build the native Unreal plugin). Tell me if it prints compile errors.
- [ ] Import assets tab in UE 5.8 (kit folder 'Swappable level'): does it finish without crashing? If it crashes, send the end of `Saved/Logs/<project>.log` (look for lines starting `TerrainToolStudio import:`) and the newest folder in `Saved/Crashes`.
- [ ] After the import: containers share one mesh and each stack shows its own colours; cars and walls show their own colours; trees and plants are in the level (foliage); no grey blocks.
- [ ] Building Maker: select a variant, press Save building, name it. Open the terrain tool (any edition): Ctrl+Space shows it under Buildings, drag it onto the map. Right-click the tile: Open in the Building Maker to edit, Rename, Duplicate, Save to a file, Delete.
- [ ] Save building in the Maker again after an edit: the same Content Browser entry updates (a terrain tool tab that is open shows the change).
- [ ] Windows: only one menu bar is showing (the program's own File / Edit / View...). Alt does not bring a second one back. Ctrl+O, Ctrl+S, Ctrl+R, F11 still work. The Help menu has Install the Unreal plugin, Build the native Unreal plugin, Remove the Unreal plugins, Check for updates and About.
- [ ] If "File > Open" ever does nothing again, say which menu bar and which tab you were on.

## 0a. Collision (new, UE 5.8)
- [ ] Building Maker: destroy a building, keep it, Export FBX pack with Mesh layout "One mesh + collision mesh". Run unreal_import.py. Output Log shows "Collision check" lines and "0 need a look"; collision_report.csv is in the pack folder.
- [ ] Open the building's Static Mesh: Collision Complexity = Use Complex Collision As Simple, Complex Collision Mesh = <Name>_Col. Show > Complex Collision matches the building (door and window gaps open).
- [ ] Walk round and through the ruin with a character: no getting caught on nothing; small loose bits may be walk-through (Debris collision setting).
- [ ] Shoot / line trace through a window and a doorway: they pass; walls and floors block.
- [ ] Same with a Nanite-enabled import: collision still follows the _Col mesh.
- [ ] Terrain tool: a dam and a bridge in the swappable level (build_level.py): walk under a bridge arch and between buttresses; the end dialog shows "Meshes whose collision needs a look: 0".
- [ ] A Building Maker building sent to the terrain library again (so it carries its collision mesh), placed and built with build_level.py: its collision follows the building.

## 0b. Terrain multi-pick (no Unreal needed)
- [ ] Select tool: drag a box over a village; drag one house and all move; W/E gizmo moves and turns the group.
- [ ] Shift-click adds and removes; Delete removes all; Ctrl+D copies; right-click a picked house shows the group menu.
- [ ] Drag a single house near a road: it lines up with the road edge; near another house it slides against it. Alt stops the snapping.

## 0c. History lists
- [ ] Terrain: place a few things, Edit > History… (or Ctrl+H) names each step; click an old one, then a ↷ one.
- [ ] Building Maker: History button beside Undo / Redo; plan editor: Redo and History buttons, Ctrl+Y.

## 0d. Layout to terrain, damage brush
- [ ] Plan editor Layout tab: Send to terrain…, name it, then place it in the terrain tool from the library.
- [ ] Terrain Build tools > Damage brush: brush across a village, Shift-brush to repair, export and check ruins in Unreal.

## 0e. Furnish every room (Building Maker)
- [ ] Set Inside to Hollow, right-click > Furnish every room…, look through each floor in walk mode: nothing blocks doors or stairs, nothing tall stands in front of windows.
- [ ] Move and delete some furnished pieces; press Furnish again and check only furnished pieces are replaced.
- [ ] Add your own piece with a real mesh path (e.g. /Game/Props/SM_Crate), export, run the Unreal import script and check the meshes appear where the grey boxes were.
- [ ] Check the exported FBX has only three furniture materials.

## 0f. Shortcuts sheet, tour, presets
- [ ] Press ? in the terrain tool and the Building Maker; try Print.
- [ ] Clear the app data (or a fresh install) and check the terrain tour appears once and points at the right parts.
- [ ] Save a village preset, close the program, open it again and use the preset on a new map. Export presets to a file and import them on another PC.

## 0g. Car parks, railways, power lines, harbours, piers, gameplay, roof and facade
- [ ] Street details > A car park with marked bays: draw one next to a road, check it in 3D and in Unreal (slab, lines, cars, lamps).
- [ ] Road / track > Railway across hills: the grade should stay gentle; add a bridge where it crosses a river.
- [ ] Wall / fence > Power line, then Run power to every village and site on a preset map; check poles never stand in a road.
- [ ] Harbour wall and Breakwater along a coast; a Pier from the shore out into the water.
- [ ] Planning: give objectives a capture order and box zones, add main bases, read Gameplay checks; export and open gameplay.json.
- [ ] Building Maker > Roof and facade…: change roof, colours and windows; save a building style preset and use it after a restart.
- [ ] Building Maker export with Materials = One material with a colour atlas: run unreal_import.py and check every building uses M_TT_AtlasMaster and the colours look right (no bleeding between squares).
- [ ] Terrain tool level export: run build_level.py and check walls, rocks, bridges, details and library buildings all use M_TT_AtlasMaster (one material, one texture T_TT_Atlas) and look the same colours as in the Studio.
- [ ] Import two packs exported on different days into one project: both should share the same T_TT_Atlas and M_TT_AtlasMaster.

## 1. Studio app (no Unreal needed)
- [ ] Walk mode in the Building Maker is smooth on a preset (was ~2 fps; fix is a pixel budget).
- [ ] Lit preview and fly mode still feel fine (lit-preview lag was never benchmarked).
- [ ] Main menu button / `?` help button appear in every tool; the setup guide opens.
- [ ] Squad SDK and Unreal Engine 4/5 are separate cards on the main menu; Squad export names say `_Squad_`.
- [ ] New presets (37 templates, new room types, 7 themes) look right.

## 1b. Start screen, tabs and the desktop program (Windows)
- [ ] The installer runs; the program opens on the start screen (Continue / Recent / Tools / Templates).
- [ ] Open two tools: they are tabs; Ctrl+Tab switches, Ctrl+W closes, a tab with unsaved work asks first.
- [ ] Close and reopen the program: the tabs come back (Preferences > start-up "Continue").
- [ ] Save a Building Maker project, then double-click the `.ttsproj` file in Explorer: it opens in the program (also with the program already open).
- [ ] File > Open recent, and right-click the taskbar icon: the project is listed.
- [ ] Ctrl+K search finds commands in every tool; shortcuts can be changed in Preferences > Keyboard.
- [ ] Preferences > export folder with "do not ask": exports land there; a second export is called "(2)".
- [ ] Export > Export to Unreal… (guided): the check, export and import steps make sense for Unreal, OHD and Squad.
- [ ] Problems panel (Building Maker): warnings click through to the building; "Check walking" finishes.
- [ ] Auto-update: install one build from `studio-latest`, push a change, wait for the new build, start the program: after a short while it asks to restart, and the new version number shows in Help > About.
- [ ] Windows SmartScreen warns (not signed yet); "More info > Run anyway" works.

## 2. Export
- [ ] Set "Unreal content folder (inside your mod)" to `/Game/<Mod>/Maps/Environment`, then Export > Save landscape pack.
- [ ] The zip has: heightmap, import_settings.txt, albedo.png, layers/ (`*.png`, `*.r8`, layers.json with colors + independent), foliage_instances.json, foliage_meshes/, content_folder.txt, and (OHD/Squad editions only) sdk.txt.
- [ ] layers/Roads.png, Buildings.png and FoliageRemover.png line up with the map (roads, building footprints, margin).
- [ ] Make a map with a road + building + field with trees, then check those layers exist.

## 2b. Building geometry cleanup (Remove hidden faces checkbox in the Building Maker)
- [ ] Export a building pack with the box ticked, import one into Blender: overlapping and buried faces are gone, walls are single sheets, nothing is missing or inside-out.
- [ ] Compare with the box unticked (should look identical from outside and inside; the ground-floor underside is removed on purpose).
- [ ] In Unreal the collision (UCX hulls) is unchanged and the building still has the same materials and colours.
- [ ] Look for cracks or flickering where walls meet slabs (faces that would split into several pieces are kept whole, so a hidden strip may remain).
- [ ] The toast after export shows the triangle saving (about 25 to 40 percent on the test templates; houses about 15 percent).

## 2c. Destruction
- [ ] In the Building Maker, collapse a house with balconies, parapets and roof ledges: they now break into short lengths (about 2 m) instead of staying one long bar.
- [ ] Check the cut pieces have no visible seams before the collapse, and that the sim still runs at a good frame rate.

## 2d. Destruction effects and speed (new, no Unreal needed)
- [ ] Building Maker > Destroy with > Artillery shell, click a wall: a white flash, a fireball that boils up and turns to dark smoke, sparks, and chips in the wall's colour that bounce and settle. Try it with Simulation > Smoke and fire on (smoke lasts longer) and off.
- [ ] Collapse a 5-storey block: floors coming down blow dust out sideways; light bits under a falling floor get crushed or squeezed out; a floor left sitting on one wall swings down about it before it falls.
- [ ] Frame rate during a big collapse on your PC (the effects only show in the software view; the GPU view switches off while physics runs). Note the fps at the worst moment.
- [ ] Particles hide behind walls (they are depth tested) and show against the sky.

## 3. Python plugin only (no compiling)
- [ ] A Terrain Tool menu appears beside Help (4.25). Entries: place foliage, paint albedo, paint layers, import FBX, open window.
- [ ] Import FBX: files land under `<content folder>/Meshes` and materials under `/Foliage`.
- [ ] Paint the landscape from albedo (blockout look): material created in `<content folder>/Paint`, applied to the landscape.
- [ ] Place foliage (no native plugin): TT_Foliage_<type> instanced actors; the 4.25 note shows in the log.
- [ ] Field trees (tree lines, orchards, vines): do they appear? (still unconfirmed) Check Outliner for TT_Foliage_* and plant counts in the log.
- [ ] Paste the block-out text into the viewport: blocks sit on the landscape (set landscape Location X/Y to -(map metres x 50), Z per import_settings.txt).
- [ ] The folder-outside-mod warning shows for OHD/Squad exports with the default folder, and NOT for Unreal/ER2 exports.

## 4. Native plugin build (Visual Studio, UE 4.25)
- [ ] Visual Studio has the "Game development with C++" workload; `HDEngine\Engine\Build\BatchFiles\RunUAT.bat` exists.
- [ ] Studio > Open native Unreal plugin folder, copy it somewhere writable, run `BUILD_NATIVE.bat "F:\OHDcoreModKit\HDEngine"`.
- [ ] Alternative if the bat fails: put the plugin in a project's `Plugins` folder, right-click the `.uproject` > Generate Visual Studio project files, open the `.sln`, build `Development Editor` / `Win64` (see the setup guide, section 2).
- [ ] Build succeeds. If not, send me the red lines (likely a small API fix per file: TerrainToolNative.cpp, TerrainToolPanel.cpp, TerrainToolStudioNative.cpp).
- [ ] Plugin copied to `HDEngine\Engine\Plugins\TerrainToolStudioNative`; Unreal restarts without a "missing modules" prompt.
- [ ] The Terrain Tool logo button appears in the toolbar (if not, the Window menu fallback / `unreal.TerrainToolNative.open_window()`).

## 5. Terrain Tool window (native plugin)
- [ ] Landscape layers tab: Browse albedo.png; layer rows show colour swatches; landscape dropdown lists the landscape(s); material picker works.
- [ ] Pick `MI_Landscape_Carentan`: the nine layers are found (Material Blend, Grass, WheatField, Buildings, Roads, Hedges, Mud, Foliage_Remover, Wetness).
- [ ] Guessed pairings are sensible (Wheat to WheatField, Asphalt/Gravel to Roads, Hedge to Hedges, Mud/Dirt/Sand to Mud, Grass to Grass, FoliageRemover to Foliage_Remover, unmatched to Material Blend). Wetness stays empty.
- [ ] "Show albedo on landscape (blockout look)" works.
- [ ] "Paint with the material layers" (exact layer maps): the landscape paints; layer infos are reused or created under the content folder; Save All keeps it.
- [ ] Same with "Paint from the albedo's colours" ticked: result close to the exact maps; hand-edit the albedo and check the edit shows.
- [ ] Buildings / Roads / Foliage_Remover layers paint from footprints; foliage stays off roads and buildings.
- [ ] Layers that were not matched are cleared, not left with old paint.
- [ ] A different landscape material (another map's) works and shows its own layers.
- [ ] Foliage tab: Browse foliage_instances.json; plant types and counts listed; empty slot = block-out mesh; a custom static mesh works.
- [ ] Accept: the Foliage tool (Foliage mode palette) contains the meshes and the plants appear as real instances, including field trees.
- [ ] Custom meshes from `Content/<Mod>/Maps/Environment/Foliage` swap correctly (scale looks right?).
- [ ] ? Help tab text and (?) hover tips are readable.

## 6. Known risks to watch
- [ ] 4.25 only: real Foliage-tool instances need the native plugin (otherwise actor fallback, with the log note).
- [ ] UE 4.26+ landscapes with Edit Layers may paint onto the wrong layer (not handled).
- [ ] Toolbar button location differs by Unreal version (4.25 / 4.26-5.1 / 5.2+): not verified.
- [ ] Never run in UE5 or the Squad SDK yet: build the native plugin once per engine version.
- [ ] FBX import compatibility: rewritten writer verified with assimp only; the engine-shape fallback covers failures.

## 7. Not done / ideas for later
- [ ] Preview weight maps / plant counts before painting, plus an Undo button.
- [ ] Mesh sets (several meshes per plant type, random pick), wind and cull defaults on foliage types.
- [ ] Place buildings from the plugin (Building Maker export) in one click.
- [ ] Re-sync after changing the map without disturbing hand-placed actors.
- [ ] Edit Layers support for 4.26+.
- [ ] Shared-wall merging, graph-to-level generator, incremental 3D rebuild, WebGL renderer, Unity script test, Windows/Mac installer verification, installer-page folder picker.

## 8. Building Maker viewport, export menu and UI (check on the PC)
- [ ] Orbit view: wheel zooms to the cursor, middle-drag pans, F frames the building, right-drag or WASD switches to the free camera.
- [ ] Walk mode on a big building or street at high resolution: smooth enough? (buffers are now reused and off-screen faces skipped.) Note the building and screen size if it is still slow.
- [ ] Walk mode feel: movement eases in and out, and resolution adapts to frame time (drops while a frame takes over 12 ms, recovers when fast). Check it feels smooth rather than floaty.
- [ ] Walk game feel: head bob while walking (smaller crouched or prone), view dip on landing, wider field of view while sprinting, smooth stair stepping.
- [ ] Walk extras: Q and R lean around corners (stops at walls), M mutes footsteps, jump works just after leaving a ledge and just before landing, the preset menu next to Walk changes eye height and speed.
- [ ] Export menu in Studio: grouped headings and short descriptions read clearly in every edition (ER2 shows "Buildings and walls").
- [ ] Building Maker header: Help menu holds Keyboard shortcuts and the Unreal / SDK setup guide.
- [ ] Terrain Tool 3D view: wheel zooms toward the cursor, hold right mouse and use WASD to glide (Q/E zoom), F frames the whole map.
- [ ] GPU viewport (Building Maker): orbit, fly and walk are drawn with WebGL2 (Direct3D 11 through ANGLE on Windows). Compare walk smoothness against before. Picking pieces by click, selection tint, light glow and the move/rotate gizmo must still work. Paint tool and physics use the old software renderer. To force software: run `localStorage.setItem('studioGL','0')` in the dev console.
- [ ] Physics floaters: after heavy destruction, parts that were left hanging in mid-air (chimney tops, loose roof pieces) should now drop. Report any that still float, with the building style.
- [ ] Walk mode after destruction: press Walk straight from physics mode (it ends physics and keeps the rubble); you should be able to walk over and around the debris, and the start point moves off rubble if it was on top of it.
- [ ] Collapse realism: thin plates (window frames, wall slabs) now tip over instead of balancing on their edge, heavy walls and roofs shatter more on impact, and dust plumes appear more often. Judge whether it looks right, and say which way to push it (more or less breakage, dust, spread).
- [ ] Collapse order and roofs: collapses now spread outwards from the damage and floors above follow the ones below (about 3 seconds instead of 1.5), and roofs that come loose break into panels. Judge whether it looks natural.
- [ ] Compiled FBX export (Building Maker, "Mesh" menu next to Export FBX pack): Compiled gives about five meshes (Shell, Floors, Roof, Glass, Details, Props) with merged collision boxes named per mesh (UCX_<mesh>_<group>_NNN); Single mesh is the old output; Raw pieces gives one mesh per piece for a 3D artist. Import the compiled one into Unreal and the SDK and check collision is picked up and nothing is missing.
- [ ] Intact look: warm sun and cool shade tint, dirt darkening at the foot of walls, earthy ground colour and a little per-piece colour variation (GPU view only for the wall-foot and tint effects).
- [ ] Balconies in physics: hit a building corner and check balconies away from the hit stay up. (Not reproduced in my headless tests; if it still happens, tell me the style and what tool and radius you used.)
- [ ] Run `node tests/run_tests.js` after `python build.py` (needs Playwright: `npm i playwright`, then `npx playwright install chromium` once). It checks every page, all building styles, GPU and software views, all three FBX modes, physics collapse stability, walk, camera and the 3D terrain controls. All 250 checks pass in the cloud build.
- [ ] Interiors pass: every procedural building style and all 16 interior themes can now be walked room to room, upstairs included (stair holes cut in the floors, flights you can step up, doors with headroom, entrance thresholds). Walk a few buildings up to the top floor and check nothing blocks you. The automated suite "maker walkable interiors" checks this with a flood-fill from the front door.
- [ ] Theme layouts: hospital, school, hotel, office, prison and laboratory are corridor plans with rooms on both sides and a stair hall; ship, sewer, bunker, subway, warehouse, factory, church, castle, cave and dungeon are hand-laid. Judge whether each reads like the real thing and tell me which ones feel wrong.
- [ ] Sites (new): in the terrain tool pick Build > Site, choose each kind (dock, quarry, timber yard, power plant, sewage works, hospital, radio mast), click the map, turn it with Rotation. Check it looks right in 3D, that the quarry pit digs (Ctrl+Z restores it), and that the Unreal / OHD export of a site imports with every part (containers, cranes, tanks, pylons).
- [ ] Dams (new): Wall tool > Dam wall, click across a valley; the top should stay level. Draw a lake behind it with the River/lake tool.
- [ ] Library buildings (new): in the Building Maker open or make a building (or a custom interior plan), then Export > Send to terrain library. In the terrain tool pick Building, choose "★ Name" in the Type list, place it. Try Village > style "Your buildings", and Site > Main building. Save the project, restart, and check it still opens.
- [ ] Airport and farm sites (new): place both from Build > Site. Check the runway markings, parked aircraft, hangars, and that the airport levels the ground (Ctrl+Z restores it).
- [ ] Import asset (new): in the Site or Building panel click "Import asset (.obj / .json)…" and pick an OBJ of a prop or building; type its longest side in metres. It becomes "★ Name" as a block-out. Also try Export library… then Import on another machine.
- [ ] Customising placed things (new): Site panel sliders Density, Position jitter, Damaged / destroyed, tick boxes for roads and fences; Village "Damaged buildings"; the "Damaged / ruined" slider on a selected building. Check the ruins look right and export to Unreal/OHD.
- [ ] Russian houses (new): Village tool > style "Russian village (timber houses)" in each edition; check the log house, painted clapboard house and log barn. In the Building Maker, pick Custom building > Edit plan > Example plan "Russian village house", then try Pitch, Overhang, Roof/Walls colour and Window frames; Send to terrain library and place it.
- [ ] Garage blocks (new): Build > Garages, click corners round a patch of ground, right-click. Check rows, door colours, lanes, perimeter wall in each edition; try Fill, Garages per row, Lane width, and Damaged.
- [ ] More presets (new): place the market, fuel station and school sites; make villages in the Soviet, Depot, Russian rural, European and American farm town styles and check the new kiosks, bus stops, boiler houses, water towers, pubs and windmills look sensible.
- [ ] Roofs in physics (new): Collapse it, and blasts near the eaves, on a few styles (European, British, Russian, Italian, Soviet). Roofs should sag and come down panel by panel and break where they land, not burst apart or jump. Tell me the style if a roof still pops.
- [ ] Keep or put back (new): after a physics run use Keep this result, Keep as a copy (a "_Destroyed" copy appears next to the original, which goes back to intact) and Put it back. After keeping, Selection > Restore the intact building brings the building back (Ctrl+Z undoes it).
- [ ] Lighter exports in Unreal (new): export a destroyed building with Materials "Merge close colours" and "Few materials", run the zip's unreal_import.py. Check the meshes import (normals and UVs are now indexed tables in the FBX), colours are right (MI_TT_ instances of M_TT_Master in /Game/BlockOut/Materials), each colour exists once, and LODs import without collision. Compare draw calls (stat scenerendering) and file size with an older export.
- [ ] Remove glass / remove doors (new): tick the boxes under Inside; every window should be an open hole and every doorway open, in walk mode and in the export.
- [ ] Plan editor ribbon and Details tab (new): tabs across the top of the plan editor; Details: floor finish, wall paint, skirting and ceiling per room (Apply to room / Clear room), low walls and counters (drag), and wall items (Hang on wall, snaps to the nearest wall). Build in 3D and check they appear.
- [ ] Dockable layout (new, desktop app): in a terrain edition and in the Building Maker drag panel tabs around: onto the side of another panel, onto its middle (becomes a tab), onto the very edge of the window, and outside the panels (floating window; move it by its tabs, resize from the corner). Close a panel with its ×, bring it back from Window. Window > Save layout as…, Reset to the default layout, then load yours. Restart the program and check the layout came back. Tell me anything that feels awkward compared to Unreal.
- [ ] Help page (new): the explanations that sat beside the buttons are now in Help (the ? on each panel's tab row, the round ? in the toolbar, Help menu). Check you can still find what you need, and tell me any text you miss next to a control.
- [ ] Naming boxes in the desktop app (fixed): before, the desktop program could not show the browser's naming box, so Save as piece, New folder, Rename, Save prefab, Array, Send to terrain library, Save to content browser and the OBJ import did nothing. Try each one in the installed program: a dark dialog should ask for the name.
- [ ] Building Maker Dock 3D (changed): in the plan editor press Dock 3D; the viewport should fill the right of the window. Close the editor and your own layout should come back.

## 9. Street details (new: cars, lamps, benches, bins and more)
- [ ] Building Maker: *What to make* no longer lists Props; Buildings, Modular kit, Custom building and Interior still work.
- [ ] Terrain tool, Build > Street details (next to Garages): draw an area over some roads and right-click (or *Cover the whole map*). Cars, lamps, benches, bins, signs, poles and clutter appear along the roads.
- [ ] Move each slider (Parked cars, Moving traffic, Wrecks, Street lamps, Benches, Bins, Bus stops, Signs, Utility poles and wires, Clutter, Market stalls) and check the amount changes. Try Detail level Low/High and Wear and dirt.
- [ ] Theme: leave it on *Match what is there* in a European, Soviet, Middle East and American city, and in a Russian village. Does each street look like that place? Tell me which theme looks wrong and what is missing.
- [ ] Art: look closely in 3D at a few cars, the bus, lorry, tractor, lamps, benches, bus stops and stalls. Tell me anything that still looks odd (proportions, colours, floating, sunk into the ground, facing the wrong way).
- [ ] New city: the "Add street details" box is ticked; the selected city has *Edit its street details*; deleting the city removes its details.
- [ ] Village: the "Add street details" tick box (on by default) adds details round a new village.
- [ ] Speed: a big city with high detail still pans and orbits smoothly in 3D. Note the map size if it does not.
- [ ] Unreal: export the level and run the level script. Check that `SM_TT_Det_` meshes appear once each in the content folder, the copies sit on the ground facing along the roads, and the colours are right.
- [ ] OHD/Squad: the block-out paste includes the details as blocks. Check that the number of actors is still workable.
- [ ] ER2/Unity: the details come in, but wheels and cabs are cubes there for now. Say if that is a problem.

## 10. Building Maker fixes from 2026-12-08 (check on the PC)
- [ ] Export a destroyed Soviet block to Unreal: the Static Mesh editor should show Collision Complexity "Use Simple Collision As Complex"; walk up the stairs in first and third person (stairs are sloped hulls now).
- [ ] Export several variants with "3 materials shared by every building": Unreal should get only 3 materials.
- [ ] Desktop app: in walk mode, Ctrl+W should crouch and walk, not close the tab.
- [ ] Walk mode: click Walk, the cursor shows a little person, click a spot to start there.
- [ ] Remove doors and glass: window holes should be open (only a frame ring left).
- [ ] Physics: shell and collapse a big block, look for parts hanging in the air.
- [ ] Variants panel: right-click a thumbnail, try rename, duplicate, copy/paste, delete, export this one.
- [ ] Custom house editor: stairs end on a landing at the floor above.
- [ ] Building Maker viewport widget: Top / Front / Side views, Lit / Unlit / Wireframe / Clay / Collision, full screen (F11).
- [ ] Plan editor: the Draw row with drop-downs; pick up a stair with Select / move, drag it, use the arrows, R to turn it.
- [ ] Right-click a wall or a room in the plan editor and delete it; right-click a building, road or wall on the terrain map (2D and 3D) and delete it.
- [ ] Village / road plots: Back garden smallest / largest and Most outbuildings per plot; detached village yard range and sheds.
- [ ] Move a building next to a road with the gizmo, then move the road: the building should stay.
- [ ] Site tool > How to place it > Draw its area: draw round some ground; quarry depth slider.
- [ ] Unreal: export a map with spawns, objectives (one box zone), a main base and a play area; run gameplay_setup.py from the export folder. Check the Player Starts, trigger volumes (size and turn), tags and the summary window. Run it twice: nothing should be doubled.
- [ ] Terrain tool > Build > Dam: draw across a valley, right-click, move the mouse down, click. Try each style and "Turn round", check the dam in the 3D view and after the Unreal kit import, and put Unreal water at the spillway level shown in the panel. Check the UCX collision on `SM_TT_Dam<n>` (walk along the crest, shoot the face) and that the meshes have no holes or flipped faces.
- [ ] Building Maker > What to make > Modular kit: drag wall, window, door and floor parts from the content browser into the viewport, move them with the gizmo (grid snap), Group them, Save as prefab…, make a folder, drag the prefab into a folder, place it again, then Export… (assembly, one part, a prefab) and import the FBX in Unreal.
- [ ] Terrain editor: 3D view > Fly (or Alt+F). Hold the right mouse button and use W A S D Q E, wheel for speed. Select a building or marker with the left button and move it with the gizmo from the fly camera; draw a road or paint with a brush while flying; Esc to leave.
- [ ] Windows: install the program, install the Unreal plugin into an engine and a project, then uninstall the program: both plugin folders should be gone; an update (new version over the old) must NOT remove them.
- [ ] Building Maker: make L, T and U shaped buildings with Interior on (European, American, British). Walk in: the doorway between two wings should open into a corridor, never into the middle of a room, and every room should have a door off a corridor. Soviet blocks with stair cores and Industrial halls were not changed and may still have a partition near the wing doorway.
- [ ] Terrain: File > Create terrain…, make a 8 km map at 2048 points as hills; check the size label at the bottom-left of both views. Import a 15 km heightmap, click the size label and type 15000. Press Walk: the person follows the cursor, click to place yourself. Draw a big city (several km) and a big site ring (school, power plant): the whole area should fill. Foliage > Spawn from layers with Density, Clustering and Size variation.
