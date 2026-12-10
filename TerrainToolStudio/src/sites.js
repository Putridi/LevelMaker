/* --- building library, sites (docks, quarry, timber yard, power plant, sewage works, hospital, radio mast) --- */
// Buildings saved from the Building Maker ("Send to terrain library") live in localStorage "studioBuildLib".
// They show up in the building list as "★ Name", can be placed one by one, used by the library village
// style, and can stand in for the main building of a site. A copy of each one used is kept inside the
// project (features.libs) so the project still opens on a computer that does not have the library.
function libStore(){try{return JSON.parse(localStorage.getItem('studioBuildLib'))||{}}catch(e){return{}}}
function syncLib(f){
  const store=libStore(),emb=(f||features).libs||{},names=new Set([...Object.keys(emb),...Object.keys(store)]),mix={};
  for(const k of Object.keys(BUILD))if(k.startsWith('lib:'))delete BUILD[k];
  for(const n of names){const L=store[n]||emb[n];if(!L||!L.parts)continue;
    BUILD['lib:'+n]={label:'★ '+n,w:[L.w,L.w],d:[L.d,L.d],h:L.h,roof:'flat',colour:'#9a9a9a',custom:n,lib:L};mix['lib:'+n]=1}
  STYLES.library={...STYLES.europe,label:'Your buildings (from the Building Maker)',mix:Object.keys(mix).length?mix:{house:1},first:undefined,out:undefined,wall:'none'};
}
const libNames=()=>Object.keys(BUILD).filter(k=>k.startsWith('lib:')).map(k=>[k.slice(4),'★ '+k.slice(4)]);
// The full-detail mesh of each library building, as the Building Maker exported it (IndexedDB "studioBuildMeshes",
// name -> {fbx,ver}). Exports use it in place of the simplified parts when its version matches the building's.
const LIBFULL=new Map();
function loadLibFull(){try{const q=indexedDB.open('studioBuildMeshes',1);q.onupgradeneeded=()=>q.result.createObjectStore('m');
  q.onsuccess=()=>{const db=q.result;const c=db.transaction('m').objectStore('m').openCursor();c.onsuccess=()=>{const k=c.result;if(!k){db.close();return}const v=k.value||{};LIBFULL.set(k.key,{fbx:v.fbx,col:v.col,ver:v.ver});k.continue()}}}catch(e){}}
function libFull(type){if(typeof type!=='string'||!type.startsWith('lib:'))return null;const n=type.slice(4),e=LIBFULL.get(n),L=(features.libs&&features.libs[n])||(BUILD[type]&&BUILD[type].lib);
  if(!e||!L||e.ver!==L.ver)return null;return{fbx:e.fbx,size:{w:L.w,d:L.d,h:L.h}}}
loadLibFull();
// the procedural tools (houses along roads, villages, farm fields, cities) can mix in library buildings:
// owner.lib is the share (0..1) and owner.libPick one name, or '' for any of them. With no share the
// random sequence is untouched, so existing layouts come out the same.
function libMix(owner,r,pick){const share=+(owner&&owner.lib)||0;if(!(share>0))return pick;
  const set=(owner.libSet||[]).map(n=>'lib:'+n).filter(k=>BUILD[k]);
  const keys=set.length?set:Object.keys(BUILD).filter(k=>k.startsWith('lib:')&&(!owner.libPick||k==='lib:'+owner.libPick));if(!keys.length)return pick;
  return()=>r()<share?keys[Math.floor(r()*keys.length)]:pick()}
// the "Drag your own buildings here" area of the road, village, city and farm panels: buildings dragged in from the
// Content Browser (Ctrl+Space) are the ones the tool then uses
function libDrop(o){
  o.libSet=Array.isArray(o.libSet)?o.libSet:[];
  const box=el('div',{className:'libdrop'});box.style.cssText='border:1px dashed #5b8fc7;border-radius:6px;padding:8px;margin:4px 0;min-height:38px;color:#9fb0c3;font-size:12px';
  const hint=el('div',{textContent:o.libSet.length?'Drop more of your buildings here. Only these are used.':'Drag your own buildings here from the Content Browser (Ctrl+Space). Nothing dropped = any of your buildings.'});box.append(hint);
  for(const n of o.libSet){const chip=el('span',{textContent:'★ '+n+'  '});chip.style.cssText='display:inline-block;margin:4px 4px 0 0;padding:2px 6px;background:#2c3641;border:1px solid #435062;border-radius:10px;color:#d8dee6';
    const x=el('button',{type:'button',textContent:'✕',title:'Remove'});x.style.cssText='border:0;background:none;color:#e5534b;cursor:pointer;padding:0 2px';x.onclick=()=>change(()=>{o.libSet=o.libSet.filter(k=>k!==n)});chip.append(x);box.append(chip)}
  const ok=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('application/x-studio-asset');
  box.ondragover=e=>{if(ok(e)){e.preventDefault();e.dataTransfer.dropEffect='copy';box.style.background='#243246'}};box.ondragleave=()=>{box.style.background=''};
  box.ondrop=e=>{box.style.background='';if(!ok(e))return;e.preventDefault();let a=null;try{a=JSON.parse(e.dataTransfer.getData('application/x-studio-asset'))}catch(x){}
    if(!a||a.kind!=='building')return;change(()=>{syncLib();if(!BUILD['lib:'+a.name])return;if(!o.libSet.includes(a.name))o.libSet.push(a.name);if(!(+o.lib>0))o.lib=.6})};
  return box}
function libFields(range,choose,o){o.lib??=0;o.libSet??=[];const L=libNames();
  return[range('Your buildings mixed in',0,1,.05,o,'lib'),libDrop(o),...(L.length&&!o.libSet.length?[choose('Or only this one',[['','Any of them'],...L],o.libPick||'',v=>o.libPick=v)]:[])]}
// buildings dragged out of the Content Browser onto the map (top or perspective view)
function placeTypeBuilding(type,u,v){const B=BUILD[type];if(!B)return;change(()=>{const b={type,u,v,rot:0,w:(B.w[0]+B.w[1])/2,d:B.round?(B.w[0]+B.w[1])/2:(B.d[0]+B.d[1])/2,h:B.h,roof:B.roof,blend:opt.house.blend,yard:'none',margin:4,yardH:1.8,gate:true};features.buildings.push(b);sel={type:'buildings',o:b}})}
function placeLibBuilding(name,u,v){syncLib();const t='lib:'+name,B=BUILD[t];if(!B){if(window.Studio)Studio.say('That building is not in the library any more.');return}
  change(()=>{const b={type:t,u,v,rot:0,w:B.w[0],d:B.d[0],h:B.h,roof:'flat',blend:4,yard:'none',margin:4,yardH:1.8,gate:true};features.buildings.push(b);sel={type:'buildings',o:b}})}
