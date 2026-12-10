# third edition, made from the OHD (Unreal) edition: any Unreal Engine version, Squad included
import os,re
os.makedirs('src/editions/Unreal-Terrain-Tool',exist_ok=True)
def convert(s,pairs):
    for a,b in pairs:
        assert a in s,a; s=s.replace(a,b)
    return s
s=open('src/editions/OHD-Terrain-Tool/OHD Terrain Tool.html',encoding='utf-8').read()
s=convert(s,[('OHD Terrain Tool (UE4)','Unreal Terrain Tool (UE4 / UE5 / Squad)'),
  ('Unofficial community tool for Operation: Harsh Doorstop mapping.','Unofficial tool for Squad and other Unreal Engine projects. Not affiliated with Epic Games or Offworld.'),
  ('Paste file for UE4','Paste file for Unreal'),('Save UE4 landscape pack (.zip)','Save landscape pack (.zip)'),('UE4 mesh path','Unreal mesh path'),
  ('Unreal Engine 4 export','Unreal Engine export'),('UNREAL ENGINE 4 LANDSCAPE IMPORT SETTINGS','UNREAL ENGINE LANDSCAPE IMPORT SETTINGS (UE4, UE5, SQUAD SDK)'),
  ('_UE4_${exportSize()}.zip','_Unreal_${exportSize()}.zip'),
  ("for(const m of[504,1008,2016,4032])","for(const m of[504,1008,2016,4032,8128])"),
  ('<option value="map" selected>1 m per quad</option><option>505</option><option>1009</option><option>2017</option><option>4033</option>','<option value="map" selected>1 m per quad (the map size)</option><option>505</option><option>1009</option><option>2017</option><option>4033</option><option>8129</option>'),
  ("const exportSize=()=>[505,1009,2017,4033].includes(+$('res').value)?+$('res').value:[505,1009,2017,4033].reduce((a,b)=>Math.abs(b-1-mapM())<Math.abs(a-1-mapM())?b:a);","const exportSize=()=>{if($('res').value!=='map')return+$('res').value;const R=mapM()+1;return ueLayout(R)?R:[505,1009,2017,4033,8129].reduce((a,b)=>Math.abs(b-R)<Math.abs(a-R)?b:a)};"),
  ('accept=".ohdterrain,.er2terrain,image/png,image/jpeg" hidden></div>','accept=".ohdterrain,.er2terrain,image/png,image/jpeg" hidden></div>\n<label><span>Make the map as big as the heightmap</span><input type="checkbox" id="fitMap" checked></label>\n<p>Tick it and loading a heightmap sets Map size to its width (1 m per point). Maps can be bigger than 4033: Unreal allows up to 8129 in one landscape here, and any size that fits its component grid (the OHD engine stops at 4033).</p>'),
  ("im.onload=()=>{pushUndo();","im.onload=()=>{if($('fitMap')&&$('fitMap').checked)fitToImage(im.naturalWidth,im.naturalHeight);pushUndo();"),("indexedDB.open('ohdterrain',1)","indexedDB.open('ueterrain',1)")])
for a,b in (('a UE4 landscape layer','an Unreal landscape layer'),('UE4 landscape','Unreal landscape'),('UE4 splines','Unreal splines'),('the UE4 editor','the Unreal editor')):
    s=s.replace(a,b)
open('src/editions/Unreal-Terrain-Tool/Unreal Terrain Tool.html','w',encoding='utf-8',newline='\n').write(s)
print('left in tool:',[s[m.start()-45:m.end()+25] for m in re.finditer('UE4|OHD|Harsh',s)])
g=open('src/editions/OHD-Terrain-Tool/User Guide.html',encoding='utf-8').read()
g=convert(g,[('An unofficial community tool for making Operation: Harsh Doorstop landscapes for the Unreal Engine 4 SDK.','An unofficial tool for making landscapes for the Squad SDK and other Unreal Engine 4 and 5 projects.'),
  ('OHD Terrain Tool.html','Unreal Terrain Tool.html'),('OHD Terrain Tool','Unreal Terrain Tool')])
g=g.replace('imported into Unreal Engine or the OHD SDK','imported into Unreal Engine or the Squad SDK').replace('There is no in-game editor for Harsh Doorstop: you import the pack in the SDK\'s Unreal editor.','You import the pack in the Unreal editor, or in the Squad SDK editor.')
g=g.replace('the Harsh Doorstop edition\'s landscape settings','this tool\'s landscape settings').replace('OHD SDK','Squad SDK').replace('Harsh Doorstop','your game').replace('Save UE4 landscape pack','Save landscape pack').replace('Paste file for UE4','Paste file for Unreal').replace('UE4','Unreal').replace('Unreal Engine 4 SDK','Unreal editor')
g=g.replace('Unreal / UE5','UE4 / UE5').replace('(Unreal)','(UE4)')
open('src/editions/Unreal-Terrain-Tool/User Guide.html','w',encoding='utf-8',newline='\n').write(g)
print('left in guide:',[g[m.start()-45:m.end()+25] for m in re.finditer('OHD|Harsh|Unreal 4',g)])
open('src/editions/Unreal-Terrain-Tool/READ ME.txt','w',encoding='utf-8',newline='\r\n').write('''UNREAL TERRAIN TOOL (UE4 / UE5 / SQUAD)
Unofficial tool. Not affiliated with Epic Games or Offworld.

Full instructions: open "User Guide.html".

1. Unzip, then double-click "Unreal Terrain Tool.html" (Chrome or Edge).
2. Pick a map size (up to 4033 x 4033, 4.032 km) and click Generate.
3. Shape, paint, add roads, villages, fields and plants.
4. "Save landscape pack": import the heightmap and layer maps with the values
   in import_settings.txt.
5. "Unreal kit": unzip it and open the folder "Swappable level". Either paste the
   paste_ files into your level (no plugins), or run build_level.py (needs the
   Python Editor Script Plugin) for paintable foliage and swaps.json.

Not yet tested in any Unreal Engine version or in the Squad SDK. Try a small map first.
''')

with open('src/editions/Unreal-Terrain-Tool/READ ME.txt', encoding='utf-8') as f:
    text = f.read().rstrip()
with open('src/editions/Unreal-Terrain-Tool/READ ME.txt', 'w', encoding='utf-8') as f:
    f.write(text + '''

BASES, FORESTS AND PLANNING
- Military base: main base, FOB, outpost or road checkpoint, on levelled ground with a road.
- Forest: draw an area and it fills with woods, clearings and tracks.
- Spawns / objectives and Play boundary: exported as labelled placeholders and a CSV.
- Team balance: each team's distance and time to every objective, with a fair-place button.
- Sightline check: can you see from A to B?
- Overview map: a top-down PNG with grid squares and your markers.
''')

import sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from patch_guides_city import TEXT
with open('src/editions/Unreal-Terrain-Tool/READ ME.txt', 'a', encoding='utf-8') as f:
    f.write(TEXT)
