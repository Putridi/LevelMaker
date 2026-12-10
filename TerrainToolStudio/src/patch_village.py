# Run after patch_sitepreview.py: fine-tune villages. Each road with houses gets car parks, footpaths and gardens, and any part of a
# village can be tuned on its own: select a plot, then change the houses within a radius of it (road.houses.zones).
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'villageZone(' not in s, 'already applied'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


# ---- laying houses: tuned areas override the road's settings; extras use their own random stream so old layouts do not change ----
rep("  let first=cfg.first?style.first:null,added=0;\n  for(const side of cfg.side==='both'",
    "  let first=cfg.first?style.first:null,added=0;\n  const walks=[],zones=cfg.zones||[],gardensOn=(cfg.gardens||0)>0||zones.some(z=>z.gardens>0);\n"
    "  if(gardensOn){treeType('fruit');treeType('bush')}\n"
    "  const mk=pts=>{if(walks.length<500)walks.push({...PATHS.path,kind:'path',shape:false,width:1.3,id:newId(),vil:path.id,pts:pts.map(q=>[clamp(q[0]/m,.003,.997),clamp(q[1]/m,.003,.997)])})};\n"
    "  for(const side of cfg.side==='both'")
rep("    const row={id:newId(),road:path.id,plots:[]};\n    const pickType",
    "    const row={id:newId(),road:path.id,plots:[]},r2=rng(cfg.seed*613+(side+3)*37+path.id.length*3);let lastDoor=null;\n    const pickType")
rep("      const type=first||pickType(),t=BUILD[type],pick=a=>+lerp(a[0],a[1],r()).toFixed(1);",
    "      const Zn=zones.find(z=>Math.hypot(S[i][0]-z.x*m,S[i][1]-z.y*m)<z.r),Z=k=>Zn&&Zn[k]!==undefined?Zn[k]:cfg[k];\n"
    "      if((Z('lots')||0)>0&&typeof DET!=='undefined'&&DET.addLot&&r2()<Z('lots')*.06){\n"
    "         const A=station(i);let j=i+1;const Wd=16+r2()*12,dp=9+r2()*5;for(;j<S.length-1&&Math.hypot(station(j).p[0]-A.p[0],station(j).p[1]-A.p[1])<Wd;j++);\n"
    "         const B=station(j),Q=[A.p,B.p,[B.p[0]+B.n[0]*dp,B.p[1]+B.n[1]*dp],[A.p[0]+A.n[0]*dp,A.p[1]+A.n[1]*dp]],uv=q=>[q[0]/m,q[1]/m];\n"
    "         if(j>i+2&&plotFree(Q,streets,cfg.maxSlope)){const a=DET.addLot(Q.map(uv),{parked:.5,seed:(path.id.length*7+i)%97+1});\n"
    "           if(a){a.vil=path.id;const lb=features.buildings[features.buildings.length-1];if(lb&&lb.lot===a.id)lb.vil=path.id;\n"
    "             row.plots.push({id:newId(),a:uv(Q[0]),b:uv(Q[1]),c:uv(Q[2]),d:uv(Q[3]),kind:'none',height:cfg.height,gates:[],open:true,lot:true});if(!features.rows.includes(row))features.rows.push(row);i=j;continue}}}\n"
    "      const type=first||pickType(),t=BUILD[type],pick=a=>+lerp(a[0],a[1],r()).toFixed(1);")
rep("const big=r()<cfg.big,", "const big=r()<Z('big'),")
rep("r()<cfg.garage*(big", "r()<Z('garage')*(big")
rep("const sideRoom=(tight?.2+r()*.8:1.5+r()*5*cfg.variety)+(big?3+r()*10*cfg.variety:0),front=(tight?.4:cfg.front*(1+(r()-.5)*1.6*cfg.variety));",
    "const sideRoom=(tight?.2+r()*.8:1.5+r()*5*Z('variety'))+(big?3+r()*10*Z('variety'):0),front=(tight?.4:Z('front')*(1+(r()-.5)*1.6*Z('variety')));")
