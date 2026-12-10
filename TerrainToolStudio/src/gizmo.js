/* --- the transform gizmo, as in Unreal: W move, E rotate, R scale, Space to cycle, Q to hide --- */
// Works on the selected building, base or marker, in the top view and in the 3D views. X is red and runs
// east, Y is green and runs south (Unreal's +Y once exported), Z is blue and runs up. Buildings stand
// upright on the ground, so they turn about Z only. Scale changes a building's width (X), depth (Y)
// and height (Z); the middle cube scales all three. Snapping: 5 degrees and 0.5 m (hold Shift for none).
// Alt-drag a handle copies the building first; Ctrl+D copies it; End puts it back on the ground;
// Ctrl+` switches the move arrows between world and local axes.
// G: game view. Every guide (splines, points, outlines, markers, the gizmo) is hidden, and nothing can be picked, so the
// map reads as the finished level; G again is edit view. The flag is shared by the 2D and 3D drawing.
let GAMEVIEW=false;
const gameBadge=(()=>{const b=document.createElement('div');b.id='gameBadge';b.textContent='Game view: press G to edit';
  b.style.cssText='position:absolute;right:10px;bottom:10px;z-index:6;padding:4px 12px;border-radius:12px;background:#1b2a3acc;color:#9fd0ff;font:600 12px system-ui,sans-serif;pointer-events:none;display:none';
  (document.getElementById('views')||document.body).append(b);return b})();
function setGame(on){GAMEVIEW=on===undefined?!GAMEVIEW:!!on;gameBadge.style.display=GAMEVIEW?'block':'none';
  const h=document.getElementById('hint');if(h)h.textContent=GAMEVIEW?'Game view: the guides are hidden. Press G to go back to editing.':'Edit view: guides and handles are shown.';
  schedule()}
