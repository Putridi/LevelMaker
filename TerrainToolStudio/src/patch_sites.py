# Run after patch_biomes.py: library buildings from the Building Maker, sites (docks, quarry, timber yard,
# power plant, sewage works, hospital, radio mast), shops, and dam walls.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function placeSite(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


js = open('src/sites.js', encoding='utf-8').read().replace('\r\n', '\n')
js += '\n' + open('src/sites_art.js', encoding='utf-8').read().replace('\r\n', '\n')   # the site art pass: realistic parts and layouts
rep('/* --- military bases --- */', js + '\n/* --- military bases --- */')

# the project carries a copy of the library buildings it uses
rep('const emptyFeatures=()=>({cities:[],', 'const emptyFeatures=()=>({libs:{},cities:[],')
rep('function upgrade(f){', 'function upgrade(f){f.libs=f.libs||{};try{syncLib(f)}catch(e){}')
rep('const had=standing();fn();makeWay(had);', 'const had=standing();fn();adoptLibs();makeWay(had);')
rep('function setTool(t){placeRound=false;', "function setTool(t){placeRound=false;if(t==='fhouse'||t==='fvillage'||t==='fsite')try{syncLib()}catch(e){}")

# dam walls
rep("sandbag:{label:'Sandbag wall',height:1.1,thick:.7,colour:'#b8a982'}};",
    "sandbag:{label:'Sandbag wall',height:1.1,thick:.7,colour:'#b8a982'},dam:{label:'Dam wall (concrete, level top)',height:3,thick:7,colour:'#a9aba6'}};")
rep('concrete:{...WALLS.concrete},', 'concrete:{...WALLS.concrete},dam:{...WALLS.dam},')
rep("const style=WALLS[kind],m=mapM(),step=",
    "const style=WALLS[kind],m=mapM(),crest=kind==='dam'?line.reduce((n,p)=>Math.max(n,heightAtM(...p)),0):0,step=")
rep("else add({len:L+(kind==='hedge'?.3:kind==='hesco'?-.07:.05),depth:style.thick,height:height+.3,lift:-.3});",
    "else if(kind==='dam')damPiece(add,crest,z0,z1,L,height,style.thick);else add({len:L+(kind==='hedge'?.3:kind==='hesco'?-.07:.05),depth:style.thick,height:height+.3,lift:-.3});")
rep("range('Height',.6,4,.1,o,'height',' m')", "range('Height',.6,16,.1,o,'height',' m')", 2)

# kits
rep("function buildingKit(b,t,colour,put){\n", "function buildingKit(b,t,colour,put){\n  if(t.custom)return customKit(b,t,put);\n  if(t.site)return siteKit(b,t,colour,put);\n")

# the Site tool
rep('<button data-t="fvillage">Village</button>', '<button data-t="fvillage">Village</button><button data-t="fsite">Site</button>')
rep("'fvillage','fbridge'", "'fvillage','fsite','fbridge'")
rep("Or switch Placement to a circle.'});", "Or switch Placement to a circle.',fsite:'Click the map to place a site: dock, quarry, timber yard, power plant, sewage works, hospital or radio mast. Pick which one on the left.'});")
rep("village:{fields:false,", "site:{kind:'dock',size:1,seed:3,angle:0,lib:'',density:1,jitter:0,damage:0,roads:true,fences:true},village:{ruin:0,fields:false,")
rep("  if(tool==='fvillage'){change(()=>village(u,v,radiusM()));return}",
    "  if(tool==='fsite'){change(()=>{sel=null;placeSite(u,v)});return}\n  if(tool==='fvillage'){change(()=>village(u,v,radiusM()));return}")
rep("  else if(tool==='fsel')rows.push(el('p',{textContent:'Nothing selected.'}));",
    "  else if(tool==='fsite')rows.push(...siteFields(range,choose,button,head,tick));\n  else if(tool==='fsel')rows.push(el('p',{textContent:'Nothing selected.'}));")
