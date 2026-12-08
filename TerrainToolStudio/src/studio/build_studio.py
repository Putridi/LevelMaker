# Builds the Studio pages from the three editions in src/editions. Run via build.py.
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
css, js, dock, kit = read(HERE + '/shell.css'), read(HERE + '/shell.js'), read(HERE + '/dock.js'), read(HERE + '/studio.js')
# the dialogs in dock.js and studio.js are plain script; they must not close the page's own script block
assert '</script' not in dock and '</script' not in kit
LAYOUT = '''<h2 id="studio">The editor layout</h2>
<p>Terrain Tool Studio arranges the tool like a game engine editor. Where the rest of this guide mentions a section of the old sidebar, find it under the mode listed here.</p>
<table>
<tr><th>Part</th><th>What is there</th></tr>
<tr><td>Menu bar</td><td>File (new, open, save, switch game), Edit, View, Export and Help.</td></tr>
<tr><td>Toolbar</td><td>Save, open, undo, redo, the seven modes, the view buttons and Export.</td></tr>
<tr><td>Mode panel (left at first)</td><td>The tools and settings for the mode you are in. Its tab carries the mode's name.</td></tr>
<tr><td>Outliner (top right at first)</td><td>Everything you have placed. Click to select, double-click to look at it, or search by name.</td></tr>
<tr><td>Details (bottom right at first)</td><td>The brush and the settings of the selected thing.</td></tr>
<tr><td>Status bar</td><td>What the tool in hand does, and messages such as Saved.</td></tr>
<tr><td>Window menu</td><td>Show or hide panels, save and load layouts, reset the layout.</td></tr>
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
<p><strong>Biome presets</strong> (Textures page, top of Auto texture painting) recolour the whole map in one go: desert, mesa and badlands, swamp, jungle, savanna, arctic, Mediterranean hills, volcanic ash and autumn woodland. Each one changes the colour of every texture layer, adds the layers that climate needs (for example strata bands for a mesa, peat and algae for a swamp) and re-plans which layer lands where. The preset maps pick a fitting biome automatically. <em>Undo biome</em> puts the previous layers back; you can edit any layer or rule afterwards. To make your own preset, edit the base texture, layer colours and rules until the map looks right, type a name under <em>My preset name</em> and press <em>Save current as new</em>. It then appears in the list under <em>My presets</em>; <em>Update selected</em> overwrites it with the current layers, and <em>Export my presets</em> / <em>Import</em> move them between computers.</p>
<p><strong>Interior levels:</strong> choose <b>Interior level</b> under What to make, pick a theme (spaceship, office, sewer, bunker or dungeon) and open the plan editor. Draw rooms and corridors on the snap grid, add doors, viewports and stairs deck by deck, then build it in 3D. Interiors have lights, pipes, consoles, desks and other theme furnishings, an optional ceiling, and work with the Physics tools so you can knock holes in the walls before you export the meshes.</p>
<p><strong>Collapse in chunks:</strong> when the lower floor of a building is destroyed, everything above it that is still joined together comes loose as one rigid chunk. It leans, tips and slumps onto the rubble instead of turning into loose bricks, and only the parts that take a hard hit break off. The <b>Drag a trail of destruction</b> tool in the Physics panel blasts a line of small holes as you drag across the building.</p>
<p><strong>Modular pieces and layouts:</strong> in the plan editor, design a piece such as a corridor and press <b>Save as piece</b>. Choose a name and a folder (use / for sub-folders, for example Ship/Corridors). It appears in the <b>Content browser</b>, which sits along the bottom like Unreal's: a folder tree on the left (right-click a folder to add a sub-folder, set its <b>colour</b>, rename or delete it), back, forward and up buttons, a clickable path, and a tile grid or list with a size slider. Add <b>tags</b> to assets (right-click, Edit tags), then filter by tag, by type (Pieces, Layouts, Buildings, Terrains) or by search, and sort by name, newest, type or size. Star assets as favourites, Ctrl or Shift click to select several, drag them onto a folder to move them, F2 renames, Delete removes. Drag the top edge to resize the dock. Export and Import cover the whole library. Switch to the <b>Layout</b> tab, then drag pieces from the browser onto the grid. Pieces with doors on their outside walls show yellow sockets that snap to matching doorways on other pieces (green when joined), R turns a piece and Delete removes it. A layout stores references, so when you edit a piece (Edit on its card) every layout using it updates by itself. <b>Split view</b> shows the other tab beside the one you are working in and <b>Dock 3D</b> keeps the 3D view live next to the editor. Layouts and custom buildings can be saved into folders too.</p>
<p><b>Fast orbit:</b> in big scenes the preview draws at half resolution while you orbit, zoom or move, then sharpens a moment after you stop. Press <b>Fast orbit</b> to turn it off.</p>
<p><b>Ground and lighting:</b> the <b>Ground</b> list under What to make puts a terrain you saved in the content browser under the building (the building sits on a flat pad, and the sliders choose which spot and how much of the map to show). The <b>Lit preview</b> box on interior levels darkens faces away from the lights, which is most useful in Walk mode. <b>New footprints:</b> Cross, H-shape, Offset blocks and Tower on podium are in the Footprint shape list. Pieces and layouts in the content browser get small 3D pictures after a moment.</p>
<p><b>The Terrain Tool window (native plugin):</b> once the native plugin is built, a Terrain Tool button with the logo appears in the editor toolbar (and in the Terrain Tool menu). Click it, choose the exported albedo.png, the landscape, the material and which material layer each Terrain Tool layer paints (guessed for you, changeable), then press Paint.</p>
<p><b>The albedo, two ways:</b> <i>Show albedo on landscape</i> puts the exported albedo on the landscape as a plain colour material, so an artist blocking out can see where each layer goes and get a feel for the map's style and theme. <i>Paint with the material layers</i> then uses it as the template for your own landscape material (from your game or an SDK): each Terrain Tool layer shows its albedo colour, you link it to a material layer, and the plugin paints. By default this uses the exact layer maps; tick the albedo-colour option to read the colours of the albedo.png itself instead, which picks up any hand edits you made to it.</p>
<p><b>Foliage tab:</b> in the Terrain Tool window, open the Foliage tab, choose foliage_instances.json from the export, pick a static mesh for each plant type (empty keeps the block-out mesh) and press Accept. The plugin fills the Foliage tool with those meshes and places every plant. To use your own meshes, first set up your mod's content folder, import the meshes into it (for example Content/YourMod/Maps/Environment/Foliage), then pick them in the tab.</p>
<p><b>Painting landscape layers (needs the native plugin):</b> export a Landscape pack, import the landscape, select your landscape material or material instance in the Content Browser, then run Terrain Tool &gt; Paint the landscape layers. The plugin reads the material's own layer names, pairs each Terrain Tool texture with one by name (Wheat to WheatField, Asphalt to Roads, Grass to Grass, Hedge to Hedges, Mud/Dirt to Mud, anything unmatched to the base blend layer), shows the pairing in the Output Log, and paints. Foliage_Remover and Wetness are left empty. To change a pairing put a layer_map.json such as {"Wheat": "WheatField"} in the export folder. Existing layer info assets named like <i>Carentan_Grass_LayerInfo</i> are reused, otherwise new ones are made under your mod folder. Select a different material to target another map's layers.</p>
<p><b>Which Unreal versions:</b> the Python plugin is written for Unreal 4.25 up to UE5 (it switches between the older level library and the UE5 editor subsystems, and does not depend on version-specific registry calls). The native C++ plugin is written against 4.25 to 5.x with header and property fallbacks, but it must be compiled for each engine, so run BUILD_NATIVE.bat once per engine you use. These have not been tested in every version yet: if a build or a command fails, copy the red lines from the build window or the Output Log.</p>
<p><b>Unreal versions and foliage:</b> the Unreal plugin (Studio &gt; Install Unreal plugin) can put plants into the Foliage tool as real foliage instances only in <b>Unreal 4.26 and later</b> (4.26, 4.27, UE5 and the Squad SDK). Unreal 4.25, which the Harsh Doorstop kit uses, has no way to do this from scripts. There the plugin places each plant type as one instanced actor (TT_Foliage_&lt;type&gt;), makes the foliage types for painting, and you swap meshes on that actor. The plugin's log says so when it runs on 4.25. Painting the landscape's material layers automatically is not possible from scripts in any Unreal version; the plugin paints the landscape from the exported picture instead.</p>
<p><b>Presets:</b> the Templates list in the plan editor has about 45 ready-made room sets in groups (spaceship, medical, office, military and prison, fantasy, civilian, industrial, level design such as junctions, loops and arenas). Room types now include classroom, library, gym, kitchen, bar, shop, bathroom, bedroom, living room, reception, server room, vault, barracks, throne room, chapel, arena, morgue, warehouse racking, garage and workshop, each with its own furniture. New interior themes are warehouse, factory, school, hotel, church, castle keep and sci-fi laboratory, each with an example level.</p>
<p><b>Playtesting a layout:</b> in Walk mode press <b>E</b> in front of a door to open it. Sliding and plain doors open, locked doors refuse, and breakable doors give way after three presses. In the plan editor the <b>Analysis</b> list shows travel time from the player start (with walk and sprint times to each marker), how exposed each spot is, and the traffic between your markers, which shows choke points. <b>Array</b> repeats the selection along a row, <b>Templates</b> inserts ready-made room sets, <b>Measure</b> and <b>Scale refs</b> help check sizes. <b>Screenshot</b> and <b>Turntable</b> save a picture or a 6 second video. The Tour button walks through the main controls. Exports now include LODs, a suggested fracture preset for the building's material, and light colours in the Unreal script.</p>
<p><b>Walk mode:</b> press <b>Walk</b> above the 3D view to stand inside the building at the player start (or the first room). Click the view to capture the mouse, then WASD moves, the mouse looks, <b>Shift</b> sprints, <b>Ctrl</b> crouches, <b>Z</b> toggles prone and <b>Space</b> jumps (or stands up from prone). You collide with walls, floors, stairs and furniture, can step up about 45 cm, and can't stand up where there is no headroom. Esc releases the mouse and Walk again leaves. Ceilings turn on automatically so the scale feels right.</p>
<p><b>Resize:</b> select a piece in the layout (or work in the Piece tab) and press <b>Longer</b>, <b>Shorter</b>, <b>Wider</b> or <b>Narrower</b>. The step is set beside them. The piece stretches from its middle, so walls extend, doorways and furniture on the far side move, and every piece attached beyond it in the layout slides along to keep the doorways joined. Pieces on the other side stay put. The change goes into the library piece, so every copy of it updates. <b>Layouts with several decks:</b> use the Deck arrows to move between decks, and Raise piece or Lower piece to change a piece's deck. <b>Export modular</b> saves each piece as its own FBX with SOCKET_ meshes at the doorways, a sockets.json, the layout's placements as a CSV, and import scripts for Unreal and Unity (the Unity one is untested).</p>
<p><strong>Fly camera:</strong> the Fly camera button in the 3D view switches to a free perspective camera that works like the Unreal viewport. Hold the right mouse button to look around and use W A S D to move, Q and E to go down and up, and Shift to go faster. Scroll to move forward and back, or scroll while holding the right button to change speed. Left-drag steers, middle-drag slides. Reset view returns to the normal orbit view. Gizmos, painting and the physics brush are not available in the fly camera.</p>
<p><strong>More plan editor tools:</strong> <b>Select</b> boxes items to move, copy (Ctrl+C / V), mirror or save as a prefab. <b>Set type</b> gives a room a purpose (armoury, cell, medbay and so on) and fills it with matching furniture. <b>Curved tunnel</b> works like the terrain spline tool: click points or drag to paint, double-click, Enter or right-click to finish, Backspace removes the last point, and the yellow dots can be dragged afterwards. <b>Platform / gantry</b> drags a raised deck with posts and rails. <b>Observation glass</b> is a floor-to-ceiling pane, <b>Change opening</b> cycles a door or window type, and <b>Breakable wall</b> flags a wall for destruction (dashed red). The ceiling list adds lowered corridors, beams, overhead pipes or a stepped vault, and <b>Dress rooms</b> scatters theme props, hazard stripes and grime. <b>Place marker</b> adds player starts, enemy spawns, cover, objectives, patrol points and exits, <b>Sightlines</b> shows what can be seen from the cursor, <b>Dark spots</b> shades areas far from a light, <b>Check flow</b> finds unreachable or too-narrow rooms and <b>Walk test</b> lets you walk the plan with WASD. Packs also contain a Gameplay folder (markers, rooms, doors, lights, breakable walls and navigation links) and one FBX per room under Rooms, ready to snap together.</p>
<p><strong>Building Maker</strong> (the fourth card on the start page, or File &gt; Building maker) makes packs of block-out buildings. Pick a style (Afghan, Italian, European, Soviet, Japanese, American with a downtown option, African, Middle Eastern), set the floors, width, depth, footprint shape, roof, windows, balconies and stairs, then press <strong>Randomise</strong> for new variants. <strong>Export all as FBX pack</strong> downloads a zip of one FBX per building plus a manifest and import notes, for Unreal, Unity or anything else. Buildings are in metres with the floor at zero and the door facing +Y; each FBX carries simple collision boxes and one material per colour. <strong>Inside</strong> makes the walls hollow with floors, rooms and a stairwell; <strong>Condition</strong> makes damaged or ruined versions with breaches and rubble. <strong>Physics</strong> (toolbar) brings a building down for real. Every wall, floor, roof and column is a separate part with its own weight (from its material) and strength, and the parts are grouped into storeys as in Red Faction: when a storey can no longer carry what is above it, that storey and everything above it turn into falling rigid bodies that hit, break and bury what is below. Broken parts shatter into irregular clustered chunks (Voronoi fracture, smallest at the point of impact); Walls take damage in layers: plaster chips first, then the brick (repeated hits add up). With <em>Brick walls crumble along the bricks</em> on, a wall whose plaster has gone is rebuilt from courses of bricks, so blasts and hits leave stepped, ragged holes instead of clean cuts. <em>Stud framing</em> instead strips a wall back to wooden studs. <em>Fracture amount</em> sets how much, from parts that break off whole (0) to heavy shattering (1), like Chaos in Unreal. Parts cut off from the ground fall too, and floors and roofs with nothing under them drop. Pick a tool, then click the building: an <em>Explosive</em> (power and radius), a <em>Wrecking ball</em>, a <em>Heavy object</em> (concrete block, shipping container, car, boulder, steel beam or slab, dropped from a height or thrown at a speed so it lands against the side), or <em>Knock out</em> / <em>Remove</em> a single part. Turn on <em>Show stress</em> to see which storeys are close to failing, use slow motion to watch it, and press <strong>Freeze and keep</strong> when you like the look: the building stays exactly as it fell, and Export writes it out as it is (undo takes you back to the standing building). A toolbar across the top of the preview works like Unreal's viewport bar: <strong>Select / Move / Rotate / Paint</strong> (Q, W, E, B), World or Local gizmo axes, grid snap and its size, rotation snap and its angle, undo and redo, and a trail toggle. Click a piece to select it (Shift adds), drag the gizmo arrows or ring or drag a piece across the ground, and <strong>right-click</strong> for copy, paste, duplicate, delete, mirror (flip or mirror-copy across the building), turn 90, 45 and 180 degrees, drop to the floor and select-all-like-this. Ctrl+C, V, D, Z, Y, A, Delete and the arrow keys work too, and the Selection panel gives exact numbers. Manual edits last until you change a setting or press Randomise, so export first. The <strong>Paint</strong> tool shows a brush that sits on the walls and roof in 3D and leaves an orange trail of everything you have painted. Drag over the preview to blast exactly where you want: walls break into ragged panels, unsupported floors and roofs collapse or hang tilted, concrete columns and rebar stay standing and rubble piles up. Right-drag turns the view, Alt or <em>Erase</em> removes damage, and your painting is kept per building while you change other settings. <strong>What to make</strong> also switches to a <em>modular kit</em> (wall, window, door, corner, roof and stair parts as separate meshes) or to <em>props</em> (fences, walls, hedges, sandbags, sheds, stalls, vehicles, street furniture). <strong>Street preview</strong> and <strong>Export street</strong> line the buildings up on both sides of a road in one FBX, with a CSV of where each one sits. Choose <em>Custom building (draw your own plan)</em> under What to make to design a building from the ground up: the plan editor is a snap grid (0.5, 1 or 2 m) where you drag out rooms, draw walls, click walls to add doors, double doors, windows and big windows, and place U-shaped or straight stairs (R turns them). Add floors, copy a floor to the next one, pick the style, storey height and roof, then <em>Build in 3D</em>. The result is a normal building, so you can edit it, destroy it with physics and export it.</p>
<h3>Importing a heightmap</h3>
<p>Press the <strong>Import heightmap</strong> button on the toolbar (also at the top of the World and Landscape panels, and under File), or drag a PNG or JPG height image onto the window.</p>
<h3>Moving the panels around</h3>
<p>Every panel (the mode panel, Viewport, Outliner and Details) has a tab. Drag a tab onto the left, right, top or bottom part of another panel to dock it there, onto the middle of a panel or its row of tabs to join it as a tab, onto the very edge of the window to dock it along that whole side, or outside the panels to float it in its own window. Drag the thin bars between panels to resize them. <strong>Window</strong> shows or hides panels, saves the layout under a name, loads a saved one, and resets to the default. The <strong>?</strong> on a panel's tab row opens the help for that panel, where the explanations that used to sit beside the controls now live. Press <kbd>F</kbd> to look at the selected thing.</p>
'''
EDITIONS = [('er2', 'Easy Red 2', 'ER2-Terrain-Tool', 'ER2 Terrain Tool.html'),
            ('ohd', 'Operation: Harsh Doorstop', 'OHD-Terrain-Tool', 'OHD Terrain Tool.html'),
            ('squad', 'Squad SDK', 'Squad-Terrain-Tool', 'Squad Terrain Tool.html'),
            ('unreal', 'Unreal Engine 4 / 5', 'Unreal-Terrain-Tool', 'Unreal Terrain Tool.html')]
