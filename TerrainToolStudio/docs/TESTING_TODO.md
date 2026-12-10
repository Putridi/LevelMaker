
## Full run: program to Unreal (`node tests/full_run.js`)
Makes a village map in the Unreal edition, exports the landscape pack, the paste file and the kit, unzips them, checks the files the way Unreal reads them (heightmap size, component maths, layer weights, FBX arrays, paste file balance and positions, level.json) and runs `build_level.py` and `gameplay_setup.py` against the mock `unreal` module. 50 checks pass.
Not covered, needs real Unreal on a PC: plugin install, landscape import with the numbers in `import_settings.txt`, painting from `unreal_paint.py`, real foliage types (the mock has none, so the builder falls back to actors), materials and lighting, Play-in-Editor, collision in game.

- [ ] Real Unreal: rebuild the native plugin, then Import assets tab: pick the Swappable level folder, a mesh folder and a material folder, press the button. Check meshes/materials land in the chosen folders and buildings/trees line up with the landscape (landscape imported at the exact Location/Scale). Also check the 3D "Height" tag in Studio.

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

