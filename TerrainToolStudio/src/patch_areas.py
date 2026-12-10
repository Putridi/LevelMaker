# Run after patch_village.py: fine-tune woods, farmland and bases.
#  - woods: click inside a selected wood and tune the trees, bushes, grass and tree size inside a circle (wood.tunes, read in forestTrees)
#  - farmland: click inside a field and choose what the parcel under the click grows (field.crops, read in geometry)
#  - bases: choose which corner of the base each kind of thing is packed from (base.where, read in layBase)
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'woodTune(' not in s, 'already applied'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


# ---- what was clicked ----
rep("for(const o of features.forests)if(inPoly([X,Y],forestOutline(o)))return{type:'forests',o};", "for(const o of features.forests)if(inPoly([X,Y],forestOutline(o)))return{type:'forests',o,at:[X,Y]};")
rep("for(const o of features.fields)if(inPoly([X,Y],fieldOutline(o)))return{type:'fields',o};", "for(const o of features.fields)if(inPoly([X,Y],fieldOutline(o)))return{type:'fields',o,at:[X,Y]};")

# ---- woods: tuned circles ----
rep("    const sow=(density,thin,pick,vary,road)=>{if(density<=0)return;",
    "    const tunes=f.tunes||[],tune=(x,y,k)=>{for(const z of tunes)if(Math.hypot(x-z.x*m,y-z.y*m)<z.r&&z[k]!==undefined)return z[k];return 1};\n"
    "    const sow=(density,thin,pick,vary,road,key)=>{if(density<=0)return;")
rep("chance>w.at(px,py))continue;", "chance>w.at(px,py)*Math.min(1,tune(px,py,key)))continue;")
rep("+((f.size||1)*(1-vary+size*vary*2)).toFixed(2),turn])}};", "+((f.size||1)*(1-vary+size*vary*2)*(tunes.length?tune(px,py,'size'):1)).toFixed(2),turn])}};")
rep("return has(mix[0][0])},.3,true);", "return has(mix[0][0])},.3,true,'density');")
rep("sow(f.under,thinSmall,()=>has('bush'),.4,true);", "sow(f.under,thinSmall,()=>has('bush'),.4,true,'under');")
rep("sow(f.grass,thinSmall,()=>has('grass'),.35,false);", "sow(f.grass,thinSmall,()=>has('grass'),.35,false,'grass');")

# ---- farmland: what one parcel grows ----
rep("const stamp=[mapM(),f.pts.join(';'),f.size,f.stretch,f.vary,f.wobble,f.roads,f.orchard,JSON.stringify(f.mix),f.seed,f.heading].join('|');",
    "const stamp=[mapM(),f.pts.join(';'),f.size,f.stretch,f.vary,f.wobble,f.roads,f.orchard,JSON.stringify(f.mix),f.seed,f.heading,JSON.stringify(f.crops||[])].join('|');")
rep("  fieldCache.set(f.id,{stamp,g});return g;",
    "  for(const c of f.crops||[]){const q=[c.x*mapM(),c.y*mapM()],cell=g.cells.find(k=>inPoly(q,k.poly));if(cell)cell.crop=c.crop}\n  fieldCache.set(f.id,{stamp,g});return g;")

# ---- bases: where each kind of thing is packed from ----
rep("    some(b.hq,()=>fit('hq',[0,-hy]));\n    some(b.helipads,()=>fit('helipad',[hx,-hy],0,4));\n    some(b.bays,()=>fit('vehiclebay',[hx,hy],Math.PI/2,1.2));\n    some(b.mess,()=>fit('messtent',[-hx,-hy*.2]));\n    some(b.tents,()=>fit('tent',[-hx,-hy],0,2));\n    some(b.fuel,()=>fit('fuel',[-hx,hy],0,3));\n    some(b.stores,()=>fit('container',[hx,r()*hy-hy/2],r()<.3?Math.PI/2:0,1));",
    "    const where=(k,d)=>{const w=(b.where||{})[k],C={bl:[-hx,-hy],br:[hx,-hy],fl:[-hx,hy],fr:[hx,hy],mid:[0,0],back:[0,-hy],front:[0,hy],left:[-hx,0],right:[hx,0]};return w&&C[w]?C[w]:d};\n"
    "    some(b.hq,()=>fit('hq',where('hq',[0,-hy])));\n    some(b.helipads,()=>fit('helipad',where('helipads',[hx,-hy]),0,4));\n    some(b.bays,()=>fit('vehiclebay',where('bays',[hx,hy]),Math.PI/2,1.2));\n    some(b.mess,()=>fit('messtent',where('mess',[-hx,-hy*.2])));\n    some(b.tents,()=>fit('tent',where('tents',[-hx,-hy]),0,2));\n    some(b.fuel,()=>fit('fuel',where('fuel',[-hx,hy]),0,3));\n    some(b.stores,()=>fit('container',where('stores',[hx,r()*hy-hy/2]),r()<.3?Math.PI/2:0,1));")
rep("tick('Road to the gate',b,'road'),",
    "...WHERE_KINDS.map(([k,n])=>choose('Pack '+n+' towards',WHERE_LIST,(b.where&&b.where[k])||'',v=>{(b.where||(b.where={}))[k]=v||undefined})),tick('Road to the gate',b,'road'),")
