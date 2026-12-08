# Terrain Tool Studio: handoff

Read this first, then `ARCHITECTURE.md` (how the code works) and `UNREAL_PLUGIN.md` (the native plugin).
Written so a fresh Claude session (or a new developer) can pick up exactly where the last one stopped.

## What this project is

An Electron desktop app, **Terrain Tool Studio**, with several editions in one program:
- **Terrain tool** editions: Easy Red 2 (ER2), Operation: Harsh Doorstop (OHD), Squad SDK, Unreal. Heightmaps, texture painting, foliage, roads, rivers, villages, cities, exports.
- **Building Maker** (`src/studio/maker.html`, `maker.js`, `physics.js`, `glview.js`): procedural block-out buildings (15 styles), a plan editor for custom buildings with 16 interior themes, walk mode, destruction physics, FBX export.
- **Unreal plugins** (`desktop/plugin` Python, `desktop/plugin_native` C++) and Unity scripts (`unity/`).

Unofficial tools; exports have not yet been tested in the games themselves.

## Repo, branch, workflow

- GitHub: `Putridi/LevelMaker`. All work lives under `TerrainToolStudio/`.
- Development branch: **`terrain-tool-studio-gr120u`** (pull request #21 into `main`). Commit and push only there unless told otherwise. Do not open pull requests unless asked.
- Commits: end each message with the attribution lines the Claude Code harness tells you to use for that session.
- `python build.py` generates the editions and the Studio pages into `desktop/app/*.html`. Those generated files **are committed**, so always rebuild before committing source changes.
- CI: `.github/workflows/release-studio.yml` builds Windows/Linux/macOS installers on every push (macOS often queues for a while; that is not a failure).

## Commands

```
cd TerrainToolStudio
python build.py                      # regenerate desktop/app/*.html
node tests/run_tests.js              # whole suite (about 14 minutes, ~210 checks)
node tests/run_tests.js physics      # only suites whose name contains "physics"
node tests/run_tests.js walkable     # interior reachability suite
cd desktop && npm install && npm start      # run the app
```
Tests need Playwright with Chromium (`npm i playwright`, `npx playwright install chromium`).

## State at handoff (all pushed, branch `terrain-tool-studio-gr120u`)

Done in the last sessions:
1. **Convex-hull collision** for fracture chunks (`physics.js`: `hullTest`, `hullOf`).
2. **Art pass**: roof coping on flat roofs and fascia boards on gable roofs.
3. **Interiors pass**: every procedural style and all 16 themes can be walked from the front door to every room on every floor (stair holes, flights you can step up, door headroom, thresholds, stair halls). New theme layouts are corridor/room plans. Test suite `maker walkable interiors`.
4. **Physics pass**: roofs are thin shell panels with hull collision; roofs hold only over a few panels; walls with no support and nothing beside them fall, so collapse travels upward; roofs come loose as their own chunks. Mesh pieces are shaded from their own centre.
5. **Native Unreal plugin**: written, never compiled until this week. UE 4.25 OHD SDK cannot build it (the SDK has no engine source). UE 5.8 build ran and produced real compile errors, which were fixed in the last commit but **not yet re-compiled**. See `UNREAL_PLUGIN.md`.

6. **Sites and library buildings** (new): `src/sites.js` + `src/patch_sites.py`.
   - Building Maker: *Export > Send to terrain library* bakes the selected building (procedural or custom plan) into `localStorage['studioBuildLib']` (parts `[shape,x,y,z,len,depth,height,yaw,colour]`, max 1500). Pitched/rolled boxes are dropped; hip/pyr/mono roofs become gables.
   - Terrain tool: library buildings appear as "★ Name" in the Building tool, can be placed singly, used by the Village style "Your buildings (from the Building Maker)" and can replace the main building of a site. A copy goes into the project (`features.libs`) so projects open without the library. "Refresh library buildings" updates placed copies.
   - New **Site** tool (`fsite`): dock with containers, quarry (digs a terraced pit; Undo restores it), timber yard with log piles, power plant, sewage works, hospital campus, radio mast. A site is ordinary buildings/walls/roads tagged `site:<id>`; "Remove the whole site" is on the selected building and in the Site panel.
   - New building kits (`siteKit` in `sites.js`): container stacks, quay crane, log pile, timber stack, sawmill, open shed, crusher, conveyor, stockpiles, cooling tower, chimney, tanks, digester, settlement tank, basin, pylon, transformer, mast, hospital, shop. Village style "Market town (shops and houses)".
   - **Dams**: Wall tool, kind "Dam wall": thick wall with a level top (height = how far the top stands above the highest ground under it).
   - Later additions: **airport** and **farm** sites (airport levels the ground first with `levelPad`; apron slab is 1 m because fine ground relief still pokes through thin slabs), and **asset import** in the Site and Building panels: `.obj` is voxelised into boxes (`objToParts`; OBJ y is up, longest side scaled to the metres you type, at most ~1200 blocks) and `.json` / "Export library…" move library buildings between machines (`{app:'terrain-buildlib',buildings:{…}}`). Imported meshes are block-outs, not the real mesh: the terrain tool only draws boxes, gables, cylinders, cones and domes.
   - **Customising**: Site panel has Size, Density of repeated parts (thins `SITE_FILLER` types with its own seeded stream), Position jitter, Damaged / destroyed (share of buildings turned into ruins), Rotation, Layout seed, tick boxes for roads and fences. Any building has `b.ruin` 0..1 (slider "Damaged / ruined" in the building panel; `ruinKit` draws foundation, broken walls and rubble heaps). Villages have "Damaged buildings" (`ruinFrom`).
   - **Russian village houses**: terrain kits `izbalog`, `izbaboard`, `logbarn` (in `sites.js`, kit `izba`/`logbarn`) now make up the Soviet rural village style; Building Maker has style `russian` (steep `pitch`, `carved` window frames) and example plans "Russian village house" / "...with side extension". Custom plans gained roof Pitch, Overhang, Roof colour, Wall colour and Window frames controls (`plan.pitch/overhang/roofColour/wallColour/winLook`). This is how you design a house from scratch: Building Maker > Custom building > draw walls and rooms, place windows and doors, pick roof and colours, then Send to terrain library.
   - All of the terrain work goes through the shared patch, so ER2, OHD, Squad and Unreal editions all have it; suite `terrain editions` checks each page.
   - **Garage blocks** (`fgarage` tool, Build > Garages): draw an area like farmland; `addGarages` in `sites.js` fills it with back-to-back rows of lock-up garages (`garagerow` kit, 3.2 m bays, varied door colours, bitumen roofs, doors facing the lanes), paved lanes (`garageslab`), cross passages and an optional perimeter wall. Settings: alignment/angle, garages per row, lane width, passage, fill, height variety, damage, seed. Tagged `site:<id>` so "Remove the whole site" works. Not yet wired into the Soviet city generator.
   - **More buildings and presets**: kiosk, bus shelter, transformer booth, water tower, boiler house with chimney, banya, well, fuel canopy, windmill, pub (kits in `siteKit`); village presets updated (Soviet blocks get a school, kiosks, substations, bus stops and garage rows; depot gets boiler house/water tower; Russian rural gets banya/well; European and town get pub/shops/kiosks; American farm town gets a fuel canopy). Three more sites: market square, fuel station, school campus (12 site kinds in total). Test `terrain editions` checks that every village preset only uses real buildings and builds in all four editions.
   - Tests: suite `terrain sites`. Not yet tried in Unreal/OHD; sites are plain blocks so exports should behave like other buildings.
   - Known limits: library parts that are rotated off 90-degree steps scale only approximately; very detailed library buildings multiply piece counts in dense villages; the quarry raises its floor to the water level if the pit would sit below water; the dam builds no water (set Unreal water to the spillway level in the panel).

Test status at last full run: see the end of this file.

## Open items and known issues

- **Native plugin**: re-run the UE 5.8 build with the latest fixes; paste the next errors to fix. Then test inside the editor (toolbar button, foliage, landscape painting). Then roll out to the team (see `UNREAL_PLUGIN.md`).
- **Collapse behaviour**: the Collapse button now brings down only the part above the removed walls (before, it dropped the whole building). Decide if the button should remove more walls or lower the strength so the whole building falls.
- **Floaters test** was relaxed to `max(16, 1.5% of bodies)`: the check uses bounding boxes, which are loose for tilted roof panels. A tighter hull-based floater check would be better.
- Slab/wall cantilever distances in `physics.js` are measured in cells (1.8 m by default), so they grow when the app auto-enlarges cells. Consider making them metres.
- Dust sprites in collapses are large translucent discs; could be nicer.
- Field trees in Unreal (tree lines, orchards, vines): unconfirmed whether they appear. Needs a PC test.
- Balcony-fall report from the user: not reproduced in headless tests; ask for style and tool if it comes back.
- `TESTING_TODO.md` is the user's checklist of things to verify on a PC (Unreal, Visual Studio, game exports). Keep it updated when new features need hands-on testing.

## Working notes for the assistant

- The user often tests on a PC away from the cloud session; give short, exact PowerShell steps (use `.\script.bat`; keep paths short, no brackets).
- Keep user-facing text plain, no jargon, British spelling.
- Never claim something is tested if it was not run; say what was and was not verified.
- Avoid `Math.max(...bigArray)` and `push(...bigArray)` in page code: large arrays overflow the call stack.


## Usability pass (latest)
- **Exports:** Building Maker "Export FBX pack" opens an export window (name, mesh layout, hidden faces, and *Everything* / *Selected only (zip)* / *Selected only (.fbx)*; last choices remembered). In the desktop program it uses the normal download (the File System Access picker hangs in Electron, so it is skipped there). Terrain tool: selecting a building shows "Export this building (.fbx)". Zips are deflated (CompressionStream); the Unreal kit ships only shared meshes (the per-building/per-wall copies caused ~300 MB packs).
- **Diagnostics:** Help > "Copy diagnostics (for a problem report)" in the Studio shell and the Maker copies page, browser and the last 30 errors (captured in `window.__errs`).
- **Desktop install of the native plugin:** Studio > "Install native Unreal plugin (builds it for you)..." (`installNative` in `desktop/main.js`) runs `BUILD_NATIVE.bat <engine> <project>`. The bat bundles `terraintool.py` from `../../plugin/TerrainToolStudio` (fixed: it previously looked one folder too high).
- **Desktop smoke test:** `tests/electron_smoke.js` launches the real Electron app, exports the landscape pack and the Maker pack in all three scopes and checks the files (not in `run_tests.js` because it needs Electron; see the header of the file).
- **Done since:** master material + colour instances in the native Meshes tab (uncompiled), shared terrain Export window with size readout, Soviet garage mazes/kiosks/substations/boiler houses in the city generator.
- **Colours in Unreal (no grey boxes):** the exports carry one material per colour (`M_TT_rrggbb`, FBX DiffuseColor), but what the importer makes of that differs by engine (Interchange in UE5 can drop or rename it). So every import path now applies the colours itself: `colour_meshes()` in `desktop/plugin/.../terraintool.py` (used by `import_fbx`, `place_foliage`, and copied by `patch_sites.py` between the `# ---- colours: begin/end` markers into the level script `build_level.py`), plus `terraintool.colour_folder('/Game/Folder')` for meshes imported by hand. Native Meshes tab: `MakeInstances` now matches `M_TT_rrggbb` anywhere in the slot or material name, and a new button "Give colours to meshes in this folder" (`OnRecolour`). Result: `M_TT_Master` (Colour parameter, Roughness 0.9) and `MI_TT_rrggbb` per colour in `<folder>/Materials`. The tool has no textures: buildings, foliage and assets are flat colours, so colours are the whole material. **Untested in Unreal** (Python and C++).
- **Physics:** the overhang rule spread sideways along welded roofs/floors, so a ground blast at one corner of the Soviet block dropped ~270 pieces 9-42 m away (the "small blocks fall elsewhere" report); now it spreads only to what sits on a failing part with nothing else under it. The 'loose' rule no longer drops ground-level or start-hanging parts that were never hit. Harness: every style, blast at a ground corner and at the far side mid-height: 0 far losses (1 on one Russian house). `sim.why` (a Map, off unless set) records why each part failed, for debugging.
- **Building Maker buildings in the procedural tools:** houses along roads (plot panel), villages, farm-field villages and cities have "Your buildings mixed in" (share 0-1) and "Which of your buildings" (any or one). Code: `libMix(owner,r,pick)` and `libFields()` in `src/sites.js`, hooked into each generator's type picker by `patch_sites.py` (city in `src/city.js`). With the share at 0 the random sequence is unchanged, so old layouts come out the same.
- **Their meshes in the exports:** "Send to terrain library" in the Maker now also saves the building's full-detail FBX (current mesh mode, centred like the simplified parts) in IndexedDB `studioBuildMeshes` (`blSaveFull`). The terrain tool loads them (`LIBFULL`, `libFull(type)`, version must match the library entry) and the Unreal kit / level script and "Export this building (.fbx)" use that mesh in place of the simplified parts. Buildings sent before this change need sending again to get the full mesh. Tested in the browser (suite 'Building Maker buildings in the procedural tools and exports'); not yet in Unreal.
- **Preset interiors (realistic plans):** `rooms()` in `makeBuilding` (`maker.js`) lays out a corridor with rooms of varied width (double-loaded when the space is 8.2 m deep or more, otherwise one-sided), every room with its own door, partitions moved clear of windows. Partitions now collide (`collide:true`), so walk mode and the reachability test see them. The hall stair is an obstacle (`ob`): the corridor runs beside it and no partition crosses it, in the corridor branch and in the row-of-rooms fallback for shallow wings (the Middle East and Chinese houses failed the walkable test until the fallback got the same rule). Soviet sections get their own doors (`secDoors`).
- **Remove glass / remove doors:** tick boxes under Inside (`noGlass`, `noDoors`) drop every piece of kind `glass` / `door` in `build()`. Door leaves and glass panes are tagged with those kinds everywhere they are made (main and side doors, Soviet section doors, custom exterior doors, stair-window strips, dormers). Not saved with the settings (they are not in `read()`).
- **Plan editor ribbon:** the toolbar groups are moved into tabs (`#prTabs`) by a small script after the toolbar code; Snap, Floor and Build/Close stay pinned. Current tab in `localStorage.studioPlanTab`. **Details tab** (new): floor finish per room (`FIN`: wood, parquet, tile, stone, carpet, lino, concrete, metal), wall paint colour, skirting, ceiling beams/coffers (stored as `room[5]={f,w,s,c}`), low walls / counters / bars / rails / glass partitions / shelving drawn by dragging (`fl.lows`, `LOWS`), and wall items hung on the nearest wall (paintings, mirrors, TVs, shelves, radiators, wall lamps, posters, clocks, vents, switch boxes; `FUR` entries with `wall:1`). Built by `customDetails()` in `maker.js`.
- **Physics: no more exploding roofs.** Causes found with a harness (collapse every style, track roof parts): (1) the contact solver pushed overlapping parts apart with up to 2.5 m/s of velocity, so parts that overlap by construction (two roof slopes at the ridge, a wall through a floor) or that sank in on landing shot apart; (2) a roof coming loose shattered in mid-air and flung the pieces outward; (3) landing fragmentation added an upward kick. Now: the velocity push-out is capped at 0.5 m/s and the rest is corrected in position (split push-out, no added speed); a pair that already overlaps when it first touches (slow approach, deep overlap) is allowed that overlap, shrinking as they separate (`OVL` map in `sim.step`); shell roof panels do not shatter when they come loose, they break where they land; landing fragments separate gently. Roof parts moving upward faster than 2 m/s in a collapse: 0-2 per building (was up to 200 samples, peaks 7.5 m/s). Suites `maker physics` and the far-loss harness still pass.
- **Keep or put back after physics:** the physics panel starts with *Keep this result*, *Keep as a copy* (the destroyed state becomes a new entry `<name>_Destroyed`, the original goes back to intact) and *Put it back*. A kept result remembers the intact building (`it.intact`), and the Selection panel shows *Restore the intact building* (undoable). Copies are lost on Randomise or a settings change like other manual edits.
- **Lighter exports:** (a) the FBX writer (shared by every edition) writes each corner once and stores normals and UVs as indexed tables (`NormalsIndex`, `UVIndex`), collision meshes have no UVs, vertices are rounded to 1 mm; (b) one material object per colour per file; (c) export window *Materials*: merge close colours (default), few (16 per pack), fewest (8), or keep all (`paletteMap` / `palApply` in `maker.js`; one map for the whole pack, glass kept apart); (d) *Debris collision*: big lumps only (default), every piece bigger than a brick, none (`DEBCOL`); destroyed debris goes in its own `Debris` mesh; (e) LOD files carry no collision; (f) the zip's `unreal_import.py` reuses one material per colour across all files (`material_search_location = ALL_ASSETS`) and then applies the plugin's `colour_meshes` (master material + `MI_TT_` instances), copied in by `build_studio.py` from `terraintool.py`. Destroyed European house: 2.8 MB / 38 materials before, 1.4 MB / 9-17 materials now. The files were read back with Assimp (all normals match the faces); **not yet imported into Unreal**.
- **Fixed:** the pack export crashed for generated buildings with "Hollow, with floors, rooms and stairs" (no room lists); new suite `maker keep or put back, lighter exports` covers it.
- **Not done:** Landscape API deprecation migration (needs the exact UE 5.8 declarations from the user's engine source); Soviet micro-district generator (`microPlan`) does not mix in library buildings yet; repeated props are still baked into each building mesh rather than exported once and instanced (draw calls are already per material, so this would mainly save memory; the modular layout export does instance kit pieces).
- **Dockable layout (UE-style), both the terrain editions and the Building Maker:** `src/studio/dock.js` (`Dock.create(host,{key,panels,layout,presets,floatHost,help,onResize})`) is injected by `build_studio.py` before `shell.js` in every edition and at `/*DOCK*/` in `maker.html`. Every panel has a tab; drag a tab onto another panel's edge (split), its middle or tab row (tab), the window's edge (dock along that side) or outside (floating window, moved by its tab row, resized from the corner). Layout tree `{s:'h'|'v',k:[...],f:[weights]}` / `{t:[ids],a}`, floats `fl`, closed panels `hid`; saved per page in `localStorage['studioLayout:terrain'|'studioLayout:maker']`, named layouts in `studioLayouts:<key>`. Window menu: show/hide panels, two presets, reset, save as, load, delete, export/import a layout file. `dock.borrow(layout)`/`giveBack()` lend a layout without saving it (the Maker's plan editor *Dock 3D* uses it so the viewport gets the right half). Floating windows are appended inside `#ue` because many shell styles are scoped `#ue …`. Terrain panels: mode panel (tab named after the mode), Viewport (not closable), Outliner, Details; the old fixed splitters and `studioPanels` are gone. Maker panels: Building, Viewport, Variants (with How many / Seed), Destruction (paint damage + physics in categories Destroy / Tool settings / Structure / Simulation), Details (selection). Physics brings the Destruction panel forward.
- **Help page instead of text by the controls:** terrain editions: `shell.js` moves every static paragraph out of the mode panels and Details into a Help page (Help > Help for the panels, the toolbar ?, or the ? on a panel's tab row), grouped by mode and category; each category header keeps the text as a tooltip. The tool hint moved from the blue box in Details to the status bar. Maker: the notes are in the `#keys` help page (sections Getting started, Layout and windows, Building panel, Viewport, Destruction, Details, Variants, Exporting, Keyboard and mouse); long control labels were shortened and their explanations are tooltips.
- **Text questions inside the page (`askText`):** Electron does not support `window.prompt()` (it returns null at once), so every naming prompt in the desktop app silently did nothing: Save as piece, folders, rename, prefab, Array, Send to terrain library, Save to content browser, OBJ import. They now use `askText(question, default)` from `dock.js` (a Promise; in-page dialog). Fixed in `maker.html`, `shell.js`, `sites.js`. Checked in the browser (Chromium) only.


## Professional pass: start screen, tabs, search, guided export, problems, desktop (latest)
- **Shared kit `src/studio/studio.js`** (global `Studio`), injected into every edition by `build_studio.py`, at `/*STUDIO*/` in `maker.html` and `index.html`. It provides:
  - commands with icons and shortcut keys (`Studio.menuSource`, `keyOf`, `tip`);
  - the Ctrl+K search (`openPalette`, sources from `Studio.source`);
  - the Preferences window (UI size, units, autosave, export folder, start-up, updates, shortcut editor; `studioPrefs`);
  - progress with Cancel (`Studio.task`, `job`);
  - the Problems list (`probs`);
  - the guided export window (`Studio.wizard`);
  - recent projects with thumbnails (`Studio.recent`, IndexedDB);
  - modals, and a small toast for pages that have none.
- **Tab host `src/studio/index.html`**: the start screen offers Continue, Recent, Tools and Templates (maps per game, Building Maker starts). Tools open in tabs, one iframe each, named `studio-tab-<key>-<n>`; a tab's page loads only when first shown.
  - Tabs come back after a restart (Preferences > start-up). A crash leaves `studioSession.running` set, so the next start offers the unsaved work back.
  - Shortcuts: Ctrl+Tab / Ctrl+Shift+Tab / Ctrl+W / Ctrl+Shift+H.
  - Messages from a tool to the host: `hello`, `state` (title, dirty), `open`, `home`, `key`, `recent`, `closed`. From the host to a tool: `shown`, `hidden`, `openRecent`, `openFile`, `template`, `cmd`, `closing`. All are posted with target `'*'`, because pages run from file://.
- **Building Maker checks** (`window.makerChecks`, in the frame block of `maker.html`):
  - `floating(it)`: groups of pieces not connected to the ground. Clusters made only of lights, decals or rebar are skipped; so are things hung just under a ceiling.
  - `routes(it)`: walk from the door, outside or spawn marker to every room on a 1 m grid, with doors open.
  - `run()`: fills the Problems panel (triangles, pieces, floating, missing stairs or doors, walking result).
  - Calibrated: no floating warnings in any style, intact or damaged; every example plan and interior is fully walkable.
- **Guided export** (Export > Get it into Unreal…, and the button on the menubar): where it goes, then checks, then export, then import steps with ticks (`studioWizard:<page>:<target>`).
- **Desktop** (`desktop/main.js`, new `desktop/preload.js` exposing `window.studioDesk` to the page and to every tab):
  - system save/open dialogs; Ctrl+S saves back to the same file;
  - export folder, with or without asking; a second export gets " (2)" rather than overwriting;
  - file association for `.er2terrain`, `.ohdterrain`, `.ttsproj`; File > Open recent and the system's recent list; a second launch hands its file to the running window;
  - window size and place remembered (not on a screen that is gone); settings written atomically;
  - a crashed page reloads; closing with unsaved work asks first;
  - taskbar progress; auto-update from the `studio-latest` release (see `docs/RELEASES.md`; on a Mac it only offers the download page).
- **Releases**: `release-studio.yml` versions branch builds as `major.minor.run_number` and uploads `latest*.yml` and `.blockmap` files. Windows signing is optional, through Azure Trusted Signing or a `.pfx` in secrets. See `docs/RELEASES.md`. No certificate has been bought, so nothing is signed yet.
- **Fixed on the way:**
  - search rows showed "null" where a command had no key;
  - ER2 export crashed ("slow is not defined");
  - bunker crates floated;
  - the second room of the Russian house with an extension had the wrong size;
  - dialogs opened behind the wizard;
  - the toast sat behind windows;
  - Escape went to the wrong frame;
  - the start screen's messages went nowhere;
  - the "Check for updates" search result showed nothing;
  - on a Mac, a menu command after closing the window would have hit a destroyed window.
- **Tests:**
  - `run_tests.js` suites `studio kit: search, preferences, problems, wizard` and `studio host: tabs, start screen, recent` (22 checks, headless Chromium).
  - `tests/desktop_tests.js` drives the real Electron program (32 checks: bridge, menus, export folder, Ctrl+S, recent, open-file, second launch, crash reload, window placement, close with unsaved work). It ran here under xvfb on Linux.
  - Auto-update was tested end to end on Linux: a packaged 1.1.5 AppImage updated itself to a "1.1.6" served locally.
  - **Not tested:** the Windows installer, Windows file association, jump list, Windows auto-update, any signing, and the Mac build.


## Street details: traffic, lamps, benches, bins and more (latest)
- **What the user asked for:** props were removed from the Building Maker's *What to make* (they could not really be made there). Cars, lamps, benches, bins and so on got an art pass and now live in the terrain tools. They are placed procedurally along the roads, with a slider for each kind and themes that match the map.
- **Code:** `src/details.js` (global `DET`), injected by `src/patch_details.py` (run by `build.py` after `patch_sites.py`) into every terrain edition (ER2, OHD, Squad, Unreal).
- **Data:** `features.details` holds areas `{id,pts,theme,level,wear,parked,traffic,wrecks,lamps,benches,bins,stops,signs,poles,clutter,stalls,paths,seed,owner?}`. An area with `owner` belongs to a city: it copies that city's outline and goes when the city is removed. Defaults are in `DET.defaults()`, and the tool's settings are in `opt.detail`.
- **Where to find it in the app:**
  - **Street details tool** (`fdetail`, next to the other Build tools). Draw an area and right-click, or use *Cover the whole map*.
  - **New cities** have a tick box "Add street details" (on by default). A selected city has an *Edit its street details* button.
  - **Villages** have a tick box. A village placed with a circle gets an area of its radius plus 15 m; one placed along a line gets 45 m round the line.
- **Sliders:**
  - Theme (Match what is there, or one of 12), detail level (low, medium, high) and wear.
  - Traffic: parked cars, moving traffic, wrecks.
  - Street furniture: lamps, benches, bins, bus stops, signs (the label changes with the theme).
  - Life and clutter: utility poles and wires, clutter (the label lists the theme's items), market stalls.
  - Along footpaths too, and a layout seed.
- **Themes (12):** european, oldtown, village, italy, soviet, sovietrural, mideast, africa, usa, usarural, industrial, military. *Match what is there* (`themeOf`) picks one by votes from the owning city's type, the cities, building types and village styles in the area, and bases.
- **Assets:** about 80 kinds, built from parts in `ASSETS`:
  - vehicles: hatchback, saloon, estate, old car, SUV, UAZ, pickup, van, minibus, bus, school bus, lorry, army truck, articulated truck, tractor, motorbike, scooter, donkey cart, jeep, plus burnt or rusted wrecks of any of them;
  - 8 lamp kinds, 4 benches, 6 bins, 4 bus stops, signs, bollards, hydrants, post boxes, poles with sagging wires;
  - crates, pallets, barrels, tyres, firewood, sacks, jerrycans, hay, planters, sandbags, barriers, ammo boxes, tanks, gas bottles;
  - stalls and kiosks with goods.
  New shapes help them look natural: `wheel`, `rod`, `wedge`, `cab` (glass cab with sloped sides), `bevel`, `taper`, `tri`. They are drawn in 3D, in the 2D map and in the exports. `build(theme,asset,variant,level,wear)` is deterministic and cached, and gives each kind a label such as `Europe_Saloon2_L2W1`.
- **Placement** (`lay(out)`, called at the end of `pieces()`):
  - An occupancy grid (cell at least 0.8 m) marks buildings and walls (bit 1), roads (2), water and dug paths (4) and details already placed (8).
  - Each road is sampled with its tangent, its normal, its distance along and its distance to the nearest junction.
  - Each kind is laid along the road from its own random stream, so changing one slider does not move everything else.
  - Lamps and poles sit at the verge at a steady spacing. Parked cars go kerbside on wide roads and on the verge on narrow ones. Moving traffic keeps right. Stalls gather near junctions. Clutter walks out from the road to the first wall, or into alleys.
  - `DET.stats(area)` gives counts and the reasons things did not fit, shown under the sliders.
- **Exports:**
  - Unreal level: one shared mesh per kind (`SM_TT_Det_<label>`, group `Details`), placed once for each copy. The building meshes skip detail parts.
  - OHD/Squad block-out: every detail part goes in as a block.
  - ER2/Unity and OBJ: every part as its own piece. Unity's script draws the new shapes as cubes. On a 2 km map with one European city, the Unity data grows from 1.8 to 3.0 MB and the OBJ from 5 to 23 MB.
- **Speed:** a full European city with default sliders gives about 500 to 1300 items, laid in 20 to 60 ms. `pieces()` is cached by `featVersion`, and the 3D batch fill was rewritten as a single pass with a tint cache.
- **Bug found by the full suite and fixed:** removing props took the first line of the `if/else` chain in `build()`, so the Building Maker made nothing. Also, the Maker copies `solid()` from the terrain page, so the details hook in `solid()` is guarded with `typeof DET`. Old saved Maker settings with `kind:'props'` now open as buildings.
- **Tests:** suite `street details: themes, sliders, tool and exports` (19 checks). It checks every theme, the auto theme, the sliders, the detail levels, NaN parts, the new shapes, the Unreal shared meshes, old projects, removal with the city, the tool panel and its buttons, and the Maker (props gone, buildings still build, old settings).
- **Not tested:**
  - Importing `SM_TT_Det_` meshes and placements in Unreal;
  - the OHD/Squad block-out with details;
  - Unity/ER2 in the game;
  - whether the assets look right on the user's PC. They were checked from screenshots in headless Chromium only.
- **Ideas not done:** Unity cylinders for wheels; instancing details in the Unity script; a slider for parked cars on driveways; people and animals.

Test status (latest, after street details): full suite **250 of 250 pass** (headless Chromium), including the 19 street details checks. Installer build 1.1.145 has the Building Maker bug (nothing builds); 1.1.146 and later have the fix.

Before that: full suite 231 checks. The last full run had 228 passing; the 3 failures were checks that still expected the panel list from before the Problems panel was added. They were fixed and that suite (`dockable layout and help page`, 17 checks) passes. `tests/desktop_tests.js`: 32 of 32 under xvfb on Linux. Installer build #144 (version 1.1.144) succeeded on Windows, Mac and Linux on GitHub.

Earlier:
test status: full suite 192 of 192 before the last small shell changes (help headings, layer chip tick); after them the `pages`, `terrain` (61) and new `dockable layout and help page` (17) suites pass. Total checks now 209. The dock and the in-page dialogs were checked in headless Chromium only, **not yet in the Electron desktop app**.

## Terrain viewport, gizmo, one-piece bridges; Building Maker fixes (latest, 2026-12-08)
- **Bridges are one mesh** (`src/meshpiece.js`, `MESHP`, injected by `src/patch_bridges.py`). A bridge is one `{shape:'mesh'}` piece: a mitred deck, parapets or rails, piers down to the bed and abutments, with an anchor per vertex, so bends and the 3D height boost no longer break it apart. Box versions are still made for LOS, T3D and fallbacks (`MESHP.boxes`). Exported as a mesh to Unreal (one `Bridges` block), OBJ and Unity (MeshCollider).
- **Viewport widget** (`src/viewport.js`, `VP`, `src/patch_viewport.py`): Top / Front (front, back, left, right) / 3D / 2D + 3D at the top right, a maximise button (F11, Esc), view modes Lit, Unlit, Wireframe, Clay, Collision (colour per owner), Cost heat map, and a Show menu. Alt keys G/H/J/K and 2/3/4/5/8/C. The 3D shaders take `uniform vec4 vp` (ortho, vertical pan, mode, wire cells).
- **Gizmo** (`src/gizmo.js`, `GZ`, `src/patch_gizmo.py`): with Select / move on, a picked building, base or marker shows an Unreal-style gizmo in 3D and 2D. W move, E rotate, R scale, Q select, Space cycles, Ctrl+` local/world, End drops to the ground, Ctrl+D duplicates, Alt-drag copies; 5° and 0.5 m snapping (Shift for free). Building height above ground is `b.lift`. Q/E no longer turn buildings.
- **Building Maker physics floaters:** parts could fall asleep in mid-air when many parts were moving (the sleep speed limit rose with load and a part just starting to fall was "slow"). A part now only sleeps while it touches something (`b.tc`). Also: raised details more than 1 m from the structure ride on the nearest part (up to 3 m) instead of hanging as `decor` bodies; parts that hung on neighbours from the start (`gf`) lose that once a neighbour goes (`nb0`); unwelded parts fall when what they leaned on (`touch0`) is gone. Harness result: every style, collapse, blast and two artillery shells on 5-6 floor blocks, 0-3 loose floaters (was up to 49 on big blocks and 27 static on the Middle East house).
- **Destroy with** is one list (explosives with their own power and size, impacts and dropped objects, trail, earthquake, knock out, remove), with a hint line and only the matching settings shown. The old Preset and Object boxes are gone (`phObj`/`phTool` are hidden and driven by `phWith`). The artillery shell always worked when you clicked the building; picking the preset only changed sliders, which was the confusion.
- **Walk mode:** Walk puts a little person on the cursor; click where to start (Enter: player start, Esc / right-click: cancel). While walking the page tells the tab host it holds the keyboard (`Studio.grabKeys`, host `t.grab`) so Ctrl+W (crouch + forward) no longer closes the tab, including the desktop menu accelerator. The walker ducks under low lintels on its own. Measured: procedural doorways have at least 1.95 m head room; the low spots were Japanese and Chinese window openings you can step through once the glass is removed.
- **Remove glass** now leaves a real hole: the frame is a ring instead of a plate behind the pane (`P.noGlass`).
- **Soviet blocks:** core stair steps and landings are slabs (0.45 m and 0.3 m), not solid to the floor, so the flight above no longer cut head room to about 1.4 m. Partitions standing in front of a doorway get a gap (`makeBuilding.doorways` lists every interior doorway). Custom plans: every flight arrives on a landing level with the floor above.
- **Export:** "3 materials shared by every building" is the default (two for the building, one for glass), saved as `makerExport.mat3`. Collision: each straight stair flight becomes one sloped UCX hull (Soviet 4-floor block 153 steps -> 27 hulls, 1003 -> 585 hulls), small furniture has none, and `unreal_import.py` sets every mesh to Use Simple Collision as Complex so the render triangles are never used as collision.
- **Variants panel:** right-click a thumbnail: open, rename, duplicate, copy, paste after, move left/right, export this one, export all, delete. Copies are hand edits (Randomise or a settings change makes a fresh set).
- **Tests added:** walk click-to-place, Ctrl+W held in walk mode; destroy list (shell power, drop car, quake, slider turns preset into own); artillery shell knocks a lot down; big blocks after two shells leave nothing in the air; 3 shared materials across damaged variants; stair-flight hulls and the Unreal collision flag; variants right-click menu. The resting-floater limit went from max(16, 1.5%) to max(4, 0.3%).
- **Not tested:** the Unreal import of the ramp hulls and the simple-as-complex setting (UE Python `body_setup.collision_trace_flag`), Ctrl+W in the desktop app itself (the host change is tested only through the page), the 3D gizmo by hand (2D drag tested headless), bridge meshes in Unreal and Unity.
- **Still open from the user:** Building Maker viewport widget and view modes (#46), village garden size range and outbuildings slider, asking to keep hand-moved buildings when a road spline moves, sites drawn as areas with quarry depth.

## Gardens, sites by area, plan editor toolbar and gizmo, delete anything (latest, 2026-12-08, later)
- **New patch step `src/patch_options.py`** (after `patch_gizmo.py` in `build.py`): village and plot options, hand-moved buildings, sites drawn as areas, and the right-click menu on the map.
- **Gardens and outbuildings:** road plots and villages have *Back garden, smallest / largest* (`gmin`, `gmax`; big gardens take the top 65 % of the range, `gardenOf`) and *Most outbuildings per plot* (`outMax`, in a row along the back). Roads made before this have no `gmin` and keep the old sizes. Detached villages have a yard size range (`margin`..`marginMax`) and sheds beside the houses (`v.out`, `v.outMax`) from their own random stream (`r2`), so the houses come out where they did before.
- **Buildings moved by hand stay put:** moving, turning or scaling a building with the gizmo, dragging it or Q/E turning it calls `handMoved(b)`: it leaves its road's plot row (`b.hand=true`), so moving the road re-lays the plots without it, and `plotFree` keeps new plots clear of it.
- **Sites drawn as an area:** Site panel *How to place it: Draw its area*. `placeSiteArea(pts)` finds the smallest rectangle round the outline, turns the site to it, tries sizes 1.8 down to 0.6 in trial runs (`placeSite(u,v,true)`: no ground changes, roads or fences) and keeps the largest where the main buildings are inside and 90 % of all parts are, drops parts outside and puts the fence on the outline. *Quarry depth* (0 = automatic, as before).
- **Plan editor (custom building / interior):** the Draw row is now Select / move, Room, Wall, Doors ▾, Windows ▾, Stairs ▾, Tunnel, Furniture, Change walls and doors ▾, Erase; the drop-downs list each tool with a line of help; the box a tool needs (furniture piece, tunnel size, door behaviour, thickness) shows next to it only when that tool is chosen; a help line under the ribbon says what the current tool does (`TOOLHELP`). The old buttons are still in the page, hidden (`.prHide`), and the new ones click them. Array moved to Edit, Templates to Auto.
- **Select / move with a gizmo in the plan:** click any stair, ladder, hatch, furniture, door, window, marker or platform to pick it up and drag it; red / green arrows move along one axis; the round handle or R turns it a quarter turn about its middle (`selRotate`; doors and windows stay on their wall and only slide along it, `opLock`); arrow keys nudge; Ctrl+D duplicates. The selection box now covers a stair's whole footprint (`stairBox`).
- **Layout tab gizmo:** a selected piece in Layout gets the same arrows (one axis), centre square, round turn handle (same as R) and arrow-key nudge (`gizFrame` reads `CUS.li` in the layout slot; `layDown`/`layMove` take `axis`).
- **Delete anything:** right-click (without dragging) on the terrain map, 2D or 3D, opens a menu for the thing under the pointer (`mapContext`): Duplicate, Turn 90° / 45°, Put back on the ground, Delete the whole site, Delete this point, Delete <thing>. In the plan editor right-click shows Turn, Duplicate, Copy, Delete <wall / room / stair / ...> (`cusCtx`, `cusEraseAt(raw,dry)` is shared with Erase), in Layout Turn, Duplicate, Delete; Delete with nothing selected deletes what is under the pointer. Right-drag still pans / looks. The Building Maker 3D view already had its menu and Delete key.
- **Tests:** `terrain gardens, sites by area and hand-moved buildings` (10), `maker plan editor: simple toolbar and moving stairs` (12).
- **Not tested by hand:** the new toolbar and gizmo with a real mouse in the desktop app; site areas on real (hilly) terrain; the right-click menu in the 3D terrain view (only the 2D map is tested).
- **Building Maker viewport widget** (top right of the 3D view, under its toolbar): View Perspective / Top / Front / Back / Left / Right (Alt+1..4), mode Lit / Unlit / Wireframe / Clay / Collision (Alt+G/H/J/K/C, remembered as `studioViewMode`), full screen (F11, Esc). Code: `VMODE`, `vmCol(pl,item,lit)` (used by the GPU colours in `glview.js` and both software paths), `pieceCollides(p)` (the export's collision rule), `glLines` (face outlines for Wireframe, `uVM` turns the shader's lighting off), `makerView.setCam/setMode/setMax`. Software renderer: Wireframe shows dark shaded faces (no lines). Test suite `maker viewport widget and view modes` (12).

## Unreal plugins: install into the engine for all projects (2026-12-08)
`BUILD_NATIVE.bat` and the desktop app can now install the native plugin into `<engine>\Engine\Plugins\Marketplace` (on by default for every project; bundles `init_unreal.py` so it also gives the Tools menu; self-elevates for Program Files; old engine copy restored if the build fails). The Python-only plugin installs into the engine the same way, and now requires (not optionally uses) the Python Editor Script Plugin. See UNREAL_PLUGIN.md "Install into the engine" and its troubleshooting list. Written and syntax-checked on Linux only; NOT run on Windows yet.

## Terrain: pick several things, snapping and lining up (2026-12-08)
`src/multi.js` (inserted by `src/patch_select.py`, after patch_options) adds multi-pick to the Select tool: Shift-click adds/removes, dragging a box on empty ground in the top view picks everything whose middle is inside (Shift adds), Ctrl+A picks all buildings and walls. Several picked things are `sel={type:'group',o:proxy}`; the gizmo moves/turns the proxy and `MS.apply()` carries the members (`MS.grab/apply/done` hooks in gizmo.js). Dragging a member drags all. Delete, Esc, Ctrl+D, R-click menu and the panel (Turn, Copy, Put in a line, Space out evenly, Face the same way, Side by side no gaps, Move to the road edge, Delete all) work on the group. Snapping (`MS.snapB`, toggle saved in localStorage `studioSnap`, Alt = off): a dragged building near a road stands at road edge + gap facing it; near another building it turns to match (quarter turns) and slides so walls touch, fronts lined up. Kinds that can be picked: buildings, walls (not base walls), markers, bases, bridges, street detail areas (not owned ones). Group highlights draw in the top view only; the box works in the top view only. Tests: 'terrain multi-pick, snapping and lining up' (12).

## History lists (2026-12-08)
`src/history.js` (HIST) names each undo step from the button / menu item / key just used (within 1.5 s), else the tool in hand, and stamps the time. Terrain: `src/patch_history.py` stores `label`/`time` on every undo entry (snapshots and plant strokes; `swap` carries them to the redo stack); the Studio's Edit > History… (shell.js `openHistory`, now also Ctrl+H and `window.openHistory`) shows those names and lists undone steps (↷) to redo forward to. Building Maker: `/*HISTORY*/` in maker.html (filled by build_studio.py) adds a History button after Undo/Redo, Edit > History… and Ctrl+H; labels are kept in `it.undoL`/`it.redoL`, lined up with the newest steps of `it.undo`/`it.redo` (`histOf`). Plan editor: new Redo button (Ctrl+Y / Ctrl+Shift+Z, `CUS.fut`) and History button; labels are kept by saved state in `CUS.lab`/`CUS.redoLab` (Maps, pruned by `cusPrune`), so the many `CUS.hist.pop()` cancels need no change. Tests: 'history lists in both tools' (8).

## Layout to terrain, and the damage brush (2026-12-08)
- Plan editor, Layout tab: **Send to terrain…** (`#lSend`) builds the layout in 3D (`cusClose(true)`), then runs the existing "save for the terrain tools" step (`#toTerrain`, localStorage `studioBuildLib` + full mesh in IndexedDB) under the layout's name. It is then placeable like any library building / site part. Test in 'maker plan editor: simple toolbar and moving stairs'.
- Terrain **Damage brush** (`fdamage`, `src/patch_damage.py`, Build tools): brushing raises `b.ruin` (0.35 broken walls .. 1 rubble) for buildings under the brush, strongest in the middle, with per-building variety; Shift or the Repair tick lowers it (below 0.3 = intact). One undo step per stroke (`pushUndo` at pointer down, dropped if nothing changed). Settings `opt.damage` {strength, variety, repair}; uses the Radius slider and the brush ring. Skips slabs, runways and pads like `ruinFrom`. Tests: 'terrain damage brush' (6).

## Furnish every room (2026-12-08)
- Building Maker right-click menu and Edit menu: **Furnish every room…** (`openFurnish`, `furnishNow` in maker.html; logic in `src/studio/furnish.js`). Works on any building with rooms: hollow generated buildings (Inside = Hollow) and custom plans.
- Furniture stands against solid wall only, never across a door, tall pieces never in front of windows, and a clear zone is kept round each door. Pieces are ordinary pieces (`kind:'furniture'`, `auto:'furnish'`): move, turn, delete; Furnish again replaces only `auto` pieces. One undo step.
- Materials: by default three shared colours (wood, dark, light), so the export adds at most three furniture materials. For one material for everything, use the export option below.
- Your own furniture: name, size, mesh content path, room types (localStorage `studioMyFurniture`). Placed as grey boxes, left out of the FBX and listed in `Gameplay/<name>_props.csv`; the Unreal import script spawns the mesh at each row.
- Tests: 'maker furnish every room' (12).

## Shortcuts sheet, first-run tour, saveable presets (2026-12-08)
- `Studio.keySheet()` (studio.js): ? or F1 in any Studio page (not while typing). Lists every command with a key, grouped by menu, plus the page's own list from the `sheet` hook (terrain: `CONTROLS` in shell.js; Building Maker: the tables in the Keyboard and mouse help section). Print button prints it on one page. Help menus have Shortcuts sheet.
- `Studio.tour(steps,name,force)`: steps `[selector,title,text]`, skips parts that are hidden, stored as `studioTour:<name>`. Terrain tour (`TOUR` in shell.js) runs once on first start, again from Help > Tour of the editor. The Building Maker keeps its own older tour (`studioTour`). Tests set both keys so the tour never covers the page.
- `Studio.presets(kind,{label,get,set,builtIn})`: a row with a list, Save… and Delete; stored in localStorage `studioPresets` `{kind:{name:data}}` (ids, points and positions left out). Command search: Export presets to a file / Import presets from a file (`studio_presets.json`).
  - Terrain (`src/patch_presets.py`, `presetTarget()`): villages, sites, single buildings, towns, and the plots of a selected road.
  - Building Maker: Building style row above Style (style, downtown, floors, width, depth, shape, roof, windows, balconies, stairs, detail, inside, glass, doors, level, condition).
- Tests: 'shortcuts sheet, tour and presets' (6).

## Car parks, railways, power lines, harbours and piers (2026-12-08)
- Car park (`src/details.js` `parkLot`, `addLot`, `removeLot`): Street details tool > Fill the area with > A car park with marked bays. The drawn outline becomes the smallest turned rectangle: a flat `carpark` slab building (`b.lot` = area id) plus a details area with `lot:true, yaw`. Rows of 2.5 x 5 m bays face 6.5 m aisles, with a drive lane at one end; cars from the theme's car list fill `parked` of the bays; lamps along the edges and between back-to-back rows. Bay lines are ordinary pieces (`Lot<n>_Lines`, exported with the walls); cars and lamps are shared detail meshes. Selected car park panel: sliders, New random layout, Remove the car park (slab too). To reshape, remove and draw again.
- `src/patch_infra.py`:
  - Railway: `PATHS.rail` (4.2 m, 2.5% grade, smooth 90, gravel). `railPieces`: bed (ballast and sleepers as one box) and two rails per ~6 m. Not counted as a road in the travel-time grid.
  - Power line: wall kind `power`, `powerPieces`: poles about 35 m apart, moved off roads, cross-arm, three wires that sag (4 pieces per span each). Wall tool with Power line chosen: **Run power to every village and site** (`powerNetwork`: shortest tree joining towns, road villages, bases, sites and building clusters; replaces lines with `auto:'power'`). Power lines do not keep houses away.
  - Harbour wall / quay edge and Breakwater (rock): wall kinds. `LINE_ONLY` keeps power/quay/breakwater out of yard, perimeter and field wall lists.
  - Pier / jetty: bridge style `pier` (timber deck on piles; the far end can stand in water because bridge ends sit at least 1.5 m above the water).
- Tests: 'terrain rail, power lines, car parks, piers and gameplay' (11).

## Gameplay layer (2026-12-08)
- `src/patch_gameplay.py` on top of the existing spawns, objectives and Team balance:
  - Marker zones: `zone:'circle'|'box'` (`zw`, `zd`, turned by `rot`, Q / E). Drawn on the map and as posts in 3D.
  - Objectives: `order` (capture order, 0 = any). `playLine()` draws the line of play with order numbers; the marker panel lists it.
  - Team main bases: marker kinds `main1`, `main2` (dashed ring).
  - `gameplayChecks()`: overlapping objective zones, objectives under water or inside a main base, spawns inside the enemy main base, missing or repeated capture order, markers outside the play area. Shown under Gameplay checks in the Team balance panel.
  - `gameplayJSON()`: `gameplay.json` next to markers.csv in every export (`markerFiles`): teams (spawns, main bases), vehicles, objectives with order and zone, play area, balance times and the checks. Unreal centimetres from the middle of the map.
- `gameplay_setup.py` (see the Dam tool section) reads gameplay.json in Unreal.

## Roof and facade editor (Building Maker, 2026-12-08)
- **Roof and facade…** button above Roof in the Style box, and in the Edit menu (`openLook` in maker.html). Per style, stored in localStorage `studioLook` and passed as `P.look`; `withLook` in maker.js lays it over the style in `resolve`: roof shape, pitch, overhang, parapet, roof/wall/trim colours, window look, width, height, sill and spacing, shutters, door size, balconies, chimneys. Changes rebuild straight away; Back to the style as it was clears them. Building style presets include the look.
- Tests: 'maker roof and facade editor' (5).

## One material with a colour atlas (export option, 2026-12-08)
- Building Maker export window and guided export, Materials: **One material with a colour atlas texture**. `src/patch_atlas.py` changes the shared `fbx()` writer: while `FBX_ATLAS` (from `atlasNew()`) is set, UV channel 0 of every face points at the middle of its colour's 16 px square in a 256 x 256 palette (up to 256 colours, close colours merged first as in "Merge close colours"), channel 1 ("World") keeps the old world-scale UVs, and each mesh gets one material `M_TT_Atlas` linked to the texture `T_TT_Atlas.png` (Texture and Video objects, declared in Definitions). `atlasPNG` in maker.html draws the PNG and `exportAllRun` writes it beside every folder that has FBX files.
- The pack's `unreal_import.py` imports the PNG once (nearest filtering, no mipmaps), makes `M_TT_AtlasMaster` (texture to base colour, roughness 0.9) and puts it on every slot named M_TT_Atlas.
- Not offered for a single FBX download (no place for the PNG); the terrain tool's exports do not use it.
- Checked here: assimp reads one material with the texture and both UV channels. Not checked: the import in Unreal itself.
- Tests: 'maker one-material colour atlas export' (6).

## Dam tool and the Unreal gameplay script (2026-12-08)
- **Dam tool** (Build > Dam; `src/dams.js`, wired in by `src/patch_dams.py` after patch_gameplay). **Only the dam mesh is built; no water** (the user adds water in Unreal).
  - Click across a valley (or drag to paint the line), right-click; then moving the mouse down makes the dam taller, up lower; a click sets it, Esc puts the slider's height back (`damStart` / `damEnd`, the `damSet` state; a window `pointermove` listener reads the mouse height).
  - A dam is a wall `{kind:'dam',style,depth,flip,pts}` where `depth` is the height of the top above the lowest ground under the line, so selecting, moving points, the gizmo, delete, undo and saving work as for walls. Old dam walls without `style` still use the Wall tool's simple dam.
  - Styles (`DAM_STYLES`, each with a maximum height `max` and freeboard `board`), modelled on the user's reference photos as generic types: multiple-arch buttress (deck, fins, bulging vaults, arched head walls per bay), thin concrete arch (bows upstream, road overhang, row of spillway gate housings, crest hut), arch-gravity (curved steep face, crest road with rails and lamps, two intake towers, powerhouse on the valley floor), curved masonry (walkway, parapet arcade of piers and arch rings, ribs every 7 m, valve towers with roofs at the ends), earth embankment (rock face, grass bank, gravel road, spillway chute), timber mill dam (crib, deck, sluice gate), gabion steps. Old saves with `style:'stone'` load as masonry (`DAM_OLD`). "Match the area" uses `DET.themeOf` round the dam and `THEME_DAM`.
  - `damPlan(w)` (cached per dam): line in metres, valley floor `lo`, crest, spillway level `water` (crest minus the style's freeboard; shown in the panel as the height to set the Unreal water to), the upstream side (higher valley floor; "Turn round" sets `flip`), warnings (an end lower than the spillway level, too tall for the style). Styles with `bow` curve the part of the line below the crest upstream.
  - Geometry: `DMESH.sweep` sweeps a cross-section (`prof(i)` → `[[across,z]]`) along stations every 2–5 m (1.5 m for timber/gabion), trimmed to the part above ground plus one station each side, with capped ends; the result is a closed `{shape:'mesh'}` piece, one per colour, tagged `{dam:n}`. Each solid also gives a top-view outline (`p.outlines`, drawn by both top-view mesh loops) and convex hulls per 3 stations (`p.hulls`).
  - `unrealMeshes` puts each dam in its own mesh `SM_TT_Dam<n>` (group Dams) with `hullOnly` UCX hulls, but that list is only used for single-building exports. The swappable level (build_level.py) writes each dam piece as its own mesh in group Dams with **no UCX** and `collision:'complex'` (see the collision section below), because a convex hull fills in vaults.
  - Not done: the dam does not dig or reshape the terrain under it.
- **Unreal gameplay script**: `src/gameplay_setup.py` is embedded by `patch_gameplay.py` (`GAMEPLAY_SCRIPT`) and written beside `gameplay.json` by `markerFiles` in every export. It removes its own actors (tag TerrainToolGameplay), then places Player Starts per team (player start tag Team1/Team2), trigger volumes for main bases and objectives sized like the zones (box zones = Trigger Box turned to the zone; round = Trigger Capsule, or Sphere by setting), with tags Objective / Order_n, vehicle Target Points, play area corner Target Points, all under TerrainTool/Gameplay; snaps to the ground with a line trace; logs the gameplay checks and shows a summary.
- Tests: 'terrain dams: styles, height by dragging, no water' (9) and 'unreal gameplay script reads gameplay.json' (8). The second runs the real script with Python against a stand-in `unreal` module (`tests/mock_unreal/unreal.py`); it checks the script's logic, not the Unreal API itself.
- Not checked in Unreal: the gameplay script (API names are from UE 4.26/5 Python docs) and the dam meshes.

## Collision that follows the real shape (2026-12-08)
The user walked round destroyed Building Maker buildings in UE 5.8 and got caught on nothing; the export was also heavy.
- **Diagnosis:** the Building Maker's own collision shapes were convex and matched the pieces (checked on a destroyed European house: 219 hulls, none concave, names `UCX_<mesh>_<group>_NNN` correct). The weak points were on the Unreal side: the default "Compiled" layout gave 6-7 meshes per building, each needing its UCX shapes matched by name, and the Building Maker's script let UE5's Interchange importer handle the FBX (the terrain script already switched it off). In the terrain level, every bridge and dam piece was a single UCX shape, which Unreal turns into one convex hull over the whole arch or vault row.
- **Building Maker, new default layout "One mesh + collision mesh"** (`optMesh` value `game`, saved as `studioMesh2`; export window remembers `makerExport.mesh2`): `Buildings/<Name>.fbx` is one mesh (hidden faces removed, no UCX) and `Buildings/Collision/<Name>_Col.fbx` is `collisionParts(pieces)`: the colliding solids (`colKeep`: no markers or lights, furniture only when big) through `mergeBoxes` (merged boxes, one ramp per stair flight), one material `M_TT_ff00ff`. `meshFiles(it,dir)` gives both; the single-FBX download and the export window's "just its .fbx" give a zip of the two in this layout.
- **unreal_import.py:** turns Interchange FBX off (`Interchange.FeatureFlags.Import.FBX 0`), imports, then for each `<Name>` with a `<Name>_Col`: removes simple collision from both (StaticMeshEditorSubsystem / EditorStaticMeshLibrary `remove_collisions`), sets `collision_trace_flag` CTF_USE_COMPLEX_AS_SIMPLE and `complex_collision_mesh`; meshes without one (other layouts) keep CTF_USE_SIMPLE_AS_COMPLEX. It logs a "Collision check" line per mesh, writes `collision_report.csv` and does not place `_Col` meshes.
- **Export-only collision:** pieces with `ecol:true` collide in the export but not in physics or walk mode (dormers and porch roofs, which had none). `toParts` uses `collide || ecol`. Debris "Big lumps only" is now 0.12 m³ (was 0.5).
- **`collisionCheck(pieces)`** (maker.js): rays every 50 cm along X and Y through the building; *ghost* = collision hit more than 10 cm before anything visible (stairs left out, their ramp is smooth on purpose), *hole* = a wall/floor/roof/column hit with no collision within 15 cm. Intact European house: 0 ghost, 0 holes. Destroyed: 0 ghost, about 2-3% of rays through small loose debris under the size limit.
- **Terrain level** (`src/patch_collision.py`, after patch_atlas): bridge and dam mesh pieces carry no UCX and `collision:'complex'` (own triangles, complex as simple); dams get their own group Dams. Building Maker buildings sent to the terrain library store `{fbx,col,ver}` (`blSaveFull`), `libFull` returns `col`, and the level writes `Meshes/Collision/<name>_Col.fbx` with `collision:'mesh'`. build_level.py imports the `_Col` files into `<folder>/Collision`, runs `setup_collision()` (same steps as above, report in `collision_report.csv`, count in the end dialog). Box pieces (houses, walls, rocks) keep their exact UCX boxes. Buildings sent to the library before this change have no `col` until sent again.
- **Tests:** 'maker game export: collision mesh' (14: one mesh + `_Col`, same origin, ray check intact and destroyed, the whole zip through `unreal_import.py` against `tests/mock_unreal`) and 'terrain unreal level collision' (8). The stand-in `unreal` module now also fakes asset import (each mesh starts with one importer-made simple shape, `MOCK_AUTO_SIMPLE`), static mesh collision calls and level placement.
- **Not checked in Unreal:** that `complex_collision_mesh` set from Python rebuilds the collision straight away in UE 5.8 (it should, through PostEditChangeProperty; if not, reopening the mesh or a re-save does it), that `remove_collisions` exists under that name in 5.8, and how a Nanite mesh behaves with a separate complex collision mesh (it should use the `_Col` mesh rather than the Nanite fallback).

## Terrain speed on big maps (2026-12-08)
- The terrain page was slow with many splines and assets because every edit rebuilds the whole map. `src/patch_perf.py` (runs last in build.py) speeds up the rebuild without changing what it makes: a grid for the road junction search, a faster `each()` circle walk, `hyp()` in place of two-number `Math.hypot`, and an early skip in the river shaper. Measured on a heavy test map (93 roads, 60 walls, ~6k pieces, ~15k plants): one rebuild went from 4.1-4.5 s to 0.42-0.5 s, with identical heights, pieces and plants (hash checked against the previous build with a seeded `Math.random`).
- Point drags only rebuild on release (unchanged). Panning, zooming and hovering in the headless browser here were dominated by software graphics, so they were not measured meaningfully; on a real graphics card they should be smooth.

## Destruction realism pass (2026-12-08)
- **Blast shielding** (`shielding`, `segBox` in physics.js): standing walls, columns and floors between a charge and a part take most of the blast (0.3 each, roof panels 0.6, never below 0.15). Only crossings through a part's thin side count, so the blast still runs along the wall it hits; the charge's own wall and walls the blast has already broken (the blast is applied nearest first) do not shield. Checked: a small charge just outside a European house wall tore 10 parts loose inside before, 0 now (15 to 3 at medium power); a full-power artillery shell still blows through.
- **Friction by material** (`MU`, `muOf`): rubble 0.85, brick 0.8, walls 0.74, slabs and columns 0.7, roof timber 0.52, glass 0.4, rebar 0.38, ground 0.8; a contact uses the geometric mean (was 0.65 everywhere).
- **Timber splinters**: Voronoi seeds for roof panels are spread across the board and squeezed along it, so the pieces are long (median length/width 2.6, was 1.3).
- **Dust from shattering**: each fracture over 0.3 m³ throws a puff (pale for concrete and plaster, brown for timber).

