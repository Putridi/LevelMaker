# Run after patch_blockout.py. The pivot of every building mesh in the Unreal level is the centre of its footprint at ground
# level (X and Y at the middle of the mesh's bounds, Z at the base), so the Unreal gizmo sits on the building and moving
# or rotating it is easy. The meshes are re-centred when they are written and each placement is shifted by the same amount
# (turned by the building's yaw and scaled like the mesh), so nothing moves on the map.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep("  const word=t=>t.replace(/[^A-Za-z0-9]+/g,'');\n",
    "  const word=t=>t.replace(/[^A-Za-z0-9]+/g,'');\n"
    "  // pivot at the middle of the footprint: ctr = middle of a mesh's bounds, moved = the parts shifted by -c, off = where a copy's\n"
    "  // origin moves to (the shift c, scaled like the copy and turned by its yaw in degrees)\n"
    "  const ctr=parts=>{let x0=1e12,x1=-1e12,y0=1e12,y1=-1e12;for(const q of parts)for(const v of q.points){x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);y0=Math.min(y0,v[1]);y1=Math.max(y1,v[1])}return x0>x1?[0,0]:[(x0+x1)/2,(y0+y1)/2]};\n"
    "  const moved=(parts,c)=>parts.map(q=>({...q,points:q.points.map(v=>[v[0]-c[0],v[1]-c[1],v[2]])}));\n"
    "  const off=(c,sx,sy,yaw)=>{const a=yaw/57.29578,k=Math.cos(a),n=Math.sin(a),x=c[0]*sx,y=c[1]*sy;return[x*k-y*n,x*n+y*k]};\n")
# containers: the shared unit
rep("addAll('SM_TT_Container',()=>({kind:'building',group:'Buildings',size:[b0.w*100,b0.d*100,Math.max(1,...unit.flatMap(q=>q.points.map(v=>v[2]-u0)))],parts:unit}),list,Infinity)}",
    "for(const r of list){const o=off(cu,r[0][6],r[0][7],r[0][4]);r[0][0]+=o[0];r[0][1]+=o[1]}\n"
    "    addAll('SM_TT_Container',()=>({kind:'building',group:'Buildings',size:[b0.w*100,b0.d*100,Math.max(1,...unit.flatMap(q=>q.points.map(v=>v[2]-u0)))],parts:moved(unit,cu)}),list,Infinity)}")
rep("const{g:g0,b:b0}=boxes[0],unit=levels(g0)[0]||[],u0=unit.length?Math.min(...unit.map(low)):0,list=[];",
    "const{g:g0,b:b0}=boxes[0],unit=levels(g0)[0]||[],u0=unit.length?Math.min(...unit.map(low)):0,list=[],cu=ctr(unit);")
# one box that does not fit the unit: its own mesh
rep("add(g.name,()=>({kind:'building',group:'Buildings',size:[b.w*100,b.d*100,b.h*100],parts:g.parts}),[g.x,g.y,g.z,0,g.yaw,0,1,1,1]);continue}\n      for(const l of L)",
    "{const c1=ctr(g.parts),o=off(c1,1,1,g.yaw);add(g.name,()=>({kind:'building',group:'Buildings',size:[b.w*100,b.d*100,b.h*100],parts:moved(g.parts,c1)}),[g.x+o[0],g.y+o[1],g.z,0,g.yaw,0,1,1,1])}continue}\n      for(const l of L)")
# the shared mesh of a type
rep("const full=libFull(type);if(full)size=full.size;",
    "const full=libFull(type);if(full)size=full.size;const c0=full?[0,0]:ctr(model.parts),mp=full?model.parts:moved(model.parts,c0);")
rep("parts:model.parts,...(full?{fbx:full.fbx", "parts:mp,...(full?{fbx:full.fbx")
rep("[g.x,g.y,g.z,0,g.yaw,0,sc[0],sc[1],sc[2]])}}",
    "(o=>[g.x+o[0],g.y+o[1],g.z,0,g.yaw,0,sc[0],sc[1],sc[2]])(off(c0,sc[0],sc[1],g.yaw)))}}")
# meshes of their own (ruins, odd shapes)
rep("own=x=>()=>({kind:'building',group:'Buildings',size:[x.b.w*100,x.b.d*100,x.b.h*100],parts:x.g.parts});",
    "own=x=>()=>({kind:'building',group:'Buildings',size:[x.b.w*100,x.b.d*100,x.b.h*100],parts:moved(x.g.parts,ctr(x.g.parts))}),at=x=>{const o=off(ctr(x.g.parts),1,1,x.g.yaw);return[x.g.x+o[0],x.g.y+o[1],x.g.z,0,x.g.yaw,0,1,1,1]};")
rep("list.map(x=>[[x.g.x,x.g.y,x.g.z,0,x.g.yaw,0,1,1,1],x.g.parts.map(q=>q.colour)])", "list.map(x=>[at(x),x.g.parts.map(q=>q.colour)])")
rep("for(const x of list)add(x.g.name,own(x),[x.g.x,x.g.y,x.g.z,0,x.g.yaw,0,1,1,1])}", "for(const x of list)add(x.g.name,own(x),at(x))}")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('pivot: building meshes are centred on their footprint')
