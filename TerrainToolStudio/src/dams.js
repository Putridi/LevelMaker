/* --- dams: drawn across a valley like a wall line, then dragged down to set how tall they stand ---
   A dam is a wall of kind 'dam' with a style (w.style), its height above the lowest ground under it (w.depth)
   and an upstream side (worked out from the ground, w.flip turns it round). Only the dam is built: the water
   is left to the engine, and the panel gives the height the water would stand at (the spillway level). */
const DAM_STYLES={
  auto:{label:'Match the area around it'},
  buttress:{label:'Multiple-arch buttress dam (concrete vaults between buttresses)',max:200,board:2,bow:0},
  arch:{label:'Thin concrete arch dam with spillway gates',max:220,board:2,bow:.2},
  gravity:{label:'Arch-gravity dam with intake towers and a powerhouse',max:220,board:2,bow:.08},
  masonry:{label:'Curved masonry dam with an arched parapet and valve towers',max:60,board:1.5,bow:.1},
  earth:{label:'Earth embankment with a rock face and spillway',max:60,board:2,bow:0},
  timber:{label:'Timber mill dam with a sluice gate',max:4,board:.4,bow:0},
  gabion:{label:'Gabion steps (rock in wire cages)',max:8,board:.5,bow:0}};
// older projects used these names
const DAM_OLD={stone:'masonry'};
// which dam each area theme gets when the style is left on "Match the area"
const THEME_DAM={soviet:'buttress',industrial:'buttress',europe:'arch',usa:'gravity',usarural:'earth',village:'earth',oldtown:'masonry',italy:'masonry',sovietrural:'timber',mideast:'gabion',africa:'arch',military:'gabion'};
const isDam=w=>w&&w.kind==='dam'&&w.style!==undefined;
function damStyle(w){
  const st=DAM_OLD[w.style]||w.style;if(st&&st!=='auto'&&DAM_STYLES[st])return st;
  let th='';try{const m=mapM(),c=w.pts.reduce((s,q)=>[s[0]+q[0]/w.pts.length,s[1]+q[1]/w.pts.length],[0,0]),r=500/m;
    th=DET.themeOf({pts:[[c[0]-r,c[1]-r],[c[0]+r,c[1]-r],[c[0]+r,c[1]+r],[c[0]-r,c[1]+r]]})}catch(e){}
  return THEME_DAM[th]||'earth'}
const damMax=w=>{const S=DAM_STYLES[damStyle(w)];return S.max+S.board};
const DAMCACHE=new Map();
// everything about one dam: its line in metres, the valley floor, the crest and spillway heights, which side is upstream
function damPlan(w){
  const style=damStyle(w),key=[featVersion,mapM(),maxH(),N,JSON.stringify(w.pts),w.depth,w.flip,style].join('|');
  const old=DAMCACHE.get(w);if(old&&old.key===key)return old;
  const m=mapM(),mh=maxH(),S=DAM_STYLES[style],tallest=S.max+S.board,depth=clamp(w.depth||8,1,tallest);
  let line=spline(w.pts,style==='timber'||style==='gabion'?3:5);
  const g=q=>heightAtM(clamp(q[0],0,m),clamp(q[1],0,m))*mh;
  // the lowest ground along the line is the bottom of the valley
  let lo=1e9,at=0;line.forEach((q,i)=>{const h=g(q);if(h<lo){lo=h;at=i}});
  const i0=Math.max(0,at-1),i1=Math.min(line.length-1,at+1),tx=line[i1][0]-line[i0][0],ty=line[i1][1]-line[i0][1],tl=Math.hypot(tx,ty)||1,nx=-ty/tl,ny=tx/tl;
  // upstream is the side where the valley floor is higher, unless turned round
  const probe=s=>[20,45,80].reduce((t,d)=>t+g([line[at][0]+nx*d*s,line[at][1]+ny*d*s]),0);
  let side=probe(1)>=probe(-1)?1:-1;if(w.flip)side=-side;
  const crest=lo+depth,water=Math.max(lo+.3,crest-S.board),warn=[];
  // curved dams bow upstream across the part of the valley they close
  if(S.bow&&line.length>2){let i0=line.findIndex(q=>g(q)<crest),i1=line.length-1;while(i1>0&&g(line[i1])>=crest)i1--;
    i0=Math.max(0,i0-1);i1=Math.min(line.length-1,i1+1);
    const A=line[i0],B=line[i1],cx=B[0]-A[0],cy=B[1]-A[1],chord=Math.hypot(cx,cy);
    if(chord>4){const bow=chord*S.bow,n=Math.max(8,Math.ceil(chord/5)),px=-cy/chord*side,py=cx/chord*side,arc=[];
      for(let k=0;k<=n;k++){const t=k/n,b=4*t*(1-t)*bow;arc.push([A[0]+cx*t+px*b,A[1]+cy*t+py*b])}
      line=line.slice(0,i0).concat(arc,line.slice(i1+1))}}
  const ends=[g(line[0]),g(line[line.length-1])];
  if(Math.min(...ends)<water)warn.push(`One end of the dam is ${(water-Math.min(...ends)).toFixed(1)} m below its spillway level: water would run round it. Draw the dam further up the valley sides, or make it lower.`);
  if((w.depth||8)>tallest)warn.push(`${S.label.split(' (')[0]} dams are at most ${tallest} m tall here; pick another style for a taller dam.`);
  const plan={key,style,line,lo,water,crest,depth,side,warn};
  DAMCACHE.set(w,plan);return plan}
