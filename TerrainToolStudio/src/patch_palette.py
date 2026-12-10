# Run after patch_reuse.py: the Unreal level and landscape pack use ONE small shared palette of 10 colours. Every part
# colour is rounded to the nearest of them when the meshes are written (fbx), when copies of one mesh set their slot
# colours (swapSlots) and when a mesh is made per colour (unrealLevel). So a whole map needs about ten materials, not
# hundreds that differ by a shade. LEVEL_PAL does not exist in the Building Maker page, which keeps its own palette options.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'LEVEL_PAL' not in s, 'already applied'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep("function swapSlots(parts,ways){\n  const one=ways[0]",
    "// the eleven colours every part of a level is rounded to (off-white plaster, sand, light and dark grey, brick, timber,\n"
    "// terracotta, ochre, blue-grey, green, dark green for trees); set LEVEL_PAL to null to leave colours alone\n"
    "const LEVEL_COLOURS=['#e8e2d2','#cdbd9c','#a8a49c','#4a4a4a','#a8523a','#6b4a35','#c4743a','#d6b84a','#6f93b5','#4f7a4a','#2e5b22'];\n"
    "let LEVEL_PAL=LEVEL_COLOURS;const snapMemo=new Map();\n"
    "function snapColour(c){if(!LEVEL_PAL||typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c))return c;let r=snapMemo.get(c);if(r)return r;\n"
    "  const n=parseInt(c.slice(1),16),R=n>>16,G=n>>8&255,B=n&255;let best=1e9;\n"
    "  for(const p of LEVEL_PAL){const m=parseInt(p.slice(1),16),dr=R-(m>>16),dg=G-(m>>8&255),db=B-(m&255),rm=(R+(m>>16))/2,d=(2+rm/256)*dr*dr+4*dg*dg+(2+(255-rm)/256)*db*db;if(d<best){best=d;r=p}}\n"
    "  snapMemo.set(c,r);return r}\n"
    "const snapParts=ps=>LEVEL_PAL?ps.map(p=>{const q=snapColour(p.colour);return q===p.colour?p:{...p,colour:q}}):ps;\n"
    "function swapSlots(parts,ways){\n  if(LEVEL_PAL)ways=ways.map(w=>w.map(snapColour));\n  const one=ways[0]")
rep("hex=c=>String(c).slice(1,7).toLowerCase(),names=", "hex=c=>String(snapColour(c)).slice(1,7).toLowerCase(),names=")
rep("function fbx(name,parts,extras,opts){\n  const objects=[],links=[];let id=1000;const AT=FBX_ATLAS,",
    "function fbx(name,parts,extras,opts){\n  if(typeof LEVEL_PAL!=='undefined'&&LEVEL_PAL){parts=snapParts(parts);if(opts&&opts.groups)opts={...opts,groups:opts.groups.map(g=>({...g,parts:snapParts(g.parts)}))}}\n  const objects=[],links=[];let id=1000;const AT=FBX_ATLAS,")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('palette: one shared set of 10 colours for level exports')