addEventListener('load',()=>{
  const MIME='application/x-studio-asset',ok=e=>e.dataTransfer&&[...e.dataTransfer.types].includes(MIME);
  for(const id of['v2','v3']){const host=document.getElementById(id);if(!host)continue;
    host.addEventListener('dragover',e=>{if(ok(e)){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
    host.addEventListener('drop',e=>{if(!ok(e))return;e.preventDefault();let a=null;try{a=JSON.parse(e.dataTransfer.getData(MIME))}catch(x){}
      if(!a)return;const g=id==='v3'?pick(e):toGrid(e);if(!g){if(window.Studio)Studio.say('Drop it on the map.');return}
      const u=g[0]/(N-1),v=g[1]/(N-1);
      if(a.kind==='building')placeLibBuilding(a.name,u,v);
      else if(a.kind==='engine'&&a.what==='building')placeTypeBuilding(a.type,u,v);
      else if(a.kind==='engine'&&a.what==='site')change(()=>{opt.site.kind=a.type;placeSite(u,v)})})}
  // Content Browser > Engine: everything built into the program, by folder. Double-click uses it (picks the tool and the
  // kind); buildings and sites can also be dragged onto the map.
  if(window.Studio)Studio.content.engine=()=>{const use=(tool,fn)=>()=>{try{fn&&fn()}catch(e){}setTool(tool);try{showFields()}catch(e){}};const out=[];
    const names=o=>Object.entries(o).filter(([k])=>!k.startsWith('lib:'));
    out.push({folder:'Buildings',items:names(BUILD).map(([k,b])=>({name:b.label||k,sub:`${Math.round((b.w[0]+b.w[1])/2)} × ${Math.round(((b.d||b.w)[0]+(b.d||b.w)[1])/2)} × ${b.h} m`,colour:b.colour,tip:'Drag onto the map to place one, or double-click to pick it in the Building tool.',drag:{kind:'engine',what:'building',type:k},act:use('fhouse',()=>{const h=opt.house;Object.assign(h,{type:k,w:(b.w[0]+b.w[1])/2,d:b.round?(b.w[0]+b.w[1])/2:(b.d[0]+b.d[1])/2,h:b.h,roof:b.roof})})}))});
    out.push({folder:'Sites',items:Object.entries(SITES).map(([k,x])=>({name:x.label,sub:'site',colour:'#7a8a99',tip:(x.note||'')+'\nDrag onto the map to place it, or double-click to pick it in the Site tool.',drag:{kind:'engine',what:'site',type:k},act:use('fsite',()=>{opt.site.kind=k})}))});
    out.push({folder:'Roads and tracks',items:Object.entries(PATHS).map(([k,x])=>({name:x.label,sub:`${x.width} m wide`,colour:x.colour||'#555a60',tip:'Double-click to draw this kind of road, track or river.',act:use('froad',()=>{opt.roadKind=k})}))});
    out.push({folder:'Walls and fences',items:Object.entries(WALLS).map(([k,x])=>({name:x.label,sub:`${x.height} m high`,colour:x.colour,tip:'Double-click to draw this kind of wall or fence.',act:use('fwall',()=>{opt.wallKind=k})}))});
    out.push({folder:'Bridges',items:Object.entries(BRIDGES).map(([k,x])=>({name:x.label,sub:`${x.width} m wide`,colour:x.colour||'#9a9388',tip:'Double-click to build this kind of bridge.',act:use('fbridge',()=>{Object.assign(opt.bridge,{style:k,width:x.width,arch:x.arch,thick:x.thick,rail:x.rail,piers:x.piers})})}))});
    if(typeof DAM_STYLES!=='undefined')out.push({folder:'Dams',items:Object.entries(DAM_STYLES).filter(([k])=>k!=='auto').map(([k,x])=>({name:String(x.label).split(' (')[0],sub:'dam',colour:'#b9b4a8',tip:'Double-click to build this style of dam.',act:use('fdam',()=>{(opt.dam??={depth:14}).style=k})}))});
    out.push({folder:'Plants and trees',items:Object.entries(TREES).map(([k,x])=>({name:x[0],sub:x[1],colour:x[2],tip:'Double-click to plant woodland.',act:use('fforest')}))});
    if(typeof DET!=='undefined'&&DET.assetNames)out.push({folder:'Street details',items:DET.assetNames().map(k=>({name:k.replace(/_/g,' '),sub:'street detail',colour:'#8f8a80',tip:'Cars, lamps, benches, bins, stalls and more. Double-click to open the Street details tool; they are placed in areas you draw.',act:use('fdetail')}))});
    return out};
  if(window.Studio){Studio.on('content',()=>{syncLib();loadLibFull();try{showFields()}catch(e){}});Studio.on('content:place',n=>placeLibBuilding(n,v2.x,v2.y))}
});
// copies the library data of every placed library building into the project
function adoptLibs(){
  features.libs=features.libs||{};
  for(const b of features.buildings)if(typeof b.type==='string'&&b.type.startsWith('lib:')){const n=b.type.slice(4);if(!features.libs[n]&&BUILD[b.type])features.libs[n]=BUILD[b.type].lib}
}
function refreshLibs(){loadLibFull();const st=libStore();change(()=>{features.libs=features.libs||{};for(const n of Object.keys(features.libs))if(st[n])features.libs[n]=st[n];syncLib()})}
// a library building is a list of parts, each [shape,x,y,z,len,depth,height,yaw,colour]; they follow the building's size sliders
function customKit(b,t,put){
  const L=(features.libs&&features.libs[t.custom])||t.lib;if(!L||!L.parts)return;
  const sx=b.w/L.w,sy=b.d/L.d,sz=b.h/L.h;
  for(const[shape,x,y,z,len,depth,height,yaw,colour]of L.parts){
    const turned=Math.abs(Math.sin(yaw))>.7;
    put(x*sx,y*sy,{shape,len:len*(turned?sy:sx),depth:depth*(turned?sx:sy),height:height*sz,lift:z*sz,yaw:b.rot+yaw,colour});
  }
}

/* --- damage: a building with b.ruin between 0 and 1 is drawn as a ruin (0.35 = broken walls, 1 = flat rubble) --- */
function ruinKit(b,t,colour,put){
  const q=clamp(b.ruin,0,1),r=rng(Math.floor((b.u*7919+b.v*104729)*9973)),w=b.w,d=b.d,h=b.h,col=colour||t.colour||'#9a948a';
  put(0,0,{len:w,depth:d,height:.25,colour:'#7d7a73'});
  for(const[x,y,L,turn]of[[0,d/2-.15,w,0],[0,-d/2+.15,w,0],[w/2-.15,0,d,1],[-w/2+.15,0,d,1]]){
    const n=Math.max(1,Math.round(L/3));
    for(let i=0;i<n;i++){if(r()<q*.85)continue;const seg=L/n,hh=h*(1-q)*(.3+.7*r());if(hh<.4)continue;const c=((i+.5)/n-.5)*L;
      put(turn?x:x+c,turn?y+c:y,{len:turn?.3:seg*.96,depth:turn?seg*.96:.3,height:hh,lift:.25,colour:col})}}
  const heaps=2+Math.round(q*5);
  for(let i=0;i<heaps;i++)put((r()-.5)*w*.8,(r()-.5)*d*.8,{len:1.2+r()*2.5,depth:1+r()*2,height:.3+r()*.7*(.5+q),lift:.25,yaw:b.rot+r()*3,colour:['#8a857c','#6f6b64','#a39d92'][i%3]});
}
// damages a share of the buildings added since index n0
function ruinFrom(n0,amount,seed){
  if(!(amount>0))return;const r=rng(seed*53+9);
  for(let i=n0;i<features.buildings.length;i++){const b=features.buildings[i],t=BUILD[b.type];if(!t||t.flat||t.soft||t.site==='slab'||t.site==='runway'||t.military==='pad')continue;if(r()<amount)b.ruin=+clamp(.35+r()*.65).toFixed(2)}
}
/* --- site parts: each one is a block-out kit like the buildings above --- */
const CONTAINER_COLOURS=['#b5452f','#2f5fa0','#d4a62c','#3d7a4a','#8a8c90','#c26a2c','#4b3f6a','#a8322d'];
function siteKit(b,t,colour,put){
  if(siteArt(b,t,colour,put))return;
  const w=b.w,d=b.d,h=b.h,tone=b.tone||0,k=t.site,S=(o)=>({shape:'cyl',...o});
  if(k==='container'){const n=Math.max(1,Math.round(h/2.6));
    for(let i=0;i<n;i++){put(0,0,{len:w,depth:d,height:2.55,lift:i*2.6,colour:CONTAINER_COLOURS[(tone+i*3)%CONTAINER_COLOURS.length]});put(w/2,0,{len:.06,depth:d*.92,height:2.2,lift:i*2.6+.17,colour:'#262626'})}return}
  if(k==='crane'){const hh=h*.6,lx=w/2-.5;
    for(const i of[-1,1])for(const j of[-1,1])put(i*lx,j*(d/2-.5),{len:1,depth:1,height:hh,colour:'#c9a02b'});
    for(const j of[-1,1])put(0,j*(d/2-.5),{len:w,depth:1.1,height:1.2,lift:hh,colour:'#c9a02b'});
    put(0,13,{len:3,depth:d+26,height:1.6,lift:hh+1.2,colour:'#d8b231'});put(0,0,{len:3.6,depth:3.6,height:2.6,lift:hh+2.8,colour:'#7a7d80'});
    put(0,-d/2-1,{len:5,depth:5,height:3,lift:hh+1.2,colour:'#555a5e'});return}
  if(k==='slab'){put(0,0,{len:w,depth:d,height:h,colour});return}
  if(k==='logs'){const n=Math.max(2,Math.round(h/.5)),c=['#7a5a3a','#6a4c30','#8a6a45','#74543a'];
    for(let i=0;i<n;i++){const inset=Math.min(.5,i*.08);put(0,0,{len:w-inset*2,depth:d-inset,height:.5,lift:i*.5,colour:c[(tone+i)%4]})}
    for(const s of[-1,1]){put(s*(w/2+.02),0,{len:.05,depth:d*.9,height:h*.9,colour:'#b98f5a'});for(const j of[-1,1])put(s*(w/2+.1),j*(d/2),{len:.2,depth:.2,height:h*1.1,colour:'#4a3a2a'})}return}
  if(k==='timber'){const n=Math.max(1,Math.round(h/.8));
    for(const x of[-.4,0,.4])put(x*w,0,{len:.3,depth:d,height:.4,colour:'#6a5a46'});
    for(let i=0;i<n;i++)put(0,0,{len:w,depth:d,height:.78,lift:.4+i*.8,colour:['#d2b27a','#c8a86c','#dcbf88'][(tone+i)%3]});return}
  if(k==='sawmill'){put(0,0,{len:w,depth:d,height:h,colour});put(0,0,{shape:'gable',len:w+.6,depth:d+.8,height:d*.22,lift:h,colour:'#6e7378'});
    put(0,0,{len:w*.5,depth:2,height:1.2,lift:h+d*.22,colour:'#5a5e62'});put(0,d/2+4,{len:w*.7,depth:8,height:.3,lift:h*.55,colour:'#6e7378'});
    for(const i of[-1,0,1])put(i*w*.3,d/2+7.8,{len:.3,depth:.3,height:h*.55,colour:'#554a3c'});put(w/2,0,{len:.1,depth:5,height:4.5,colour:'#3a2c20'});return}
  if(k==='openshed'){const n=Math.max(2,Math.round(w/6));
    for(let i=0;i<=n;i++)for(const j of[-1,1])put((i/n-.5)*(w-.6),j*(d/2-.2),{len:.3,depth:.3,height:h,colour:'#6a5238'});
    put(0,0,{shape:'gable',len:w+.6,depth:d+.8,height:d*.2,lift:h,colour:'#6e7378'});return}
  if(k==='crusher'){put(0,0,{len:w,depth:d,height:h*.55,colour});put(0,0,{len:w*.6,depth:d*.6,height:h*.45,lift:h*.55,colour:'#7b7e72'});
    put(0,0,{len:w*.8,depth:d*.8,height:.8,lift:h,colour:'#59605a'});put(-w/2-1,0,{len:2,depth:d*.5,height:2.4,colour:'#4a4a45'});return}
  if(k==='conveyor'){for(let x=-w/2+1.5;x<w/2;x+=6)put(x,0,{len:.4,depth:.5,height:h,colour:'#555'});put(0,0,{len:w,depth:1.2,height:.5,lift:h,colour:'#44464a'});return}
  if(k==='pile'){put(0,0,{shape:'cone',len:w,depth:d,height:h,colour});return}
  if(k==='cooling'){put(0,0,S({len:w,depth:w,height:h*.5,colour}));put(0,0,S({len:w*.72,depth:w*.72,height:h*.38,lift:h*.5,colour:'#b2b0a9'}));put(0,0,S({len:w*.82,depth:w*.82,height:h*.12,lift:h*.88,colour:'#aaa8a1'}));return}
  if(k==='stack'){const seg=h/4,c=['#b8473a','#e8e6e0'];for(let i=0;i<4;i++)put(0,0,S({len:w*(1-i*.12),depth:w*(1-i*.12),height:seg+.05,lift:i*seg,colour:c[i%2]}));return}
  if(k==='tank'){put(0,0,S({len:w,depth:w,height:h,colour}));put(0,0,S({len:w*1.03,depth:w*1.03,height:.35,lift:h,colour:'#7c7e7a'}));put(0,0,S({len:w*1.02,depth:w*1.02,height:.3,lift:h*.5,colour:'#a9a8a2'}));return}
  if(k==='digester'){put(0,0,S({len:w,depth:w,height:h,colour}));put(0,0,{shape:'dome',len:w,depth:w,height:w*.45,lift:h,colour:'#a9a9a2'});return}
  if(k==='clarifier'){put(0,0,S({len:w,depth:w,height:h,colour}));put(0,0,S({len:w-1.6,depth:w-1.6,height:.05,lift:h,colour:'#4d6b64'}));put(0,0,{len:w-.6,depth:.5,height:.4,lift:h+.05,colour:'#888b88'});return}
  if(k==='basin'){put(0,0,{len:w,depth:d,height:h,colour});put(0,0,{len:w-1,depth:d-1,height:.05,lift:h,colour:'#4d6b64'});return}
  if(k==='pylon'){for(const i of[-1,1])for(const j of[-1,1])put(i*w*.28,j*w*.28,{len:.3,depth:.3,height:h,colour});
    for(const f of[.7,.85,1])put(0,0,{len:.3,depth:w*(1.9-f*.5),height:.3,lift:h*f-.3,colour:'#7a7f83'});put(0,0,{len:w*.6,depth:w*.6,height:.25,lift:h*.4,colour:'#7a7f83'});return}
  if(k==='trafo'){put(0,0,{len:w,depth:d,height:h*.7,lift:.4,colour});for(const x of[-.3,0,.3])put(x*w,0,S({len:.5,depth:.5,height:h*.35,lift:h*.7+.4,colour:'#b8b3a8'}));return}
  if(k==='mast'){const n=6;
    for(let i=0;i<n;i++){const half=w/2*(1-i/n*.82),seg=h/n;
      for(const x of[-1,1])for(const y of[-1,1])put(x*half,y*half,{len:.25,depth:.25,height:seg+.05,lift:i*seg,colour:i%2?'#e8e8e4':'#c8362c'});
      put(0,0,{len:half*2,depth:.15,height:.15,lift:i*seg+seg*.5,colour:'#a9a9a5'});put(0,0,{len:.15,depth:half*2,height:.15,lift:i*seg+seg*.5,colour:'#a9a9a5'})}
    put(0,0,{len:.5,depth:.5,height:h*.1,lift:h,colour:'#d8d8d4'});return}
  if(k==='hospital'){const floors=Math.max(1,Math.round(h/3.6)),fh=h/floors;
    put(0,0,{len:w,depth:d,height:h,colour});
    for(let i=0;i<floors;i++)for(const s of[-1,1])put(0,s*(d/2+.03),{len:w*.92,depth:.1,height:1.3,lift:i*fh+1.1,colour:'#38505c'});
    put(0,0,{len:w+.5,depth:d+.5,height:.4,lift:h,colour:'#d4d2ca'});put(w*.2,0,{len:w*.18,depth:d*.5,height:2.2,lift:h+.4,colour:'#8a8d8a'});
    put(0,d/2+2.2,{len:Math.min(10,w*.3),depth:4.4,height:.35,lift:3.6,colour:'#c9c7bf'});for(const i of[-1,1])put(i*Math.min(4.6,w*.14),d/2+4,{len:.3,depth:.3,height:3.6,colour:'#c9c7bf'});
    put(0,d/2+.06,{len:3,depth:.08,height:.9,lift:h-2.6,colour:'#c8302b'});put(0,d/2+.06,{len:.9,depth:.08,height:3,lift:h-3.6,colour:'#c8302b'});return}
  if(k==='runway'){put(0,0,{len:w,depth:d,height:h,colour});for(let x=-w/2+25;x<w/2-20;x+=30)put(x,0,{len:15,depth:.9,height:.04,lift:h,colour:'#e8e8e4'});
    for(const s of[-1,1]){put(s*(w/2-6),0,{len:12,depth:d*.8,height:.04,lift:h,colour:'#e8e8e4'});for(let j=-3;j<=3;j++)put(s*(w/2-4),j*d*.1,{len:10,depth:1,height:.05,lift:h,colour:'#e8e8e4'})}return}
  if(k==='plane'){put(0,0,{len:w,depth:d*.09,height:d*.09,lift:1,colour:'#e6e6e2'});put(w*.05,0,{len:w*.16,depth:d,height:.3,lift:1.1,colour:'#d4d6d6'});
    put(-w*.44,0,{len:w*.12,depth:d*.32,height:.25,lift:1.3+h*.3,colour:'#d4d6d6'});put(-w*.44,0,{len:w*.1,depth:.25,height:h*.4,lift:1.1,colour:'#c0c4c4'});
    for(const j of[-1,1])put(w*.05,j*d*.2,{len:w*.1,depth:d*.05,height:d*.05,lift:.7,colour:'#8a8d8e'});return}
  if(k==='tower'){put(0,0,{len:w,depth:d,height:h*.8,colour});put(0,0,{len:w*1.9,depth:d*1.9,height:h*.18,lift:h*.8,colour:'#3a4f5a'});put(0,0,{len:w*2.1,depth:d*2.1,height:.35,lift:h*.98,colour:'#b9b7b0'});put(0,0,{len:.2,depth:.2,height:4,lift:h+.35,colour:'#c8362c'});return}
  if(k==='terminal'){put(0,0,{len:w,depth:d,height:h,colour});put(0,d/2+.03,{len:w*.94,depth:.1,height:h*.55,lift:1.2,colour:'#38505c'});put(0,0,{len:w+1,depth:d+1,height:.5,lift:h,colour:'#8a8d90'});
    put(0,d/2+3,{len:w*.5,depth:6,height:.4,lift:h*.65,colour:'#9a9d9e'});for(const i of[-1,0,1])put(i*w*.2,d/2+5.6,{len:.4,depth:.4,height:h*.65,colour:'#7a7d80'});return}
  if(k==='hangar'){put(0,0,{len:w,depth:d,height:h,colour});put(0,0,{shape:'gable',len:w+.6,depth:d+.6,height:d*.18,lift:h,colour:'#7a8084'});put(w/2,0,{len:.15,depth:d*.8,height:h*.85,colour:'#4a4f52'});return}
  if(k==='bale'){const n=Math.max(1,Math.round(w/1.6));for(let i=0;i<n;i++)for(let j=0;j<Math.max(1,Math.round(d/1.6));j++)put((i-(n-1)/2)*1.6,(j-(Math.max(1,Math.round(d/1.6))-1)/2)*1.6,S({len:1.45,depth:1.45,height:h*.4,colour:i%2?'#d2b25a':'#c9a850'}));return}
  if(k==='izba'){   // Russian village house: front gable, log or board walls, carved white window frames, chimney, side porch
    const dark=t.board?'#4f5a46':'#3f2e20',rise=Math.min(4.2,w*.55),trim=t.trim||'#efece4',roofC=t.roofColour||'#6a665f',front=d/2,yawG=b.rot+Math.PI/2;
    put(0,0,{len:w+.3,depth:d+.3,height:.35,colour:'#5a5046'});put(0,0,{len:w,depth:d,height:h,lift:.3,colour});
    if(!t.board){const n=Math.floor(h/.36);for(let i=1;i<n;i++){const z=.3+i*.36;for(const s2 of[-1,1])put(s2*(w/2+.02),0,{len:.05,depth:d+.1,height:.07,lift:z,colour:dark});put(0,front+.02,{len:w+.1,depth:.05,height:.07,lift:z,colour:dark})}}
    put(0,0,{shape:'gable',len:d+1,depth:w+1.1,height:rise,lift:h+.3,colour:roofC,yaw:yawG});
    for(let i=0;i<5;i++)put(0,front+.03,{len:w*(1-(i+.6)/5.2)+.1,depth:.06,height:rise/5+.02,lift:h+.3+i*rise/5,colour:t.board?colour:'#5b4a3a'});   // boarded gable end, stepped to follow the roof
    put(0,front+.06,{len:.55,depth:.08,height:.7,lift:h+.3+rise*.22,colour:'#2b343c'});put(0,front+.04,{len:.8,depth:.06,height:1,lift:h+.3+rise*.2,colour:trim});
    const win=(x,y,turn,nx,ny)=>{const ww=.95,wh=1.3,z=1.1;   // glass, frame, pediment, apron
      put(x+nx*.02,y+ny*.02,{len:turn?.08:ww,depth:turn?ww:.08,height:wh,lift:z,colour:'#2b343c'});
      put(x,y,{len:turn?.05:ww+.36,depth:turn?ww+.36:.05,height:wh+.3,lift:z-.15,colour:trim});put(x+nx*.04,y+ny*.04,{len:turn?.08:ww,depth:turn?ww:.08,height:wh,lift:z,colour:'#2b343c'});
      put(x+nx*.05,y+ny*.05,{len:turn?.14:ww+.5,depth:turn?ww+.5:.14,height:.22,lift:z+wh+.15,colour:trim});put(x+nx*.05,y+ny*.05,{len:turn?.14:ww+.3,depth:turn?ww+.3:.14,height:.24,lift:z-.4,colour:trim})};
    for(const i of[-1,0,1])win(i*w*.3,front,0,0,1);
    const sides=Math.max(1,Math.round(d/4.2));for(let j=0;j<sides;j++)for(const s2 of[-1,1])win(s2*w/2,(-d/2)+(j+.5)*d/sides*.95+.4,1,s2,0);
    put(w/2+1.1,-d*.12,{len:2.2,depth:2.4,height:.25,colour:'#6a5238'});put(w/2+1.1,-d*.12,{len:2.4,depth:2.6,height:.2,lift:2.3,colour:roofC});for(const j of[-1,1])put(w/2+2,-d*.12+j*1.1,{len:.14,depth:.14,height:2.3,colour:'#5a4632'});
    put(w*.12,-d*.2,{len:.7,depth:.7,height:rise+1.2,lift:h+.3,colour:'#8a5a48'});return}
  if(k==='logbarn'){const rise=Math.min(5,w*.55),roofC=t.roofColour||'#8a8d86',dark='#4a3a2c';
    put(0,0,{len:w,depth:d,height:h,colour});for(let i=1;i<Math.floor(h/.4);i++){for(const s2 of[-1,1])put(s2*(w/2+.02),0,{len:.05,depth:d+.1,height:.08,lift:i*.4,colour:dark});put(0,d/2+.02,{len:w+.1,depth:.05,height:.08,lift:i*.4,colour:dark})}
    put(0,0,{shape:'gable',len:d+1.2,depth:w+1.6,height:rise,lift:h,colour:roofC,yaw:b.rot+Math.PI/2});put(0,d/2+.05,{len:w*.42,depth:.1,height:h*.85,colour:'#5a4632'});for(let i=0;i<5;i++)put(0,d/2+.03,{len:w*(1-(i+.6)/5.2)+.1,depth:.06,height:rise/5+.02,lift:h+i*rise/5,colour:'#6a553f'});return}
  if(k==='garagerow'){   // one row of lock-up garages; the doors face +y (the lane)
    const bays=Math.max(1,Math.round(w/3.2)),bw=w/bays,DOORS=['#9b2f2a','#b34a3a','#3f5f8a','#4a6fa0','#6a7d86','#4f6b4a','#8a8a86','#7a3b3b','#c9a02b','#6a4f3a','#a8a8a2'];
    put(0,0,{len:w,depth:d,height:h,colour});put(0,0,{len:w+.2,depth:d+.2,height:.25,colour:'#8a857b'});
    put(0,0,{shape:'gable',len:w+.4,depth:d+.8,height:.55,lift:h,colour:'#44464a'});
    put(0,d/2+.4,{len:w+.2,depth:.8,height:.12,lift:h-.1,colour:'#3a3c40'});
    for(let i=0;i<bays;i++){const x=(i+.5)*bw-w/2,k2=((tone*131+i*17)%100);
      put(x,d/2+.03,{len:bw*.94,depth:.06,height:2.55,colour:'#8d887e'});
      put(x,d/2+.06,{len:bw*.8,depth:.08,height:2.3,lift:.05,colour:k2%13===0?'#1f1f1f':DOORS[(tone+i*3+k2)%DOORS.length]});
      if(k2%7===0)put(x+bw*.2,d/2+.12,{len:.2,depth:.06,height:.3,lift:.9,colour:'#3a3a38'})}
    return}
  if(k==='kiosk'){put(0,0,{len:w,depth:d,height:h,colour});put(0,d/2+.03,{len:w*.7,depth:.08,height:1,lift:1,colour:'#2d3d46'});put(0,d/2+.5,{len:w*.9,depth:1.1,height:.12,lift:2.2,colour:['#a33a2c','#2f5f87','#3d7a4a','#c9a02b'][tone%4]});put(0,0,{len:w+.3,depth:d+.3,height:.15,lift:h,colour:'#55585a'});return}
  if(k==='busstop'){for(const i of[-1,1])put(i*(w/2-.1),-d/2+.1,{len:.12,depth:.12,height:2.5,colour:'#5a5e62'});put(0,0,{len:w,depth:d,height:.12,lift:2.5,colour:'#7a8a8f'});put(0,-d/2+.1,{len:w,depth:.06,height:1.4,lift:.9,colour:'#7f9aa6'});put(0,-d/2+.5,{len:w*.6,depth:.4,height:.08,lift:.5,colour:'#6a5238'});return}
  if(k==='substation'){put(0,0,{len:w,depth:d,height:h,colour});put(0,0,{shape:'gable',len:w+.3,depth:d+.3,height:.5,lift:h,colour:'#4a4d50'});put(0,d/2+.03,{len:w*.4,depth:.06,height:h*.8,colour:'#3a3d40'});for(const x of[-.3,.3])put(x*w,d/2+.03,{len:.5,depth:.05,height:.4,lift:h*.7,colour:'#555'});return}
  if(k==='watertower'){const lh=h*.6;for(const i of[-1,1])for(const j of[-1,1])put(i*w*.3,j*w*.3,{len:.35,depth:.35,height:lh,colour:'#8a8d90'});put(0,0,{len:w*.9,depth:w*.9,height:.4,lift:lh,colour:'#7a7d80'});put(0,0,S({len:w,depth:w,height:h*.32,lift:lh+.4,colour}));put(0,0,{shape:'cone',len:w*1.05,depth:w*1.05,height:h*.08,lift:lh+.4+h*.32,colour:'#5a6a6e'});return}
  if(k==='boiler'){put(0,0,{len:w,depth:d,height:h,colour});put(0,0,{len:w+.3,depth:d+.3,height:.4,lift:h,colour:'#8a8478'});for(let i=0;i<4;i++)put(-w/2+(i+.6)*w/4.2,d/2+.03,{len:w*.14,depth:.08,height:1.6,lift:2,colour:'#38505c'});put(w*.3,-d*.15,S({len:2.2,depth:2.2,height:h*2.1,lift:h,colour:'#8a4f3e'}));put(w*.3,-d*.15,S({len:1.7,depth:1.7,height:.5,lift:h*3.1,colour:'#d9d5c8'}));return}
  if(k==='banya'){put(0,0,{len:w,depth:d,height:h,colour});put(0,0,{shape:'gable',len:w+.6,depth:d+.8,height:d*.45,lift:h,colour:'#5b5f5d'});put(w*.2,0,S({len:.35,depth:.35,height:h*.9+d*.2,lift:h,colour:'#44464a'}));put(0,d/2+.03,{len:.8,depth:.06,height:1.8,colour:'#3a2c20'});put(-w*.3,d/2+.03,{len:.5,depth:.06,height:.5,lift:1.2,colour:'#2b343c'});return}
  if(k==='well'){put(0,0,S({len:w,depth:w,height:.9,colour:'#8d8a82'}));for(const i of[-1,1])put(i*w*.45,0,{len:.15,depth:.15,height:2,colour:'#5a4632'});put(0,0,{len:w*1.2,depth:.15,height:.15,lift:1.8,colour:'#5a4632'});put(0,0,{shape:'gable',len:w*1.3,depth:w*1.1,height:.5,lift:2,colour:'#6a5238'});return}
  if(k==='fuel'){const hh=4.6;for(const i of[-1,1])for(const j of[-1,1])put(i*(w/2-.5),j*(d/2-.5),{len:.4,depth:.4,height:hh,colour:'#d8d8d2'});put(0,0,{len:w,depth:d,height:.6,lift:hh,colour:'#c8362c'});put(0,0,{len:w+.2,depth:d+.2,height:.12,lift:hh+.6,colour:'#e8e6e0'});for(const i of[-1,0,1]){put(i*w*.28,0,{len:.7,depth:.5,height:1.5,colour:'#c8362c'})}put(0,0,{len:w,depth:d,height:.06,colour:'#4a4c50'});return}
  if(k==='windmill'){put(0,0,S({len:w,depth:w,height:h*.55,colour}));put(0,0,S({len:w*.78,depth:w*.78,height:h*.35,lift:h*.55,colour}));put(0,0,{shape:'cone',len:w*.9,depth:w*.9,height:h*.18,lift:h*.9,colour:'#6a4a3a'});for(const[a,l]of[[0,1],[1.5708,1]]){put(0,w*.45,{len:a?.25:h*.8,depth:.12,height:a?h*.8:.25,lift:a?h*.9-h*.4:h*.9,colour:'#cfc8b4',yaw:b.rot})}return}
  if(k==='pub'){put(0,0,{len:w,depth:d,height:h,colour});put(0,0,{shape:'gable',len:w+.6,depth:d+.8,height:d*.3,lift:h,colour:'#5b3f35',yaw:b.rot});put(w*.3,-d*.2,{len:.8,depth:.8,height:d*.3+1,lift:h,colour:'#7d5043'});put(0,d/2+.03,{len:w*.9,depth:.08,height:1.4,lift:.4,colour:'#2d3d46'});put(w*.3,d/2+.5,{len:.08,depth:.9,height:.8,lift:h-1.3,colour:'#6a4a2a'});return}
  if(k==='shop'){put(0,0,{len:w,depth:d,height:h,colour});put(0,d/2+.03,{len:w*.9,depth:.1,height:2.4,lift:.3,colour:'#2d3d46'});
    put(0,d/2+.9,{len:w*.94,depth:1.8,height:.15,lift:2.9,colour:['#a33a2c','#2f5f87','#3d7a4a','#b58a2a'][tone%4]});
    if(h>5)for(const i of[-1,1])put(i*w*.25,d/2+.03,{len:w*.18,depth:.1,height:1.2,lift:4.2,colour:'#2d3d46'});
    if(b.roof==='gable')put(0,0,{shape:'gable',len:w+.4,depth:d+.4,height:Math.min(2.4,d*.2),lift:h,colour:'#7a5a48'});else put(0,0,{len:w+.2,depth:d+.2,height:.4,lift:h,colour:'#8a8478'});return}
}
Object.assign(BUILD,{
  container:{label:'Shipping container stack',w:[12.2,12.2],d:[2.4,2.4],h:2.6,roof:'flat',colour:'#b5452f',site:'container'},
  portcrane:{label:'Quay crane',w:[14,14],d:[18,18],h:42,roof:'flat',colour:'#c9a02b',site:'crane'},
  quay:{label:'Quay / concrete apron',w:[60,80],d:[20,30],h:.5,roof:'flat',colour:'#8e908b',site:'slab'},
  carpark:{label:'Car park / hard standing',w:[30,50],d:[20,30],h:.12,roof:'flat',colour:'#55585a',site:'slab'},
  logpile:{label:'Log pile',w:[14,22],d:[5,7],h:3,roof:'flat',colour:'#7a5a3a',site:'logs'},
  timberstack:{label:'Sawn timber stack',w:[6,9],d:[3,4],h:3.2,roof:'flat',colour:'#d2b27a',site:'timber'},
  sawmill:{label:'Timber processing warehouse',w:[30,40],d:[14,18],h:8,roof:'gable',colour:'#7c6a54',site:'sawmill'},
  openshed:{label:'Open timber drying shed',w:[18,28],d:[7,9],h:4.5,roof:'gable',colour:'#8a6a45',site:'openshed'},
  crusher:{label:'Crusher plant',w:[12,14],d:[10,12],h:12,roof:'flat',colour:'#9a8f6d',site:'crusher'},
  conveyor:{label:'Conveyor',w:[20,40],d:[1.2,1.2],h:6,roof:'flat',colour:'#4a4a4a',site:'conveyor'},
  stockpile:{label:'Stockpile (aggregate)',w:[14,22],d:[14,22],h:6,roof:'flat',colour:'#b5a77f',site:'pile'},
  coalpile:{label:'Coal stockpile',w:[16,24],d:[14,20],h:6,roof:'flat',colour:'#2b2b2b',site:'pile'},
  cooltower:{label:'Cooling tower',w:[40,46],d:[40,46],h:60,roof:'flat',colour:'#b9b7b0',site:'cooling',round:true},
  smokestack:{label:'Chimney stack',w:[6,8],d:[6,8],h:90,roof:'flat',colour:'#e8e6e0',site:'stack',round:true},
  tank:{label:'Storage tank',w:[10,22],d:[10,22],h:12,roof:'flat',colour:'#c9c8c2',site:'tank',round:true},
  digester:{label:'Sludge digester',w:[12,16],d:[12,16],h:14,roof:'flat',colour:'#b9b9b2',site:'digester',round:true},
  clarifier:{label:'Settlement tank',w:[24,34],d:[24,34],h:3.2,roof:'flat',colour:'#a6a8a3',site:'clarifier',round:true},
  basin:{label:'Treatment basin',w:[30,46],d:[12,18],h:2.4,roof:'flat',colour:'#a9aaa5',site:'basin'},
  pylon:{label:'Power pylon',w:[6,7],d:[6,7],h:26,roof:'flat',colour:'#8a8f93',site:'pylon'},
  transformer:{label:'Transformer',w:[4,5],d:[3,4],h:4,roof:'flat',colour:'#7a8088',site:'trafo'},
  mast:{label:'Radio mast',w:[5,8],d:[5,8],h:90,roof:'flat',colour:'#c8c8c8',site:'mast'},
  hospital:{label:'Hospital block',w:[48,70],d:[14,18],h:14,roof:'flat',colour:'#e4e2da',site:'hospital'},
  runway:{label:'Runway / taxiway',w:[800,1600],d:[30,45],h:.3,roof:'flat',colour:'#4c4e50',site:'runway'},
  plane:{label:'Parked aircraft',w:[20,40],d:[20,36],h:6,roof:'flat',colour:'#e6e6e2',site:'plane'},
  tower:{label:'Control tower',w:[6,8],d:[6,8],h:24,roof:'flat',colour:'#d2d0c8',site:'tower'},
  terminal:{label:'Airport terminal',w:[60,100],d:[22,30],h:10,roof:'flat',colour:'#c9ccc9',site:'terminal'},
  hangar:{label:'Aircraft hangar',w:[34,50],d:[30,40],h:12,roof:'gable',colour:'#a9aeb0',site:'hangar'},
  baleheap:{label:'Hay bales',w:[6,12],d:[4,8],h:3,roof:'flat',colour:'#d2b25a',site:'bale',round:false},
  izbalog:{label:'Russian log house (gable to the street)',w:[7,9],d:[9,12],h:2.8,roof:'gable',colour:'#7c5b3f',colours:['#7c5b3f','#6d5640','#8a6a48','#76593f'],roofColour:'#6a665f',site:'izba'},
  izbaboard:{label:'Russian clapboard house (painted)',w:[7,9],d:[9,13],h:2.7,roof:'gable',colour:'#5f8a54',colours:['#5f8a54','#c9b46a','#7a9a8a','#8fa6b8','#b9a46a'],roofColour:'#6b5a52',board:true,site:'izba'},
  logbarn:{label:'Log barn / outbuilding',w:[8,11],d:[11,16],h:3.4,roof:'gable',colour:'#7a6045',roofColour:'#8a8d86',site:'logbarn'},
  garagerow:{label:'Garage row (brick lock-ups)',w:[26,40],d:[6,6],h:2.8,roof:'gable',colour:'#c9b79a',colours:['#c9b79a','#b99a78','#d4c8ae','#a9a294','#b0705a'],site:'garagerow'},
  garageslab:{label:'Garage lane paving',w:[30,40],d:[20,20],h:.1,roof:'flat',colour:'#6f7176',site:'slab'},
  kiosk:{label:'Kiosk',w:[3,5],d:[2.5,3.5],h:2.7,roof:'flat',colour:'#9aa8a0',colours:['#9aa8a0','#c9b58a','#a9a9a4','#8fa6b8'],site:'kiosk'},
  busstop:{label:'Bus shelter',w:[3.5,5],d:[1.8,2.2],h:2.6,roof:'flat',colour:'#7a8a8f',site:'busstop'},
  substation:{label:'Transformer booth',w:[3.5,5],d:[3,4],h:3.2,roof:'gable',colour:'#8a8d86',colours:['#8a8d86','#a9987a','#b8907a'],site:'substation'},
  watertower:{label:'Water tower',w:[6,8],d:[6,8],h:22,roof:'flat',colour:'#9aa3a6',site:'watertower',round:true},
  boilerhouse:{label:'Boiler house with chimney',w:[14,20],d:[10,14],h:6,roof:'flat',colour:'#a6674f',colours:['#a6674f','#b08a6a','#9a9a92'],site:'boiler'},
  banya:{label:'Banya (bathhouse)',w:[3.5,5],d:[3.5,5],h:2.4,roof:'gable',colour:'#7c5b3f',site:'banya'},
  well:{label:'Village well',w:[1.6,2],d:[1.6,2],h:.9,roof:'flat',colour:'#8d8a82',site:'well',round:true},
  fuelcanopy:{label:'Fuel station canopy',w:[14,18],d:[8,10],h:4.6,roof:'flat',colour:'#c8362c',site:'fuel'},
  windmill:{label:'Windmill',w:[7,9],d:[7,9],h:14,roof:'cone',colour:'#d8cfb8',site:'windmill',round:true},
  pub:{label:'Pub / inn',w:[11,15],d:[8,10],h:6,roof:'gable',colour:'#b08a6a',colours:['#b08a6a','#a9604a','#c9b79a'],site:'pub'},
  pitch:{label:'Sports pitch',w:[40,60],d:[24,36],h:.1,roof:'flat',colour:'#4f7a3f',site:'slab'},
  shop:{label:'Shop with awning',w:[6,10],d:[8,12],h:7,roof:'gable',colour:'#d8c9ae',colours:['#d8c9ae','#c9b79a','#e0d6c0','#bfae96'],site:'shop'}});
// towns with shops along the street (Village tool)
STYLES.sovietrural.mix={izba:4,izbalog:4,izbaboard:4,logbarn:1,shed:3};
Object.assign(STYLES.soviet,{mix:{apartment:14,highrise:2,block:2,school:1,kiosk:2,substation:1,busstop:1,garagerow:1}});
Object.assign(STYLES.depot,{mix:{warehouse:4,shed:3,factory:2,boilerhouse:1,watertower:1,substation:1,garagerow:1}});
Object.assign(STYLES.sovietrural.mix,{banya:1,well:1});
Object.assign(STYLES.europe,{mix:{house:6,cottage:4,barn:1,shed:2,pub:1,kiosk:.4,windmill:.2}});
Object.assign(STYLES.usarural,{mix:{ranch:3,colonial:2,redbarn:3,shed:2,fuelcanopy:.4,windmill:.2}});
Object.assign(STYLES.town,{mix:{block:6,house:3,shop:2,kiosk:1,pub:1,busstop:.5}});
STYLES.shops={label:'Market town (shops and houses)',mix:{shop:6,block:2,house:3,cottage:1},first:'church',street:'road',wall:'none',tight:true,plots:{pave:1.5,front:0}};

/* --- dams: a very thick wall whose top is level, drawn with the Wall tool --- */
// lowest ground under one piece of the wall; the top of the whole dam sits a set height above the highest ground along it
function damPiece(add,crest,z0,z1,L,height,thick){const lo=Math.min(z0,z1);add({z0:lo,z1:lo,len:L+.3,depth:thick,height:(crest-lo)*maxH()+height+2,lift:-2})}

/* --- sites --- */
// A site is a set of ordinary buildings, walls and roads tagged with the site's id. Local x runs along the
// site's rotation and y across it; docks have the water on the +y side.
const SITES={
  dock:{label:'Shipping dock with containers',note:'A quay with crane gantries, stacked containers in rows with aisles, warehouses, a gatehouse and a fence. Put the water side towards +y by turning the site.',
    gen(S){const{B,M,Rd,Wl,s,r}=S,len=Math.round((90+70*s)/6)*6,rows=clamp(Math.round(3+s*1.6),3,7),step=12.9,cols=Math.floor(len/step),nc=s<.9?1:s<1.4?2:3;
      Rd('road',[[-len/2-25,-42],[len/2+25,-42]]);
      B('quay',0,-17,0,len+8,34,.5);
      const cranes=Array.from({length:nc},(_,i)=>((i+.5)/nc-.5)*len*.8);
      for(let c=0;c<cols;c++){if(c%5===4)continue;const lx=(c-(cols-1)/2)*step;if(cranes.some(x=>Math.abs(lx-x)<9))continue;
        for(let q=0;q<rows;q++){if(q===rows-1&&r()<.4)continue;B('container',lx,-6-q*3,0,12.2,2.4,2.6*(1+Math.floor(r()*r()*4)),{blend:0})}}
      cranes.forEach(x=>B('portcrane',x,-9,0,14,18,42));
      M('warehouse',-len*.22,-58,0,36,18,8);B('warehouse',len*.22,-58,0,36,18,8);B('block',-len/2+8,-58,0,14,10,7);B('shed',len/2-6,-30,0,5,4,3);
      Wl('wire',1.8,[[-len/2-8,2],[-len/2-8,-70],[len/2+8,-70],[len/2+8,2]])}},
  quarry:{label:'Quarry',note:'A terraced pit dug into the ground (Undo brings the ground back), a haul track, crusher, conveyor, stockpiles, weighbridge huts and a rim fence.',
    gen(S){const{B,M,Rd,Wl,s,r}=S,R=55+45*s,depth=S.depth>0?S.depth:Math.min(26,Math.max(8,maxH()*.25))*(.7+.3*s);
      digPit(S,R,depth);
      Rd('track',[[R*1.7,0],[R*1.1,0],[R*.55,0]]);
      M('crusher',-R*.08,0,0,13,11,12);B('conveyor',R*.1,R*.02,.5,26,1.2,5);
      B('stockpile',R*.16,R*.14,0,16,16,6);B('stockpile',-R*.12,-R*.15,0,18,16,7);B('stockpile',R*.12,-R*.14,0,14,14,5);
      B('shed',R*1.25,-9,0,8,4,3);B('shed',R*1.25,9,0,6,4,3);B('stockpile',-R*1.3,R*.4,0,22,18,7);B('stockpile',-R*1.3,-R*.1,0,20,16,6);
      const ring=Array.from({length:19},(_,i)=>[Math.cos(i/18*6.2832)*R*1.12,Math.sin(i/18*6.2832)*R*.9]);Wl('wire',1.6,ring.slice(2,18))}},
  timber:{label:'Timber yard with log piles',note:'A sawmill hall, rows of log piles, stacks of sawn timber, open drying sheds, an office and a fenced yard with a track through it.',
    gen(S){const{B,M,Rd,Wl,s,r}=S,logs=Math.round(4+4*s),stacks=Math.round(3+3*s);
      Rd('track',[[-100,22],[0,22],[100,22]]);
      M('sawmill',0,0,0,36,16,8);
      for(let i=0;i<logs;i++)B('logpile',((i%4)-1.5)*26,36+Math.floor(i/4)*10,0,18+r()*6,6,2+Math.floor(r()*3));
      for(let i=0;i<stacks;i++)B('timberstack',30+(i%3)*10,-22-Math.floor(i/3)*7,0,8,3.5,3.2);
      B('openshed',-30,-24,0,26,8,4.5);B('openshed',-30,-36,0,26,8,4.5);B('shed',-48,10,0,6,5,3);B('garage',-48,22,0,5,6,2.8);
      Wl('fence',1.8,[[-72,-52],[72,-52],[72,36+Math.ceil(logs/4)*10+6],[-72,36+Math.ceil(logs/4)*10+6],[-72,-52]])}},
  power:{label:'Power plant',note:'A turbine hall and boiler house with chimney stacks, cooling towers, fuel tanks, a coal pile, a switchyard of pylons and transformers, and a concrete fence.',
    gen(S){const{B,M,Rd,Wl,s,r}=S,towers=s<1?1:2,tanks=1+Math.round(s*2);
      Rd('road',[[-150,62],[150,62]]);
      M('warehouse',0,0,0,72,26,18);B('block',-58,0,0,30,28,40);
      B('smokestack',-58,-30,0,7,7,80+30*s);if(s>1)B('smokestack',-74,-30,0,7,7,70+30*s);
      for(let i=0;i<towers;i++)B('cooltower',20+i*58,-58,0,42,42,58);
      for(let i=0;i<tanks;i++)B('tank',-30+i*26,42,0,20,20,12);
      B('coalpile',-104,6,0,24,18,7);
      for(let i=0;i<5;i++){B('pylon',62+i*16,34,0,6,6,26);B('pylon',62+i*16,54,0,6,6,26)}
      for(let i=0;i<4;i++)B('transformer',64+i*13,44,0,5,4,4);
      Wl('concrete',2.4,[[-135,-95],[135,-95],[135,75],[-135,75],[-135,-95]])}},
  sewage:{label:'Sewage treatment works',note:'Round settlement tanks, long aeration basins, sludge digesters, a control building and a fence.',
    gen(S){const{B,M,Rd,Wl,s,r}=S,n=2+Math.round(s);
      Rd('track',[[-120,0],[-72,0]]);
      M('block',-62,0,0,16,12,6);
      for(let i=0;i<n;i++)B('clarifier',-20+i*36,-26,0,30,30,3.2);
      for(let i=0;i<n;i++){B('basin',-20+i*52,16,0,44,14,2.4);B('basin',-20+i*52,36,0,44,14,2.4)}
      B('digester',n*36+10,-20,0,14,14,14);B('digester',n*36+10,4,0,14,14,14);B('basin',n*36+10,30,0,16,10,1.2);
      const X=n*52+8;Wl('fence',2,[[-80,-52],[X,-52],[X,56],[-80,56],[-80,-52]])}},
  hospital:{label:'Hospital campus',note:'An H-shaped hospital with a canopied entrance, a helipad, ambulance garages, a car park, staff houses and a fence.',
    gen(S){const{B,M,Rd,Wl,s,r}=S;
      Rd('road',[[0,100],[0,40]]);
      M('hospital',0,0,0,60,16,14);B('hospital',-22,-26,1.5708,36,14,11);B('hospital',22,-26,1.5708,36,14,11);
      B('helipad',-66,-30,0,18,18,.15);B('carpark',0,52,0,50,22,.12);
      B('garage',38,14,0,5,7,2.8);B('garage',45,14,0,5,7,2.8);B('garage',52,14,0,5,7,2.8);
      for(let i=0;i<Math.round(2+s*2);i++)B('house',-70+i*14,36,0,9,8,5.5);
      Wl('fence',1.6,[[-92,-62],[92,-62],[92,80],[-92,80],[-92,-62]])}},
  radio:{label:'Radio mast station',note:'A tall lattice mast with two smaller ones, an equipment hut, a fuel tank and a fenced compound with a track.',
    gen(S){const{B,M,Rd,Wl,s,r}=S;
      Rd('track',[[0,70],[0,22]]);
      B('mast',0,0,0,8,8,70+50*s);B('mast',-26,-12,0,4,4,30+12*s);B('mast',24,-14,0,4,4,26+10*s);
      M('shed',14,14,0,7,5,3);B('tank',-14,16,0,5,5,2.4);
      Wl('wire',2.4,[[-34,-30],[34,-30],[34,28],[-34,28],[-34,-30]])}}
,
  airport:{label:'Airport',note:'A runway with markings, a parallel taxiway, an apron with parked aircraft, a terminal, control tower, hangars, fuel tanks and a fence. The runway runs along the site\'s rotation.',
    gen(S){const{B,M,Rd,Wl,s,r}=S,len=Math.round((700+500*s)/50)*50,hangars=1+Math.round(s*2),planes=2+Math.round(s*3);
      levelPad(S,-len/2-30,len/2+30,-235,45,90);
      B('runway',0,0,0,len,40,.3,{blend:3});B('runway',0,-85,0,len,18,.3,{blend:3});
      for(let i=0;i<4;i++)B('runway',-len*.3+i*len*.2,-42,1.5708,50,14,.3,{blend:3});
      B('quay',0,-135,0,len*.4,70,1,{blend:3});
      Rd('road',[[-len*.3,-215],[len*.3,-215]]);
      M('terminal',-len*.08,-190,0,80,24,10);B('tower',len*.1,-190,0,7,7,24);
      for(let i=0;i<hangars;i++)B('hangar',-len*.14+i*48+(len*.22),-185,0,42,34,12);
      for(let i=0;i<planes;i++)B('plane',-len*.17+i*len*.07,-125+(i%2)*14,3.1416,24+r()*14,26+r()*8,6+r()*2);
      B('tank',-len*.34,-205,0,14,14,9);B('tank',-len*.34+18,-205,0,14,14,9);
      Wl('fence',2,[[-len/2-30,-240],[len/2+30,-240],[len/2+30,40],[-len/2-30,40],[-len/2-30,-240]])}},
  farm:{label:'Farm (house, barn, silos and paddocks)',note:'A farmhouse, a big barn, silos, sheds, hay bales and a stock paddock behind a fence, with a track to the road. Use the Fields tool for the crops around it.',
    gen(S){const{B,M,Rd,Wl,s,r}=S,silos=1+Math.round(s*1.5),barns=1+Math.round(s);
      Rd('track',[[0,70],[0,16]]);
      M('house',-16,6,0,11,9,5.5);
      for(let i=0;i<barns;i++)B('barn',20,-4-i*18,0,18,10,5);
      for(let i=0;i<silos;i++)B('tank',-30+i*7,-22,0,6,6,14);
      B('shed',-18,-8,0,5,4,2.6);B('shed',36,22,0,6,4,2.6);B('baleheap',6,-26,0,10,6,3);B('baleheap',-2,-34,0,10,6,3);
      Wl('fence',1.4,[[-44,-44],[56,-44],[56,34],[-44,34],[-44,-44]]);
      Wl('fence',1.2,[[56,-44],[110,-44],[110,34],[56,34]])}},
  market:{label:'Market square',note:'Rows of stalls round a fountain, shops along the sides and a few kiosks.',
    gen(S){const{B,M,Rd,Wl,s,r}=S,n=Math.round(3+s*2);
      B('carpark',0,0,0,70,50,.1);M('fountain',0,0,0,9,9,1);
      for(let i=0;i<n;i++)for(const j of[-1,1])B('stall',(i-(n-1)/2)*9,j*14,0,4,3,2.3);
      for(let i=0;i<4;i++){B('shop',-27+i*18,-34,0,9,10,7);B('shop',-27+i*18,34,3.1416,9,10,7)}
      B('kiosk',-38,0,0,4,3,2.7);B('kiosk',38,0,3.1416,4,3,2.7);B('busstop',0,-27,0,4,2,2.6)}},
  fuel:{label:'Fuel station',note:'A canopy with pumps, a shop, a forecourt and a small tank farm behind it, beside a road.',
    gen(S){const{B,M,Rd,Wl,s,r}=S;
      Rd('road',[[-60,40],[60,40]]);
      B('carpark',0,15,0,50,40,.1);M('fuelcanopy',0,16,0,16,9,4.6);B('kiosk',-16,-2,0,10,6,3);B('tank',22,-8,0,7,7,3);B('tank',33,-8,0,7,7,3);B('busstop',-22,32,0,4,2,2.6);
      Wl('fence',1.4,[[-30,-14],[44,-14]])}},
  school:{label:'School campus',note:'A school, a kindergarten, a playground, a sports pitch and a fence.',
    gen(S){const{B,M,Rd,Wl,s,r}=S;
      Rd('road',[[-70,50],[70,50]]);
      M('school',0,0,0,46,22,10);B('kindergarten',-52,12,0,28,14,6.4);B('playground',-52,-12,0,18,14,3);B('pitch',34,-28,0,50,30,.1);B('substation',-24,-24,0,4,3.5,3.2);B('kiosk',40,30,0,4,3,2.7);
      Wl('fence',2,[[-72,-46],[72,-46],[72,40],[-72,40],[-72,-46]])}}
};
let lastSite=null;
// parts that can be thinned out by Density and nudged by Jitter
const SITE_FILLER=new Set(['stall','kiosk','busstop','container','logpile','timberstack','plane','baleheap','pylon','transformer','stockpile','coalpile','house','shed','garage','hangar','tank','openshed','shop']);
// digs a terraced pit: stepped benches on the way down, with the floor eased towards the middle height
function digPit(S,R,depth){
  if(S.trial)return;
  strip();
  const cm=cellM(),mh=maxH(),dm=depth/mh,benches=4,c=Math.cos(S.rot),sn=Math.sin(S.rot),reach=R*1.2,h0=getH(S.X/cm,S.Y/cm);
  const i0=Math.max(0,Math.floor((S.X-reach)/cm)),i1=Math.min(N-1,Math.ceil((S.X+reach)/cm)),j0=Math.max(0,Math.floor((S.Y-reach)/cm)),j1=Math.min(N-1,Math.ceil((S.Y+reach)/cm));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const dx=i*cm-S.X,dy=j*cm-S.Y,lx=dx*c+dy*sn,ly=-dx*sn+dy*c,d=Math.hypot(lx/R,ly/(R*.8));if(d>=1.05)continue;
    const q=clamp((1.05-d)/1.05),mix=.7*Math.floor(q*benches)/benches+.3*q,k=j*N+i;
    H[k]=clamp(Math.min(H[k],lerp(H[k],h0,.5*q)-mix*dm));
  }
}
// levels a rectangle of ground (site frame) to the height at the site's middle, easing out over `ease` metres
function levelPad(S,x0,x1,y0,y1,ease){
  if(S.trial)return;
  strip();
  const cm=cellM(),c=Math.cos(S.rot),sn=Math.sin(S.rot),h0=getH(S.X/cm,S.Y/cm),R=Math.hypot(Math.max(Math.abs(x0),Math.abs(x1)),Math.max(Math.abs(y0),Math.abs(y1)))+ease;
  const i0=Math.max(0,Math.floor((S.X-R)/cm)),i1=Math.min(N-1,Math.ceil((S.X+R)/cm)),j0=Math.max(0,Math.floor((S.Y-R)/cm)),j1=Math.min(N-1,Math.ceil((S.Y+R)/cm));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const dx=i*cm-S.X,dy=j*cm-S.Y,lx=dx*c+dy*sn,ly=-dx*sn+dy*c,out=Math.hypot(Math.max(0,x0-lx,lx-x1),Math.max(0,y0-ly,ly-y1));
    if(out>=ease)continue;const t=out<=0?1:1-out/ease,k=j*N+i;H[k]=clamp(lerp(H[k],h0,t*t*(3-2*t)));
  }
}
function placeSite(u,v,trial,keepId){
  const o=opt.site,site=SITES[o.kind];if(!site)return;
  const m=mapM(),id=keepId||newId(),r=rng(o.seed*977+13),rot=o.angle/57.2958,X=u*m,Y=v*m,c=Math.cos(rot),sn=Math.sin(rot);
  const W=(lx,ly)=>[X+lx*c-ly*sn,Y+lx*sn+ly*c],ok=q=>q[0]>6&&q[1]>6&&q[0]<m-6&&q[1]<m-6;
  const dn=o.density??1,jit=o.jitter??0,r2=rng(o.seed*31+5);
  const B=(type,lx,ly,turn,w,d,h,more)=>{const t=BUILD[type],filler=SITE_FILLER.has(type);
    if(filler&&r2()>dn)return null;   // Density thins out the repeated parts
    if(filler&&jit>0){lx+=(r2()-.5)*jit*6;ly+=(r2()-.5)*jit*6;turn+=(r2()-.5)*jit*.6}
    const q=W(lx,ly);if(!t||!ok(q)||features.buildings.length>=60000)return null;
    const b={type,u:q[0]/m,v:q[1]/m,rot:rot+turn,w:+w.toFixed(1),d:+(t.round?w:d).toFixed(1),h:+h.toFixed(2),roof:t.roof||'flat',blend:2,yard:'none',margin:0,yardH:1,gate:false,site:id,tone:(r()*1000)|0,...more};
    features.buildings.push(b);return b};
  // the main building can be one of your own from the Building Maker
  const M=(type,lx,ly,turn,w,d,h)=>{const key=o.lib&&'lib:'+o.lib,L=key&&BUILD[key];return L?B(key,lx,ly,turn,L.w[0],L.d[0],L.h):B(type,lx,ly,turn,w,d,h)};
  const Rd=(kind,pts)=>{if(o.roads===false||trial)return;const q=pts.map(p=>W(...p));if(q.every(ok)){const p=addStreet(q,kind);p.site=id}};
  const Wl=(kind,height,pts)=>{if(o.fences===false||trial){if(trial)fenceKind=fenceKind||kind;return}const q=pts.map(p=>W(...p).map(z=>clamp(z,6,m-6)/m));if(q.length<2)return;const w={kind,height,pts:q,site:id};features.walls.push(w)};
  // roads go in first, because a new road clears whatever stands on it
  const n0=features.buildings.length;
  site.gen({B,M,Rd,Wl,s:o.size,r,X,Y,rot,id,depth:o.kind==='quarry'?+(o.depth||0):0,trial});
  if(trial)return id;
  ruinFrom(n0,o.damage,o.seed);
  // what a site was made from, so it can be tuned and built again; the first part left standing says where the site is now
  const root=features.buildings.find((b,i)=>i>=n0&&b.site===id);
  if(root){root.siteRoot=true;const dx=root.u*m-X,dy=root.v*m-Y;
    (features.siteSet||(features.siteSet={}))[id]={kind:o.kind,size:o.size,density:o.density??1,jitter:o.jitter??0,damage:o.damage??0,seed:o.seed,roads:o.roads!==false,fences:o.fences!==false,lib:o.lib||'',depth:+(o.depth||0),u,v,angle:o.angle,root:{lx:dx*c+dy*sn,ly:-dx*sn+dy*c,turn:(root.rot||0)-rot}}}
  lastSite=id;return id;
}
// a site's settings and where it stands now (from its root part, so moving or turning it by any means is followed)
function siteDef(id){const d=features.siteSet&&features.siteSet[id];if(!d)return null;
  const m=mapM(),root=features.buildings.find(b=>b.site===id&&b.siteRoot);if(!root)return d;
  const rot=(root.rot||0)-d.root.turn,c=Math.cos(rot),sn=Math.sin(rot);
  return{...d,u:(root.u*m-(d.root.lx*c-d.root.ly*sn))/m,v:(root.v*m-(d.root.lx*sn+d.root.ly*c))/m,angle:((rot*57.2958)%360+360)%360}}
// build a placed site again with changed settings, in the same place and under the same id
function regenSite(id,patch){const d=siteDef(id);if(!d||d.area)return;
  const keep={...opt.site};
  change(()=>{Object.assign(features.siteSet[id],patch);const nd={...siteDef(id),...patch};
    features.buildings=features.buildings.filter(b=>b.site!==id);features.paths=features.paths.filter(p=>p.site!==id);features.walls=features.walls.filter(w=>w.site!==id);
    Object.assign(opt.site,nd);placeSite(nd.u,nd.v,false,id);
    const b=features.buildings.find(b=>b.site===id&&b.siteRoot)||features.buildings.find(b=>b.site===id);sel=b?{type:'buildings',o:b,i:features.buildings.indexOf(b)}:null});
  Object.assign(opt.site,keep)}
// sliders for a placed site that was made by the Site tool
function siteTuneFields(range,button,head,tick,id){const d=siteDef(id);if(!d)return[];
  if(d.area)return[head('Tune this site'),el('p',{textContent:'This site was drawn as an area. To change its density or damage, remove it and draw it again with new settings.'})];
  const P=new Proxy({},{get:(_,k)=>d[k],set:(_,k,v)=>{regenSite(id,{[k]:v});return true}});
  return[head('Tune this site'),el('p',{textContent:'Moving a slider builds the whole site again in the same place. Parts you moved or changed by hand are reset.'}),
    range('Size',.6,1.8,.1,P,'size'),range('Density of repeated parts',.1,1,.05,P,'density'),range('Position jitter',0,1,.05,P,'jitter'),range('Damaged / destroyed',0,1,.05,P,'damage'),range('Layout seed',0,99,1,P,'seed'),
    ...(d.kind==='quarry'?[range('Quarry depth (0 = automatic)',0,80,1,P,'depth',' m')]:[]),tick('Roads and tracks',P,'roads'),tick('Fences and walls',P,'fences'),
    el('div',{className:'row'},button('New random layout',()=>regenSite(id,{seed:(d.seed+1+Math.floor(Math.random()*40))%100})))]}
let fenceKind=null;
// A site drawn as an area: the site is turned to the area's longest side, made as big as fits inside it,
// parts outside the outline are left out and the fence follows the outline.
function placeSiteArea(pts){
  const o=opt.site,m=mapM(),P=pts.map(q=>[q[0]*m,q[1]*m]),H0=hullOf(P);if(H0.length<3)return null;
  // the smallest rectangle round the area, from its hull's edges
  let best=null;for(let i=0;i<H0.length;i++){const a=H0[i],b=H0[(i+1)%H0.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-6)continue;const ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l;
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of H0){const x=q[0]*ux+q[1]*uy,y=-q[0]*uy+q[1]*ux;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    const area=(x1-x0)*(y1-y0);if(!best||area<best.area){const cx=(x0+x1)/2,cy=(y0+y1)/2;best={area,ang:Math.atan2(uy,ux),X:cx*ux-cy*uy,Y:cx*uy+cy*ux,L:x1-x0,W:y1-y0}}}
  if(!best)return null;let ang=best.ang;if(best.W>best.L)ang+=Math.PI/2;
  const keep={angle:o.angle,size:o.size},u=best.X/m,v=best.Y/m,inside=b=>corners(b,0).every(q=>inPoly(q,P)),mid=b=>inPoly([b.u*m,b.v*m],P);
  o.angle=((ang*57.2958)%360+360)%360;
  // the largest size whose parts nearly all stand inside the outline
  const tryAt=sz=>{o.size=sz;const n0=features.buildings.length;fenceKind=null;placeSite(u,v,true);const got=features.buildings.slice(n0);features.buildings.length=n0;
    if(!got.length)return 0;const main=got.filter(b=>!SITE_FILLER.has(b.type));return(main.every(inside)?1:0)*(got.filter(mid).length/got.length)};
  let size=.6;for(let sz=1.8;sz>=.6-1e-9;sz-=.1){if(tryAt(+sz.toFixed(1))>=.9){size=+sz.toFixed(1);break}}
  o.size=size;fenceKind=null;const nt=features.buildings.length;placeSite(u,v,true);const fk=fenceKind;features.buildings.length=nt;
  const n0=features.buildings.length,id=placeSite(u,v);if(features.siteSet&&features.siteSet[id])features.siteSet[id].area=true;
  // leave out what does not fit, and put the fence along the outline instead of the site's own
  features.buildings=features.buildings.filter((b,i)=>i<n0||b.site!==id||mid(b));
  // a site only grows so big, so a large area is filled with more copies of it (a different layout seed each), as many as fit
  let copies=0;
  {const rot=o.angle/57.2958,c=Math.cos(rot),sn=Math.sin(rot),X=u*m,Y=v*m,mine=features.buildings.filter(b=>b.site===id);
    if(mine.length){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const b of mine){const dx=b.u*m-X,dy=b.v*m-Y,lx=dx*c+dy*sn,ly=-dx*sn+dy*c,h=Math.max(b.w,b.d)/2;x0=Math.min(x0,lx-h);x1=Math.max(x1,lx+h);y0=Math.min(y0,ly-h);y1=Math.max(y1,ly+h)}
      const fw=x1-x0+10,fh=y1-y0+10,cx=(x0+x1)/2,cy=(y0+y1)/2,nx=Math.min(12,Math.ceil(best.L/fw)+1),ny=Math.min(12,Math.ceil(best.W/fh)+1),seed0=o.seed;
      if(fw>20&&fh>20&&(best.L>fw*1.6||best.W>fh*1.6)){
        const cells=[];for(let i=-nx;i<=nx;i++)for(let j=-ny;j<=ny;j++)if(i||j)cells.push([i,j,Math.hypot(i,j)]);cells.sort((a,b)=>a[2]-b[2]);
        for(const[i,j]of cells){if(copies>=80)break;const lx=i*fw,ly=j*fh,qx=X+lx*c-ly*sn,qy=Y+lx*sn+ly*c;if(!inPoly([qx,qy],P))continue;
          o.seed=(seed0+(copies+1)*17)%100;const uu=qx/m,vv=qy/m,t0=features.buildings.length;fenceKind=null;placeSite(uu,vv,true);const got=features.buildings.slice(t0);features.buildings.length=t0;
          if(!got.length)continue;const main=got.filter(b=>!SITE_FILLER.has(b.type));if(!main.every(inside)||got.filter(mid).length/got.length<.9)continue;
          const n2=features.buildings.length,id2=placeSite(uu,vv);if(features.siteSet&&features.siteSet[id2])features.siteSet[id2].area=true;features.buildings=features.buildings.filter((b,k)=>k<n2||b.site!==id2||mid(b));features.walls=features.walls.filter(w=>w.site!==id2);copies++}
        o.seed=seed0}}}
  if(o.fences!==false){features.walls=features.walls.filter(w=>w.site!==id);features.walls.push({kind:fk||'fence',height:fk==='wire'?1.8:fk==='concrete'?2.2:1.8,pts:pts.concat([pts[0]]).map(q=>[q[0],q[1]]),site:id})}
  Object.assign(o,keep);
  $('fnote').textContent=`${SITES[o.kind].label}: made at size ${size.toFixed(1)} to fit the area${copies?`, repeated ${copies} more time${copies>1?'s':''} to fill it`:''}${size<=.6?' (the smallest; draw a bigger area for the whole site)':''}.`;
  return id;
}
// turn a placed site (buildings, roads and fences) about its middle by rad radians
function rotateSite(id,rad){const m=mapM(),bs=features.buildings.filter(b=>b.site===id);if(!bs.length)return;
  const cx=bs.reduce((a,b)=>a+b.u,0)/bs.length*m,cy=bs.reduce((a,b)=>a+b.v,0)/bs.length*m,c=Math.cos(rad),s=Math.sin(rad),T=q=>{const dx=q[0]*m-cx,dy=q[1]*m-cy;return[+clamp((cx+dx*c-dy*s)/m,.002,.998).toFixed(6),+clamp((cy+dx*s+dy*c)/m,.002,.998).toFixed(6)]};
  change(()=>{for(const b of bs){const q=T([b.u,b.v]);b.u=q[0];b.v=q[1];b.rot=(b.rot||0)+rad}
    for(const p of features.paths)if(p.site===id)p.pts=p.pts.map(T);for(const w of features.walls)if(w.site===id)w.pts=w.pts.map(T)})}
