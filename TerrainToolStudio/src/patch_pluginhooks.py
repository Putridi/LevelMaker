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
prep("    unreal.EditorDialog.show_message(", "    if not globals().get('TT_QUIET'):\n        unreal.EditorDialog.show_message(")
s = s[:m.start(1)] + json.dumps(py) + s[m.end(1):]
if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('plugin hooks: build_level.py takes folders from the plugin')