/* ---- dam meshes: profiles swept along the dam, so faces are smooth and follow the curve ---- */
// A builder gathers solids of one colour into one mesh piece. Each solid is a profile (across, height)
// swept through stations; its faces are turned to face outwards by checking the solid's volume.
const DMESH=(()=>{
  let OUT=0;
  const tv=(v,f)=>{let s=0;for(const face of f)for(let k=1;k+1<face.length;k++){const a=v[face[0]],b=v[face[k]],c=v[face[k+1]];s+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])}return s};
  const sign=()=>OUT||(OUT=Math.sign(tv(solid('box').v,solid('box').f)));
  const area=P=>{let A=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];A+=a[0]*b[1]-b[0]*a[1]}return A/2};
  // triangles of a simple polygon (ear clipping), anticlockwise
  function ears(P){const n=P.length,idx=[...Array(n).keys()];if(area(P)<0)idx.reverse();const out=[],cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    let guard=0;while(idx.length>3&&guard++<4*n){let cut=false;
      for(let i=0;i<idx.length;i++){const ia=idx[(i+idx.length-1)%idx.length],ib=idx[i],ic=idx[(i+1)%idx.length],a=P[ia],b=P[ib],c=P[ic];if(cr(a,b,c)<=1e-9)continue;
        if(idx.some(j=>j!==ia&&j!==ib&&j!==ic&&cr(a,b,P[j])>=0&&cr(b,c,P[j])>=0&&cr(c,a,P[j])>=0))continue;out.push([ia,ib,ic]);idx.splice(i,1);cut=true;break}
      if(!cut)break}
    if(idx.length===3)out.push(idx.slice());return out}
  function hull2(P){const q=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],hi=[];
    for(const p of q){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
    for(const p of q.reverse()){while(hi.length>1&&cr(hi[hi.length-2],hi[hi.length-1],p)<=0)hi.pop();hi.push(p)}
    return lo.slice(0,-1).concat(hi.slice(0,-1))}
  const builder=()=>({v:[],f:[],out:[],parts:[],hulls:[]});
  // st: [{x,y,ux,uy}] (u is the profile's across direction); prof(i) -> [[across, height], ...], same count at every station
  function sweep(B,st,prof,o={}){
    if(st.length<2)return;const m=mapM(),mh=maxH(),Ps=st.map((_,i)=>prof(i).map(q=>q.slice())),n=Ps[0].length;if(n<3)return;
    if(area(Ps[0])<0)for(const P of Ps)P.reverse();
    const W=st.map((s,i)=>Ps[i].map(([p,z])=>[s.x+s.ux*p,s.y+s.uy*p,z]));
    const base=B.v.length;for(const row of W)for(const[x,y,z]of row){const a=heightAtM(clamp(x,0,m),clamp(y,0,m));B.v.push([x,y,a,z-a*mh])}
    const id=(i,k)=>base+i*n+k,T=q=>[q[0],q[2],q[1]],P3=i=>T(W[Math.floor(i/n)][i%n]);
    const sides=[];for(let i=0;i+1<st.length;i++)for(let k=0;k<n;k++){const k2=(k+1)%n;sides.push([id(i,k),id(i,k2),id(i+1,k2),id(i+1,k)])}
    const caps=[],nrm=f=>{const a=P3(f[0]-base),b=P3(f[1]-base),c=P3(f[2]-base),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];return[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]};
    // each end cap faces away from the next station
    for(const i of[0,st.length-1]){const j=i?i-1:1,d=[st[i].x-st[j].x,0,st[i].y-st[j].y];
      for(const t of ears(Ps[i])){const f=t.map(k=>id(i,k)),nn=nrm(f);if((nn[0]*d[0]+nn[2]*d[2])*sign()<0)f.reverse();caps.push(f)}}
    // the volume decides which way round the sides go
    const local=B.v.slice(base).map(([x,y,a,o2])=>[x,a*mh+o2,y]),sh=f=>f.map(k=>k-base),vc=tv(local,caps.map(sh)),vs=tv(local,sides.map(sh));
    if(sign()*(vc+vs)<sign()*(vc-vs))for(const f of sides)f.reverse();
    B.f.push(...sides,...caps);
    // its footprint, plain boxes for line of sight and paste files, and convex pieces for collision
    let lo=[],hi=[];W.forEach((row,i)=>{let a=0,b=0;Ps[i].forEach((q,k)=>{if(q[0]<Ps[i][a][0])a=k;if(q[0]>Ps[i][b][0])b=k});lo.push(row[a].slice(0,2));hi.push(row[b].slice(0,2))});
    B.out.push(lo.concat(hi.reverse()));
    const G=o.group||3;for(let i=0;i+1<st.length;i+=G){const e=Math.min(st.length-1,i+G),A=st[i],C=st[e],ps=Ps.slice(i,e+1).flat(),p0=Math.min(...ps.map(q=>q[0])),p1=Math.max(...ps.map(q=>q[0])),z0=Math.min(...ps.map(q=>q[1])),z1=Math.max(...ps.map(q=>q[1]));
      const ux=(A.ux+C.ux)/2,uy=(A.uy+C.uy)/2,len=Math.hypot(C.x-A.x,C.y-A.y),mid=(p0+p1)/2,yaw=len>.01?Math.atan2(C.y-A.y,C.x-A.x):Math.atan2(uy,ux)+Math.PI/2;
      B.parts.push({shape:'box',name:'Dam',x:(A.x+C.x)/2+ux*mid,y:(A.y+C.y)/2+uy*mid,z0:z0/mh,z1:z0/mh,len:Math.max(len,.2),depth:p1-p0,height:z1-z0,yaw,lift:0,colour:'#999999'});
      if(o.collide!==false){const H=hull2(ps);const hb=builder();sweep(hb,[A,C],()=>H,{collide:false});if(hb.f.length)B.hulls.push(hb)}}}
  function piece(B,name,colour,tag){if(!B.f.length)return null;const outline=B.out.length===1?B.out[0]:B.out.reduce((a,b)=>a.length>b.length?a:b);
    const p=MESHP.piece(name,colour,{v:B.v,f:B.f},outline,B.parts);p.outlines=B.out;Object.assign(p,tag);p.hulls=B.hulls.map(h=>MESHP.piece(name+'_Hull',colour,{v:h.v,f:h.f},h.out[0]||[],[]));return p}
  return{builder,sweep,piece,hull2}})();

