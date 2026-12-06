# Runs by itself when the editor starts with the Python Editor Script Plugin enabled.
# Adds Tools > "Terrain Tool Studio" entries. If the menu API differs in your engine version, the commands
# still work from the Output Log: py "import terraintool; terraintool.paint()"
import unreal

try:
    import terraintool

    menus = unreal.ToolMenus.get()
    tools = menus.find_menu('LevelEditor.MainMenu.Tools')
    items = [
        ('TTS_Paint', 'Terrain Tool: paint the landscape from an export...', 'import terraintool; terraintool.paint()'),
        ('TTS_Foliage', 'Terrain Tool: place the plants as foliage...', 'import terraintool; terraintool.place_foliage()'),
        ('TTS_Fbx', 'Terrain Tool: import the FBX files from an export...', 'import terraintool; terraintool.import_fbx()'),
    ]
    for name, label, cmd in items:
        entry = unreal.ToolMenuEntry(name=name, type=unreal.MultiBlockType.MENU_ENTRY)
        entry.set_label(label)
        entry.set_string_command(unreal.ToolMenuStringCommandType.PYTHON, unreal.Name(''), cmd)
        tools.add_menu_entry('TerrainToolStudio', entry)
    menus.refresh_all_widgets()
    unreal.log('Terrain Tool Studio: menu entries added under Tools.')
except Exception as e:
    unreal.log_warning('Terrain Tool Studio: could not add menu entries (%s). Use the Output Log commands instead.' % e)
