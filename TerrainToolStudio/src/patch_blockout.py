# Run after patch_swaps.py. Block-out export: the Unreal level has very few building meshes. Every small house type
# (izba, log, clapboard, cottage, villa ...) shares ONE house mesh and the sheds/banyas/garages share ONE shed mesh;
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
    "const fam=BLOCKOUT[b.type]||b.type;(types.get(fam)||types.set(fam,[]).get(fam)).push({g,b})}")
rep("  const types=new Map();\n",
    "  const BLOCKOUT={};for(const t of['house','cottage','casa','villa','izba','izbalog','izbaboard','mudhouse','cabin'])BLOCKOUT[t]='house';for(const t of['shed','banya','garage'])BLOCKOUT[t]='shed';\n  const types=new Map();\n")
rep("(b.ruin>0||g.parts.length!==model.parts.length||shapeOf(g.parts).some((v,k)=>Math.abs(base[k]*sc[k]-v)>Math.max(150,.4*v)))",
    "(b.ruin>0)")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('block-out export: few shared building meshes')
