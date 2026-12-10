/* --- street details: traffic, lamps, benches, bins, signs, poles, clutter and stalls along the roads --- */
// A detail area is an outline with sliders. The roads, tracks and footpaths inside it fill with things
// that suit the theme. Each thing is a few parts in its own frame (x forward, y across, z up, metres);
// the parts become ordinary pieces, so the 3D view, the map, line of sight and every export see them.
// The Unreal kit gets one shared mesh for each kind of thing, placed many times.
const DET=(()=>{
const TAU=6.2832,HALF=Math.PI/2;

/* ---- shapes: wheel (a disc on its edge, axle across), rod (a bar lying along its length), wedge (a ramp
   rising to the back), cab (a tapered glass house), bevel (a box with rounded shoulders), taper (narrows to
   the top across its depth) and tri (a triangle plate). Unit size like the box: x and z -0.5..0.5, y 0..1. */
const SHAPES=['wheel','rod','wedge','cab','bevel','taper','tri'],made={};
function normal(v,f){let x=0,y=0,z=0;for(let k=0;k<f.length;k++){const a=v[f[k]],b=v[f[(k+1)%f.length]];x+=(a[1]-b[1])*(a[2]+b[2]);y+=(a[2]-b[2])*(a[0]+b[0]);z+=(a[0]-b[0])*(a[1]+b[1])}const l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l]}
function shapeOf(shape){
  if(made[shape])return made[shape];
  let v=[],f=[];
  if(shape==='wheel'||shape==='rod'){const n=shape==='wheel'?12:8;
    for(const e of[-.5,.5])for(let k=0;k<n;k++){const a=k/n*TAU,c=Math.cos(a)*.5,s=.5+Math.sin(a)*.5;v.push(shape==='wheel'?[c,s,e]:[e,s,c])}
    for(let k=0;k<n;k++){const j=(k+1)%n;f.push([k,j,n+j,n+k])}
    f.push([...Array(n).keys()],[...Array(n).keys()].map(k=>n+k))}
  else if(shape==='wedge'){v=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[-.5,1,-.5],[-.5,1,.5]];f=[[0,1,2,3],[0,3,5,4],[1,4,5,2],[0,4,1],[3,2,5]]}
  else if(shape==='tri'){v=[[-.5,0,-.5],[.5,0,-.5],[0,1,-.5],[-.5,0,.5],[.5,0,.5],[0,1,.5]];f=[[0,1,4,3],[1,2,5,4],[2,0,3,5],[0,2,1],[3,4,5]]}
  else{const[t0,t1,tz]=shape==='cab'?[-.36,.2,.42]:shape==='taper'?[-.5,.5,.2]:[-.42,.42,.34],mid=shape==='bevel'?.62:0,low=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]];
    v=low.slice();let ring=0;
    if(mid){ring=4;v.push(...low.map(q=>[q[0],mid,q[2]]));for(let k=0;k<4;k++){const j=(k+1)%4;f.push([k,j,4+j,4+k])}}
    const top=v.length;v.push([t0,1,-tz],[t1,1,-tz],[t1,1,tz],[t0,1,tz]);
    for(let k=0;k<4;k++){const j=(k+1)%4;f.push([ring+k,ring+j,top+j,top+k])}
    f.push([0,1,2,3],[top,top+1,top+2,top+3])}
  // every face winds anticlockwise seen from outside, as the box does
  const c=v.reduce((a,q)=>[a[0]+q[0]/v.length,a[1]+q[1]/v.length,a[2]+q[2]/v.length],[0,0,0]);
  f=f.map(face=>{const n=normal(v,face),m=face.reduce((a,k)=>[a[0]+v[k][0]/face.length,a[1]+v[k][1]/face.length,a[2]+v[k][2]/face.length],[0,0,0]);
    return n[0]*(m[0]-c[0])+n[1]*(m[1]-c[1])+n[2]*(m[2]-c[2])<0?face.slice().reverse():face});
  return made[shape]={v,f};
}
// triangles for the 3D view, lit from above and the front like the box
function prism(t,tri){for(const f of t.f){const n=normal(t.v,f),s=.79+.05*n[0]+.36*n[1]+.19*n[2];for(let k=1;k+1<f.length;k++)tri(s,t.v[f[0]],t.v[f[k]],t.v[f[k+1]])}}

/* ---- colours ---- */
const hex=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));
const mix=(a,b,t)=>{const p=hex(a),q=hex(b);return'#'+p.map((v,k)=>Math.round(v+(q[k]-v)*t).toString(16).padStart(2,'0')).join('')};
const TYRE='#1c1d1e',GLASS='#2a343b',CHROME='#b4b7b8',TRIM='#262728',LIGHT='#ece8d6',TAIL='#8e1c17',PLATE='#e6e6e0',STEEL='#7e8386',
  CONCRETE='#a29e95',STONE='#a9a291',WOOD='#7d5f41',DARKWOOD='#5a4532',IRON='#2c2e2e';
const P_MODERN=['#c7c9ca','#8b8f92','#e8e8e4','#24272b','#2b3d5c','#7a2222','#5a6670','#3d4a3a','#b7ae9c','#9a3b26'],
  P_OLD=['#d8d0b8','#7d9fb4','#e5e1d3','#7a2b2b','#5e693b','#c49838','#3e5c77','#8b8e88','#a34a2b','#2f5a4a'],
  P_HOT=['#ecebe4','#e4e1d7','#d0cbbd','#a8a79e','#6b7884','#892c25','#2f3e5c','#c5b07a','#ecebe4'],
  P_USA=['#e7e7e4','#1f2124','#9ea2a5','#7e1d1d','#20365e','#4a5c48','#b7b3a9','#5a5f63','#3c2f28','#c9c4b5'],
  P_IT=['#e8e8e5','#9ba0a3','#c13a2b','#2b3e5d','#d8c28b','#5a6e52','#1f2124','#7fa8c2'],
  ARMY=['#4b5132','#555a39','#4f4a35'];

