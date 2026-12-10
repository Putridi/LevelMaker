# Run after patch_swaps.py. Block-out export: the Unreal level has very few building meshes. Every small house type
# (izba, log, clapboard, cottage, villa ...) shares THREE house meshes (buildings take them in turn), sheds/banyas THREE shed meshes and garages THREE garage meshes;
# the other types keep one mesh each. Whatever the size or shape, a building uses the shared mesh stretched to its size.
# Only ruined buildings still get a mesh of their own (they really are different). Colour comes from the shared mesh.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep("(types.get(b.type)||types.set(b.type,[]).get(b.type)).push({g,b})}",
    "let fam=BLOCKOUT[b.type]||b.type;if(BLOCKOUT[b.type]&&!(b.ruin>0)){TURN[fam]=(TURN[fam]||0)+1;fam+='#'+(TURN[fam]%3)}(types.get(fam)||types.set(fam,[]).get(fam)).push({g,b})}")
rep("  const types=new Map();\n",
    "  const BLOCKOUT={};for(const t of['house','cottage','casa','villa','izba','izbalog','izbaboard','mudhouse','cabin'])BLOCKOUT[t]='house';for(const t of['shed','banya'])BLOCKOUT[t]='shed';for(const t of['garage','garagerow','garages'])BLOCKOUT[t]='garage';const TURN={};\n  const types=new Map();\n")
rep("(b.ruin>0||g.parts.length!==model.parts.length||shapeOf(g.parts).some((v,k)=>Math.abs(base[k]*sc[k]-v)>Math.max(150,.4*v)))",
    "(b.ruin>0)")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('block-out export: few shared building meshes')