rep("const forestFields=f=>{", """const WHERE_KINDS=[['hq','the HQ'],['helipads','helipads'],['bays','vehicle bays'],['mess','mess tents'],['tents','tents'],['fuel','fuel'],['stores','containers']];
  const WHERE_LIST=[['','As planned'],['bl','Back left'],['back','Back middle'],['br','Back right'],['left','Left side'],['mid','The middle'],['right','Right side'],['fl','Front left'],['front','Front (gate)'],['fr','Front right']];
  // tuned circle in a wood (made on the first change); the multipliers only thin things out, 0 clears a glade
  const woodTune=f=>{if(!sel||!sel.at)return[head('Tune a part of the wood'),para('Click inside the wood to tune the trees in a circle round the click: thin them out, clear a glade or change their size.')];
    const m=mapM(),[X,Y]=sel.at,find=()=>(f.tunes||[]).find(z=>Math.hypot(z.x*m-X,z.y*m-Y)<Math.max(15,z.r*.6)),mk=(k,v)=>{let z=find();if(!z){z={x:+(X/m).toFixed(5),y:+(Y/m).toFixed(5),r:50};(f.tunes||(f.tunes=[])).push(z)}z[k]=v};
    const P={};for(const[k,d]of[['r',50],['density',1],['under',1],['grass',1],['size',1]])Object.defineProperty(P,k,{get:()=>{const z=find();return z&&z[k]!==undefined?z[k]:d},set:v=>mk(k,v)});
    return[head('Tune this part of the wood'),para('Applies inside the circle drawn round your click. The wood outside keeps its own settings.'),range('Circle radius',10,300,5,P,'r',' m'),range('Trees (0 = a glade)',0,1,.05,P,'density','×'),range('Bushes',0,1,.05,P,'under','×'),range('Long grass',0,1,.05,P,'grass','×'),range('Tree size',.4,1.6,.05,P,'size','×'),
      ...(find()?[el('div',{className:'row'},button('Same as the rest of the wood',()=>apply(()=>{f.tunes=(f.tunes||[]).filter(z=>z!==find())})))]:[])]};
  // what the parcel under the click grows
  const parcelTune=f=>{if(!sel||!sel.at)return[];
    const m=mapM(),g=geometry(f),P=sel.at,cell=g.cells.find(k=>inPoly(P,k.poly));if(!cell)return[];
    const same=c=>inPoly([c.x*m,c.y*m],cell.poly),cur=(f.crops||[]).find(same);
    return[head('Tune this parcel'),para('The parcel outlined in yellow on the map. Click another parcel to tune that one.'),choose('This parcel grows',[['','As the field planned'],...Object.entries(CROP_NAMES),['orchard','Orchard']],cur?cur.crop:'',v=>{f.crops=(f.crops||[]).filter(c=>!same(c));if(v)f.crops.push({x:+(P[0]/m).toFixed(5),y:+(P[1]/m).toFixed(5),crop:v})})]};
  const forestFields=f=>{""")
rep("    else if(sel.type==='forests')rows.push(head('Selected woodland'),...forestFields(o),el('div',{className:'row'},button('New random layout',()=>apply(()=>o.seed=(o.seed+1)%100))));",
    "    else if(sel.type==='forests')rows.push(head('Selected woodland'),...forestFields(o),el('div',{className:'row'},button('New random layout',()=>apply(()=>o.seed=(o.seed+1)%100))),...woodTune(o));")
rep("      rows.push(...fieldFields(o),el('div',{className:'row'},button('New random layout',()=>apply(()=>o.seed=(o.seed+1)%100)),button('Reset to preset',()=>apply(()=>{Object.assign(o,fieldType(o.preset));if(o.sides)o.sides.length=0}))))}",
    "      rows.push(...fieldFields(o),el('div',{className:'row'},button('New random layout',()=>apply(()=>o.seed=(o.seed+1)%100)),button('Reset to preset',()=>apply(()=>{Object.assign(o,fieldType(o.preset));if(o.sides)o.sides.length=0}))),...(sel.side===undefined?parcelTune(o):[]))}")

# ---- the map shows the tuned circles of a wood and the parcel being tuned ----
rep("function zoneDraw(c,px,at){\n",
    """function zoneDraw(c,px,at){
  if(sel&&sel.type==='forests'&&sel.o.tunes&&sel.o.tunes.length){const m=mapM(),p0=at([0,0]),p1=at([100,0]),per=Math.hypot(p1[0]-p0[0],p1[1]-p0[1])/100;
    c.save();c.setLineDash([8*px,5*px]);c.lineWidth=2*px;c.strokeStyle='#ffdd55';c.fillStyle='#ffdd5512';for(const z of sel.o.tunes){const q=at([z.x*m,z.y*m]);c.beginPath();c.arc(q[0],q[1],z.r*per,0,7);c.fill();c.stroke()}c.restore()}
  if(sel&&sel.type==='fields'&&sel.at&&sel.side===undefined){const cell=geometry(sel.o).cells.find(k=>inPoly(sel.at,k.poly));if(cell){c.save();c.setLineDash([]);c.lineWidth=2.5*px;c.strokeStyle='#ffdd55';c.fillStyle='#ffdd5530';c.beginPath();cell.poly.forEach((q,i)=>{const a=at(q);i?c.lineTo(a[0],a[1]):c.moveTo(a[0],a[1])});c.closePath();c.fill();c.stroke();c.restore()}}
""")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('areas: tuned parts of woods, field parcels, base packing corners')