/* ---- vehicles ---- */
function wheels(add,o,xs,W,R,w=.2,rim){for(const x of xs)for(const s of[-1,1]){const y=s*(W/2-w/2+.03);add('wheel',x,y,0,R*2,w,R*2,TYRE);if(o.lv>1)add('wheel',x,y+s*.012,R*.42,R*1.16,w,R*1.16,rim||'#8c8f91')}}
// bumpers, lamps, grille and number plates at the two ends
function ends(add,o,xf,xr,W,low,high,old,col){
  if(o.lv<2)return;const bump=old?CHROME:mix(col,'#1a1a1a',.55);
  for(const[x,e]of[[xf,1],[xr,-1]]){add('box',x-e*.04,0,low+.03,.14,W*.97,.15,bump);
    for(const s of[-1,1])add('box',x-e*.005,s*(W/2-.24),low+high*.62,.04,.24,.11,e>0?LIGHT:TAIL)}
  add('box',xf-.006,0,low+high*.42,.04,W*.38,.15,old?CHROME:TRIM);
  if(o.lv>2)for(const[x,e]of[[xf,1],[xr,-1]])add('box',x+e*.01,0,low+.2,.02,.48,.11,PLATE);
}
function car(add,o,t){
  const{L,W,H,wb,R,cab,cx,clear=.22,body=.66,wo=0}=t,col=o.age(o.pick(o.T.paint)),top=clear+body;
  add(t.box||o.lv<2?'box':'bevel',0,0,clear,L,W,body,col);
  add('cab',cx,0,top-.03,cab,W*.9,H-top+.03,GLASS);
  if(o.lv>1)add('box',cx-cab*.08,0,H-.035,cab*.6,W*.78,.06,col);
  wheels(add,o,[wb/2+wo,-wb/2+wo],W,R,t.tyre||.2,t.old?CHROME:null);
  ends(add,o,L/2,-L/2,W,clear,body,t.old,col);
  if(o.lv>2){for(const s of[-1,1])add('box',cx+cab*.3,s*(W/2+.05),top+.06,.1,.12,.09,col);
    if(t.rails)for(const s of[-1,1])add('box',cx-cab*.08,s*W*.36,H,cab*.6,.05,.06,TRIM)}
}
function boxy(add,o,t){   // vans and minibuses: a tall box with a short bonnet
  const{L,W,H,R,clear=.26,nose=.8,band}=t,col=o.age(o.r()<.55?o.pick(['#e8e8e4','#e3e3de','#d6d8d8']):o.pick(o.T.paint)),hood=.72;
  add('box',-nose/2,0,clear,L-nose,W,H-clear,col);
  add(o.lv>1?'bevel':'box',L/2-nose/2,0,clear,nose,W*.98,hood,col);
  add('wedge',L/2-nose+.25,0,clear+hood,.5,W*.92,H-clear-hood-.12,GLASS);
  add('box',L/2-nose-.5,0,clear+1.05,.9,W+.02,.62,GLASS);
  if(band){add('box',-nose/2-.35,0,clear+1.05,L-nose-1.6,W+.02,.62,GLASS);if(o.lv>1&&band===2)add('box',-.2,0,clear+.6,L-.6,W+.015,.16,o.age(o.pick(['#c8352b','#2c5d9e','#e0a41b','#2f7a3e'])))}
  if(o.lv>1)add('box',-L/2-.005,0,clear+1.1,.02,W*.72,.5,GLASS);
  wheels(add,o,[L/2-.95,-L/2+1],W,R,.22);ends(add,o,L/2,-L/2,W,clear,hood,false,col);
}
function lorry(add,o,mil){
  const L=mil?6.9:8.4,W=2.45,R=.5,col=o.age(mil?o.pick(ARMY):o.pick(o.T.paint)),cab=mil?1.6:2.2;
  add('box',0,0,.5,L-.2,1.0,.35,TRIM);
  if(mil){add(o.lv>1?'taper':'box',L/2-.7,0,.85,1.4,W*.5,.75,col);for(const s of[-1,1])add('bevel',L/2-.8,s*(W/2-.25),.55,1.3,.5,.45,col);add('box',L/2-1.4-cab/2,0,.85,cab,W*.95,1.0,col);add('box',L/2-1.4-cab/2,0,1.85,cab+.02,W*.95+.02,.5,GLASS);add('box',L/2-1.4-cab/2,0,2.35,cab+.08,W*.97,.12,col)}
  else{add('box',L/2-cab/2,0,.6,cab,W,2.35,col);add('box',L/2+.005,0,1.8,.03,W-.2,.95,GLASS);add('box',L/2-cab/2-.1,0,1.85,1.2,W+.02,.75,GLASS)}
  const bedL=L-(mil?3.1:cab+.3),bx=-L/2+bedL/2+.1;
  if(mil){add('box',bx,0,1.05,bedL,W,.5,col);add(o.lv>1?'bevel':'box',bx,0,1.55,bedL,W,1.5,o.age(o.pick(['#5d5b42','#6b6448','#4e5038'])))}
  else add('box',bx,0,1.0,bedL,W+.05,2.6,o.age(o.pick(['#dcdcd8','#c9ccce','#a83a2c','#2d4c7c','#e2e2de'])));
  wheels(add,o,[L/2-(mil?.85:1.3)],W,R,.3);wheels(add,o,mil?[-L/2+1.3,-L/2+2.5]:[-L/2+1.9,-L/2+3.2],W,R,.45);
  ends(add,o,L/2,-L/2,W,.45,.9,false,col);
}
function truck(add,o){   // an older flatbed with a separate bonnet and wings
  const L=6.8,W=2.35,R=.48,col=o.age(o.pick(['#3f5d78','#5e693b','#6d6f6a','#7a2b2b','#40506a','#7d9fb4'])),wood=o.age(WOOD);
  add('box',0,0,.55,L-.3,.9,.3,TRIM);
  add(o.lv>1?'taper':'box',L/2-.75,0,.85,1.5,W*.5,.75,col);
  for(const s of[-1,1])add('bevel',L/2-.85,s*(W/2-.25),.55,1.35,.5,.45,col);
  add('box',L/2+.01,0,.95,.04,W*.42,.55,TRIM);
  add('box',1.15,0,.85,1.5,W*.95,1.0,col);add('box',1.15,0,1.85,1.52,W*.95+.02,.55,GLASS);add('box',1.15,0,2.4,1.6,W*.97,.12,col);
  add('box',-1.55,0,1.05,3.6,W,.12,wood);
  for(const s of[-1,1])add('box',-1.55,s*(W/2-.04),1.17,3.6,.08,.55,wood);
  add('box',-3.32,0,1.17,.08,W,.55,wood);if(o.lv>1)add('box',.25,0,1.17,.08,W,.7,wood);
  wheels(add,o,[L/2-.85],W,R,.3);wheels(add,o,[-L/2+1.3],W,R,.45);
  if(o.lv>1)for(const s of[-1,1])add('box',L/2-.25,s*(W/2-.25),1.02,.06,.18,.16,LIGHT);
}
const ASSETS={
  hatch:(add,o)=>car(add,o,{L:4.05,W:1.76,H:1.48,wb:2.55,wo:.05,R:.31,cab:2.7,cx:-.55,body:.66}),
  saloon:(add,o)=>car(add,o,{L:4.65,W:1.8,H:1.45,wb:2.75,R:.32,cab:2.55,cx:-.18,body:.68}),
  estate:(add,o)=>car(add,o,{L:4.75,W:1.8,H:1.5,wb:2.8,wo:-.05,R:.32,cab:3.3,cx:-.6,body:.68,rails:true}),
  old:(add,o)=>car(add,o,{L:4.1,W:1.62,H:1.42,wb:2.42,R:.3,cab:2.3,cx:-.12,body:.64,box:true,old:true}),
  suv:(add,o)=>car(add,o,{L:4.55,W:1.88,H:1.72,wb:2.7,R:.37,cab:3.05,cx:-.45,body:.8,clear:.3,rails:true,tyre:.24}),
  uaz:(add,o)=>{car(add,o,{L:4.0,W:1.78,H:1.98,wb:2.4,R:.38,cab:3.2,cx:-.35,body:.82,clear:.34,box:true,old:true,tyre:.24});if(o.lv>1)add('wheel',-2.1,0,.45,.76,.24,.76,TYRE,HALF)},
  pickup:(add,o)=>{const W=1.86,R=.37,clear=.3,body=.72,top=clear+body,col=o.age(o.pick(o.T.paint));
    add(o.lv>1?'bevel':'box',.95,0,clear,3.4,W,body,col);
    add('cab',.25,0,top-.03,2.0,W*.9,1.82-top+.03,GLASS);if(o.lv>1)add('box',.25-.16,0,1.785,1.2,W*.78,.06,col);
    add('box',-1.7,0,clear+.1,1.9,W,.12,TRIM);for(const s of[-1,1])add('box',-1.7,s*(W/2-.04),clear+.1,1.9,.08,body-.1,col);add('box',-2.61,0,clear+.1,.08,W,body-.1,col);
    wheels(add,o,[1.6,-1.55],W,R,.24);ends(add,o,2.65,-2.65,W,clear,body,false,col)},
  van:(add,o)=>boxy(add,o,{L:5.0,W:1.96,H:2.25,R:.33}),
  minibus:(add,o)=>boxy(add,o,{L:5.3,W:1.96,H:2.3,R:.34,band:o.T.matatu?2:1}),
  bus:(add,o)=>{const L=11.6,W=2.5,H=3.05,R=.5,clear=.32,[c1,c2]=(o.T.bus||[['#e7e3d6','#2c5d9e'],['#d9d9d4','#c8352b'],['#2c5d9e','#e7e3d6']])[o.v%3],col=o.age(c1);
    add('box',0,0,clear,L,W,H-clear-.12,col);add(o.lv>1?'bevel':'box',0,0,H-.22,L-.1,W-.02,.22,col);
    add('box',.2,0,clear+.95,L-1.2,W+.02,1.35,GLASS);add('box',L/2+.005,0,clear+.9,.03,W-.16,1.55,GLASS);
    if(o.lv>1){add('box',0,0,clear+.55,L+.01,W+.015,.18,o.age(c2));add('box',L/2+.01,0,H-.5,.03,W-.5,.25,'#1d1f20');add('box',-L/2-.005,0,clear+1.3,.02,W-.4,.9,GLASS);
      for(const x of[L/2-1.3,.6])add('box',x,W/2+.012,clear+.05,1.1,.02,2.2,GLASS)}
    wheels(add,o,[L/2-2.6],W,R,.3);wheels(add,o,[-L/2+3],W,R,.5);ends(add,o,L/2,-L/2,W,clear,.6,false,col)},
  schoolbus:(add,o)=>{const L=10.5,W=2.45,H=3.1,R=.5,clear=.35,col=o.age('#e0a41b');
    add('box',-.8,0,clear,L-1.6,W,H-clear,col);add(o.lv>1?'bevel':'box',L/2-.8,0,clear,1.6,W*.85,1.05,col);
    add('box',-.8,0,clear+1.25,L-2.4,W+.02,.85,GLASS);add('box',L/2-1.595,0,clear+1.15,.03,W-.2,1.1,GLASS);
    if(o.lv>1)for(const z of[clear+.75,clear+1.05])add('box',-.8,0,z,L-1.6,W+.015,.07,TRIM);
    wheels(add,o,[L/2-1.1],W,R,.3);wheels(add,o,[-L/2+2.6],W,R,.5);ends(add,o,L/2,-L/2,W,clear,1.05,true,col)},
  lorry:(add,o)=>lorry(add,o,false),
  mtruck:(add,o)=>lorry(add,o,true),
  truck,
  tractor:(add,o)=>{const col=o.age(o.pick(o.T.tractor||['#a6281f','#2f6b33','#2a4f8a','#c4601d'])),rim=o.pick(['#c9a227','#e6e3da','#b8261c']);
    for(const s of[-1,1]){add('wheel',-.9,s*.92,0,1.56,.44,1.56,TYRE);add('wheel',1.2,s*.72,0,.9,.26,.9,TYRE);
      if(o.lv>1){add('wheel',-.9,s*.935,.36,.84,.44,.84,rim);add('wheel',1.2,s*.735,.2,.5,.26,.5,rim)}
      add('bevel',-.9,s*.92,1.56,1.5,.5,.12,col)}
    add('box',.55,0,.55,2.3,.62,.35,TRIM);add(o.lv>1?'bevel':'box',.75,0,.8,1.8,.68,.72,col);
    add('box',-.85,0,.9,1.3,1.1,.66,col);add('box',-.85,0,1.56,1.25,1.15,1.14,GLASS);add('box',-.85,0,2.7,1.4,1.3,.1,col);
    add('cyl',1.35,.22,1.5,.1,.1,1.2,TRIM);if(o.lv>2)add('box',1.66,0,.85,.06,.5,.55,TRIM)},
  moto:(add,o)=>{const col=o.age(o.pick(['#8e1c17','#1f2124','#2c4d7c','#c4601d','#d8d0b8']));
    for(const x of[.68,-.68]){add('wheel',x,0,0,.6,.11,.6,TYRE);if(o.lv>1)add('wheel',x,0,.1,.4,.115,.4,'#8c8f91')}
    add('box',0,0,.38,1.0,.26,.32,TRIM);add(o.lv>1?'bevel':'box',.18,0,.7,.55,.32,.22,col);add('box',-.35,0,.74,.65,.28,.1,'#1f1f1f');
    add('box',.62,0,.35,.06,.1,.72,STEEL);add('rod',.6,0,1.04,.68,.035,.035,TRIM,HALF);if(o.lv>1)add('box',.72,0,.92,.06,.14,.12,LIGHT)},
  scooter:(add,o)=>{const col=o.age(o.pick(['#e8e8e5','#c13a2b','#7fa8c2','#d8c28b','#5a6e52','#1f2124']));
    for(const x of[.62,-.6]){add('wheel',x,0,0,.44,.1,.44,TYRE);if(o.lv>1)add('wheel',x,0,.08,.28,.105,.28,'#8c8f91')}
    add('box',.05,0,.22,.8,.3,.1,col);add(o.lv>1?'bevel':'box',-.38,0,.3,.7,.4,.42,col);add('box',-.38,0,.72,.6,.3,.08,'#1f1f1f');
    add('box',.45,0,.25,.1,.42,.65,col);add('box',.52,0,.5,.06,.08,.55,STEEL);add('rod',.52,0,1.02,.62,.035,.035,TRIM,HALF)},
  cart:(add,o)=>{const D=o.pick(['#6f655b','#8a7d6e','#5b524a']),wood=o.age(WOOD);
    add('box',-.3,0,.75,1.9,1.25,.1,wood);for(const s of[-1,1]){add('box',-.3,s*.6,.85,1.9,.06,.3,DARKWOOD);add('wheel',-.3,s*.72,0,1.1,.08,1.1,DARKWOOD);add('rod',1.2,s*.38,.8,1.5,.06,.06,DARKWOOD)}
    add('box',-1.22,0,.85,.06,1.25,.3,DARKWOOD);
    add('box',2.35,0,.72,.95,.36,.42,D);for(const x of[1.98,2.72])for(const s of[-1,1])add('box',x,s*.12,0,.1,.08,.74,D);
    add('box',2.92,0,.95,.3,.2,.42,D);add('box',3.15,0,1.2,.5,.2,.22,D);if(o.lv>1){for(const s of[-1,1])add('box',2.98,s*.06,1.42,.06,.04,.18,D);add('box',1.86,0,.72,.05,.04,.4,D)}},
  jeep:(add,o)=>{const L=3.7,W=1.7,R=.38,clear=.38,body=.62,col=o.age(o.pick(ARMY)),top=clear+body;
    add(o.lv>1?'bevel':'box',0,0,clear,L,W,body,col);add('box',.25,0,top,.06,W-.08,.46,GLASS);add('box',.25,0,top+.46,.08,W-.04,.05,col);
    if(o.v%2)add('box',-.6,0,top,1.6,W-.04,.85,o.age(o.pick(['#5d5b42','#6b6448'])));else add('box',-.4,0,top-.2,1.1,W-.3,.42,TRIM);
    add('wheel',-L/2-.12,0,clear+.05,R*2,.24,R*2,TYRE,HALF);wheels(add,o,[1.15,-1.15],W,R,.26);ends(add,o,L/2,-L/2,W,clear,body,false,col)},
  wreck:(add,o)=>{const list=o.T.wreck||['saloon'],base=ASSETS[list[o.v%list.length]],burnt=o.v<2,lost=new Map();
    const gone=key=>{if(!lost.has(key))lost.set(key,burnt||o.r()<.5);return lost.get(key)};
    const tone=burnt?'#3a332e':'#6b4a35',sink=burnt?.14:.06;
    const wa=(shape,x,y,z,l,d,h,c,yaw=0)=>{
      if(shape==='wheel'){const key=Math.round(x*10)+'_'+Math.round(y*10);if(gone(key)){if(burnt&&z===0)add('wheel',x,y,0,l*.62,d*.8,h*.62,'#3d3833',yaw);return}add(shape,x,y,z,l,d,h,c,yaw);return}
      const colour=c===GLASS?'#1b1918':c===TYRE?TYRE:mix(c,tone,burnt?.82:.55);
      add(shape,x,y,Math.max(0,z-sink),l,d,shape==='cab'?h*.86:h,colour,yaw)};
    base(wa,o)},
  /* ---- lamps: +x points over the road ---- */
  lamp_arm:(add,o)=>{const c='#7d8285';add('cyl',0,0,0,.28,.28,.5,c);add('cyl',0,0,0,.15,.15,7.2,c);add('rod',.85,0,6.95,1.75,.08,.08,c);add(o.lv>1?'bevel':'box',1.75,0,6.82,.68,.3,.16,c);if(o.lv>1)add('box',1.78,0,6.8,.5,.2,.025,LIGHT)},
  lamp_concrete:(add,o)=>{const c='#6c7072';add('taper',0,0,0,.26,.3,8.8,CONCRETE);add('rod',.8,0,8.45,1.6,.09,.09,c);add(o.lv>1?'bevel':'box',1.65,0,8.3,.75,.32,.18,c);if(o.lv>1)add('box',1.68,0,8.28,.55,.22,.025,LIGHT);if(o.lv>2)add('rod',.4,0,8.0,.8,.06,.06,c)},
  lamp_ornate:(add,o)=>{const c='#263029';add('cyl',0,0,0,.36,.36,.75,c);add('cyl',0,0,.75,.13,.13,2.9,c);if(o.lv>1)add('cyl',0,0,3.55,.22,.22,.08,c);add('box',0,0,3.63,.34,.34,.46,'#e6d9a6');add('cone',0,0,4.09,.52,.52,.26,c);
    if(o.lv>2){add('ball',0,0,4.33,.1,.1,.12,c);for(const s of[-1,1])add('box',0,s*.17,3.63,.04,.02,.46,c)}},
  lamp_cobra:(add,o)=>{const c='#8a8d8f';add('cyl',0,0,0,.5,.5,.3,CONCRETE);add('cyl',0,0,.3,.22,.22,8.4,c);add('rod',1.35,0,8.35,2.7,.09,.09,c);add(o.lv>1?'bevel':'box',2.75,0,8.2,.85,.38,.2,c);if(o.lv>1)add('box',2.8,0,8.18,.6,.26,.025,LIGHT)},
  lamp_steel:(add,o)=>{const c='#8f918c';add('cyl',0,0,0,.17,.17,7.6,c);add('rod',.55,0,7.45,1.1,.07,.07,c);add('box',1.15,0,7.32,.55,.26,.14,'#5d6163');if(o.lv>1)add('box',1.17,0,7.3,.42,.18,.025,LIGHT)},
  lamp_wood:(add,o)=>{add('cyl',0,0,0,.22,.22,7.4,DARKWOOD);add('rod',.5,0,6.7,1.0,.06,.06,IRON);add('cone',1.0,0,6.42,.42,.42,.2,'#4f5456');if(o.lv>1)add('ball',1.0,0,6.32,.16,.16,.14,'#efe4bd')},
  lamp_flood:(add,o)=>{const c='#808487';add('cyl',0,0,0,.4,.4,.4,CONCRETE);add('cyl',0,0,.4,.2,.2,9.6,c);add('rod',0,0,9.75,1.7,.08,.08,c,HALF);
    for(const s of[-1,0,1]){if(o.lv<2&&s===0)continue;add('box',.22,s*.6,9.35,.32,.42,.36,'#3a3c3e');if(o.lv>1)add('box',.39,s*.6,9.4,.02,.34,.26,LIGHT)}},
  lamp_park:(add,o)=>{const c='#263029';add('cyl',0,0,0,.12,.12,3.4,c);add('ball',0,0,3.3,.42,.42,.46,'#efe7cc');if(o.lv>1)add('cyl',0,0,3.66,.2,.2,.05,c)},
  /* ---- benches: +x faces the road, the seat runs along y ---- */
  bench_wood:(add,o)=>{const L=1.8,w=o.age(o.T.slats||'#8a6845',.5),f=o.T.frame||IRON;
    if(o.lv<2){add('box',0,0,.4,.42,L,.06,w);add('box',-.2,0,.55,.05,L,.38,w);for(const s of[-1,1])add('box',-.02,s*.75,0,.45,.07,.42,f);return}
    for(const x of[.13,0,-.13])add('box',x,0,.42,.11,L,.035,w);for(const z of[.58,.74])add('box',-.24,0,z,.035,L,.11,w);
    for(const s of[-1,1]){add('box',0,s*.76,0,.48,.06,.42,f);add('box',-.24,s*.76,.42,.05,.06,.46,f);if(o.lv>2)add('box',.02,s*.76,.6,.42,.06,.04,f)}},
  bench_concrete:(add,o)=>{for(const s of[-1,1])add('box',0,s*.7,0,.42,.22,.36,CONCRETE);if(o.lv<2){add('box',0,0,.36,.48,1.9,.08,CONCRETE);return}
    for(const x of[.15,0,-.15])add('box',x,0,.36,.13,1.9,.05,o.age('#7a5a3e',.5));if(o.lv>2)for(const s of[-1,1]){add('box',-.2,s*.7,.41,.12,.2,.45,CONCRETE);add('box',-.23,0,.62,.04,1.9,.12,o.age('#7a5a3e',.5))}},
  bench_stone:(add,o)=>{for(const s of[-1,1])add('box',0,s*.6,0,.38,.3,.38,STONE);add('box',0,0,.38,.5,1.7,.11,mix(STONE,'#ffffff',.12));if(o.lv>2)add('box',-.22,0,.49,.08,1.7,.3,STONE)},
  bench_log:(add,o)=>{for(const s of[-1,1])add('cyl',0,s*.6,0,.32,.32,.2,'#5b4430');add('rod',0,0,.15,1.9,.36,.36,'#6b5139',HALF);if(o.lv>1)add('box',0,0,.47,.22,1.9,.03,'#8a6b4b')},
  /* ---- bins ---- */
  wheelie:(add,o)=>{const c=o.age(o.pick(o.T.wheelie||['#2f5d34','#4a4d4f','#2a4d7a','#6b4a2a']),.5);add('box',0,0,.05,.7,.56,.95,c);add('box',-.02,0,1.0,.78,.62,.05,mix(c,'#000000',.25));
    if(o.lv>1){for(const s of[-1,1])add('wheel',-.3,s*.25,0,.2,.06,.2,TYRE);add('rod',-.39,0,.92,.5,.04,.04,mix(c,'#000000',.25),HALF)}},
  postbin:(add,o)=>{const c=o.T.binCol||'#2f3d33';add('cyl',0,0,0,.07,.07,1.05,'#4a4f4c');add('cyl',.2,0,.38,.36,.36,.52,c);if(o.lv>1)add('cyl',.2,0,.9,.38,.38,.05,mix(c,'#000000',.3))},
  urn:(add,o)=>{add('cyl',0,0,0,.32,.32,.22,CONCRETE);add('cyl',0,0,.22,.52,.52,.5,CONCRETE);if(o.lv>1)add('cyl',0,0,.71,.42,.42,.02,'#2b2a28')},
  drum:(add,o)=>{const c=o.age(o.pick(o.T.drums||['#2f4f7a','#8a2d22','#5b6b3a','#3a3a38']),.8);add('cyl',0,0,0,.58,.58,.88,c);if(o.lv>1)add('cyl',0,0,.87,.5,.5,.02,'#1d1b19');if(o.lv>2)for(const z of[.29,.58])add('cyl',0,0,z,.6,.6,.03,mix(c,'#000000',.3))},
  skip:(add,o)=>{const c=o.age(o.pick(['#c9a227','#2f5d34','#a8461f','#3c5a7d']),.8);add('box',0,0,.05,1.8,3.6,1.15,c);if(o.lv>1){add('box',0,0,1.15,1.86,3.66,.06,mix(c,'#000000',.2));add('box',0,0,1.205,1.5,3.3,.01,'#2a2723')}else add('box',0,0,1.195,1.5,3.3,.01,'#2a2723');
    if(o.lv>2)for(const s of[-1,1])add('box',0,s*1.85,.75,.2,.1,.2,mix(c,'#000000',.3))},
  dumpster:(add,o)=>{const c=o.age(o.pick(['#2f5a3a','#2a4a6a','#4a4d4f']),.7);add('box',0,0,.12,1.15,1.9,1.15,c);add('wedge',0,0,1.27,1.2,1.95,.16,'#2b2d2c');if(o.lv>1)for(const x of[-.45,.45])for(const s of[-1,1])add('wheel',x,s*.8,0,.13,.05,.13,TYRE)},
  /* ---- bus stops: +x faces the road, the shelter runs along y ---- */
  stop_glass:(add,o)=>{const f='#5c6164',g='#a7bcc4';for(const x of[-.6,.6])for(const s of[-1,1])add('cyl',x,s*1.75,0,.07,.07,2.35,f);
    add('box',-.62,0,.15,.04,3.5,2.05,g);if(o.lv>1)for(const s of[-1,1])add('box',-.05,s*1.75,.15,1.1,.04,2.05,g);add('box',0,0,2.35,1.55,3.75,.1,f);
    add('box',-.45,0,.45,.32,1.7,.05,'#8a8d8e');for(const s of[-1,1])add('box',-.5,s*.7,0,.06,.06,.45,f);
    if(o.lv>1)add('box',-.6,1.2,.35,.1,1.0,1.75,'#e7ecee');add('cyl',1.3,1.6,0,.06,.06,2.7,f);add('box',1.3,1.6,2.25,.03,.5,.42,o.T.stopSign||'#2c5d9e')},
  stop_concrete:(add,o)=>{add('box',-.7,0,0,.2,4.4,2.4,CONCRETE);for(const s of[-1,1])add('box',-.1,s*2.1,0,1.2,.2,2.4,CONCRETE);add('box',-.1,0,2.4,2.0,4.8,.18,CONCRETE);
    if(o.lv>1){add('box',-.59,0,.7,.02,3.0,1.3,o.pick(['#3f7a9b','#c46a2d','#5a8a4a']));for(const s of[-1,1])add('box',-.4,s*.9,0,.3,.2,.42,CONCRETE)}
    add('box',-.4,0,.42,.4,3,.07,o.age('#7a5a3e',.5));add('cyl',1.2,2.2,0,.06,.06,2.6,STEEL);add('box',1.2,2.2,2.2,.03,.4,.4,'#d9c43a')},
  stop_rural:(add,o)=>{add('box',-.7,0,0,.12,3.0,2.0,DARKWOOD);for(const s of[-1,1])add('box',-.1,s*1.45,0,1.1,.1,1.9,DARKWOOD);add('wedge',-.1,0,1.95,1.6,3.3,.35,o.pick(['#7a7d7a','#8a4a32','#5a6a5a']));
    add('box',-.45,0,.45,.35,2.6,.05,WOOD);if(o.lv>1)for(const s of[-1,1])add('box',-.45,s*1.1,0,.3,.06,.45,DARKWOOD);add('cyl',1.1,1.5,0,.07,.07,2.5,STEEL);add('box',1.1,1.5,2.1,.03,.4,.3,'#d4c14a')},
  stop_pole:(add,o)=>{add('cyl',.6,0,0,.07,.07,2.6,STEEL);add('box',.6,0,2.2,.03,.45,.35,o.T.stopSign||'#2c5d9e');if(o.lv>1){add('box',-.2,0,.42,.42,1.6,.06,WOOD);for(const s of[-1,1])add('box',-.2,s*.65,0,.38,.06,.42,IRON)}},
  /* ---- signs and street furniture: plates face along the road ---- */
  sign:(add,o)=>{const kind=o.v%4;add('cyl',0,0,0,.07,.07,kind===3?2.9:2.4,STEEL);
    if(kind===0){add('wheel',0,0,2.0,.62,.03,.62,'#b5241d');add('wheel',0,0,2.07,.48,.04,.48,'#eeeeea')}
    else if(kind===1){add('tri',0,0,2.0,.72,.03,.64,'#b5241d');add('tri',0,0,2.07,.5,.04,.44,'#eeeeea')}
    else if(kind===2){add('box',0,0,1.95,.62,.03,.62,o.T.signCol||'#2c5d9e');if(o.lv>1)add('box',0,0,2.1,.3,.04,.3,'#eeeeea')}
    else{const c=o.T.nameCol||'#f2f2ee';add('box',0,0,2.55,.95,.03,.22,c);add('box',0,0,2.77,.03,.95,.22,c)}},
  bollards:(add,o)=>{const c=o.T.bollard||'#2a2b2b',n=3+o.v%3;for(let k=0;k<n;k++){const y=(k-(n-1)/2)*1.5;add('cyl',0,y,0,.18,.18,.9,c);if(o.lv>1)add('dome',0,y,.9,.19,.19,.08,c);if(o.lv>2)add('cyl',0,y,.7,.19,.19,.06,'#e2e2da')}},
  hydrant:(add,o)=>{const c=o.T.hydrant||'#b3261e';add('cyl',0,0,0,.36,.36,.06,c);add('cyl',0,0,.06,.27,.27,.6,c);add('dome',0,0,.66,.3,.3,.16,c);if(o.lv>1){add('rod',0,0,.38,.44,.1,.1,c);add('rod',0,0,.38,.44,.1,.1,c,HALF)}},
  postbox:(add,o)=>{const c=o.T.postCol||'#e2b417';add('cyl',0,0,0,.08,.08,.95,'#4a4f4c');add(o.lv>1?'bevel':'box',.1,0,.92,.38,.46,.5,c);if(o.lv>2)add('box',.3,0,1.25,.02,.22,.03,'#141414')},
  usbox:(add,o)=>{add('box',0,0,.12,.55,.5,.85,'#2a4d8f');add('rod',0,0,.72,.55,.5,.5,'#2a4d8f');if(o.lv>1)for(const x of[-.22,.22])for(const s of[-1,1])add('box',x,s*.2,0,.05,.05,.12,TRIM)},
  mailbox:(add,o)=>{add('box',0,0,0,.1,.1,1.05,WOOD);add('rod',.05,0,1.0,.5,.22,.24,o.pick(['#8b8f91','#2b2d2e','#e8e8e4']));if(o.lv>1)add('box',0,.12,1.12,.05,.02,.2,'#b8261c')},
  /* ---- utility poles: +x points at the road, wires run along y ---- */
  pole_wood:(add,o)=>{add('cyl',0,0,0,.27,.27,8.6,DARKWOOD);add('box',0,0,7.95,1.9,.12,.1,DARKWOOD);if(o.lv>1)for(const x of[-.8,.8])add('cyl',x,0,8.05,.07,.07,.16,'#c9cdc8');
    if(o.lv>2&&o.v===0)add('cyl',.25,0,6.3,.55,.55,.9,'#8f9496');o.wires=[[-.8,8.2],[.8,8.2],[.15,6.9]]},
  pole_concrete:(add,o)=>{add('taper',0,0,0,.26,.3,9.2,CONCRETE);add('box',0,0,8.5,1.7,.1,.1,'#55595b');if(o.lv>1)for(const x of[-.7,.7])add('cyl',x,0,8.6,.08,.08,.18,'#c9cdc8');o.wires=[[-.7,8.78],[.7,8.78]]},
  /* ---- clutter: small groups that stand against walls ---- */
  crates:(add,o)=>{const r=o.r,n=2+o.v%3;for(let k=0;k<n;k++){const s=.7+r()*.4,h=.55+r()*.35,c=mix(o.age(o.T.crate||'#8a6a45'),'#3b2d20',r()*.25),y=(k-(n-1)/2)*1.2;add('box',0,y,0,s,s,h,c);if(o.lv>1)add('box',0,y,h-.06,s+.02,s+.02,.06,mix(c,'#000000',.2));if(r()<.5&&k<n-1)add('box',(r()-.5)*.1,y,h,s*.8,s*.8,h*.8,mix(c,'#000000',.1))}},
  pallets:(add,o)=>{const n=1+o.v*2+((o.r()*2)|0),c=o.age('#a08765');for(let k=0;k<n;k++){const z=k*.145;if(o.lv>1){for(const y of[-.35,0,.35])add('box',0,y,z,1.2,.1,.1,mix(c,'#000000',.15));add('box',0,0,z+.1,1.2,.8,.025,c)}else add('box',0,0,z,1.2,.8,.125,c)}},
  barrels:(add,o)=>{const r=o.r,n=2+o.v,cols=o.T.drums||['#2f4f7a','#8a2d22','#5b6b3a','#7a5a3a'];
    for(let k=0;k<n;k++){const a=k*2.4+r(),d=k?.66+r()*.15:0,x=Math.cos(a)*d,y=Math.sin(a)*d,c=o.age(cols[(k+o.v)%cols.length],.9);add('cyl',x,y,0,.58,.58,.88,c);if(o.lv>1)add('cyl',x,y,.87,.5,.5,.02,mix(c,'#000000',.4))}
    if(o.v===3)add('rod',-.3,1.3,0,.88,.58,.58,o.age(cols[0],.9),r()*3)},
  tyres:(add,o)=>{const r=o.r,stacks=1+o.v%3;for(let k=0;k<stacks;k++){const x=(r()-.5)*.3,y=(k-(stacks-1)/2)*.75,h=2+((r()*4)|0);for(let j=0;j<h;j++)add('cyl',x+(r()-.5)*.06,y,j*.21,.66,.66,.2,TYRE);if(o.lv>1)add('cyl',x,y,h*.21,.34,.34,.006,'#0b0b0b')}},
  firewood:(add,o)=>{const L=1.6+o.v*.4;if(o.lv<2){add('box',0,0,0,.45,L,.8,'#7a5c3e');return}
    for(let row=0;row<4;row++)for(let k=0;k<5-row;k++)add('rod',(k-(4-row)/2)*.19,0,row*.165,L,.19,.19,mix('#7a5c3e','#a07a52',o.r()*.6),HALF)},
  sacks:(add,o)=>{const c=o.T.sack||'#bba882',n=3+o.v;let k=0;for(let row=0;k<n&&row<3;row++)for(let j=0;j<3-row&&k<n;j++,k++)add('bevel',(row%2)*.05,(j-(2-row)/2)*.48,row*.24,.72,.46,.26,mix(c,'#7d6c50',o.r()*.4))},
  jerrycans:(add,o)=>{const n=3+o.v*2,cols=['#4b5132','#6a2a22','#7d6c46'];for(let k=0;k<n;k++){const c=cols[(o.v+(k%3===0?1:0))%3],y=(k-(n-1)/2)*.2;add('box',0,y,0,.35,.17,.47,c);if(o.lv>1)add('box',0,y,.47,.12,.04,.04,c)}},
  hay:(add,o)=>{const c=o.age('#b9a35c',.5);if(o.v%2){for(let k=0;k<1+(o.v>>1);k++)add('rod',0,(k-(o.v>>1)/2)*1.5,0,1.2,1.4,1.4,mix(c,'#9a8445',o.r()*.4))}
    else for(let z=0;z<2+(o.v>>1);z++)for(let k=0;k<3-z;k++)add('box',0,(k-(2-z)/2)*1.02,z*.4,.5,1.0,.4,mix(c,'#9a8445',o.r()*.4))},
  planter:(add,o)=>{add('box',0,0,0,.8,.8,.5,o.T.planter||'#a85d3c');if(o.lv>1)add('box',0,0,.48,.72,.72,.04,'#4a3a2a');add('ball',0,0,.45,.9,.9,.95,mix('#3f6b2e','#2f4f22',o.r()))},
  sandbags:(add,o)=>{const c=o.age('#b3a47c',.6),len=2.4+o.v*.6;if(o.lv<2){add('bevel',0,0,0,.65,len,.6,c);return}const n=Math.round(len/.6);
    for(let row=0;row<3;row++)for(let k=0;k<n-(row&1);k++)add('bevel',0,(k-(n-1-(row&1))/2)*.6,row*.18,.4,.6,.19,mix(c,'#8a7b58',o.r()*.4))},
  jersey:(add,o)=>{const n=1+o.v%3;for(let k=0;k<n;k++)add('taper',0,(k-(n-1)/2)*3.05,0,3.0,.6,.82,o.age(CONCRETE,.6),HALF)},
  ammo:(add,o)=>{const c='#4d5131';for(let k=0;k<3+o.v;k++){const z=(k%3)*.2,y=(Math.floor(k/3)-.5)*.35;add('box',0,y,z,.75,.3,.2,c);if(o.lv>1)add('box',0,y,z+.2,.12,.31,.01,'#2a2c1d')}},
  tank:(add,o)=>{for(const x of[-.5,.5])for(const s of[-1,1])add('box',x,s*.5,0,.1,.1,1.2,IRON);add('box',0,0,1.2,1.3,1.3,.08,IRON);add('cyl',0,0,1.28,1.2,1.2,1.4,o.pick(['#2b2c2d','#2d4c7c','#c9c4b5']));if(o.lv>1)add('cyl',0,0,2.68,.35,.35,.08,'#1f1f1f')},
  gas:(add,o)=>{for(let k=0;k<3+o.v;k++){const a=k*2.1,d=k?.36:0,c=o.age(o.pick(['#3a5f8f','#c4601d','#8f9496']),.7);add('cyl',Math.cos(a)*d,Math.sin(a)*d,0,.3,.3,.75,c);if(o.lv>1)add('dome',Math.cos(a)*d,Math.sin(a)*d,.75,.3,.3,.12,c)}},
  /* ---- market stalls: +x faces the road ---- */
  stall_awning:(add,o)=>{const a=o.pick(o.T.awning||['#b23a2e','#2f6b33','#2c5d9e','#c4601d']),b='#efe9dc';
    add('box',.1,0,.78,.9,2.4,.08,WOOD);for(const x of[-.3,.5])for(const s of[-1,1])add('box',x,s*1.12,0,.06,.06,.78,DARKWOOD);
    for(const x of[-.45,.65])for(const s of[-1,1])add('cyl',x,s*1.2,0,.05,.05,2.15,'#55595b');
    if(o.lv<2)add('wedge',.1,0,2.15,1.4,2.6,.28,a);else for(let k=0;k<5;k++)add('wedge',.1,(k-2)*.52,2.15,1.4,.52,.28,k%2?b:a);
    goods(add,o,.86)},
  stall_umbrella:(add,o)=>{add('box',.1,0,.75,.85,1.8,.07,WOOD);for(const x of[-.25,.45])for(const s of[-1,1])add('box',x,s*.8,0,.06,.06,.75,DARKWOOD);
    add('cyl',-.2,0,0,.05,.05,2.45,'#d8d8d2');add('cone',-.2,0,2.05,2.8,2.8,.55,o.pick(['#e8e3d6','#c8352b','#2c5d9e','#2f7a3e','#e0a41b']));goods(add,o,.82)},
  stall_cloth:(add,o)=>{for(const x of[-.7,.7])for(const s of[-1,1])add('cyl',x,s*1.3,0,.06,.06,2.0,DARKWOOD);add('tri',0,0,2.0,1.7,2.8,.55,o.age(o.pick(['#9b3b2a','#2d4c7c','#c4782a','#6b4a3a','#3f6b4a']),.6));
    add('box',.1,0,.6,1.0,2.2,.08,WOOD);for(const s of[-1,1])add('box',.1,s*1.0,0,.9,.06,.6,DARKWOOD);if(o.lv>1)for(let k=0;k<3;k++)add('bevel',.6+.25,(k-1)*.7,0,.45,.45,.35,mix('#c2ae84','#8a7756',o.r()*.5));goods(add,o,.68)},
  kiosk:(add,o)=>{const c=o.age(o.pick(['#4f7c99','#b9b2a0','#6b8f5a','#c9a24a']),.6);add('box',0,0,0,1.8,2.4,1.0,c);add('box',0,0,1.0,1.82,2.42,.95,GLASS);add('box',0,0,1.95,1.8,2.4,.35,c);add('box',0,0,2.3,2.0,2.6,.12,'#55595b');if(o.lv>1)add('box',.92,0,2.42,.04,2.2,.38,o.pick(['#d9c43a','#c8352b','#e7e3d6']))},
};
function goods(add,o,z){const g=o.T.goods||['#a8322a','#5b7f2a','#d4842a','#d6b544','#7a3a6a'],n=o.lv>1?6:2;for(let k=0;k<n;k++)add('box',k%2?.32:-.1,((k>>1)-(n>2?1:0))*.62,z,.38,.55,.14,g[(k+o.v)%g.length])}
const VEHICLES=new Set(['hatch','saloon','estate','old','suv','uaz','pickup','van','minibus','bus','schoolbus','lorry','mtruck','truck','tractor','moto','scooter','cart','jeep','wreck']);