// pieces for every dam, in its style
function damPieces(out,w,name,n){
  const P=damPlan(w),mh=maxH(),m=mapM(),style=P.style,top=P.crest,Hd=P.crest-P.lo,tag={dam:n};
  const gAt=(x,y)=>heightAtM(clamp(x,0,m),clamp(y,0,m))*mh;
  // stations along the dam: position, along (t) and downstream (u) directions, ground under the axis
  const L=P.line,run=[0];for(let k=1;k<L.length;k++)run.push(run[k-1]+Math.hypot(L[k][0]-L[k-1][0],L[k][1]-L[k-1][1]));const total=run[run.length-1];
  const at=d=>{d=clamp(d,0,total);let k=1;while(k<L.length-1&&run[k]<d)k++;const a=L[k-1],b=L[k],l=Math.max(1e-6,run[k]-run[k-1]),t=(d-run[k-1])/l,tx=(b[0]-a[0])/l,ty=(b[1]-a[1])/l,x=lerp(a[0],b[0],t),y=lerp(a[1],b[1],t);
    return{x,y,d,tx,ty,ux:ty*P.side,uy:-tx*P.side,g:gAt(x,y)}};
  const step=style==='timber'||style==='gabion'?1.5:clamp(Hd/10,2,5),all=[];for(let d=0;d<total;d+=step)all.push(at(d));all.push(at(total));
  // keep the part that stands above ground, and one station into each hillside
  let i0=all.findIndex(s=>s.g<top-.3),i1=all.length-1;while(i1>0&&all[i1].g>=top-.3)i1--;if(i0<0)return;
  const st=all.slice(Math.max(0,i0-1),Math.min(all.length,i1+2)),d0=st[0].d,d1=st[st.length-1].d;
  const T=s=>Math.max(0,top-s.g)+1.5;   // height from the crest down to just below the ground
  const toe=(s,p)=>Math.min(gAt(s.x+s.ux*p,s.y+s.uy*p)-1.5,top-1);
  const C={concrete:'#bdbbb3',shade:'#a3a19a',road:'#55575a',rail:'#8d8b85',dark:'#2f2e2c',stone:'#9b9483',stone2:'#857e6f',roof:'#474a4e',grass:'#6f7d4c',rock:'#7b766b',wood:'#6b4f35',wood2:'#8a6b4a',gabion:'#8d8573'};
  const mats=new Map(),B=c=>mats.get(c)||mats.set(c,DMESH.builder()).get(c);
  const whole=(prof,c,o)=>DMESH.sweep(B(c),st,i=>prof(st[i]),o);
  // a block standing at distance d along the dam, p across it (downstream +), from z0 to z1, w along by dp across
  const block=(d,p,w2,dp,z0,z1,c,o={})=>{const s=at(d);DMESH.sweep(B(c),[{x:s.x+s.tx*(-w2/2)+s.ux*p,y:s.y+s.ty*(-w2/2)+s.uy*p,ux:s.ux,uy:s.uy},{x:s.x+s.tx*(w2/2)+s.ux*p,y:s.y+s.ty*(w2/2)+s.uy*p,ux:s.ux,uy:s.uy}],
    ()=>[[-dp/2,z0],[dp/2,z0],[dp/2,z1],[-dp/2,z1]],o)};
  const rails=(p0,p1,h,c,o)=>whole(s=>[[p0,top],[p1,top],[p1,top+h],[p0,top+h]],c,o);
  const tall=st.filter(s=>top-s.g>Hd*.5),mid=tall.length?tall[Math.floor(tall.length/2)]:st[Math.floor(st.length/2)];
  const lamps=(p,every)=>{for(let d=d0+every/2;d<d1;d+=every){const s=at(d);if(s.g<top-1)block(d,p,.25,.25,top,top+6,C.road,{collide:false})}};

  if(style==='gravity'){// massive curved dam: wide crest road, steep face curving out to a thick base, towers and a powerhouse
    const cw=clamp(Hd*.07,8,14),face=(s,t)=>cw/2+T(s)*(.05*t+.62*t*t);
    whole(s=>{const pts=[[-cw/2,top]];pts.push([cw/2,top]);for(const t of[.12,.25,.4,.55,.7,.85])pts.push([face(s,t),top-T(s)*t]);pts.push([face(s,1),Math.min(top-T(s),toe(s,face(s,1)))],[-cw/2-T(s)*.03,toe(s,-cw/2)]);return pts},C.concrete);
    whole(s=>[[-cw/2+.8,top],[cw/2-.8,top],[cw/2-.8,top+.12],[-cw/2+.8,top+.12]],C.road,{collide:false});
    rails(-cw/2,-cw/2+.5,1.1,C.rail);rails(cw/2-.5,cw/2,1.1,C.rail);lamps(-cw/2+1.2,28);
    for(const f of[.36,.6]){const d=lerp(tall.length?tall[0].d:d0,tall.length?tall[tall.length-1].d:d1,f),s=at(d),H=Math.min(T(s)*.75,60);
      block(d,-cw/2-3.5,8,8,top-H,top+12,C.shade);block(d,-cw/2-3.5,9,9,top+12,top+13.2,C.concrete);block(d,-cw/2+.6,2.5,.4,top+1,top+10,C.dark,{collide:false})}
    const flat=st.filter(q=>q.g<P.lo+Math.max(4,Hd*.08));
    if(flat.length&&Hd>12){const s=flat[Math.floor(flat.length/2)],pf=face(s,1)+12,wlen=clamp(flat[flat.length-1].d-flat[0].d,18,120),zg=Math.min(...[-.5,0,.5].map(f=>{const q=at(s.d+f*wlen);return gAt(q.x+q.ux*pf,q.y+q.uy*pf)}));
      block(s.d,pf,wlen,22,zg-1,zg+15,'#c9c6bc');block(s.d,pf,wlen+1,23,zg+15,zg+15.8,'#9b998f');
      for(let k=-2;k<=2;k++)block(s.d+k*wlen/5.5,pf+14,4,4,zg-.5,zg+4,C.dark)}}
  else if(style==='arch'){// thin curved wall, road on the crest, a row of spillway gates halfway down
    const tb=Math.max(5,Hd*.14),face=(s,t)=>2+(Math.max(tb*(T(s)/(Hd+1.5)),2.5)-2)*Math.pow(t,1.4);
    whole(s=>{const pts=[[-3.2,top],[4.2,top],[4.2,top-1.2],[2,top-2.2]];for(const t of[.2,.4,.6,.8])pts.push([face(s,t),top-2.2-(T(s)-2.2)*t]);pts.push([face(s,1),Math.min(top-T(s),toe(s,face(s,1)))],[-3.2-T(s)*.04,toe(s,-3.2)]);return pts},C.concrete);
    whole(s=>[[-2.6,top],[3.6,top],[3.6,top+.12],[-2.6,top+.12]],C.road,{collide:false});
    rails(-3.2,-2.8,1.1,C.rail);rails(3.8,4.2,1.1,C.rail);
    if(tall.length&&Hd>15){const z=top-Hd*.42,t=(top-2.2-z)/Math.max(1,T(mid)-2.2),pf=face(mid,t),nG=clamp(Math.round(Hd/14),3,8);
      for(let k=0;k<nG;k++){const d=mid.d+(k-(nG-1)/2)*6.5;block(d,pf+1.6,5.2,3.4,z-2.6,z+2.6,'#77746c');block(d,pf+3.4,4,.4,z-2,z+1.6,C.dark,{collide:false});block(d,pf+2,5.8,4.4,z+2.6,z+3.2,'#77746c')}}
    {const s=st[1]||st[0];block(s.d+4,.5,6,4.5,top,top+3.2,'#d8d6d0');block(s.d+4,.5,6.6,5,top+3.2,top+3.5,C.roof)}}
  else if(style==='buttress'){// vaults leaning upstream between big buttresses, a straight crest road on top
    const k=.85,dup=z=>-1.5-(top-2.5-z)*k,deckZ=top-2.5,bay=clamp(Hd*.6,16,44);
    whole(s=>[[-2,deckZ],[7,deckZ],[7,top],[-2,top]],C.concrete);
    whole(s=>[[-1.4,top],[6.4,top],[6.4,top+.12],[-1.4,top+.12]],C.road,{collide:false});
    rails(-2,-1.6,1.1,C.rail);rails(6.6,7,1.1,C.rail);lamps(-1,30);
    const posts=[];for(let d=d0;d<=d1;d+=bay)if(top-at(d).g>3)posts.push(d);
    if(posts.length){if(posts[0]-d0>bay*.4)posts.unshift(Math.max(d0,posts[0]-bay));if(d1-posts[posts.length-1]>bay*.4)posts.push(Math.min(d1,posts[posts.length-1]+bay))}
    for(const d of posts){const s=at(d),zb=toe(s,0),fin=(o2)=>[[dup(zb)-1,zb],[dup(deckZ),deckZ],[7,deckZ],[7+(deckZ-zb)*.42,zb]];
      const a=at(d-3.5),b=at(d+3.5);DMESH.sweep(B(C.shade),[a,b],()=>fin())}
    for(let j=0;j+1<posts.length;j++){const a0=posts[j]+3.5,a1=posts[j+1]-3.5,gap=a1-a0;if(gap<2)continue;const S2=[];for(let q=0;q<=12;q++)S2.push(at(lerp(a0,a1,q/12)));
      DMESH.sweep(B(C.concrete),S2,i=>{const s=S2[i],b=gap*.5*Math.sqrt(Math.sin(Math.PI*i/12)),zb=toe(s,dup(s.g)-b);return[[dup(zb)-b,zb],[dup(deckZ)-b,deckZ],[dup(deckZ)-b+2.4,deckZ],[dup(zb)-b+2.4,zb]]});
      // the arch seen from downstream: a head wall under the deck with a tall rounded opening
      const c=at((a0+a1)/2),half=gap/2,zs=Math.max(c.g+1,deckZ-gap*1.25),crown=deckZ-Math.min(2,gap*.08);if(crown-zs<3)continue;
      DMESH.sweep(B(C.concrete),[{x:c.x-c.ux*1.2,y:c.y-c.uy*1.2,ux:c.tx,uy:c.ty},{x:c.x+c.ux*1.6,y:c.y+c.uy*1.6,ux:c.tx,uy:c.ty}],()=>{const r2=[[half,zs]];
        for(let q=1;q<12;q++){const a=q/12*Math.PI;r2.push([half*Math.cos(a),zs+(crown-zs)*Math.pow(Math.sin(a),.6)])}r2.push([-half,zs],[-half,deckZ],[half,deckZ]);return r2},{collide:false})}}
  else if(style==='masonry'){// curved stone dam: walkway with parapets, an arcade of small arches under the downstream parapet, ribs, valve towers
    const face=(s,t)=>2.8+T(s)*.62*t*t;
    whole(s=>{const pts=[[-2.8,top],[4,top],[4,top-1],[2.8,top-1]];for(const t of[.15,.3,.45,.6,.75,.9])pts.push([face(s,t),top-1-(T(s)-1)*t]);pts.push([face(s,1),Math.min(top-T(s),toe(s,face(s,1)))],[-2.8-T(s)*.03,toe(s,-2.8)]);return pts},C.stone);
    whole(s=>[[-2.3,top],[2.9,top],[2.9,top+.1],[-2.3,top+.1]],'#6e6a62',{collide:false});
    rails(-2.8,-2.2,1.15,C.stone2);rails(3.4,4,1.15,C.stone2);
    for(let d=d0+1.7;d<d1;d+=3.4){const s=at(d);if(top-s.g<5)continue;block(d,3.4,.7,1.2,top-4.2,top-1,C.stone2,{collide:false});
      const A=at(d+1.7),zs=top-2.7;if(top-A.g<5||d+1.7>d1)continue;
      DMESH.sweep(B(C.stone2),[{x:A.x+A.ux*2.7,y:A.y+A.uy*2.7,ux:A.tx,uy:A.ty},{x:A.x+A.ux*4,y:A.y+A.uy*4,ux:A.tx,uy:A.ty}],()=>{const r=[[1.35,zs]];for(let q=1;q<8;q++){const a=q/8*Math.PI;r.push([1.35*Math.cos(a),zs+1.15*Math.sin(a)])}r.push([-1.35,zs],[-1.35,top-1],[1.35,top-1]);return r},{collide:false})}
    for(let d=d0+3.5;d<d1;d+=7){const s=at(d);if(top-s.g<6)continue;const a=at(d-.45),b=at(d+.45);
      DMESH.sweep(B(C.stone2),[a,b],()=>{const o2=[],i2=[];for(const t of[.08,.25,.45,.65,.85,1]){const z=top-1-(T(s)-1)*t;o2.push([face(s,t)+.5,z]);i2.push([face(s,t)-.4,z])}return o2.concat(i2.reverse())},{collide:false})}
    const ends=st.filter(s=>top-s.g>3);for(const s of ends.length?[ends[0],ends[ends.length-1]]:[]){block(s.d,-3.2,6.5,6.5,top-3,top+7,'#a8a08e');block(s.d,-3.2,7.3,7.3,top+7,top+7.6,C.stone2);block(s.d,-3.2,6.2,6.2,top+7.6,top+8.6,C.roof);
      block(s.d,-3.2+3.3,1.2,.15,top+2,top+4.2,C.dark,{collide:false});block(s.d,-3.2-3.3,1.2,.15,top+3,top+4.6,C.dark,{collide:false})}}
  else if(style==='earth'){// grassed bank, rock on the water side, gravel road on top
    const up=s=>-3-T(s)*2.6,dn=s=>3+T(s)*2.2;
    whole(s=>[[-3,top],[3,top],[dn(s),toe(s,dn(s))],[up(s),toe(s,up(s))]],C.grass);
    whole(s=>[[-3.3,top-.3],[-2.7,top-.3],[up(s)+.8,toe(s,up(s))],[up(s)-.4,toe(s,up(s))]],C.rock,{collide:false});
    whole(s=>[[-2.4,top],[2.4,top],[2.4,top+.15],[-2.4,top+.15]],'#a39b88',{collide:false})}
  else if(style==='timber'){// log crib packed with stone, plank deck, sluice gate in the middle
    const cw=s=>2.5+(top-s.g)*.5;
    whole(s=>[[-cw(s)/2,top],[cw(s)/2,top],[cw(s)/2+T(s)*1.2,toe(s,cw(s)/2+T(s)*1.2)],[-cw(s)/2-T(s)*1.5,toe(s,-cw(s)/2-T(s)*1.5)]],C.wood);
    whole(s=>[[-.7,top],[.7,top],[.7,top+.12],[-.7,top+.12]],C.wood2,{collide:false});
    const s=mid;for(const e of[-1.6,1.6])block(s.d+e,0,.35,.35,s.g-.5,top+1.8,'#5a4532');block(s.d,-.4,3,.25,top-1.4,top+.6,'#4a3a2a');block(s.d,0,3.6,.4,top+1.8,top+2.1,'#5a4532');
    for(let d=d0;d<d1;d+=2.4){const q=at(d);if(top-q.g>.5){block(d,.65,.1,.1,top,top+1.1,'#5a4532',{collide:false});block(d,cw(q)/2+.15,.3,.3,q.g-.5,top,'#4e3a28',{collide:false})}}rails(.6,.7,1.1,'#5a4532',{collide:false})}
  else{// gabion: steps of rock-filled baskets, the top one level with the crest
    const n2=Math.max(1,Math.ceil(Hd));
    whole(s=>{const h=T(s)/n2,pts=[[-.75,toe(s,-.75)],[-.75,top]];for(let k=0;k<n2;k++){const x=.75+k*1.1;pts.push([x,top-k*h],[x,top-(k+1)*h])}return pts},C.gabion)}
  // earth dams get a concrete spillway chute down the side, near the end that is still part of the dam
  if(style==='earth'){const s=st.find(q=>q.g<top-.5&&q.g>P.lo+Hd*.35);
    if(s){const run2=(top-s.g)*2.4+12,yaw=Math.atan2(s.uy,s.ux),z0=(P.water-.4)/mh,e=[s.x+s.ux*run2,s.y+s.uy*run2],z1=gAt(...e)/mh,mx=(s.x+e[0])/2,my=(s.y+e[1])/2;
      out.push({shape:'box',name:name+'_Spillway',x:mx,y:my,z0,z1,yaw,len:run2,depth:5,height:.6,lift:-.3,colour:'#9fa09a',...tag});
      for(const k of[-1,1])out.push({shape:'box',name:name+'_Spillway',x:mx+s.tx*k*2.6,y:my+s.ty*k*2.6,z0,z1,yaw,len:run2,depth:.4,height:1.6,lift:-.3,colour:'#9fa09a',...tag})}}
  for(const[c,b]of mats){const p=DMESH.piece(b,name,c,tag);if(p)out.push(p)}
}
// the Dam tool's own settings and the selected dam's panel
const damOpt=()=>opt.dam??={style:'auto',depth:14};
function damFields(o,range,choose,button,head,tick,selected){
  const P=selected?damPlan(o):null,para=t=>el('p',{textContent:t}),st=selected?damStyle(o):null;
  const rows=[head(selected?'Selected dam':'New dam'),
    choose('Style',Object.entries(DAM_STYLES).map(([k,v])=>[k,k==='auto'&&st&&o.style==='auto'?`${v.label} (${DAM_STYLES[st].label.split(' (')[0]})`:v.label]),o.style||'auto',v=>{o.style=v}),
    range('Height above the valley floor',1,182,.5,o,'depth',' m')];
  if(selected){rows.push(el('div',{className:'row'},button('Turn round (upstream face)',()=>change(()=>{o.flip=!o.flip}))),
    para(`Top of the dam ${P.crest.toFixed(1)} m, ${Math.round(P.crest-P.lo)} m above the valley floor. Spillway level ${P.water.toFixed(1)} m: set your Unreal water to this height.`));
    for(const t of P.warn){const p=para(t);p.style.color='#ffb05c';rows.push(p)}}
  else rows.push(para('Click across the valley from one side to the other (or drag to paint the line), then right-click. Then move the mouse down to make the dam taller, up for lower, and click to set it. Esc keeps the height from the slider.'),el('div',{className:'row'},button('Finish line',finishDraft)));
  return rows}