rep("big?10+r()*(6+16*cfg.variety):3+r()*(2+7*cfg.variety),shuffle", "big?10+r()*(6+16*Z('variety')):3+r()*(2+7*Z('variety')),shuffle")
rep("wantsOut=r()<cfg.out*", "wantsOut=r()<Z('out')*")
rep("if(gapDraw>cfg.density)", "if(gapDraw>Z('density'))")
rep("const house=make(type,x,front+d/2,w,d,t.h,t.roof);", "const house=make(type,x,front+d/2,w,d,Z('heights')?+(t.h*Z('heights')).toFixed(1):t.h,t.roof);")
rep("row.plots.push({id,a:uv(plot[0]),b:uv(plot[1]),c:uv(plot[2]),d:uv(plot[3]),kind,height:cfg.height,gates,open:false});",
    "row.plots.push({id,a:uv(plot[0]),b:uv(plot[1]),c:uv(plot[2]),d:uv(plot[3]),kind,height:cfg.height,gates,open:false,...(Z('gardens')>0?{gd:Z('gardens')}:{})});")
rep("      features.buildings.push(...own);added+=own.length;first=null;\n",
    "      features.buildings.push(...own);added+=own.length;first=null;\n"
    "      if((Z('paths')||0)>0&&r2()<Math.min(1,Z('paths'))){const d0=[M[0]+ex[0]*x,M[1]+ex[1]*x],a0=[d0[0]+k[0]*.3,d0[1]+k[1]*.3],a1=[d0[0]+k[0]*Math.max(front,.8),d0[1]+k[1]*Math.max(front,.8)];\n"
    "        mk([a0,a1]);if(lastDoor&&Math.hypot(lastDoor[0]-a1[0],lastDoor[1]-a1[1])<W+18)mk([lastDoor,[(lastDoor[0]+a1[0])/2,(lastDoor[1]+a1[1])/2],a1]);lastDoor=a1}\n")
rep("  return added;\n}\nfunction relayout(path){", "  if(walks.length)features.paths.push(...walks);\n  return added;\n}\nfunction relayout(path){")

# ---- taking a village's extras away again with its houses ----
rep("function removeRows(road){\n  const ids=new Set(features.rows.filter(r=>r.road===road).map(r=>r.id));\n",
    "function removeRows(road){\n  features.paths=features.paths.filter(p=>p.vil!==road);\n"
    "  if(features.details){const gone=new Set(features.details.filter(d=>d.vil===road).map(d=>d.id));if(gone.size){features.details=features.details.filter(d=>!gone.has(d.id));features.buildings=features.buildings.filter(b=>!gone.has(b.lot))}}\n"
    "  const ids=new Set(features.rows.filter(r=>r.road===road).map(r=>r.id));\n")

# ---- garden planting counts as woodland to draw ----
rep("features.forests.length||features.cities.length||woodCache.length)plantVersion++;", "features.forests.length||features.cities.length||hasGardens()||woodCache.length)plantVersion++;")
rep("if(!features.forests.length&&!features.cities.length)return woodCache.length", "if(!features.forests.length&&!features.cities.length&&!hasGardens())return woodCache.length")

# ---- the Village tool passes the extras on to the roads it makes, and has sliders for them ----
rep("libSet:v.libSet,circle:[cu,cv,radius]}", "libSet:v.libSet,circle:[cu,cv,radius],lots:v.lots||0,gardens:v.gardens||0,paths:v.paths||0}")
rep("libSet:v.libSet,circle:null}", "libSet:v.libSet,circle:null,lots:v.lots||0,gardens:v.gardens||0,paths:v.paths||0}")
rep("range('Distance from road',0,15,.5,v,'setback',' m'),", "range('Distance from road',0,15,.5,v,'setback',' m'),...(v.lots??=0,v.gardens??=0,v.paths??=0,[range('Car parks',0,1,.05,v,'lots'),range('Garden planting',0,2,.05,v,'gardens'),range('Footpaths to the doors',0,1,.05,v,'paths')]),")

