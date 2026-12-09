# Run after patch_presets.py: railways, power lines, harbour walls, breakwaters and piers.
#  - Railway is a road kind (PATHS.rail): it shapes the ground with a gentle grade and gets a track bed and
#    two rails as block-out pieces (railPieces).
#  - Power line, harbour wall and breakwater are wall kinds that are only drawn as lines (LINE_ONLY), not
#    offered as yard or field walls. Power lines get poles with a cross-arm and three sagging wires.
#    "Run power to every village and site" joins settlements with the shortest network of lines.
#  - Pier / jetty is a bridge style: a timber deck on piles that can end out in the water.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function railPieces(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


# ---- kinds ----
rep("  lake:{label:'Lake',width:90,", "  rail:{label:'Railway',width:4.2,shoulder:5,grade:2.5,smooth:90,surface:'Gravel',shape:true},\n  lake:{label:'Lake',width:90,")
rep("dam:{label:'Dam wall (concrete, level top)',height:3,thick:7,colour:'#a9aba6'}};",
    "dam:{label:'Dam wall (concrete, level top)',height:3,thick:7,colour:'#a9aba6'},\n"
    "  power:{label:'Power line (poles and wires)',height:9,thick:.3,colour:'#6b5a46'},quay:{label:'Harbour wall / quay edge',height:2.5,thick:3,colour:'#8e908b'},breakwater:{label:'Breakwater (rock)',height:3,thick:7,colour:'#77736a'}};\n"
    "// these are drawn as lines only: never offered as yard, plot or field walls\n"
    "const LINE_ONLY=new Set(['power','quay','breakwater']);")
rep("dam:{...WALLS.dam},", "dam:{...WALLS.dam},power:{...WALLS.power},quay:{...WALLS.quay},breakwater:{...WALLS.breakwater},rail:{...PATHS.rail},")
rep("  foot:{label:'Footbridge',width:2,arch:.5,thick:.25,rail:'rails',piers:0,colour:'#7b5e3e'}};",
    "  foot:{label:'Footbridge',width:2,arch:.5,thick:.25,rail:'rails',piers:0,colour:'#7b5e3e'},\n"
    "  pier:{label:'Pier / jetty (timber on piles)',width:3.5,arch:0,thick:.35,rail:'rails',piers:4,colour:'#7a5c3e'}};")
rep("choose('Perimeter',[['none','None'],...names(WALLS)]", "choose('Perimeter',[['none','None'],...names(WALLS).filter(w=>!LINE_ONLY.has(w[0]))]")
rep("yards=[['none','None'],...names(WALLS)]", "yards=[['none','None'],...names(WALLS).filter(w=>!LINE_ONLY.has(w[0]))]")
rep("const fieldFields=f=>{const walls=names(WALLS),", "const fieldFields=f=>{const walls=names(WALLS).filter(w=>!LINE_ONLY.has(w[0])),")
# power lines do not keep houses away, and nobody walks into a car park or quay as if it were a building
rep("  return features.walls.some(w=>w.pts.some((q,i)=>{if(!i)return false;", "  return features.walls.some(w=>w.kind!=='power'&&w.pts.some((q,i)=>{if(!i)return false;")
rep("for(const b of features.buildings){if(/helipad|barrier/.test(b.type))continue;", "for(const b of features.buildings){if(/helipad|barrier|carpark|quay|runway/.test(b.type)||BUILD[b.type]&&(BUILD[b.type].flat||BUILD[b.type].soft))continue;")
rep("for(const o of features.paths.filter(p=>!isDug(p)).concat(features.bridges))for(const q of spline(o.pts,cs/2))road[cell(...q)]=1;",
    "for(const o of features.paths.filter(p=>!isDug(p)&&p.kind!=='rail').concat(features.bridges))for(const q of spline(o.pts,cs/2))road[cell(...q)]=1;")

# ---- pieces ----
rep("function wallPieces(out,line,kind,height,name){\n",
    "function wallPieces(out,line,kind,height,name){\n  if(kind==='power')return powerPieces(out,line,height,name);\n")