const GZ=(()=>{
  const st={mode:'move',local:false,gridOn:false,grid:5,rotOn:true,rot:5,sclOn:true,scl:.5};try{Object.assign(st,JSON.parse(localStorage.getItem('studioGizmo')||'{}'))}catch(e){}
  const save=()=>{try{localStorage.setItem('studioGizmo',JSON.stringify(st))}catch(e){}};
  const COL={x:'#ff4b4b',y:'#5ad25a',z:'#4b8bff',xy:'#ffd54b',all:'#f0f0f0',hot:'#ffee55'};
  let hot=null,drag=null,tip='',rmb=false,siteSet=null;
  // what the gizmo can work on
  // a picked spline point: u and v are the point itself; rotating turns the whole line or outline about that point
  let nodeP=null;
  const nodeOf=()=>{const o=sel&&sel.o;if(!o||!o.pts||sel.point===undefined||!o.pts[sel.point])return null;
    if(nodeP&&nodeP.o===o&&nodeP.k===sel.point&&nodeP.n===o.pts.length)return nodeP.p;
    const k=sel.point;let snap=null;
    const p={node:true,get u(){return o.pts[k][0]},set u(v){o.pts[k][0]=v},get v(){return o.pts[k][1]},set v(v){o.pts[k][1]=v},
      get rot(){snap=o.pts.map(q=>q.slice());return 0},
      set rot(a){if(!snap)return;const c=snap[k],ca=Math.cos(a),sa=Math.sin(a);o.pts.forEach((q,i)=>{const dx=snap[i][0]-c[0],dy=snap[i][1]-c[1];q[0]=clamp(c[0]+dx*ca-dy*sa);q[1]=clamp(c[1]+dx*sa+dy*ca)})}};
    nodeP={o,k,n:o.pts.length,p};return p};
  const target=()=>{if(GAMEVIEW||tool!=='fsel'||!sel||!sel.o)return null;
    if(sel.point!==undefined&&sel.o.pts)return nodeOf();
    if(sel.o.pts||sel.o.u===undefined)return null;
    if(!['buildings','bases','markers','group'].includes(sel.type))return null;return sel.o};
  const angleKey=o=>'rot' in o?'rot':'yaw' in o?'yaw':null;
  const canScale=o=>sel.type==='buildings'&&o.w!==undefined;
  const canLift=()=>sel.type==='buildings';
  const axesOf=o=>{const r=(st.local||st.mode==='scale')&&angleKey(o)?o[angleKey(o)]:0;return{x:[Math.cos(r),Math.sin(r)],y:[-Math.sin(r),Math.cos(r)]}};
  const baseZ=o=>(o.z??heightAtM(o.u*mapM(),o.v*mapM()));   // 0..1, the ground under it

  /* ---- 3D projection, the same as the shaders ---- */
  const c3=document.createElement('canvas');c3.id='gizmo3d';Object.assign(c3.style,{position:'absolute',pointerEvents:'none',zIndex:3});
  const host3=$('v3');host3.append(c3);
  function P3(u,v,metres){   // a point at a height in metres above the ground level z (0..1 of maxH) under the object
    const o=target(),m=mapM(),W=glc.width,Ht=glc.height,aspect=W/Ht;
    const y=(baseZ(o)-.2)*vscale()+metres/m-v3.oy,x=u-v3.x,z=v-v3.z,cy=Math.cos(v3.yaw),sy=Math.sin(v3.yaw),cp=Math.cos(v3.pitch),sp=Math.sin(v3.pitch);
    const x1=cy*x-sy*z,z1=sy*x+cy*z,y2=cp*y-sp*z1,d=v3.ortho?2:2-(sp*y+cp*z1);if(d<.05)return null;
    return[(x1*2.6*v3.zoom/Math.max(aspect,1)/d+1)*W/2,(1-y2*2.6*v3.zoom*Math.min(aspect,1)/d)*Ht/2]}
  // handle positions in device pixels for one view: centre, axis ends, the size of the gizmo in metres
  function frame(view){
    const o=target();if(!o)return null;const m=mapM(),lift=o.lift||0,top=canLift()?(o.h||0)*.5:0;
    if(view==='2d'){const O=toScreen([o.u*(N-1),o.v*(N-1)]),s=scale2()/m,L=95*devicePixelRatio/s,A=axesOf(o);
      const end=a=>[O[0]+a[0]*L*s,O[1]+a[1]*L*s];return{view,O,L,s,X:end(A.x),Y:end(A.y),Z:null,A}}
    if(!glc.clientWidth||$('v3').style.display==='none')return null;
    const h0=lift+top,O=P3(o.u,o.v,h0);if(!O)return null;
    const one=P3(o.u+1/m,o.v,h0),two=P3(o.u,o.v+1/m,h0);const px=Math.max(1e-3,(Math.hypot(one[0]-O[0],one[1]-O[1])+Math.hypot(two[0]-O[0],two[1]-O[1]))/2);
    const L=95*devicePixelRatio/px,A=axesOf(o),end=a=>P3(o.u+a[0]*L/m,o.v+a[1]*L/m,h0);
    return{view,O,L,s:px,X:end(A.x),Y:end(A.y),Z:P3(o.u,o.v,h0+L),A,h0}}

  /* ---- drawing ---- */
  function draw(c,f){
    if(!f||st.mode==='select')return;const o=target(),px=devicePixelRatio,line=(a,b,col,w=2.5)=>{if(!a||!b)return;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle='#000b';c.lineWidth=(w+2)*px;c.stroke();c.strokeStyle=col;c.lineWidth=w*px;c.stroke()};
    const colour=k=>hot===k||drag&&drag.k===k?COL.hot:COL[k];
    const head=(a,b,col,shape)=>{if(!a||!b)return;const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,s=9*px;c.beginPath();
      if(shape==='cone'){c.moveTo(b[0]+ux*s*1.4,b[1]+uy*s*1.4);c.lineTo(b[0]-uy*s*.6,b[1]+ux*s*.6);c.lineTo(b[0]+uy*s*.6,b[1]-ux*s*.6)}else c.rect(b[0]-s*.55,b[1]-s*.55,s*1.1,s*1.1);
      c.closePath();c.fillStyle=col;c.fill();c.strokeStyle='#000b';c.lineWidth=px;c.stroke()};
    // the snap grid, as faint lines across the map round the selection while the Move gizmo and grid snap are on
    if(st.mode==='move'&&st.gridOn&&f.view==='2d'&&o&&o.u!==undefined){const m=mapM(),sp=st.grid*f.s;
      if(sp>=5){const W=c.canvas.width,H=c.canvas.height,ox=f.O[0]-o.u*m*f.s,oy=f.O[1]-o.v*m*f.s,n=Math.floor(m/st.grid),k0=Math.max(0,Math.ceil(-ox/sp)),k1=Math.min(n,Math.floor((W-ox)/sp)),j0=Math.max(0,Math.ceil(-oy/sp)),j1=Math.min(n,Math.floor((H-oy)/sp)),ex=ox+m*f.s,ey=oy+m*f.s;
        c.save();c.lineWidth=px;c.strokeStyle='#ffffff30';c.beginPath();for(let k=k0;k<=k1&&k-k0<400;k++){c.moveTo(ox+k*sp,Math.max(0,oy));c.lineTo(ox+k*sp,Math.min(H,ey))}for(let j=j0;j<=j1&&j-j0<400;j++){c.moveTo(Math.max(0,ox),oy+j*sp);c.lineTo(Math.min(W,ex),oy+j*sp)}c.stroke();c.restore()}}
    c.lineCap='round';
    if(st.mode==='rotate'){if(!angleKey(o))return;const R=ring(f);c.beginPath();R.forEach((q,i)=>c[i?'lineTo':'moveTo'](...q));c.closePath();c.strokeStyle='#000b';c.lineWidth=5*px;c.stroke();c.strokeStyle=colour('z');c.lineWidth=3*px;c.stroke();
      if(drag&&drag.k==='z'){const a=o[angleKey(o)];line(f.O,ringAt(f,a),COL.hot,2)}}
    else{const shape=st.mode==='scale'?'box':'cone';
      for(const k of['x','y','z']){const e=f[k.toUpperCase()];if(!e||k==='z'&&!canLift()||st.mode==='scale'&&!canScale(o))continue;line(f.O,e,colour(k));head(f.O,e,colour(k),shape)}
      if(st.mode==='move'){const q=planeQuad(f);if(q){c.beginPath();q.forEach((p,i)=>c[i?'lineTo':'moveTo'](...p));c.closePath();c.fillStyle=(hot==='xy'||drag&&drag.k==='xy')?'#ffee5599':'#ffd54b55';c.fill();c.strokeStyle=colour('xy');c.lineWidth=1.5*px;c.stroke()}}
      if(st.mode==='scale'&&canScale(o)){const s=7*px;c.fillStyle=colour('all');c.fillRect(f.O[0]-s,f.O[1]-s,s*2,s*2);c.strokeStyle='#000b';c.lineWidth=px;c.strokeRect(f.O[0]-s,f.O[1]-s,s*2,s*2)}}
    if(tip){c.font=`600 ${12*px}px system-ui,sans-serif`;const w=c.measureText(tip).width+12*px,x=f.O[0]+18*px,y=f.O[1]-30*px;c.fillStyle='#111e';c.fillRect(x,y-14*px,w,20*px);c.fillStyle='#fff';c.fillText(tip,x+6*px,y+1*px)}
    else{c.font=`${11*px}px system-ui,sans-serif`;const t={move:'Move (W)',rotate:'Rotate (E)',scale:'Scale (R)'}[st.mode]+(st.mode==='move'&&st.local?' · local':'')+(o.node&&st.mode==='rotate'?' · turns the whole line about this point':'');c.fillStyle='#000a';c.fillText(t,f.O[0]+12*px+1,f.O[1]+22*px+1);c.fillStyle='#fff';c.fillText(t,f.O[0]+12*px,f.O[1]+22*px)}
  }
  const ringAt=(f,a)=>f.view==='2d'?[f.O[0]+Math.cos(a)*f.L*.8*f.s,f.O[1]+Math.sin(a)*f.L*.8*f.s]:P3(target().u+Math.cos(a)*f.L*.8/mapM(),target().v+Math.sin(a)*f.L*.8/mapM(),f.h0);
  const ring=f=>{const out=[];for(let k=0;k<48;k++){const q=ringAt(f,k/48*Math.PI*2);if(q)out.push(q)}return out};
  const planeQuad=f=>{const o=target(),k=.32,A=f.A,at=(a,b)=>f.view==='2d'?[f.O[0]+(A.x[0]*a+A.y[0]*b)*f.L*f.s,f.O[1]+(A.x[1]*a+A.y[1]*b)*f.L*f.s]:P3(o.u+(A.x[0]*a+A.y[0]*b)*f.L/mapM(),o.v+(A.x[1]*a+A.y[1]*b)*f.L/mapM(),f.h0);
    const q=[at(0,0),at(k,0),at(k,k),at(0,k)];return q.every(Boolean)?q:null};
  function draw3d(){const W=glc.width,Ht=glc.height;if(c3.width!==W||c3.height!==Ht){c3.width=W;c3.height=Ht}
    Object.assign(c3.style,{left:glc.offsetLeft+'px',top:glc.offsetTop+'px',width:glc.clientWidth+'px',height:glc.clientHeight+'px'});
    const c=c3.getContext('2d');c.clearRect(0,0,W,Ht);draw(c,frame('3d'))}
  const draw2d=c=>draw(c,frame('2d'));

  /* ---- picking a handle ---- */
  const segD=(p,a,b)=>{if(!a||!b)return 1e9;const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t)};
  function handleAt(f,p){
    if(!f||st.mode==='select')return null;const o=target(),r=9*devicePixelRatio;
    if(st.mode==='rotate'){if(!angleKey(o))return null;const R=ring(f);for(let i=0;i<R.length;i++)if(segD(p,R[i],R[(i+1)%R.length])<r)return'z';return null}
    if(st.mode==='scale'&&canScale(o)&&Math.abs(p[0]-f.O[0])<r&&Math.abs(p[1]-f.O[1])<r)return'all';
    if(st.mode==='move'){const q=planeQuad(f);if(q&&inside(p,q))return'xy'}
    let best=null,bd=r;for(const k of['x','y','z']){const e=f[k.toUpperCase()];if(!e||k==='z'&&!canLift()||st.mode==='scale'&&!canScale(o))continue;const d=segD(p,f.O,e);if(d<bd){bd=d;best=k}}
    return best}
  const inside=(p,q)=>{let n=false;for(let i=0,j=q.length-1;i<q.length;j=i++)if((q[i][1]>p[1])!==(q[j][1]>p[1])&&p[0]<(q[j][0]-q[i][0])*(p[1]-q[i][1])/(q[j][1]-q[i][1])+q[i][0])n=!n;return n};
  const devPt=(e,cv)=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*cv.width/b.width,(e.clientY-b.top)*cv.height/b.height]};

  /* ---- dragging ---- */
  function begin(e,view){
    const o=target();if(!o||e.button!==0)return false;const cv=view==='2d'?map:glc,f=frame(view),p=devPt(e,cv),k=handleAt(f,p);if(!k)return false;
    e.preventDefault();e.stopPropagation();
    pushUndo();if(sel.type==='group')MS.grab();
    let obj=o;if(e.altKey&&sel.type==='buildings'){obj=JSON.parse(JSON.stringify(o));features.buildings.push(obj);sel={type:'buildings',o:obj};featVersion++}
    drag={k,view,cv,f,o:obj,p0:p,start:{u:obj.u,v:obj.v,lift:obj.lift||0,w:obj.w,d:obj.d,h:obj.h,a:angleKey(obj)?obj[angleKey(obj)]:0},grab:view==='3d'&&k==='xy'?pick(e):null,a0:null};
    if(k==='z'&&st.mode==='rotate')drag.a0=angleOf(e,view);
    // a part of a placed site: the handles carry the whole site (its other buildings, roads and fences) along
    siteSet=null;if(st.site!==false&&!e.altKey&&obj.site&&sel.type==='buildings'&&st.mode!=='scale'&&!(st.mode==='move'&&k==='z')){const id=obj.site;
      siteSet={c:[obj.u,obj.v,obj.rot||0],sa:obj.sa,b:features.buildings.filter(b=>b.site===id&&b!==obj).map(b=>({o:b,u:b.u,v:b.v,rot:b.rot||0,sa:b.sa})),
        p:[...features.paths.filter(q=>q.site===id),...features.walls.filter(q=>q.site===id)].map(q=>({o:q,pts:q.pts.map(c=>c.slice())})),roads:features.paths.filter(q=>q.site===id)}}
    cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);
    addEventListener('pointermove',move,true);addEventListener('pointerup',end,true);return true}
  // the angle of the pointer round the object, measured on the ground
  function angleOf(e,view){const o=target();if(view==='2d'){const g=toGrid(e);return g?Math.atan2(g[1]/(N-1)-o.v,g[0]/(N-1)-o.u):null}
    if(v3.ortho)return null;const g=pick(e);return g?Math.atan2(g[1]/(N-1)-o.v,g[0]/(N-1)-o.u):null}
  // metres along a screen-projected axis for a pointer movement
  function along(f,axisEnd,d){const ax=axisEnd[0]-f.O[0],ay=axisEnd[1]-f.O[1],l2=ax*ax+ay*ay||1;return(d[0]*ax+d[1]*ay)/l2*f.L}
  const snap=(v,step,e)=>e.shiftKey?v:Math.round(v/step)*step;
  // the increments chosen at the top of the viewport (Shift while dragging goes free)
  const gridStep=e=>st.gridOn&&!e.shiftKey?st.grid:0,rotStep=e=>st.rotOn&&!e.shiftKey?st.rot:0,sclStep=e=>st.sclOn&&!e.shiftKey?st.scl:0;
  const stepTo=(v,step)=>step?Math.round(v/step)*step:v;
  const LISTS={grid:[.5,1,2,5,10,25,50,100,250],rot:[1,5,10,15,30,45,90],scl:[.1,.25,.5,1,5]},UNIT={grid:' m',rot:'°',scl:' m'},NAME={grid:'Grid',rot:'Rotation',scl:'Scale'},ON={grid:'gridOn',rot:'rotOn',scl:'sclOn'};
  let snapSync=()=>{};
  // the snap step in the status bar, e.g. "Snap  grid 10 m · turn 15° · scale 0.5 m"; off ones are struck out
  const snapText=()=>['grid','rot','scl'].map(k=>`${k==='rot'?'turn':k==='scl'?'scale':k} ${st[k]}${UNIT[k]}${st[ON[k]]?'':' (off)'}`).join('  ·  ');
  // [ and ] step the increment of whatever the gizmo is doing now: move = grid, rotate = angle, scale = scale step
  function cycle(dir){const k={move:'grid',rotate:'rot',scale:'scl'}[st.mode];if(!k)return;const L=LISTS[k];let i=L.indexOf(st[k]);if(i<0)i=L.findIndex(v=>v>=st[k]);
    i=Math.max(0,Math.min(L.length-1,i+dir));st[k]=L[i];st[ON[k]]=true;save();snapSync();tip=`${NAME[k]} snap ${L[i]}${UNIT[k]}`;schedule();clearTimeout(cycle.t);cycle.t=setTimeout(()=>{tip='';schedule()},1500)}
  function move(e){
    if(!drag)return;e.preventDefault();e.stopPropagation();const o=drag.o,f=drag.f,p=devPt(e,drag.cv),d=[p[0]-drag.p0[0],p[1]-drag.p0[1]],m=mapM(),S=drag.start,A=f.A;
    if(st.mode==='move'){
      if(drag.k==='x'||drag.k==='y'){const a=A[drag.k];let t=along(f,f[drag.k.toUpperCase()],d);t=stepTo(t,gridStep(e));o.u=clamp(S.u+a[0]*t/m);o.v=clamp(S.v+a[1]*t/m);tip=`${drag.k.toUpperCase()} ${t>=0?'+':''}${t.toFixed(1)} m`}
      else if(drag.k==='z'){const t=along(f,f.Z,d);o.lift=Math.max(-20,+(S.lift+t).toFixed(2));tip=`Height ${o.lift.toFixed(1)} m above the ground`}
      else if(drag.k==='xy'){if(drag.view==='2d'){const s=f.s;o.u=clamp(S.u+d[0]/s/m);o.v=clamp(S.v+d[1]/s/m)}else{const g=pick(e);if(g&&drag.grab){o.u=clamp(S.u+(g[0]-drag.grab[0])/(N-1));o.v=clamp(S.v+(g[1]-drag.grab[1])/(N-1))}}
        const g=gridStep(e);if(g){o.u=clamp(Math.round(o.u*m/g)*g/m);o.v=clamp(Math.round(o.v*m/g)*g/m)}
        tip=`${((o.u-S.u)*m).toFixed(1)}, ${((o.v-S.v)*m).toFixed(1)} m`+(g?`  ·  grid ${g} m`:'')}
      // a building dragged freely snaps to roads and buildings near it (Alt: no snapping)
      if(drag.k==='xy'&&sel.type==='buildings'&&!gridStep(e)){o.rot=S.a;if(typeof MS!=='undefined'&&MS.snapB(o))tip='Snapped  (Alt: place freely)'}}
    else if(st.mode==='rotate'){const key=angleKey(o);let delta;const a=angleOf(e,drag.view);
      if(a===null||drag.a0===null)delta=d[0]*.01;else{delta=a-drag.a0;delta=Math.atan2(Math.sin(delta),Math.cos(delta))}
      const deg=stepTo(delta*57.2958,rotStep(e));o[key]=S.a+deg/57.2958;tip=`Rotate ${deg>0?'+':''}${Math.round(deg)}°${o.node?' about this point':''}`}
    else if(st.mode==='scale'){
      if(drag.k==='all'){const k=Math.max(.1,1-d[1]/(120*devicePixelRatio));o.w=Math.max(1,stepTo(S.w*k,sclStep(e)));o.d=Math.max(1,stepTo(S.d*k,sclStep(e)));o.h=Math.max(1,stepTo(S.h*k,sclStep(e)));tip=`${Math.round(k*100)}%`}
      else{const end=f[drag.k.toUpperCase()],t=along(f,end,d),key={x:'w',y:'d',z:'h'}[drag.k],v=Math.max(1,stepTo(S[key]+(drag.k==='z'?t:2*t),sclStep(e)));o[key]=v;tip=`${{w:'Width',d:'Depth',h:'Height'}[key]} ${v.toFixed(1)} m`}}
    if(sel.type==='group'&&typeof MS!=='undefined')MS.apply();
    if(siteSet){const[cu,cv,cr]=siteSet.c,da=(o.rot||0)-cr,co=Math.cos(da),si=Math.sin(da),tf=(u,v)=>{const x=u-cu,y=v-cv;return[clamp(o.u+x*co-y*si),clamp(o.v+x*si+y*co)]};
      for(const q of siteSet.b){[q.o.u,q.o.v]=tf(q.u,q.v);q.o.rot=q.rot+da;if(q.sa!==undefined)q.o.sa=q.sa+da}
      for(const q of siteSet.p)q.o.pts=q.pts.map(c=>tf(c[0],c[1]));if(siteSet.sa!==undefined)o.sa=siteSet.sa+da;tip+='  ·  whole site'}
    featVersion++;schedule()}
  function end(e){
    removeEventListener('pointermove',move,true);removeEventListener('pointerup',end,true);
    if(!drag)return;e&&e.stopPropagation();drag=null;tip='';const site=siteSet;siteSet=null;if(site&&typeof relayout==='function')for(const q of site.roads)relayout(q);
    // a building moved by hand leaves its road's plots, so moving the road later leaves it where it is
    if(sel&&sel.type==='buildings'&&typeof handMoved==='function')handMoved(sel.o);
    if(sel&&sel.type==='group'&&typeof MS!=='undefined'){MS.done();MS.set(MS.items)}
    const was=shownNow();
    if(sel&&sel.point!==undefined&&sel.o&&sel.o.pts){const t=sel.type;if(t==='paths'){keepRoad(sel.o);relayout(sel.o)}else if(t==='fields')relayoutField(sel.o);else if(t==='forests')relayoutForest(sel.o);else if(t==='cities')relayoutCity(sel.o);else if(t==='bases'){sel.o.face=false;if(sel.o.kind==='checkpoint')aimBase(sel.o);relayoutBase(sel.o)}}
    else if(sel&&sel.type==='bases'){sel.o.face=false;relayoutBase(sel.o)}
    refresh(was);clearUnder();showFields();schedule()}

  // handles take the pointer before the tools do
  for(const[view,cv]of[['2d',map],['3d',glc]]){
    cv.parentNode.addEventListener('pointerdown',e=>{if(e.button===2){rmb=true;return}if(e.target===cv&&begin(e,view))return},true);
    cv.parentNode.addEventListener('pointermove',e=>{if(drag||e.buttons)return;const f=frame(view),k=f?handleAt(f,devPt(e,cv)):null;if(k!==hot){hot=k;cv.style.cursor=k?'pointer':'';schedule()}},true)}
  addEventListener('pointerup',e=>{if(e.button===2)rmb=false});

  /* ---- keys ---- */
  function setMode(m){st.mode=m;save();schedule()}
  addEventListener('keydown',e=>{
    if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName||'')&&e.target.type!=='range'&&e.target.type!=='checkbox')return;
    if(rmb||e.altKey||e.metaKey)return;const k=e.key.toLowerCase();
    if(k==='g'&&!e.ctrlKey&&!e.shiftKey&&!draft){e.preventDefault();e.stopImmediatePropagation();setGame();return}
    if(e.ctrlKey){if(e.code==='Backquote'){e.preventDefault();st.local=!st.local;save();schedule()}
      else if(k==='d'&&sel&&sel.type==='buildings'&&target()){e.preventDefault();e.stopImmediatePropagation();change(()=>{const b=JSON.parse(JSON.stringify(sel.o));const r=sel.o.rot||0;b.u=clamp(b.u+Math.cos(r)*(b.w+3)/mapM());b.v=clamp(b.v+Math.sin(r)*(b.w+3)/mapM());features.buildings.push(b);sel={type:'buildings',o:b}})}
      return}
    if(!FEATURE_TOOLS.includes(tool))return;
    if((e.key==='['||e.key===']')&&!e.ctrlKey&&target()){e.preventDefault();e.stopImmediatePropagation();cycle(e.key===']'?1:-1);return}
    const go={w:()=>setMode('move'),e:()=>setMode('rotate'),r:()=>setMode('scale'),q:()=>setMode('select'),
      ' ':()=>setMode({move:'rotate',rotate:'scale',scale:'move',select:'move'}[st.mode]),
      end:()=>{if(target()&&sel.type==='buildings')change(()=>{sel.o.lift=0})}}[k];
    if(go&&(k!==' '||target())){e.preventDefault();e.stopImmediatePropagation();go()}
  },true);
  // Unreal-style snap controls at the top of the viewport: a switch and a list of increments for position, rotation and scale
  function snapBar(){
    const bar=document.getElementById('vpBar');if(!bar)return setTimeout(snapBar,300);if(document.querySelector('.vp-snap'))return;
    const el=(t,p={},...k)=>{const e=document.createElement(t);Object.assign(e,p);e.append(...k);return e};
    const ICON={grid:'<svg viewBox="0 0 16 16"><path d="M2 2h12v12H2zM2 6h12M2 10h12M6 2v12M10 2v12"/></svg>',rot:'<svg viewBox="0 0 16 16"><path d="M13 8a5 5 0 1 1-1.8-3.8M13 2.5v3h-3"/></svg>',scl:'<svg viewBox="0 0 16 16"><path d="M2.5 13.5v-4h4M2.5 13.5l5-5M13.5 2.5v4h-4M13.5 2.5l-5 5"/></svg>'};
    const syncs=[],stat=el('span',{id:'snapStat',title:'Snap steps for the gizmo. [ and ] change the one for the current tool; Shift while dragging goes free.'});
    const group=(key,on,val,list,unit,title)=>{list=LISTS[key];const b=el('button',{type:'button',title:`${title} on or off (hold Shift while dragging for no snapping)`});b.innerHTML=ICON[key];
      const sel=el('select',{title:`${title} increment`});for(const v of list)sel.add(new Option(v+unit,v));
      const sync=()=>{b.classList.toggle('on',!!st[on]);sel.value=String(st[val]);if(sel.value!==String(st[val])){sel.add(new Option(st[val]+unit,st[val]));sel.value=String(st[val])}};
      const both=()=>{sync();stat.textContent='Snap  '+snapText()};b.onclick=()=>{st[on]=!st[on];save();both();schedule()};sel.onchange=()=>{st[val]=+sel.value;st[on]=true;save();both();sel.blur();schedule()};syncs.push(both);both();return el('span',{className:'vp-snapgrp'},b,sel)};
    const box=el('span',{className:'vp-snap'},group('grid','gridOn','grid',[.5,1,2,5,10,25,50,100,250],' m','Position grid snap'),group('rot','rotOn','rot',[1,5,10,15,30,45,90],'°','Rotation snap'),group('scl','sclOn','scl',[.1,.25,.5,1,5],' m','Scale snap'));
    (bar.parentNode||document.body).append(box);snapSync=()=>syncs.forEach(f=>f());const sb=document.getElementById('statusbar');if(sb)sb.append(stat);else document.body.append(stat);
    const css=el('style',{textContent:'.vp-snap{position:absolute;bottom:44px;right:8px;z-index:6;display:flex;gap:6px;font:12px system-ui,sans-serif}.vp-snapgrp{display:flex}.vp-snap button,.vp-snap select{height:22px;background:#1d1f22e6;color:#ddd;border:1px solid #3a3d42;font:inherit;cursor:pointer;display:inline-flex;align-items:center;padding:3px 6px}.vp-snap button{border-radius:4px 0 0 4px}.vp-snap select{border-radius:0 4px 4px 0;margin-left:-1px;padding:3px 2px;width:64px!important;min-width:0}.vp-snap button:hover,.vp-snap select:hover{border-color:#5a8fd6;color:#fff}.vp-snap button.on{background:#2f6fca;border-color:#4b8ae0;color:#fff}#snapStat{margin-left:auto;padding:0 12px;color:#9fb0c0;white-space:nowrap;font-size:12px}.vp-snap svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.3;stroke-linejoin:round;stroke-linecap:round}'});document.head.append(css)}
  setTimeout(snapBar,0);
  return{draw2d,draw3d,state:st,save,cycle,setMode,target,game:()=>GAMEVIEW,setGame};
})();
