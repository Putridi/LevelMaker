# Run after patch_palette.py: build_level.py can place the level in three batches so a big map does not clog the PC:
#   1 foliage (plants and rocks), 2 buildings, 3 details (walls, blocks, bridges, street details, markers).
# TT_STAGES (set by the plugin window, or at the top of build_level.py) lists the batches to run, for example
# 'foliage' or 'buildings,details'. Nothing set means all three, as before. A batch imports only its own meshes, places
# only its own actors and, when run again, replaces only its own actors (they are tagged TerrainToolBlockout:<batch>).
import re, json
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
m = re.search(r'const UNREAL_SCRIPT=("(?:[^"\\]|\\.)*");', s)
py = json.loads(m.group(1))
assert 'TT_STAGES' not in py, 'already applied'


def prep(old, new, count=1):
    global py
    assert py.count(old) == count, (py.count(old), old[:80])
    py = py.replace(old, new)


prep("levels = unreal.EditorLevelLibrary\n", r"""levels = unreal.EditorLevelLibrary

# ---- batches: 1 foliage, 2 buildings, 3 details. Set TT_STAGES = 'foliage' (or 'buildings', 'details', or a list such as
# 'buildings,details') to run one batch at a time. Leave it unset to do everything at once. ----
STAGE_NAMES = ('foliage', 'buildings', 'details')


def stage_of(item):
    if item['kind'] in ('plant', 'rock'):
        return 'foliage'
    if item['kind'] == 'building':
        return 'buildings'
    return 'details'


_wanted = globals().get('TT_STAGES') or STAGE_NAMES
if isinstance(_wanted, str):
    _wanted = [w for w in _wanted.replace(' ', '').lower().split(',') if w]
STAGES = [w for w in STAGE_NAMES if w in _wanted] or list(STAGE_NAMES)
ALL_STAGES = len(STAGES) == len(STAGE_NAMES)
data['library'] = [i for i in data['library'] if stage_of(i) in STAGES]
if 'details' not in STAGES:
    data['markers'] = []
""")
prep("    old = [a for a in levels.get_all_level_actors() if TAG in [str(t) for t in a.tags]]\n",
     "    wanted = [TAG] if ALL_STAGES else [TAG + ':' + name for name in STAGES]\n    old = [a for a in levels.get_all_level_actors() if any(w in [str(t) for t in a.tags] for w in wanted)]\n")
prep("        actor.set_editor_property('tags', [TAG])\n        actor.set_folder_path('TerrainTool/Markers')", "        actor.set_editor_property('tags', [TAG, TAG + ':details'])\n        actor.set_folder_path('TerrainTool/Markers')")
prep("                actor.set_editor_property('tags', [TAG])\n", "                actor.set_editor_property('tags', [TAG, TAG + ':' + stage_of(item)])\n")
prep(r"    unreal.log('Terrain tool finished.\n' + message)" + "\n",
     r"    if not ALL_STAGES:" + "\n" + r"        message = 'Batch: ' + ', '.join(STAGES) + ' (run the other batches too: foliage, buildings, details)\n' + message" + "\n" + r"    unreal.log('Terrain tool finished.\n' + message)" + "\n")
m = re.search(r'const UNREAL_SCRIPT=("(?:[^"\\]|\\.)*");', s)
s = s[:m.start(1)] + json.dumps(py) + s[m.end(1):]
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('batches: the level script can place foliage, buildings and details one batch at a time')
