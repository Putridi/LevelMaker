import os,sys
S=sys.argv[1]
s=open('er2-terrain-tool.html',encoding='utf-8').read()
def rep(old,new,count=1):
    global s
    assert s.count(old)>=1,old
    s=s.replace(old,new) if count==0 else s.replace(old,new,count)
def cut(start,end,new=''):
    global s
    a=s.index(start); b=s.index(end,a); s=s[:a]+new+s[b:]

rep('<title>ER2 Terrain Tool</title>','<title>OHD Terrain Tool (UE4)</title>')
rep('<h1>ER2 Terrain Tool</h1>','<h1>OHD Terrain Tool (UE4)</h1>\n<p>Unofficial community tool for Operation: Harsh Doorstop mapping.</p>')
rep("for(let m=500;m<=6000;m+=500)$('mapSize').add(new Option(`${m} × ${m} m`,m));\n$('mapSize').value=2000;",
    "for(const m of[504,1008,2016,4032])$('mapSize').add(new Option(`${m+1} × ${m+1} (${(m/1000).toFixed(3)} km)`,m));\n$('mapSize').value=2016;")

# painting section: exports move to their own section
cut('<div class="row"><button class="main" id="layerMap">','<input type="file" id="texFile"',
    '<p>Rules paint from top to bottom; lower rules cover higher ones. "Show area" highlights where a rule lands. Each texture becomes a UE4 landscape layer.</p>\n')
cut('<h3>Export plants</h3>','</details>\n\n<details><summary>Whole map</summary>','''<h3>Export plants</h3>
<div class="row"><button id="t3d">Paste file for UE4</button><button id="csv">Plant list (CSV)</button></div>
<p>The paste file needs each type's UE4 mesh path.</p>
''')
cut('<details open><summary>Heightmap export / import</summary>','</aside>','''<details open><summary>Unreal Engine 4 export</summary>
<label><span>Landscape size</span><select id="res"><option value="map" selected>1 m per quad</option><option>505</option><option>1009</option><option>2017</option><option>4033</option></select></label>
<p id="ueInfo"></p>
<div class="row"><button class="main" id="uePack">Save UE4 landscape pack (.zip)</button></div>
<div class="row"><button id="ueHeight">16-bit heightmap</button><button id="colorMap">Albedo map</button></div>
<div class="row"><button id="ueCopy">Save import settings</button></div>
<h3>Load a heightmap</h3>
<div class="row"><button id="importImg">Load heightmap image…</button><input type="file" id="file" accept=".ohdterrain,.er2terrain,image/png,image/jpeg" hidden></div>
</details>
''')
rep("const exportSize=()=>$('res').value==='map'?mapM():+$('res').value;",
    "const exportSize=()=>[505,1009,2017,4033].includes(+$('res').value)?+$('res').value:[505,1009,2017,4033].reduce((a,b)=>Math.abs(b-1-mapM())<Math.abs(a-1-mapM())?b:a);")
cut("$('export').onclick=","function openImage(")
rep("if($('orient').checked)g.setTransform(0,-1,-1,0,N,N);\n","")
rep("  // undo the ER2 pre-rotation (the transform is its own inverse)\n","")
cut("$('colorMap').onclick=","/* ---------- foliage ---------- */")
cut("function foliageCSV(){","/* ---------- projects ---------- */",open(S+'/ohd_export.js',encoding='utf-8').read())
rep("$('png16').onclick=()=>export16($('orient').checked);\n","")
cut("async function export16(rotate){","function download(blob,name){")
rep("text('ER2 prop id','erid',{placeholder:'needed for game export'})","text('UE4 mesh path','erid',{placeholder:'/Game/Trees/SM_Oak'})")

# projects: own file type and autosave, but ER2 tool projects still open
rep("'res',","'res',")
rep("CHECKS=['layerReplace','fclear','orient','grid','obey','eraseSel','clumps','showPlants','swapXZ','flipX','flipZ','autoStep'];","CHECKS=['layerReplace','fclear','grid','obey','eraseSel','clumps','showPlants','autoStep'];")
rep("app:'er2terrain',version:4","app:'ohdterrain',version:4")
rep("if(meta.app!=='er2terrain'||","if(!['ohdterrain','er2terrain'].includes(meta.app)||")
rep("  for(const id of SETTINGS)if(meta[id]!==undefined)$(id).value=meta[id];","""  if(meta.mapSize&&![...$('mapSize').options].some(o=>o.value===meta.mapSize))$('mapSize').add(new Option(`${meta.mapSize} m (imported)`,meta.mapSize));
  for(const id of SETTINGS)if(meta[id]!==undefined)$(id).value=meta[id];
  if(!$('res').value)$('res').value='map';""")
rep("indexedDB.open('er2terrain',1)","indexedDB.open('ohdterrain',1)")
rep("q.result.transaction('s',mode)","q.result.transaction('s',mode)")
rep("description:'ER2 terrain project',accept:{'application/octet-stream':['.er2terrain']}","description:'Terrain project',accept:{'application/octet-stream':['.ohdterrain','.er2terrain']}")
rep("if(f.name.endsWith('.er2terrain')){","if(/\\.(ohd|er2)terrain$/.test(f.name)){")
rep("if(f&&await loadFile(f)&&f.name.endsWith('.er2terrain'))handle=null","if(f&&await loadFile(f)&&f.name.endsWith('terrain'))handle=null")
rep("$('file').accept='.er2terrain';","$('file').accept='.ohdterrain,.er2terrain';")
s=s.replace("fileName()+'.er2terrain'","fileName()+'.ohdterrain'").replace("${fileName()}.er2terrain","${fileName()}.ohdterrain")
rep("setTool(tool);refresh();","setTool(tool);showSettings();refresh();")
rep("buildPanel();buildFoliage();labels();generate();undoStack=[];loading=false;","buildPanel();buildFoliage();labels();showSettings();generate();undoStack=[];loading=false;")
rep("$('newProj').onclick=()=>{if(!replaceOk())return;","$('newProj').onclick=()=>{if(!replaceOk())return;setTimeout(showSettings);")
rep("PNG height steps are ${(maxH()/255).toFixed(2)} m.","16-bit height steps are ${(maxH()/65535*100).toFixed(1)} cm.")
rep('<button id="fobj">3D model (OBJ)</button>','<button id="fue">Paste file for UE4</button>')
rep("$('fobj').onclick=()=>{if(!noFeatures())download(new Blob([blockoutOBJ()]),fileName()+'_blockout.obj')};\n","")
os.makedirs('src/editions/OHD-Terrain-Tool',exist_ok=True)
open('src/editions/OHD-Terrain-Tool/OHD Terrain Tool.html','w',encoding='utf-8',newline='\n').write(s)
import re
for bad in ["er2terrain","$('orient')","$('png16')","ER2","paintBlob","foliageLua","$('lua')"]:
    print(bad,[s[m.start()-50:m.start()+40].replace('\n',' ') for m in re.finditer(re.escape(bad),s)][:6])
