import os
S = os.path.dirname(os.path.abspath(__file__))
path = 'er2-terrain-tool.html'
s = open(S + '/er2-terrain-tool.before-city.html', encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


def read(name):
    return open(S + '/' + name, encoding='utf-8').read().replace('\r\n', '\n')


rep('<button data-t="ffield">Fields</button>', '<button data-t="ffield">Fields</button><button data-t="fcity">City</button>')
rep("Asphalt:'#4b4c50',", "Asphalt:'#4b4c50',Pavement:'#918f88',")
rep("  if(t.military)return militaryKit(b,t,colour,put);\n", "  if(t.military)return militaryKit(b,t,colour,put);\n  if(t.city)return cityKit(b,t,colour,put);\n")
rep("const emptyFeatures=()=>({", read('city_defs.js') + "const emptyFeatures=()=>({cities:[],")
rep("for(const k of['bases','forests','markers','areas'])", "for(const k of['cities','bases','forests','markers','areas'])")
rep("field:defaultField(),base:defaultBase(),", "field:defaultField(),city:defaultCity(),base:defaultBase(),")
rep("'ffield','fforest','fbase',", "'ffield','fcity','fforest','fbase',")
rep("Object.assign(hints,{fforest:", "Object.assign(hints,{fcity:'Click corners round the city, or drag to paint its edge. Right-click to finish; it closes itself.',fforest:")
rep("||features.markers.length||features.areas.length;\n", "||features.markers.length||features.areas.length||features.cities.length;\n")
rep("concat(features.bases.map(b=>surfaceIndex(b.ground)),", "concat(features.bases.map(b=>surfaceIndex(b.ground)),features.cities.flatMap(c=>[surfaceIndex(c.ground),surfaceIndex('Orchard grass')]),")
rep("const sculpted=H.slice();shapeFields();shapeBases();shapeForests();\n", "const sculpted=H.slice();shapeFields();shapeCities();shapeBases();shapeForests();\n")
rep("||features.bases.length||features.forests.length){\n", "||features.bases.length||features.forests.length||features.cities.length){\n")
rep("featVersion++;if(features.fields.length||treeCache.length||features.forests.length||woodCache.length)plantVersion++;",
    "featVersion++;if(features.fields.length||treeCache.length||features.forests.length||features.cities.length||woodCache.length)plantVersion++;")
rep("  if(features.fields.length)clearPlots();\n  baseGround();\n", "  if(features.fields.length)clearPlots();\n  cityGround();baseGround();\n")
rep("  if(!features.forests.length)return woodCache.length?(woodKey='',woodCache=[]):woodCache;",
    "  if(!features.forests.length&&!features.cities.length)return woodCache.length?(woodKey='',woodCache=[]):woodCache;")
rep("    sow(f.grass,thinSmall,()=>has('grass'),.35,false);\n  });\n  return out;",
    "    sow(f.grass,thinSmall,()=>has('grass'),.35,false);\n  });\n  cityTrees(out);\n  return out;")
rep('/* --- military bases --- */', read('city.js') + '\n/* --- military bases --- */')

# drawing and editing
rep("const isRegion=t=>t==='fwall'||t==='ffield'||", "const isRegion=t=>t==='fwall'||t==='ffield'||t==='fcity'||")
rep("const REGIONS=['fields','forests','areas'];", "const REGIONS=['fields','forests','areas','cities'];")
rep("const NEEDS={ffield:3,", "const NEEDS={fcity:3,ffield:3,")
rep("    else if(d.tool==='fforest'){", "    else if(d.tool==='fcity'){sel={type:'cities',o:addCity(d.pts,opt.city)}}\n    else if(d.tool==='fforest'){")
rep("['forests',features.forests],['fields',features.fields]])", "['forests',features.forests],['cities',features.cities],['fields',features.fields]])")
rep("  for(const o of features.forests)if(inPoly([X,Y],forestOutline(o)))return{type:'forests',o};\n",
    "  for(const o of features.forests)if(inPoly([X,Y],forestOutline(o)))return{type:'forests',o};\n  for(const o of features.cities)if(inPoly([X,Y],forestOutline(o)))return{type:'cities',o};\n")
rep("||tool==='fforest'||tool==='fbound'||", "||tool==='fforest'||tool==='fcity'||tool==='fbound'||")
rep("else if(sel&&sel.type==='forests')relayoutForest(sel.o);refresh(was);",
    "else if(sel&&sel.type==='forests')relayoutForest(sel.o);else if(sel&&sel.type==='cities')relayoutCity(sel.o);refresh(was);")
rep("delete p.base;delete p.forest;", "delete p.base;delete p.forest;delete p.city;")
rep("    else if(s.type==='forests'||s.type==='areas'){",
    "    else if(s.type==='cities'){if(s.point!==undefined&&s.o.pts.length>3){s.o.pts.splice(s.point,1);relayoutCity(s.o)}else{strip();dropCity(s.o);features.cities=features.cities.filter(o=>o!==s.o)}}\n    else if(s.type==='forests'||s.type==='areas'){")
rep("if(s.type==='forests')relayoutForest(s.o);if(s.type==='fields'){", "if(s.type==='forests')relayoutForest(s.o);if(s.type==='cities')relayoutCity(s.o);if(s.type==='fields'){")
rep("else if(sel&&sel.type==='forests')relayoutForest(sel.o)});else{", "else if(sel&&sel.type==='forests')relayoutForest(sel.o);else if(sel&&sel.type==='cities')relayoutCity(sel.o)});else{")
rep("planned=planPanel({range,choose,tick,button,head,apply,names},live,rows);",
    "planned=cityPanel({range,choose,tick,button,head,apply,names},live,rows)||planPanel({range,choose,tick,button,head,apply,names},live,rows);")
rep("function featureInfo(){$('ftotal').textContent=`", "function featureInfo(){$('ftotal').textContent=`${features.cities.length} cities · ")
rep("    for(const f of features.forests){const picked=",
    "    for(const f of features.cities){const picked=sel&&sel.o===f;c.setLineDash([10*px,5*px]);trace(forestOutline(f),true);c.strokeStyle=picked?'#ffdd55':'#9fd0ffaa';c.lineWidth=(picked?2.5:1.2)*px;c.stroke();c.setLineDash([]);if(tool==='fsel')dots(f.pts,picked?sel.point:-1)}\n    for(const f of features.forests){const picked=")
rep("features.bridges,features.fields,features.forests,features.areas))", "features.bridges.concat(),features.fields,features.cities,features.forests,features.areas))") if False else None
rep("features.walls.filter(w=>!w.base),features.bridges,features.fields,features.forests,features.areas))",
    "features.walls.filter(w=>!w.base),features.bridges,features.fields,features.cities,features.forests,features.areas))")
rep("for(const p of features.paths){line(p,false,sel&&sel.o===p);if(tool==='fsel')dots(p.pts,sel&&sel.o===p?sel.point:-1)}",
    "for(const p of features.paths){line(p,false,sel&&sel.o===p);if(tool==='fsel'&&(!p.city||sel&&sel.o===p))dots(p.pts,sel&&sel.o===p?sel.point:-1)}")
rep("features.paths.concat(features.walls.filter(w=>!w.base),", "features.paths.filter(p=>!p.city||sel&&sel.o===p).concat(features.walls.filter(w=>!w.base),")
rep("change(()=>{strip();let n=0;for(const p of features.paths)if(!isDug(p)&&", "change(()=>{strip();let n=0;for(const p of features.paths)if(!isDug(p)&&!p.city&&!p.base&&")

# live woodland settings
rep('/* --- military bases --- */', read('live.js') + '/* --- military bases --- */')
rep("  const forestFields=f=>[choose('Type',names(FORESTS),f.preset,v=>Object.assign(f,forestType(v))),range('Trees per hectare',0,800,10,f,'density'),range('Bushes per hectare',0,1500,10,f,'under'),range('Long grass per hectare',0,1500,10,f,'grass'),range('Tree size',.5,2,.05,f,'size','×'),",
    "  const forestFields=f=>{const placed=features.forests.includes(f),note=para(placed?woodNote(f):''),grow=(text,min,max,step,k,unit)=>placed?growSlider(f,note,text,min,max,step,k,unit):range(text,min,max,step,f,k,unit);\n    return[choose('Type',names(FORESTS),f.preset,v=>{Object.assign(f,forestType(v))}),grow('Trees per hectare',0,800,5,'density'),grow('Bushes per hectare',0,1500,10,'under'),grow('Long grass per hectare',0,1500,10,'grass'),grow('Tree size',.5,2,.05,'size','×'),...(placed?[note]:[]),")
rep("tick('Paint forest floor',f,'floor'),range('Layout seed',0,99,1,f,'seed')];\n", "tick('Paint forest floor',f,'floor'),range('Layout seed',0,99,1,f,'seed')]};\n")
# the thing just drawn stays selected, so its settings change it and not the next one
rep("  const live=sel&&tool==='fsel'||sel&&tool==='fhouse';",
    "  const own={fforest:'forests',fcity:'cities',fbase:'bases'},live=sel&&(tool==='fsel'||tool==='fhouse'||own[tool]===sel.type);")
rep("    rows.push(el('div',{className:'row'},...(sel.o.pts?[button('Add point',addPoint)]:[]),",
    "    if(own[tool]===sel.type)rows.push(el('div',{className:'row'},button('Done: set up another',()=>{sel=null;showFields();schedule()})));\n    rows.push(el('div',{className:'row'},...(sel.o.pts?[button('Add point',addPoint)]:[]),")
rep("    if(!draft||draft.tool!==tool)draft={tool,pts:[]};", "    if(!draft||draft.tool!==tool){draft={tool,pts:[]};if(sel){sel=null;showFields()}}")

# woodland makes way
rep('/* --- military bases --- */', read('clear.js') + '/* --- military bases --- */')
rep("const edge=f.edge,spill=edge*2,at=(x,y)=>{", "const edge=f.edge,spill=edge*2,taken=openGround(f.gap??12),at=(x,y)=>{")
rep("    return d<=0?0:Math.min(1,.35+d/(edge+3)*.65)};", "    return d<=0||taken(x,y)?0:Math.min(1,.35+d/(edge+3)*.65)};")
rep("pts.push(b);const p=addStreet(pts,f.track);p.forest=f.id}\n}",
    "pts.push(b);features.paths.push({...opt[f.track],kind:f.track,id:newId(),forest:f.id,pts:pts.map(q=>[+clamp(q[0]/m,.003,.997).toFixed(6),+clamp(q[1]/m,.003,.997).toFixed(6)])})}\n  trimTracks(openGround(5),p=>p.forest===f.id);\n}")
rep("function change(fn){busy(()=>{const was=shownNow();pushUndo();fn();refresh(was);", "function change(fn){busy(()=>{const was=shownNow();pushUndo();const had=standing();fn();makeWay(had);refresh(was);")
rep("range('Ragged edge',0,40,1,f,'edge',' m'),", "range('Ragged edge',0,40,1,f,'edge',' m'),range('Stand back from buildings',0,60,1,Object.assign(f,{gap:f.gap??12}),'gap',' m'),")

# tools put themselves away
rep("function finishDraft(){\n  const d=draft;draft=null;if(!d)return;\n  if(d.pts.length<(NEEDS[d.tool]||2)){schedule();return}\n",
    "function finishDraft(switching){\n  const d=draft;draft=null;if(!d)return;\n  if(d.pts.length<(NEEDS[d.tool]||2)){schedule();return}\n"
    "  // unless asked to keep drawing, put the tool away and leave the new thing selected\n"
    "  const away=switching!==true&&!opt.keep;if(away){sel=null;setTool('fsel')}\n")
rep("features.paths.push(p);relayout(p);sel=null}", "features.paths.push(p);relayout(p);sel=away?{type:'paths',o:p}:null}")
rep("features.walls.push(w);sel=null}});", "features.walls.push(w);sel=away?{type:'walls',o:w}:null}});")
rep("function setTool(t){if(draft&&draft.tool!==t)finishDraft();tool=t;showFields();", "function setTool(t){if(draft&&draft.tool!==t)finishDraft(true);tool=t;showFields();")
rep("$('hint').textContent=hints[t];schedule()}", "$('hint').textContent=hints[t]+(placing()?' Right-click or Esc puts the tool away.':'');schedule()}\n"
    "// a drawing or placing tool is in hand\n"
    "const placing=()=>FEATURE_TOOLS.includes(tool)&&tool!=='fsel';")
rep("document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>setTool(b.dataset.t));",
    "document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>setTool(b.dataset.t===tool&&placing()?'fsel':b.dataset.t));")
rep("const click=nav.button===2&&!nav.moved;nav=null;if(click&&draft){endEdit();finishByClick()}}}",
    "const click=nav.button===2&&!nav.moved;nav=null;if(click&&draft){endEdit();finishByClick()}else if(click&&placing()){endEdit();sel=null;setTool('fsel')}}}")
rep("  if(!sel||!FEATURE_TOOLS.includes(tool))return;\n  if(k==='delete'",
    "  if(k==='escape'&&placing()){e.preventDefault();sel=null;setTool('fsel');return}\n  if(!sel||!FEATURE_TOOLS.includes(tool))return;\n  if(k==='delete'")
# the second half of a double-click on a start point is swallowed whichever tool is now in hand
rep("    // the second half of a double-click on the start point must not begin a new line\n    if(justClosed&&e.timeStamp-justClosed.time<500&&Math.hypot(justClosed.u-u,justClosed.v-v)*m<snapM()){justClosed=null;return}\n", "")
rep("  const u=p[0]/(N-1),v=p[1]/(N-1),m=mapM();\n  if(tool==='froad'||",
    "  const u=p[0]/(N-1),v=p[1]/(N-1),m=mapM();\n  // the second half of a double-click on the start point must not begin a new line or drag the new one\n"
    "  if(justClosed&&e.timeStamp-justClosed.time<500&&Math.hypot(justClosed.u-u,justClosed.v-v)*m<snapM()){justClosed=null;return}\n  if(tool==='froad'||")
# the browser's own right-click menu stays shut, even over the Working box that appears as a line is finished
rep("addEventListener('keydown',featureKey);",
    "addEventListener('keydown',featureKey);\naddEventListener('contextmenu',e=>{if(!e.target.closest||!e.target.closest('input[type=text],input[type=number],textarea'))e.preventDefault()});\n"
    "$('fkeep').onchange=()=>{opt.keep=$('fkeep').checked};")
rep('<label><span>Clear plants under new ones</span><input type="checkbox" id="fclear" checked></label>',
    '<label><span>Clear plants under new ones</span><input type="checkbox" id="fclear" checked></label>\n<label><span>Keep drawing after finishing</span><input type="checkbox" id="fkeep"></label>')
rep("function overviewControls(){", "function overviewControls(){$('fkeep').checked=!!opt.keep;")

open(path, 'w', encoding='utf-8', newline='\r\n' if crlf else '\n').write(s)
print('ok', len(s))
