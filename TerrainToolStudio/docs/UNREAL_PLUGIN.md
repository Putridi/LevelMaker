# Unreal plugins

## Two plugins
- `desktop/plugin/TerrainToolStudio`: Python plugin. No compiling. Works in the OHD SDK (UE 4.25) today.
- `desktop/plugin_native/TerrainToolStudioNative`: C++ editor module. Adds real foliage instances (foliage tool) and landscape layer painting, plus a Terrain Tool window and toolbar button. `Source/TerrainToolStudioNative/Private/{TerrainToolNative.cpp, TerrainToolPanel.cpp, TerrainToolStudioNative.cpp}`.

## Build status
- **UE 4.25 OHD SDK (`F:\OHDcoreModKit\HDEngine`)**: cannot build. The SDK has no engine source (`Engine\Source` holds only `Programs`), so `BuildPlugin` fails inside UnrealBuildTool (`NullReferenceException` in `CreateTargetRules`) and there are no Foliage/Landscape headers. Options: build against a launcher UE 4.25.4 and copy the binaries (works only if the SDK engine build matches), or use only the Python plugin there.
- **UE 5.8 (`F:\UE_5.8`)**: `BUILD_NATIVE.bat` compiles. First run gave real errors, now fixed in source with `ENGINE_MAJOR_VERSION` branches (foliage `AddInstance/RemoveInstances/Refresh`, `EditorLayerSettings` is UE4-only, `#include "Selection.h"`, `const void*` window handle, `OnPaint` renamed `OnPaintClicked`). **Not recompiled since**: do that first.
- Remaining warnings are deprecations (`GetLayersFromMaterial`, `FLandscapeEditorLayerSettings`, `SetAlphaData` args). They may become errors in a later engine; migrate to `UE::Landscape::RetrieveTargetLayerNamesFromMaterial` and target-layer settings when needed.

## How to build (Windows)
1. Install Visual Studio with the "Game development with C++" workload (VS 2022 or newer for UE 5.x).
2. Copy `TerrainToolStudioNative` to a **short path with no brackets**, e.g. `C:\TTSN\TerrainToolStudioNative` (long or bracketed paths break UnrealBuildTool).
3. In PowerShell inside that folder: `Remove-Item -Recurse -Force .\Built -ErrorAction SilentlyContinue` then `.\BUILD_NATIVE.bat "F:\UE_5.8"` (the engine folder that contains `Engine\Build\BatchFiles\RunUAT.bat`).
4. The script's last step copies the result into `<Engine>\Engine\Plugins\TerrainToolStudioNative`; if that is denied, copy `Built` by hand into a project's `Plugins\TerrainToolStudioNative`.
5. Restart the editor, enable the plugin (Edit > Plugins). The Terrain Tool button appears in the toolbar (or in the Window menu).
If `-Rocket` is rejected by a newer engine, delete it from `BUILD_NATIVE.bat`.
Alternative: put the folder in a C++ project's `Plugins`, generate project files, build `Development Editor | Win64` in Visual Studio. `BUILD_NOTES.md` lists the API calls most likely to need adjusting per engine version.

## Rolling out to the team (source control)
- Put the plugin at `YourProject/Plugins/TerrainToolStudioNative/` (and the Python one beside it). Commit `Source/`, `Resources/`, `Config/` (if present) and the `.uplugin`. Do not commit `Intermediate/`, `Built/`, `Saved/`.
- The project must be a C++ project (add an empty C++ class if needed); each developer needs Visual Studio with the C++ workload, and Unreal rebuilds the plugin when the project opens.
- Artists without Visual Studio: also commit `Plugins/TerrainToolStudioNative/Binaries/Win64/` (use Git LFS or Perforce for binaries); everyone must be on the same engine build.
- If the engine itself is under source control, the plugin may go in `Engine/Plugins/` instead; prefer the project folder.
- Keep a separate build per engine version; a plugin built for 4.25 will not load in 5.x.