function removeSite(id){change(()=>{features.buildings=features.buildings.filter(b=>b.site!==id);features.paths=features.paths.filter(p=>p.site!==id);features.walls=features.walls.filter(w=>w.site!==id);sel=null})}
function siteFields(range,choose,button,head,tick){
  const o=opt.site;
  if(!o.place)o.place='click';
  return[head('New site'),choose('Site',Object.entries(SITES).map(([k,v])=>[k,v.label]),o.kind,v=>o.kind=v),el('p',{textContent:SITES[o.kind].note}),
    choose('How to place it',[['click','Click the map (size from the slider)'],['area','Draw its area: it turns and sizes itself to fit']],o.place,v=>{o.place=v;draft=null}),
    el('p',{textContent:o.place==='area'?'Click corners round the area, or drag to paint its edge. Right-click or Enter finishes. Parts that do not fit are left out and the fence follows your outline.':'Click the map where the middle of the site should be.'}),
    ...(o.kind==='quarry'?[range('Quarry depth (0 = automatic)',0,80,1,o,'depth',' m')]:[]),
    ...(o.place==='area'?[]:[range('Size',.6,1.8,.1,o,'size')]),range('Density of repeated parts',.1,1,.05,o,'density'),range('Position jitter',0,1,.05,o,'jitter'),range('Damaged / destroyed',0,1,.05,o,'damage'),
    ...(o.place==='area'?[]:[range('Rotation',0,359,1,o,'angle','°')]),range('Layout seed',0,99,1,o,'seed'),tick('Roads and tracks',o,'roads'),tick('Fences and walls',o,'fences'),
    choose('Main building',[['','Procedural'],...libNames()],o.lib||'',v=>o.lib=v),
    el('div',{className:'row'},button('Refresh library buildings',refreshLibs)),libButtons(button),
    el('div',{className:'row'},button('Remove last site',()=>{if(lastSite)removeSite(lastSite);lastSite=null}),button('Remove all sites',()=>{if(!features.buildings.some(b=>b.site)&&!features.walls.some(w=>w.site))return;if(confirm('Remove every site?'))change(()=>{features.buildings=features.buildings.filter(b=>!b.site);features.paths=features.paths.filter(p=>!p.site);features.walls=features.walls.filter(w=>!w.site);sel=null})})),
    el('p',{textContent:'Dams: use the Wall tool, pick Dam wall, and click along the dam. Its height is how far the top stands above the highest ground under it. Every site part can be selected and edited afterwards; "Remove the whole site" is on the selected building.'})];
}

