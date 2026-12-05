# Run after patch_soviet.py: meandering rivers with flood plains, lakes, and bridges that snap to river banks.
import re
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function riverLine(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


# river and lake kinds
rep("river:{label:'River',width:24,shoulder:12,depth:2.5,grade:100,smooth:60,surface:'River water',shape:true}};",
    "river:{label:'River',width:24,shoulder:12,depth:2.5,grade:100,smooth:60,surface:'River water',shape:true,meander:.3,flood:14},\n"
    "  lake:{label:'Lake',width:90,shoulder:14,depth:3.5,grade:100,smooth:60,surface:'River water',shape:true}};")
rep("const isRiver=p=>p.kind==='river',isDug=p=>p.kind==='trench'||p.kind==='river';",
    "const isLake=p=>p.kind==='lake',isRiver=p=>p.kind==='river'||p.kind==='lake',isDug=p=>p.kind==='trench'||p.kind==='river'||p.kind==='lake';")
rep("river:{...PATHS.river},field:defaultField()", "river:{...PATHS.river},lake:{...PATHS.lake},field:defaultField()")

# the new river and lake shaping
a = s.index('// a channel whose bed only ever runs downhill')
b = s.index('const defaultOpt=')
s = s[:a] + r'''// the drawn line is the middle of the river; a meander swings the channel to either side of it, calmer at both ends
function riverLine(p,step){
  const S=spline(p.pts,step);if(!p.meander||isLake(p)||S.length<4)return S;
  const L=[0];for(let i=1;i<S.length;i++)L.push(L[i-1]+Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]));
  const total=L[L.length-1]||1,wave=Math.max(60,p.width*7),amp=p.meander*p.width*.9,ph=(p.pts[0][0]*977+p.pts[0][1]*613)*50;
  return S.map((q,i)=>{const a=S[Math.max(0,i-1)],c=S[Math.min(S.length-1,i+1)],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1,nx=-(c[1]-a[1])/l,ny=(c[0]-a[0])/l,
    env=Math.min(1,L[i]/wave,(total-L[i])/wave),off=amp*env*(Math.sin(L[i]/wave*6.283+ph)+.4*Math.sin(L[i]/wave*15.7+ph*2));return[q[0]+nx*off,q[1]+ny*off]});
}
// a channel whose bed only ever runs downhill, with sloping banks and a flat flood plain beside it; a lake is a flat-surfaced bowl.
// Water itself is added in the engine.
function shapeRivers(){
  const cell=cellM(),mh=maxH();
  for(const p of features.paths.filter(isRiver)){
    const lake=isLake(p),S=riverLine(p,Math.max(1,cell)),g=S.map(q=>heightAtM(...q)*mh),k=10,ground=g.map((_,i)=>{let s=0,n=0;for(let j=Math.max(0,i-k);j<=Math.min(g.length-1,i+k);j++){s+=g[j];n++}return s/n});
    let bed,level=0;
    if(lake){level=g.slice().sort((x,y)=>x-y)[Math.floor(g.length*.25)];p.level=+level.toFixed(1);bed=ground.map(()=>level-p.depth)}
    else{const falls=ground[0]>=ground[ground.length-1];bed=ground.map(v=>v-p.depth);
      if(falls)for(let i=1;i<bed.length;i++)bed[i]=Math.min(bed[i],bed[i-1]);else for(let i=bed.length-2;i>=0;i--)bed[i]=Math.min(bed[i],bed[i+1])}
    const water=surfaceIndex('River water'),shingle=surfaceIndex('Gravel'),mud=surfaceIndex('Mud'),touched=[],best=new Map(),top=new Map(),half=p.width/2,bank=Math.max(2,p.shoulder),flood=lake?0:Math.max(0,p.flood||0);
    for(let s=0;s<S.length-1;s++){const a=S[s],c=S[s+1],ex=c[0]-a[0],ey=c[1]-a[1],L=ex*ex+ey*ey||1,reach=half*1.3+bank+flood;
      each((a[0]+ex/2)/cell,(a[1]+ey/2)/cell,(reach+Math.sqrt(L)/2)/cell+1,(i,_,x,y)=>{const X=x*cell,Y=y*cell,t=clamp(((X-a[0])*ex+(Y-a[1])*ey)/L),d=Math.hypot(X-a[0]-ex*t,Y-a[1]-ey*t)/(.75+.5*look(X/60,Y/60));
        if(d<half+bank+flood&&d<nearD[i]){if(nearD[i]>1e8)touched.push(i);nearD[i]=d;best.set(i,lerp(bed[s],bed[s+1],t));top.set(i,lerp(ground[s],ground[s+1],t))}})}
    for(const i of touched){const d=nearD[i],floor=Math.max(0,best.get(i))/mh;nearD[i]=1e9;
      if(lake){
        if(d<=half){H[i]=Math.min(H[i],Math.max(0,level-p.depth*(1-(d/half)**2))/mh);surfW[i]=1;surfM[i]=water;soft[i]=0}
        else{H[i]=Math.min(H[i],lerp(level/mh,H[i],sstep(0,1,(d-half)/bank)));if(d<half+bank*.6){surfW[i]=.8;surfM[i]=shingle;soft[i]=0}}
      }else if(d<half+bank){
        H[i]=d<=half?Math.min(H[i],floor+(d/half)**4*.4/mh):Math.min(H[i],lerp(floor+.4/mh,H[i],sstep(0,1,(d-half)/bank)));
        if(d<half){surfW[i]=1;surfM[i]=water;soft[i]=0}else if(d<half+bank*.6){surfW[i]=.8;surfM[i]=shingle;soft[i]=0}
      }else{
        // flood plain: the land beside the banks eases down to the level of the river, and stays damp
        const w=1-sstep(0,1,(d-half-bank)/flood);H[i]=lerp(H[i],(top.get(i)+.35)/mh,w*.85);
        if(w>.3&&surfW[i]<.5){surfW[i]=.5*w;surfM[i]=mud;soft[i]=0}
      }
      if(d<half+1)occ[i]=1;
    }
  }
}

''' + s[b:]

# panels
rep("const riverFields=p=>[range('Width',4,120,1,p,'width',' m'),range('Bed depth',.5,10,.1,p,'depth',' m'),range('Bank slope width',2,40,1,p,'shoulder',' m')];",
    "const riverFields=(p,lake)=>{const para=t=>el('p',{textContent:t});p.meander??=0;p.flood??=0;return[range('Width',4,lake?400:120,1,p,'width',' m'),range('Bed depth',.5,lake?15:10,.1,p,'depth',' m'),range('Bank slope width',2,40,1,p,'shoulder',' m'),\n"
    "    ...(lake?[para(p.level!==undefined?`Water surface at ${p.level} m. Set your engine's water plane to this height. Draw the line through the middle of the lake; Width is how wide it is.`:'Draw a line through the middle of the lake; Width is how wide it is. The water surface is the low side of the ground it sits on.')]\n"
    "      :[range('Meander',0,1,.05,p,'meander',''),range('Flood plain',0,60,1,p,'flood',' m'),para('Meander swings the channel to either side of the line you drew. The flood plain is flat damp ground beside the banks.')])]};")
rep("rows.push(head('Selected river'),choose('Kind',names(PATHS),o.kind,v=>Object.assign(o,PATHS[v],{kind:v})),...riverFields(o))",
    "rows.push(head(isLake(o)?'Selected lake':'Selected river'),choose('Kind',names(PATHS),o.kind,v=>Object.assign(o,PATHS[v],{kind:v})),...riverFields(o,isLake(o)))")
rep("else if(tool==='froad'&&opt.roadKind==='river'){rows.push(head('New river'),choose('Kind',names(PATHS),opt.roadKind,v=>opt.roadKind=v),...riverFields(opt.river),",
    "else if(tool==='froad'&&(opt.roadKind==='river'||opt.roadKind==='lake')){rows.push(head(opt.roadKind==='lake'?'New lake':'New river'),choose('Kind',names(PATHS),opt.roadKind,v=>opt.roadKind=v),...riverFields(opt[opt.roadKind],opt.roadKind==='lake'),")

# a bridge drawn across a river ends on the banks, and the first river it crosses sets how long it is
rep("function addBridge(pts){\n  const o=opt.bridge,P=pts.slice();P[0]=snapToRoad(P[0]);P[P.length-1]=snapToRoad(P[P.length-1]);",
    r'''// where a straight bridge crosses a river, its two ends go to dry ground just beyond the banks
function snapToBanks(P){
  if(P.length!==2)return P;
  const m=mapM(),A=[P[0][0]*m,P[0][1]*m],B=[P[1][0]*m,P[1][1]*m],len=Math.hypot(B[0]-A[0],B[1]-A[1]);if(len<2)return P;
  const dx=(B[0]-A[0])/len,dy=(B[1]-A[1])/len;let hit=null;
  for(const r of features.paths.filter(p=>p.kind==='river')){
    const S=riverLine(r,3),reach=r.width/2+Math.max(2,r.shoulder)*.6+2;
    for(let i=0;i<S.length-1;i++){const a=S[i],c=S[i+1],ex=c[0]-a[0],ey=c[1]-a[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;
      const t=((a[0]-A[0])*ey-(a[1]-A[1])*ex)/den,u=((a[0]-A[0])*dy-(a[1]-A[1])*dx)/den;
      if(t>0&&t<len&&u>=0&&u<=1&&(!hit||t<hit.t))hit={t,reach}}}
  if(!hit)return P;
  const at=s=>[+clamp((A[0]+dx*s)/m,.002,.998).toFixed(6),+clamp((A[1]+dy*s)/m,.002,.998).toFixed(6)];
  $('fnote').textContent='Bridge ends moved to the banks.';
  return[at(hit.t-hit.reach),at(hit.t+hit.reach)];
}
function addBridge(pts){
  const o=opt.bridge,P=snapToBanks(pts.slice());P[0]=snapToRoad(P[0]);P[P.length-1]=snapToRoad(P[P.length-1]);''')

open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('ok', len(s))
