# Unreal plugins

## Two plugins
- `desktop/plugin/TerrainToolStudio`: Python plugin. No compiling. Works in the OHD SDK (UE 4.25) today.
- `desktop/plugin_native/TerrainToolStudioNative`: C++ editor module. Adds real foliage instances (foliage tool) and landscape layer painting, plus a Terrain Tool window and toolbar button. `Source/TerrainToolStudioNative/Private/{TerrainToolNative.cpp, TerrainToolPanel.cpp, TerrainToolStudioNative.cpp}`.

## Build status
- **UE 4.25 OHD SDK (`F:\OHDcoreModKit\HDEngine`)**: cannot build. The SDK has no engine source (`Engine\Source` holds only `Programs`), so `BuildPlugin` fails inside UnrealBuildTool (`NullReferenceException` in `CreateTargetRules`) and there are no Foliage/Landscape headers. Options: build against a launcher UE 4.25.4 and copy the binaries (works only if the SDK engine build matches), or use only the Python plugin there.
- **UE 5.8 (`F:\UE_5.8`)**: built and loads in the editor on the user's PC (toolbar button seen; panel features not yet tested hands-on). The **Meshes tab** (Content Browser folder picker, import block-out export folder, import custom .fbx/.obj/.glb/.gltf via `UAssetImportTask`, folder remembered in the project's editor ini) was added afterwards and has NOT been compiled yet. It also has a 'Share materials' option (default on): after import every material the meshes brought is moved into `<folder>/Materials`, copies with the same name are merged and mesh slots re-pointed (`ShareMaterials` in TerrainToolPanel.cpp). Exports already name materials per colour (`M_TT_<hex>`), so one colour = one material across all meshes. A second option (default on), 'One master material', then turns every `M_TT_rrggbb` into `MI_TT_rrggbb`, an instance of `M_TT_Master` (VectorParameter `Colour` -> Base Colour, roughness 0.9), re-points the meshes and deletes the old materials (`MakeInstances`; uses MaterialEditor's `UMaterialEditingLibrary`). Not compiled yet. `MakeInstances` finds `M_TT_rrggbb` anywhere in the slot or material name (UE5's Interchange importer can rename or drop the FBX colour), and the button 'Give colours to meshes in this folder' (`OnRecolour`) does the same for meshes already in the folder. The Python side does the same (`terraintool.colour_meshes`, `colour_folder`, and the level script), so the paste-free routes come in coloured too. The Building Maker's export zip (`unreal_import.py`) also carries `colour_meshes` (copied in by `src/studio/build_studio.py`) and imports with `material_search_location = ALL_ASSETS`, so one colour is one material across buildings, LODs and rooms. `BUILD_NATIVE.bat` compiles. First run gave real errors, now fixed in source with `ENGINE_MAJOR_VERSION` branches (foliage `AddInstance/RemoveInstances/Refresh`, `EditorLayerSettings` is UE4-only, `#include "Selection.h"`, `const void*` window handle, `OnPaint` renamed `OnPaintClicked`). **Not recompiled since**: do that first.
- Remaining warnings are deprecations (`GetLayersFromMaterial`, `FLandscapeEditorLayerSettings`, `SetAlphaData` args). They may become errors in a later engine; migrate to `UE::Landscape::RetrieveTargetLayerNamesFromMaterial` and target-layer settings when needed.

Note: `BUILD_NATIVE.bat` copies `desktop/plugin/TerrainToolStudio/Content/Python/terraintool.py` into the built plugin's `Content/Python`, and now `init_unreal.py` as well, so the native plugin alone is enough: window, toolbar button and Tools-menu entries. Do not install the Python-only plugin next to it. The window now shows Python errors in its status line.

