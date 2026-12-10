/* --- fly camera for the 3D view: a free first-person camera, as in Unreal's editor viewport ---
   The 3D renderer is an orbit camera: it looks at a target from 2 map units away, and every shader, the picking code and the gizmo
   read the same few numbers (v3.x, v3.z, v3.oy = the target, v3.yaw, v3.pitch, v3.zoom = the lens). A fly camera is the same camera
   seen the other way round, so it is stored as an eye position and looking direction and written into those numbers each frame.
   Everything that already works in the 3D view (tools, picking, the gizmo, view modes) therefore works while flying.
   Heights are in the shaders' own units ((height - .2) * vertical scale), so a metre is 1 / mapM(). */
const FLY=(()=>{
  const F={on:false,x:.5,z:.5,y:0,yaw:0,pitch:.3,speed:30,fov:70,saved:null,keys:{},rmb:false,walk:false,dirty:false,hud:null,btn:null};
  const dir=()=>{const cp=Math.cos(F.pitch),sp=Math.sin(F.pitch),cy=Math.cos(F.yaw),sy=Math.sin(F.yaw);return{f:[-cp*sy,-sp,-cp*cy],r:[cy,0,-sy],u:[Math.sin(F.pitch)*sy,Math.cos(F.pitch),Math.sin(F.pitch)*cy]}};
  const ground=()=>surfaceY(getH(F.x*(N-1),F.z*(N-1)));
  const lens=()=>1/(2.6*Math.tan(F.fov*Math.PI/360));
  function apply(){const d=dir(),g=ground()+.5/mapM();if(F.walk)F.y=ground()+1.7/mapM();else if(F.y<g)F.y=g;F.x=Math.min(1.5,Math.max(-.5,F.x));F.z=Math.min(1.5,Math.max(-.5,F.z));
    v3.ortho=0;v3.yaw=F.yaw;v3.pitch=F.pitch;v3.zoom=lens();v3.x=F.x+2*d.f[0];v3.z=F.z+2*d.f[2];v3.oy=F.y+2*d.f[1];F.dirty=false;schedule();hud()}
  function hud(){if(!F.hud)return;const m=mapM(),h=Math.max(0,(F.y-ground())*m);F.hud.textContent=`${F.walk?'Walk':'Fly camera'} · speed ${F.walk?(F.shift?'run':'walk'):F.speed.toFixed(F.speed<10?1:0)+' m/s'} · ${F.walk?'eye height 1.7 m':(h<10?h.toFixed(1):Math.round(h))+' m above the ground'}`}
  function enter(){if(F.on)return;
    if(VP.state.layout==='top'||VP.state.layout==='front')VP.layout('3d');
    F.saved={x:v3.x,z:v3.z,oy:v3.oy,yaw:v3.yaw,pitch:v3.pitch,zoom:v3.zoom,ortho:v3.ortho};
    // start looking at the same spot as the orbit camera, from a third of a map away along the same line of sight
    F.yaw=v3.yaw;F.pitch=Math.max(.2,Math.min(1.2,v3.pitch));const d=dir(),gy=surfaceY(getH(v3.x*(N-1),v3.z*(N-1))),L=.3;F.x=v3.x-L*d.f[0];F.z=v3.z-L*d.f[2];F.y=gy-L*d.f[1];
    F.fov=70;F.on=true;
    if(!F.hud){F.hud=document.createElement('div');F.hud.id='flyHud';$('v3').append(F.hud)}F.hud.style.display='';
    const tag=$('v3').querySelector('.tag');if(tag)tag.textContent='Fly camera';if(F.btn)F.btn.classList.add('on');if(F.sbtn)F.sbtn.style.display='';apply()}
  function leave(restore=true){if(!F.on)return;F.on=false;F.walk=false;F.keys={};if(F.wbtn)F.wbtn.classList.remove('on');if(F.hud)F.hud.style.display='none';if(F.btn)F.btn.classList.remove('on');if(F.sbtn)F.sbtn.style.display='none';
    if(restore&&F.saved&&!v3.ortho)Object.assign(v3,F.saved);const tag=$('v3').querySelector('.tag');if(tag)tag.textContent=v3.ortho?tag.textContent:'Perspective';schedule()}
  function look(dx,dy,pan){if(pan){const d=dir(),k=mapM(),s=F.speed*.0035/k*(1+0*dx);F.x+=(-d.r[0]*dx+d.u[0]*dy)*s;F.z+=(-d.r[2]*dx+d.u[2]*dy)*s;F.y+=d.u[1]*dy*s}
    else{F.yaw-=dx*.004;F.pitch=Math.max(-1.5,Math.min(1.5,F.pitch+dy*.004))}apply()}
  function wheel(f){if(F.walk)return;if(F.rmb){F.speed=Math.max(.5,Math.min(2000,F.speed*(f>1?1.25:.8)));hud();return}
    const d=dir(),s=(f>1?1:-1)*F.speed*.4/mapM();F.x+=d.f[0]*s;F.y+=d.f[1]*s;F.z+=d.f[2]*s;apply()}
  function home(){F.x=.5;F.z=.5+.35;F.yaw=0;F.pitch=.6;F.y=ground()+Math.max(60,mapM()*.08)/mapM();apply()}
  function setFov(v){F.fov=Math.max(30,Math.min(110,v));apply()}
  function toggle(){F.on&&!F.walk?leave():(F.walk=false,F.on?apply():enter(),F.wbtn&&F.wbtn.classList.remove('on'))}
  // walk mode: stand on the ground at eye height at the spot being looked at, W A S D to walk (Shift to run), the right mouse button to look round
  // walk mode: first a little person follows the cursor over the ground; a click puts you down there and you walk from that spot.
  // W A S D to walk (Shift to run), the right mouse button to look round. Esc or pressing Walk again cancels the placing.
  F.placing=false;
  const walkHere=(x,z)=>{enter();F.walk=true;if(F.wbtn)F.wbtn.classList.add('on');if(F.btn)F.btn.classList.remove('on');
    if(x!=null){F.x=x;F.z=z;F.y=ground()+1.7/mapM()}F.pitch=.08;const tag=$('v3').querySelector('.tag');if(tag)tag.textContent='Walk';apply()};
  const stopPlacing=()=>{if(!F.placing)return;F.placing=false;figPlacing=0;const g=glc;g.removeEventListener('pointermove',placeMove,true);g.removeEventListener('pointerdown',placeDown,true);g.style.cursor='';if(F.wbtn)F.wbtn.classList.remove('on');const tag=$('v3').querySelector('.tag');if(tag&&!F.on)tag.textContent=v3.ortho?tag.textContent:'Perspective';schedule()};
  function placeMove(e){const q=pick(e);if(q){figPos.x=q[0]/(N-1);figPos.z=q[1]/(N-1);schedule()}}
  function placeDown(e){if(e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();const q=pick(e);if(!q)return;const x=q[0]/(N-1),z=q[1]/(N-1);stopPlacing();walkHere(x,z)}
  function walk(){if(F.on&&F.walk){F.walk=false;if(F.wbtn)F.wbtn.classList.remove('on');leave();return}
    if(F.placing){stopPlacing();return}
    if(F.on)leave();
    if(VP.state.layout==='top'||VP.state.layout==='front')VP.layout('3d');
    if(v3.ortho){walkHere(null);F.x=v3.x;F.z=v3.z;apply();return}
    F.placing=true;figPlacing=Math.max(1,Math.min(80,mapM()/160));figPos.x=v3.x;figPos.z=v3.z;if(F.wbtn)F.wbtn.classList.add('on');
    const tag=$('v3').querySelector('.tag');if(tag)tag.textContent='Click the ground to place yourself · Esc to cancel';
    glc.addEventListener('pointermove',placeMove,true);glc.addEventListener('pointerdown',placeDown,true);glc.style.cursor='crosshair';schedule()}
  let last=0;(function tick(t){const dt=Math.min(.05,(t-last)/1000||0);last=t;
    if(F.on){if(v3.ortho){leave(false)}else{const k=F.keys;if((F.rmb||F.walk)&&(k.w||k.s||k.a||k.d||(!F.walk&&(k.q||k.e)))){const d=dir(),fw=(k.w?1:0)-(k.s?1:0),sd=(k.d?1:0)-(k.a?1:0),up=(k.e?1:0)-(k.q?1:0);
      if(F.walk){F.shift=!!k.shift;const sp=(k.shift?9:4.5)*dt/mapM(),h=Math.hypot(d.f[0],d.f[2])||1,fx=d.f[0]/h,fz=d.f[2]/h;F.x+=(fx*fw+d.r[0]*sd)*sp;F.z+=(fz*fw+d.r[2]*sd)*sp}
      else{const sp=F.speed*dt*(k.shift?3:1)/mapM();F.x+=(d.f[0]*fw+d.r[0]*sd)*sp;F.y+=(d.f[1]*fw+up)*sp;F.z+=(d.f[2]*fw+d.r[2]*sd)*sp}apply()}}}
    requestAnimationFrame(tick)})(0);
  const dropKeys=()=>{F.keys={}};
  // holding the right mouse button in fly mode locks the pointer to the view, so looking round never runs out of screen
  const lock=()=>{try{const c=$('gl');if(c&&c.requestPointerLock&&document.pointerLockElement!==c){const r=c.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}}catch(x){}};
  const unlock=()=>{try{if(document.pointerLockElement)document.exitPointerLock()}catch(x){}};
  $('v3').addEventListener('pointerdown',e=>{if(e.button===2&&F.on){F.rmb=true;lock()}},true);
  addEventListener('pointerup',e=>{if(e.button===2){F.rmb=false;dropKeys();unlock()}});addEventListener('blur',()=>{F.rmb=false;dropKeys();unlock()});
  addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName||'')&&e.target.type!=='range'&&e.target.type!=='checkbox')return;
    if(e.altKey&&e.code==='KeyF'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();toggle();return}
    if(e.altKey&&e.code==='KeyW'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();walk();return}
    if(F.placing&&e.key==='Escape'){stopPlacing();return}
    if(!F.on||e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();
    if(k==='escape'&&!(typeof draft!=='undefined'&&draft)&&!VP.state.max){leave();return}
    if(k==='f'&&!e.repeat&&!e.altKey&&$('v3').style.display!=='none'){e.stopImmediatePropagation();home();return}
    if((F.rmb||F.walk)&&('wasdqe'.includes(k)&&k.length===1||k==='shift')){F.keys[k]=true;e.preventDefault();e.stopImmediatePropagation()}},true);
  addEventListener('keyup',e=>{delete F.keys[e.key.toLowerCase()]});
  // the button in the viewport bar
  if(VP.bar){const b=document.createElement('button');b.type='button';b.id='flyBtn';b.title='Fly camera (Alt+F): hold the right mouse button and use W A S D, Q / E for down and up, the wheel for speed. The left button still works with every tool and the gizmo.';
    b.innerHTML='<svg viewBox="0 0 16 16"><path d="M1.5 8.5l13-6-4.6 12-2.2-4.8z M7.7 9.7l3-3"/></svg><span>Fly</span>';b.onclick=toggle;VP.bar.insertBefore(b,VP.bar.firstChild);F.btn=b;
    const w=document.createElement('button');w.type='button';w.id='walkBtn';w.title='Walk (Alt+W): stand on the ground at eye height and walk round the map with W A S D (Shift to run). Hold the right mouse button to look round.';
    w.innerHTML='<svg viewBox="0 0 16 16"><circle cx="8" cy="3" r="1.6"/><path d="M8 5v5M8 7l-3 2M8 7l3 2M8 10l-2.5 4.5M8 10l2.5 4.5"/></svg><span>Walk</span>';w.onclick=walk;VP.bar.insertBefore(w,b.nextSibling);F.wbtn=w;
    const css=document.createElement('style');css.textContent='#flyHud{position:absolute;left:10px;bottom:10px;z-index:5;background:#101214cc;color:#dde;border:1px solid #3a3d42;border-radius:5px;padding:4px 9px;font:12px system-ui,sans-serif;pointer-events:none}';document.head.append(css)}
  /* Time of day, sky colours, light colour and distance fog while flying. Everything is adjustable from the Sky panel and kept in this browser.
     The ground colour texture already has its sun and shade baked in, so time of day changes the sky, the light's colour and strength and the haze, but
     the baked shadows do not move. */
  const E={tod:15,fog:.35,sun:1,sky:true,fogOn:true,shadows:true,objShadows:true,recv:true};
  try{Object.assign(E,JSON.parse(localStorage.getItem('studioFlyEnv')||'{}'))}catch(e){}
  const saveEnv=()=>{try{localStorage.setItem('studioFlyEnv',JSON.stringify(E))}catch(e){}};
  const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  const PAL={hz:[[.07,.09,.16],[.80,.86,.92],[1,.62,.34]],mid:[[.03,.05,.11],[.46,.64,.86],[.78,.52,.55]],top:[[.01,.02,.06],[.16,.34,.70],[.24,.30,.56]],tone:[[.28,.34,.52],[1,1,1],[1.25,.82,.55]]};
  /* Shadows from buildings, walls and trees: their top heights are drawn into a 1024 x 1024 map of metres above the ground (the "ob" texture,
     texture unit 3), and the ground shader's march toward the sun adds it to the terrain's height. Rebuilt when features, plants or the map change. */
  const OB={R:1024,tex:null,arr:null,key:'',n:0,max:0};let obKey='';
  function objects(){
    const key=[featVersion,typeof plantVersion!=='undefined'?plantVersion:0,mapM(),N].join();if(key===OB.key&&OB.tex)return;OB.key=key;obKey=key;
    const R=OB.R,m=mapM(),cell=m/R;if(!OB.arr)OB.arr=new Float32Array(R*R*2);const a=OB.arr;a.fill(0);let n=0,mx=0;
    // two numbers a texel: the top of what stands there and the underside of it (0 for a building, the crown's underside for a tree), both in metres above the ground
    const put=(i,j,h,lo=0)=>{const k=(j*R+i)*2;if(a[k]<h){if(!a[k])n++;a[k]=h;a[k+1]=lo;if(h>mx)mx=h}else if(a[k]===h||lo<a[k+1])a[k+1]=Math.min(a[k+1],lo)};
    for(const p of pieces()){if(p.shape==='mesh')continue;const h0=(p.lift||0)+(p.height||0);if(!(h0>=2))continue;
      const round=p.shape==='cyl'||p.shape==='cone'||p.shape==='dome'||p.shape==='ball',h=h0*(p.shape==='cone'?.65:p.shape==='dome'||p.shape==='ball'?.8:1),
        hx=Math.max((p.len||1)/2,cell*.6),hy=Math.max((p.depth||1)/2,cell*.6),c=Math.cos(p.yaw||0),s=Math.sin(p.yaw||0),r=Math.hypot(hx,hy);
      const i0=Math.max(0,Math.floor((p.x-r)/cell)),i1=Math.min(R-1,Math.floor((p.x+r)/cell)),j0=Math.max(0,Math.floor((p.y-r)/cell)),j1=Math.min(R-1,Math.floor((p.y+r)/cell));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=(i+.5)*cell-p.x,dy=(j+.5)*cell-p.y,lx=dx*c+dy*s,ly=-dx*s+dy*c;
        if(round?(lx*lx/(hx*hx)+ly*ly/(hy*hy)<=1):(Math.abs(lx)<=hx&&Math.abs(ly)<=hy))put(i,j,h)}}
    try{const types=new Map(foliage.types.map(t=>[t.id,t]));
      for(const p of allPlants()){const t=types.get(p[2]);if(!t)continue;const sc=p[3]||1,h=t.height*sc;if(!(h>=3))continue;const rr=Math.max(cell*.7,t.width*sc/2),x=p[0]*m,y=p[1]*m,
        i0=Math.max(0,Math.floor((x-rr)/cell)),i1=Math.min(R-1,Math.floor((x+rr)/cell)),j0=Math.max(0,Math.floor((y-rr)/cell)),j1=Math.min(R-1,Math.floor((y+rr)/cell));
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=(i+.5)*cell-x,dy=(j+.5)*cell-y;if(dx*dx+dy*dy<=rr*rr)put(i,j,h*.9,h*.3)}}}catch(e){}
    OB.n=n;OB.max=mx;
    if(!OB.tex)OB.tex=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,OB.tex);
    for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,R,R,0,gl.RG,gl.FLOAT,a);gl.activeTexture(gl.TEXTURE0)}
  let envKey='',envVal=null;
  function env(){
    if(!F.on)return null;
    if(E.shadows&&E.objShadows)objects();
    const key=[E.tod,E.fog,E.sun,E.sky,E.fogOn,E.shadows,E.objShadows,E.recv,obKey,mapM()].join();if(key===envKey)return envVal;envKey=key;
    const a=(E.tod-6)/12*Math.PI,el=Math.sin(a)*.906,ce=Math.sqrt(1-el*el),sun=[Math.cos(a)*ce,el,.4*ce],sl=Math.hypot(...sun);
    const dk=ss(-.02,.3,el),sk=Math.exp(-Math.pow((el-.02)/.17,2)),mix=n=>lerp(lerp(PAL[n][0],PAL[n][1],dk),PAL[n][2],sk*.85);
    const hz=mix('hz'),tone=mix('tone').map(v=>v*E.sun),vis=150*Math.pow(60,1-E.fog);
    const sd=sun.map(v=>v/sl);
    envVal={sun:sd,light:el>-.03?sd:sd.map(v=>-v),shadows:E.shadows,obj:E.shadows&&E.objShadows&&!!OB.tex,recv:E.shadows&&E.recv,sunGlow:ss(-.08,.05,el),night:ss(.06,-.2,el),hz,mid:mix('mid'),top:mix('top'),tone,fog:hz,
      k:E.fogOn&&E.fog>0?3/vis*mapM():0};
    return envVal}
  const fmtT=h=>{const m=Math.round(h*60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
  // the Sky panel: time of day, light, fog
  if(VP.bar){const wrap=document.createElement('span');wrap.className='vp-wrap';wrap.style.display='none';const btn=document.createElement('button');btn.type='button';btn.id='flySkyBtn';btn.textContent='Sky ▾';btn.title='Time of day, sky and distance fog for the fly camera';
    const pan=document.createElement('div');pan.className='vp-show';pan.id='flySky';pan.style.minWidth='250px';
    const row=(label,min,max,step,get,set,fmt)=>{const l=document.createElement('label');l.style.cssText='display:grid;grid-template-columns:92px 1fr 48px;gap:6px;align-items:center';const t=document.createElement('span');t.textContent=label;const i=document.createElement('input');i.type='range';i.min=min;i.max=max;i.step=step;const v=document.createElement('span');v.style.textAlign='right';
      i.oninput=()=>{set(+i.value);saveEnv();schedule();v.textContent=fmt(+i.value)};l.append(t,i,v);pan.append(l);return()=>{i.value=get();v.textContent=fmt(get())}};
    const tick=(label,get,set)=>{const l=document.createElement('label');const i=document.createElement('input');i.type='checkbox';i.onchange=()=>{set(i.checked);saveEnv();schedule()};l.append(i,' '+label);pan.append(l);return()=>i.checked=get()};
    const pre=document.createElement('div');pre.style.cssText='display:flex;gap:4px;margin-bottom:4px';
    for(const[n,h]of[['Dawn',6.3],['Noon',12.5],['Dusk',18.3],['Night',23.5]]){const b=document.createElement('button');b.type='button';b.textContent=n;b.style.flex='1';b.onclick=()=>{E.tod=h;saveEnv();schedule();F.panel.sync()};pre.append(b)}pan.append(pre);
    const syncs=[row('Time of day',0,24,.25,()=>E.tod,v=>E.tod=v,fmtT),row('Light strength',.3,1.6,.05,()=>E.sun,v=>E.sun=v,v=>Math.round(v*100)+'%'),
      row('Fog amount',0,1,.01,()=>E.fog,v=>E.fog=v,v=>Math.round(v*100)+'%'),tick('Show the sky',()=>E.sky,v=>E.sky=v),tick('Distance fog',()=>E.fogOn,v=>E.fogOn=v),tick('Sun shading and shadows on the ground',()=>E.shadows,v=>E.shadows=v),tick('Buildings, walls and trees cast shadows',()=>E.objShadows,v=>E.objShadows=v),tick('Buildings, walls and trees receive shadows',()=>E.recv,v=>E.recv=v)];
    const note=document.createElement('div');note.style.cssText='color:#8a97a4;font-size:11px;margin-top:4px;max-width:250px';note.textContent='Fog amount: 0 none, 100% thick (about 150 m of sight). The sun shades the ground and casts shadows from hills; buildings and plants cast and receive shadows.';pan.append(note);
    F.panel={sync:()=>syncs.forEach(s=>s())};F.panel.sync();
    btn.onclick=e=>{e.stopPropagation();F.panel.sync();pan.classList.toggle('open')};addEventListener('pointerdown',e=>{if(!wrap.contains(e.target))pan.classList.remove('open')});
    wrap.append(btn,pan);const fb=VP.bar.querySelector('#flyBtn');VP.bar.insertBefore(wrap,fb?fb.nextSibling:VP.bar.firstChild);F.sbtn=wrap}
  /* The sky: a full-screen gradient drawn right after the clear, before the ground, while flying. Each pixel's ray comes from the same
     lens the shaders use (x = ndc.x * max(aspect,1) / (2.6 zoom), y = ndc.y / (2.6 zoom * min(aspect,1))), so the horizon sits where the ground's far edge is. */
  let skyPr=null;
  function sky(){
    const ev=env();if(!ev||!E.sky||VP.state.mode==='wire')return;
    if(!skyPr){const mk=(t,src)=>{const sh=gl.createShader(t);gl.shaderSource(sh,src);gl.compileShader(sh);return sh};
      const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,'#version 300 es\nout vec2 n;void main(){vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));n=v*2.-1.;gl_Position=vec4(n,1.,1.);}'));
      gl.attachShader(p,mk(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec2 n;out vec4 o;uniform vec3 f,r,u;uniform vec2 k;uniform vec3 sun,hz,mid,top;uniform float glow,night;
void main(){vec3 d=normalize(f+r*(n.x/k.x)+u*(n.y/k.y));float e=d.y;
vec3 c=mix(hz,mid,smoothstep(0.,.22,e));c=mix(c,top,smoothstep(.15,.85,e));
c=mix(c,hz*.85,smoothstep(0.,-.25,e));
float s=max(dot(d,sun),0.);c+=mix(vec3(1.,.92,.75),vec3(1.,.6,.3),smoothstep(.3,0.,sun.y))*(pow(s,600.)*1.6+pow(s,12.)*.18+pow(s,3.)*.05*step(0.,sun.y))*glow;
vec3 g=floor(d*260.);c+=vec3(step(.9993,fract(sin(dot(g,vec3(12.9898,78.233,37.719)))*43758.5453)))*night*smoothstep(0.,.1,e);
o=vec4(c,1.);}`));
      gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){skyPr=-1;return}
      skyPr={p,f:gl.getUniformLocation(p,'f'),r:gl.getUniformLocation(p,'r'),u:gl.getUniformLocation(p,'u'),k:gl.getUniformLocation(p,'k'),sun:gl.getUniformLocation(p,'sun'),hz:gl.getUniformLocation(p,'hz'),mid:gl.getUniformLocation(p,'mid'),top:gl.getUniformLocation(p,'top'),glow:gl.getUniformLocation(p,'glow'),night:gl.getUniformLocation(p,'night')}}
    if(skyPr===-1)return;
    const d=dir(),a=Math.max(.01,glc.width/Math.max(1,glc.height)),z=2.6*v3.zoom,vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING),dt=gl.isEnabled(gl.DEPTH_TEST),bl=gl.isEnabled(gl.BLEND),cf=gl.isEnabled(gl.CULL_FACE);
    gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.useProgram(skyPr.p);
    gl.uniform3fv(skyPr.f,d.f);gl.uniform3fv(skyPr.r,d.r);gl.uniform3fv(skyPr.u,d.u);gl.uniform2f(skyPr.k,z/Math.max(a,1),z*Math.min(a,1));
    gl.uniform3fv(skyPr.sun,ev.sun);gl.uniform3fv(skyPr.hz,ev.hz);gl.uniform3fv(skyPr.mid,ev.mid);gl.uniform3fv(skyPr.top,ev.top);gl.uniform1f(skyPr.glow,ev.sunGlow);gl.uniform1f(skyPr.night,ev.night);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindVertexArray(vao);if(dt)gl.enable(gl.DEPTH_TEST);if(bl)gl.enable(gl.BLEND);if(cf)gl.enable(gl.CULL_FACE)}
  return{state:F,env,E,objStats:()=>({n:OB.n,max:OB.max,key:OB.key}),setEnv:(o)=>{Object.assign(E,o);saveEnv();schedule();if(F.panel)F.panel.sync()},sky,on:()=>F.on,enter,leave,toggle,walk,look,wheel,home,setFov,apply};
})();
