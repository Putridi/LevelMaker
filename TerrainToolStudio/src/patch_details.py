# Run after patch_sites.py: street details (traffic, lamps, benches, bins, signs, poles, clutter, stalls)
# placed along the roads inside an area, with sliders and a theme. The library and placement are in
# src/details.js; this hooks it into the data model, the tools, the 3D view, the map and the exports.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'const DET=(()=>{' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


js = open('src/details.js', encoding='utf-8').read().replace('\r\n', '\n')
rep('/* --- building kits and village styles by region --- */', js + '\n/* --- building kits and village styles by region --- */')

# data model
rep("const emptyFeatures=()=>({libs:{},cities:[],", "const emptyFeatures=()=>({libs:{},details:[],cities:[],")
rep("['cities','bases','forests','markers','areas']", "['cities','bases','forests','markers','areas','details']")
rep("const hasFeatures=()=>", "const hasFeatures=()=>(features.details||[]).length||")
rep("$('ftotal').textContent=`${features.cities.length} cities · ",
    "$('ftotal').textContent=`${features.details.length?features.details.length+' street detail areas · ':''}${features.cities.length} cities · ")
rep("garage:{align:true,", "detail:DET.defaults(),garage:{align:true,")
rep("opt.village=Object.assign(defaultOpt().village,opt.village);", "opt.village=Object.assign(defaultOpt().village,opt.village);opt.detail=Object.assign(DET.defaults(),opt.detail);")

# pieces: details are laid last, so buildings, walls and kerbs are already there to keep clear of
rep("`Wall${n}_${w.kind}`));\n  return out;", "`Wall${n}_${w.kind}`));\n  DET.lay(out);\n  return out;")

# shapes
# the Building Maker copies solid() from this page but has no street details, hence the typeof
rep("function solid(shape){\n", "function solid(shape){\n  if(typeof DET!=='undefined'&&DET.isShape(shape))return DET.solid(shape);\n")
rep("  if(shape==='cyl'||shape==='cone'||shape==='dome'||shape==='bank'){const t=solid(shape);",
    "  if(DET.isShape(shape)||shape==='ball')DET.prism(solid(shape),tri);\n  else if(shape==='cyl'||shape==='cone'||shape==='dome'||shape==='bank'){const t=solid(shape);")
rep("['box','gable','cyl','cone','dome','bank'].map(shape=>", "['box','gable','cyl','cone','dome','bank','ball',...DET.shapes].map(shape=>")
# one pass over the pieces fills every batch
rep("for(const b of batches){const out=[];for(const p of all){if(p.shape!==b.shape)continue;const q=rgb(p.colour);out.push(p.x,p.y,p.z0,p.z1,p.len,p.height,p.depth,p.yaw,q[0]/255,q[1]/255,q[2]/255,p.lift||0)}",
    "const by=new Map(batches.map(b=>[b.shape,[]])),tints=new Map();for(const p of all){const out=by.get(p.shape);if(!out)continue;let q=tints.get(p.colour);if(!q)tints.set(p.colour,q=rgb(p.colour));out.push(p.x,p.y,p.z0,p.z1,p.len,p.height,p.depth,p.yaw,q[0]/255,q[1]/255,q[2]/255,p.lift||0)}\n      for(const b of batches){const out=by.get(b.shape);")

# the map: tiny details are skipped when zoomed out; areas are dashed orange outlines
rep("for(const p of pieces()){\n    const[sx,sy]=at([p.x,p.y]),pad=(p.len+p.depth)*s+4;",
    "for(const p of pieces()){\n    if(p.det===1&&(p.len+p.depth)*s<.9)continue;\n    const[sx,sy]=at([p.x,p.y]),pad=(p.len+p.depth)*s+4;")
rep("    for(const f of features.forests){const picked=sel&&sel.o===f;c.setLineDash([6*px,4*px]);",
    "    for(const f of features.details){const picked=sel&&sel.o===f;c.setLineDash([3*px,4*px]);trace(f.pts.map(q=>[q[0]*m,q[1]*m]),true);c.strokeStyle=picked?'#ffdd55':'#ffb347bb';c.lineWidth=(picked?2.5:1.2)*px;c.stroke();c.setLineDash([]);if(tool==='fsel'&&!f.owner)dots(f.pts,picked?sel.point:-1)}\n"
    "    for(const f of features.forests){const picked=sel&&sel.o===f;c.setLineDash([6*px,4*px]);")
rep("features.fields,features.cities,features.forests,features.areas))o.pts.forEach",
    "features.fields,features.cities,features.forests,features.areas,features.details.filter(d=>!d.owner)))o.pts.forEach")

# selecting, editing and deleting areas (city details follow the city and are picked from its panel)
rep("['areas',opt.mark.show?features.areas:[]],", "['areas',opt.mark.show?features.areas:[]],['details',features.details.filter(d=>!d.owner)],")
rep("  for(const o of features.forests)if(inPoly([X,Y],forestOutline(o)))return{type:'forests',o};",
    "  for(const o of features.details){if(o.owner)continue;const P=o.pts.map(q=>[q[0]*m,q[1]*m]);for(let k=0;k<P.length;k++)if(edgeDist(X,Y,[P[k],P[(k+1)%P.length]])<r*.8)return{type:'details',o}}\n"
    "  for(const o of features.forests)if(inPoly([X,Y],forestOutline(o)))return{type:'forests',o};")