/* ---- themes: what each kind of place has ---- */
const THEMES={
  europe:{label:'Modern European town',paint:P_MODERN,cars:{hatch:5,saloon:3,estate:3,suv:2,van:1},big:{van:3,bus:2,lorry:2},lamp:'lamp_arm',both:true,park:'lamp_park',bench:'bench_wood',bins:['postbin','wheelie'],stop:'stop_glass',signs:true,bollard:'#2a2b2b',post:'postbox',postCol:'#e2b417',clutter:['pallets','crates','planter','skip'],stall:'stall_awning',wreck:['saloon','hatch']},
  oldtown:{label:'European old town',paint:P_OLD.slice(0,4).concat(P_MODERN.slice(0,5)),cars:{hatch:6,old:2,saloon:2,scooter:2},big:{van:3,minibus:1},lamp:'lamp_ornate',park:'lamp_ornate',bench:'bench_wood',slats:'#6b4a32',bins:['postbin'],stop:'stop_glass',signs:true,bollard:'#263029',post:'postbox',postCol:'#e2b417',clutter:['planter','crates','barrels'],stall:'stall_awning',wreck:['hatch','old']},
  village:{label:'European village',paint:P_MODERN.concat(P_OLD.slice(0,4)),cars:{hatch:3,estate:3,old:2,saloon:1,pickup:1},big:{tractor:3,van:2,truck:1},lamp:'lamp_wood',bench:'bench_wood',bins:['wheelie','drum'],stop:'stop_rural',pole:'pole_wood',post:'postbox',postCol:'#e2b417',clutter:['firewood','hay','crates','barrels','pallets'],stall:'stall_awning',wreck:['old','estate']},
  italy:{label:'Italian town',paint:P_IT,cars:{hatch:6,saloon:2,scooter:4,van:1},big:{van:2,bus:1,lorry:1},lamp:'lamp_ornate',park:'lamp_ornate',bench:'bench_stone',bins:['postbin'],binCol:'#5a5f5c',stop:'stop_glass',signs:true,bollard:'#6b6f70',post:'postbox',postCol:'#b72a22',clutter:['planter','crates','scooter'],stall:'stall_umbrella',planter:'#b0623e',wreck:['hatch'],bus:[['#e8a033','#e8e3d6'],['#2c5d9e','#e7e3d6'],['#d9d9d4','#c8352b']]},
  soviet:{label:'Soviet town',paint:P_OLD,cars:{old:7,uaz:2,moto:1},big:{bus:3,truck:3,minibus:2},lamp:'lamp_concrete',both:true,park:'lamp_concrete',bench:'bench_concrete',bins:['urn'],stop:'stop_concrete',pole:'pole_concrete',signs:true,bollard:'#a7a397',post:'postbox',postCol:'#2a4d8f',clutter:['barrels','tyres','crates'],stall:'kiosk',wreck:['old','truck'],bus:[['#d8b43a','#c9c2ad'],['#c7462f','#e4dcc4'],['#4f7c99','#d9d4c4']],tractor:['#2a4f8a','#a6281f']},
  sovietrural:{label:'Russian village',paint:P_OLD,cars:{old:4,uaz:3,moto:2},big:{truck:3,tractor:3},lamp:'lamp_wood',bench:'bench_log',bins:['drum'],stop:'stop_rural',pole:'pole_wood',clutter:['firewood','hay','barrels'],stall:'kiosk',wreck:['old','truck','uaz'],tractor:['#2a4f8a','#a6281f']},
  mideast:{label:'Middle Eastern town',paint:P_HOT,cars:{pickup:5,old:4,saloon:2,moto:2},big:{minibus:3,truck:3,cart:2},lamp:'lamp_steel',bench:'bench_stone',bins:['drum'],stop:'stop_pole',stopSign:'#2f6b4a',pole:'pole_concrete',dust:'#b9a585',dusty:1.4,signs:true,bollard:'#bdb6a4',clutter:['sacks','crates','tyres','jerrycans','barrels','tank','gas'],stall:'stall_cloth',wreck:['old','pickup','saloon'],chaos:.25,drums:['#2f4f7a','#8a2d22','#3a3a38','#5b6b3a']},
  africa:{label:'African town or village',paint:P_HOT,cars:{pickup:4,old:3,moto:4},big:{minibus:4,truck:3,cart:2},matatu:true,lamp:'lamp_wood',bench:'bench_log',bins:['drum'],stop:'stop_rural',pole:'pole_wood',dust:'#b07a55',dusty:1.4,clutter:['sacks','tyres','barrels','crates','tank'],stall:'stall_umbrella',stall2:'stall_cloth',wreck:['old','pickup','minibus'],chaos:.25,goods:['#c8352b','#e0a41b','#2f7a3e','#2c5d9e','#d4842a']},
  usa:{label:'American town',paint:P_USA,cars:{saloon:4,suv:5,pickup:4,van:1},big:{schoolbus:1,lorry:3,pickup:2},lamp:'lamp_cobra',park:'lamp_park',bench:'bench_wood',frame:'#2f4a35',slats:'#7a5a3e',bins:['postbin','dumpster'],binCol:'#2f4a35',stop:'stop_glass',pole:'pole_wood',signs:true,signCol:'#2f6b4a',nameCol:'#2f6b4a',hydrant:'#b3261e',post:'usbox',clutter:['pallets','dumpster','barrels'],stall:'stall_awning',wreck:['saloon','pickup']},
  usarural:{label:'American farm town',paint:P_USA,cars:{pickup:6,suv:3,old:2},big:{tractor:3,lorry:2,pickup:2},lamp:'lamp_wood',bench:'bench_wood',bins:['drum'],stop:'stop_pole',pole:'pole_wood',post:'mailbox',clutter:['hay','barrels','pallets','tyres'],stall:'stall_awning',wreck:['pickup','old'],tractor:['#a6281f','#2f6b33']},
  industrial:{label:'Industrial area',paint:P_MODERN,cars:{van:3,pickup:3,saloon:2,hatch:2},big:{lorry:5,truck:2,van:2},lamp:'lamp_flood',bench:'bench_concrete',bins:['drum','skip'],stop:'stop_pole',pole:'pole_concrete',signs:true,bollard:'#c9a227',clutter:['pallets','barrels','crates','tyres','jersey','skip'],stall:'',wreck:['truck','van'],open:true},
  military:{label:'Military',paint:ARMY,cars:{jeep:4,mtruck:3},big:{mtruck:5,jeep:2},lamp:'lamp_flood',bench:'',bins:['drum'],stop:'',pole:'pole_wood',clutter:['sandbags','jerrycans','ammo','barrels','jersey'],stall:'',wreck:['mtruck','jeep'],open:true,crate:'#5a5a3a',drums:['#4b5132','#3a3a38','#5b6b3a']},
};
const CITY_THEME={european:'europe',oldtown:'oldtown',italian:'italy',american:'usa',modern:'europe',soviet:'soviet',mideast:'mideast',industrial:'industrial'};
const STYLE_THEME={valley:'mideast',desert:'mideast',italy:'italy',soviet:'soviet',sovietrural:'sovietrural',europe:'village',town:'europe',farm:'village',africa:'africa',usa:'usa',usarural:'usarural',depot:'industrial'};
const TYPE_THEME={house:'village',cottage:'village',barn:'village',shed:'village',church:'village',block:'europe',garage:'industrial',warehouse:'industrial',
  mudhouse:'mideast',mudtall:'mideast',watch:'mideast',mosque:'mideast',flat:'mideast',tall:'mideast',cityme:'mideast',casa:'italy',palazzo:'italy',villa:'italy',chiesa:'italy',
  apartment:'soviet',highrise:'soviet',culture:'soviet',factory:'soviet',izba:'sovietrural',izbalog:'sovietrural',izbaboard:'sovietrural',logbarn:'sovietrural',hut:'africa',bighut:'africa',tinhouse:'africa',stall:'africa',lodge:'africa',
  suburban:'usa',ranch:'usa',colonial:'usa',diner:'usa',brownstone:'usa',redbarn:'usarural',shophouse:'europe',tenement:'europe',boulevard:'europe',office:'europe',skyscraper:'europe',glasstower:'europe',carpark:'europe',cityhall:'europe'};
