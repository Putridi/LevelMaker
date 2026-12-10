# Run after patch_swaps.py: meshes that are already in the Unreal project are not imported again.
# Every library item of level.json gets a 'hash' (of its FBX). build_level.py keeps a list of what it put in the project
# (Saved/TerrainToolStudio/imported_meshes.json: asset path -> hash). A mesh whose name is already in the project with the
# same hash (or one this list does not know, from an older export) is reused; one with the same name but other geometry is
# imported under name_<hash> so the earlier map keeps its mesh. Only new meshes are imported, coloured and given the atlas.
# TT_PLAN_ONLY makes the script write the list of files to import (TT_PLAN_FILE) and stop: the native plugin imports those.
import json
import re

path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'imported_meshes.json' not in s, 'already applied'


def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (s.count(old), old[:90])
    s = s.replace(old, new)


# ---- the export: a hash for each mesh in level.json ----
rep("  const swaps={_help:'Between the empty quotes put the path of your own static mesh",
    "  const fh=t=>{let h=2166136261;for(let k=0;k<t.length;k++){h^=t.charCodeAt(k);h=Math.imul(h,16777619)}return(h>>>0).toString(16).padStart(8,'0')};\n"
    "  const HASH={};for(const i of level.library)if(!i.ref){const f=files.find(q=>q[0]===`${dir}/Meshes/${i.name}.fbx`);if(f&&typeof f[1]==='string')HASH[i.name]=fh(f[1]+(i.col||''))}\n"
    "  const swaps={_help:'Between the empty quotes put the path of your own static mesh")
rep("library:level.library.map(({parts,fbx:_full,col:_col,...i})=>i)", "library:level.library.map(({parts,fbx:_full,col:_col,...i})=>HASH[i.name]?{...i,hash:HASH[i.name]}:i)")

# ---- the script ----
m = re.search(r'const UNREAL_SCRIPT=("(?:[^"\\]|\\.)*");', s)
py = json.loads(m.group(1))


def prep(old, new, count=1):
    global py
    assert py.count(old) == count, (py.count(old), old[:90])
    py = py.replace(old, new)