files = ['index.html']
write(OUT + '/index.html', read(HERE + '/index.html').replace('<!--ICON-->', ICON).replace('/*STUDIO*/', kit))
for key, label, folder, name in EDITIONS:
    s = read(f'src/editions/{folder}/{name}')
    a = s.index('</head>')
    s = s[:a] + ICON + '\n<style>\n' + css + '</style>\n' + s[a:]
    b = s.rindex('</body>')
    s = s[:b] + "<script>window.STUDIO={key:'%s',label:'%s',guide:'guide_%s.html'}</script>\n<script>\n%s</script>\n<script>\n%s</script>\n<script>\n%s</script>\n" % (key, label, key, dock, kit, js) + s[b:]
    # a project file says which edition saved it, so a double-clicked file opens in the right one
    app = 'er2terrain' if key == 'er2' else 'ohdterrain'
    old = "const meta={app:'%s',version:4," % app
    assert s.count(old) == 1, key
    s = s.replace(old, "const meta={app:'%s',version:4,edition:'%s'," % (app, key))
    # the cursor readout in the status bar uses the units chosen in Preferences
    old = "if(p)$('info').textContent=`${Math.round(p[0]*cellM())} m, ${Math.round(p[1]*cellM())} m · height ${(getH(...p)*maxH()).toFixed(1)} m ("
    assert s.count(old) == 1, key
    s = s.replace(old, "if(p)$('info').textContent=`${Studio.len(p[0]*cellM(),0)}, ${Studio.len(p[1]*cellM(),0)} · height ${Studio.len(getH(...p)*maxH())} (")
    write(f'{OUT}/{key}.html', s)
    g = read(f'src/editions/{folder}/User Guide.html')
    mark = '<h2 id="start">'
    assert g.count(mark) == 1
    write(f'{OUT}/guide_{key}.html', g.replace(mark, LAYOUT + mark))
    files += [f'{key}.html', f'guide_{key}.html']

