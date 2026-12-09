/* --- viewport: layouts, full screen, view modes and what is shown, as in Unreal --- */
// Layouts: Top (the 2D map), Front (a flat side view drawn by the 3D renderer with no perspective),
// 3D (perspective) and Split (2D and 3D side by side). View modes change how the 3D renderer and the
// map colour things: lit, unlit, wireframe, clay, collision and complexity (triangles per patch).
// The shaders read one uniform, vp = (flat view, height of the view's centre, view mode, wire cells).
v3.ortho=0;v3.oy=0;
const VP=(()=>{
  const MODES=[['lit','Lit','Alt+4','Colours with sun and shade'],['unlit','Unlit','Alt+3','Colours only, no shading'],['wire','Wireframe','Alt+2','The triangles of the ground, buildings and plants'],
    ['clay','Clay','Alt+5','Grey with sun and shade, to judge shapes'],['collision','Collision','Alt+C','What players collide with: each object in its own colour; grass, crops and wires have none'],
    ['cost','Complexity','Alt+8','Like shader complexity in Unreal: green is cheap to draw, red and white are heavy (triangles in each patch of map)']];
  const SIDES={front:[0,'Front (from the south)'],back:[Math.PI,'Back (from the north)'],left:[-Math.PI/2,'Left (from the west)'],right:[Math.PI/2,'Right (from the east)']};
  const CAMS=[['persp','Perspective','The 3D view (Alt+G)'],['top','Top','Looking straight down: the 2D map (Alt+J)'],['front','Front','Flat view from the south (Alt+H)'],['back','Back','Flat view from the north'],['left','Left','Flat view from the west'],['right','Right','Flat view from the east (Alt+K swaps Left and Right)']];
  const st={layout:'split',mode:'lit',side:'front',max:false,build:true,det:true};
  try{Object.assign(st,JSON.parse(localStorage.getItem('studioViewport')||'{}'))}catch(e){}
  st.max=false;
  const save=()=>{try{localStorage.setItem('studioViewport',JSON.stringify(st))}catch(e){}};
  const modeIndex=()=>Math.max(0,MODES.findIndex(m=>m[0]===st.mode));
  let persp=null;   // the perspective camera, kept while a flat view is shown

  /* ---- heat for the complexity view: triangles in each of 64 x 64 patches ---- */
  const HN=64;let heat=null,heatKey='',heatTex=null;
  const ramp=t=>{const s=[[0,[40,170,60]],[.35,[200,210,40]],[.6,[235,120,30]],[.8,[220,30,40]],[1,[255,235,245]]];for(let i=1;i<s.length;i++)if(t<=s[i][0]){const k=(t-s[i-1][0])/(s[i][0]-s[i-1][0]);return s[i-1][1].map((v,j)=>v+(s[i][1][j]-v)*k)}return s[s.length-1][1]};
  const triCount=new Map();const trisOf=shape=>{let n=triCount.get(shape);if(n===undefined){n=shape==='mesh'?0:prism(shape).length/12;triCount.set(shape,n)}return n};
  function heatGrid(){
    const key=[featVersion,typeof plantVersion!=='undefined'?plantVersion:0,mapM()].join();if(heat&&key===heatKey)return heat;heatKey=key;
    const g=new Float32Array(HN*HN),m=mapM(),at=(u,v,n)=>{const x=Math.min(HN-1,Math.max(0,u*HN|0)),y=Math.min(HN-1,Math.max(0,v*HN|0));g[y*HN+x]+=n};
    for(const p of pieces())at(p.x/m,p.y/m,p.shape==='mesh'?p.mf.length*2:trisOf(p.shape));
    try{const types=new Map(foliage.types.map(t=>[t.id,t])),per=new Map();for(const p of allPlants()){const t=types.get(p[2]);if(!t)continue;let n=per.get(t);if(n===undefined){n=treeTriangles(treeKind(t),false).length/12;per.set(t,n)}at(p[0],p[1],n)}}catch(e){}
    const area=(m/HN)**2;heat=new Uint8Array(HN*HN*4);
    for(let i=0;i<HN*HN;i++){const c=ramp(Math.min(1,Math.log10(1+g[i]/area*40)/3.2));heat.set([c[0],c[1],c[2],255],i*4)}
    if(gl){if(!heatTex)heatTex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,heatTex);
      for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,HN,HN,0,gl.RGBA,gl.UNSIGNED_BYTE,heat);gl.activeTexture(gl.TEXTURE0)}
    return heat}
  const heatAt=(u,v)=>{const h=heatGrid(),x=Math.min(HN-1,Math.max(0,u*HN|0)),y=Math.min(HN-1,Math.max(0,v*HN|0)),i=(y*HN+x)*4;return[h[i],h[i+1],h[i+2]]};

  /* ---- colours by mode ---- */
  const hash=t=>{let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return h>>>0};
  const hsl=(h,s,l)=>{const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))};return'#'+[f(0),f(8),f(4)].map(v=>v.toString(16).padStart(2,'0')).join('')};
  // the object a piece belongs to: a building, a wall run, a bridge
  const owner=p=>(p.name||'').replace(/_(roof|wall|win|door|base|part)\w*$/i,'');
  const marker=p=>!p.name;
  function hide(p){if(marker(p))return false;if(p.det?!st.det:!st.build)return true;return st.mode==='collision'&&(p.det===2||p.part==='rail'&&p.height<.3)}
  function colourOf(p){if(marker(p))return p.colour;
    if(st.mode==='collision')return hsl((hash(owner(p))%360)/360,.55,.58);
    if(st.mode==='clay')return'#c8c8c8';
    if(st.mode==='cost'){const c=heatAt(p.x/mapM(),p.y/mapM());return'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')}
    if(st.mode==='wire')return'#9fd6ff';
    return p.colour}
  // the top view: hidden pieces are skipped, the rest take the mode's colour
  function paint(p){if(hide(p))return null;const c=colourOf(p);return c===p.colour?p:{...p,colour:st.mode==='wire'?'#9fd6ff66':c}}
  // the ground's colour for one point of the map; sh is its sun and shade
  function ground(r,g,b,sh,x,y,wet){
    const m=st.mode;
    if(m==='unlit')return[Math.min(255,r/sh),Math.min(255,g/sh),Math.min(255,b/sh)];
    if(m==='clay'){const k=wet?150:205;return[k*sh,k*sh,(wet?175:205)*sh]}
    if(m==='collision')return wet?[70,95,120]:[150*sh,158*sh,150*sh];
    if(m==='cost'){const c=heatAt(x/(N-1),y/(N-1));return c.map(v=>v*(.65+.35*sh))}
    if(m==='wire'){const mh=maxH(),step=mh>300?20:10,band=v=>Math.floor(v*mh/step),i=y*N+x,h=H[i];
      const edge=band(h)!==band(H[y*N+Math.min(N-1,x+1)])||band(h)!==band(H[Math.min(N-1,y+1)*N+x]);return edge?[120,190,230]:wet?[16,24,34]:[22,26,31]}
    return[r,g,b]}

  /* ---- shader uniforms: called after each program is in use ---- */
  const locs=new WeakMap();
  function uniforms(pr){let l=locs.get(pr);if(!l){l={vp:gl.getUniformLocation(pr,'vp'),heat:gl.getUniformLocation(pr,'heat'),fogc:gl.getUniformLocation(pr,'fogc'),tone:gl.getUniformLocation(pr,'tone'),sunu:gl.getUniformLocation(pr,'sunu'),terr:gl.getUniformLocation(pr,'terr'),ob:gl.getUniformLocation(pr,'ob'),obk:gl.getUniformLocation(pr,'obk'),rcv:gl.getUniformLocation(pr,'rcv'),hm:gl.getUniformLocation(pr,'hm')};locs.set(pr,l)}
    if(st.mode==='cost')heatGrid();
    const cells=Math.min(N-1,Math.round(40*Math.max(1,v3.zoom)));
    if(l.vp)gl.uniform4f(l.vp,v3.ortho,v3.oy,modeIndex(),cells);
    const ev=typeof FLY!=='undefined'?FLY.env():null;   // fog and the light's colour while flying (fly.js)
    if(l.fogc)gl.uniform4f(l.fogc,ev?ev.fog[0]:0,ev?ev.fog[1]:0,ev?ev.fog[2]:0,ev?ev.k:0);if(l.tone)gl.uniform4f(l.tone,ev?ev.tone[0]:1,ev?ev.tone[1]:1,ev?ev.tone[2]:1,ev?1:0);if(l.sunu){const L=ev&&ev.shadows?ev.light:[0,1,0];gl.uniform4f(l.sunu,L[0],L[1],L[2],ev&&ev.shadows?1:0);gl.uniform4f(l.terr,maxH(),cellM(),mapM(),N);gl.uniform1i(l.ob,3);gl.uniform1f(l.obk,ev&&ev.obj?1:0);gl.uniform1f(l.rcv,ev&&ev.recv?1:0)}if(l.hm)gl.uniform1i(l.hm,0);if(l.heat)gl.uniform1i(l.heat,2)}
  const key=()=>st.mode+(st.build?1:0)+(st.det?1:0);

  /* ---- layouts ---- */
  function layout(v,quiet){
    if(!['top','front','3d','split'].includes(v))v='split';
    const flat=v==='front';
    if(flat&&!v3.ortho){persp={yaw:v3.yaw,pitch:v3.pitch,zoom:v3.zoom};v3.ortho=1;v3.pitch=0;v3.yaw=SIDES[st.side][0];v3.oy=surfaceY(getH(v3.x*(N-1),v3.z*(N-1)));v3.zoom=Math.max(2,v3.zoom)}
    else if(!flat&&v3.ortho){v3.ortho=0;v3.oy=0;if(persp)Object.assign(v3,persp)}
    st.layout=v;save();
    $('v2').style.display=v==='top'||v==='split'?'':'none';$('v3').style.display=v==='top'?'none':'';
    document.querySelectorAll('[data-v]').forEach(o=>o.classList.toggle('on',o.dataset.v===v));
    const tag=$('v3').querySelector('.tag');if(tag)tag.textContent=flat?SIDES[st.side][1].split(' ')[0]:'Perspective';document.body.classList.toggle('vp-split',v==='split');
    syncCam();
    if(!quiet){dispatchEvent(new Event('resize'));schedule()}}
  function side(s){if(!SIDES[s])return;st.side=s;save();if(v3.ortho){v3.yaw=SIDES[s][0];const tag=$('v3').querySelector('.tag');if(tag)tag.textContent=SIDES[s][1].split(' ')[0];schedule()}syncCam()}
  // the one camera list: Perspective, Top (the 2D map), and the four flat sides
  function camera(k){if(k==='persp')layout(st.layout==='split'?'split':'3d');else if(k==='top')layout('top');else if(SIDES[k]){side(k);layout('front')}}
  function syncCam(){if(typeof camSel==='undefined')return;camSel.value=st.layout==='top'?'top':st.layout==='front'?st.side:'persp';if(typeof splitBtn!=='undefined')splitBtn.classList.toggle('on',st.layout==='split')}
  function mode(m){if(!MODES.some(x=>x[0]===m)||m===st.mode)return;st.mode=m;save();modeSel.value=m;paintAll();schedule()}
  function maximise(on){st.max=on===undefined?!st.max:on;document.body.classList.toggle('vp-max',st.max);maxBtn.classList.toggle('on',st.max);maxBtn.title=st.max?'Back to the panels (F11 or Esc)':'Full screen viewport (F11)';
    if(!st.max&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    dispatchEvent(new Event('resize'));schedule()}

  /* ---- the bar in the top right corner of the viewport ---- */
  const el=(t,p={},...k)=>{const e=document.createElement(t);Object.assign(e,p);e.append(...k);return e};
  const bar=el('div',{id:'vpBar'});
  const nav=document.querySelector('main>nav');
  const ICON={top:'<svg viewBox="0 0 16 16"><rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M2.5 6.5h11M6.5 2.5v11"/></svg>',
    front:'<svg viewBox="0 0 16 16"><path d="M1.5 12.5h13M3 12.5l3-5 2.5 3L11 6l2.5 6.5"/></svg>',
    '3d':'<svg viewBox="0 0 16 16"><path d="M8 1.8l5.6 3.1v6.2L8 14.2l-5.6-3.1V4.9z M8 8l5.6-3.1M8 8v6.2M8 8L2.4 4.9"/></svg>',
    split:'<svg viewBox="0 0 16 16"><rect x="1.5" y="2.5" width="13" height="11" rx="1"/><path d="M8 2.5v11"/></svg>'};
  const LAY=[['top','Top','Top view: the 2D map (Alt+J)'],['front','Front','Front view: flat, from the side (Alt+H)'],['3d','3D','Perspective view (Alt+G)'],['split','2D + 3D','Top and perspective side by side']];
  const lay=el('div',{className:'vp-lay'});
  for(const[v,text,tip]of LAY){let b=nav&&nav.querySelector(`[data-v="${v==='top'?'2d':v}"]`);if(!b)b=el('button');b.dataset.v=v;b.type='button';b.className='';b.title=tip;b.innerHTML=ICON[v]+`<span>${text}</span>`;b.onclick=()=>layout(v);lay.append(b)}
  if(nav)nav.querySelectorAll('[data-v]').forEach(b=>b.remove());
  lay.style.display='none';   // the old layout buttons stay in the page (other code clicks them) but one list replaces them
  const camSel=el('select',{title:'Camera: Perspective, Top, Front, Back, Left or Right'});for(const[k,t,tip]of CAMS){const o=new Option(t,k);o.title=tip;camSel.add(o)}camSel.onchange=()=>{camera(camSel.value);camSel.blur()};
  const splitBtn=el('button',{type:'button',title:'Show the 2D map and the 3D view side by side'});splitBtn.innerHTML=ICON.split+'<span>2D + 3D</span>';splitBtn.onclick=()=>layout(st.layout==='split'?'3d':'split');
  const modeSel=el('select',{title:'View mode (Alt+2 wireframe, Alt+3 unlit, Alt+4 lit, Alt+5 clay, Alt+8 complexity, Alt+C collision)'});
  for(const[k,t,keyName,tip]of MODES){const o=new Option(`${t}  (${keyName})`,k);o.title=tip;modeSel.add(o)}modeSel.value=st.mode;modeSel.onchange=()=>{mode(modeSel.value);modeSel.blur()};
  // Show: what is drawn
  const showBtn=el('button',{type:'button',textContent:'Show ▾',title:'Choose what is drawn'}),showMenu=el('div',{className:'vp-show'});
  const tick=(text,get,set)=>{const i=el('input',{type:'checkbox'});const l=el('label',{},i,' '+text);const sync=()=>i.checked=get();i.onchange=()=>{set(i.checked);schedule()};showMenu.append(l);return sync};
  const box=id=>[()=>!!$(id)&&$(id).checked,v=>{if($(id)){$(id).checked=v;$(id).dispatchEvent(new Event('change'));$(id).dispatchEvent(new Event('input'))}}];
  const syncs=[tick('Buildings, walls and bridges',()=>st.build,v=>{st.build=v;save()}),tick('Street details',()=>st.det,v=>{st.det=v;save()}),
    tick('Plants and trees',...box('showPlants')),tick('Grid',...box('grid')),tick('Person for scale',...box('showFig')),
    tick('Lines and points in 3D',()=>{const t=$('tag3d');return!t||t.classList.contains('on')},v=>{const t=$('tag3d');if(t&&t.classList.contains('on')!==v)t.click()})];
  showBtn.onclick=e=>{e.stopPropagation();syncs.forEach(f=>f());showMenu.classList.toggle('open')};
  addEventListener('pointerdown',e=>{if(!showMenu.contains(e.target)&&e.target!==showBtn)showMenu.classList.remove('open')});
  const maxBtn=el('button',{type:'button',className:'vp-max-btn',title:'Full screen viewport (F11)'});maxBtn.innerHTML='<svg viewBox="0 0 16 16"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/></svg>';maxBtn.onclick=()=>maximise();
  bar.append(lay,camSel,splitBtn,modeSel,el('span',{className:'vp-wrap'},showBtn,showMenu),maxBtn);
  (document.querySelector('main')||document.body).append(bar);
  const css=el('style',{textContent:`
main{position:relative}
#vpBar{position:absolute;top:-25px;right:34px;z-index:6;display:flex;gap:4px;align-items:center;font:12px system-ui,sans-serif}
#vpBar button,#vpBar select{height:22px!important;padding-top:0!important;padding-bottom:0!important}
#vpBar button,#vpBar select{background:#1d1f22e6;color:#ddd;border:1px solid #3a3d42;border-radius:4px;padding:3px 7px;font:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:5px;height:26px}
#vpBar button:hover,#vpBar select:hover{border-color:#5a8fd6;color:#fff}
#vpBar button.on{background:#2f6fca;border-color:#4b8ae0;color:#fff}
#vpBar .vp-lay{display:flex;gap:0}#vpBar .vp-lay button{border-radius:0;margin-left:-1px}#vpBar .vp-lay button:first-child{border-radius:4px 0 0 4px}#vpBar .vp-lay button:last-child{border-radius:0 4px 4px 0}
#vpBar svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.3;stroke-linejoin:round;stroke-linecap:round}
#vpBar .vp-wrap{position:relative}
#vpBar .vp-show{display:none;position:absolute;right:0;top:30px;background:#1d1f22f2;border:1px solid #3a3d42;border-radius:6px;padding:6px 10px;min-width:220px;box-shadow:0 6px 20px #0008}
#vpBar .vp-show.open{display:block}#vpBar .vp-show label{display:flex;gap:6px;align-items:center;padding:3px 0;color:#ddd;white-space:nowrap;cursor:pointer}
body.vp-split #v3>.tag,body.vp-split #tag3d,body.vp-split #boostTag{top:40px!important}
body.vp-max main{position:fixed!important;inset:0!important;z-index:2000!important;width:auto!important;height:auto!important}
@media (max-width:900px){#vpBar .vp-lay span{display:none}}`});
  document.head.append(css);

  /* ---- keys, as in Unreal ---- */
  addEventListener('keydown',e=>{
    if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName||'')&&e.target.type!=='range'&&e.target.type!=='checkbox')return;
    if(e.key==='F11'){e.preventDefault();const on=!st.max;maximise(on);if(on&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});return}
    if(e.key==='Escape'&&st.max&&!(typeof draft!=='undefined'&&draft)){maximise(false);return}
    if(!e.altKey||e.ctrlKey||e.metaKey)return;
    const k=e.code;const go={KeyG:()=>layout('3d'),KeyH:()=>layout('front'),KeyJ:()=>layout('top'),KeyK:()=>{side(st.side==='right'?'left':'right');layout('front')},
      Digit2:()=>mode('wire'),Digit3:()=>mode('unlit'),Digit4:()=>mode('lit'),Digit5:()=>mode('clay'),Digit8:()=>mode('cost'),KeyC:()=>mode(st.mode==='collision'?'lit':'collision')}[k];
    if(go){e.preventDefault();go()}});
  addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&st.max)maximise(false)});

  return{state:st,modes:MODES,uniforms,key,hide,colourOf,paint,ground,heatGrid,layout,side,camera,mode,maximise,init:()=>layout(st.layout,true),bar};
})();
