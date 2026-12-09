# Saveable presets in the Details panel: villages, sites, single buildings, cities and road plots.
# The row itself is Studio.presets (src/studio/studio.js); it is left out where Studio is missing.
P = 'er2-terrain-tool.html'
s = open(P, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function presetTarget(' not in s, 'already applied: run patch_city.py first'
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:90]
    s = s.replace(a, b)
rep("  box.replaceChildren(...rows);\n}\nfunction yardAll(kind){",
    "  {const T=presetTarget();if(T&&window.Studio&&Studio.presets){const at=rows.findIndex(r=>r&&r.tagName==='H3');rows.splice(at+1,0,Studio.presets(T.kind,{label:T.label,get:()=>T.o,set:d=>apply(()=>{for(const k of Object.keys(d))T.o[k]=d[k]})}))}}\n"
    "  box.replaceChildren(...rows);\n}\n"
    "// which settings the Details panel shows, for the presets row\n"
    "function presetTarget(){\n"
    "  if(sel&&sel.type==='paths'&&sel.o.houses)return{kind:'plots',label:'Road plots',o:sel.o.houses};\n"
    "  if(sel&&sel.type==='cities')return{kind:'city',label:'Town',o:sel.o};\n"
    "  if(sel)return null;\n"
    "  if(tool==='fvillage')return{kind:'village',label:'Village',o:opt.village};\n"
    "  if(tool==='fsite'&&opt.site)return{kind:'site',label:'Site',o:opt.site};\n"
    "  if(tool==='fhouse')return{kind:'building',label:'Building',o:opt.house};\n"
    "  if(tool==='fcity'&&opt.city)return{kind:'city',label:'Town',o:opt.city};\n"
    "  return null}\n"
    "function yardAll(kind){")
open(P, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('presets: saveable settings rows')
