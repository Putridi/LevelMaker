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
    # the landscape must have the Location and Scale from import_settings.txt, or nothing lines up with it
    info = data.get('map')
    cls = getattr(unreal, 'LandscapeProxy', None)
    if not info or cls is None:
        return ''
    land = next((a for a in levels.get_all_level_actors() if isinstance(a, cls)), None)
    if land is None:
        return 'There is no landscape in the open level. Import it first (Location and Scale from import_settings.txt).\\n'
    want_z = info['maxH'] / 512.0
    scale = land.get_actor_scale3d()
    loc = land.get_actor_location()
    want_loc = (-info['size'] / 2.0, -info['size'] / 2.0, info['maxH'] / 2.0)
    unreal.log('Terrain tool scale check: landscape Scale Z %.4f (the export expects %.4f), Location %.0f, %.0f, %.0f (expects %.0f, %.0f, %.0f)' % (scale.z, want_z, loc.x, loc.y, loc.z, want_loc[0], want_loc[1], want_loc[2]))
    notes = ''
    if abs(scale.z / want_z - 1) > 0.03:
        notes += 'Landscape Scale Z is %.2f but the buildings and plants are placed for %.2f (true heights, %.0f m tall).\\n' % (scale.z, want_z, info['maxH'] / 100.0)
    if abs(loc.x - want_loc[0]) > 100 or abs(loc.y - want_loc[1]) > 100 or abs(loc.z - want_loc[2]) > 100:
        notes += 'Landscape Location is %.0f, %.0f, %.0f but should be %.0f, %.0f, %.0f.\\n' % (loc.x, loc.y, loc.z, want_loc[0], want_loc[1], want_loc[2])
    if notes:
        yes = getattr(getattr(unreal, 'AppReturnType', None), 'YES', None)
        kind = getattr(getattr(unreal, 'AppMsgType', None), 'YES_NO', None)
        if yes is not None and kind is not None:
            ask = unreal.EditorDialog.show_message('Terrain tool: landscape does not match', notes + '\\nSet the landscape Location and Scale Z to the right values now?', kind)
            if ask == yes:
                land.set_actor_scale3d(unreal.Vector(scale.x, scale.y, want_z))
                land.set_actor_location(unreal.Vector(want_loc[0], want_loc[1], want_loc[2]), False, False)
                unreal.log('Terrain tool: landscape Location and Scale Z set.')
                return 'The landscape Location and Scale Z were corrected.\\n'
        unreal.log_warning('Terrain tool: ' + notes)
    return notes


def main():
    imported = import_blocks()
""")
prep("    if item['name'] not in swaps or item['kind'] == 'plant':\n        return location, rotation, unreal.Vector(sx, sy, sz)\n",
     "    if item['name'] not in swaps or item['kind'] == 'plant':\n        k = 1.0 if item['kind'] == 'plant' or item.get('ref') else MESH_FIX\n        return location, rotation, unreal.Vector(sx / k, sy / k, sz / k)\n")
prep("    collision_problems = setup_collision()\n", "    collision_problems = setup_collision()\n    scale_notes = check_meshes() + check_landscape()\n")
prep("Meshes whose collision needs a look: {} (collision_report.csv)'.format(", "Meshes whose collision needs a look: {} (collision_report.csv)\\n{}'.format(")
prep("skipped, collision_problems)", "skipped, collision_problems, scale_notes)")
prep("    unreal.EditorDialog.show_message(", "    if not globals().get('TT_QUIET'):\n        unreal.EditorDialog.show_message(")
old_js = "JSON.stringify({content:folder,library:"
assert s.count(old_js) == 1
s = s.replace(old_js, "JSON.stringify({content:folder,map:{size:+(mapM()*100).toFixed(1),maxH:+(maxH()*100).toFixed(1)},library:")
m = re.search(r'const UNREAL_SCRIPT=("(?:[^"\\]|\\.)*");', s)
s = s[:m.start(1)] + json.dumps(py) + s[m.end(1):]
if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('plugin hooks: build_level.py takes folders from the plugin')
