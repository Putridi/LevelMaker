# Terrain Tool Studio

One installable program for making maps for **Easy Red 2**, **Operation: Harsh Doorstop** and
**Squad / Unreal Engine**: heightmaps, automatic texture painting, foliage, roads, rivers, villages, cities,
fields, woods, military bases, planning markers, plus a **Building Maker** (procedural block-out buildings,
modular kits, props and streets exported as FBX).

Unofficial tools, not affiliated with any game or engine maker. Exports have not yet been tested in the games or
engines themselves.

## Install

Download the installer for your system from the Releases page (or from the latest workflow run's Artifacts):

- **Windows:** the setup `.exe`.
- **Mac:** the `.dmg`; drag the app to Applications. Not signed, so the first time right-click it and choose Open.
- **Linux:** the `.AppImage` (make it executable, then run) or the `.deb`.

It runs in its own window and does not need a browser.

## Build it yourself

```
python build.py                 # makes the editor pages (needs Python 3)
cd desktop
npm install
npm start                       # run it
npm run dist                    # make the installer for your system, in desktop/dist
```

The GitHub workflow `.github/workflows/release-studio.yml` builds all three installers.

## Layout

| Path | What it is |
|---|---|
| `desktop/` | The desktop program (Electron) and its installer settings |
| `src/studio/` | The Studio shell, start page and Building Maker |
| `src/editions/` | Internal build workspace: the user guides are edited here; the editor pages built here are generated |
| `src/` | The editor itself: a base file plus the patches that add cities, villages, rivers, roads, preset maps and so on |
| `unity/` | Unity editor scripts for importing exported maps |

`python build.py` regenerates everything that is not committed (the editor pages and `desktop/app`).

## Terrain editor basics
- **File > Create terrain...** makes a new landscape (size, resolution, height); **Import heightmap image...** loads one. After importing, click the size label at the bottom left of the viewport and set the real map size and the height of white, or the land will look wrong.
- The **3D height boost** slider: 0 flat, 5 true height (what Unreal gets), 10 six times taller.
- Exports are compressed zips; very large maps (over 2017) skip the `.r16` file to keep the size down.

## Product page
`website/index.html` is a single offline page (no external files) that explains the tool. Open it in any browser.
