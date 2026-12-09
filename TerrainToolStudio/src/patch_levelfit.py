# Run after patch_collision.py. The Unreal level shares one mesh for every building of a type and stretches it to each
# building's size. That is wrong for a building that differs from the shared one (damaged, a different stack of
# containers, another roof), so such a building gets a mesh of its own, placed once. The shared model is also picked
# from the undamaged buildings, so intact ones are not marked as odd because the middle-sized one was a ruin.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep("let{g:model,b:size}=list[list.length>>1];",
    "const pool=list.filter(x=>!x.b.ruin),pick=pool.length?pool:list;let{g:model,b:size}=pick[pick.length>>1];")
rep("    for(const{g,b}of list)add('SM_TT_Bld_'+word(type),",
    "    const shapeOf=parts=>{const lo=[1e12,1e12,1e12],hi=[-1e12,-1e12,-1e12];for(const q of parts.flatMap(r=>r.points))for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],q[a]);hi[a]=Math.max(hi[a],q[a])}return hi.map((x,a)=>x-lo[a])},base=shapeOf(model.parts);\n"
    "    for(const{g,b}of list){const sc=[b.w/size.w,b.d/size.d,b.h/size.h];\n"
    "      if(!full&&g!==model&&(b.ruin>0||g.parts.length!==model.parts.length||shapeOf(g.parts).some((v,k)=>Math.abs(base[k]*sc[k]-v)>Math.max(50,.12*v)))){add(g.name,()=>({kind:'building',group:'Buildings',size:[b.w*100,b.d*100,b.h*100],parts:g.parts}),[g.x,g.y,g.z,0,g.yaw,0,1,1,1]);continue}\n"
    "      add('SM_TT_Bld_'+word(type),")
rep("[g.x,g.y,g.z,0,g.yaw,0,b.w/size.w,b.d/size.d,b.h/size.h])}", "[g.x,g.y,g.z,0,g.yaw,0,sc[0],sc[1],sc[2]])}}")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('level export: buildings that differ from the shared model get their own mesh')