// after the line is drawn: the mouse sets the height until the next click
let damSet=null,damY=0;
// the height step belongs to one dam: if that dam has gone (undo, delete, a reload of the map), the step ends with it
// picking another tool also ends it, keeping the height as it is; otherwise it would swallow every click meant for drawing
const damLive=()=>{if(damSet&&!features.walls.includes(damSet.w)){damSet=null;showFields()}else if(damSet&&damSet.tool!==tool)damEnd(true);return damSet};
addEventListener('pointermove',e=>{damY=e.clientY;if(!damLive())return;const w=damSet.w,want=clamp(damSet.d0+(e.clientY-damSet.y0)*damSet.rate,1,damMax(w));
  if(Math.abs(want-w.depth)>.05){w.depth=+want.toFixed(1);featVersion++;schedule();$('hint').textContent=`Dam ${w.depth} m tall. Click to set it; Esc puts it back.`}},true);
function damStart(w){damSet={t0:performance.now(),tool,w,y0:damY,d0:w.depth,rate:Math.max(.05,Math.min(.5,damMax(w)/400))};$('hint').textContent='Move the mouse down to make the dam taller, up for lower. Click to set it.'}
function damEnd(keep){const d=damSet;damSet=null;if(!d)return;if(!keep)d.w.depth=d.d0;damOpt().depth=d.w.depth;featVersion++;const was=shownNow();refresh(was);showFields();
  $('hint').textContent=keep?`Dam set: ${d.w.depth} m tall. Drag the height slider to change it.`:'Height left as it was.'}
