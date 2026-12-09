# Run after patch_materials.py: lets the Unreal plugin run build_level.py with its own folders.
# The plugin sets TT_LEVEL_DIR (folder with level.json), TT_MESH_FOLDER and TT_MATERIAL_FOLDER (Content Browser paths)
# and TT_QUIET before running it. Run by hand, the script behaves exactly as before.
import json
import re

path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
m = re.search(r'const UNREAL_SCRIPT=("(?:[^"\\]|\\.)*");', s)
py = json.loads(m.group(1))
assert 'TT_MESH_FOLDER' not in py, 'already applied'


def prep(old, new, count=1):
    global py
    assert py.count(old) == count, (py.count(old), old[:80])
    py = py.replace(old, new)


prep("HERE = os.path.dirname(os.path.abspath(__file__))", "HERE = globals().get('TT_LEVEL_DIR') or os.path.dirname(os.path.abspath(__file__))")
n = py.count("FOLDER + '/Materials'")
assert n == 2, n
py = py.replace("FOLDER + '/Materials'", "MATERIALS")
prep("FOLDER = data['content']\n", "FOLDER = (globals().get('TT_MESH_FOLDER') or data['content']).rstrip('/')\nMATERIALS = (globals().get('TT_MATERIAL_FOLDER') or FOLDER + '/Materials').rstrip('/')\n")

# ---- scale self-check: compares the imported meshes and the landscape with what the export assumed ----
prep("def main():\n    imported = import_blocks()\n", """MESH_FIX = 1.0   # set by check_meshes when the importer scaled every mesh the same wrong way


def check_meshes():
    # compares each imported block-out mesh with the size level.json says it has. A unit mix-up in the importer
    # shows as the same wrong ratio on (nearly) every mesh; then every placement is corrected by that ratio.
    global MESH_FIX
    lib = unreal.EditorAssetLibrary
    ratios = []
    for item in data['library']:
        if item.get('ref') or item['name'] in swaps or item['kind'] in ('plant', 'rock', 'bridge') or not item.get('size'):
            continue
        try:
            mesh = lib.load_asset(FOLDER + '/' + item['name'])
            if not isinstance(mesh, unreal.StaticMesh):
                continue
            box = mesh.get_bounding_box()
            have = max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z)
            want = max(item['size'])
            if have > 0 and want > 0:
                ratios.append(have / want)
        except Exception:
            pass
    if len(ratios) < 3:
        return ''
    ratios.sort()
    mid = ratios[len(ratios) // 2]
    agree = sum(1 for r in ratios if abs(r / mid - 1) < 0.05) / float(len(ratios))
    unreal.log('Terrain tool scale check: %d meshes, imported size is %.3f x the exported size (%d%% agree)' % (len(ratios), mid, round(agree * 100)))
    if abs(mid - 1) > 0.1 and agree >= 0.8:
        MESH_FIX = mid
        return 'The importer scaled the meshes by %.3f, so every placement is corrected by that.\\n' % mid
    return ''


def check_landscape():
    # The buildings, walls, plants and markers sit at their true heights from Terrain Studio. When the landscape in the editor
    # is taller or flatter than that (for example imported with another Scale Z), they would float or sink. So measure the
    # landscape and move everything up or down by exactly the difference at its own spot, keeping its height above the ground.
    info = data.get('map')
    cls = getattr(unreal, 'LandscapeProxy', None)
    if not info or cls is None:
        return ''
    land = next((a for a in levels.get_all_level_actors() if isinstance(a, cls)), None)
    if land is None:
        return 'There is no landscape in the open level, so the heights could not be checked. Import it first.\\n'
    origin, ext = land.get_actor_bounds(False)
    low, high = origin.z - ext.z, origin.z + ext.z
    want_low, want_high = info.get('hmin'), info.get('hmax')
    scale = land.get_actor_scale3d()
    loc = land.get_actor_location()
    unreal.log('Terrain tool scale check: landscape Scale Z %.3f, Location %.0f, %.0f, %.0f; its height in the editor is %.0f to %.0f cm; in Terrain Studio %s to %s cm' % (scale.z, loc.x, loc.y, loc.z, low, high, want_low, want_high))
    notes = ''
    if abs(loc.x + info['size'] / 2.0) > 100 or abs(loc.y + info['size'] / 2.0) > 100:
        notes += 'The landscape Location is %.0f, %.0f but should be %.0f, %.0f, so things will be shifted sideways.\\n' % (loc.x, loc.y, -info['size'] / 2.0, -info['size'] / 2.0)
    if want_low is None or want_high - want_low < 100 or high - low < 1:
        return notes
    k = (high - low) / (want_high - want_low)
    if abs(k - 1) < 0.02 and abs(low - want_low) < 50:
        return notes
    grounds = data.get('ground') or {}
    moved = 0
    for name, rows in data['place'].items():
        base = grounds.get(name)
        for n, row in enumerate(rows):
            g = base[n] if base and n < len(base) else row[2]
            row[2] += low + (g - want_low) * k - g
            moved += 1
    for item in data.get('markers', []):
        item['z'] += low + (item['z'] - want_low) * k - item['z']
    notes += 'Your landscape is %.0f%% as tall as in Terrain Studio (%.0f m of height, Scale Z %.1f), so %d buildings, plants and markers were moved to sit on it, keeping their height above the ground.\\n' % (k * 100, (high - low) / 100.0, scale.z, moved)
    unreal.log('Terrain tool: ' + notes)
    return notes

def main():
    imported = import_blocks()
""")
prep("    if item['name'] not in swaps or item['kind'] == 'plant':\n        return location, rotation, unreal.Vector(sx, sy, sz)\n",
     "    if item['name'] not in swaps or item['kind'] == 'plant':\n        k = 1.0 if item['kind'] == 'plant' or item.get('ref') else MESH_FIX\n        return location, rotation, unreal.Vector(sx / k, sy / k, sz / k)\n")
