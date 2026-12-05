# Terrain Tool Studio desktop program

The editor as a normal installable program for Windows, Mac and Linux (built on Electron, so it carries its own
browser engine and does not need Edge or Chrome). `app/` holds the editor pages, made by `python build.py`.

Try it from source: install Node 20 or newer, then
```
cd TerrainToolStudio/desktop
npm install
npm start
```
Make installers for the system you are on: `npm run dist` (output in `dist/`). The GitHub workflow
`release-studio.yml` builds all three systems and attaches them to a release.
