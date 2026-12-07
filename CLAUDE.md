# Notes for Claude Code

Project: Terrain Tool Studio (`TerrainToolStudio/`). **Start by reading `TerrainToolStudio/docs/HANDOFF.md`**, then `ARCHITECTURE.md` and `UNREAL_PLUGIN.md` in the same folder.

Rules:
- Work on the branch named in the session instructions (previously `terrain-tool-studio-gr120u`). Do not open pull requests unless the user asks.
- Edit sources in `TerrainToolStudio/src/`, run `python build.py`, then commit the regenerated `desktop/app/*.html` together with the source.
- Run `node tests/run_tests.js` (from `TerrainToolStudio/`) before committing physics or Building Maker changes.
- Treat the user's personal details as private. Do not put model names in commits or code.
- Be honest about what was and was not tested; the user tests Unreal/Visual Studio things on their PC.
