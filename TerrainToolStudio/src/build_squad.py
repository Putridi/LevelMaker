# Squad SDK edition: its own page, autosave and file names, made from the Unreal edition. Then the Unreal edition drops its Squad wording.
import os
os.makedirs('src/editions/Squad-Terrain-Tool', exist_ok=True)
U = 'src/editions/Unreal-Terrain-Tool/'
S = 'src/editions/Squad-Terrain-Tool/'


def conv(text, pairs):
    for a, b in pairs:
        text = text.replace(a, b)
    return text


html = open(U + 'Unreal Terrain Tool.html', encoding='utf-8').read()
guide = open(U + 'User Guide.html', encoding='utf-8').read()
readme = open(U + 'READ ME.txt', encoding='utf-8').read()

squad_html = conv(html, [('Unreal Terrain Tool (UE4 / UE5 / Squad)', 'Squad Terrain Tool (Squad SDK)'), ('Unreal kit (UE4 / UE5 / Squad)', 'Squad kit (Squad SDK)'),
    ('Unofficial tool for Squad and other Unreal Engine projects. Not affiliated with Epic Games or Offworld.', 'Unofficial tool for the Squad SDK. Not affiliated with Offworld Industries or Epic Games.'),
    ('_Unreal_${exportSize()}.zip', '_Squad_${exportSize()}.zip'), ("indexedDB.open('ueterrain',1)", "indexedDB.open('squadterrain',1)"),
    ('UNREAL ENGINE LANDSCAPE IMPORT SETTINGS (UE4, UE5, SQUAD SDK)', 'SQUAD SDK LANDSCAPE IMPORT SETTINGS'),
    ('LOCK-OUT KIT FOR UNREAL ENGINE 4 AND 5, SQUAD SDK INCLUDED', 'BLOCK-OUT KIT FOR THE SQUAD SDK')])
squad_guide = conv(guide, [('Unreal Terrain Tool.html', 'Squad Terrain Tool.html'), ('Unreal Terrain Tool', 'Squad Terrain Tool'), ('Unreal kit (UE4 / UE5 / Squad)', 'Squad kit (Squad SDK)'),
    ('An unofficial tool for making landscapes for the Squad SDK and other Unreal Engine 4 and 5 projects.', 'An unofficial tool for making landscapes for the Squad SDK.')])
squad_readme = conv(readme, [('UNREAL TERRAIN TOOL (UE4 / UE5 / SQUAD)', 'SQUAD TERRAIN TOOL (SQUAD SDK)'), ('Unreal Terrain Tool.html', 'Squad Terrain Tool.html'),
    ('Unofficial tool. Not affiliated with Epic Games or Offworld.', 'Unofficial tool. Not affiliated with Offworld Industries or Epic Games.')])
open(S + 'Squad Terrain Tool.html', 'w', encoding='utf-8', newline='\n').write(squad_html)
open(S + 'User Guide.html', 'w', encoding='utf-8', newline='\n').write(squad_guide)
open(S + 'READ ME.txt', 'w', encoding='utf-8', newline='\r\n').write(squad_readme)

ue_html = conv(html, [('Unreal Terrain Tool (UE4 / UE5 / Squad)', 'Unreal Terrain Tool (UE4 / UE5)'), ('Unreal kit (UE4 / UE5 / Squad)', 'Unreal kit (UE4 / UE5)'),
    ('Unofficial tool for Squad and other Unreal Engine projects. Not affiliated with Epic Games or Offworld.', 'Unofficial tool for Unreal Engine 4 and 5 projects. Not affiliated with Epic Games.'),
    ('UNREAL ENGINE LANDSCAPE IMPORT SETTINGS (UE4, UE5, SQUAD SDK)', 'UNREAL ENGINE LANDSCAPE IMPORT SETTINGS (UE4, UE5)'),
    ('LOCK-OUT KIT FOR UNREAL ENGINE 4 AND 5, SQUAD SDK INCLUDED', 'BLOCK-OUT KIT FOR UNREAL ENGINE 4 AND 5')])
ue_guide = conv(guide, [('Unreal kit (UE4 / UE5 / Squad)', 'Unreal kit (UE4 / UE5)'), ('been imported into Unreal Engine or the Squad SDK', 'been imported into Unreal Engine'),
    ('An unofficial tool for making landscapes for the Squad SDK and other Unreal Engine 4 and 5 projects.', 'An unofficial tool for making landscapes for Unreal Engine 4 and 5 projects.'),
    ('You import the pack in the Unreal editor, or in the Squad SDK editor.', 'You import the pack in the Unreal editor.')])
ue_readme = conv(readme, [('UNREAL TERRAIN TOOL (UE4 / UE5 / SQUAD)', 'UNREAL TERRAIN TOOL (UE4 / UE5)'), ('Unofficial tool. Not affiliated with Epic Games or Offworld.', 'Unofficial tool. Not affiliated with Epic Games.')])
open(U + 'Unreal Terrain Tool.html', 'w', encoding='utf-8', newline='\n').write(ue_html)
open(U + 'User Guide.html', 'w', encoding='utf-8', newline='\n').write(ue_guide)
open(U + 'READ ME.txt', 'w', encoding='utf-8', newline='\r\n').write(ue_readme)
print('squad edition written;', 'Squad left in unreal title:', 'UE5 / Squad' in ue_html)
