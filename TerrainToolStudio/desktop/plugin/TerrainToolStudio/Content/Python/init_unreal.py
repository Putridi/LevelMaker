# Runs by itself when the editor starts with the Python Editor Script Plugin enabled.
# Adds the Terrain Tool Studio commands to the editor's menu bar: Tools > (Terrain Tool Studio) Load from an export.
# Older editors (UE 4.25) have no Tools menu, so a "Terrain Tool" menu is added next to Help.
# If menus fail, type the commands in the Output Log's Cmd box:
#   py import terraintool; terraintool.place_foliage()
import unreal

EDITOR_STYLE = 'EditorStyle'

# (name, label, tooltip, command, icon in the editor's own style). The native plugin, when built, adds
# "Open Terrain Tool Studio window" to the same Tools section.
ITEMS = [
    ('TTS_Paint', 'Paint landscape from export...',
     'Puts the exported albedo picture on the landscape so you can see the layout.',
     'import terraintool; terraintool.paint()', 'ClassIcon.Landscape'),
    ('TTS_Layers', 'Paint landscape material layers...',
     'Paints the selected landscape material\'s layers from the exported layer maps. Select the material in the Content Browser first.',
     'import terraintool; terraintool.paint_layers()', 'LandscapeEditor.PaintTool'),
    ('TTS_Foliage', 'Place foliage from export...',
     'Places every plant from foliage_instances.json with the Foliage tool.',
     'import terraintool; terraintool.place_foliage()', 'LevelEditor.FoliageMode'),
    ('TTS_Fbx', 'Import meshes from export...',
     'Imports the exported FBX block-out meshes into the content folder.',
     'import terraintool; terraintool.import_fbx()', 'ClassIcon.StaticMesh'),
]


def _icon(entry, style, name):
    # icons are cosmetic: an editor without set_icon, or a style name it does not know, just shows no icon
    try:
        entry.set_icon(style, name)
    except Exception:
        pass


def add_entries(menu, section):
    for name, label, tip, cmd, icon in ITEMS:
        entry = unreal.ToolMenuEntry(name=name, type=unreal.MultiBlockType.MENU_ENTRY)
        entry.set_label(label)
        try:
            entry.set_tool_tip(tip)
        except Exception:
            pass
        _icon(entry, EDITOR_STYLE, icon)
        entry.set_string_command(unreal.ToolMenuStringCommandType.PYTHON, unreal.Name(''), cmd)
        menu.add_menu_entry(section, entry)


try:
    import terraintool  # noqa: F401  (makes sure the module loads before any menu click)
    menus = unreal.ToolMenus.get()
    tools = menus.find_menu('LevelEditor.MainMenu.Tools')
    if tools is not None:
        # one tidy sub-menu under Tools
        try:
            tools.add_section('TerrainToolStudio', 'Terrain Tool Studio')
        except Exception:
            pass
        target = tools.add_sub_menu(tools.get_name(), 'TerrainToolStudio', 'TerrainToolStudioCommands', 'Load from an export',
                                    'Bring landscapes, foliage and meshes from a Terrain Tool Studio export into this level')
    else:
        main = menus.find_menu('LevelEditor.MainMenu')
        target = main.add_sub_menu(main.get_name(), 'TerrainToolStudio', 'TerrainTool', 'Terrain Tool', 'Terrain Tool Studio commands')
    try:
        target.add_section('TerrainToolStudio', 'From an export')
    except Exception:
        pass
    add_entries(target, 'TerrainToolStudio')
    menus.refresh_all_widgets()
    unreal.log('Terrain Tool Studio: menu added under Tools > Load from an export.')
except Exception as e:
    unreal.log_warning('Terrain Tool Studio: could not add the menu (%s). In the Output Log Cmd box use: py import terraintool; terraintool.place_foliage()' % e)