const defaults=()=>({theme:'auto',level:2,wear:.3,vehicles:1,parked:.45,traffic:.2,wrecks:0,lamps:.6,benches:.35,bins:.4,stops:.3,signs:.4,poles:.4,clutter:.35,stalls:.15,paths:true,seed:1});

function themeOf(a){
  if(a.theme&&THEMES[a.theme])return a.theme;
  const c=a.owner&&features.cities.find(c=>c.id===a.owner);if(c)return CITY_THEME[c.preset]||'europe';
  const P=a.pts||[],score={},vote=(t,w)=>{if(t&&THEMES[t])score[t]=(score[t]||0)+w};
  for(const c of features.cities){const q=c.pts.reduce((s,p)=>[s[0]+p[0]/c.pts.length,s[1]+p[1]/c.pts.length],[0,0]);if(inPoly(q,P))vote(CITY_THEME[c.preset],40)}
  for(const b of features.buildings)if(inPoly([b.u,b.v],P))vote(TYPE_THEME[b.type]||(b.city?null:'village'),1);
  for(const p of features.paths)if(p.houses&&p.houses.style&&p.pts.some(q=>inPoly(q,P)))vote(STYLE_THEME[p.houses.style],6);
  for(const b of features.bases)if(inPoly([b.u,b.v],P))vote('military',30);
  let best='',most=0;for(const k in score)if(score[k]>most){most=score[k];best=k}
  return best||STYLE_THEME[opt.village&&opt.village.style]||'village';
}

