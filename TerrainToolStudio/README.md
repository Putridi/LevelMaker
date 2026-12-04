# Terrain Tool Studio

Landscape and block-out editor for **Easy Red 2**, **Operation: Harsh Doorstop** and
**Squad / Unreal Engine** maps: heightmaps, automatic texture painting, foliage, roads,
villages, cities, fields, woods, military bases and planning markers.

Unofficial tools, not affiliated with any game or engine maker. Exports have not yet been
tested in the games or engines themselves.

## Use it

- `share/` holds the three single-file HTML editions with their user guides. Open the HTML
  file in a browser. These do not have the editor-style layout or the program-only features.
- The Windows program, **Terrain Tool Studio**, is built from source (below). It needs
  Windows 10 or 11 with Microsoft Edge.

## Build

Python 3 on Windows. The C# compiler that ships with the .NET Framework is used for the
program, so nothing else has to be installed.

```powershell
python build.py --zip
```

The program appears in `share/Terrain-Tool-Studio/`. It is not code-signed, so Windows may
warn about a downloaded copy.

## Layout

| Path | What it is |
|---|---|
| `src/er2-terrain-tool.before-city.html` | Base editor |
| `src/patch_city.py`, `city*.js`, `live.js`, `clear.js` | Cities and live editing, applied to the base |
| `src/patch_soviet.py`, `soviet.js`, `natural.js` | Soviet blocks and natural street plans |
| `src/build_*.py`, `ohd_export.js` | The three editions |
| `src/studio/` | Editor layout and the Windows program |
| `share/` | Built editions, user guides and read-me files |
| `unity/` | Unity editor scripts |

`src/build_*.py` rewrites the HTML files in `share/`; the user guides there are edited in place.
