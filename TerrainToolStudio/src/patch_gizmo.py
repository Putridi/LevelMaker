# Run after patch_viewport.py: the Unreal-style transform gizmo (src/gizmo.js) for buildings, bases and
# markers, and a height above the ground (lift) for buildings.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'const GZ=(()=>{' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


# after the input handlers, so pick() and the views exist
rep('\nfunction labels(){', '\n' + open('src/gizmo.js', encoding='utf-8').read().replace('\r\n', '\n') + '\nfunction labels(){')
rep('renderPlants();renderFigure();renderPieces()};', 'renderPlants();renderFigure();renderPieces();GZ.draw3d()};')
rep('  drawPlants(c,ox,oy,s);drawFeatures(c);\n', '  drawPlants(c,ox,oy,s);drawFeatures(c);GZ.draw2d(c);\n')
# Q and E were turn left / right; they are now the gizmo's select and rotate, as in Unreal
rep("else if(k==='q')rotateSelected(-15);else if(k==='e')rotateSelected(15);else if(k==='escape')", "else if(k==='escape')")
# a building's height above the ground, in metres, on every piece of it
rep("const put=(lx,ly,o)=>{const[x,y]=toWorld(b,lx,ly);out.push({shape:'box',name,x,y,z0:z,z1:z,yaw:b.rot,lift:0,colour,...o})};",
    "const put=(lx,ly,o)=>{const[x,y]=toWorld(b,lx,ly),q={shape:'box',name,x,y,z0:z,z1:z,yaw:b.rot,lift:0,colour,...o};if(b.lift)q.lift=(q.lift||0)+b.lift;out.push(q)};")
rep("group:'Buildings',x:b.u*m,y:b.v*m,z:(b.z??heightAtM(b.u*m,b.v*m))*mh,rot:b.rot,list:[]}",
    "group:'Buildings',x:b.u*m,y:b.v*m,z:(b.z??heightAtM(b.u*m,b.v*m))*mh+(b.lift||0),rot:b.rot,list:[]}")

# game view (G): the guides are not drawn and nothing is picked
rep("shown=FEATURE_TOOLS.includes(tool),px=devicePixelRatio,s=scale2()/m;", "shown=FEATURE_TOOLS.includes(tool)&&!GAMEVIEW,px=devicePixelRatio,s=scale2()/m;")
rep("  if(opt.mark.show){paintMarks(c,at,px,s);", "  if(opt.mark.show&&!GAMEVIEW){paintMarks(c,at,px,s);")
rep("tool,mapM(),N,sel&&sel.point,opt.mark.show].join();", "tool,mapM(),N,sel&&sel.point,opt.mark.show,GAMEVIEW].join();")
rep("Delete removes, Q / E rotate.'", "W move, E rotate, R scale with the gizmo. Delete removes.'")

if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('gizmo: move, rotate, scale')