rep("    if(own[tool]===sel.type)rows.push(el('div',{className:'row'},button('Done: set up another'",
    "    if(sel.type==='buildings')rows.push(el('div',{className:'row'},button('Export this building (.fbx)',()=>exportBuildingFbx(sel.o))));\n    if(sel.type==='buildings'&&sel.o.site)rows.push(el('div',{className:'row'},button('Remove the whole site',()=>removeSite(sel.o.site))));\n    if(own[tool]===sel.type)rows.push(el('div',{className:'row'},button('Done: set up another'")

# the Building tool also gets the library buttons
rep("...sizeFields(h),range('Rotation',0,359,1,h,'angle','°'),tick('Face a nearby road',h,'face'),", "...sizeFields(h),range('Rotation',0,359,1,h,'angle','°'),tick('Face a nearby road',h,'face'),libButtons(button),")

# damage on single buildings, in the size sliders, and on villages
rep("  if(t.custom)return customKit(b,t,put);", "  if(b.ruin>0)return ruinKit(b,t,colour,put);\n  if(t.custom)return customKit(b,t,put);".replace("  if(t.custom)return customKit(b,t,put);\n","  if(t.custom)return customKit(b,t,put);\n"))
rep("const sizeFields=b=>[range('Width'", "const sizeFields=b=>(b.ruin??=0,[range('Width'")
rep("range('Ground blend',0,20,.5,b,'blend',' m')];", "range('Ground blend',0,20,.5,b,'blend',' m'),range('Damaged / ruined',0,1,.05,b,'ruin')]);")
rep("gate:h.gate};features.buildings.push(b)", "gate:h.gate,ruin:h.ruin||0};features.buildings.push(b)")
rep("house:{type:'house',w:9,", "house:{ruin:0,type:'house',w:9,")
rep("range('Layout seed',0,99,1,v,'seed')", "range('Damaged buildings',0,1,.05,v,'ruin'),range('Layout seed',0,99,1,v,'seed')")
rep("change(()=>village(u,v,radiusM()))", "change(()=>{const n0=features.buildings.length;village(u,v,radiusM());ruinFrom(n0,opt.village.ruin,opt.village.seed)})")
rep("const v=opt.village,main=villageAlong(d.pts);", "const v=opt.village,n0=features.buildings.length,main=villageAlong(d.pts);ruinFrom(n0,v.ruin,v.seed);")

# the Garages tool: draw an area like farmland
rep("const isRegion=t=>t==='fwall'||t==='ffield'||", "const isRegion=t=>t==='fwall'||t==='fgarage'||t==='ffield'||")
rep("const NEEDS={fcity:3,", "const NEEDS={fgarage:3,fcity:3,")
rep("'fvillage','fsite',", "'fvillage','fsite','fgarage',")
rep('<button data-t="fsite">Site</button>', '<button data-t="fsite">Site</button><button data-t="fgarage">Garages</button>')
rep("fsite:'Click the map to place a site", "fgarage:'Click corners round an area, or drag to paint its edge. Right-click to finish: it fills with rows of lock-up garages.',fsite:'Click the map to place a site")
rep("if(tool==='froad'||tool==='fwall'||tool==='ffield'||", "if(tool==='froad'||tool==='fwall'||tool==='fgarage'||tool==='ffield'||")
rep("    else if(d.tool==='ffield'){sel={type:'fields',o:addField(d.pts,opt.field)}}", "    else if(d.tool==='fgarage'){addGarages(d.pts,opt.garage);sel=null}\n    else if(d.tool==='ffield'){sel={type:'fields',o:addField(d.pts,opt.field)}}")
rep("  else if(tool==='ffield'){rows.push(head('New farmland')", "  else if(tool==='fgarage')rows.push(...garageFields(range,choose,button,head,tick));\n  else if(tool==='ffield'){rows.push(head('New farmland')")
rep("site:{kind:'dock',", "garage:{align:true,angle:0,bays:10,lane:6,passage:4,density:.95,heightVar:.3,damage:0,paved:true,wall:'concrete',seed:5},site:{kind:'dock',")

