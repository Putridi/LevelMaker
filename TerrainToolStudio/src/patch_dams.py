# Run after patch_gameplay.py: the Dam tool. Click across a valley (or drag to paint the line), right-click,
# then move the mouse down to set how deep the water is and click. Styles follow the area's theme (concrete
# gravity, arch, earth embankment, old stone, timber mill dam, gabion steps) or can be picked by hand.
# The reservoir behind the dam is filled from the ground up to the water level and exported as water pieces.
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
rep("Object.assign(hints,{fdamage:'", "Object.assign(hints,{fdam:'Click across a valley from one side to the other, or drag to paint the line, then right-click. Move the mouse down to make the water deeper and click to set it.',fdamage:'")
rep("  if(tool==='froad'||tool==='fwall'||tool==='fgarage'||", "  if(tool==='froad'||tool==='fwall'||tool==='fdam'||tool==='fgarage'||")
rep("function featureDown(p,e){\n  editing=false;lastView=e.target;\n",
    "function featureDown(p,e){\n  if(damSet){if(e.timeStamp-damSet.t0>250)damSet.down=true;return}\n  editing=false;lastView=e.target;\n")
rep("function featureUp(){", "function featureUp(){if(damSet){if(damSet.down)damEnd(true);return}")
rep("    else if(d.tool==='fgarage'){addGarages(d.pts,opt.garage);sel=null}",
    "    else if(d.tool==='fdam'){const o=damOpt(),w={kind:'dam',style:o.style,depth:o.depth,water:o.water!==false,height:3,pts:d.pts};features.walls.push(w);sel={type:'walls',o:w};damStart(w)}\n"
    "    else if(d.tool==='fgarage'){addGarages(d.pts,opt.garage);sel=null}")
rep("  if(draft){if(k==='enter')finishDraft();",
    "  if(damSet&&(k==='escape'||k==='enter')){damEnd(k==='enter');e.preventDefault();return}\n  if(draft){if(k==='enter')finishDraft();")
rep("  else if(tool==='fgarage')rows.push(...garageFields(range,choose,button,head,tick));",
    "  else if(tool==='fdam')rows.push(...damFields(damOpt(),range,choose,button,head,tick,false));\n"
    "  else if(tool==='fgarage')rows.push(...garageFields(range,choose,button,head,tick));")
rep("    else if(sel.type==='walls'){rows.push(",
    "    else if(sel.type==='walls'&&isDam(o))rows.push(...damFields(o,range,choose,button,head,tick,true));\n    else if(sel.type==='walls'){rows.push(")
# exports: each dam is one mesh, its water another one with no collision
rep("    const house=p.name.startsWith('Building'),bridge=p.name.startsWith('Bridge'),key=house||bridge?p.name:`W${Math.floor(p.x/100)}_${Math.floor(p.y/100)}`;",
    "    const house=p.name.startsWith('Building'),bridge=p.name.startsWith('Bridge'),dam=p.dam!==undefined,key=dam?`D${p.dam}${p.nocol?'W':''}`:house||bridge?p.name:`W${Math.floor(p.x/100)}_${Math.floor(p.y/100)}`;")
rep("      else if(bridge){g={name:'SM_TT_'+p.name,group:'Bridges',x:p.x,y:p.y,z:p.z0*mh,rot:0,list:[]}}",
    "      else if(bridge){g={name:'SM_TT_'+p.name,group:'Bridges',x:p.x,y:p.y,z:p.z0*mh,rot:0,list:[]}}\n"
    "      else if(dam){g={name:`SM_TT_Dam${p.dam}${p.nocol?'_Water':''}`,group:'Dams',x:p.x,y:p.y,z:p.z0*mh,rot:0,list:[]}}")
rep("      return{faces:shape.f,colour:p.colour,collide:p.shape!=='bank',points:shape.v.map(",
    "      return{faces:shape.f,colour:p.colour,collide:p.shape!=='bank'&&!p.nocol,points:shape.v.map(")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('dams: Dam tool with styles, depth by dragging, reservoirs')
