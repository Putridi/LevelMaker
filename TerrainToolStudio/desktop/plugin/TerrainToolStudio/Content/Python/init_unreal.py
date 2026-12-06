# Runs by itself when the editor starts with the Python Editor Script Plugin enabled.
# Adds the Terrain Tool commands to the editor's menu bar. Older editors (UE 4.25) have no Tools menu,
# so a "Terrain Tool" menu is added next to Help. If menus fail, type the commands in the Output Log's Cmd box:
#   py import terraintool; terraintool.place_foliage()
import unreal

ITEMS = [
    ('TTS_Window', 'Open the Terrain Tool window (needs the native plugin)...', 'import unreal; unreal.TerrainToolNative.open_window()'),
    ('TTS_Foliage', 'Place the plants as foliage...', 'import terraintool; terraintool.place_foliage()'),
    ('TTS_Paint', 'Paint the landscape from an export...', 'import terraintool; terraintool.paint()'),
    ('TTS_Layers', 'Paint the landscape layers (select a material first)...', 'import terraintool; terraintool.paint_layers()'),
    ('TTS_Fbx', 'Import the FBX files from an export...', 'import terraintool; terraintool.import_fbx()'),
]


def add_entries(menu):
    for name, label, cmd in ITEMS:
        entry = unreal.ToolMenuEntry(name=name, type=unreal.MultiBlockType.MENU_ENTRY)
        entry.set_label(label)
        entry.set_string_command(unreal.ToolMenuStringCommandType.PYTHON, unreal.Name(''), cmd)
        menu.add_menu_entry('TerrainToolStudio', entry)


try:
    import terraintool  # noqa: F401  (makes sure the module loads before any menu click)
    menus = unreal.ToolMenus.get()
    target = menus.find_menu('LevelEditor.MainMenu.Tools')
    if target is None:
        main = menus.find_menu('LevelEditor.MainMenu')
        target = main.add_sub_menu(main.get_name(), 'TerrainToolStudio', 'TerrainTool', 'Terrain Tool', 'Terrain Tool Studio commands')
    add_entries(target)
    menus.refresh_all_widgets()
    unreal.log('Terrain Tool Studio: menu added.')
except Exception as e:
    unreal.log_warning('Terrain Tool Studio: could not add the menu (%s). In the Output Log Cmd box use: py import terraintool; terraintool.place_foliage()' % e)