## Install into the engine for all projects (new, 2026-12-08, untested on Windows)
`BUILD_NATIVE.bat` now asks **E** (engine, the default) or **P** (one project). Engine mode builds as before, then installs into `<engine>\Engine\Plugins\Marketplace\TerrainToolStudioNative` with `"EnabledByDefault": true, "Installed": true` written into the built `.uplugin`, so every project on that engine (new ones too) loads it with no ticking. Details:
- The built plugin now also bundles `init_unreal.py`, so the one native plugin gives the toolbar button, the Terrain Tool window AND the Tools > Terrain Tool Studio menu. The Python-only plugin is not needed alongside it; engine mode deletes an old `Engine\Plugins\(Marketplace\)TerrainToolStudio` so the menu is not added twice.
- Before the (long) build it checks it can write to the engine folder; if not (launcher engines live in Program Files) it re-launches itself through Windows' administrator prompt (`cmd /k ""BUILD_NATIVE.bat" "<engine>" "" engine elevated"`).
- An existing engine copy is moved to `C:\TTSN_build\Previous` during the build (two plugins with one name can clash in UBT) and put back if the build fails.
- A copy inside a project (`<project>\Plugins\TerrainToolStudioNative` or `TerrainToolStudio`) wins over the engine copy; the script warns if the last-used project has one. Delete those copies.
- Command line: `BUILD_NATIVE.bat "F:\UE_5.8" "" engine` (engine) or `BUILD_NATIVE.bat "F:\UE_5.8" "H:\Projects\test"` (project, as before). Settings file gains `MODE=`.
- Desktop app: Unreal > Install native Unreal plugin... now asks "Into the engine (all projects)" or "Into one project...".
- Python-only plugin (for engines the native one cannot build for, e.g. OHD's 4.25 SDK): Unreal > Install Unreal plugin... with an engine/SDK folder now copies to `Engine\Plugins\Marketplace\TerrainToolStudio` and sets `EnabledByDefault`/`Installed` true. It refuses (asks) if the native plugin is already in that engine. `PythonScriptPlugin` is now a required (not optional) dependency of the Python plugin, so enabling it switches Python on: before, a project with the Python Editor Script Plugin off showed nothing at all.

### "I enabled it but see nothing"
1. Which plugin? The Python plugin only adds Tools-menu entries; the native one adds the toolbar button and window, and must be BUILT (copying the source folder into a Blueprint project does not load it: no Binaries).
2. Edit > Plugins: Python Editor Script Plugin must be on; restart the editor after enabling anything.
3. Window > Output Log, search `Terrain Tool Studio`: "menu added" means the Tools entries are there; a warning gives the reason.
4. The toolbar button is in the level editor's main toolbar (`LevelEditor.LevelEditorToolBar.User`, UE 5.2+) or the Window menu on older engines.

## How to build (Windows)
**Easiest:** in the desktop program use Studio > Install native Unreal plugin... It asks for the engine folder and the .uproject once (remembered), then opens a console window that runs `BUILD_NATIVE.bat` and installs into the project. Settings and the build log are kept in `%LOCALAPPDATA%\TerrainToolStudio\` (`ttsn_settings.txt`, `build_log.txt`). Not tested on a Windows machine yet (written and syntax-checked on Linux).
**Quick way:** double-click `BUILD_NATIVE.bat`. It asks for the engine folder and the project folder (or `.uproject`) once, remembers them in `ttsn_settings.txt`, builds, and installs straight into `<project>\Plugins\TerrainToolStudioNative` (old copy replaced). After that, just press Enter at both questions. Written without a Windows machine to test the new prompts/install step; if it misbehaves send the output.

Details:
1. Install Visual Studio with the "Game development with C++" workload (VS 2022 or newer for UE 5.x).
2. Open PowerShell in `TerrainToolStudio\desktop\plugin_native\TerrainToolStudioNative` and run `.\BUILD_NATIVE.bat "F:\UE_5.8"` (or double-click it and type the engine folder). The engine folder is the one that contains `Engine\Build\BatchFiles\RunUAT.bat`.
3. The script checks the path, copies the plugin to `C:\TTSN_build` (a short path, because long or bracketed paths break UnrealBuildTool), builds there while printing progress, writes everything to `build_log.txt` next to the script, and at the end lists only the error lines. It always pauses so the window stays open.
4. On success the finished plugin is in `Built\` beside the script. Copy the contents of `Built` into `YourProject\Plugins\TerrainToolStudioNative\` (or the engine's `Engine\Plugins\`), restart the editor, and enable it under Edit > Plugins. The Terrain Tool button appears in the toolbar (or the Window menu).
5. If it fails, send back the error lines it prints (or `build_log.txt`).
Alternative: put the folder in a C++ project's `Plugins`, generate project files, build `Development Editor | Win64` in Visual Studio. `BUILD_NOTES.md` lists the API calls most likely to need adjusting per engine version.

## Rolling out to the team (source control)
- Put the plugin at `YourProject/Plugins/TerrainToolStudioNative/` (and the Python one beside it). Commit `Source/`, `Resources/`, `Config/` (if present) and the `.uplugin`. Do not commit `Intermediate/`, `Built/`, `Saved/`.
- The project must be a C++ project (add an empty C++ class if needed); each developer needs Visual Studio with the C++ workload, and Unreal rebuilds the plugin when the project opens.
- Artists without Visual Studio: also commit `Plugins/TerrainToolStudioNative/Binaries/Win64/` (use Git LFS or Perforce for binaries); everyone must be on the same engine build.
- If the engine itself is under source control, the plugin may go in `Engine/Plugins/` instead; prefer the project folder.
- Keep a separate build per engine version; a plugin built for 4.25 will not load in 5.x.