/* ---- one detail, built once and shared by every copy ---- */
const cache=new Map();
const hashStr=t=>{let h=2166136261;for(let k=0;k<t.length;k++)h=Math.imul(h^t.charCodeAt(k),16777619);return h>>>0};
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1).replace(/_(\w)/g,(_,c)=>c.toUpperCase());
function build(theme,asset,v,lv,wear){
  const w=Math.round(clamp(wear,0,1)*10),key=theme+'|'+asset+'|'+v+'|'+lv+'|'+w;let k=cache.get(key);if(k)return k;
  if(cache.size>3000)cache.clear();
  const T=THEMES[theme],r=rng(hashStr(key)),parts=[],dust=T.dust||'#857a68';
  const o={r,lv,v,wear:w/10,T,pick:list=>list[Math.floor(r()*list.length)%list.length],age:(c,f=1)=>mix(c,dust,Math.min(.75,w/10*.45*f*(T.dusty||1)))};
  const add=(shape,x,y,z,len,depth,height,colour,yaw=0)=>parts.push({shape,x,y,z,len,depth,height,colour,yaw});
  ASSETS[asset](add,o);
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,top=0;const low=parts.some(p=>p.z<2.2);
  for(const p of parts){top=Math.max(top,p.z+p.height);if(low&&p.z>=2.2)continue;const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw)),ex=c*p.len/2+s*p.depth/2,ey=s*p.len/2+c*p.depth/2;
    x0=Math.min(x0,p.x-ex);x1=Math.max(x1,p.x+ex);y0=Math.min(y0,p.y-ey);y1=Math.max(y1,p.y+ey)}
  k={key,asset,label:`${cap(theme)}_${cap(asset)}${v}_L${lv}W${w}`,parts,wires:o.wires,vehicle:VEHICLES.has(asset),box:{x:(x0+x1)/2,y:(y0+y1)/2,len:x1-x0,depth:y1-y0},height:top};
  cache.set(key,k);return k;
}