rep("else if(s.type==='forests'||s.type==='areas'){", "else if(s.type==='forests'||s.type==='areas'||s.type==='details'){")
rep("else{strip();dropCity(s.o);features.cities=features.cities.filter(o=>o!==s.o)}",
    "else{strip();dropCity(s.o);features.cities=features.cities.filter(o=>o!==s.o);features.details=features.details.filter(d=>d.owner!==s.o.id)}")
rep("const REGIONS=['fields','forests','areas','cities'];", "const REGIONS=['fields','forests','areas','cities','details'];")

# the Street details tool: draw an area like farmland
rep("const isRegion=t=>t==='fwall'||t==='fgarage'||", "const isRegion=t=>t==='fwall'||t==='fgarage'||t==='fdetail'||")
rep("const NEEDS={fgarage:3,", "const NEEDS={fdetail:3,fgarage:3,")
rep("'fvillage','fsite','fgarage',", "'fvillage','fsite','fgarage','fdetail',")
rep('<button data-t="fgarage">Garages</button>', '<button data-t="fgarage">Garages</button><button data-t="fdetail">Street details</button>')
rep("fgarage:'Click corners round an area", "fdetail:'Click corners round an area, or drag to paint its edge. Right-click to finish: the roads inside fill with cars, lamps, benches, bins and more. Or cover the whole map.',fgarage:'Click corners round an area")
rep("tool==='fgarage'||tool==='ffield'||", "tool==='fgarage'||tool==='fdetail'||tool==='ffield'||")
rep("    else if(d.tool==='fgarage'){addGarages(d.pts,opt.garage);sel=null}",
    "    else if(d.tool==='fdetail'){sel={type:'details',o:DET.add(d.pts,opt.detail)}}\n    else if(d.tool==='fgarage'){addGarages(d.pts,opt.garage);sel=null}")
rep("const own={fforest:'forests',fcity:'cities',fbase:'bases'}", "const own={fforest:'forests',fcity:'cities',fbase:'bases',fdetail:'details'}")
rep("||planPanel({range,choose,tick,button,head,apply,names},live,rows);",
    "||planPanel({range,choose,tick,button,head,apply,names},live,rows)||DET.panel({range,choose,tick,button,head,apply,names},live,rows);")

# cities and villages get street details as they are made, and a button to edit them
rep("rows.push(head('New city'),...fields(opt.city),",
    "rows.push(head('New city'),...fields(opt.city),(opt.city.details??=true,tick('Add street details (cars, lamps, benches, bins)',opt.city,'details')),")
rep("    else if(d.tool==='fcity'){sel={type:'cities',o:addCity(d.pts,opt.city)}}",
    "    else if(d.tool==='fcity'){sel={type:'cities',o:addCity(d.pts,opt.city)};if(opt.city.details!==false)DET.add(sel.o.pts,opt.detail,{theme:'auto',owner:sel.o.id})}")
rep("button('New random layout',()=>apply(()=>o.seed=(o.seed+1)%100))));return true}",
    "button('New random layout',()=>apply(()=>o.seed=(o.seed+1)%100))),el('div',{className:'row'},button(features.details.some(d=>d.owner===o.id)?'Edit its street details':'Add street details',()=>DET.forCity(o))));return true}")
rep("range('Damaged buildings',0,1,.05,v,'ruin'),range('Layout seed',0,99,1,v,'seed')",
    "range('Damaged buildings',0,1,.05,v,'ruin'),(v.details??=true,tick('Add street details (cars, lamps, benches, bins)',v,'details')),range('Layout seed',0,99,1,v,'seed')")
rep("village(u,v,radiusM());ruinFrom(n0,opt.village.ruin,opt.village.seed)})",
    "village(u,v,radiusM());ruinFrom(n0,opt.village.ruin,opt.village.seed);if(opt.village.details!==false&&features.buildings.length>n0)DET.aroundVillage([[u,v]],radiusM()+15)})")
rep("const v=opt.village,n0=features.buildings.length,main=villageAlong(d.pts);ruinFrom(n0,v.ruin,v.seed);",
    "const v=opt.village,n0=features.buildings.length,main=villageAlong(d.pts);ruinFrom(n0,v.ruin,v.seed);if(v.details!==false&&features.buildings.length>n0)DET.aroundVillage(d.pts,45);")

# exports: the old per-area meshes leave details out; the Unreal level has one shared mesh per detail
rep("for(const p of pieces()){\n    const house=p.name.startsWith('Building')", "for(const p of pieces()){\n    if(p.det)continue;\n    const house=p.name.startsWith('Building')")
rep("  // everything else: unit blocks, boulders and fence sections", "  // street details: one shared mesh for each kind, placed by the script\n  DET.unreal(add);\n  // everything else: unit blocks, boulders and fence sections")
rep("if(p.name.startsWith('Building')||p.part==='rail')continue;", "if(p.name.startsWith('Building')||p.part==='rail'||p.det===1)continue;")

if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('ok', len(s))
