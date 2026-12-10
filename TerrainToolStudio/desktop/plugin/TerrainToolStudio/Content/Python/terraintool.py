# Terrain Tool Studio helpers for the Unreal editor.
#   terraintool.paint()       paint the open level's landscape from an export's albedo.png
#   terraintool.import_fbx()  import every .fbx in an export folder into /Game/TerrainTool, with their colours
#   terraintool.colour_folder('/Game/MyPack')  give meshes imported by hand their colours (one master material)
# Both ask for the export folder. You can also pass it: terraintool.paint(r'C:\Users\you\Desktop\My terrain_UE4_2017')
import json
import os
import unreal

PAINT_FOLDER = '/Game/TerrainToolPaint'
FBX_FOLDER = '/Game/TerrainTool'
FOLIAGE_FOLDER = '/Game/TerrainToolFoliage'


# ---- UE4 and UE5 (Squad SDK included): UE5 moved level and asset calls into editor subsystems; UE4 only has the older libraries ----
def _sub(name):
    cls = getattr(unreal, name, None)
    if cls is None:
        return None
    try:
        return unreal.get_editor_subsystem(cls)
    except Exception:
        return None


def level_actors():
    sub = _sub('EditorActorSubsystem')
    return sub.get_all_level_actors() if sub else unreal.EditorLevelLibrary.get_all_level_actors()


def spawn_actor(cls, location, rotation=None):
    rotation = rotation or unreal.Rotator(roll=0, pitch=0, yaw=0)
    sub = _sub('EditorActorSubsystem')
    return sub.spawn_actor_from_class(cls, location, rotation) if sub else unreal.EditorLevelLibrary.spawn_actor_from_class(cls, location, rotation)


def destroy_actor(actor):
    sub = _sub('EditorActorSubsystem')
    return sub.destroy_actor(actor) if sub else unreal.EditorLevelLibrary.destroy_actor(actor)


def editor_world():
    sub = _sub('UnrealEditorSubsystem')
    return sub.get_editor_world() if sub else unreal.EditorLevelLibrary.get_editor_world()


def pick_folder(title):
    """Asks for a folder. Tries a PowerShell dialog (reliable on Windows), then tkinter, then the Windows shell dialog."""
    problems = []
    if os.name == 'nt':
        try:
            import subprocess
            script = ("Add-Type -AssemblyName System.Windows.Forms; $f = New-Object System.Windows.Forms.FolderBrowserDialog; "
                      "$f.Description = '" + title.replace("'", "") + "'; $f.ShowNewFolderButton = $false; "
                      "$top = New-Object System.Windows.Forms.Form; $top.TopMost = $true; "
                      "if ($f.ShowDialog($top) -eq 'OK') { [Console]::Out.Write($f.SelectedPath) }")
            flags = 0x08000000  # no console window
            out = subprocess.run(['powershell', '-NoProfile', '-STA', '-Command', script], capture_output=True, text=True, creationflags=flags)
            path = (out.stdout or '').strip()
            if path:
                return path
            if out.returncode == 0:
                return None  # the user closed the dialog
            problems.append('powershell: ' + (out.stderr or '').strip()[:200])
        except Exception as e:
            problems.append('powershell: %s' % e)
    try:
        import tkinter
        from tkinter import filedialog
        root = tkinter.Tk()
        root.withdraw()
        root.attributes('-topmost', True)
        path = filedialog.askdirectory(title=title)
        root.destroy()
        if path:
            return path
        return None
    except Exception as e:
        problems.append('tkinter: %s' % e)
    try:
        import ctypes
        from ctypes import wintypes

        class BROWSEINFO(ctypes.Structure):
            _fields_ = [('hwndOwner', wintypes.HWND), ('pidlRoot', ctypes.c_void_p), ('pszDisplayName', wintypes.LPWSTR),
                        ('lpszTitle', wintypes.LPCWSTR), ('ulFlags', wintypes.UINT), ('lpfn', ctypes.c_void_p),
                        ('lParam', wintypes.LPARAM), ('iImage', ctypes.c_int)]
        shell = ctypes.windll.shell32
        shell.SHBrowseForFolderW.restype = ctypes.c_void_p
        info = BROWSEINFO()
        info.pszDisplayName = ctypes.create_unicode_buffer(260)
        info.lpszTitle = title
        info.ulFlags = 0x41
        pidl = shell.SHBrowseForFolderW(ctypes.byref(info))
        if not pidl:
            return None
        buf = ctypes.create_unicode_buffer(260)
        shell.SHGetPathFromIDListW(ctypes.c_void_p(pidl), buf)
        return buf.value or None
    except Exception as e:
        problems.append('windows dialog: %s' % e)
    unreal.log_warning('Could not open a folder dialog (' + ' | '.join(problems) + ').')
    return None


