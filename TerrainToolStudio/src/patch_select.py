# Run after patch_options.py: pick several things at once in the Select / move tool (Shift-click, a box,
# Ctrl+A), move / turn / copy / delete them together with the gizmo, and snap and line up buildings
# (src/multi.js).
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'const MS=(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep('\nfunction labels(){', '\n' + open('src/multi.js', encoding='utf-8').read().replace('\r\n', '\n') + '\nfunction labels(){')
# pointer: the Select tool asks the multi-pick first
rep("  sel=hitTest(u,v);showFields();\n  if(sel&&sel.type!=='rows'){editing=true;drag=",
    "  if(MS.down(u,v,e))return;\n  sel=hitTest(u,v);showFields();\n  if(sel&&sel.type!=='rows'){editing=true;drag=")
rep("function featureDrag(p){\n", "function featureDrag(p){\n  if(MS.move(p))return;\n")
rep("  if(!o.pts){o.u=clamp(drag.start[0]+du);o.v=clamp(drag.start[1]+dv)}",
    "  if(!o.pts){o.u=clamp(drag.start[0]+du);o.v=clamp(drag.start[1]+dv);if(sel.type==='buildings'){if(drag.rot0===undefined)drag.rot0=o.rot;o.rot=drag.rot0;MS.snapB(o)}}")
rep("function featureUp(){", "function featureUp(){if(MS.up())return;")
rep("  if(!sel||!FEATURE_TOOLS.includes(tool))return;\n  if(k==='delete'",
    "  if(FEATURE_TOOLS.includes(tool)&&MS.key(e,k))return;\n  if(!sel||!FEATURE_TOOLS.includes(tool))return;\n  if(k==='delete'")
rep("const rotateSelected=deg=>{if(sel&&!sel.o.pts", "const rotateSelected=deg=>{if(MS.active())return MS.turn(deg);if(sel&&!sel.o.pts")
# right-click on one of several picked things offers what can be done to all of them
rep("function mapContext(e,p){if(!p||!FEATURE_TOOLS.includes(tool))return false;const h=hitTest(p[0]/(N-1),p[1]/(N-1));if(!h)return false;\n",
    "function mapContext(e,p){if(!p||!FEATURE_TOOLS.includes(tool))return false;const h=hitTest(p[0]/(N-1),p[1]/(N-1));if(!h)return false;\n"
    "  if(MS.active()&&MS.items.some(it=>it.o===h.o)){const n=MS.items.length;mapMenu(e.clientX,e.clientY,[['Turn 90°',()=>MS.turn(90)],['Turn −90°',()=>MS.turn(-90)],['Copy all  (Ctrl+D)',MS.duplicate],null,[`Delete all ${n} picked  (Del)`,MS.remove,true]]);return true}\n")
# settings panel
rep("const box=$('ffields');if(sel&&!features[sel.type].includes(sel.o))sel=null;",
    "const box=$('ffields');if(sel&&(sel.type==='group'?!MS.active():!features[sel.type].includes(sel.o)))sel=null;")
rep("head,apply,names},live,rows);\n  if(live){", "head,apply,names},live,rows);\n  if(live&&MS.active())MS.fields(rows,el,button);\n  else if(live){")
rep("    if(sel.type==='buildings')rows.push(el('div',{className:'row'},button('Export this building (.fbx)',",
    "    if(sel.type==='buildings')MS.buildingTools(rows,el,button);\n    if(sel.type==='buildings')rows.push(el('div',{className:'row'},button('Export this building (.fbx)',")
# drawing
rep("  if(opt.mark.show&&!GAMEVIEW){paintMarks(c,at,px,s);", "  if(!GAMEVIEW)MS.paint(c,at,px);\n  if(opt.mark.show&&!GAMEVIEW){paintMarks(c,at,px,s);")
rep("  paintSight(c);paintBalance(c);\n", "  if(!GAMEVIEW){paintSight(c);paintBalance(c);MS.paintBox(c)}\n")
# the Select tool's hint
rep("Object.assign(hints,{fsel:'Click a road, wall or building to select it. Drag a point or building to move it. W move, E rotate, R scale with the gizmo. Delete removes.',",
    "Object.assign(hints,{fsel:'Click a road, wall or building to select it. Shift-click or drag a box on empty ground to pick several; Ctrl+A picks all buildings and walls. Drag to move (snaps to roads and buildings, Alt = free). W move, E rotate, R scale. Delete removes.',")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('multi-pick added')