/* ---- laying them out along the roads ---- */
let items=[],stats=new Map();
function lay(out){
  items=[];stats=new Map();const list=features.details||[];if(!list.length)return;
  const m=mapM(),mh=maxH(),water=+$('water').value*mh+.3,zones=[];
  for(const a of list){const c=a.owner&&features.cities.find(c=>c.id===a.owner);if(c)a.pts=c.pts.map(q=>q.slice());if(a.pts&&a.pts.length>=3)zones.push({a,P:a.pts.map(q=>[q[0]*m,q[1]*m])})}
  if(!zones.length)return;
  let bx0=m,by0=m,bx1=0,by1=0;for(const{P}of zones)for(const q of P){bx0=Math.min(bx0,q[0]);by0=Math.min(by0,q[1]);bx1=Math.max(bx1,q[0]);by1=Math.max(by1,q[1])}
  bx0=Math.max(0,bx0-25);by0=Math.max(0,by0-25);bx1=Math.min(m,bx1+25);by1=Math.min(m,by1+25);if(bx1<=bx0||by1<=by0)return;
  // what is on the ground: 1 buildings and walls, 2 roads and paths, 4 water, 8 details already placed
  const cell=Math.max(.8,Math.sqrt((bx1-bx0)*(by1-by0)/5e6)),GW=Math.ceil((bx1-bx0)/cell)+1,GH=Math.ceil((by1-by0)/cell)+1,grid=new Uint8Array(GW*GH);
  const cells=(x,y,len,dep,yaw,fn,t=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw),hx=len/2,hy=dep/2,ex=Math.abs(c)*hx+Math.abs(s)*hy,ey=Math.abs(s)*hx+Math.abs(c)*hy;
    const i0=Math.max(0,Math.floor((x-ex-bx0)/cell)),i1=Math.min(GW-1,Math.floor((x+ex-bx0)/cell)),j0=Math.max(0,Math.floor((y-ey-by0)/cell)),j1=Math.min(GH-1,Math.floor((y+ey-by0)/cell));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const px=bx0+(i+.5)*cell-x,py=by0+(j+.5)*cell-y,u=px*c+py*s,v=-px*s+py*c;if(Math.abs(u)<=hx+t&&Math.abs(v)<=hy+t&&fn(j*GW+i))return true}
    return false};
  const at=(x,y)=>{const i=Math.floor((x-bx0)/cell),j=Math.floor((y-by0)/cell);return i<0||j<0||i>=GW||j>=GH?255:grid[j*GW+i]};
  // obstacles grow by half a cell so thin walls are never missed; roads a little; details not at all
  const mark=(x,y,len,dep,yaw,bit,t=0)=>{cells(x,y,len,dep,yaw,i=>{grid[i]|=bit;return false},t);const i=Math.floor((x-bx0)/cell),j=Math.floor((y-by0)/cell);if(i>=0&&j>=0&&i<GW&&j<GH)grid[j*GW+i]|=bit};
  for(const p of(typeof MESHP!=="undefined"?MESHP.boxes(out):out)){if(p.det||(p.lift||0)>3||p.height+(p.lift||0)<.45)continue;const e=(p.len+p.depth)/2;if(p.x+e<bx0||p.x-e>bx1||p.y+e<by0||p.y-e>by1)continue;mark(p.x,p.y,p.len,p.depth,p.yaw,1,cell*.5)}
  const roads=[];
  for(const p of features.paths){
    if(!p.pts||p.pts.length<2)continue;const dug=isDug(p),half=(p.width||3)/2,S=spline(p.pts,2);
    for(let k=1;k<S.length;k++){const a=S[k-1],b=S[k],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(x<bx0-half-5||x>bx1+half+5||y<by0-half-5||y>by1+half+5)continue;mark(x,y,L+.6,half*2+(dug?2:.2),Math.atan2(b[1]-a[1],b[0]-a[0]),dug?4:2,cell*(dug?.5:.15))}
    if(!dug&&p.kind!=='trench')roads.push({p,S,half})}
  // each road's direction, distance along it and where other roads meet it
  const B=12,hash=new Map(),hk=(x,y)=>Math.floor(x/B)*100003+Math.floor(y/B);
  roads.forEach((R,n)=>R.S.forEach(q=>{const k=hk(q[0],q[1]);let l=hash.get(k);if(!l)hash.set(k,l=[]);l.push(n,q[0],q[1])}));
  roads.forEach((R,n)=>{const S=R.S,N=S.length;R.t=[];R.nm=[];R.s=new Float64Array(N);R.jn=new Uint8Array(N);R.jd=new Float64Array(N).fill(1e9);
    for(let k=0;k<N;k++){const a=S[Math.max(0,k-1)],b=S[Math.min(N-1,k+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,t=[(b[0]-a[0])/l,(b[1]-a[1])/l];R.t.push(t);R.nm.push([-t[1],t[0]]);if(k)R.s[k]=R.s[k-1]+Math.hypot(S[k][0]-S[k-1][0],S[k][1]-S[k-1][1]);
      const q=S[k];if(q[0]<bx0||q[0]>bx1||q[1]<by0||q[1]>by1)continue;
      for(let i=-1;i<=1&&!R.jn[k];i++)for(let j=-1;j<=1&&!R.jn[k];j++){const l2=hash.get(hk(q[0]+i*B,q[1]+j*B));if(!l2)continue;for(let e=0;e<l2.length;e+=3)if(l2[e]!==n&&Math.hypot(l2[e+1]-q[0],l2[e+2]-q[1])<R.half+roads[l2[e]].half+2){R.jn[k]=1;break}}}
    let last=-1e9;for(let k=0;k<N;k++){if(R.jn[k])last=R.s[k];R.jd[k]=R.s[k]-last}
    last=1e9;for(let k=N-1;k>=0;k--){if(R.jn[k])last=R.s[k];R.jd[k]=Math.min(R.jd[k],last-R.s[k])}});
  const ground=(x,y)=>heightAtM(clamp(x,0,m),clamp(y,0,m));
  zones.forEach(({a,P},zi)=>{
    const th=themeOf(a),T=THEMES[th],lv=clamp(Math.round(a.level||2),1,3),wear=a.wear??.3,name=`Detail${zi}_`,most=a.most||8000,why={};let count=0,parts=0;const no=t=>{why[t]=(why[t]||0)+1;return null};
    const emit=(k,x,y,yaw,z,gx,gy)=>{const c=Math.cos(yaw),s=Math.sin(yaw),label=name+k.asset;
      for(const p of k.parts){const ex=Math.cos(p.yaw)*p.len/2,ey=Math.sin(p.yaw)*p.len/2;
        out.push({shape:p.shape,name:label,x:x+p.x*c-p.y*s,y:y+p.x*s+p.y*c,z0:z+gx*(p.x-ex)+gy*(p.y-ey),z1:z+gx*(p.x+ex)+gy*(p.y+ey),len:p.len,depth:p.depth,height:p.height,lift:p.z,yaw:yaw+p.yaw,colour:p.colour,det:1})}
      parts+=k.parts.length;items.push({mesh:k,x,y,z:z*mh,yaw,pitch:k.vehicle?Math.atan(gx*mh)*57.29578:0})};
    // mode 0 keeps off the road, 1 must stand on a road, 2 either
    const put=(asset,v,x,y,yaw,mode=0)=>{
      if(count>=most||!asset||!ASSETS[asset])return no('full');if(x<1||y<1||x>m-1||y>m-1||!inPoly([x,y],P))return no('outside');
      const k=build(th,asset,v,lv,wear),b=k.box,c=Math.cos(yaw),s=Math.sin(yaw),cx=x+b.x*c-b.y*s,cy=y+b.x*s+b.y*c,z=ground(x,y);
      if(z*mh<water)return no('water');
      const mask=mode?13:15;if((at(cx,cy)&mask)||cells(cx,cy,b.len+.3,b.depth+.3,yaw,i=>(grid[i]&mask)!==0))return no('blocked');
      if(mode===1&&!(at(x,y)&2))return no('off road');
      const ax=Math.max(1,b.len/2),ay=Math.max(.6,b.depth/2),gx=(ground(x+c*ax,y+s*ax)-ground(x-c*ax,y-s*ax))/(2*ax),gy=(ground(x-s*ay,y+c*ay)-ground(x+s*ay,y-c*ay))/(2*ay);
      if(Math.hypot(gx,gy)*mh>(k.vehicle?.22:.4))return no('steep');
      mark(cx,cy,b.len,b.depth,yaw,8);emit(k,x,y,yaw,z,gx,gy);count++;return k};
    const wire=(p,hp,q,hq)=>{const len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len<.2)return;out.push({shape:'rod',name:name+'wire',x:(p[0]+q[0])/2,y:(p[1]+q[1])/2,z0:hp/mh,z1:hq/mh,len,depth:.04,height:.04,lift:0,yaw:Math.atan2(q[1]-p[1],q[0]-p[0]),colour:'#1d1e1f',det:2});parts++};
    const wires=(A,B)=>{for(const[wx,wz]of A.k.wires||[]){const pa=[A.x+Math.cos(A.yaw)*wx,A.y+Math.sin(A.yaw)*wx],pb=[B.x+Math.cos(B.yaw)*wx,B.y+Math.sin(B.yaw)*wx],mid=[(pa[0]+pb[0])/2,(pa[1]+pb[1])/2];
      const ha=ground(...pa)*mh+wz,hb=ground(...pb)*mh+wz,hm=(ha+hb)/2-Math.hypot(pb[0]-pa[0],pb[1]-pa[1])*.016;wire(pa,ha,mid,hm);wire(mid,hm,pb,hb)}};
    const pickW=(r,w)=>{let t=0;for(const k in w)t+=w[k];let u=r()*t;for(const k in w){u-=w[k];if(u<=0)return k}return Object.keys(w)[0]};
    const small=T.bins.find(b=>b==='postbin'||b==='urn'||b==='drum'),homeBin=T.bins.find(b=>b==='wheelie'),bigBin=T.bins.find(b=>b==='skip'||b==='dumpster');
    const lerp2=(a2,b2,t)=>a2+(b2-a2)*t;
    if(a.lot){parkLot(a,P,put,out,name,T,pickW,zi);stats.set(a,{theme:th,count,parts,full:count>=most,why});return}
    for(const R of roads){
      const N=R.S.length,inside=new Uint8Array(N);let any=false;for(let k=0;k<N;k++)if(inPoly(R.S[k],P)){inside[k]=1;any=true}if(!any)continue;
      const kind=R.p.kind,road=kind==='road',track=kind==='track',foot=kind==='path';if(foot&&!a.paths)continue;
      const base=hashStr(String(R.p.id||roads.indexOf(R)))+(a.seed||1)*7919+zi*104729,rr=c=>rng(base+c*1013);
      const along=(spacing,jit,r,fn)=>{let next=r()*spacing;for(let k=0;k<N;k++){if(!inside[k]||R.s[k]<next)continue;fn(k);next=R.s[k]+spacing*(1+(r()*2-1)*jit)}};
      const pos=(k,off,side)=>[R.S[k][0]+R.nm[k][0]*off*side,R.S[k][1]+R.nm[k][1]*off*side];
      const face=(k,side)=>Math.atan2(-R.nm[k][1]*side,-R.nm[k][0]*side);
      const dir=(k,side)=>Math.atan2(R.t[k][1],R.t[k][0])+(side<0?Math.PI:0);
      const atS=(k,ds)=>{const want=R.s[k]+ds;let j=k;if(ds>0)while(j<N-1&&R.s[j]<want)j++;else while(j>0&&R.s[j]>want)j--;return j};
      const solidNear=(x,y,d)=>{for(let e=0;e<8;e++){const ang=e/8*TAU;if(at(x+Math.cos(ang)*d,y+Math.sin(ang)*d)&1)return true}return false};
      // utility poles and their wires
      if(T.pole&&a.poles>0&&!foot){const r=rr(1);if(r()<Math.min(1,a.poles*1.6)){const side=r()<.5?1:-1,off=R.half+(road?2.4:1.7);let prev=null;
        along(36,.08,r,k=>{const[x,y]=pos(k,off,side),yaw=face(k,side),kk=put(T.pole,(r()*4)|0,x,y,yaw);if(!kk)return;const here={x,y,yaw,k:kk};if(prev&&Math.hypot(prev.x-x,prev.y-y)<75)wires(prev,here);prev=here})}}
      // street lamps
      if(T.lamp&&a.lamps>0){const r=rr(2),spacing=lerp2(80,24,a.lamps)*(road?1:track?1.4:1.25),two=T.both&&R.half>=4,s0=r()<.5?1:-1;let flip=1;
        along(spacing,.08,r,k=>{const side=two?(flip=-flip):s0,[x,y]=pos(k,R.half+(foot?.55:.8),side);put(foot&&T.park?T.park:T.lamp,0,x,y,face(k,side))})}
      // bus stops, one each way
      if(T.stop&&a.stops>0&&road){const r=rr(3);along(lerp2(1400,260,a.stops),.25,r,k=>{if(R.jd[k]<25)return;for(const side of[1,-1]){const k2=side<0?atS(k,30):k;if(!inside[k2]||R.jd[k2]<20)continue;const[x,y]=pos(k2,R.half+1.9,side);put(T.stop,0,x,y,face(k2,side))}})}
      // signs at junctions, bollards, hydrants and post boxes
      if(a.signs>0&&!foot){const r=rr(4);
        for(let k=1;k<N-1;k++){if(!inside[k])continue;const enter=R.jn[k]&&!R.jn[k-1],leave=R.jn[k]&&!R.jn[k+1];if(!enter&&!leave)continue;
          const side=enter?1:-1,k2=atS(k,enter?-6:6);if(!inside[k2]||R.jn[k2])continue;
          if(T.signs!==false&&!T.open&&r()<a.signs*(T.signs?.6:.3)){const[x,y]=pos(k2,R.half+.6,side);put('sign',r()<.5?1:0,x,y,face(k2,side))}
          if(T.signs&&r()<a.signs*.25){const k3=atS(k,enter?-3:3),[x,y]=pos(k3,R.half+.7,-side);put('sign',3,x,y,face(k3,-side))}
          if(T.bollard&&r()<a.signs*.35){const k3=atS(k,enter?-4:4),[x,y]=pos(k3,R.half+.45,r()<.5?1:-1);put('bollards',(r()*3)|0,x,y,face(k3,1))}}
        if(T.signs)along(lerp2(1400,260,a.signs),.4,r,k=>{if(R.jd[k]<15)return;const[x,y]=pos(k,R.half+.6,1);put('sign',(r()*3)|0,x,y,face(k,1))});
        if(T.hydrant)along(lerp2(450,90,a.signs),.3,r,k=>{const side=r()<.5?1:-1,[x,y]=pos(k,R.half+.6,side);put('hydrant',0,x,y,face(k,side))});
        if(T.post==='mailbox')along(lerp2(160,45,a.signs),.4,r,k=>{const side=r()<.5?1:-1,[x,y]=pos(k,R.half+.8,side),[hx,hy]=pos(k,R.half+12,side);if(solidNear(hx,hy,8))put('mailbox',(r()*3)|0,x,y,face(k,side))});
        else if(T.post)along(lerp2(1600,300,a.signs),.3,r,k=>{const side=r()<.5?1:-1,[x,y]=pos(k,R.half+.7,side);put(T.post,0,x,y,face(k,side))})}
      // benches, with a bin beside some
      if(T.bench&&a.benches>0){const r=rr(5),spacing=lerp2(300,40,a.benches)*(foot?.8:track?1.8:1);
        along(spacing,.35,r,k=>{if(R.jd[k]<8)return;const side=r()<.5?1:-1,[x,y]=pos(k,R.half+(foot?.85:1.55),side),yaw=face(k,side);
          if(put(T.bench,0,x,y,yaw)&&small&&r()<a.bins){const t=R.t[k];put(small,0,x+t[0]*1.5,y+t[1]*1.5,yaw)}})}
      // bins: litter bins by the kerb, wheelie bins outside houses, skips and dumpsters by buildings
      if(a.bins>0&&!foot){const r=rr(6);
        if(small)along(lerp2(380,50,a.bins),.4,r,k=>{if(R.jd[k]<6)return;const side=r()<.5?1:-1,[x,y]=pos(k,R.half+.7,side);put(small,0,x,y,face(k,side))});
        if(homeBin)along(lerp2(240,30,a.bins),.4,r,k=>{const side=r()<.5?1:-1;let house=false;for(let d=R.half+2;d<R.half+18&&!house;d+=1){const[hx,hy]=pos(k,d,side);house=!!(at(hx,hy)&1)}if(!house)return;
          const[x,y]=pos(k,R.half+1.3,side),t=R.t[k],n=1+((r()*3)|0);
          for(let j=0;j<n;j++)put(homeBin,(r()*4)|0,x+t[0]*j*.78,y+t[1]*j*.78,face(k,side))});
        if(bigBin)along(lerp2(700,120,a.bins),.4,r,k=>{const side=r()<.5?1:-1,[x,y]=pos(k,R.half+2.4,side);if(solidNear(x,y,4)||T.open)put(bigBin,(r()*4)|0,x,y,face(k,side))})}
      // market stalls in rows near junctions
      if(T.stall&&a.stalls>0&&!foot){const r=rr(7);
        for(let k=1;k<N-1;k++){if(!inside[k])continue;const enter=R.jn[k]&&!R.jn[k-1],leave=R.jn[k]&&!R.jn[k+1];if(!enter&&!leave||r()>a.stalls*.3)continue;
          const away=enter?-1:1,n=2+((r()*a.stalls*4)|0),side=r()<.5?1:-1,v0=(r()*4)|0;
          for(let j=0;j<n;j++){const k2=atS(k,away*(7+j*3.3));if(!inside[k2]||R.jn[k2])break;const[x,y]=pos(k2,R.half+2.1,side);put(T.stall2&&r()<.4?T.stall2:T.stall,(v0+j)%4,x,y,face(k2,side))}}}
      // clutter against walls
      if(T.clutter&&T.clutter.length&&a.clutter>0){const r=rr(8);
        along(lerp2(240,24,a.clutter),.5,r,k=>{const side=r()<.5?1:-1,asset=T.clutter[(r()*T.clutter.length)|0],v=(r()*4)|0,kk=build(th,asset,v,lv,wear);let wall=0;
          for(let d=R.half+2;d<R.half+16;d+=.8){const[x,y]=pos(k,d,side);if(at(x,y)&1){wall=d;break}}
          let off=wall?wall-kk.box.len/2-.9:T.open&&r()<.5?R.half+2+r()*6:0;
          // no wall straight back: a gap between buildings, so tuck it in beside one
          if(!wall){const d=R.half+3+r()*5,[gx,gy]=pos(k,d,side);if(solidNear(gx,gy,2.4))off=d}
          if(off<R.half+(T.chaos||T.open?.9:1.2))return no(wall?'no room':'no wall');
          const[x,y]=pos(k,off,side);put(asset,v,x,y,face(k,side)+(r()-.5)*.3)})}
      // parked cars along the kerb, or on the verge of narrow roads
      const V=a.vehicles??1,PK=a.parked*V;
      if(PK>0&&!foot){const r=rr(9),wide=R.half*2>=6.5,off=wide?R.half-1.05:R.half+1.3,gap=lerp2(16,.9,PK);
        for(const side of[1,-1]){let s=r()*8,k=0;while(true){while(k<N-1&&R.s[k]<s)k++;if(k>=N-1)break;
          if(!inside[k]||R.jn[k]||R.jd[k]<9){s+=4;continue}
          const asset=pickW(r,r()<.08?T.big:T.cars),k0=build(th,asset,0,lv,wear),L=k0.box.len;
          if(r()<.35+PK*.65){const yaw=dir(k,side)+(T.chaos&&r()<T.chaos?(r()-.5)*.7:(r()-.5)*.04),[x,y]=pos(k,off+(r()-.5)*.2,side);put(asset,(r()*4)|0,x,y,yaw,wide?1:0)}
          s+=L+gap*(.4+r()*1.2)}}}
      // moving traffic in the lanes, keeping to the right
      if(a.traffic*V>0&&(road||track)){const r=rr(10),two=R.half*2>=5.5,lanes=two?[1,-1]:[r()<.5?1:-1],off=two?Math.min(1.9,R.half/2):0,mean=lerp2(260,0,a.traffic*V)*(road?1:2.5);
        for(const lane of lanes){let s=r()*40,k=0;while(true){while(k<N-1&&R.s[k]<s)k++;if(k>=N-1)break;
          let L=5;if(inside[k]&&!R.jn[k]){const asset=pickW(r,r()<(road?.22:.1)?T.big:T.cars);L=build(th,asset,0,lv,wear).box.len;const[x,y]=pos(k,off,lane);put(asset,(r()*4)|0,x,y,dir(k,lane),1)}
          s+=L+5+mean*-Math.log(1-r()*.98)}}}
      // wrecks: burnt or rusting, on the verge or left in the road
      if(a.wrecks*V>0&&!foot&&T.wreck){const r=rr(11);along(lerp2(1000,45,a.wrecks*V),.5,r,k=>{const side=r()<.5?1:-1,offroad=r()<.6,[x,y]=pos(k,offroad?R.half+2+r()*3:R.half-1.2,side);put('wreck',(r()*4)|0,x,y,dir(k,side)+(r()-.5)*(offroad?2.4:.7),offroad?0:2)})}
    }
    stats.set(a,{theme:th,count,parts,full:count>=most,why});
  });
}