prep("def import_blocks():\n", '''REGISTRY = os.path.join(unreal.Paths.project_saved_dir(), 'TerrainToolStudio', 'imported_meshes.json')
PLAN = {}   # level mesh name -> (name in the project, True when it still has to be imported)


def registry():
    try:
        with open(REGISTRY, encoding='utf-8') as handle:
            found = json.load(handle)
    except Exception:
        found = {}
    found.setdefault('meshes', {})
    found.setdefault('pending', [])
    return found


def save_registry(found):
    try:
        os.makedirs(os.path.dirname(REGISTRY), exist_ok=True)
        with open(REGISTRY, 'w', encoding='utf-8') as handle:
            json.dump(found, handle, indent=1)
    except Exception as error:
        unreal.log_warning('Terrain tool: could not write ' + REGISTRY + ': ' + str(error))


def plan_meshes():
    """Which meshes are already in the project. Same name and same shape: reuse it. Same name, other shape (an earlier
    map): import this one as name_<hash> and leave the old one alone. Not there: import it."""
    known = registry()['meshes']
    lib = unreal.EditorAssetLibrary
    PLAN.clear()
    for item in data['library']:
        name = item['name']
        if item.get('ref') or name in swaps:
            continue
        digest = item.get('hash')
        path = FOLDER + '/' + name
        if REIMPORT_BLOCKS or not lib.does_asset_exist(path):
            PLAN[name] = (name, True)
        elif not digest or known.get(path) in (None, digest):
            PLAN[name] = (name, False)
        else:
            alias = name + '_' + digest[:6]
            PLAN[name] = (alias, not lib.does_asset_exist(FOLDER + '/' + alias))
    return PLAN


def pname(item):
    return PLAN.get(item['name'], (item['name'], False))[0]


def mesh_path(item):
    return FOLDER + '/' + pname(item)


def write_plan():
    """For the native plugin: the files that still have to be imported, and under which names."""
    plan = plan_meshes()
    out = []
    for item in data['library']:
        if item['name'] not in plan or not plan[item['name']][1]:
            continue
        name = plan[item['name']][0]
        out.append({'file': os.path.join(HERE, 'Meshes', item['name'] + '.fbx'), 'folder': FOLDER, 'name': name})
        col = os.path.join(HERE, 'Meshes', 'Collision', item['name'] + '_Col.fbx')
        if item.get('collision') == 'mesh' and os.path.exists(col):
            out.append({'file': col, 'folder': FOLDER + '/Collision', 'name': name + '_Col'})
    found = registry()
    found['pending'] = [FOLDER + '/' + v[0] for v in plan.values() if v[1]]
    save_registry(found)
    reused = sum(1 for v in plan.values() if not v[1])
    with open(globals()['TT_PLAN_FILE'], 'w', encoding='utf-8') as handle:
        json.dump({'import': out, 'reused': reused}, handle)
    unreal.log('Terrain tool: %d meshes to import, %d already in the project and reused' % (len(plan) - reused, reused))


def import_blocks():
''')
prep("""    tasks = []
    for item in data['library']:
        if item.get('ref') or item['name'] in swaps:
            continue
        if unreal.EditorAssetLibrary.does_asset_exist(FOLDER + '/' + item['name']) and not REIMPORT_BLOCKS:
            continue
""", """    tasks = []
    plan_meshes()
    pending = registry()['pending']   # imported a moment ago by the native plugin
    fresh = set()
    for item in data['library']:
        if item.get('ref') or item['name'] in swaps:
            continue
        if FOLDER + '/' + pname(item) in pending:
            fresh.add(item['name'])
        if not PLAN[item['name']][1]:
            continue
        fresh.add(item['name'])
""")
prep("        task.destination_name = item['name']\n", "        task.destination_name = pname(item)\n")
prep("            ctask.destination_name = item['name'] + '_Col'\n", "            ctask.destination_name = pname(item) + '_Col'\n")
prep("""    if not globals().get('TT_SKIP_COLOURS'):
        colour_meshes([FOLDER + '/' + i['name'] for i in data['library'] if not i.get('ref') and i['name'] not in swaps], MATERIALS)
    setup_atlas([FOLDER + '/' + i['name'] for i in data['library'] if not i.get('ref') and i['name'] not in swaps], MATERIALS)
    return len(tasks)""", """    new_paths = [mesh_path(i) for i in data['library'] if i['name'] in fresh]
    if not globals().get('TT_SKIP_COLOURS'):
        colour_meshes(new_paths, MATERIALS)
    if new_paths:
        setup_atlas(new_paths, MATERIALS)
    found = registry()
    for item in data['library']:
        if item['name'] in PLAN and item.get('hash'):
            if item['name'] in fresh:
                found['meshes'][mesh_path(item)] = item['hash']
            else:
                found['meshes'].setdefault(mesh_path(item), item['hash'])
    found['pending'] = []
    save_registry(found)
    unreal.log('Terrain tool: %d meshes were already in the project and are used as they are; %d are new' % (len(PLAN) - len(fresh), len(fresh)))
    return len(fresh)""")
# every place that loads a level mesh uses the project name
for old in ("    path = swaps.get(item['name']) or item.get('ref') or FOLDER + '/' + item['name']",):
    prep(old, "    path = swaps.get(item['name']) or item.get('ref') or mesh_path(item)")
prep("        mesh = unreal.EditorAssetLibrary.load_asset(FOLDER + '/' + item['name'])", "        mesh = unreal.EditorAssetLibrary.load_asset(mesh_path(item))")
prep("unreal.EditorAssetLibrary.load_asset(FOLDER + '/Collision/' + item['name'] + '_Col')", "unreal.EditorAssetLibrary.load_asset(FOLDER + '/Collision/' + pname(item) + '_Col')")
prep("            mesh = lib.load_asset(FOLDER + '/' + item['name'])", "            mesh = lib.load_asset(mesh_path(item))")
assert py.rstrip().endswith('main()')
py = py.rstrip()[:-len('main()')] + "if globals().get('TT_PLAN_ONLY'):\n    write_plan()\nelse:\n    main()\n"
# the plan must exist before check_meshes / setup_collision are used by main (import_blocks makes it first)

s = s[:m.start(1)] + json.dumps(py) + s[m.end(1):]
if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('reuse: meshes already in the project are not imported again')
