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
    try:
        lib = unreal.EditorAssetLibrary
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
        tex.set_editor_property('filter', unreal.TextureFilter.TF_NEAREST)
        tex.set_editor_property('mip_gen_settings', unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS)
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
        n = 0
        for p in paths:
            mesh = lib.load_asset(p) if lib.does_asset_exist(p) else None
            if not isinstance(mesh, unreal.StaticMesh):
                continue
            changed = False
            for i, slot in enumerate(mesh.get_editor_property('static_materials')):
                if 'Atlas' in str(slot.get_editor_property('material_slot_name')):
                    mesh.set_material(i, mat)
                    changed = True
            if changed:
                lib.save_loaded_asset(mesh)
                n += 1
        unreal.log('Terrain tool: %d meshes share the one atlas material M_TT_AtlasMaster' % n)
        return n
    except Exception as error:
        unreal.log_warning('Terrain tool: atlas material not made (%s); the meshes keep their own colours.' % error)
        return 0
""")
s = s[:m.start(1)] + json.dumps(py) + s[m.end(1):]

if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('materials: terrain level meshes share the colour atlas')
