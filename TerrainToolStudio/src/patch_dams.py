# Run after patch_gameplay.py: the Dam tool. Click across a valley (or drag to paint the line), right-click,
# then move the mouse down to set how tall the dam is and click. Styles follow the area's theme (concrete
# gravity, arch, earth embankment, old stone, timber mill dam, gabion steps) or can be picked by hand.
# Only the dam is built; the water is left to the engine.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function damPlan(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


js = open('src/dams.js', encoding='utf-8').read().replace('\r\n', '\n')
rep("function wallPieces(out,line,kind,height,name){\n", js + "function wallPieces(out,line,kind,height,name){\n")
rep("  features.walls.forEach((w,n)=>wallPieces(out,w.pts.map(p=>[p[0]*mapM(),p[1]*mapM()]),w.kind,w.height,`Wall${n}_${w.kind}`));",
    "  features.walls.forEach((w,n)=>isDam(w)?damPieces(out,w,`Wall${n}_dam`,n):wallPieces(out,w.pts.map(p=>[p[0]*mapM(),p[1]*mapM()]),w.kind,w.height,`Wall${n}_${w.kind}`));")
# the tool
rep('<button data-t="fwall">Wall / fence</button>', '<button data-t="fwall">Wall / fence</button><button data-t="fdam">Dam</button>')
rep("const FEATURE_TOOLS=['fdamage','fsel','froad','fwall',", "const FEATURE_TOOLS=['fdamage','fsel','froad','fwall','fdam',")
rep("Object.assign(hints,{fdamage:'", "Object.assign(hints,{fdam:'Click across a valley from one side to the other, or drag to paint the line, then right-click. Move the mouse down to make the dam taller and click to set it.',fdamage:'")
rep("  if(tool==='froad'||tool==='fwall'||tool==='fgarage'||", "  if(tool==='froad'||tool==='fwall'||tool==='fdam'||tool==='fgarage'||")
rep("function featureDown(p,e){\n  editing=false;lastView=e.target;\n",
    "function featureDown(p,e){\n  if(damLive()){if(e.timeStamp-damSet.t0>250)damSet.down=true;return}\n  editing=false;lastView=e.target;\n")
rep("function featureUp(){", "function featureUp(){if(damLive()){if(damSet.down)damEnd(true);return}")
rep("    else if(d.tool==='fgarage'){addGarages(d.pts,opt.garage);sel=null}",
    "    else if(d.tool==='fdam'){const o=damOpt(),w={kind:'dam',style:o.style,depth:o.depth,height:3,pts:d.pts};features.walls.push(w);sel={type:'walls',o:w};damStart(w)}\n"
    "    else if(d.tool==='fgarage'){addGarages(d.pts,opt.garage);sel=null}")
rep("  if(draft){if(k==='enter')finishDraft();",
    "  if(damLive()&&(k==='escape'||k==='enter')){damEnd(k==='enter');e.preventDefault();return}\n  if(draft){if(k==='enter')finishDraft();")
rep("  else if(tool==='fgarage')rows.push(...garageFields(range,choose,button,head,tick));",
    "  else if(tool==='fdam')rows.push(...damFields(damOpt(),range,choose,button,head,tick,false));\n"
    "  else if(tool==='fgarage')rows.push(...garageFields(range,choose,button,head,tick));")
rep("    else if(sel.type==='walls'){rows.push(",
    "    else if(sel.type==='walls'&&isDam(o))rows.push(...damFields(o,range,choose,button,head,tick,true));\n    else if(sel.type==='walls'){rows.push(")
# exports: each dam is one mesh
rep("    const house=p.name.startsWith('Building'),bridge=p.name.startsWith('Bridge'),key=house||bridge?p.name:`W${Math.floor(p.x/100)}_${Math.floor(p.y/100)}`;",
    "    const house=p.name.startsWith('Building'),bridge=p.name.startsWith('Bridge'),dam=p.dam!==undefined,key=dam?`D${p.dam}`:house||bridge?p.name:`W${Math.floor(p.x/100)}_${Math.floor(p.y/100)}`;")
rep("      else if(bridge){g={name:'SM_TT_'+p.name,group:'Bridges',x:p.x,y:p.y,z:p.z0*mh,rot:0,list:[]}}",
    "      else if(bridge){g={name:'SM_TT_'+p.name,group:'Bridges',x:p.x,y:p.y,z:p.z0*mh,rot:0,list:[]}}\n"
    "      else if(dam){g={name:`SM_TT_Dam${p.dam}`,group:'Dams',x:p.x,y:p.y,z:p.z0*mh,rot:0,list:[]}}")
# mesh pieces made of several solids (dams) draw every outline in the top views
rep("if(p.shape==='mesh'){c.beginPath();p.outline.forEach((q,i)=>c[i?'lineTo':'moveTo'](...at(q)));c.closePath();c.fillStyle=p.colour;c.fill();",
    "if(p.shape==='mesh'){c.beginPath();for(const o of p.outlines||[p.outline])o.forEach((q,i)=>c[i?'lineTo':'moveTo'](...at(q)));c.closePath();c.fillStyle=p.colour;c.fill();")
rep("if(p.shape==='mesh'){trace(p.outline,true);c.fillStyle=p.colour;c.fill();",
    "if(p.shape==='mesh'){c.beginPath();for(const o of p.outlines||[p.outline]){o.forEach((q,i)=>c[i?'lineTo':'moveTo'](...at(q)));c.closePath()}c.fillStyle=p.colour;c.fill();")
# a dam mesh is drawn as one mesh but collides through convex pieces, one per stretch, so curves and slopes can be walked on
rep("    const parts=g.list.map(p=>{if(p.shape==='mesh')return MESHP.part(p,g.x,g.y,g.z,g.rot);",
    "    const parts=g.list.flatMap(p=>{if(p.shape==='mesh'&&p.hulls){const q=MESHP.part(p,g.x,g.y,g.z,g.rot);q.collide=false;return[q,...p.hulls.map(h=>({...MESHP.part(h,g.x,g.y,g.z,g.rot),hullOnly:true}))]}if(p.shape==='mesh')return MESHP.part(p,g.x,g.y,g.z,g.rot);")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('dams: Dam tool with styles, height by dragging')