/* --- import your own assets: .obj meshes become block-outs, .json files carry library buildings --- */
// An OBJ is rasterised onto a coarse grid and the filled cells are merged into boxes, so the terrain tools and
// every procedural tool can use it like any other block-out building. OBJ y is up; the longest side is scaled to `size` metres.
function objToParts(text,size,colour){
  const V=[],F=[];
  for(const line of text.split(/\r?\n/)){const t=line.trim().split(/\s+/);
    if(t[0]==='v')V.push([+t[1],+t[2],+t[3]]);
    else if(t[0]==='f'){const ix=t.slice(1).map(q=>{let i=parseInt(q);return i<0?V.length+i:i-1});for(let k=1;k+1<ix.length;k++)F.push([ix[0],ix[k],ix[k+1]])}}
  if(!V.length||!F.length)return null;
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of V)for(let a=0;a<3;a++){if(p[a]<lo[a])lo[a]=p[a];if(p[a]>hi[a])hi[a]=p[a]}
  const ext=[hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]],long=Math.max(ext[0],ext[1],ext[2])||1,k=size/long;
  for(let res=34;res>=8;res-=6){
    const cell=size/res,cells=new Set(),key=(i,j,l)=>i+','+j+','+l;
    // x stays x, OBJ z becomes terrain y, OBJ y becomes height
    const P=V.map(p=>[(p[0]-lo[0])*k,(p[2]-lo[2])*k,(p[1]-lo[1])*k]);
    for(const[a,b,c]of F){const A=P[a],B=P[b],C=P[c];if(!A||!B||!C)continue;
      const L=Math.max(Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),Math.hypot(C[0]-A[0],C[1]-A[1],C[2]-A[2]),Math.hypot(C[0]-B[0],C[1]-B[1],C[2]-B[2])),n=Math.min(60,Math.max(1,Math.ceil(L/(cell*.5))));
      for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const u=i/n,v=j/n,w=1-u-v;cells.add(key(Math.floor((A[0]*w+B[0]*u+C[0]*v)/cell),Math.floor((A[1]*w+B[1]*u+C[1]*v)/cell),Math.floor((A[2]*w+B[2]*u+C[2]*v)/cell)))}}
    // merge: runs along x, then neighbours in y, then in z
    const runs=[],seen=new Set(),all=[...cells].map(s=>s.split(',').map(Number)).sort((p,q)=>p[2]-q[2]||p[1]-q[1]||p[0]-q[0]);
    let cur=null;for(const[i,j,l]of all){if(cur&&cur.j===j&&cur.l===l&&cur.i1+1===i)cur.i1=i;else{cur={i0:i,i1:i,j,l};runs.push(cur)}}
    const slabs=[];const byRow=new Map();for(const r of runs){const kk=r.i0+'|'+r.i1+'|'+r.l;const prev=byRow.get(kk);if(prev&&prev.j1+1===r.j)prev.j1=r.j;else{const s={i0:r.i0,i1:r.i1,j0:r.j,j1:r.j,l:r.l};slabs.push(s);byRow.set(kk,s)}}
    const parts=[],byLay=new Map();for(const s of slabs){const kk=[s.i0,s.i1,s.j0,s.j1].join('|'),prev=byLay.get(kk);if(prev&&prev.l1+1===s.l)prev.l1=s.l;else{const q={...s,l0:s.l,l1:s.l};parts.push(q);byLay.set(kk,q)}}
    if(parts.length<=1200||res<=8){
      const w=Math.max(.1,Math.ceil(ext[0]*k/cell)*cell),d=Math.max(.1,Math.ceil(ext[2]*k/cell)*cell),h=Math.max(.1,Math.ceil(ext[1]*k/cell)*cell),r2=v=>Math.round(v*100)/100;
      return{w:r2(w),d:r2(d),h:r2(h),parts:parts.map(q=>['box',r2((q.i0+q.i1+1)/2*cell-w/2),r2((q.j0+q.j1+1)/2*cell-d/2),r2(q.l0*cell),r2((q.i1-q.i0+1)*cell),r2((q.j1-q.j0+1)*cell),r2((q.l1-q.l0+1)*cell),0,colour])};
    }
  }
  return null;
}
function saveLibEntry(name,data){const L=libStore();const old=L[name];L[name]={name,...data,ver:((old&&old.ver)||0)+1,date:Date.now()};localStorage.setItem('studioBuildLib',JSON.stringify(L));syncLib()}
function importAsset(){
  const inp=el('input',{type:'file',accept:'.obj,.json,.ttslib'});
  inp.onchange=async()=>{const f=inp.files[0];if(!f)return;const text=await f.text(),base=f.name.replace(/\.[^.]+$/,'').slice(0,40);
    try{
      if(/\.obj$/i.test(f.name)){
        const ask=(q,d)=>window.askText?askText(q,d):Promise.resolve(prompt(q,d));
        const size=+((await ask('How long is the longest side of this model, in metres?','12'))||0);if(!(size>0))return;
        const data=objToParts(text,size,'#9a9a9a');if(!data)return alert('That OBJ file has no faces I can read.');
        const name=((await ask('Name in the library:',base))||'').trim().slice(0,40);if(!name)return;
        saveLibEntry(name,data);$('fnote').textContent=`Imported "${name}": ${data.parts.length} blocks, ${data.w} x ${data.d} x ${data.h} m. Pick it as "★ ${name}" in the Building list.`;
      }else{
        const j=JSON.parse(text),src=j.app==='terrain-buildlib'?j.buildings:j;let n=0;
        for(const[k,v]of Object.entries(src||{}))if(v&&Array.isArray(v.parts)&&v.w>0&&v.d>0&&v.h>0){saveLibEntry(String(v.name||k).slice(0,40),{w:v.w,d:v.d,h:v.h,parts:v.parts});n++}
        if(!n)return alert('That file has no library buildings in it.');$('fnote').textContent=`Imported ${n} building${n===1?'':'s'} into the library.`;
      }
      showFields();
    }catch(e){alert('Could not read that file: '+e.message)}};
  inp.click();
}
function exportLib(){const L=libStore();if(!Object.keys(L).length)return alert('The library is empty. Send buildings from the Building Maker, or import some first.');
  download(new Blob([JSON.stringify({app:'terrain-buildlib',buildings:L})],{type:'application/json'}),'my-building-library.json')}