def _folder(folder, title):
    folder = folder or pick_folder(title)
    if not folder:
        unreal.log_warning('No folder chosen. Give the folder in the command, for example:  py import terraintool; terraintool.place_foliage(r\'C:\\path\\to\\export\')')
    return folder


def use_folder(folder):
    """Every asset goes inside the mod's own content folder (only that is packaged by the SDK). The export says which one in content_folder.txt."""
    global PAINT_FOLDER, FBX_FOLDER, FOLIAGE_FOLDER
    note = os.path.join(folder, 'content_folder.txt')
    root = ''
    if os.path.isfile(note):
        with open(note) as handle:
            root = handle.read().strip().rstrip('/')
    if root.startswith('/Game/') and root != '/Game/TerrainToolBlockout':
        PAINT_FOLDER, FBX_FOLDER, FOLIAGE_FOLDER = root + '/Paint', root + '/Meshes', root + '/Foliage'
    elif os.path.isfile(os.path.join(folder, 'sdk.txt')):
        # only SDK mods need this: an SDK packages nothing outside the mod's own folder
        unreal.log_warning('The export is not set to a mod folder (Unreal content folder in the tool). Assets go to ' + FBX_FOLDER + ' which the SDK will NOT package. Set it to /Game/<YourMod>/Maps/Environment and export again.')
    unreal.log('Assets will be imported under ' + (root or '/Game/TerrainTool*'))


# ---- colours: begin (patch_sites.py copies this block into the level script, keep it free of double quotes and backslashes) ----
def _tt_hex(text):
    text = str(text or '')
    at = text.find('M_TT_')
    if at < 0:
        return None
    h = text[at + 5:at + 11]
    return h.lower() if len(h) == 6 and all(c in '0123456789abcdefABCDEF' for c in h) else None


def _tt_linear(h):
    def ch(v):
        v = int(v, 16) / 255.0
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return unreal.LinearColor(ch(h[0:2]), ch(h[2:4]), ch(h[4:6]), 1.0)


