/* Dockable panels, in the manner of a game engine editor.
   Every panel has a tab. Drag a tab onto another panel's edge to dock beside it, onto its middle or its tab strip to
   join it as a tab, onto the edge of the window to dock along that side, or anywhere else to float it in its own window.
   The layout is kept per page in localStorage; named layouts can be saved, loaded, exported and reset.
   Layout: {v:1,root:node,fl:[{x,y,w,h,n:node}],hid:[ids],near:{id:otherId}}
   node:   {s:'h'|'v',k:[node,...],f:[weights]}  a row (h) or column (v) of nodes
           {t:[panel ids],a:active index}          a stack of tabs */
window.Dock=(()=>{
const el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids.filter(k=>k!=null));return e};
const clone=o=>JSON.parse(JSON.stringify(o));
const MIN=70;

function create(host,opt){
  const P=new Map();for(const p of opt.panels)P.set(p.id,{closable:true,...p});
  const KEY='studioLayout:'+opt.key,NAMES='studioLayouts:'+opt.key;
  const park=el('div','dk-park');park.style.display='none';document.body.append(park);
  const fx=el('div','dk-fx');document.body.append(fx);
  let L=null,dragging=null,held=null;
  const owner=new WeakMap(),fhost=opt.floatHost||document.body;

  /* ---- tree helpers ---- */
  const stacks=(n,out=[])=>{if(!n)return out;if(n.t)out.push(n);else n.k.forEach(c=>stacks(c,out));return out};
  const allStacks=()=>stacks(L.root).concat(...L.fl.map(f=>stacks(f.n)));
  const stackOf=id=>allStacks().find(s=>s.t.includes(id));
  const parentOf=(n,root)=>{if(!root||root.t)return null;for(const c of root.k){if(c===n)return root;const p=parentOf(n,c);if(p)return p}return null};
  const treeOf=n=>{if(contains(L.root,n))return{get:()=>L.root,set:v=>L.root=v};for(const f of L.fl)if(contains(f.n,n))return{get:()=>f.n,set:v=>f.n=v,f};return null};
  const contains=(root,n)=>root===n||!!(root&&!root.t&&root.k.some(c=>contains(c,n)));
  function tidy(n){
    if(!n)return null;
    if(n.t){n.t=n.t.filter((id,i)=>P.has(id)&&n.t.indexOf(id)===i);if(!n.t.length)return null;n.a=Math.max(0,Math.min(n.t.length-1,n.a|0));return n}
    const k=[],f=[];
    n.k.forEach((c,i)=>{const w=n.f&&n.f[i]>0?n.f[i]:1,d=tidy(c);if(!d)return;
      if(!d.t&&d.s===n.s){const sum=d.f.reduce((a,b)=>a+b,0)||1;d.k.forEach((g,j)=>{k.push(g);f.push(w*d.f[j]/sum)})}else{k.push(d);f.push(w)}});
    if(!k.length)return null;if(k.length===1)return k[0];
    n.k=k;n.f=f;return n}
  function normal(){
    L.root=tidy(L.root);L.fl=L.fl.filter(f=>(f.n=tidy(f.n)));
    if(!L.root){const f=L.fl.shift();L.root=f?f.n:{t:[],a:0}}
  }
  const visible=()=>new Set(allStacks().flatMap(s=>s.t));

  /* ---- loading and saving ---- */
  function valid(x){return x&&x.v===1&&x.root&&Array.isArray(x.fl)}
  function adopt(x){
    L=clone(x);L.hid=(L.hid||[]).filter(id=>P.has(id));L.near=L.near||{};normal();
    // a panel that is neither placed nor closed (for example one added in a newer version) goes next to its home panel
    const seen=visible();
    for(const[id,p]of P){if(seen.has(id)||L.hid.includes(id))continue;place(id,p.home)}
    for(const id of L.hid)if(seen.has(id)){L.hid=L.hid.filter(h=>h!==id)}
  }
  function place(id,near){
    const s=near&&stackOf(near)||allStacks().filter(s=>s!==stackOf(opt.main))[0]||allStacks()[0];
    if(!s.t.length){s.t.push(id);s.a=0;return}
    s.t.push(id);if(!s.t[s.a]||!P.has(s.t[s.a]))s.a=s.t.length-1;
  }
  function store(){try{localStorage.setItem(KEY,JSON.stringify(held||L))}catch(e){}}
  function load(){let x=null;try{x=JSON.parse(localStorage.getItem(KEY))}catch(e){}adopt(valid(x)?x:{v:1,root:opt.layout,fl:[],hid:opt.hidden||[]})}

  /* ---- drawing the layout ---- */
  function render(){
    normal();
    for(const p of P.values())park.append(p.el);
    host.textContent='';host.append(draw(L.root));
    fhost.querySelectorAll(':scope>.dk-float').forEach(e=>e.remove());
    L.fl.forEach(f=>fhost.append(floatWin(f)));
    for(const id of L.hid)park.append(P.get(id).el);
    store();
    requestAnimationFrame(()=>{dispatchEvent(new Event('resize'));opt.onLayout&&opt.onLayout()});
  }
  function draw(n){
    if(n.t)return drawStack(n);
    const box=el('div','dk-split dk-'+n.s);owner.set(box,n);
    n.k.forEach((c,i)=>{
      if(i){const g=el('div','dk-gut');g.onpointerdown=e=>gutter(e,box,n,i-1);box.append(g)}
      const d=draw(c);d.style.flex=`${n.f[i]} 1 0px`;box.append(d)});
    return box}
  function drawStack(n){
    const bar=el('div','dk-bar'),body=el('div','dk-body'),box=el('div','dk-stack',bar,body);owner.set(box,n);
    n.t.forEach((id,i)=>{
      const p=P.get(id),on=i===n.a,tab=el('div','dk-tab'+(on?' on':''),el('span','dk-dot'),el('span','dk-name',p.title));
      tab.title=p.tip||p.title;tab.dataset.panel=id;
      if(p.closable){const x=el('span','dk-x','×');x.title='Close this panel (Window menu brings it back)';x.onpointerdown=e=>e.stopPropagation();x.onclick=e=>{e.stopPropagation();hide(id)};tab.append(x)}
      tab.onpointerdown=e=>tabDown(e,n,id);
      bar.append(tab);
      p.el.classList.add('dk-panel');p.el.classList.toggle('dk-off',!on);body.append(p.el)});
    bar.append(el('span','dk-fill'));
    const cur=P.get(n.t[n.a]);
    if(cur&&cur.help&&opt.help){const h=el('button','dk-help','?');h.type='button';h.title='Help for '+cur.title;h.onclick=()=>opt.help(cur.help);bar.append(h)}
    bar.onpointerdown=e=>{if(e.target===bar||e.target.classList.contains('dk-fill'))moveFloat(e,box)};
    return box}
  function floatWin(f){
    const w=el('div','dk-float');owner.set(w,f);
    const keep=()=>{f.w=Math.max(200,Math.min(innerWidth-20,f.w));f.h=Math.max(120,Math.min(innerHeight-20,f.h));f.x=Math.max(0,Math.min(innerWidth-80,f.x));f.y=Math.max(0,Math.min(innerHeight-40,f.y))};keep();
    Object.assign(w.style,{left:f.x+'px',top:f.y+'px',width:f.w+'px',height:f.h+'px'});
    const grip=el('div','dk-grip');grip.title='Drag to resize';
    grip.onpointerdown=e=>{e.preventDefault();grip.setPointerCapture(e.pointerId);const x0=e.clientX,y0=e.clientY,w0=f.w,h0=f.h;
      grip.onpointermove=ev=>{f.w=w0+ev.clientX-x0;f.h=h0+ev.clientY-y0;keep();w.style.width=f.w+'px';w.style.height=f.h+'px';opt.onResize&&opt.onResize()};
      grip.onpointerup=()=>{grip.onpointermove=grip.onpointerup=null;store();dispatchEvent(new Event('resize'))}};
    w.append(draw(f.n),grip);
    w.onpointerdown=()=>{document.querySelectorAll('.dk-float').forEach(o=>o.style.zIndex=o===w?41:40)};
    return w}

  /* ---- the gutter between two panels ---- */
  function gutter(e,box,n,i){
    e.preventDefault();const g=e.currentTarget;g.setPointerCapture(e.pointerId);g.classList.add('on');
    const kids=[...box.children].filter(c=>!c.classList.contains('dk-gut')),a=kids[i],b=kids[i+1],h=n.s==='h';
    const size=x=>h?x.getBoundingClientRect().width:x.getBoundingClientRect().height;
    const sa=size(a),sb=size(b),wa=n.f[i],wb=n.f[i+1],start=h?e.clientX:e.clientY;
    g.onpointermove=ev=>{const d=(h?ev.clientX:ev.clientY)-start,na=Math.max(MIN,Math.min(sa+sb-MIN,sa+d)),t=(wa+wb);
      n.f[i]=t*na/(sa+sb);n.f[i+1]=t-n.f[i];a.style.flex=`${n.f[i]} 1 0px`;b.style.flex=`${n.f[i+1]} 1 0px`;opt.onResize&&opt.onResize()};
    g.onpointerup=()=>{g.classList.remove('on');g.onpointermove=g.onpointerup=null;store();dispatchEvent(new Event('resize'))}}

  /* ---- moving a floating window by its tab strip ---- */
  function moveFloat(e,box){
    const w=box.closest('.dk-float');if(!w)return;const f=owner.get(w);e.preventDefault();
    const x0=e.clientX-f.x,y0=e.clientY-f.y,bar=e.currentTarget;bar.setPointerCapture(e.pointerId);
    bar.onpointermove=ev=>{f.x=Math.max(0,Math.min(innerWidth-80,ev.clientX-x0));f.y=Math.max(0,Math.min(innerHeight-30,ev.clientY-y0));w.style.left=f.x+'px';w.style.top=f.y+'px'};
    bar.onpointerup=()=>{bar.onpointermove=bar.onpointerup=null;store()}}

  /* ---- dragging a tab ---- */
  function tabDown(e,n,id){
    if(e.button!==0)return;
    const x0=e.clientX,y0=e.clientY,tab=e.currentTarget;let live=false,drop=null;
    tab.setPointerCapture(e.pointerId);
    const ghost=el('div','dk-ghost',P.get(id).title),zone=el('div','dk-zone');
    tab.onpointermove=ev=>{
      if(!live){if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<6)return;live=true;dragging=id;fx.append(zone,ghost);document.body.classList.add('dk-dragging')}
      ghost.style.left=ev.clientX+14+'px';ghost.style.top=ev.clientY+10+'px';
      drop=target(ev.clientX,ev.clientY,n,id);
      if(drop&&drop.r){const r=drop.r;Object.assign(zone.style,{display:'block',left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});zone.className='dk-zone '+drop.kind}else zone.style.display='none';
    };
    const end=ev=>{tab.onpointermove=tab.onpointerup=tab.onpointercancel=null;fx.textContent='';document.body.classList.remove('dk-dragging');dragging=null;
      if(!live){if(ev&&ev.type==='pointerup'){const i=n.t.indexOf(id);if(i!==n.a){n.a=i;render()}}return}
      if(drop)apply(drop,n,id,ev)};
    tab.onpointerup=end;tab.onpointercancel=()=>{live=false;end()};
  }
  // where a tab would land if let go here
  function target(x,y,src,id){
    const hits=document.elementsFromPoint(x,y);
    const hostBox=host.getBoundingClientRect(),edge=16;
    const sEl=hits.map(h=>h.closest&&h.closest('.dk-stack')).find(Boolean);
    // a row of tabs takes the panel as another tab
    if(sEl&&hits.some(h=>h.closest&&h.closest('.dk-bar'))){const n=owner.get(sEl);if(n===src)return null;return{kind:'tab',n,r:rect(sEl.getBoundingClientRect())}}
    // the edges of the main area dock along the whole side
    if(x>=hostBox.left&&x<=hostBox.right&&y>=hostBox.top&&y<=hostBox.bottom&&!hits.some(h=>h.closest&&h.closest('.dk-float'))){
      const d={left:x-hostBox.left,right:hostBox.right-x,top:y-hostBox.top,bottom:hostBox.bottom-y},side=Object.keys(d).reduce((a,b)=>d[a]<d[b]?a:b);
      if(d[side]<edge)return{kind:'outer',side,r:half(rect(hostBox),side,.25)}}
    if(!sEl)return{kind:'float',r:{x:x-20,y:y-12,w:340,h:380}};
    const n=owner.get(sEl),r=rect(sEl.getBoundingClientRect()),only=n===src&&src.t.length===1;
    const rx=(x-r.x)/r.w,ry=(y-r.y)/r.h,d={left:rx,right:1-rx,top:ry,bottom:1-ry},side=Object.keys(d).reduce((a,b)=>d[a]<d[b]?a:b);
    if(d[side]<.28){if(only)return null;return{kind:'edge',n,side,r:half(r,side,.5)}}
    if(n===src)return null;
    return{kind:'tab',n,r}}
  const rect=b=>({x:b.left,y:b.top,w:b.width,h:b.height});
  const half=(r,side,k)=>side==='left'?{...r,w:r.w*k}:side==='right'?{...r,x:r.x+r.w*(1-k),w:r.w*k}:side==='top'?{...r,h:r.h*k}:{...r,y:r.y+r.h*(1-k),h:r.h*k};
  function apply(drop,src,id,ev){
    src.t.splice(src.t.indexOf(id),1);src.a=Math.min(src.a,src.t.length-1);
    const fresh={t:[id],a:0};
    if(drop.kind==='tab'){drop.n.t.push(id);drop.n.a=drop.n.t.length-1}
    else if(drop.kind==='float'){L.fl.push({x:drop.r.x,y:drop.r.y,w:drop.r.w,h:drop.r.h,n:fresh})}
    else if(drop.kind==='outer'){const dir=drop.side==='left'||drop.side==='right'?'h':'v',first=drop.side==='left'||drop.side==='top';
      L.root={s:dir,k:first?[fresh,L.root]:[L.root,fresh],f:first?[1,3]:[3,1]}}
    else{const dir=drop.side==='left'||drop.side==='right'?'h':'v',first=drop.side==='left'||drop.side==='top',tr=treeOf(drop.n),par=parentOf(drop.n,tr.get());
      if(par&&par.s===dir){const i=par.k.indexOf(drop.n),w=par.f[i]/2;par.f[i]=w;par.k.splice(first?i:i+1,0,fresh);par.f.splice(first?i:i+1,0,w)}
      else{const split={s:dir,k:first?[fresh,drop.n]:[drop.n,fresh],f:[1,1]};
        if(par){par.k[par.k.indexOf(drop.n)]=split}else tr.set(split)}}
    render();opt.onChange&&opt.onChange();
  }

  /* ---- showing, hiding and naming panels ---- */
  function hide(id){
    const s=stackOf(id);if(!s)return;const p=P.get(id);if(!p.closable)return;
    const other=s.t.find(t=>t!==id)||neighbour(s);if(other)L.near[id]=other;
    s.t.splice(s.t.indexOf(id),1);s.a=Math.min(s.a,s.t.length-1);
    if(!L.hid.includes(id))L.hid.push(id);render();opt.onChange&&opt.onChange()}
  function neighbour(s){const tr=treeOf(s),par=tr&&parentOf(s,tr.get());if(!par)return null;const sib=par.k.find(c=>c!==s);return sib?stacks(sib)[0]&&stacks(sib)[0].t[0]:null}
  function show(id,focus=true){
    if(!P.has(id))return;
    let s=stackOf(id);
    if(!s){L.hid=L.hid.filter(h=>h!==id);const near=L.near[id];
      if(near&&stackOf(near))place(id,near);else place(id,P.get(id).home);s=stackOf(id)}
    else if(!focus||s.t[s.a]===id)return;
    if(focus)s.a=s.t.indexOf(id);
    render()}
  const shown=id=>{const s=stackOf(id);return!!s&&s.t[s.a]===id};
  function title(id,text){const p=P.get(id);if(!p||p.title===text)return;p.title=text;document.querySelectorAll(`.dk-tab[data-panel="${id}"] .dk-name`).forEach(n=>n.textContent=text)}

  /* ---- named layouts ---- */
  const named=()=>{try{return JSON.parse(localStorage.getItem(NAMES))||{}}catch(e){return{}}};
  const saveNamed=m=>{try{localStorage.setItem(NAMES,JSON.stringify(m))}catch(e){}};
  function saveAs(name){if(!name)return;const m=named();m[name]=clone(L);saveNamed(m)}
  function use(x){if(!valid(x))return false;adopt(x);render();return true}
  const api={
    show,hide,shown,title,render,
    isOpen:id=>!!stackOf(id),
    panels:()=>[...P.values()].map(p=>({id:p.id,title:p.title,open:!!stackOf(p.id),closable:p.closable})),
    toggle:id=>stackOf(id)?hide(id):show(id),
    reset:()=>use({v:1,root:clone(opt.layout),fl:[],hid:opt.hidden||[]}),
    preset:name=>{const p=(opt.presets||{})[name];return p?use({v:1,fl:[],hid:[],...clone(p)}):false},
    presets:()=>Object.keys(opt.presets||{}),
    names:()=>Object.keys(named()).sort(),
    saveAs,load:name=>use(named()[name]),remove:name=>{const m=named();delete m[name];saveNamed(m)},
    json:()=>JSON.stringify({studioLayout:opt.key,current:L,named:named()},null,1),
    read:text=>{const x=JSON.parse(text);if(!x||x.studioLayout!==opt.key)throw new Error('This file is a layout for another page.');
      if(x.named&&typeof x.named==='object'){const m=named();for(const[k,v]of Object.entries(x.named))if(valid(v))m[k]=v;saveNamed(m)}
      return x.current?use(x.current):true},
    get layout(){return clone(L)},
    // a layout for a moment (for example beside a full-window editor); the user's own layout stays saved and comes back
    borrow:x=>{if(!held)held=clone(L);adopt({v:1,fl:[],hid:[],...clone(x)});render()},
    giveBack:()=>{if(!held)return;const h=held;held=null;adopt(h);render()},
    get borrowed(){return!!held}};

  /* ---- the Window menu: panels, then layouts ---- */
  api.menu=say=>{
    const items=[{head:'Panels'}];
    for(const p of api.panels())items.push([(p.open?'✓  ':'     ')+p.title,()=>p.open?(p.closable?hide(p.id):show(p.id)):show(p.id),'',null,p.closable?'':'Always open']);
    items.push(null,{head:'Layout'});
    for(const k of api.presets())items.push(['Use the '+k+' layout',()=>api.preset(k)]);
    items.push(['Reset to the default layout',()=>{api.reset();say&&say('Layout reset.')}]);
    items.push(['Save layout as…',async()=>{const n=(await ask('Name this layout. Saving with a name already used replaces it.',api.names()[0]||'My layout')||'').trim();if(n){saveAs(n);say&&say('Saved the layout "'+n+'".')}}]);
    const ns=api.names();
    if(ns.length){items.push(null,{head:'Saved layouts'});for(const n of ns)items.push(['Load "'+n+'"',()=>{api.load(n);say&&say('Loaded the layout "'+n+'".')}]);
      items.push(['Delete a saved layout…',async()=>{const n=(await ask('Type the name of the layout to delete:\n'+ns.join(', '),'')||'').trim();if(ns.includes(n)){api.remove(n);say&&say('Deleted "'+n+'".')}}])}
    items.push(null,['Export layouts to a file…',()=>{const b=new Blob([api.json()],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=opt.key+'_layouts.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}],
      ['Import layouts from a file…',()=>{const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{api.read(await i.files[0].text());say&&say('Layouts imported.')}catch(e){say&&say('Could not read that file: '+e.message)}};i.click()}]);
    return items};

  load();render();
  // keep floating windows on screen when the program window shrinks
  addEventListener('resize',()=>{if(dragging)return;document.querySelectorAll('.dk-float').forEach(w=>{const f=owner.get(w);if(!f)return;const x=Math.max(0,Math.min(innerWidth-80,f.x)),y=Math.max(0,Math.min(innerHeight-40,f.y));if(x!==f.x||y!==f.y){f.x=x;f.y=y;w.style.left=x+'px';w.style.top=y+'px'}})});
  return api}

/* the look shared by every page */
const css=`
.dk-root{flex:1;display:flex;min-height:0;min-width:0;background:#0b0b0b;padding:2px}
.dk-split{display:flex;min-width:0;min-height:0;flex:1}.dk-split.dk-v{flex-direction:column}
.dk-gut{flex:none;background:#0b0b0b;position:relative;z-index:2}
.dk-h>.dk-gut{width:4px;cursor:col-resize}.dk-v>.dk-gut{height:4px;cursor:row-resize}
.dk-gut:hover,.dk-gut.on{background:#0070e0}
.dk-stack{display:flex;flex-direction:column;min-width:${MIN}px;min-height:${MIN}px;background:#242424;border-radius:3px;overflow:hidden}
.dk-bar{flex:none;display:flex;align-items:flex-end;height:28px;background:#121212;padding:0 2px;gap:1px;overflow:hidden;cursor:default}
.dk-tab{display:flex;align-items:center;gap:7px;height:25px;padding:0 8px 0 10px;border-radius:4px 4px 0 0;color:#8f8f8f;font:600 12px "Segoe UI",system-ui,sans-serif;white-space:nowrap;cursor:pointer;user-select:none;max-width:220px;background:#1a1a1a}
.dk-tab:hover{color:#ddd;background:#202020}
.dk-tab.on{background:#242424;color:#f0f0f0;box-shadow:inset 0 2px 0 #0070e0}
.dk-name{overflow:hidden;text-overflow:ellipsis}
.dk-dot{width:6px;height:6px;border-radius:50%;background:#505050;flex:none}.dk-tab.on .dk-dot{background:#26a0ff}
.dk-x{width:16px;height:16px;display:flex;align-items:center;justify-content:center;border-radius:3px;color:#777;font-size:14px;line-height:1;visibility:hidden}
.dk-tab:hover .dk-x,.dk-tab.on .dk-x{visibility:visible}.dk-x:hover{background:#3a3a3a;color:#fff}
.dk-fill{flex:1;align-self:stretch}
.dk-help{flex:none;align-self:center;width:20px!important;height:20px!important;min-width:0!important;padding:0!important;margin:0 4px!important;border-radius:50%!important;border:1px solid #3a3a3a!important;background:#1b1b1b!important;color:#8fbfef!important;font:700 11px "Segoe UI",sans-serif!important;cursor:pointer;flex:none!important}
.dk-help:hover{background:#0070e0!important;color:#fff!important;border-color:#26a0ff!important}
.dk-body{flex:1;min-height:0;min-width:0;position:relative;display:flex;flex-direction:column}
.dk-body>.dk-panel{flex:1;min-height:0;min-width:0}
.dk-body>.dk-off{display:none!important}
.dk-float{position:fixed;z-index:40;display:flex;flex-direction:column;background:#0b0b0b;border:1px solid #3a3a3a;border-radius:5px;box-shadow:0 14px 40px #000c;padding:2px}
.dk-float>.dk-stack,.dk-float>.dk-split{flex:1}
.dk-float .dk-bar{cursor:move}
.dk-grip{position:absolute;right:0;bottom:0;width:14px;height:14px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 50%,#555 50%,#555 60%,transparent 60%,transparent 72%,#555 72%,#555 82%,transparent 82%);z-index:3}
.dk-fx{position:fixed;inset:0;pointer-events:none;z-index:500}
.dk-zone{position:fixed;display:none;background:#0070e033;border:2px solid #26a0ff;border-radius:4px;transition:all .06s}
.dk-zone.float{background:#ffffff10;border-style:dashed;border-color:#888}
.dk-ghost{position:fixed;background:#0070e0;color:#fff;font:600 12px "Segoe UI",sans-serif;padding:4px 10px;border-radius:4px;box-shadow:0 4px 14px #000a;white-space:nowrap}
body.dk-dragging,body.dk-dragging *{cursor:grabbing!important;user-select:none!important}
`;
const style=document.createElement('style');style.textContent=css+`
.dk-ask{position:fixed;inset:0;z-index:100001;background:#0009;display:flex;align-items:center;justify-content:center}
.dk-ask>div{background:#242424;border:1px solid #3d3d3d;border-radius:6px;box-shadow:0 18px 50px #000;width:min(460px,92vw);padding:16px 18px;color:#ccc;font:13px "Segoe UI",system-ui,sans-serif}
.dk-ask p{margin:0 0 10px;white-space:pre-wrap;line-height:1.45;color:#ddd}
.dk-ask input,.dk-ask textarea{width:100%;box-sizing:border-box;background:#0f0f0f;border:1px solid #3d3d3d;border-radius:3px;color:#eee;padding:6px 8px;font:inherit}
.dk-ask textarea{height:180px;font:12px ui-monospace,monospace}
.dk-ask input:focus,.dk-ask textarea:focus{outline:1px solid #0070e0}
.dk-ask .row{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}
.dk-ask button{background:#383838;border:1px solid #484848;border-radius:4px;color:#ddd;padding:5px 16px;font:inherit;cursor:pointer}
.dk-ask button.main{background:#0070e0;border-color:#0070e0;color:#fff}`;document.head.append(style);
/* a text question in the page itself: the desktop program cannot show the browser's own prompt() box */
function ask(question,value='',o={}){return new Promise(done=>{
  const back=el('div','dk-ask'),box=el('div'),q=el('p');q.textContent=question;
  const input=document.createElement(o.long?'textarea':'input');input.value=value==null?'':String(value);if(!o.long)input.type='text';if(o.readOnly)input.readOnly=true;
  const ok=el('button','main',o.ok||'OK'),no=el('button','',o.cancel||'Cancel');ok.type=no.type='button';
  box.append(q,input,el('div','row',...(o.only?[ok]:[no,ok])));back.append(box);document.body.append(back);
  const end=v=>{back.remove();removeEventListener('keydown',key,true);done(v)};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();end(null)}else if(e.key==='Enter'&&!o.long){e.preventDefault();e.stopImmediatePropagation();end(input.value)}else e.stopPropagation()};
  addEventListener('keydown',key,true);
  ok.onclick=()=>end(input.value);no.onclick=()=>end(null);back.onpointerdown=e=>{if(e.target===back)end(null)};
  setTimeout(()=>{input.focus();input.select()},0)})}
window.askText=ask;
return{create,ask}})();