# ---- the circle of a tuned part is drawn on the map while one of its plots is selected ----
rep("    siteDraw(c,px,trace,at);\n", "    siteDraw(c,px,trace,at);zoneDraw(c,px,at);\n")
rep("let sitePreview=null;", """function zoneDraw(c,px,at){
  if(!(sel&&sel.type==='rows'&&sel.plot))return;
  const row=features.rows.find(r=>r.plots.includes(sel.plot)),road=row&&features.paths.find(p=>p.id===row.road),zs=road&&road.houses&&road.houses.zones;if(!zs||!zs.length)return;
  const m=mapM(),p0=at([0,0]),p1=at([100,0]),per=Math.hypot(p1[0]-p0[0],p1[1]-p0[1])/100;
  c.save();c.setLineDash([8*px,5*px]);c.lineWidth=2*px;
  for(const z of zs){const q=at([z.x*m,z.y*m]),here=Math.hypot(...[0,1].map(k=>(sel.plot.a[k]-z.x)*m))<z.r;c.strokeStyle=here?'#ffdd55':'#ffdd5588';c.fillStyle=here?'#ffdd5518':'#ffdd5510';c.beginPath();c.arc(q[0],q[1],z.r*per,0,7);c.fill();c.stroke()}
  c.restore()}
let sitePreview=null;""")

# ---- tuning one part of a village ----
rep("function removeRows(road){",
    """const hasGardens=()=>features.rows.some(r=>r.plots.some(p=>p.gd>0));
const ZONE_KEYS=['density','variety','big','out','garage','front','heights','gardens','lots','paths'];
const ZONE_BUILTIN={'Dense centre':{density:1,variety:.3,big:0,out:.2,garage:.1,front:1,heights:1.2,gardens:0,lots:.3,paths:.6},'Sparse edge of the village':{density:.4,variety:1,big:.8,out:.9,garage:.2,front:6,heights:.9,gardens:1.2,lots:0,paths:.2},'Car parks and footpaths':{lots:.8,paths:1},'Green gardens':{gardens:2,big:.7}};
const ZONE_PRESET_ROW=vz=>window.Studio&&Studio.presets?[Studio.presets('zone',{label:'Village part',builtIn:ZONE_BUILTIN,get:()=>{const d={};for(const k of[...ZONE_KEYS,'r'])d[k]=vz.prox[k];return d},set:d=>change(()=>vz.setAll(d))})]:[];
// the tuned area round a plot (made on first change), with the road's own settings behind it
function villageZone(plot){
  const row=features.rows.find(r=>r.plots.includes(plot)),road=row&&features.paths.find(p=>p.id===row.road),cfg=road&&road.houses;if(!cfg)return null;
  const m=mapM(),qd=quadOf(plot),cx=qd.reduce((n,q)=>n+q[0],0)/4,cy=qd.reduce((n,q)=>n+q[1],0)/4;
  const find=()=>(cfg.zones||[]).find(z=>Math.hypot(z.x*m-cx,z.y*m-cy)<Math.max(15,z.r*.5));
  const reselect=()=>{for(const r of features.rows)for(const p of r.plots)if(toQuad([cx,cy],quadOf(p))===0){sel={type:'rows',o:r,plot:p};return}};
  const dflt={heights:1,gardens:0,lots:0,paths:0};
  const set=(k,v)=>{let z=find();if(!z){z={x:+(cx/m).toFixed(5),y:+(cy/m).toFixed(5),r:60};(cfg.zones||(cfg.zones=[])).push(z)}z[k]=v;relayout(road);reselect()};
  const get=k=>{const z=find();return z&&z[k]!==undefined?z[k]:cfg[k]??dflt[k]};
  const prox={};for(const k of[...ZONE_KEYS,'r'])Object.defineProperty(prox,k,{get:()=>k==='r'?(find()||{r:60}).r:get(k),set:v=>set(k,v)});
  const setAll=d=>{let z=find();if(!z){z={x:+(cx/m).toFixed(5),y:+(cy/m).toFixed(5),r:60};(cfg.zones||(cfg.zones=[])).push(z)}for(const k of[...ZONE_KEYS,'r'])if(d[k]!==undefined)z[k]=d[k];relayout(road);reselect()};
  return{prox,cfg,road,setAll,clear:()=>{cfg.zones=(cfg.zones||[]).filter(z=>z!==find());relayout(road);reselect()},has:()=>!!find()};
}
function removeRows(road){""")