const libButtons=button=>el('div',{className:'row'},button('Import asset (.obj / .json)…',importAsset),button('Export library…',exportLib));

/* --- garage blocks: the big mazes of lock-up garages found in Russian and eastern European towns --- */
// Draw an area like farmland. It fills with back-to-back rows of garages (doors facing the lanes), with cross passages.
function addGarages(pts,o){
  const m=mapM(),id=newId(),r=rng(o.seed*131+7),P=pts.map(q=>[q[0]*m,q[1]*m]);
  const cx=P.reduce((n,p)=>n+p[0],0)/P.length,cy=P.reduce((n,p)=>n+p[1],0)/P.length;
  let ang=o.angle/57.2958;
  if(o.align){let best=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l>best){best=l;ang=Math.atan2(q[1]-p[1],q[0]-p[0])}})}
  const co=Math.cos(ang),si=Math.sin(ang),W=(a,b)=>[cx+a*co-b*si,cy+a*si+b*co];
  const A=P.map(p=>(p[0]-cx)*co+(p[1]-cy)*si),Bq=P.map(p=>-(p[0]-cx)*si+(p[1]-cy)*co);
  const a0=Math.min(...A),a1=Math.max(...A),b0=Math.min(...Bq),b1=Math.max(...Bq),rowD=6,bay=3.2,rowL=Math.max(3,Math.round(o.bays))*bay,lane=o.lane,pitch=rowD*2+lane,passage=o.passage;
  const inside=(a,b)=>{const q=W(a,b);return inPoly(q,P)&&q[0]>6&&q[1]>6&&q[0]<m-6&&q[1]<m-6};
  const fit=(a,b,L)=>{for(const da of[-L/2,L/2])for(const db of[-rowD/2,rowD/2])if(!inside(a+da,b+db))return false;return true};
  let made=0;
  const add=(a,b,L,flip,slab)=>{
    const q=W(a,b),t=BUILD[slab?'garageslab':'garagerow'];
    if(features.buildings.length>=60000)return false;
    features.buildings.push({type:slab?'garageslab':'garagerow',u:q[0]/m,v:q[1]/m,rot:ang+(flip?Math.PI:0),w:+L.toFixed(1),d:slab?+(pitch).toFixed(1):rowD,h:slab?.1:+(2.6+r()*.5*o.heightVar*2).toFixed(2),roof:t.roof,blend:2,yard:'none',margin:0,yardH:1,gate:false,site:id,tone:(r()*1000)|0});made++;return true};
  for(let b=b0+lane/2+rowD;b+rowD+lane/2<=b1+rowD;b+=pitch){
    // one block: two rows back to back, the lower row's doors face the lane below it
    for(let a=a0;a<a1;a+=rowL+passage){
      let L=Math.min(rowL,a1-a);if(L<bay*3)continue;
      const ac=a+L/2;
      let ok1=fit(ac,b-rowD/2,L),ok2=fit(ac,b+rowD/2,L);
      // trim a row that sticks out of the area down to the bays that fit
      if(!ok1&&!ok2){const k=Math.floor(L/bay)-2;if(k<3)continue;L=k*bay;const a2=a+L/2;ok1=fit(a2,b-rowD/2,L);ok2=fit(a2,b+rowD/2,L);if(!ok1&&!ok2)continue}
      const ac2=a+L/2;
      if(o.paved&&(ok1||ok2))add(ac2,b,L,false,true);
      if(ok1&&r()<o.density)add(ac2,b-rowD/2,L,true);
      if(ok2&&r()<o.density)add(ac2,b+rowD/2,L,false);
    }
  }
  if(o.wall&&o.wall!=='none'){const ring=P.concat([P[0]]).map(p=>[clamp(p[0],6,m-6)/m,clamp(p[1],6,m-6)/m]);features.walls.push({kind:o.wall,height:WALLS[o.wall].height,pts:ring,closed:true,site:id})}
  ruinFrom(features.buildings.length-made,o.damage,o.seed);
  lastSite=id;return id;
}
function garageFields(range,choose,button,head,tick){
  const o=opt.garage;
  return[head('New garage blocks'),el('p',{textContent:'Click corners round the area (or drag to paint its edge), then right-click or press the button. It fills with rows of lock-up garages with lanes between them.'}),
    tick('Line the rows up with the longest edge',o,'align'),...(o.align?[]:[range('Row direction',0,179,1,o,'angle','°')]),
    range('Garages per row',4,24,1,o,'bays'),range('Lane width',3,12,.5,o,'lane',' m'),range('Cross passage',2,10,.5,o,'passage',' m'),
    range('Fill (how many rows are built)',.3,1,.05,o,'density'),range('Height variety',0,1,.05,o,'heightVar'),range('Damaged / ruined',0,1,.05,o,'damage'),
    tick('Paved lanes',o,'paved'),choose('Fence round the area',[['none','None'],['concrete','Concrete panel wall'],['wire','Barbed wire'],['fence','Fence']],o.wall,v=>o.wall=v),
    range('Layout seed',0,99,1,o,'seed'),el('div',{className:'row'},button('Create garage blocks',finishDraft)),
    el('div',{className:'row'},button('Remove last garages',()=>{if(lastSite)removeSite(lastSite);lastSite=null}))]
}

/* --- export one building as its own FBX --- */
function exportBuildingFbx(o){
  const n=features.buildings.indexOf(o);if(n<0)return;
  const key=`SM_TT_B${String(n).padStart(4,'0')}_`,g=unrealMeshes().find(m=>m.name.startsWith(key));
  if(!g){alert('This building has no shape to export yet.');return}
  const name=g.name.replace(/[^A-Za-z0-9_]+/g,'_'),full=libFull(o.type);
  // a Building Maker building goes out as its full-detail mesh (at its own size; scale it in the engine if you resized it here)
  download(new Blob([full?full.fbx:fbx(name,g.parts)],{type:'application/octet-stream'}),name+'.fbx');
}