print('ok', len(s))


# ---- smaller exports -------------------------------------------------------------------------------------
# 1. zip files are deflated (they were stored uncompressed; FBX text shrinks about tenfold). The Building Maker borrows this writer too.
rep("""    const data=new Uint8Array(await new Blob([content]).arrayBuffer()),label=new TextEncoder().encode(name),crc=crc32(data);
    const local=new DataView(new ArrayBuffer(30)),central=new DataView(new ArrayBuffer(46));
    local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);local.setUint16(12,33,true);local.setUint32(14,crc,true);local.setUint32(18,data.length,true);local.setUint32(22,data.length,true);local.setUint16(26,label.length,true);
    central.setUint32(0,0x02014b50,true);central.setUint16(4,20,true);central.setUint16(6,20,true);central.setUint16(14,33,true);central.setUint32(16,crc,true);central.setUint32(20,data.length,true);central.setUint32(24,data.length,true);central.setUint16(28,label.length,true);central.setUint32(42,offset,true);
    parts.push(local.buffer,label,data);dir.push(central.buffer,label);offset+=30+label.length+data.length;""",
"""    const data=new Uint8Array(await new Blob([content]).arrayBuffer()),label=new TextEncoder().encode(name),crc=crc32(data);
    let body=data,method=0;
    if(data.length>64&&typeof CompressionStream!=='undefined'){try{const packed=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());if(packed.length<data.length){body=packed;method=8}}catch(e){}}
    const local=new DataView(new ArrayBuffer(30)),central=new DataView(new ArrayBuffer(46));
    local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);local.setUint16(8,method,true);local.setUint16(12,33,true);local.setUint32(14,crc,true);local.setUint32(18,body.length,true);local.setUint32(22,data.length,true);local.setUint16(26,label.length,true);
    central.setUint32(0,0x02014b50,true);central.setUint16(4,20,true);central.setUint16(6,20,true);central.setUint16(10,method,true);central.setUint16(14,33,true);central.setUint32(16,crc,true);central.setUint32(20,body.length,true);central.setUint32(24,data.length,true);central.setUint16(28,label.length,true);central.setUint32(42,offset,true);
    parts.push(local.buffer,label,body);dir.push(central.buffer,label);offset+=30+label.length+body.length;""")
rep("// an uncompressed zip", "// a zip file (deflated when the browser can)")

# 2. the Unreal kit ships one shared mesh per kind of thing only; the old copy with a separate mesh for every building and every wall square is gone
rep("""  const meshes=unrealMeshes(),folder=contentFolder();
  const files=meshes.map(g=>[`Meshes/${g.name}.fbx`,fbx(g.name,g.parts)]);
  const trees=treeMeshes(),plants=treeActors();
  for(const t of trees)files.push([`Meshes/${t.name}.fbx`,fbx(t.name,t.parts)]);
  if(meshes.length)files.push(['place_in_level.t3d.txt',staticMeshActors(meshes,folder)]);
  if(plants.length)files.push(['place_trees.t3d.txt',staticMeshActors(plants,folder)]);
  files.push(...unrealScriptFiles(meshes,folder,'Swappable level'),...markerFiles('Swappable level/'));""",
"""  const meshes=unrealMeshes(),folder=contentFolder(),files=[],trees=[],plants=[];
  files.push(...unrealScriptFiles(meshes,folder,'Swappable level'),...markerFiles('Swappable level/'));""")

