# Run after patch_palette.py: Fine-tune a block. Click a block of a selected Soviet city and give it its own layout,
# rotation, row spacing, height and greenery (city.tweaks[i,j], used in microPlan). This hooks clicking, the highlight and the panel.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'cityBlockAt(o,X,Y)' not in s, 'already applied'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep("for(const o of features.cities)if(inPoly([X,Y],forestOutline(o)))return{type:'cities',o};",
    "for(const o of features.cities)if(inPoly([X,Y],forestOutline(o)))return{type:'cities',o,block:CITIES[o.preset].micro?cityBlockAt(o,X,Y):null};")
rep("    for(const f of features.cities){const picked=sel&&sel.o===f;c.setLineDash([10*px,5*px]);",
    "    if(sel&&sel.type==='cities'&&sel.block){const b=cityGrid(sel.o).blocks.find(b=>b.i+','+b.j===sel.block);if(b){c.setLineDash([]);trace(b.Q,true);c.fillStyle='#ffdd5533';c.fill();c.strokeStyle='#ffdd55';c.lineWidth=2.5*px;c.stroke()}}\n"
    "    for(const f of features.cities){const picked=sel&&sel.o===f;c.setLineDash([10*px,5*px]);")
rep("DET.forCity(o))));return true}", "DET.forCity(o))),...blockPanel(o,kit));return true}")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('tweaks: fine-tune a block of a Soviet city')