rep("range('Height',.6,4,.1,p,'height',' m'),tick('No front wall',p,'open'),d)}",
    "range('Height',.6,4,.1,p,'height',' m'),tick('No front wall',p,'open'),d,...(()=>{const vz=villageZone(p);if(!vz)return[];const P=vz.prox,run=(t,mn,mx,st,k,u)=>{const r=range(t,mn,mx,st,P,k,u);const i=r.querySelector('input');i.dataset.own='1';i.onchange=()=>change(()=>{P[k]=+i.value});return r};\n"
    "      return[head('Tune this part of the village'),...ZONE_PRESET_ROW(vz),el('p',{textContent:'These settings apply to the houses inside the circle round this plot, and the village is laid out again. The rest of the road keeps its own settings.'}),run('Circle radius',20,250,5,'r',' m'),run('Plots filled',.3,1,.05,'density'),run('Size variety',0,1,.05,'variety'),run('Big gardens',0,1,.05,'big'),run('Outbuildings',0,1,.05,'out'),run('Garages',0,1,.05,'garage'),run('Front garden',0,12,.5,'front',' m'),run('Building height',.5,2,.05,'heights','×'),run('Garden planting',0,2,.05,'gardens'),run('Car parks',0,1,.05,'lots'),run('Footpaths to the doors',0,1,.05,'paths'),\n"
    "        ...(vz.has()?[el('div',{className:'row'},button('Same as the rest of the road',()=>change(()=>vz.clear())))]:[])]})())}")

# ---- gardens: fruit trees and bushes in the back part of plots that ask for them ----
rep("  cityTrees(out);\n  return out;", "  cityTrees(out);villageTrees(out);\n  return out;")
rep("const hasGardens=", """function villageTrees(out){
  if(!hasGardens())return;
  const m=mapM(),water=+$('water').value*maxH()+.3,has=k=>foliage.types.find(t=>t.name===TREES[k][0]),tree=has('fruit'),bush=has('bush'),start=out.length;
  for(const row of features.rows)for(const p of row.plots){
    if(!(p.gd>0))continue;
    const q=quadOf(p),mine=features.buildings.filter(b=>b.plot===p.id),area=Math.abs((q[2][0]-q[0][0])*(q[3][1]-q[1][1])-(q[3][0]-q[0][0])*(q[2][1]-q[1][1]))/2*2,n=Math.min(14,Math.round(area/120*p.gd)),r=rng(p.id.split('').reduce((a,c)=>a*31+c.charCodeAt(0)|0,7));
    for(let k=0;k<n&&out.length-start<9000;k++){
      const s=r(),t=.5+r()*.45,x=lerp(lerp(q[0][0],q[1][0],s),lerp(q[3][0],q[2][0],s),t),y=lerp(lerp(q[0][1],q[1][1],s),lerp(q[3][1],q[2][1],s),t),pick=r()<.6?tree:bush,size=pick===tree?.8+r()*.4:.9+r()*.4,turn=r()*360|0;
      if(!pick||x<1||y<1||x>m-1||y>m-1||heightAtM(x,y)*maxH()<water||mine.some(b=>{const[lx,ly]=toLocal(b,x,y);return Math.abs(lx)<b.w/2+1.2&&Math.abs(ly)<b.d/2+1.2}))continue;
      out.push([+(x/m).toFixed(6),+(y/m).toFixed(6),pick.id,+size.toFixed(2),turn])}
  }
}
const hasGardens=""")

# road panel: the new sliders and a note about tuned areas
rep("range('Steepest plot',3,35,1,c,'maxSlope','°'),range('Layout seed',0,99,1,c,'seed')];",
    "range('Steepest plot',3,35,1,c,'maxSlope','°'),...(c.lots??=0,c.gardens??=0,c.paths??=0,[range('Car parks',0,1,.05,c,'lots'),range('Garden planting',0,2,.05,c,'gardens'),range('Footpaths to the doors',0,1,.05,c,'paths')]),range('Layout seed',0,99,1,c,'seed')];")
rep("button('New random layout',()=>apply(()=>o.houses.seed=(o.houses.seed+1)%100))))}",
    "button('New random layout',()=>apply(()=>o.houses.seed=(o.houses.seed+1)%100))),...((o.houses.zones||[]).length?[el('p',{textContent:`${o.houses.zones.length} tuned part${o.houses.zones.length>1?'s':''} of this road. Select a plot there to change one.`}),el('div',{className:'row'},button('Clear tuned parts',()=>apply(()=>{o.houses.zones=[]})))]:[el('p',{textContent:'Select a plot to tune the houses round it separately.'})]))}")

open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('village: tuned parts, car parks, footpaths and gardens')