# ---- the building maker page: it borrows the editor's FBX writer, zip writer and shape library ----
src = read('src/editions/Unreal-Terrain-Tool/Unreal Terrain Tool.html')


def between(a, b):
    i = src.index(a)
    return src[i:src.index(b, i)]


lib = '\n'.join([between('const CRC=', '\n'), between('function download(', '\n'), between('function crc32(d){', 'function staticMeshActors(')])
# the Unreal import script in the export zip gives the meshes the same shared colour materials as the plugin
_py = read(os.path.join(HERE, '..', '..', 'desktop', 'plugin', 'TerrainToolStudio', 'Content', 'Python', 'terraintool.py'))
_col = _py[_py.index('# ---- colours: begin'):_py.index('# ---- colours: end ----')]
assert '`' not in _col and '${' not in _col and chr(92) not in _col
page = read(HERE + '/maker.html').replace('/*DOCK*/', dock).replace('/*STUDIO*/', kit).replace('#TT_COLOURS#', _col).replace('<!--ICON-->', ICON).replace('/*LIB*/', lib).replace('/*HISTORY*/', read(HERE + '/../history.js')).replace('/*MAKER*/', read(HERE + '/maker.js') + chr(10) + read(HERE + '/furnish.js') + chr(10) + read(HERE + '/physics.js') + chr(10) + read(HERE + '/glview.js'))
write(OUT + '/maker.html', page)
files.append('maker.html')
write(OUT + '/setup.html', read(HERE + '/setup_guide.html'))
files.append('setup.html')

# ---- the desktop program takes the same pages (see desktop/) ----
app = os.path.normpath(os.path.join(HERE, '..', '..', 'desktop', 'app'))
shutil.rmtree(app, ignore_errors=True)
os.makedirs(app)
for f in files:
    shutil.copy(os.path.join(OUT, f), os.path.join(app, f))
print('pages ready for the desktop program in', app)
