
## Full run: program to Unreal (`node tests/full_run.js`)
Makes a village map in the Unreal edition, exports the landscape pack, the paste file and the kit, unzips them, checks the files the way Unreal reads them (heightmap size, component maths, layer weights, FBX arrays, paste file balance and positions, level.json) and runs `build_level.py` and `gameplay_setup.py` against the mock `unreal` module. 50 checks pass.
Not covered, needs real Unreal on a PC: plugin install, landscape import with the numbers in `import_settings.txt`, painting from `unreal_paint.py`, real foliage types (the mock has none, so the builder falls back to actors), materials and lighting, Play-in-Editor, collision in game.

- [ ] Real Unreal: rebuild the native plugin, then Import assets tab: pick the Swappable level folder, a mesh folder and a material folder, press the button. Check meshes/materials land in the chosen folders and buildings/trees line up with the landscape (landscape imported at the exact Location/Scale). Also check the 3D "Height" tag in Studio.
