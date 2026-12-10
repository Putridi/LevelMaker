# Run after patch_city.py: planned Soviet microdistricts and better Soviet blocks.
import os
S = os.path.dirname(os.path.abspath(__file__))
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function microPlan(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep('/* --- military bases --- */', open(S + '/soviet.js', encoding='utf-8').read().replace('\r\n', '\n') + '\n/* --- military bases --- */')
rep("  const w=b.w,d=b.d,h=b.h,glass='#43525e',dark='#33271d',floors=Math.max(1,Math.round(h/3.3));\n",
    "  if(t.sov)return sovKit(b,t,colour,put);\n  const w=b.w,d=b.d,h=b.h,glass='#43525e',dark='#33271d',floors=Math.max(1,Math.round(h/3.3));\n")
rep("const colour=t.colours?t.colours[Math.floor((b.u*7919+b.v*104729)*997)%t.colours.length]:t.colour;",
    "const colour=t.colours?t.colours[(b.tone??Math.floor((b.u*7919+b.v*104729)*997))%t.colours.length]:t.colour;")

# city preset
rep("soviet:{label:'Soviet city',blockW:128,blockD:104,street:11,avenue:30,every:2,jitter:0,pave:6,core:.3,parks:.1,squares:.07,gap:10,fill:.92,",
    "soviet:{label:'Soviet city',micro:true,layout:'mixed',rowGap:0,greenery:1,blockW:200,blockD:160,street:12,avenue:34,every:2,jitter:0,pave:4,core:.24,natural:true,bend:.55,parks:.08,squares:.01,gap:10,fill:.92,")
rep("for(const k of['label','districts','landmarks','gap','tree','surface'])delete p[k];", "for(const k of['label','districts','landmarks','gap','tree','surface','micro'])delete p[k];")

# laying out a city
rep("      const box=corners(b,-.15);if(box.some(q=>toQuad(q,Q)>.8)||placed.some(o=>overlap(box,o))||!clear(b))return false;placed.push(corners(b,.1));features.buildings.push(b);added++;return true};\n",
    "      const box=corners(b,-.15);if(box.some(q=>toQuad(q,Q)>.8)||placed.some(o=>overlap(box,o))||!clear(b))return false;placed.push(corners(b,.1));features.buildings.push(b);added++;return true};\n"
    "    if(spec.micro){const plan=microPlan(c,block);if(plan){for(const o of plan.items)if(put(o.type,...o.p,o.rot,o.w,o.d,o.h))features.buildings[features.buildings.length-1].tone=o.tone;for(const L of plan.lots||[])makeLot(c,block,L)}if(block.district!==3)continue}\n")

# ground: grass courtyards with driveways
rep("    for(const b of cityGrid(c).blocks){const inner=blockInner(b,0);if(!inner)continue;const surface=b.kind==='park'||b.district===3?grass:paved;\n      eachInside(inner.Q,i=>{built[i]=1;if(soft[i]||surfW[i]<.6){surfW[i]=.93;surfM[i]=surface;soft[i]=1}})}}",
    "    const cover=(Q,surface)=>eachInside(Q,i=>{built[i]=1;if(soft[i]||surfW[i]<.6){surfW[i]=.93;surfM[i]=surface;soft[i]=1}});\n"
    "    for(const b of cityGrid(c).blocks){const inner=blockInner(b,0);if(!inner)continue;\n"
    "      cover(inner.Q,b.kind==='park'||b.district===3?grass:paved);\n"
    "      const plan=CITIES[c.preset].micro&&b.kind!=='park'&&microPlan(c,b);if(!plan)continue;\n"
    "      if(!plan.square)cover(plan.Q,grass);\n"
    "      for(const q of plan.paved)cover(q,paved);\n"
    "      for(const q of plan.lawn)cover(q,grass)}}")

# planting
rep("    for(const b of cityGrid(c).blocks){\n      const tw=(c.tweaks&&c.tweaks[b.i+','+b.j])||{},tf=tw.trees??1;\n      if(b.kind==='park'){",
    "    for(const b of cityGrid(c).blocks){\n      const tw=(c.tweaks&&c.tweaks[b.i+','+b.j])||{},tf=tw.trees??1;\n      if(CITIES[c.preset].micro&&b.kind!=='park'){const plan=microPlan(c,b);if(plan)for(const p of plan.trees)add(...p,tree,.6)}\n      if(b.kind==='park'){")

# villages in the Soviet town style
rep("soviet:{label:'Soviet town (apartment blocks)',mix:{apartment:7,highrise:1,block:1},", "soviet:{label:'Soviet town (apartment blocks)',slabs:true,mix:{apartment:7,highrise:1,block:1},")
rep("function lay(path){\n  const cfg=path.houses;if(isDug(path)||!cfg||cfg.side==='none')return 0;\n",
    "function lay(path){\n  const cfg=path.houses;if(isDug(path)||!cfg||cfg.side==='none')return 0;\n  if(STYLES[cfg.style].slabs)return laySlabs(path,cfg);\n")
rep("  if(v.layout==='plots'){\n    const near=", "  if(v.layout==='plots'||style.slabs){\n    const near=")

# streets that curve, and blocks of uneven size
rep("c.core,c.suburb||0,c.parks,c.squares,c.landmark,c.seed,", "c.core,c.suburb||0,c.parks,c.squares,c.landmark,c.bend,c.seed,")
rep("  const lines=(lo,hi,block)=>{", "  const micro=CITIES[c.preset].micro,sway=micro?(c.bend??.55)*42:0,phase=rng(c.seed*131+7),p1=phase()*6.28,p2=phase()*6.28;\n  const warp=(a,b)=>world(a+sway*Math.sin(b/150+p1),b+sway*Math.sin(a/165+p2));\n  const lines=(lo,hi,block)=>{")
rep("pos.push(pos[k-1]+block*(1+(r()-.5)*(.1+c.jitter*.5))+", "pos.push(pos[k-1]+block*(1+(r()-.5)*(micro?.5:.1+c.jitter*.5))+")
rep("const nodes=X.pos.map(a=>Y.pos.map(b=>world(a+(r()-.5)*wobble,b+(r()-.5)*wobble)));", "const nodes=X.pos.map(a=>Y.pos.map(b=>micro?warp(a,b):world(a+(r()-.5)*wobble,b+(r()-.5)*wobble)));")
rep("run=(count,length,node,beside,wide)=>{", "run=(count,length,node,beside,wide,curve)=>{")
rep("for(const t of[.12,.5,.88,1])line.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])", "for(const t of micro?[.25,.5,.75,1]:[.12,.5,.88,1])line.push(micro?curve(l,k,t):[lerp(a[0],b[0],t),lerp(a[1],b[1],t)])")
rep("(j,i)=>at.has(i+','+j)||at.has(i+','+(j-1)),Y.wide);", "(j,i)=>at.has(i+','+j)||at.has(i+','+(j-1)),Y.wide,(j,i,t)=>warp(lerp(X.pos[i],X.pos[i+1],t),Y.pos[j]));")
rep("(i,j)=>at.has(i+','+j)||at.has((i-1)+','+j),X.wide);", "(i,j)=>at.has(i+','+j)||at.has((i-1)+','+j),X.wide,(i,j,t)=>warp(X.pos[i],lerp(Y.pos[j],Y.pos[j+1],t)));")
rep("range('Crooked streets',0,.6,.02,c,'jitter'),", "range('Crooked streets',0,.6,.02,c,'jitter'),...(CITIES[c.preset].micro?[(c.bend??=.55,range('Curving streets',0,1,.05,c,'bend',''))]:[]),")

# natural street plans, for any city type
rep('/* --- military bases --- */', open(S + '/natural.js', encoding='utf-8').read().replace('\r\n', '\n') + '\n/* --- military bases --- */')
rep("c.landmark,c.bend,c.seed,Object.entries(c.tweaks||{}).map(([k,v])=>k+':'+(v.kind||'')+(v.district??'')).join(',')].join('|');\n  const hit=gridCache.get(c.id);if(hit&&hit.key===key)return hit;\n",
    "c.landmark,c.bend,c.natural,c.seed,Object.entries(c.tweaks||{}).map(([k,v])=>k+':'+(v.kind||'')+(v.district??'')).join(',')].join('|');\n  const hit=gridCache.get(c.id);if(hit&&hit.key===key)return hit;\n  if(isNatural(c)){const made=naturalGrid(c,key);tweakBlocks(c,made.blocks);gridCache.set(c.id,made);return made}\n")
rep("function blockInner(b,extra){\n", "function blockInner(b,extra){\n  if(b.poly)return polyInner(b,extra);\n")
rep("function convex(Q){let s=0;for(let k=0;k<4;k++){const a=Q[k],b=Q[(k+1)%4],c=Q[(k+2)%4],", "function convex(Q){let s=0;for(let k=0;k<Q.length;k++){const a=Q[k],b=Q[(k+1)%Q.length],c=Q[(k+2)%Q.length],")
rep("  let pos=0,neg=0,best=1e9;\n  for(let k=0;k<4;k++){const a=Q[k],b=Q[(k+1)%4],", "  let pos=0,neg=0,best=1e9;\n  for(let k=0;k<Q.length;k++){const a=Q[k],b=Q[(k+1)%Q.length],")
rep("const span=k=>Math.hypot(Q[(k+1)%4][0]-Q[k][0],Q[(k+1)%4][1]-Q[k][1]),across=Math.min((span(0)+span(2))/2,(span(1)+span(3))/2);",
    "const span=k=>Math.hypot(Q[(k+1)%Q.length][0]-Q[k%Q.length][0],Q[(k+1)%Q.length][1]-Q[k%Q.length][1]),across=block.poly?narrowest(Q):Math.min((span(0)+span(2))/2,(span(1)+span(3))/2);")
rep("for(const k of[0,2,1,3]){const s=sides[k]", "for(const k of block.poly?[...Q.keys()]:[0,2,1,3]){const s=sides[k]")
rep("for(let k=0;k<4;k++){const a=line.Q[k],e=line.Q[(k+1)%4],", "for(let k=0;k<line.Q.length;k++){const a=line.Q[k],e=line.Q[(k+1)%line.Q.length],", 2)
rep("for(const Q of quads){const k=cellOf((Q[0][0]+Q[2][0])/2,(Q[0][1]+Q[2][1])/2);(bins.get(k)||bins.set(k,[]).get(k)).push(Q)}",
    "for(const Q of quads){const xs=Q.map(p=>p[0]),ys=Q.map(p=>p[1]);for(let i=Math.floor(Math.min(...xs)/B);i<=Math.floor(Math.max(...xs)/B);i++)for(let j=Math.floor(Math.min(...ys)/B);j<=Math.floor(Math.max(...ys)/B);j++){const k=i*100003+j;(bins.get(k)||bins.set(k,[]).get(k)).push(Q)}}")
rep("tick('Line up with the longest edge',c,'align'),", "(c.natural??=!!CITIES[c.preset].micro,tick('Natural streets',c,'natural')),tick('Line up with the longest edge',c,'align'),")
for old in ["european:{label:'European city centre',", "oldtown:{label:'Old town with narrow streets',", "italian:{label:'Italian city',", "mideast:{label:'Middle Eastern city',"]:
    rep(old, old + 'natural:true,')
for old in ["american:{label:'American downtown',", "modern:{label:'Modern business district',", "industrial:{label:'Industrial district',"]:
    rep(old, old + 'natural:false,')

open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('ok', len(s))
