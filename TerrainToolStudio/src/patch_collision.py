# Run after patch_atlas.py: collision in the terrain tool's Unreal level ("Swappable level", build_level.py).
# A bridge or dam is one curved mesh; as a single UCX_ shape Unreal would fill it in (under arches, between
# buttresses), so these meshes carry no UCX_ and use their own triangles as collision (Complex As Simple).
# Building Maker buildings in the terrain library bring their collision mesh (<name>_Col) along, and the
# script sets it as the building's Complex Collision Mesh. Box pieces (walls, houses, rocks) keep their exact
# UCX_ boxes. The script also logs what each mesh ends up with and writes collision_report.csv.
import json
import re

path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert "collision:'complex'" not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep("add('SM_TT_'+word(p.name),()=>({kind:'block',group:'Bridges',size:[p.len*100,p.depth*100,p.height*100],parts:[MESHP.part(p,p.x,p.y,z)]}),",
    "add(((b,k)=>{while(library.has(b+(k?'_'+k:'')))k++;return b+(k?'_'+k:'')})('SM_TT_'+word(p.name),0),()=>({kind:'block',group:p.dam!==undefined?'Dams':'Bridges',size:[p.len*100,p.depth*100,p.height*100],parts:[{...MESHP.part(p,p.x,p.y,z),collide:false}],collision:'complex'}),")
rep("...(full?{fbx:full.fbx}:{})", "...(full?{fbx:full.fbx,...(full.col?{col:full.col,collision:'mesh'}:{})}:{})")
rep("files=level.library.filter(i=>!i.ref).map(i=>[`${dir}/Meshes/${i.name}.fbx`,i.fbx||fbx(i.name,i.parts)]);",
    "files=level.library.filter(i=>!i.ref).flatMap(i=>[[`${dir}/Meshes/${i.name}.fbx`,i.fbx||fbx(i.name,i.parts)],...(i.col?[[`${dir}/Meshes/Collision/${i.name}_Col.fbx`,i.col.replace(/SM_TT_Bld_lib\\w*?_Col/g,i.name+'_Col')]]:[])]);")
rep("library:level.library.map(({parts,fbx:_full,...i})", "library:level.library.map(({parts,fbx:_full,col:_col,...i})")
rep("  if(!e||!L||e.ver!==L.ver)return null;return{fbx:e.fbx,size:{w:L.w,d:L.d,h:L.h}}}",
    "  if(!e||!L||e.ver!==L.ver)return null;return{fbx:e.fbx,col:e.col||null,size:{w:L.w,d:L.d,h:L.h}}}")

# ---- build_level.py ----
m = re.search(r'const UNREAL_SCRIPT=("(?:[^"\\]|\\.)*");', s)
py = json.loads(m.group(1))


def prep(old, new):
    global py
    assert py.count(old) == 1, old[:80]
    py = py.replace(old, new)


# a Building Maker building brings its collision mesh: Meshes/Collision/<name>_Col.fbx, imported with it
prep("""        task.options = options
        tasks.append(task)
    if tasks:
""", """        task.options = options
        tasks.append(task)
        col = os.path.join(HERE, 'Meshes', 'Collision', item['name'] + '_Col.fbx')
        if item.get('collision') == 'mesh' and os.path.exists(col):
            ctask = unreal.AssetImportTask()
            ctask.filename = col
            ctask.destination_path = FOLDER + '/Collision'
            ctask.destination_name = item['name'] + '_Col'
            ctask.automated = True
            ctask.save = True
            ctask.replace_existing = True
            ctask.options = options
            tasks.append(ctask)
    if tasks:
""")
prep("""def main():
""", """def mesh_tool(name, *args):
    # UE5: StaticMeshEditorSubsystem; UE4: EditorStaticMeshLibrary
    libs = []
    try:
        libs.append(unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem))
    except Exception:
        pass
    libs.append(getattr(unreal, 'EditorStaticMeshLibrary', None))
    for lib in libs:
        if lib is not None and hasattr(lib, name):
            try:
                return getattr(lib, name)(*args)
            except Exception:
                pass
    return None


def setup_collision():
    # 'complex': the mesh's own triangles (bridges, dams); 'mesh': the <name>_Col mesh; otherwise its UCX_ boxes.
    # Simple shapes the importer made by itself are removed where complex collision is used, or they would win.
    report, bad = [], []
    for item in data['library']:
        if item.get('ref') or item['name'] in swaps or item['kind'] == 'plant':
            continue
        mesh = unreal.EditorAssetLibrary.load_asset(FOLDER + '/' + item['name'])
        if not isinstance(mesh, unreal.StaticMesh):
            continue
        mode = item.get('collision', 'simple')
        col = unreal.EditorAssetLibrary.load_asset(FOLDER + '/Collision/' + item['name'] + '_Col') if mode == 'mesh' else None
        try:
            setup = mesh.get_editor_property('body_setup')
            if mode in ('mesh', 'complex'):
                mesh_tool('remove_collisions', mesh)
                if setup:
                    setup.set_editor_property('collision_trace_flag', unreal.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
                if col is not None:
                    mesh_tool('remove_collisions', col)
                    mesh.set_editor_property('complex_collision_mesh', col)
                    unreal.EditorAssetLibrary.save_loaded_asset(col)
            unreal.EditorAssetLibrary.save_loaded_asset(mesh)
        except Exception as error:
            unreal.log_warning('Terrain tool: collision not set up on %s: %s' % (item['name'], error))
        simple = mesh_tool('get_simple_collision_count', mesh) or 0
        if mode == 'mesh':
            state, good = ('collision mesh ' + col.get_name()) if col is not None else 'collision mesh MISSING', col is not None and simple == 0
        elif mode == 'complex':
            state, good = 'its own triangles', simple == 0
        else:
            state, good = '%d simple shapes' % simple, simple > 0 or item['kind'] == 'rock'
        report.append((item['name'], mode, state, good))
        if not good:
            bad.append(item['name'])
            unreal.log_warning('Terrain tool: collision of %s: %s  <- check it in the Static Mesh editor' % (item['name'], state))
    try:
        with open(os.path.join(HERE, 'collision_report.csv'), 'w') as f:
            f.write('mesh,collision,what,ok\\n')
            for r in report:
                f.write('%s,%s,%s,%s\\n' % (r[0], r[1], r[2], 'yes' if r[3] else 'NO'))
    except Exception:
        pass
    unreal.log('Terrain tool collision: %d meshes checked, %d need a look%s' % (len(report), len(bad), (': ' + ', '.join(bad[:10])) if bad else ''))
    return len(bad)


def main():
""")
prep("""    imported = import_blocks()
    removed = clear_actors()""", """    imported = import_blocks()
    collision_problems = setup_collision()
    removed = clear_actors()""")
prep("""\\nMarkers placed: {}\\nNot placed: {}'.format(imported, removed, spawned, instanced, markers, skipped)""",
     """\\nMarkers placed: {}\\nNot placed: {}\\nMeshes whose collision needs a look: {} (collision_report.csv)'.format(imported, removed, spawned, instanced, markers, skipped, collision_problems)""")
s = s[:m.start(1)] + json.dumps(py) + s[m.end(1):]

if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('patch_collision: bridges and dams collide with their own triangles, library buildings with their _Col mesh')
