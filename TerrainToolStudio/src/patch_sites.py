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
    "    if(sel.type==='buildings'&&sel.o.site)rows.push(el('div',{className:'row'},button('Remove the whole site',()=>removeSite(sel.o.site))));\n    if(own[tool]===sel.type)rows.push(el('div',{className:'row'},button('Done: set up another'")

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

open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('ok', len(s))