# the how-to text: one shared mesh per kind of thing
a = s.index("files.push(['HOW TO IMPORT.txt',`") + len("files.push(['HOW TO IMPORT.txt',`")
b = s.index("`.replace(/\\n/g,'\\r\\n')]);", a)
s = s[:a] + """BLOCK-OUT KIT FOR UNREAL ENGINE 4 AND 5
This kit has one shared mesh for each kind of thing (every house of a type, every wall section,
every kind of tree is one mesh placed many times), so it stays small and a swap changes them all.

Open the folder "Swappable level" and read "READ ME.txt" there. It has paste files that need no
plugins, and a script.

The folder name in Unreal must match exactly: ${folder}
Positions assume the landscape was imported with the Location and Scale from the
terrain tool (map centred on the world origin, height 0 at Z = 0).
""" + s[b:]

# the level script gives the block-outs their colours too: one master material and an instance per colour
import os
_py = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'desktop', 'plugin', 'TerrainToolStudio', 'Content', 'Python', 'terraintool.py'), encoding='utf-8').read()
_blk = _py[_py.index('# ---- colours: begin'):_py.index('# ---- colours: end ----')]
assert '"' not in _blk and '\\' not in _blk, 'keep the colours block free of double quotes and backslashes'
rep('\\n\\n\\ndef import_blocks():', '\\n\\n\\n' + _blk.rstrip('\n').replace('\n', '\\n') + '\\n\\n\\ndef import_blocks():')
rep("import_asset_tasks(tasks)\\n    return len(tasks)", "import_asset_tasks(tasks)\\n    colour_meshes([FOLDER + '/' + i['name'] for i in data['library'] if not i.get('ref') and i['name'] not in swaps], FOLDER + '/Materials')\\n    return len(tasks)")

# Building Maker buildings mixed into the procedural tools (libMix / libFields in sites.js)
rep("pickType=()=>{let k=r()*total;for(const[t,w]of mix)if((k-=w)<=0)return t;return mix[0][0]};\n  const house=", "pickType=libMix(f,r,()=>{let k=r()*total;for(const[t,w]of mix)if((k-=w)<=0)return t;return mix[0][0]});\n  const house=")
rep("const pickType=()=>{let k=r()*total;for(const[t,w]of mix)if((k-=w)<=0)return t;return mix[0][0]};", "const pickType=libMix(cfg,r,()=>{let k=r()*total;for(const[t,w]of mix)if((k-=w)<=0)return t;return mix[0][0]});")
rep("pickType=()=>{let k=r()*total;for(const[t,w]of Object.entries(style.mix))if((k-=w)<=0)return t;return Object.keys(style.mix)[0]};", "pickType=libMix(v,r,()=>{let k=r()*total;for(const[t,w]of Object.entries(style.mix))if((k-=w)<=0)return t;return Object.keys(style.mix)[0]});")
rep("range('Garages',0,1,.05,c,'garage'),", "range('Garages',0,1,.05,c,'garage'),...libFields(range,choose,c),")
rep("range('How built-up',.1,1,.05,v,'density'),", "range('How built-up',.1,1,.05,v,'density'),...libFields(range,choose,v),")
rep("range('Village clusters',0,12,1,f,'clusters'),", "range('Village clusters',0,12,1,f,'clusters'),...libFields(range,choose,f),")

rep("seed:v.seed,first,", "seed:v.seed,first,lib:v.lib,libPick:v.libPick,libSet:v.libSet,", 2)
# library buildings go out as their full-detail Building Maker mesh when one was saved with them
rep("const{g:model,b:size}=list[list.length>>1];", "let{g:model,b:size}=list[list.length>>1];const full=libFull(type);if(full)size=full.size;")
rep("size:[size.w*100,size.d*100,size.h*100],parts:model.parts}", "size:[size.w*100,size.d*100,size.h*100],parts:model.parts,...(full?{fbx:full.fbx}:{})}")
rep('map(i=>[`${dir}/Meshes/${i.name}.fbx`,fbx(i.name,i.parts)])', 'map(i=>[`${dir}/Meshes/${i.name}.fbx`,i.fbx||fbx(i.name,i.parts)])')
rep("library:level.library.map(({parts,...i})=>i)", "library:level.library.map(({parts,fbx:_full,...i})=>i)")

open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