def colour_meshes(paths, mat_folder):
    # Every flat colour of the tool (material M_TT_rrggbb) becomes an instance of one master material, so the
    # meshes keep their colours whatever the FBX importer made of them, and share a few cheap materials.
    lib = unreal.EditorAssetLibrary
    mel = getattr(unreal, 'MaterialEditingLibrary', None)
    if mel is None:
        unreal.log_warning('Terrain tool: turn on Editor Scripting Utilities to give the meshes their colours.')
        return 0
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    master_path = mat_folder + '/M_TT_Master'
    master = lib.load_asset(master_path) if lib.does_asset_exist(master_path) else None
    if master is None:
        master = tools.create_asset('M_TT_Master', mat_folder, unreal.Material, unreal.MaterialFactoryNew())
        colour = mel.create_material_expression(master, unreal.MaterialExpressionVectorParameter, -400, 0)
        colour.set_editor_property('parameter_name', 'Colour')
        colour.set_editor_property('default_value', unreal.LinearColor(0.5, 0.5, 0.5, 1.0))
        mel.connect_material_property(colour, '', unreal.MaterialProperty.MP_BASE_COLOR)
        rough = mel.create_material_expression(master, unreal.MaterialExpressionScalarParameter, -400, 200)
        rough.set_editor_property('parameter_name', 'Roughness')
        rough.set_editor_property('default_value', 0.9)
        mel.connect_material_property(rough, '', unreal.MaterialProperty.MP_ROUGHNESS)
        mel.recompile_material(master)
        lib.save_loaded_asset(master)
    made = {}
    changed = 0
    for path in paths:
        try:
            mesh = lib.load_asset(path)
            if not isinstance(mesh, unreal.StaticMesh):
                continue
            dirty = False
            for i, slot in enumerate(mesh.get_editor_property('static_materials')):
                mat = slot.get_editor_property('material_interface')
                h = _tt_hex(slot.get_editor_property('material_slot_name')) or (_tt_hex(mat.get_name()) if mat else None)
                if not h:
                    continue
                inst = made.get(h)
                if inst is None:
                    inst_path = mat_folder + '/MI_TT_' + h
                    inst = lib.load_asset(inst_path) if lib.does_asset_exist(inst_path) else None
                    if inst is None:
                        inst = tools.create_asset('MI_TT_' + h, mat_folder, unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
                        mel.set_material_instance_parent(inst, master)
                        mel.set_material_instance_vector_parameter_value(inst, 'Colour', _tt_linear(h))
                        lib.save_loaded_asset(inst)
                    made[h] = inst
                if mat != inst:
                    mesh.set_material(i, inst)
                    dirty = True
            if dirty:
                lib.save_loaded_asset(mesh)
                changed += 1
        except Exception as error:
            unreal.log_warning('Terrain tool: could not colour %s: %s' % (path, error))
    unreal.log('Terrain tool: %d meshes now use %d colour instances of %s' % (changed, len(made), master_path))
    return changed
# ---- colours: end ----


def _imported(task_list):
    out = []
    for t in task_list:
        try:
            out += [str(x) for x in t.get_editor_property('imported_object_paths')]
        except Exception:
            pass
    return out


def colour_folder(content_folder='/Game/TerrainTool'):
    """Gives every mesh under a Content Browser folder its colours (one master material, an instance per colour).
    Use it on meshes imported by hand, for example a Building Maker pack:  terraintool.colour_folder('/Game/MyPack')"""
    paths = [p.split('.')[0] for p in unreal.EditorAssetLibrary.list_assets(content_folder, recursive=True)]
    return colour_meshes(paths, content_folder.rstrip('/') + '/Materials')


def _import(task_list):
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    tools.import_asset_tasks(task_list)


def paint(folder=None):
    folder = _folder(folder, 'Choose the export folder that holds albedo.png')
    if not folder:
        return
    use_folder(folder)
    albedo = os.path.join(folder, 'albedo.png')
    if not os.path.isfile(albedo):
        unreal.log_error('albedo.png is not in ' + folder)
        return
    lib = unreal.EditorAssetLibrary
    mel = unreal.MaterialEditingLibrary
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    land = None
    for a in level_actors():
        if isinstance(a, unreal.LandscapeProxy):
            land = a
            break
    if land is None:
        unreal.log_error('No landscape in the open level. Import the landscape first.')
        return
    origin, ext = land.get_actor_bounds(False)
    minx, miny, size = origin.x - ext.x, origin.y - ext.y, ext.x * 2.0
    unreal.log('Landscape corner %.0f, %.0f  size %.0f cm' % (minx, miny, size))
    task = unreal.AssetImportTask()
    task.filename = albedo
    task.destination_path = PAINT_FOLDER
    task.destination_name = 'T_TT_Albedo'
    task.automated = True
    task.replace_existing = True
    task.save = True
    _import([task])
    tex = lib.load_asset(PAINT_FOLDER + '/T_TT_Albedo')
    if tex is None:
        unreal.log_error('Could not import albedo.png')
        return
    tex.set_editor_property('never_stream', True)
    lib.save_loaded_asset(tex)
    name = 'M_TT_LandscapePaint'
    if lib.does_asset_exist(PAINT_FOLDER + '/' + name):
        lib.delete_asset(PAINT_FOLDER + '/' + name)
    mat = tools.create_asset(name, PAINT_FOLDER, unreal.Material, unreal.MaterialFactoryNew())

    def node(cls, x, y):
        return mel.create_material_expression(mat, cls, x, y)
    wp = node(unreal.MaterialExpressionWorldPosition, -1100, 0)
    mask = node(unreal.MaterialExpressionComponentMask, -900, 0)
    for k, v in (('r', True), ('g', True), ('b', False), ('a', False)):
        mask.set_editor_property(k, v)
    shift = node(unreal.MaterialExpressionConstant2Vector, -900, 160)
    shift.set_editor_property('r', -minx)
    shift.set_editor_property('g', -miny)
    add = node(unreal.MaterialExpressionAdd, -700, 0)
    scale = node(unreal.MaterialExpressionMultiply, -500, 0)
    scale.set_editor_property('const_b', 1.0 / size)
    sample = node(unreal.MaterialExpressionTextureSample, -250, 0)
    sample.set_editor_property('texture', tex)
    rough = node(unreal.MaterialExpressionConstant, -250, 300)
    rough.set_editor_property('r', 0.95)
    mel.connect_material_expressions(wp, '', mask, '')
    mel.connect_material_expressions(mask, '', add, 'A')
    mel.connect_material_expressions(shift, '', add, 'B')
    mel.connect_material_expressions(add, '', scale, 'A')
    mel.connect_material_expressions(scale, '', sample, 'UVs')
    mel.connect_material_property(sample, 'RGB', unreal.MaterialProperty.MP_BASE_COLOR)
    mel.connect_material_property(rough, '', unreal.MaterialProperty.MP_ROUGHNESS)
    mel.recompile_material(mat)
    lib.save_loaded_asset(mat)
    land.set_editor_property('landscape_material', mat)
    unreal.log('Done. The landscape now uses ' + PAINT_FOLDER + '/' + name + '. Save the level.')


def import_fbx(folder=None):
    folder = _folder(folder, 'Choose the export folder that holds the .fbx files')
    if not folder:
        return
    use_folder(folder)
    tasks = []
    for root, _dirs, files in os.walk(folder):
        if os.sep + 'LODs' in root + os.sep:
            continue
        for f in files:
            if f.lower().endswith('.fbx'):
                t = unreal.AssetImportTask()
                t.filename = os.path.join(root, f)
                # the foliage paste file looks for its colour materials in this folder
                t.destination_path = FOLIAGE_FOLDER if 'foliage_materials' in f.lower() else FBX_FOLDER
                t.automated = True
                t.replace_existing = True
                t.save = True
                tasks.append(t)
    if not tasks:
        unreal.log_warning('No .fbx files found in ' + folder)
        return
    _import(tasks)
    colour_meshes(_imported(tasks), FBX_FOLDER + '/Materials')
    unreal.log('Imported %d FBX files into %s' % (len(tasks), FBX_FOLDER))


# which words in a Terrain Tool layer name point at which words in an engine material's layer name (first match wins)
LAYER_WORDS = [
    (('asphalt', 'road', 'path', 'gravel', 'track', 'tarmac'), ('road', 'asphalt', 'path', 'gravel')),
    (('wheat', 'stubble', 'crop', 'maize', 'plough', 'field', 'vine'), ('wheat', 'field', 'crop', 'farm', 'plough')),
    (('hedge',), ('hedge', 'bush')),
    (('building', 'concrete', 'pavement', 'floor'), ('building', 'concrete', 'pavement')),
    (('mud', 'dirt', 'earth', 'sand', 'soil'), ('mud', 'dirt', 'earth', 'soil', 'sand')),
    (('water', 'wet'), ('wet', 'water')),
    (('grass', 'pasture', 'orchard', 'forest', 'meadow', 'lawn'), ('grass', 'meadow', 'lawn', 'forest')),
    (('rock', 'cliff', 'stone'), ('rock', 'cliff', 'stone')),
    (('snow',), ('snow',)),
]
SKIP_LAYERS = ('remover', 'blend')  # never painted by guesswork: Foliage_Remover stops foliage, Material Blend is the base


def _guess_layer(tool_name, engine_layers):
    low = tool_name.lower()
    if 'remover' in low:
        return next((n for n in engine_layers if 'remover' in n.lower()), None)
    if low in ('buildings', 'roads'):
        exact = next((n for n in engine_layers if n.lower() == low), None)
        if exact:
            return exact
    for mine, theirs in LAYER_WORDS:
        if any(w in low for w in mine):
            for name in engine_layers:
                nl = name.lower()
                if any(w in nl for w in theirs) and not any(w in nl for w in SKIP_LAYERS):
                    return name
    return None


def _selected_material():
    try:
        for asset in unreal.EditorUtilityLibrary.get_selected_assets():
            if isinstance(asset, unreal.MaterialInterface):
                return asset
    except Exception:
        pass
    return None


def paint_layers(folder=None, material=None, landscape=None, mapping=None, source='weights'):
    """Paints the landscape's own material layers from the export's weight maps.
    Select the landscape material (or material instance) you want in the Content Browser first, or pass its path as material=.
    source='weights' paints from the exact layer maps; source='albedo' reads the colours of albedo.png and links each colour to a layer
    (use it when the albedo was touched up by hand). Needs the native plugin (TerrainToolStudioNative)."""
    if not hasattr(unreal, 'TerrainToolNative'):
        unreal.log_error('Painting material layers needs the native plugin. In Terrain Tool Studio open Studio > Open native Unreal plugin folder, build it with BUILD_NATIVE.bat and restart Unreal.')
        return
    folder = _folder(folder, 'Choose the export folder that holds the layers folder')
    if not folder:
        return
    use_folder(folder)
    meta = os.path.join(folder, 'layers', 'layers.json')
    if not os.path.isfile(meta):
        unreal.log_error('layers/layers.json is not in ' + folder + '. Use "Landscape pack" in the tool to export again.')
        return
    with open(meta) as handle:
        info = json.load(handle)
    size = int(info['size'])
    land = None
    for a in level_actors():
        if isinstance(a, unreal.LandscapeProxy) and (landscape is None or a.get_path_name() == landscape):
            land = a
            break
    if land is None:
        unreal.log_error('No landscape in the open level. Import the landscape first.')
        return
    mat = None
    if isinstance(material, str):
        mat = unreal.EditorAssetLibrary.load_asset(material)
    elif material is not None:
        mat = material
    if mat is None:
        mat = _selected_material()
    if mat is not None:
        land.set_editor_property('landscape_material', mat)
        unreal.log('Landscape material set to ' + mat.get_path_name())
    else:
        unreal.log('Using the landscape\'s current material. (Select a material in the Content Browser first to switch it.)')
    engine_layers = [str(n) for n in unreal.TerrainToolNative.get_material_layer_names(land)]
    if not engine_layers:
        unreal.log_error('The landscape material has no landscape layers. Select a landscape material that uses Layer Blend / Layer Sample nodes.')
        return
    unreal.log('Material layers: ' + ', '.join(engine_layers))
    base = next((n for n in engine_layers if 'blend' in n.lower()), engine_layers[0])
    override = {}
    map_file = os.path.join(folder, 'layer_map.json')
    if os.path.isfile(map_file):
        with open(map_file) as handle:
            override = json.load(handle)
    used = {}
    pairs = {}
    indep = set(info.get('independent', []))
    for tool_name in list(info['layers']) + list(info.get('independent', [])):
        if mapping is not None:
            target = mapping.get(tool_name)
            if not target:
                unreal.log('  %s -> (not painted)' % tool_name)
                continue
        else:
            target = override.get(tool_name) or _guess_layer(tool_name, engine_layers)
            if target is None and tool_name in info.get('independent', []):
                unreal.log('  %s -> (no matching layer, not painted)' % tool_name)
                continue
            target = target or base
        used.setdefault(target, []).append(tool_name)
        pairs[tool_name] = target
        unreal.log('  %s -> %s' % (tool_name, target))
    unreal.log('(To change a pairing, make layer_map.json in the export folder, e.g. {"Wheat": "WheatField"}, and run again.)')
    layer_dir = FBX_FOLDER.rsplit('/', 1)[0] + '/Layers'
    lib = unreal.EditorAssetLibrary
    infos = {}
    try:
        # list the assets by name rather than by class: the class-based registry calls changed in UE 5.1 and again after
        for path in unreal.EditorAssetLibrary.list_assets('/Game', recursive=True, include_folder=False):
            name = path.rsplit('/', 1)[-1].split('.')[0]
            if name.lower().endswith('_layerinfo'):
                infos[name] = path
    except Exception as error:
        unreal.log_warning('Could not search for existing layer infos (%s); new ones will be made.' % error)
    matname = (mat.get_name() if mat is not None else '').split('_')[-1]
    with unreal.ScopedSlowTask(len(engine_layers), 'Painting landscape layers') as task:
        task.make_dialog(True)
        for name in engine_layers:
            task.enter_progress_frame(1, name)
            existing = None
            fits = [(k, d) for k, d in infos.items() if k.lower().endswith('_%s_layerinfo' % name.lower())]
            fits.sort(key=lambda kd: 0 if matname and matname.lower() in kd[0].lower() else 1)  # prefer the same material's own layer info
            if fits:
                existing = lib.load_asset(fits[0][1])
            unreal.TerrainToolNative.ensure_layer_info(land, name, existing, layer_dir)
            tools = used.get(name, [])
            if source == 'albedo' and not (tools and all(t in indep for t in tools)):
                continue  # the colour pass below paints this layer; only the footprint-based FoliageRemover comes from its own map
            total = None
            for tool_name in tools:
                with open(os.path.join(folder, 'layers', tool_name + '.r8'), 'rb') as handle:
                    raw = handle.read()
                total = raw if total is None else bytes(min(255, a + b) for a, b in zip(total, raw))
            if total is None:
                total = bytes(size * size)
            step = 128
            for y in range(0, size, step):
                rows = min(step, size - y)
                unreal.TerrainToolNative.paint_landscape_layer(land, name, 0, y, size, rows, list(total[y * size:(y + rows) * size]))
    if source == 'albedo':
        albedo = os.path.join(folder, 'albedo.png')
        colours, targets = [], []
        for tool_name, hexcol in zip(info['layers'], info.get('colors', [])):
            if hexcol and tool_name in pairs and tool_name not in indep:
                h = hexcol.lstrip('#')
                colours.append(unreal.Color(r=int(h[0:2], 16), g=int(h[2:4], 16), b=int(h[4:6], 16), a=255))
                targets.append(pairs[tool_name])
        every = [n for n in engine_layers if not (used.get(n) and all(t in indep for t in used[n]))]
        ok = unreal.TerrainToolNative.paint_from_albedo(land, albedo, colours, targets, every, 18.0)
        unreal.log('Painted from the albedo colours.' if ok else 'Painting from the albedo failed (is the albedo.png there, and is it a PNG?).')
    unreal.log('Done painting %d layers. Save the level (File > Save All) to keep the paint and any layer infos.' % len(engine_layers))


def _foliage_type(label, mesh):
    """a Foliage-mode entry for a plant type. Change its Mesh later and every placed instance follows."""
    folder = FOLIAGE_FOLDER + '/Types'
    path = folder + '/FT_' + label
    lib = unreal.EditorAssetLibrary
    if lib.does_asset_exist(path):
        kind = lib.load_asset(path)
    else:
        factory = unreal.FoliageType_InstancedStaticMeshFactory() if hasattr(unreal, 'FoliageType_InstancedStaticMeshFactory') else None
        kind = unreal.AssetToolsHelpers.get_asset_tools().create_asset('FT_' + label, folder, unreal.FoliageType_InstancedStaticMesh, factory)
    if kind is not None:
        kind.set_editor_property('mesh', mesh)
        lib.save_asset(path)
    return kind


def _instanced_actor(label, mesh, rows):
    """one actor per plant type that holds every plant as an instance of one mesh: change its Static Mesh to swap them all"""
    name = 'TT_Foliage_' + label
    for old in level_actors():
        if old.get_actor_label() == name:
            destroy_actor(old)
    actor = spawn_actor(unreal.StaticMeshActor, unreal.Vector(0, 0, 0))
    actor.set_actor_label(name)
    actor.set_folder_path('TerrainToolFoliage')
    comp = unreal.new_object(unreal.HierarchicalInstancedStaticMeshComponent, outer=actor, name='Plants_' + label)
    comp.set_static_mesh(mesh)
    actor.add_instance_component(comp)
    try:
        comp.attach_to_component(actor.root_component, 'None', unreal.AttachmentRule.KEEP_RELATIVE, unreal.AttachmentRule.KEEP_RELATIVE,
                                 unreal.AttachmentRule.KEEP_RELATIVE, False)
    except Exception:
        comp.attach_to_component(parent=actor.root_component)
    comp.register_component()
    for r in rows:
        sx, sy, sz = (r[4], r[5], r[6]) if len(r) > 6 else (r[4], r[4], r[4])
        comp.add_instance(unreal.Transform(location=unreal.Vector(r[0], r[1], r[2]), rotation=unreal.Rotator(roll=0, pitch=0, yaw=r[3]),
                                           scale=unreal.Vector(sx, sy, sz)))
    return actor


def engine_version():
    """(major, minor) of the running editor, for example (4, 25)"""
    try:
        text = unreal.SystemLibrary.get_engine_version()
        parts = text.split('-')[0].split('.')
        return int(parts[0]), int(parts[1])
    except Exception:
        return (0, 0)


def _old_engine_note(version):
    unreal.log_warning('------------------------------------------------------------------------------')
    unreal.log_warning('NOTE - Unreal %d.%d: plants cannot be added to the Foliage tool from this version.' % version)
    unreal.log_warning('Putting plants in the Foliage tool as real foliage instances only works in Unreal 4.26 and later (4.26, 4.27, 5.x, the Squad SDK).')
    unreal.log_warning('This is a limit of the engine, not of the export. Here the plants are placed as one instanced actor per plant type instead:')
    unreal.log_warning('  - the actors are named TT_Foliage_<type> in the Outliner folder TerrainToolFoliage')
    unreal.log_warning('  - select one and change the Static Mesh on its Plants_<type> component to swap every plant of that type')
    unreal.log_warning('  - the foliage types (FT_<type>, in ' + FOLIAGE_FOLDER + '/Types) are still made, so you can paint more with them in Foliage mode')
    unreal.log_warning('------------------------------------------------------------------------------')


def place_foliage(folder=None, meshes=None):
    """Imports the block-out plant meshes, makes a foliage type for each plant type and places every plant as foliage."""
    folder = _folder(folder, 'Choose the export folder that holds foliage_instances.json')
    if not folder:
        return
    use_folder(folder)
    src = os.path.join(folder, 'foliage_instances.json')
    if not os.path.isfile(src):
        unreal.log_error('foliage_instances.json is not in ' + folder + '. Export again from the new version of the tool.')
        return
    with open(src) as handle:
        data = json.load(handle)
    lib = unreal.EditorAssetLibrary
    tasks = []
    meshes_dir = os.path.join(folder, 'foliage_meshes')
    if os.path.isdir(meshes_dir):
        for f in os.listdir(meshes_dir):
            if f.lower().endswith('.fbx'):
                t = unreal.AssetImportTask()
                t.filename = os.path.join(meshes_dir, f)
                t.destination_path = FOLIAGE_FOLDER + '/Meshes'
                t.automated = True
                t.replace_existing = True
                t.save = True
                tasks.append(t)
    if tasks:
        _import(tasks)
        colour_meshes(_imported(tasks), FOLIAGE_FOLDER + '/Materials')
    world = editor_world()
    version = engine_version()
    if version != (0, 0) and version < (4, 26) and not hasattr(unreal, 'TerrainToolNative'):
        _old_engine_note(version)
    placed = 0
    fallback = []
    for kind in data['types']:
        mesh = None
        chosen = (meshes or {}).get(kind['label'])
        if chosen:
            mesh = lib.load_asset(chosen)
            if mesh is None:
                unreal.log_warning('Could not load the chosen mesh %s for %s, using the block-out instead.' % (chosen, kind['label']))
        if mesh is None and kind.get('ref') and lib.does_asset_exist(kind['ref']):
            mesh = lib.load_asset(kind['ref'])
        if mesh is None:
            mesh = lib.load_asset(FOLIAGE_FOLDER + '/Meshes/' + kind['name'])
        scale_to_size = False
        if mesh is None:
            # the FBX did not import: stand in with an engine shape (a 1 m unit), sized per plant. Swap the mesh later and set the scale to 1.
            shape = {'pine': 'Cone', 'tuft': 'Cone'}.get(kind.get('shape'), 'Sphere')
            mesh = lib.load_asset('/Engine/BasicShapes/' + shape)
            scale_to_size = True
            unreal.log_warning('Block-out mesh for ' + kind['label'] + ' did not import, using an engine ' + shape + ' instead.')
        if mesh is None:
            unreal.log_warning('No mesh for ' + kind['label'] + ', skipped')
            continue
        label = ''.join(c for c in kind['label'] if c.isalnum() or c == '_') or kind['name']
        ft = _foliage_type(label, mesh)
        if scale_to_size:
            w, h = float(kind.get('w', 6)), float(kind.get('h', 8))
            plain = [[r[0], r[1], r[2] + h * r[4] * 50.0, r[3], w * r[4], w * r[4], h * r[4]] for r in kind['rows']]
        else:
            plain = [[r[0], r[1], r[2], r[3], r[4], r[4], r[4]] for r in kind['rows']]
        transforms = [unreal.Transform(location=unreal.Vector(r[0], r[1], r[2]), rotation=unreal.Rotator(roll=0, pitch=0, yaw=r[3]),
                                       scale=unreal.Vector(r[4], r[5], r[6])) for r in plain]
        done = False
        if ft is not None and hasattr(unreal, 'TerrainToolNative'):
            try:
                unreal.TerrainToolNative.clear_foliage(world, ft)
                added = unreal.TerrainToolNative.add_foliage_instances(world, ft, transforms)
                done = added > 0
            except Exception as error:
                unreal.log_warning('Native foliage placement failed for %s: %s' % (label, error))
        if not done and ft is not None and hasattr(unreal, 'InstancedFoliageActor') and hasattr(unreal.InstancedFoliageActor, 'add_instances'):
            try:
                try:
                    unreal.InstancedFoliageActor.remove_all_instances(world, ft)
                except Exception:
                    pass
                unreal.InstancedFoliageActor.add_instances(world, ft, transforms)
                done = True
            except Exception as error:
                unreal.log_warning('Foliage placement failed for %s: %s' % (label, error))
        if done:
            placed += len(transforms)
        else:
            fallback.append((label, mesh, plain))
    if fallback:
        # this engine version cannot add foliage-tool instances from Python (that arrived in 4.26):
        # keep each plant type as one actor with every plant instanced on it, and swap the mesh on that actor
        left = []
        for label, mesh, rows in fallback:
            try:
                _instanced_actor(label, mesh, rows)
                placed += len(rows)
                unreal.log('%s: %d plants on actor TT_Foliage_%s. Select it and change the Static Mesh to swap them all.' % (label, len(rows), label))
            except Exception as error:
                unreal.log_warning('Instanced actor failed for %s: %s' % (label, error))
                left.append((label, mesh, rows))
        count = 0
        for label, mesh, rows in left:
            for r in rows:
                if count >= 8000:
                    unreal.log_warning('Stopped at 8000 actors to keep the editor responsive.')
                    break
                actor = spawn_actor(unreal.StaticMeshActor, unreal.Vector(r[0], r[1], r[2]), unreal.Rotator(roll=0, pitch=0, yaw=r[3]))
                actor.static_mesh_component.set_static_mesh(mesh)
                actor.set_actor_scale3d(unreal.Vector(r[4], r[5] if len(r) > 6 else r[4], r[6] if len(r) > 6 else r[4]))
                actor.set_folder_path('TerrainToolFoliage/' + label)
                count += 1
        placed += count
    unreal.log('Placed %d plants.' % placed)


def paint_from_file(path):
    """Used by the Terrain Tool window: the choices it wrote to a small json file."""
    with open(path) as handle:
        choice = json.load(handle)
    paint_layers(choice['folder'], choice.get('material'), choice.get('landscape'), choice.get('map', {}), choice.get('source', 'weights'))


def place_foliage_from_file(path):
    """Used by the Terrain Tool window: the folder and the mesh chosen for each plant type."""
    with open(path) as handle:
        choice = json.load(handle)
    place_foliage(choice['folder'], choice.get('meshes') or {})


def find_level_dir(folder):
    """the folder that holds level.json: the one given, or one of its sub-folders (for example 'Swappable level')"""
    folder = os.path.normpath(folder)
    for root, _dirs, files in os.walk(folder):
        if 'level.json' in files and os.path.isfile(os.path.join(root, 'build_level.py')):
            return root
        if root[len(folder):].count(os.sep) >= 3:
            _dirs[:] = []
    return None


def place_level(level_dir, mesh_folder=None, material_folder=None, skip_colours=False, stages=None):
    """Imports every mesh of a Terrain Studio 'Swappable level' folder (buildings, walls, rocks, bridges, street details, plants),
    shares their materials, and places everything on the landscape exactly where it is in Terrain Studio.
    Meshes go to mesh_folder, materials to material_folder (Content Browser paths such as /Game/MyMod/Meshes).
    stages: 'foliage', 'buildings' or 'details' (or a comma list) to do one batch at a time on a big map; None does everything."""
    import runpy
    found = find_level_dir(level_dir)
    if not found:
        unreal.log_error('No level.json and build_level.py in ' + str(level_dir) + '. Export the Unreal kit from Terrain Studio and choose its "Swappable level" folder.')
        return False
    init = {'TT_LEVEL_DIR': found, 'TT_QUIET': True}
    if stages:
        init['TT_STAGES'] = stages
    if skip_colours:
        init['TT_SKIP_COLOURS'] = True  # the plugin window already imported the meshes and shared their materials
    if mesh_folder:
        init['TT_MESH_FOLDER'] = mesh_folder
    if material_folder:
        init['TT_MATERIAL_FOLDER'] = material_folder
    runpy.run_path(os.path.join(found, 'build_level.py'), init_globals=init, run_name='__main__')
    return True


def place_level_from_file(path):
    """Used by the Terrain Tool window: the level folder and the two Content Browser folders it chose."""
    with open(path) as handle:
        choice = json.load(handle)
    return place_level(choice['dir'], choice.get('meshes'), choice.get('materials'), choice.get('skip_colours', False), choice.get('stages') or None)


def plan_level_from_file(path):
    """Used by the Terrain Tool window before it imports: writes choice['plan'] listing only the meshes the project does not have yet."""
    with open(path) as handle:
        choice = json.load(handle)
    import runpy
    found = find_level_dir(choice['dir'])
    if not found:
        return False
    init = {'TT_LEVEL_DIR': found, 'TT_QUIET': True, 'TT_PLAN_ONLY': True, 'TT_PLAN_FILE': choice['plan']}
    if choice.get('stages'):
        init['TT_STAGES'] = choice['stages']
    if choice.get('meshes'):
        init['TT_MESH_FOLDER'] = choice['meshes']
    if choice.get('materials'):
        init['TT_MATERIAL_FOLDER'] = choice['materials']
    runpy.run_path(os.path.join(found, 'build_level.py'), init_globals=init, run_name='__main__')
    return True
