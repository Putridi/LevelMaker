# Run after patch_perf.py: one material for the terrain level's meshes. The level's own meshes are written with the
# shared colour atlas (FBX_ATLAS, see patch_atlas.py), the same fixed palette the Building Maker uses, so walls,
# rocks, bridges, details and library buildings all point at one texture, T_TT_Atlas.png, and one material.
# build_level.py imports the texture once, makes M_TT_AtlasMaster and puts it in every "Atlas" slot.
import json
import re

path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'atlasLevel' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep("""  const files=level.library.filter(i=>!i.ref).flatMap(i=>[[`${dir}/Meshes/${i.name}.fbx`,i.fbx||fbx(i.name,i.parts)],""",
    """  // atlasLevel: every mesh the level writes uses the shared colour atlas (one texture, one material in the engine)
  const was=FBX_ATLAS;FBX_ATLAS=atlasNew();let files;
  try{files=level.library.filter(i=>!i.ref).flatMap(i=>[[`${dir}/Meshes/${i.name}.fbx`,i.fbx||fbx(i.name,i.parts)],""")
rep("""...(i.col?[[`${dir}/Meshes/Collision/${i.name}_Col.fbx`,i.col.replace(/SM_TT_Bld_lib\\w*?_Col/g,i.name+'_Col')]]:[])]);
""", """...(i.col?[[`${dir}/Meshes/Collision/${i.name}_Col.fbx`,i.col.replace(/SM_TT_Bld_lib\\w*?_Col/g,i.name+'_Col')]]:[])])}finally{FBX_ATLAS=was}
  if(files.some(f=>typeof f[1]==='string'&&f[1].includes('T_TT_Atlas.png')))files.push([`${dir}/Meshes/T_TT_Atlas.png`,atlasPNGBytes()]);
""")

m = re.search(r'const UNREAL_SCRIPT=("(?:[^"\\]|\\.)*");', s)
py = json.loads(m.group(1))


def prep(old, new):
    global py
    assert py.count(old) == 1, (py.count(old), old[:80])
    py = py.replace(old, new)


prep("""    colour_meshes([FOLDER + '/' + i['name'] for i in data['library'] if not i.get('ref') and i['name'] not in swaps], FOLDER + '/Materials')
    return len(tasks)
""", """    colour_meshes([FOLDER + '/' + i['name'] for i in data['library'] if not i.get('ref') and i['name'] not in swaps], FOLDER + '/Materials')
    setup_atlas([FOLDER + '/' + i['name'] for i in data['library'] if not i.get('ref') and i['name'] not in swaps], FOLDER + '/Materials')
    return len(tasks)


def setup_atlas(paths, mat_folder):
    # one material for every mesh: the colour atlas texture (the same picture in every export) on one master material
    png = os.path.join(HERE, 'Meshes', 'T_TT_Atlas.png')
    if not os.path.exists(png):
        return 0
    lib = unreal.EditorAssetLibrary
    try:
        tools = unreal.AssetToolsHelpers.get_asset_tools()
        tex_path = mat_folder + '/T_TT_Atlas'
        if not lib.does_asset_exist(tex_path):
            task = unreal.AssetImportTask()
            task.filename = png
            task.destination_path = mat_folder
            task.automated = True
            task.save = True
            task.replace_existing = True
            tools.import_asset_tasks([task])
        tex = lib.load_asset(tex_path)
        for key, value in (('filter', unreal.TextureFilter.TF_NEAREST), ('mip_gen_settings', unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS)):
            try:
                tex.set_editor_property(key, value)
            except Exception as error:
                unreal.log_warning('Terrain tool: atlas texture setting %s not changed (%s)' % (key, error))
        lib.save_loaded_asset(tex)
        mat_path = mat_folder + '/M_TT_AtlasMaster'
        mat = lib.load_asset(mat_path) if lib.does_asset_exist(mat_path) else None
        if mat is None:
            mel = unreal.MaterialEditingLibrary
            mat = tools.create_asset('M_TT_AtlasMaster', mat_folder, unreal.Material, unreal.MaterialFactoryNew())
            sample = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -400, 0)
            sample.set_editor_property('texture', tex)
            mel.connect_material_property(sample, 'RGB', unreal.MaterialProperty.MP_BASE_COLOR)
            rough = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -400, 250)
            rough.set_editor_property('r', 0.9)
            mel.connect_material_property(rough, '', unreal.MaterialProperty.MP_ROUGHNESS)
            mel.recompile_material(mat)
            lib.save_loaded_asset(mat)
    except Exception as error:
        unreal.log_warning('Terrain tool: atlas material not made (%s); the meshes keep their own materials.' % error)
        return 0
    # every mesh is done on its own, so one that fails cannot leave the rest without a material
    n = 0
    bad = []
    for p in paths:
        try:
            mesh = lib.load_asset(p) if lib.does_asset_exist(p) else None
            if not isinstance(mesh, unreal.StaticMesh):
                continue
            changed = False
            for i, slot in enumerate(mesh.get_editor_property('static_materials')):
                cur = slot.get_editor_property('material_interface')
                if _tt_hex(slot.get_editor_property('material_slot_name')) or (cur and _tt_hex(cur.get_name())):
                    continue   # a flat colour: colour_meshes (or the plugin) gives it its instance
                if cur != mat:
                    mesh.set_material(i, mat)
                    changed = True
            if changed:
                lib.save_loaded_asset(mesh)
                n += 1
        except Exception as error:
            bad.append(p.split('/')[-1])
            unreal.log_warning('Terrain tool: could not give %s the atlas material: %s' % (p, error))
    unreal.log('Terrain tool: %d meshes share the one atlas material M_TT_AtlasMaster%s' % (n, ('; NOT done for: ' + ', '.join(bad[:20])) if bad else ''))
    return n
""")
s = s[:m.start(1)] + json.dumps(py) + s[m.end(1):]

if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('materials: terrain level meshes share the colour atlas')
