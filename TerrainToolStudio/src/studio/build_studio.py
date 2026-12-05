# Builds "Terrain Tool Studio.exe" from the three finished editions. Run from the working folder.
import base64, os, shutil, struct, subprocess, zlib
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(OUT)


def read(path):
    return open(path, encoding='utf-8').read().replace('\r\n', '\n')


def write(path, text):
    open(path, 'w', encoding='utf-8', newline='\n').write(text)


# ---- icon: a pale mountain on a blue rounded square ----
def inside(x, y, poly):
    hit = False
    for i, (ax, ay) in enumerate(poly):
        bx, by = poly[i - 1]
        if (ay > y) != (by > y) and x < ax + (y - ay) * (bx - ax) / (by - ay):
            hit = not hit
    return hit


def pixel(x, y):
    r = .18
    cx, cy = min(max(x, r), 1 - r), min(max(y, r), 1 - r)
    if (x - cx) ** 2 + (y - cy) ** 2 > r * r:
        return (0, 0, 0, 0)
    if inside(x, y, [(.38, .42), (.47, .28), (.56, .43), (.51, .40), (.47, .46), (.43, .40)]):
        return (255, 255, 255, 255)
    if inside(x, y, [(.12, .78), (.47, .28), (.64, .55), (.72, .45), (.89, .78)]):
        return (150, 205, 255, 255)
    return (0, int(112 - 50 * y), int(224 - 80 * y), 255)


