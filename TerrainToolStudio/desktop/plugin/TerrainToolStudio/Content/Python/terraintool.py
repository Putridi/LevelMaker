# Terrain Tool Studio helpers for the Unreal editor.
#   terraintool.paint()       paint the open level's landscape from an export's albedo.png
#   terraintool.import_fbx()  import every .fbx in an export folder into /Game/TerrainTool
# Both ask for the export folder. You can also pass it: terraintool.paint(r'C:\Users\you\Desktop\My terrain_UE4_2017')
import os
import unreal

PAINT_FOLDER = '/Game/TerrainToolPaint'
FBX_FOLDER = '/Game/TerrainTool'


def pick_folder(title):
    try:
        import tkinter
        from tkinter import filedialog
        root = tkinter.Tk()
        root.withdraw()
        root.attributes('-topmost', True)
        path = filedialog.askdirectory(title=title)
        root.destroy()
        return path or None
    except Exception:
        pass
    try:  # Windows folder dialog without tkinter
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
    except Exception:
        return None


def _folder(folder, title):
    folder = folder or pick_folder(title)
    if not folder:
        unreal.log_warning('No folder chosen. Pass it yourself, for example terraintool.paint(r"C:\\path\\to\\export")')
    return folder


def _import(task_list):
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    tools.import_asset_tasks(task_list)


def paint(folder=None):
    folder = _folder(folder, 'Choose the export folder that holds albedo.png')
    if not folder:
        return
    albedo = os.path.join(folder, 'albedo.png')
    if not os.path.isfile(albedo):
        unreal.log_error('albedo.png is not in ' + folder)
        return
    lib = unreal.EditorAssetLibrary
    mel = unreal.MaterialEditingLibrary
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    land = None
    for a in unreal.EditorLevelLibrary.get_all_level_actors():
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
    tasks = []
    for root, _dirs, files in os.walk(folder):
        if os.sep + 'LODs' in root + os.sep:
            continue
        for f in files:
            if f.lower().endswith('.fbx'):
                t = unreal.AssetImportTask()
                t.filename = os.path.join(root, f)
                # the foliage paste file looks for its colour materials in this folder
                t.destination_path = '/Game/TerrainToolFoliage' if 'foliage_materials' in f.lower() else FBX_FOLDER
                t.automated = True
                t.replace_existing = True
                t.save = True
                tasks.append(t)
    if not tasks:
        unreal.log_warning('No .fbx files found in ' + folder)
        return
    _import(tasks)
    unreal.log('Imported %d FBX files into %s' % (len(tasks), FBX_FOLDER))