rep("  bridgePieces(out);trenchPieces(out);fieldPieces(out);kerbPieces(out);",
    "  bridgePieces(out);trenchPieces(out);fieldPieces(out);kerbPieces(out);railPieces(out);")
rep("function kerbPieces(out){", r"""// a railway: ballast and sleepers as one bed, two rails on top. Long straight runs share few pieces.
function railPieces(out){
  const m=mapM();
  features.paths.forEach((p,n)=>{if(p.kind!=='rail'||!p.pts||p.pts.length<2)return;const S=spline(p.pts,3),name=`Rail${n}`;
    for(let k=0;k<S.length-1;k+=2){const a=S[k],b=S[Math.min(S.length-1,k+2)],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.3)continue;
      const yaw=Math.atan2(b[1]-a[1],b[0]-a[0]),nx=-Math.sin(yaw),ny=Math.cos(yaw),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(x<0||y<0||x>m||y>m)continue;
      const z0=heightAtM(...a),z1=heightAtM(...b);
      out.push({shape:'box',name:name+'_Bed',x,y,z0,z1,len:len+.04,depth:2.6,height:.32,lift:-.12,yaw,colour:'#5d4b3b'});
      for(const s2 of[-1,1])out.push({shape:'box',name:name+'_Rails',x:x+nx*.72*s2,y:y+ny*.72*s2,z0,z1,len:len+.04,depth:.08,height:.16,lift:.2,yaw,colour:'#7b7770'})}})}
// poles about 35 m apart (never on a road), a cross-arm and three wires that sag between them
function powerPieces(out,line,height,name){
  const m=mapM(),mh=maxH(),L=[0];for(let k=1;k<line.length;k++)L.push(L[k-1]+Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]));
  const total=L[L.length-1];if(total<2)return;
  const at=d=>{let k=1;while(k<line.length-1&&L[k]<d)k++;const t=(d-L[k-1])/Math.max(1e-6,L[k]-L[k-1]);return[lerp(line[k-1][0],line[k][0],t),lerp(line[k-1][1],line[k][1],t),Math.atan2(line[k][1]-line[k-1][1],line[k][0]-line[k-1][0])]};
  const n=Math.max(1,Math.round(total/35)),poles=[];
  for(let i=0;i<=n;i++){let d=total*i/n,q=at(d);for(let t=0;t<6&&onRoad(cellAt(q[0],q[1]));t++){d=clamp(d+(i===n?-3:3),0,total);q=at(d)}
    if(q[0]<0||q[1]<0||q[0]>m||q[1]>m)continue;poles.push({x:q[0],y:q[1],yaw:q[2],z:heightAtM(q[0],q[1])})}
  for(let i=0;i<poles.length;i++){const P=poles[i],prev=poles[i-1],next=poles[i+1],yaw=prev&&next?Math.atan2(next.y-prev.y,next.x-prev.x):P.yaw;P.yaw=yaw;
    out.push({shape:'box',name:name+'_Pole',x:P.x,y:P.y,z0:P.z,z1:P.z,len:.28,depth:.28,height:height+.6,lift:-.6,yaw,colour:'#6b5a46'});
    out.push({shape:'box',name:name+'_Pole',x:P.x,y:P.y,z0:P.z,z1:P.z,len:.14,depth:2.3,height:.14,lift:height-.45,yaw,colour:'#5a4a3a'})}
  for(let i=1;i<poles.length;i++){const A=poles[i-1],B=poles[i],span=Math.hypot(B.x-A.x,B.y-A.y);if(span<1)continue;const sag=Math.min(2.2,span*.025),seg=4;
    for(const off of[-1,0,1]){const ax=A.x-Math.sin(A.yaw)*off,ay=A.y+Math.cos(A.yaw)*off,bx=B.x-Math.sin(B.yaw)*off,by=B.y+Math.cos(B.yaw)*off,top=height-.3+(off?0:.25);
      for(let s2=0;s2<seg;s2++){const t0=s2/seg,t1=(s2+1)/seg,h=t=>(lerp(A.z,B.z,t)*mh+top-4*sag*t*(1-t))/mh,p0=[lerp(ax,bx,t0),lerp(ay,by,t0)],p1=[lerp(ax,bx,t1),lerp(ay,by,t1)],len=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);
        out.push({shape:'box',name:name+'_Wire',x:(p0[0]+p1[0])/2,y:(p0[1]+p1[1])/2,z0:h(t0),z1:h(t1),len:len+.02,depth:.04,height:.04,lift:0,yaw:Math.atan2(p1[1]-p0[1],p1[0]-p0[0]),colour:'#222222'})}}}}
// the middle of every village, town, site and base, joined by the shortest set of power lines
function powerNetwork(){
  const m=mapM(),nodes=[],near=(u,v)=>nodes.some(q=>Math.hypot((q[0]-u)*m,(q[1]-v)*m)<120);
  const addNode=(u,v)=>{if(u>.01&&v>.01&&u<.99&&v<.99&&!near(u,v))nodes.push([u,v])};
  for(const c of features.cities){const n=c.pts.length;addNode(c.pts.reduce((a,q)=>a+q[0],0)/n,c.pts.reduce((a,q)=>a+q[1],0)/n)}
  for(const p of features.paths)if(p.houses&&p.pts.length){const q=p.pts[Math.floor(p.pts.length/2)];addNode(q[0],q[1])}
  for(const b of features.bases)addNode(b.u,b.v);
  const groups=new Map();for(const b of features.buildings){const k=b.site||(b.row?null:null);if(!k)continue;const g=groups.get(k)||groups.set(k,[0,0,0]).get(k);g[0]+=b.u;g[1]+=b.v;g[2]++}
  for(const g of groups.values())addNode(g[0]/g[2],g[1]/g[2]);
  // loose villages: clusters of buildings
  const left=features.buildings.filter(b=>!b.site&&!b.city&&!b.base);
  for(const b of left)if(!near(b.u,b.v)&&left.filter(o=>Math.hypot((o.u-b.u)*m,(o.v-b.v)*m)<80).length>=5)addNode(b.u,b.v);
  if(nodes.length<2)return 0;
  const inTree=[0],lines=[],rest=new Set(nodes.map((_,i)=>i).slice(1));
  while(rest.size){let best=null,bd=1e18;for(const i of inTree)for(const j of rest){const d=Math.hypot(nodes[i][0]-nodes[j][0],nodes[i][1]-nodes[j][1]);if(d<bd){bd=d;best=[i,j]}}rest.delete(best[1]);inTree.push(best[1]);lines.push(best)}
  features.walls=features.walls.filter(w=>w.auto!=='power');
  for(const[i,j]of lines)features.walls.push({kind:'power',height:opt.power.height||9,pts:[nodes[i].slice(),nodes[j].slice()],auto:'power'});
  return lines.length}
function kerbPieces(out){""")
# fwall panel: network button and a note when power lines are chosen
rep("  else if(tool==='fwall'){const o=opt[opt.wallKind];rows.push(head('New walls and fences'),",
    "  else if(tool==='fwall'&&opt.wallKind==='power'){const o=opt.power;rows.push(head('New power line'),choose('Kind',names(WALLS),opt.wallKind,v=>opt.wallKind=v),range('Pole height',5,16,.5,o,'height',' m'),\n"
    "      el('p',{textContent:'Click points across the map, then right-click. Poles stand about 35 m apart, never on a road, with three sagging wires between them.'}),el('div',{className:'row'},button('Finish line',finishDraft)),\n"
    "      el('div',{className:'row'},button('Run power to every village and site',()=>change(()=>{const n=powerNetwork();$('fnote').textContent=n?`Added ${n} power line${n===1?'':'s'} joining the settlements. Doing it again replaces them.`:'Needs at least two villages, towns, sites or bases.'}))))}\n"
    "  else if(tool==='fwall'){const o=opt[opt.wallKind];rows.push(head('New walls and fences'),")
# the Street details tool can lay out a car park instead
rep("    else if(d.tool==='fdetail'){sel={type:'details',o:DET.add(d.pts,opt.detail)}}",
    "    else if(d.tool==='fdetail'){const o=opt.detail.fill==='lot'?DET.addLot(d.pts,opt.lot||{}):DET.add(d.pts,opt.detail);sel=o?{type:'details',o}:null}")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('infra: railways, power lines, harbour walls, piers')