def raster(n):
    rows = []
    for j in range(n):
        row = []
        for i in range(n):
            s = [pixel((i + a) / n, (j + b) / n) for a in (.25, .75) for b in (.25, .75)]
            alpha = sum(p[3] for p in s)
            row.append(tuple(sum(p[k] * p[3] for p in s) // alpha if alpha else 0 for k in range(3)) + (alpha // 4,))
        rows.append(row)
    return rows


def png(n):
    raw = b''.join(b'\0' + bytes(v for p in row for v in p) for row in raster(n))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')


def dib(n):
    body = b''.join(bytes(v for r, g, b, a in row for v in (b, g, r, a)) for row in reversed(raster(n)))
    mask = bytes(((n + 31) // 32) * 4 * n)
    return struct.pack('<IiiHHIIiiII', 40, n, n * 2, 1, 32, 0, len(body), 0, 0, 0, 0) + body + mask


images = [(16, dib(16)), (32, dib(32)), (48, dib(48)), (256, png(256))]
head, blobs, at = struct.pack('<HHH', 0, 1, len(images)), b'', 6 + 16 * len(images)
for n, data in images:
    head += struct.pack('<BBBBHHII', n % 256, n % 256, 0, 0, 1, 32, len(data), at)
    blobs += data
    at += len(data)
open(os.path.join(HERE, 'studio.ico'), 'wb').write(head + blobs)
ICON = '<link rel="icon" type="image/png" href="data:image/png;base64,%s">' % base64.b64encode(png(64)).decode()

# ---- the pages ----
css, js = read(HERE + '/shell.css'), read(HERE + '/shell.js')
LAYOUT = '''<h2 id="studio">The editor layout</h2>
<p>Terrain Tool Studio arranges the tool like a game engine editor. Where the rest of this guide mentions a section of the old sidebar, find it under the mode listed here.</p>
<table>
<tr><th>Part</th><th>What is there</th></tr>
<tr><td>Menu bar</td><td>File (new, open, save, switch game), Edit, View, Export and Help.</td></tr>
<tr><td>Toolbar</td><td>Save, open, undo, redo, the seven modes, the view buttons and Export.</td></tr>
<tr><td>Left panel</td><td>The tools and settings for the mode you are in.</td></tr>
<tr><td>Outliner (top right)</td><td>Everything you have placed. Click to select, double-click to look at it, or search by name.</td></tr>
<tr><td>Details (bottom right)</td><td>What the tool in hand does, the brush, and the settings of the selected thing.</td></tr>
</table>
<table>
<tr><th>Mode</th><th>Old sidebar sections</th></tr>
<tr><td>World (Shift+1)</td><td>Project, Map, View</td></tr>
<tr><td>Landscape (Shift+2)</td><td>Tools, Auto landscape, Auto smooth, Whole map</td></tr>
<tr><td>Textures (Shift+3)</td><td>Auto texture painting</td></tr>
<tr><td>Foliage (Shift+4)</td><td>Foliage</td></tr>
<tr><td>Build (Shift+5)</td><td>Roads, buildings and walls</td></tr>
<tr><td>Planning (Shift+6)</td><td>Planning</td></tr>
<tr><td>Export (Shift+7)</td><td>Export maps, engine files, plant files, overview map</td></tr>
</table>
<p>To paint foliage, choose <strong>Foliage</strong>, click the plants you want in <strong>What the brush paints</strong>, and drag on either view with the <strong>Foliage brush</strong>. Hold <kbd>Shift</kbd> to erase; <kbd>Ctrl</kbd>+wheel changes the brush size.</p>
<p>To keep the brush on certain ground, click one or more textures under <strong>Paint only on these layers</strong>. Plants then go only where those albedo layers are painted, and each plant's own ground filter is set aside; height, slope and water filters still apply. <strong>Show where the brush can paint</strong> colours the map green and red. Choose <strong>Any layer</strong> to turn it off. Erasing is not limited by layer.</p>
<h3>Changing things already placed</h3>
<p>Click anything in a view or in the Outliner and its settings appear in <strong>Details</strong>. With <strong>Update while dragging sliders</strong> ticked it rebuilds as you drag; large cities wait until you let go. Tick <strong>Change all … together</strong>, or press <strong>edit all</strong> beside a group in the Outliner, to copy each setting you change to every road, track, wall, wood, field area, city or base of that kind. <strong>Regenerate</strong> builds the selected thing again, and <strong>Regenerate everything</strong> rebuilds all roads, villages, fields, woods, cities and bases; buildings you moved or deleted by hand inside them come back.</p>
<h3>Soviet cities and towns</h3>
<p>With <strong>Natural streets</strong> ticked, a few long roads cross a city at odd angles and side streets cut the land between them into blocks of different shapes and sizes, meeting in T-junctions, sometimes round a large park. <strong>Curving streets</strong> sets how much roads bend, and <strong>Block width</strong> and <strong>Block depth</strong> set the usual block size. Untick it for a grid. A <strong>Soviet city</strong> has boulevard blocks and a square in the centre, and further out flats along the streets, end-on combs, loose ranks, towers in parkland, garage yards and works yards, with lanes, birch clumps, schools and playgrounds. The <strong>Soviet town</strong> village style sets matching blocks beside the road, some square to it, some end on and some at a slant. An older city takes the new look when you tick Natural streets or press <strong>Regenerate</strong>.</p>
<h3>Adding points to a border</h3>
<p>Hold <kbd>Alt</kbd> and drag the edge of a wood, city, field area or play boundary: a new point appears there and the area rebuilds when you let go. It works on roads, rivers, village streets, bridges and walls too, in either view. A village placed with the circle has no border of its own; reshape its streets instead.</p>
<p>Tracks laid through a wood stay where they are when the wood is moved or reshaped. They are laid again if you change the wood's track settings or press <strong>Regenerate</strong>. With an area selected, dragging inside it moves the area even over a road; click the road without dragging to select it.</p>
<h3>Which Unreal paste file</h3>
<table>
<tr><th>Export</th><th>What it needs</th></tr>
<tr><td>Paste file for Unreal (Harsh Doorstop and Squad / Unreal screens)</td><td>Nothing to import: it is made of the engine's own cube. Every piece is a separate block.</td></tr>
<tr><td>Unreal kit, the paste_ files in Swappable level</td><td>Import the FBX files in the kit's Meshes folder into the content folder named in its READ ME first, then paste. Replacing one mesh swaps every copy. Use a different content folder for each map, because building meshes are sized from that map.</td></tr>
</table>
<h3>Lines in the 3D view</h3>
<p>Splines, their points, outlines of fields, woods, cities and boundaries, spawns, objectives, sightlines and balance routes are drawn over the perspective view, as is the line you are drawing. They show through hills. <strong>Lines: on / off</strong> beside the Perspective label hides them.</p>
<h3>History and recovering work</h3>
<p><strong>Edit &gt; History</strong> lists your recent steps with the tool you used and how long ago; click one to go back to before it, and the same window can redo them all. <strong>File &gt; Recover an earlier autosave</strong> lists the last five copies the program kept (one every few minutes while you work), so a bad change or a crash can be wound back further than the last autosave. Recovered work is not saved to a file until you press Save.</p>
<p><strong>Building Maker</strong> (the fourth card on the start page, or File &gt; Building maker) makes packs of block-out buildings. Pick a style (Afghan, Italian, European, Soviet, Japanese, American with a downtown option, African, Middle Eastern), set the floors, width, depth, footprint shape, roof, windows, balconies and stairs, then press <strong>Randomise</strong> for new variants. <strong>Export all as FBX pack</strong> downloads a zip of one FBX per building plus a manifest and import notes, for Unreal, Unity or anything else. Buildings are in metres with the floor at zero and the door facing +Y; each FBX carries simple collision boxes and one material per colour. <strong>Inside</strong> makes the walls hollow with floors, rooms and a stairwell; <strong>Condition</strong> makes damaged or ruined versions with breaches and rubble. <strong>What to make</strong> also switches to a <em>modular kit</em> (wall, window, door, corner, roof and stair parts as separate meshes) or to <em>props</em> (fences, walls, hedges, sandbags, sheds, stalls, vehicles, street furniture). <strong>Street preview</strong> and <strong>Export street</strong> line the buildings up on both sides of a road in one FBX, with a CSV of where each one sits.</p>
<h3>Importing a heightmap</h3>
<p>Press the <strong>Import heightmap</strong> button on the toolbar (also at the top of the World and Landscape panels, and under File), or drag a PNG or JPG height image onto the window.</p>
<p>Drag the black bars between panels to resize them. Press <kbd>F</kbd> to look at the selected thing.</p>
'''
EDITIONS = [('er2', 'Easy Red 2', 'ER2-Terrain-Tool', 'ER2 Terrain Tool.html'),
            ('ohd', 'Operation: Harsh Doorstop', 'OHD-Terrain-Tool', 'OHD Terrain Tool.html'),
            ('unreal', 'Squad / Unreal Engine', 'Unreal-Terrain-Tool', 'Unreal Terrain Tool.html')]
files = ['index.html']
write(OUT + '/index.html', read(HERE + '/index.html').replace('<!--ICON-->', ICON))
for key, label, folder, name in EDITIONS:
    s = read(f'share/{folder}/{name}')
    a = s.index('</head>')
    s = s[:a] + ICON + '\n<style>\n' + css + '</style>\n' + s[a:]
    b = s.rindex('</body>')
    s = s[:b] + "<script>window.STUDIO={key:'%s',label:'%s',guide:'guide_%s.html'}</script>\n<script>\n%s</script>\n" % (key, label, key, js) + s[b:]
    write(f'{OUT}/{key}.html', s)
    g = read(f'share/{folder}/User Guide.html')
    mark = '<h2 id="start">'
    assert g.count(mark) == 1
    write(f'{OUT}/guide_{key}.html', g.replace(mark, LAYOUT + mark))
    files += [f'{key}.html', f'guide_{key}.html']

# ---- the building maker page: it borrows the editor's FBX writer, zip writer and shape library ----
src = read('share/Unreal-Terrain-Tool/Unreal Terrain Tool.html')


def between(a, b):
    i = src.index(a)
    return src[i:src.index(b, i)]


lib = '\n'.join([between('const CRC=', '\n'), between('function download(', '\n'), between('function crc32(d){', 'function staticMeshActors(')])
page = read(HERE + '/maker.html').replace('<!--ICON-->', ICON).replace('/*LIB*/', lib).replace('/*MAKER*/', read(HERE + '/maker.js'))
write(OUT + '/maker.html', page)
files.append('maker.html')

# ---- the program ----
target = 'share/Terrain-Tool-Studio'
os.makedirs(target, exist_ok=True)
csc = r'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
exe = os.path.abspath(target + '/Terrain Tool Studio.exe')
# on Windows use the .NET Framework compiler; elsewhere (Linux, Mac) Mono's mcs builds the same program
tool = csc if os.path.exists(csc) else shutil.which('mcs')
# the desktop program (Electron) takes the same pages
app = os.path.join(os.path.dirname(HERE), '..', 'desktop', 'app')
app = os.path.normpath(app)
shutil.rmtree(app, ignore_errors=True)
os.makedirs(app)
for f in files:
    shutil.copy(os.path.join(OUT, f), os.path.join(app, f))
if tool:
    args = [tool, '/nologo', '/target:winexe', '/optimize+', '/out:' + exe,
            '/win32icon:' + os.path.join(HERE, 'studio.ico'), '/reference:System.Windows.Forms.dll']
    args += [f'/resource:{os.path.join(OUT, f)},{f}' for f in files]
    subprocess.run(args + [os.path.join(HERE, 'Studio.cs')], check=True)
else:
    print('No C# compiler found, so the small Windows launcher (.exe) is skipped. The desktop and portable editions are still built.')
write(target + '/READ ME.txt', '''TERRAIN TOOL STUDIO

One program for Easy Red 2, Operation: Harsh Doorstop and Squad / Unreal Engine maps.

1. Unzip, then double-click "Terrain Tool Studio.exe". There is nothing to install.
2. Pick what you are making a map for. File > Switch game takes you back to that screen.
3. Help > Quick start walks through the order to work in.

HANDY
- Import heightmap: the button on the top bar, or drag a PNG or JPG onto the window.
- Foliage: Foliage mode, pick plants, drag. "Paint only on these layers" keeps the brush
  on chosen textures. Ctrl+wheel changes the brush size.
- Editing: click anything placed, or pick it in the Outliner. Sliders rebuild as you drag.
  "Change all ... together" or "edit all" changes every one of a kind.
- Borders: Alt+drag the edge of a wood, field, city or road to add a point there.
- Building maker: File > Building maker; style, floors, windows, balconies, stairs, Randomise, Export all as FBX pack
- History: Edit > History steps back to any recent edit. File > Recover an earlier autosave
  brings back one of the last five copies kept while you worked.
- Unreal: "Paste file for Unreal" needs no meshes. The "Unreal kit" paste files need the
  FBX files in its Meshes folder imported first.

NEEDS: Windows 10 or 11 with Microsoft Edge (included with Windows). On Mac or Linux, or without the exe, use
Terrain-Tool-Studio-Portable.zip instead: unzip it and run the Start Studio launcher for your system. The program shows
the editor in its own window using Edge, so it runs at the same speed as Edge does.

WINDOWS WARNING: the program is not code-signed, so Windows may show "Windows protected
your PC" for a downloaded copy. Only run copies you got from someone you trust.

MOVING YOUR OLD MAPS: the program keeps its own autosave. In the old browser version
press Save, then in the program use File > Open.

Autosaves are kept in %LOCALAPPDATA%\\TerrainToolStudio. Deleting that folder removes them.

Exports go to your Downloads folder unless you are asked where to save.
Nothing here has been tested in the games or engines themselves yet.
''')


# ---- the portable edition: the same pages as plain files, with a launcher each for Windows, Mac and Linux ----
port = 'share/Terrain-Tool-Studio-Portable'
shutil.rmtree(port, ignore_errors=True)
os.makedirs(port + '/app')
for f in files:
    shutil.copy(os.path.join(OUT, f), port + '/app/' + f)
def put(name, text, nl='\n'):
    with open(port + '/' + name, 'w', encoding='utf-8', newline='') as fh:
        fh.write(text.replace('\n', nl))
put('Start Studio (Windows).bat', r"""@echo off
rem Opens Terrain Tool Studio in its own window using Edge or Chrome, or in your normal browser if neither is found.
setlocal
set "PAGE=%~dp0app\index.html"
set "URL=file:///%PAGE:\=/%"
set "URL=%URL: =%20%"
for %%B in ("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe") do (
  if exist %%B (start "" %%B "--app=%URL%" & exit /b)
)
start "" "%PAGE%"
""", '\r\n')
put('Start Studio (Mac).command', r"""#!/bin/bash
# Opens Terrain Tool Studio in its own window using Chrome, Edge, Brave or Chromium, or in your normal browser otherwise.
cd "$(dirname "$0")" || exit 1
PAGE="$PWD/app/index.html"; URL="file://${PAGE// /%20}"
for APP in "Google Chrome" "Microsoft Edge" "Brave Browser" "Chromium"; do
  if [ -d "/Applications/$APP.app" ] || [ -d "$HOME/Applications/$APP.app" ]; then open -na "$APP" --args "--app=$URL"; exit 0; fi
done
open "$PAGE"
""")
put('Start Studio (Linux).sh', r"""#!/bin/bash
# Opens Terrain Tool Studio in its own window using Chrome, Edge, Brave or Chromium, or in your normal browser otherwise.
cd "$(dirname "$0")" || exit 1
PAGE="$PWD/app/index.html"; URL="file://${PAGE// /%20}"
for B in google-chrome google-chrome-stable microsoft-edge microsoft-edge-stable brave-browser chromium chromium-browser; do
  if command -v "$B" >/dev/null 2>&1; then nohup "$B" "--app=$URL" >/dev/null 2>&1 & exit 0; fi
done
xdg-open "$PAGE" 2>/dev/null || sensible-browser "$PAGE" 2>/dev/null || echo "Open $PAGE in a browser."
""")
put('READ ME.txt', r"""TERRAIN TOOL STUDIO - PORTABLE (Windows, Mac and Linux)

The same program as the Windows .exe, as plain web pages. Nothing is installed and nothing leaves your computer.

START IT
- Windows: double-click "Start Studio (Windows).bat".
- Mac: double-click "Start Studio (Mac).command". The first time, right-click it and choose Open, then Open again,
  because macOS does not trust downloaded scripts by default. If it will not run: open Terminal, type
  chmod +x, a space, drag the file onto the Terminal window, press Return.
- Linux: run "Start Studio (Linux).sh" (right-click > Run, or ./ in a terminal; chmod +x it first if needed).
- Or just open app/index.html in any recent browser. The launchers only add a clean window without browser toolbars.

BROWSERS: Chrome, Edge, Brave and Chromium give the best result (and show a "save as" window for exports). Firefox and
Safari work too; they save exports to your Downloads folder.

Your autosave is kept by the browser for this folder's address, so moving the folder to another place starts a fresh
autosave. Use File > Save to keep a map file you can open anywhere.

Inside the program: Help > Quick start walks through the order to work in. Exports go to your Downloads folder
unless you are asked where to save. Nothing here has been tested in the games or engines themselves yet.
""")
print('built the portable edition' + (', and the exe, ' + str(os.path.getsize(exe)) + ' bytes' if tool else ''))