/* ---- car parks: marked bays in rows with aisles, parked cars and lamps ---- */
// the area is a rectangle turned by a.yaw; rows of 2.5 x 5 m bays face aisles 6.5 m wide, with a drive lane at one end
function parkLot(a,P,put,out,name,T,pickW,zi){
  const r=rng((a.seed||1)*7919+zi*104729+17),c=Math.cos(a.yaw||0),s=Math.sin(a.yaw||0),cx=P.reduce((n,q)=>n+q[0],0)/P.length,cy=P.reduce((n,q)=>n+q[1],0)/P.length;
  const loc=q=>[(q[0]-cx)*c+(q[1]-cy)*s,-(q[0]-cx)*s+(q[1]-cy)*c],W=(u,v)=>[cx+u*c-v*s,cy+u*s+v*c],L=P.map(loc);
  const u0=Math.min(...L.map(q=>q[0]))+1,u1=Math.max(...L.map(q=>q[0]))-1,v0=Math.min(...L.map(q=>q[1]))+1,v1=Math.max(...L.map(q=>q[1]))-1;
  const lift=.13,line=(u,v,len,dep)=>{const[x,y]=W(u,v),z=heightAtM(clamp(x,0,mapM()),clamp(y,0,mapM())),turn=dep>len;out.push({shape:'box',name:'Lot'+zi+'_Lines',x,y,z0:z,z1:z,len:turn?dep:len,depth:turn?len:dep,height:.02,lift,yaw:(a.yaw||0)+(turn?Math.PI/2:0),colour:'#e6e4da'})};
  const rows=[];let v=v0;const BAY=5,AISLE=6.5;
  while(v+BAY*2+AISLE<=v1+.01){rows.push([v,1],[v+BAY+AISLE,-1]);v+=BAY*2+AISLE+1}
  if(v+BAY+AISLE<=v1+.01)rows.push([v,1]);
  const lane=u1-u0>30?6.5:0,ub=u0+lane,nb=Math.floor((u1-ub)/2.5);if(nb<1||!rows.length)return;
  const fill=(a.parked??.6)*(a.vehicles??1),cars=T.cars||{hatch:1},lamp=T.park||T.lamp;
  for(const[rv,face]of rows){const vm=rv+BAY/2;
    for(let i=0;i<=nb;i++)line(ub+i*2.5,vm,.1,BAY-.2);line(ub+nb*1.25,face>0?rv+BAY:rv,nb*2.5,.1);
    for(let i=0;i<nb;i++){if(r()>fill)continue;const u=ub+(i+.5)*2.5,[x,y]=W(u,vm+(r()-.5)*.25),yaw=(a.yaw||0)+(face>0?-Math.PI/2:Math.PI/2)+(r()<.5?Math.PI:0)+(r()-.5)*.05;
      put(pickW(r,cars),(r()*4)|0,x,y,yaw,0)}}
  // lamps along the long edges and between back-to-back rows
  if(lamp&&(a.lamps??.6)>0){const gap=lerp(60,18,a.lamps??.6);for(const lv of[v0-.4,...rows.filter(q=>q[1]<0).map(q=>q[0]+BAY+.5),v1+.4])for(let u=ub+gap/2;u<u1;u+=gap){const[x,y]=W(u,lv);put(lamp,0,x,y,(a.yaw||0)+Math.PI/2,0)}}
}
// a car park from a drawn outline: the smallest turned rectangle round it, a flat asphalt slab and the bays
function addLot(pts,settings){
  const m=mapM(),H=hull(pts.map(q=>[q[0]*m,q[1]*m]));if(H.length<3)return null;let best=null;
  for(let k=0;k<H.length;k++){const A=H[k],B=H[(k+1)%H.length],yaw=Math.atan2(B[1]-A[1],B[0]-A[0]),c=Math.cos(yaw),s=Math.sin(yaw);
    const U=H.map(q=>q[0]*c+q[1]*s),V=H.map(q=>-q[0]*s+q[1]*c),u0=Math.min(...U),u1=Math.max(...U),v0=Math.min(...V),v1=Math.max(...V),area=(u1-u0)*(v1-v0);
    if(!best||area<best.area)best={area,yaw:(u1-u0)>=(v1-v0)?yaw:yaw+Math.PI/2,u0,u1,v0,v1,c,s}}
  const{u0,u1,v0,v1,c,s}=best,mu=(u0+u1)/2,mv=(v0+v1)/2,cx=mu*c-mv*s,cy=mu*s+mv*c,long=(u1-u0)>=(v1-v0),len=long?u1-u0:v1-v0,dep=long?v1-v0:u1-u0;
  const cos=Math.cos(best.yaw),sin=Math.sin(best.yaw),corner=(a2,b2)=>[(cx+a2*len/2*cos-b2*dep/2*sin)/m,(cy+a2*len/2*sin+b2*dep/2*cos)/m];
  const area=add([corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)],settings,{lot:true,yaw:+best.yaw.toFixed(4)});
  const b=makeBuilding('carpark',()=>.5,cx/m,cy/m,best.yaw,{blend:3,yard:'none',margin:0,yardH:1});Object.assign(b,{w:+len.toFixed(1),d:+dep.toFixed(1),h:.12,lot:area.id});features.buildings.push(b);
  return area}