prep("    collision_problems = setup_collision()\n", "    collision_problems = setup_collision()\n    scale_notes = check_meshes() + check_landscape()\n")
prep("Meshes whose collision needs a look: {} (collision_report.csv)'.format(", "Meshes whose collision needs a look: {} (collision_report.csv)\\n{}'.format(")
prep("skipped, collision_problems)", "skipped, collision_problems, scale_notes)")
prep("    colour_meshes([FOLDER + '/' + i['name'] for i in data['library'] if not i.get('ref') and i['name'] not in swaps], MATERIALS)\n",
     "    if not globals().get('TT_SKIP_COLOURS'):\n        colour_meshes([FOLDER + '/' + i['name'] for i in data['library'] if not i.get('ref') and i['name'] not in swaps], MATERIALS)\n")
prep("                if 'Atlas' in str(slot.get_editor_property('material_slot_name')):\n",
     "                cur = slot.get_editor_property('material_interface')\n                if 'Atlas' in str(slot.get_editor_property('material_slot_name')) or (cur is not None and 'Atlas' in cur.get_name() and cur != mat):\n")
prep("    unreal.EditorDialog.show_message(", "    if not globals().get('TT_QUIET'):\n        unreal.EditorDialog.show_message(")
old_js = "JSON.stringify({content:folder,library:"
assert s.count(old_js) == 1
s = s.replace(old_js, "JSON.stringify({content:folder,ground:Object.fromEntries(Object.entries(level.place).map(([k,rows])=>[k,rows.map(r=>Math.round(getH((r[0]/100+mapM()/2)/mapM()*(N-1),(r[1]/100+mapM()/2)/mapM()*(N-1))*maxH()*100))])),map:{size:+(mapM()*100).toFixed(1),maxH:+(maxH()*100).toFixed(1),...(()=>{let a=1,b=0;for(const v of H){if(v<a)a=v;if(v>b)b=v}return{hmin:+(a*maxH()*100).toFixed(1),hmax:+(b*maxH()*100).toFixed(1)}})()},library:")
m = re.search(r'const UNREAL_SCRIPT=("(?:[^"\\]|\\.)*");', s)
s = s[:m.start(1)] + json.dumps(py) + s[m.end(1):]
if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('plugin hooks: build_level.py takes folders from the plugin')