function removeLot(a){features.details=features.details.filter(d=>d!==a);features.buildings=features.buildings.filter(b=>b.lot!==a.id)}

/* ---- the Unreal level: one shared mesh for each detail ---- */
function meshParts(k){return k.parts.map(p=>{const t=solid(p.shape),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  return{faces:t.f,colour:p.colour,collide:true,points:t.v.map(([x,y,z])=>{const lx=x*p.len,ly=z*p.depth;return[(p.x+lx*c-ly*s)*100,(p.y+lx*s+ly*c)*100,(p.z+y*p.height)*100]})}})}
// With addAll, copies that differ only in colour (a car's paint, an awning's stripes) share one mesh: the parts whose
// colour changes become material slots that each copy sets for itself. Such a mesh is named after its lowest variant,
// without the number for variant 0, so a name always stands for the same shape.
function unreal(add,addAll){
  pieces();const m=mapM(),deg=57.29578,row=it=>[(it.x-m/2)*100,(it.y-m/2)*100,it.z*100,it.pitch,it.yaw*deg,0,1,1,1];
  const make=k=>()=>({kind:'block',group:'Details',size:[k.box.len*100,k.box.depth*100,k.height*100],parts:meshParts(k)}),one=it=>add('SM_TT_Det_'+it.mesh.label,make(it.mesh),row(it));
  if(!addAll){items.forEach(one);return}
  const groups=new Map(),shape=k=>k.parts.map(p=>[p.shape,p.x,p.y,p.z,p.len,p.depth,p.height,p.yaw].map(v=>typeof v==='number'?+v.toFixed(3):v).join()).join(';');
  for(const it of items){const[th,asset,,lv,w]=it.mesh.key.split('|'),g=[th,asset,lv,w,shape(it.mesh)].join('|');let G=groups.get(g);if(!G)groups.set(g,G=[]);G.push(it)}
  for(const list of groups.values()){
    const k=list.map(it=>it.mesh).reduce((a,b)=>+b.key.split('|')[2]<+a.key.split('|')[2]?b:a),[th,asset,v,lv,w]=k.key.split('|');
    if(!addAll(`SM_TT_Det_${cap(th)}_${cap(asset)}${+v?v:''}_L${lv}W${w}`,make(k),list.map(it=>[row(it),it.mesh.parts.map(p=>p.colour)])))list.forEach(one)}
}

/* ---- areas ---- */
function add(pts,settings,extra){const a={...defaults(),...settings,...(extra||{}),id:newId(),pts:pts.map(q=>[+clamp(q[0],.001,.999).toFixed(6),+clamp(q[1],.001,.999).toFixed(6)])};delete a.most;features.details.push(a);return a}
// an outline round points on the map (a village line or centre), metres of margin
function hull(pts){const P=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],hi=[];
  for(const p of P){while(lo.length>1&&cross(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
  for(const p of P.reverse()){while(hi.length>1&&cross(hi[hi.length-2],hi[hi.length-1],p)<=0)hi.pop();hi.push(p)}
  return lo.slice(0,-1).concat(hi.slice(0,-1))}
function around(pts,metres){const m=mapM(),r=metres/m,ring=[];for(const q of pts)for(let k=0;k<12;k++){const a=k/12*TAU;ring.push([q[0]+Math.cos(a)*r,q[1]+Math.sin(a)*r])}return hull(ring)}
function aroundVillage(pts,metres){return add(around(pts,metres),opt.detail,{theme:'auto'})}
// change() runs a moment later, so the new area is selected inside it
function forCity(c){const a=features.details.find(d=>d.owner===c.id);setTool('fsel');if(a){sel={type:'details',o:a};showFields();schedule()}else change(()=>{sel={type:'details',o:add(c.pts,opt.detail,{theme:'auto',owner:c.id})}})}
function wholeMap(){setTool('fsel');change(()=>{sel={type:'details',o:add([[.002,.002],[.998,.002],[.998,.998],[.002,.998]],opt.detail)}})}

/* ---- the settings panel ---- */
const NAMES={pallets:'pallets',crates:'crates',planter:'planters',skip:'skips',barrels:'oil drums',tyres:'tyres',firewood:'firewood',hay:'hay bales',sacks:'sacks',jerrycans:'jerrycans',tank:'water tanks',gas:'gas bottles',dumpster:'dumpsters',sandbags:'sandbags',ammo:'ammo boxes',jersey:'concrete barriers',scooter:'scooters'};
function controls(o,apply){
  const el2=(tag,props,...kids)=>el(tag,props||{},...kids),T=THEMES[themeOf(o)];
  const range=(text,min,max,step,k,unit='')=>{const i=el2('input',{type:'range',min,max,step}),b=el2('b');i.value=o[k];b.textContent=+(+o[k]).toFixed(2)+unit;i.oninput=()=>b.textContent=i.value+unit;i.onchange=()=>apply(()=>o[k]=+i.value);return el2('label',{},el2('span',{textContent:text}),i,b)};
  const choose=(text,list,value,set)=>{const s=el2('select');for(const[v,n]of list)s.add(new Option(n,v));s.value=value;s.onchange=()=>apply(()=>set(s.value));return el2('label',{},el2('span',{textContent:text}),s)};
  const tick=(text,k)=>{const i=el2('input',{type:'checkbox',checked:!!o[k]});i.onchange=()=>apply(()=>o[k]=i.checked);return el2('label',{},el2('span',{textContent:text}),i)};
  const head=t=>el2('h3',{textContent:t}),clutter=(T.clutter||[]).map(c=>NAMES[c]||c);
  if(o.lot)return[choose('Theme',[['auto','Match what is there'],...Object.entries(THEMES).map(([k,t])=>[k,t.label])],o.theme||'auto',v=>o.theme=v),
    choose('Detail level',[['1','Low: simple shapes'],['2','Medium'],['3','High: mirrors, plates, slats']],String(o.level||2),v=>o.level=+v),range('Wear and dirt',0,1,.05,'wear'),
    range('All vehicles: 0 none, 1 as set below',0,1,.05,'vehicles'),range('Bays with a car in',0,1,.05,'parked'),range('Lamps',0,1,.05,'lamps'),range('Layout seed',1,99,1,'seed')];
  return[choose('Theme',[['auto','Match what is there'],...Object.entries(THEMES).map(([k,t])=>[k,t.label])],o.theme||'auto',v=>o.theme=v),
    choose('Detail level',[['1','Low: simple shapes'],['2','Medium'],['3','High: mirrors, plates, slats']],String(o.level||2),v=>o.level=+v),
    range('Wear and dirt',0,1,.05,'wear'),
    head('Vehicles'),range('All vehicles: 0 none, 1 as set below',0,1,.05,'vehicles'),range('Parked cars: 0 none, 1 packed',0,1,.05,'parked'),range('Traffic: 0 none, 1 very busy',0,1,.05,'traffic'),range('Wrecks',0,1,.05,'wrecks'),
    head('Street furniture'),range('Street lamps',0,1,.05,'lamps'),...(T.bench?[range('Benches',0,1,.05,'benches')]:[]),range('Bins',0,1,.05,'bins'),...(T.stop?[range('Bus stops',0,1,.05,'stops')]:[]),
    range(T.hydrant?'Signs, bollards and hydrants':T.post==='mailbox'?'Signs and mailboxes':'Signs and bollards',0,1,.05,'signs'),
    head('Life and clutter'),...(T.pole?[range('Utility poles and wires',0,1,.05,'poles')]:[]),...(clutter.length?[range('Clutter: '+clutter.join(', '),0,1,.05,'clutter')]:[]),...(T.stall?[range('Market stalls',0,1,.05,'stalls')]:[]),
    tick('Along footpaths too','paths'),range('Layout seed',1,99,1,'seed')];
}
function note(a){pieces();const s=stats.get(a);if(a.lot)return s?`Car park: ${s.count} cars and lamps placed, styled as: ${THEMES[s.theme].label}.`:'Car park.';if(!s)return'Nothing placed yet: draw the area over some roads or tracks.';
  return`${s.count} details (${s.parts} parts) along the roads, styled as: ${THEMES[s.theme].label}.`+(s.full?' This area is full: use a smaller area or lower sliders.':'')+(s.count?'':' Nothing fits yet: the details follow the roads and tracks inside the area.')}
function panel(kit,live,rows){
  const{button,head,apply}=kit,para=t=>el('p',{textContent:t});
  if(live){if(sel.type!=='details')return false;const o=sel.o;
    if(o.lot){rows.push(head('Selected car park'),para(note(o)),...controls(o,apply),el('div',{className:'row'},button('New random layout',()=>apply(()=>o.seed=(o.seed%99)+1)),button('Remove the car park',()=>change(()=>{removeLot(o);sel=null}))),
      para('To change its outline, remove it and draw it again.'));return true}
    rows.push(head(o.owner?'Street details of the city':'Selected street details'),para(note(o)),...controls(o,apply),
      el('div',{className:'row'},button('New random layout',()=>apply(()=>o.seed=(o.seed%99)+1))),
      para(o.owner?'These follow the city: reshape the city and they move with it. Delete them here.':'Drag the corners to reshape the area. Everything is laid again when a slider changes.'));return true}
  if(tool!=='fdetail')return false;
  const list=features.details||[];
  const lot=opt.detail.fill==='lot',pick=el('label',{},el('span',{textContent:'Fill the area with'}),(()=>{const s2=el('select');s2.add(new Option('Street details along the roads','streets'));s2.add(new Option('A car park with marked bays','lot'));s2.value=lot?'lot':'streets';s2.onchange=()=>{opt.detail.fill=s2.value;showFields()};return s2})());
  if(lot){const L=opt.lot||(opt.lot={...defaults(),lot:true,parked:.6});rows.push(head('New car park'),pick,para('Draw round the area and right-click. It becomes a flat asphalt rectangle with rows of marked bays, aisles, a drive lane, parked cars and lamps.'),...controls(L,apply),el('div',{className:'row'},button('Make the car park',finishDraft)))}
  else rows.push(head('New street details'),pick,para('Cars, lamps, benches, bins, signs, poles, clutter and stalls along the roads, tracks and footpaths inside an area. Draw round the area and right-click, or cover the whole map.'),
    ...controls(opt.detail,apply),el('div',{className:'row'},button('Fill the drawn area',finishDraft),button('Cover the whole map',wholeMap)));
  if(list.length){rows.push(head('Areas on this map'));list.forEach((d,i)=>rows.push(el('div',{className:'row'},button(`${d.owner?'City details':'Area'} ${i+1}: ${THEMES[themeOf(d)].label}`,()=>{sel={type:'details',o:d};showFields();schedule()}))))}
  return true;
}

return{shapes:SHAPES,isShape:s=>SHAPES.includes(s),solid:shapeOf,prism,lay,unreal,add,addLot,removeLot,aroundVillage,forCity,panel,themes:THEMES,assetNames:()=>Object.keys(ASSETS),themeOf,stats:a=>(pieces(),stats.get(a)),items:()=>(pieces(),items),build,defaults};
})();
