/* Studio kit, shared by every page of Terrain Tool Studio.
   - commands and keyboard shortcuts (your own ones are set in Preferences), and the command search (Ctrl+K)
   - one set of icons, and shortcut keys in tooltips
   - Preferences (UI size, units, autosave, export folder, shortcuts, updates)
   - progress with Cancel for long jobs, the Problems panel, panels that say what to do when they are empty
   - recent projects (kept in IndexedDB, or as a path in the desktop program)
   - the link to the tab host (index.html) and to the desktop program (window.studioDesk, from desktop/preload.js)
   A page calls Studio.init({...}) once its own frame is built. Nothing here changes a page until it is asked to. */
window.Studio=(()=>{
const el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;for(const k of kids)if(k!=null&&k!==false)e.append(k);return e};
const $=id=>document.getElementById(id);
const desk=window.studioDesk||null;
const hosted=window.parent!==window&&/^studio-tab/.test(window.name||'');
const listeners={};
const on=(t,f)=>{(listeners[t]=listeners[t]||[]).push(f)};
const emit=(t,...a)=>{for(const f of listeners[t]||[])try{f(...a)}catch(e){console.error(e)}};
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
// a short message at the bottom: the page's own toast if it has one, otherwise the kit's
let toastEl=null,toastT=0;
const say=m=>{if(!m)return;const f=window.toastMsg||window.toast;if(typeof f==='function')return f(m);
  if(!toastEl){toastEl=document.createElement('div');toastEl.className='st-toast';toastEl.setAttribute('role','status');document.body.append(toastEl)}
  toastEl.textContent=m;toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),4000)};
let hooks={};

/* ---------------- icons ---------------- */
const ICONS={
  search:'M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13M15.5 15.5L21 21',gear:'M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1',
  home:'M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10',close:'M6 6l12 12M18 6L6 18',plus:'M12 5v14M5 12h14',check:'M4 12.5l5 5L20 6.5',
  warn:'M12 3L2 20h20zM12 9v5M12 17v.5',error:'M12 3a9 9 0 100 18 9 9 0 000-18M9 9l6 6M15 9l-6 6',info:'M12 3a9 9 0 100 18 9 9 0 000-18M12 11v6M12 7.5v.5',
  folder:'M3 6h6l2 2h10v11H3z',file:'M6 3h8l4 4v14H6zM14 3v4h4',clock:'M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l3 2',
  star:'M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z',play:'M7 4l13 8-13 8z',pause:'M7 4v16M17 4v16',
  eye:'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 100 6 3 3 0 000-6',help:'M12 3a9 9 0 100 18 9 9 0 000-18M9.5 9.5a2.5 2.5 0 015 0c0 2-2.5 2-2.5 4M12 16.5v.5',
  keyboard:'M2 6h20v12H2zM6 10h1M10 10h1M14 10h1M18 10h1M7 14h10',save:'M4 4h13l3 3v13H4zM8 4v5h8V4M8 20v-7h8v7',open:'M3 6h6l2 2h10v11H3z',
  undo:'M8 5L3 10l5 5M3 10h11a6 6 0 016 6v3',redo:'M16 5l5 5-5 5M21 10H10a6 6 0 00-6 6v3',export:'M12 3v12M7 8l5-5 5 5M4 15v6h16v-6',import:'M12 3v12M7 10l5 5 5-5M4 15v6h16v-6',
  trash:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',copy:'M8 8h12v12H8zM4 16V4h12',layout:'M3 4h18v16H3zM9 4v16M9 12h12',
  grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',angle:'M4 20h16M4 20L16 6M10 20a6 6 0 00-2-4.5',
  move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',rotate:'M4 12a8 8 0 0114-5.3M18 3v4h-4M20 12a8 8 0 01-14 5.3M6 21v-4h4',
  cursor:'M5 3l14 8-6 1.5-3 6.5z',brush:'M4 20c5 0 3-6 7-6l8-10 2 2-10 8c0 5-3 6-7 6z',person:'M12 2.5a2 2 0 100 4 2 2 0 000-4M8 21l2-9-2-3h8l-2 3 2 9M10 13h4',
  trail:'M4 20c3-1 3-5 6-6s5-1 6-4 1-5 4-6',camera:'M3 7h4l2-3h6l2 3h4v13H3zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7',video:'M3 6h13v12H3zM16 10l5-3v10l-5-3',
  bolt:'M13 2L4 14h7l-1 8 9-12h-7z',walk:'M13 3.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3M10 21l2-6 3 2v4M12 15l1-5 3 3h3M13 10l-4 1-2 3',fly:'M2 13l20-9-6 17-4-7zM12 14l10-10',
  frame:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M12 9a3 3 0 100 6 3 3 0 000-6',physics:'M4 21h16M6 21V9l4-3v15M14 21V4l4 3v14M9 12h1M15 10h1M15 14h1',
  dice:'M20 11a8 8 0 10-2.3 5.7M20 4v7h-7',road:'M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3',plan:'M3 4h18v16H3zM3 11h9M12 4v16M12 14h9',
  globe:'M12 3a9 9 0 100 18 9 9 0 000-18M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',cube:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
  wand:'M3 21l12-12M14 2v3M14 9v2M18 6h3M8 6h2M16.5 3.5L18 2M11.5 8.5L10 10M16.5 8.5L18 10',stairs:'M3 20h5v-5h5v-5h5V5h3',door:'M6 21V3h12v18M3 21h18M14 12v1',
  wall:'M3 6h18v12H3zM3 12h18M9 6v6M15 12v6',room:'M3 4h18v16H3zM10 20v-5h4',window:'M4 4h16v16H4zM12 4v16M4 12h16',
  ruler:'M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',flag:'M6 21V3M6 4h12l-3 4 3 4H6',bulb:'M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3',
  layers:'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',puzzle:'M4 8h4a2 2 0 114 0h4v4a2 2 0 110 4v4H4v-4a2 2 0 100-4z',
  link:'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',mirror:'M12 3v18M9 6L3 18h6zM15 6l6 12h-6z',
  box:'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',array:'M3 9h4v6H3zM10 9h4v6h-4zM17 9h4v6h-4z',split:'M3 4h18v16H3zM12 4v16',dock:'M3 4h18v16H3zM14 4v16M14 12h7',
  lock:'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4',tag:'M3 12V3h9l9 9-9 9zM7.5 7.5v.5',tree:'M12 3l-7 10h4l-5 6h16l-5-6h4zM12 19v3',build:'M4 21V10l8-6 8 6v11zM9 21v-6h6v6',
  chart:'M4 20V10M10 20V4M16 20v-7M2 20h20',sun:'M12 8a4 4 0 100 8 4 4 0 000-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
  fire:'M12 2c1 4 5 5 5 10a5 5 0 01-10 0c0-3 2-4 2-7 2 1 3 3 3 5',hammer:'M14 4l6 6-3 3-6-6zM11 7L3 15l3 3 8-8',refresh:'M4 12a8 8 0 0114-5.3L20 9M20 4v5h-5M20 12a8 8 0 01-14 5.3L4 15M4 20v-5h5',
  library:'M3 6h6l2 2h10v11H3zM8 12h3v3H8zM13 12h3v3h-3z',send:'M3 11l18-8-8 18-2-8z',map:'M9 4L3 7v13l6-3 6 3 6-3V4l-6 3zM9 4v13M15 7v13',mountain:'M2 20L10 6l4 7 3-4 5 11z',
  template:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',download:'M12 3v12M7 10l5 5 5-5M5 21h14',tabs:'M3 8h18v12H3zM3 8V5h6l1 3',dot:'M12 10a2 2 0 100 4 2 2 0 000-4',
  arrow:'M5 12h14M13 6l6 6-6 6',external:'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',cancel:'M12 3a9 9 0 100 18 9 9 0 000-18M5.6 5.6l12.8 12.8',
  paint:'M4 20c5 0 3-6 7-6l8-10 2 2-10 8c0 5-3 6-7 6z',sculpt:'M2 20L10 6l4 7 3-4 5 11z',foliage:'M12 3l-7 10h4l-5 6h16l-5-6h4zM12 19v3',
  heightmap:'M3 4h18v16H3zM12 6v8M8 11l4 4 4-4M6 18h12',logo:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',history:'M3 12a9 9 0 103-6.7M3 4v4h4M12 7v5l3 2',
  water:'M12 3c-4 6-6 9-6 12a6 6 0 0012 0c0-3-2-6-6-12',fence:'M4 21V6l2-2 2 2v15M16 21V6l2-2 2 2v15M4 10h16M4 16h16',car:'M3 16v-4l2-5h14l2 5v4zM3 16v3h3v-3M18 16v3h3v-3M7 13h1M16 13h1',
  marker:'M12 21s-7-6-7-12a7 7 0 0114 0c0 6-7 12-7 12zM12 6a3 3 0 100 6 3 3 0 000-6',sight:'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 100 6 3 3 0 000-6',
  dark:'M20 14A8 8 0 0110 4a8 8 0 1010 10z',clear:'M5 19L19 5M4 4h16v16H4z',floor:'M3 17l9 4 9-4M3 13l9 4 9-4M12 3l9 4-9 4-9-4z',theme:'M12 3a9 9 0 100 18c1 0 2-1 1-2-1-2 0-3 2-3h3a3 3 0 003-3c0-5-4-10-9-10M7 12h.5M9 8h.5M14 7h.5',
  keep:'M5 13l4 4L19 7',book:'M4 4h7a3 3 0 013 3v14a2 2 0 00-2-2H4zM20 4h-6M20 4v15h-6'};
const icon=(k,cls)=>`<svg class="si${cls?' '+cls:''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[k]||ICONS.dot}"/></svg>`;
const iconNode=k=>{const t=document.createElement('template');t.innerHTML=icon(k);return t.content.firstChild};
// puts an icon in front of a button's own text (the text and the button stay as they are, so ids, handlers and tests keep working)
function decorate(map,root=document){
  for(const[sel,k]of Object.entries(map))for(const b of root.querySelectorAll(sel)){if(b.querySelector(':scope>svg'))continue;b.prepend(iconNode(k));b.classList.add('st-ib')}
}
// adds the shortcut to a tooltip, as "Move (W)"
function tip(elOrId,keys){const e=typeof elOrId==='string'?$(elOrId):elOrId;if(!e||!keys)return;const t=e.title||e.textContent.trim();if(t.includes('('+keys+')'))return;e.title=t+' ('+keys+')'}

/* ---------------- preferences ---------------- */
const PREF='studioPrefs',DEF={scale:1,units:'m',keepMin:2,keepCount:5,exportAsk:true,exportDir:'',start:'continue',updates:true,tips:true,motion:true,keys:{}};
let prefs={...DEF,...store.get(PREF,{})};
const pref=k=>prefs[k];
function setPref(k,v){prefs={...prefs,[k]:v};store.set(PREF,prefs);applyPrefs();emit('prefs',prefs)}
addEventListener('storage',e=>{if(e.key===PREF){prefs={...DEF,...store.get(PREF,{})};applyPrefs(true);emit('prefs',prefs)}});
function applyPrefs(fromOther){
  document.documentElement.classList.toggle('st-still',!prefs.motion);
  document.documentElement.classList.toggle('st-notips',!prefs.tips);
  if(desk&&!fromOther){try{desk.setZoom&&desk.setZoom(+prefs.scale||1);desk.setSettings&&desk.setSettings({exportDir:prefs.exportDir,exportAsk:prefs.exportAsk,updates:prefs.updates})}catch(e){}}
}
const UNITS={m:[1,'m','metres'],cm:[100,'cm','Unreal units (centimetres)'],ft:[3.28084,'ft','feet']};
// a length in metres, written in the units chosen in Preferences
function len(m,d=1){const[u,s]=UNITS[prefs.units]||UNITS.m,v=m*u;return(Math.abs(v)>=1000?Math.round(v).toLocaleString():(+v.toFixed(Math.abs(v)>=100?0:d)).toLocaleString())+' '+s}

/* ---------------- commands, shortcuts and menus ---------------- */
const CMDS=new Map(),MENUS=[],SOURCES=[];
function command(c){CMDS.set(c.id,c);return c}
const clean=t=>String(t).replace(/^[✓\s]+/,'').replace(/…$/,'').trim();
function menuSource(title,items){MENUS.push([title,items])}
// every menu item, as commands with stable ids
function menuCommands(){
  const out=[];
  for(const[title,items]of MENUS){let list=[];try{list=typeof items==='function'?items():items}catch(e){continue}
    for(const it of list){if(!Array.isArray(it))continue;const[text,fn,key,id,desc]=it;if(id&&!$(id))continue;if(typeof fn!=='function')continue;
      out.push({id:'m:'+title+'/'+clean(text),label:clean(text),group:title,keys:key||'',run:fn,desc:desc||''})}}
  return out}
function allCommands(){const seen=new Set(),out=[];for(const c of[...CMDS.values(),...menuCommands()]){if(seen.has(c.id))continue;seen.add(c.id);out.push(c)}return out}
// "Ctrl+Shift+S" from a key press
function combo(e){
  let k=e.key;if(/^Key[A-Z]$/.test(e.code))k=e.code.slice(3);else if(/^Digit\d$/.test(e.code))k=e.code.slice(5);
  else k=({' ':'Space',Escape:'Esc',Delete:'Del',ArrowUp:'Up',ArrowDown:'Down',ArrowLeft:'Left',ArrowRight:'Right'})[k]||(k.length===1?k.toUpperCase():k);
  if(['Control','Shift','Alt','Meta'].includes(k))return'';
  return[(e.ctrlKey||e.metaKey)&&'Ctrl',e.altKey&&'Alt',e.shiftKey&&'Shift',k].filter(Boolean).join('+')}
const typing=t=>t&&t.matches&&(t.matches('input:not([type]),input[type=text],input[type=number],input[type=search],textarea,select')||t.isContentEditable);
function runCommand(c){if(!c)return;remember(c.id);try{const r=c.run();if(r&&r.catch)r.catch(e=>console.error(e))}catch(e){console.error(e)}}
const remember=id=>{const r=store.get('studioRecentCmds',[]).filter(x=>x!==id);r.unshift(id);store.set('studioRecentCmds',r.slice(0,10))};
addEventListener('keydown',e=>{
  if(e.defaultPrevented&&!palOpen)return;
  const k=combo(e);if(!k)return;
  if(k==='Ctrl+K'||k==='Ctrl+Shift+P'){e.preventDefault();e.stopImmediatePropagation();palOpen?closePalette():hooks.palette?hooks.palette():openPalette();return}
  if(k==='Ctrl+,'){e.preventDefault();e.stopImmediatePropagation();openPrefs();return}
  // while the page holds the keyboard (walk mode: Ctrl crouches, W walks) Ctrl+W is a game key, not close tab
  if(keyGrab&&k==='Ctrl+W'){e.preventDefault();return}
  if(hosted&&(k==='Ctrl+Tab'||k==='Ctrl+Shift+Tab'||k==='Ctrl+W'||k==='Ctrl+Shift+H')){e.preventDefault();e.stopImmediatePropagation();host.post({t:'key',key:k});return}
  if(palOpen||document.querySelector('.st-modal'))return;
  // your own shortcuts from Preferences come before the page's built-in ones
  const mine=prefs.keys||{};const id=Object.keys(mine).find(i=>mine[i]===k);if(!id)return;
  if(typing(e.target)&&!/^(Ctrl|Alt)\+/.test(k))return;
  const c=allCommands().find(x=>x.id===id);if(!c)return;
  e.preventDefault();e.stopImmediatePropagation();runCommand(c);
},true);
const keysOf=c=>(prefs.keys||{})[c.id]||c.keys||'';

/* ---------------- the command search (Ctrl+K) ---------------- */
let palOpen=false,pal=null;
// what a typed text matches: every letter in order, with word starts and whole words counting more
function score(q,text){
  if(!q)return 1;const t=text.toLowerCase();let s=0,i=0,last=-2;
  const at=t.indexOf(q);if(at>=0)return 1000-at+(at===0||/\W/.test(t[at-1])?200:0)-t.length*.5;
  for(const ch of q){if(ch===' '){continue}const j=t.indexOf(ch,i);if(j<0)return 0;s+=j===last+1?6:(j===0||/\W/.test(t[j-1]))?8:1;last=j;i=j+1}
  return s-t.length*.05}
// settings in the panels: their label, where they are, and how to get to them
function controls(){
  const roots=hooks.controls?hooks.controls():[],out=[],seen=new Set();
  for(const root of roots)for(const c of root.querySelectorAll('label,button,select')){
    if(seen.has(c)||c.closest('.st-skip,.dk-bar,#menubar,.menu'))continue;
    let label='',target=c;
    if(c.tagName==='LABEL'){const f=c.querySelector('input,select,textarea');if(!f)continue;seen.add(f);target=f;const sp=c.querySelector(':scope>span');label=(sp?sp.textContent:c.textContent)}
    else if(c.tagName==='BUTTON'){if(c.closest('label'))continue;label=c.textContent||c.title}
    else{if(c.closest('label'))continue;label=c.title||(c.options[0]&&c.options[0].text)||''}
    label=label.replace(/\s+/g,' ').trim();if(label.length<2||label.length>80)continue;
    if(!reachable(target))continue;
    const where=hooks.where?hooks.where(target):'';
    out.push({id:'c:'+label+'|'+where,label,group:where||'Setting',kind:target.tagName==='BUTTON'?'button':'setting',run:()=>reveal(target,target.tagName==='BUTTON')})}
  return out}
// hidden by a mode, tab, category or panel is fine (they can be opened); hidden for another reason is not offered
function reachable(e){for(let p=e;p&&p!==document.body;p=p.parentElement){if(p.matches('.dk-panel,.page,details,.accb,.dk-park')||hooks.opens&&hooks.opens(p))continue;if(p.hidden||p.style.display==='none'||p.classList.contains('off'))return false}return true}
function reveal(target,press){
  if(hooks.reveal)hooks.reveal(target);
  for(let p=target.parentElement;p;p=p.parentElement){if(p.tagName==='DETAILS')p.open=true}
  requestAnimationFrame(()=>{target.scrollIntoView({block:'center',behavior:'smooth'});const box=target.closest('label')||target;box.classList.remove('st-flash');void box.offsetWidth;box.classList.add('st-flash');setTimeout(()=>box.classList.remove('st-flash'),1800);
    if(press)target.click();else try{target.focus({preventScroll:true})}catch(e){}})}
const PAGES=[['er2.html','Easy Red 2 terrain tool','map'],['ohd.html','Operation: Harsh Doorstop terrain tool','map'],['squad.html','Squad SDK terrain tool','map'],['unreal.html','Unreal Engine terrain tool','map'],['maker.html','Building Maker','build'],['setup.html','Unreal and SDK setup guide','book']];
// the desktop program's own commands (Unreal plugins, updates, About), for the Help menu of every page; empty in a browser.
// The program's native menu bar is hidden on Windows and Linux, so these live here
function desktopMenu(){if(!desk)return[];const out=[null];
  if(desk.installBoth)out.push(['Install Unreal plugins (Python and C++)…',()=>desk.installBoth(),'',null,'Copies the Python plugin and builds the native C++ plugin in one go.','download']);
  if(desk.installPlugin)out.push(['Install the Unreal plugin…',()=>desk.installPlugin(),'',null,'Copies the Python plugin into your Unreal engine or project, so colours, paint layers and plants come in for you.','download']);
  if(desk.installNative)out.push(['Build the native Unreal plugin…',()=>desk.installNative(),'',null,'Builds the C++ plugin (needs Visual Studio) into the engine or one project.']);
  if(desk.removePlugins)out.push(['Uninstall plugins…',()=>desk.removePlugins()]);
  if(desk.checkUpdates)out.push(null,['Check for updates…',async()=>{say('Checking for updates…');try{const r=await desk.checkUpdates(true);say(r&&r.text)}catch(e){say('Could not check: '+(e.message||e))}},'',null,'','download']);
  if(desk.about)out.push(['About Terrain Tool Studio',()=>desk.about(),'',null,'','info']);
  return out}
function globalCommands(){
  const out=[{id:'g:home',label:'Start screen (recent projects, templates)',group:'Go to',icon:'home',run:home},
    {id:'g:prefs',label:'Preferences',group:'Program',icon:'gear',keys:'Ctrl+,',run:openPrefs},
    {id:'g:keys',label:'Keyboard shortcuts',group:'Program',icon:'keyboard',run:()=>openPrefs('keys')}];
  for(const[url,label,ic]of PAGES)if(!location.pathname.endsWith('/'+url))out.push({id:'g:'+url,label:'Open '+label,group:'Go to',icon:ic,run:()=>go(url)});
  if(desk&&desk.checkUpdates)out.push({id:'g:update',label:'Check for updates',group:'Program',icon:'download',run:async()=>{say('Checking for updates…');try{const r=await desk.checkUpdates(true);say(r&&r.text)}catch(e){say('Could not check: '+(e.message||e))}}});
  return out}
function entries(){
  const help=(hooks.help?hooks.help():[]).map(([k,title,fn])=>({id:'h:'+k,label:title,group:'Help',icon:'help',kind:'help',run:fn}));
  const extra=SOURCES.flatMap(f=>{try{return f()||[]}catch(e){return[]}});
  return[...allCommands(),...extra,...controls(),...help,...globalCommands()]}
function openPalette(){
  if(palOpen)return;palOpen=true;closeMenus();
  const list=entries(),recent=store.get('studioRecentCmds',[]);
  const input=el('input');input.type='text';input.placeholder='Search commands, settings, panels and help…';input.spellcheck=false;
  const rows=el('div','st-pal-rows'),foot=el('div','st-pal-foot');foot.innerHTML='<span><kbd>↑</kbd><kbd>↓</kbd> choose</span><span><kbd>Enter</kbd> run or go to it</span><span><kbd>Esc</kbd> close</span>';
  const box=el('div','st-pal',el('div','st-pal-in',iconNode('search'),input),rows,foot);
  pal=el('div','st-pal-back',box);document.body.append(pal);
  let shown=[],at=0;
  const KIND={setting:'Setting',button:'Button',help:'Help'};
  const draw=()=>{
    const q=input.value.trim().toLowerCase();
    if(!q){const byId=new Map(list.map(c=>[c.id,c]));shown=recent.map(id=>byId.get(id)).filter(Boolean);if(shown.length<12)shown=shown.concat(list.filter(c=>!c.kind&&!shown.includes(c)).slice(0,30-shown.length))}
    else shown=list.map(c=>[c,Math.max(score(q,c.label),score(q,c.group+' '+c.label)*.8,c.desc?score(q,c.desc)*.3:0)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,60).map(x=>x[0]);
    at=Math.min(at,Math.max(0,shown.length-1));rows.textContent='';
    if(!shown.length)rows.append(el('div','st-pal-none','Nothing matches. Try another word, for example river, export or physics.'));
    shown.forEach((c,i)=>{const r=el('div','st-pal-row'+(i===at?' on':''));const k=keysOf(c);
      const ic=c.svg?(()=>{const t=document.createElement('template');t.innerHTML=c.svg;const n=t.content.firstChild;n.setAttribute('class','si');return n})():iconNode(c.icon||(c.kind==='setting'?'list':c.kind==='button'?'cursor':c.kind==='help'?'help':'arrow'));
      r.append(ic,el('span','t',c.label),el('span','g',(KIND[c.kind]?KIND[c.kind]+' · ':'')+c.group));if(k)r.append(el('kbd','',k));
      r.onpointerdown=e=>e.preventDefault();r.onclick=()=>{closePalette();runCommand(c)};r.onpointermove=()=>{if(at!==i){at=i;mark()}};rows.append(r)});
    if(!q&&recent.length)rows.prepend(el('div','st-pal-head','Recently used'))};
  const mark=()=>{[...rows.querySelectorAll('.st-pal-row')].forEach((r,i)=>r.classList.toggle('on',i===at));const on=rows.querySelectorAll('.st-pal-row')[at];if(on)on.scrollIntoView({block:'nearest'})};
  input.oninput=()=>{at=0;draw()};
  input.onkeydown=e=>{if(e.key==='ArrowDown'){at=Math.min(shown.length-1,at+1);mark();e.preventDefault()}else if(e.key==='ArrowUp'){at=Math.max(0,at-1);mark();e.preventDefault()}
    else if(e.key==='Enter'){const c=shown[at];if(c){closePalette();runCommand(c)}e.preventDefault()}else if(e.key==='Escape'){closePalette();e.preventDefault()}e.stopPropagation()};
  pal.onpointerdown=e=>{if(e.target===pal)closePalette()};
  draw();setTimeout(()=>input.focus(),0)}
function closePalette(){if(pal)pal.remove();pal=null;palOpen=false}
const closeMenus=()=>document.querySelectorAll('.menu.open').forEach(m=>m.classList.remove('open'));

/* ---------------- progress with Cancel ---------------- */
class Cancelled extends Error{constructor(){super('Cancelled');this.cancelled=true}}
let job=null;
const prog=el('div','st-prog');prog.innerHTML='<div class="st-prog-box"><div class="st-prog-t"></div><div class="st-prog-bar"><i></i></div><div class="st-prog-s"></div><div class="st-prog-row"><button type="button" class="st-prog-x">Cancel</button></div></div>';
const PT=()=>prog.querySelector('.st-prog-t'),PB=()=>prog.querySelector('.st-prog-bar'),PS=()=>prog.querySelector('.st-prog-s'),PX=()=>prog.querySelector('.st-prog-x');
// shows a progress window; the job reports with set(fraction, text) and checks for Cancel with step()
function progress(title,o={}){
  if(!prog.isConnected)document.body.append(prog);
  const j={title,cancelled:false,frac:null,
    set(f,text){j.frac=f==null?null:Math.max(0,Math.min(1,f));if(job!==j)return;const b=PB();b.classList.toggle('busy',j.frac==null);b.firstChild.style.width=j.frac==null?'':(j.frac*100).toFixed(1)+'%';if(text!=null)PS().textContent=text;if(desk&&desk.progress)desk.progress(j.frac==null?2:j.frac)},
    check(){if(j.cancelled)throw new Cancelled()},
    async step(f,text){if(f!=null||text!=null)j.set(f,text);await new Promise(r=>setTimeout(r,0));j.check()},
    done(){if(job===j){job=null;prog.classList.remove('on');if(desk&&desk.progress)desk.progress(-1)}}};
  job=j;PT().textContent=title;PS().textContent=o.text||'';const x=PX();x.hidden=o.cancel===false;x.disabled=false;x.textContent='Cancel';
  x.onclick=()=>{j.cancelled=true;x.disabled=true;x.textContent='Stopping…';if(o.onCancel)o.onCancel()};
  j.set(o.frac==null?null:o.frac);
  clearTimeout(progress.t);progress.t=setTimeout(()=>{if(job===j)prog.classList.add('on')},o.delay==null?120:o.delay);
  return j}
// runs a job with a progress window; Cancel ends it quietly
async function task(title,fn,o={}){const j=progress(title,o);try{return await fn(j)}catch(e){if(e&&e.cancelled){say('Cancelled.');return null}throw e}finally{j.done()}}
const isCancel=e=>!!(e&&e.cancelled);
// the page's own "Working…" box becomes the progress window too
function watchBusy(box){
  if(!box)return;let mine=null;
  new MutationObserver(()=>{const up=box.style.display&&box.style.display!=='none';
    if(up&&!mine&&!job){mine=progress(hooks.busyText?hooks.busyText():'Working…',{cancel:false,delay:250})}
    else if(!up&&mine){mine.done();mine=null}}).observe(box,{attributes:true,attributeFilter:['style']})}
// a zip writer that reports each file it packs, and stops when Cancel is pressed
function zipWithProgress(zip){
  return async function(files,...rest){
    const j=job;if(!j||!Array.isArray(files))return zip.call(this,files,...rest);
    const n=files.length,base=j.frac==null?0:j.frac,span=Math.max(.05,(j.zipTo||1)-base);
    const walk={length:n,*[Symbol.iterator](){for(let i=0;i<n;i++){j.check();j.set(base+span*i/n,'Packing '+String(files[i][0]).split('/').pop()+' ('+(i+1)+' of '+n+')');yield files[i]}}};
    const out=await zip.call(this,walk,...rest);j.check();return out}}

/* ---------------- empty panels that say what to do ---------------- */
// text, then buttons as [label, function, icon]
function empty(text,actions=[],ic='info'){
  const box=el('div','st-empty st-skip');const i=iconNode(ic);i.classList.add('big');
  box.append(i,el('p','',text));
  if(actions.length){const row=el('div','st-empty-row');for(const[label,fn,k]of actions){const b=el('button','',label);b.type='button';if(k)b.prepend(iconNode(k));b.onclick=fn;row.append(b)}box.append(row)}
  return box}

/* ---------------- the Problems panel ---------------- */
// check() returns [{level:'error'|'warn'|'info', text, go(), fix:[label, function]}]; the panel lists them and counts them on its tab
function problems(o){
  const head=el('div','st-pr-head st-skip'),list=el('div','st-pr-list'),root=el('div','st-pr',head,list);
  const again=el('button','',' Check again');again.type='button';again.prepend(iconNode('refresh'));
  const counts=el('span','st-pr-count');head.append(again,counts);
  if(o.extra)for(const[label,fn,k]of o.extra){const b=el('button','',' '+label);b.type='button';if(k)b.prepend(iconNode(k));b.onclick=fn;head.append(b)}
  let found=[],timer=0,ran=0;
  const LV={error:['error','Error'],warn:['warn','Warning'],info:['info','Note']};
  function run(){
    clearTimeout(timer);timer=0;let res=[];
    try{res=o.check()||[]}catch(e){console.error(e);res=[{level:'warn',text:'The checks could not finish: '+(e&&e.message||e)}]}
    found=res;ran=Date.now();draw();
    const n=res.filter(p=>p.level!=='info').length;o.onCount&&o.onCount(n,res)}
  function draw(){
    list.textContent='';const e=found.filter(p=>p.level==='error').length,w=found.filter(p=>p.level==='warn').length;
    counts.textContent=e||w?`${e} error${e===1?'':'s'}, ${w} warning${w===1?'':'s'}`:'';
    if(!found.filter(p=>p.level!=='info').length)list.append(empty(o.clear||'No problems found. The checks run again as you work.',[],'check'));
    for(const p of found){const[k,name]=LV[p.level]||LV.info,r=el('div','st-pr-row '+k);r.append(iconNode(k),el('span','t',p.text));r.title=name+(p.go?': click to go to it':'');
      if(p.fix){const b=el('button','',p.fix[0]);b.type='button';b.onclick=e=>{e.stopPropagation();p.fix[1]();soon(300)};r.append(b)}
      if(p.go){r.classList.add('go');r.onclick=()=>p.go()}list.append(r)}}
  function soon(ms=1200){clearTimeout(timer);timer=setTimeout(()=>{(window.requestIdleCallback||setTimeout)(run,{timeout:1500})},ms)}
  again.onclick=run;
  return{el:root,run,soon,get list(){return found},get when(){return ran}}}

/* ---------------- recent projects ---------------- */
const RKEY='studioRecent',RMAX=12;
const rdb=()=>new Promise((ok,no)=>{const r=indexedDB.open('studioRecent',1);r.onupgradeneeded=()=>r.result.createObjectStore('blobs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const rtx=async(mode,fn)=>{const d=await rdb();return new Promise((ok,no)=>{const t=d.transaction('blobs',mode),q=fn(t.objectStore('blobs'));t.oncomplete=()=>{d.close();ok(q&&q.result)};t.onerror=()=>{d.close();no(t.error)}})};
const recent={
  list:()=>store.get(RKEY,[]),
  // entry: {page, name, file, path, thumb}; blob is kept when there is no file path to read it back from
  async add(e,blob){
    const all=recent.list(),key=e.page+'|'+(e.path||e.file||e.name),old=all.find(x=>x.key===key);
    const id=old?old.id:'r'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
    const keepBlob=!!blob&&!(e.path&&desk)&&blob.size<200*1048576;
    const entry={...(old||{}),...e,key,id,when:Date.now(),size:blob?blob.size:e.size||0,blob:keepBlob};
    try{if(keepBlob)await rtx('readwrite',s=>s.put(blob,id));else if(old&&old.blob)await rtx('readwrite',s=>s.delete(id))}catch(err){entry.blob=false}
    const next=[entry,...all.filter(x=>x.key!==key)];
    for(const gone of next.splice(RMAX))if(gone.blob)try{await rtx('readwrite',s=>s.delete(gone.id))}catch(err){}
    store.set(RKEY,next);if(desk&&desk.addRecent&&e.path)desk.addRecent(e.path);host.post({t:'recent'});return entry},
  async load(id){const e=recent.list().find(x=>x.id===id);if(!e)throw new Error('That project is no longer in the recent list.');
    if(e.path&&desk&&desk.readFile){const r=await desk.readFile(e.path);if(r)return{entry:e,file:new File([r.data],r.name),path:r.path};if(!e.blob)throw new Error('The file was moved or deleted: '+e.path)}
    const b=await rtx('readonly',s=>s.get(id));if(!b)throw new Error('The saved copy of that project is missing.');return{entry:e,file:new File([b],e.file||e.name)}},
  async remove(id){const all=recent.list(),e=all.find(x=>x.id===id);store.set(RKEY,all.filter(x=>x.id!==id));if(e&&e.blob)try{await rtx('readwrite',s=>s.delete(id))}catch(err){}host.post({t:'recent'})},
  async clear(){for(const e of recent.list())if(e.blob)try{await rtx('readwrite',s=>s.delete(e.id))}catch(err){}store.set(RKEY,[]);host.post({t:'recent'})}};
// a small picture of a canvas for the start screen
function thumb(canvas,w=240,h=150){try{if(!canvas||!canvas.width)return'';const o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d');g.fillStyle='#101418';g.fillRect(0,0,w,h);
  const k=Math.max(w/canvas.width,h/canvas.height);g.drawImage(canvas,(w-canvas.width*k)/2,(h-canvas.height*k)/2,canvas.width*k,canvas.height*k);return o.toDataURL('image/jpeg',.72)}catch(e){return''}}

/* ---------------- the tab host and the desktop program ---------------- */
const host={hosted,post(m){if(hosted)try{parent.postMessage({studio:1,...m},'*')}catch(e){}}};
let keyGrab=false;const grabKeys=on=>{keyGrab=!!on;host.post({t:'grab',on:keyGrab})};
function go(url){if(hosted)return host.post({t:'open',url});if(hooks.go)return hooks.go(url);location.href=url}
function home(){if(hosted)return host.post({t:'home'});if(hooks.home)return hooks.home();location.href='index.html'}
// links and window.open to the program's own pages open as tabs in the host
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||a.hasAttribute('download')||a.target==='_blank')return;
  const h=a.getAttribute('href');if(!h||h[0]==='#'||/^[a-z]+:/i.test(h))return;if(/^[\w./-]+\.html([?#].*)?$/.test(h)){e.preventDefault();go(h)}},true);
const plainOpen=window.open;
window.open=function(u,...r){if(typeof u==='string'&&/^[\w./-]+\.html([?#].*)?$/.test(u)&&(hosted||desk)){go(u);return null}return plainOpen.call(window,u,...r)};
let lastState='';
function tell(){if(!hosted)return;const t=hooks.title?hooks.title():document.title,d=!!(hooks.dirty&&hooks.dirty()),s=t+'|'+d;if(s===lastState)return;lastState=s;host.post({t:'state',title:t,dirty:d,page:hooks.page})}
// the tab host draws the menu titles above the tabs and asks this page for the items of the one that is opened
const menuFns=[];
const menuKey=(title,text,key)=>(prefs.keys||{})['m:'+title+'/'+String(text).replace(/^[✓\s]+/,'').replace(/…$/,'').trim()]||key||'';
function menuRows(title){menuFns.length=0;const rows=[],m=MENUS.find(x=>x[0]===title);if(!m)return rows;let pend=null,shown=0;
  for(const it of(typeof m[1]==='function'?m[1]():m[1])){if(!it){if(shown)rows.push({sep:1});continue}
    if(it.head){pend={head:it.head};continue}
    const[text,fn,key,id,desc,ic]=it;if(id&&!document.getElementById(id))continue;
    if(pend){rows.push(pend);pend=null}shown++;menuFns.push(fn);
    rows.push({i:menuFns.length-1,text,key:menuKey(title,text,key),desc:desc||'',svg:ic?icon(ic):''})}
  return rows}
function sendMenus(){if(hosted)host.post({t:'menus',titles:MENUS.map(m=>m[0])})}
if(hosted){document.documentElement.classList.add('hosted');addEventListener('load',()=>{setTimeout(sendMenus,700);setTimeout(sendMenus,2500)});
  document.addEventListener('pointerdown',()=>host.post({t:'menu-close'}),true)}
addEventListener('message',async e=>{
  const m=e.data;if(!m||!m.studio||e.source!==parent)return;
  if(m.t==='menu-get'){let rows=[];try{rows=menuRows(m.title)}catch(err){}host.post({t:'menu-items',title:m.title,rows});return}
  if(m.t==='menu-run'){const f=menuFns[m.i];if(f)try{f()}catch(err){}return}
  if(m.t==='shown')sendMenus();
  if(m.t==='shown'){document.documentElement.classList.remove('st-hidden');dispatchEvent(new Event('resize'));hooks.shown&&hooks.shown()}
  else if(m.t==='hidden'){document.documentElement.classList.add('st-hidden');hooks.hidden&&hooks.hidden()}
  else if(m.t==='openRecent'){try{const r=await recent.load(m.id);if(hooks.openFile)await hooks.openFile(r.file,r.path,r.entry)}catch(err){say(err.message||String(err))}}
  else if(m.t==='openFile'){if(hooks.openFile)await hooks.openFile(new File([m.data],m.name),m.path)}
  else if(m.t==='template'){if(hooks.template)await hooks.template(m.key)}
  else if(m.t==='cmd'){const c=COMMON[m.id];if(c)c()}
  else if(m.t==='closing'){try{hooks.beforeClose&&await hooks.beforeClose()}catch(err){}host.post({t:'closed'})}});
// commands the desktop program's menu sends to whichever tab is in front
const COMMON={palette:()=>hooks.palette?hooks.palette():openPalette(),prefs:()=>openPrefs(),save:()=>hooks.save&&hooks.save(),saveAs:()=>hooks.saveAs&&hooks.saveAs(),open:()=>hooks.open&&hooks.open(),
  wizard:()=>hooks.wizard&&hooks.wizard(),help:()=>window.openHelp&&window.openHelp(),undo:()=>hooks.undo&&hooks.undo(),redo:()=>hooks.redo&&hooks.redo()};
if(desk&&desk.onCommand&&!hosted)desk.onCommand((id,arg)=>{if(hooks.command&&hooks.command(id,arg)!==false)return;const c=COMMON[id];if(c)c(arg)});

/* ---------------- a window inside the page ---------------- */
function modal(title,body,buttons=[],o={}){
  const back=el('div','st-modal'),box=el('div','st-win'+(o.wide?' wide':'')),x=el('button','st-x');x.type='button';x.title='Close';x.append(iconNode('close'));
  const row=el('div','st-win-row');box.append(el('div','st-win-head',el('span','st-win-t',title),x),el('div','st-win-body',body),row);back.append(box);document.body.append(back);
  const close=()=>{back.remove();removeEventListener('keydown',key,true);o.onClose&&o.onClose()};
  const key=e=>{if(e.key==='Escape'&&!palOpen&&!document.querySelector('.dk-ask')&&back===[...document.querySelectorAll('.st-modal')].pop()){e.preventDefault();e.stopImmediatePropagation();close()}};
  addEventListener('keydown',key,true);x.onclick=close;back.onpointerdown=e=>{if(e.target===back&&!o.sticky)close()};
  for(const[label,fn,main]of buttons){const b=el('button',main?'main':'',label);b.type='button';b.onclick=()=>{const r=fn&&fn();if(r!==false)close()};row.append(b)}
  row.hidden=!buttons.length;
  // the window takes the keyboard, so Esc closes it even when a tab's page had the focus
  box.tabIndex=-1;box.style.outline='none';setTimeout(()=>{if(back.isConnected&&!box.contains(document.activeElement))try{box.focus({preventScroll:true})}catch(e){}},0);
  return{back,box,body:box.querySelector('.st-win-body'),row,close}}

/* ---------------- Preferences ---------------- */
let prefsWin=null;
function openPrefs(section){
  // one Preferences window only: asking again brings the open one forward
  if(prefsWin&&prefsWin.back.isConnected){if(section&&prefsWin.show)prefsWin.show(section);prefsWin.box.focus({preventScroll:true});return}
  const nav=el('nav','st-pf-nav'),pages=el('div','st-pf-pages'),body=el('div','st-pf',nav,pages);
  const sec={};
  const add=(k,title,ic,...kids)=>{const s=el('section','',el('h2','',title),...kids);s.dataset.k=k;sec[k]=s;pages.append(s);const b=el('button','',title);b.type='button';b.prepend(iconNode(ic));b.dataset.k=k;b.onclick=()=>show(k);nav.append(b)};
  const show=k=>{for(const s of Object.values(sec))s.hidden=s.dataset.k!==k;nav.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===k))};
  const row=(label,ctrl,note)=>el('label','st-pf-row',el('span','',label),ctrl,note?el('small','',note):null);
  const select=(k,opts)=>{const s=el('select');for(const[v,t]of opts)s.append(new Option(t,v));s.value=String(prefs[k]);s.onchange=()=>setPref(k,typeof DEF[k]==='number'?+s.value:s.value);return s};
  const check=k=>{const c=el('input');c.type='checkbox';c.checked=!!prefs[k];c.onchange=()=>setPref(k,c.checked);return c};
  add('general','General','gear',
    row('When the program starts',select('start',[['continue','Open the tabs I had open last time'],['home','Show the start screen only']])),
    row('Tips in empty panels',check('tips'),'Empty panels say what to do next, with buttons for it.'),
    row('Animations',check('motion'),'Turn off for a calmer screen: panels and windows appear without sliding or fading.'));
  const scale=el('div','st-pf-scale');
  for(const v of[.8,.9,1,1.1,1.25,1.5,1.75,2]){const b=el('button',+prefs.scale===v?'on':'',Math.round(v*100)+'%');b.type='button';b.onclick=()=>{setPref('scale',v);scale.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))};scale.append(b)}
  add('look','Appearance','eye',
    desk?row('Size of everything',scale,'For big or high-resolution screens. Ctrl and + or − in the View menu do the same.'):el('p','st-pf-note','In a web browser use Ctrl and + or Ctrl and − to make everything bigger or smaller. The desktop program has a setting for it here.'),
    row('Units for sizes',select('units',Object.entries(UNITS).map(([k,v])=>[k,v[2]])),'Used where sizes are shown, such as the building size line and the status bar. Settings you type in stay in metres.'));
  const dir=el('div','st-pf-dir'),dirText=el('code','',prefs.exportDir||'Not set: the program asks each time');
  if(desk&&desk.chooseFolder){const pick=el('button','','Choose…'),clr=el('button','','Clear');pick.type=clr.type='button';
    pick.onclick=async()=>{const d=await desk.chooseFolder(prefs.exportDir);if(d){setPref('exportDir',d);dirText.textContent=d}};clr.onclick=()=>{setPref('exportDir','');dirText.textContent='Not set: the program asks each time'};dir.append(dirText,pick,clr)}
  add('files','Files and saving','save',
    row('Keep a recovery copy every',select('keepMin',[[1,'minute'],[2,'2 minutes'],[5,'5 minutes'],[10,'10 minutes']]),'File > Recover an earlier autosave lists these copies. The current map is also saved in the program a moment after every change.'),
    row('Recovery copies to keep',select('keepCount',[[3,'3'],[5,'5'],[10,'10'],[20,'20']])),
    desk?row('Export folder',dir,'Where exports are saved.'):el('p','st-pf-note','In a web browser, exports go to your Downloads folder (or where the browser asks). The desktop program can save them straight into a folder you choose.'),
    desk?row('Ask where to save each export',check('exportAsk'),'Off: exports go straight into the export folder above.'):null);
  // shortcuts: the built-in key, and one of your own that you can set or clear
  const find=el('input');find.type='search';find.placeholder='Find a command…';const klist=el('div','st-pf-keys');
  let drawKeys=()=>{klist.textContent='';const q=find.value.trim().toLowerCase();
    for(const c of allCommands().filter(c=>!q||(c.group+' '+c.label).toLowerCase().includes(q)).sort((a,b)=>a.group.localeCompare(b.group)||a.label.localeCompare(b.label))){
      const mine=(prefs.keys||{})[c.id]||'',set=el('button','st-pf-set',mine||'Set…');set.type='button';set.title='Press, then type the keys you want. Esc cancels.';
      set.onclick=()=>{set.textContent='Type the keys…';set.classList.add('wait');
        const grab=e=>{e.preventDefault();e.stopImmediatePropagation();const k=combo(e);if(!k)return;removeEventListener('keydown',grab,true);
          if(k==='Esc'){drawKeys();return}
          const keys={...(prefs.keys||{})};for(const id of Object.keys(keys))if(keys[id]===k)delete keys[id];keys[c.id]=k;setPref('keys',keys);drawKeys()};
        addEventListener('keydown',grab,true)};
      const clr=el('button','st-pf-clr','×');clr.type='button';clr.title='Remove your shortcut';clr.hidden=!mine;clr.onclick=()=>{const keys={...(prefs.keys||{})};delete keys[c.id];setPref('keys',keys);drawKeys()};
      klist.append(el('div','st-pf-key',el('span','g',c.group),el('span','t',c.label),el('kbd','',c.keys||''),set,clr))}};
  const drawKeys0=drawKeys;drawKeys=()=>{drawKeys0();if(!allCommands().length)klist.append(el('p','st-pf-note','Open a tool to see and change its shortcuts. Each tool has its own commands.'))};
  find.oninput=drawKeys;
  const resetKeys=el('button','','Remove all my shortcuts');resetKeys.type='button';resetKeys.onclick=()=>{setPref('keys',{});drawKeys()};
  add('keys','Keyboard shortcuts','keyboard',el('p','st-pf-note','The grey key is the built-in one and always works. Set your own key next to any command; yours comes first if both use the same keys. Ctrl+K opens the command search from anywhere.'),el('div','st-pf-find',find,resetKeys),klist);
  drawKeys();
  if(desk&&desk.checkUpdates){const st=el('p','st-pf-note',''),now=el('button','','Check now');now.type='button';
    const ver=desk.version?'This is version '+desk.version+'.':'';st.textContent=ver;
    now.onclick=async()=>{st.textContent='Checking…';try{const r=await desk.checkUpdates(true);st.textContent=ver+' '+(r&&r.text||'')}catch(e){st.textContent='Could not check: '+(e.message||e)}};
    add('updates','Updates','download',row('Check for updates when the program starts',check('updates'),desk.platform==='darwin'?'You are told when a new version is on the release page.':'New versions are downloaded in the background and installed when you close the program. You are asked first.'),el('div','st-pf-find',now),st)}
  const reset=el('button','','Reset all preferences');reset.type='button';reset.onclick=()=>{if(!confirm('Put every preference back to how it was when the program was installed?'))return;prefs={...DEF};store.set(PREF,prefs);applyPrefs();emit('prefs',prefs);w.close();openPrefs(section)};
  add('reset','Reset','refresh',el('p','st-pf-note','Puts every preference back as it was. Your projects, layouts and the content browser are not touched.'),reset);
  const w=modal('Preferences',body,[['Close',null,true]],{wide:true,onClose:()=>{prefsWin=null}});
  prefsWin=w;w.show=k=>{if(sec[k])show(k)};
  show(section&&sec[section]?section:'general')}

/* ---------------- a step-by-step window (the export wizard uses it) ---------------- */
// steps: [{title, draw(box, wiz) -> optional promise, next:'label', go:async(wiz)->bool}]
function wizard(title,steps,o={}){
  let at=0;const crumbs=el('div','st-wz-steps'),stage=el('div','st-wz-body');
  const w=modal(title,el('div','st-wz',crumbs,stage),[],{wide:true,sticky:true});
  const back=el('button','','Back'),next=el('button','main','Next');back.type=next.type='button';const shut=el('button','','Close');shut.type='button';shut.onclick=()=>w.close();
  w.row.hidden=false;w.row.append(shut,el('span','st-gap'),back,next);
  const wiz={w,data:o.data||{},go:i=>draw(i),next:()=>draw(at+1),busy:b=>{next.disabled=back.disabled=b},setNext:t=>{next.textContent=t}};
  async function draw(i){at=Math.max(0,Math.min(steps.length-1,i));const s=steps[at];
    crumbs.textContent='';steps.forEach((x,k)=>{const c=el('span',k===at?'on':k<at?'done':'',(k+1)+'. '+x.title);crumbs.append(c)});
    stage.textContent='';back.hidden=at===0;next.textContent=s.next||(at===steps.length-1?'Finish':'Next');next.disabled=false;
    await (s.draw&&s.draw(stage,wiz))}
  back.onclick=()=>draw(at-1);
  next.onclick=async()=>{const s=steps[at];if(s.go){wiz.busy(true);let ok=false;try{ok=await s.go(wiz)}catch(e){if(!isCancel(e)){console.error(e);say('That did not work: '+(e.message||e))}}finally{wiz.busy(false)}if(ok===false)return}
    if(at===steps.length-1)return w.close();draw(at+1)};
  draw(0);return wiz}

/* ---------------- the look ---------------- */
const css=`
svg.si{width:15px;height:15px;flex:none;vertical-align:-3px}
/* drop-down menus: icon column, label, shortcut, and a description under the label, the same in every tool */
#menubar .drop,#toolbar .drop{width:max-content;min-width:250px;max-width:440px}
#menubar .drop button,#toolbar .drop button{display:grid;grid-template-columns:16px minmax(0,1fr) auto;column-gap:10px;row-gap:0;align-items:center;justify-content:normal;text-align:left;padding:6px 10px;min-height:28px;white-space:normal;flex:none;height:auto}
#menubar .drop button>svg,#menubar .drop button>.ic,#toolbar .drop button>svg,#toolbar .drop button>.ic{grid-column:1;grid-row:1;width:16px;height:16px;margin:0;opacity:.85;display:block}
#menubar .drop button .t,#toolbar .drop button .t{grid-column:2;grid-row:1;flex:none;padding:0;white-space:normal;line-height:1.3}
#menubar .drop button kbd,#toolbar .drop button kbd{grid-column:3;grid-row:1;justify-self:end;white-space:nowrap;padding-left:14px}
#menubar .drop button kbd:empty,#toolbar .drop button kbd:empty{display:none}
#menubar .drop button .d,#toolbar .drop button .d{grid-column:2/4;grid-row:2;margin:1px 0 0;flex:none}
#menubar .drop .dhead{padding:8px 10px 3px}

button.st-ib>svg.si:first-child{margin-right:5px;opacity:.9}
.st-still *,.st-still *::before,.st-still *::after{transition:none!important;animation:none!important}
.st-notips .st-empty-tip{display:none}
@keyframes stflash{0%{box-shadow:0 0 0 2px #26a0ff,0 0 14px #26a0ffaa}100%{box-shadow:0 0 0 2px transparent}}
.st-flash{animation:stflash 1.8s ease-out;border-radius:3px}
.st-pal-back{position:fixed;inset:0;z-index:100050;background:#0007;display:flex;justify-content:center;align-items:flex-start;padding-top:9vh}
.st-pal{width:min(680px,94vw);background:#202020;border:1px solid #3d3d3d;border-radius:8px;box-shadow:0 24px 60px #000;display:flex;flex-direction:column;max-height:72vh;overflow:hidden;color:#ccc;font:13px "Segoe UI",system-ui,sans-serif}
.st-pal-in{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #333}
.st-pal-in svg{width:18px;height:18px;color:#8a8a8a}
.st-pal-in input{flex:1;background:none;border:0;outline:0;color:#fff;font:15px "Segoe UI",system-ui,sans-serif;padding:4px 0}
.st-pal-rows{overflow:auto;padding:4px 0}
.st-pal-head{padding:6px 16px 2px;color:#777;font-size:11px;text-transform:uppercase;letter-spacing:.06em}
.st-pal-row{display:flex;align-items:center;gap:10px;padding:7px 16px;cursor:pointer}
.st-pal-row.on{background:#0070e0;color:#fff}.st-pal-row.on .g{color:#d8ebff}
.st-pal-row .t{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.st-pal-row .g{color:#7c7c7c;font-size:12px;white-space:nowrap;max-width:45%;overflow:hidden;text-overflow:ellipsis}
.st-pal-row kbd,.st-pal-foot kbd,.st-pf kbd{background:#2c2c2c;border:1px solid #444;border-bottom-width:2px;border-radius:3px;padding:0 5px;font:11px "Segoe UI",sans-serif;color:#ddd}
.st-pal-none{padding:18px 16px;color:#888}
.st-pal-foot{display:flex;gap:16px;padding:7px 14px;border-top:1px solid #333;color:#777;font-size:12px}
.st-prog{position:fixed;inset:0;z-index:100040;background:#0006;display:none;align-items:center;justify-content:center}
.st-toast{position:fixed;left:50%;bottom:30px;transform:translate(-50%,8px);max-width:70vw;background:#1c1c1c;color:#ddd;border:1px solid #3a3a3a;border-radius:4px;padding:8px 14px;font:12px/1.45 system-ui,sans-serif;box-shadow:0 6px 20px #0008;z-index:100060;opacity:0;pointer-events:none;transition:opacity .15s,transform .15s}
.st-toast.on{opacity:1;transform:translate(-50%,0)}
.st-prog.on{display:flex}
.st-prog-box{width:min(440px,90vw);background:#242424;border:1px solid #3d3d3d;border-radius:6px;padding:16px 18px;box-shadow:0 18px 50px #000;color:#ccc;font:13px "Segoe UI",system-ui,sans-serif}
.st-prog-t{color:#fff;font-weight:600;margin-bottom:10px}
.st-prog-bar{height:6px;background:#111;border-radius:3px;overflow:hidden;position:relative}
.st-prog-bar i{display:block;height:100%;background:#0070e0;width:0;transition:width .15s}
.st-prog-bar.busy i{width:35%!important;position:absolute;animation:stbusy 1.1s ease-in-out infinite}
@keyframes stbusy{0%{left:-35%}100%{left:100%}}
.st-prog-s{color:#9a9a9a;min-height:18px;margin-top:8px;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.st-prog-row{display:flex;justify-content:flex-end;margin-top:8px}
.st-prog-row button,.st-win-row button,.st-empty-row button,.st-pr-head button,.st-pf button,.st-wz button{background:#383838;border:1px solid #484848;border-radius:4px;color:#ddd;padding:5px 14px;font:13px "Segoe UI",system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.st-prog-row button:hover,.st-win-row button:hover,.st-empty-row button:hover,.st-pr-head button:hover,.st-pf button:hover,.st-wz button:hover{background:#444;border-color:#555}
.st-win-row button.main,.st-wz button.main{background:#0070e0;border-color:#0070e0;color:#fff}
.st-win-row button.main:hover,.st-wz button.main:hover{background:#1580ea}
.st-win button:disabled,.st-prog button:disabled,.st-wz button:disabled{opacity:.5;cursor:default}
.st-hosted .homebtn,.st-hosted #menubar .mbsearch,.st-hosted #menubar .mbicon,.st-hosted #menubar>.logo{display:none!important}
.st-empty[hidden],.st-pr[hidden],.st-prog-x[hidden]{display:none!important}
.st-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:22px 16px;color:#8d8d8d;font:13px/1.5 "Segoe UI",system-ui,sans-serif}
.st-empty svg.big{width:30px;height:30px;color:#4f6f8f;stroke-width:1.4}
.st-empty p{margin:0;max-width:300px}
.st-empty-row{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:4px}
.st-pr{display:flex;flex-direction:column;height:100%;min-height:0;font:13px "Segoe UI",system-ui,sans-serif}
.st-pr-head{display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid #1a1a1a;background:#2a2a2a;flex-wrap:wrap}
.st-pr-head button{padding:3px 10px;font-size:12px}
.st-pr-count{color:#999;font-size:12px;margin-left:auto}
.st-pr-list{flex:1;overflow:auto;padding:4px 0}
.st-pr-row{display:flex;align-items:flex-start;gap:8px;padding:6px 10px;color:#c8c8c8;border-bottom:1px solid #2c2c2c;line-height:1.4}
.st-pr-row.go{cursor:pointer}.st-pr-row.go:hover{background:#2e3640}
.st-pr-row .t{flex:1}
.st-pr-row svg{margin-top:2px}.st-pr-row.error svg{color:#ff6a5c}.st-pr-row.warn svg{color:#f0b429}.st-pr-row.info svg{color:#5aa9ff}
.st-pr-row button{background:#383838;border:1px solid #484848;border-radius:3px;color:#ddd;padding:2px 9px;font:12px "Segoe UI",sans-serif;cursor:pointer;flex:none}
.st-modal{position:fixed;inset:0;z-index:100020;background:#0009;display:flex;align-items:center;justify-content:center}
.st-win{background:#242424;border:1px solid #3d3d3d;border-radius:6px;box-shadow:0 18px 50px #000;width:min(520px,94vw);max-height:88vh;display:flex;flex-direction:column;color:#ccc;font:13px "Segoe UI",system-ui,sans-serif}
.st-win.wide{width:min(860px,96vw);height:min(640px,90vh)}
.st-win-head{display:flex;align-items:center;padding:10px 12px 10px 16px;border-bottom:1px solid #1a1a1a;background:#2f2f2f;border-radius:6px 6px 0 0}
.st-win-t{flex:1;color:#fff;font-weight:600;font-size:14px}
.st-x{background:none;border:0;color:#999;cursor:pointer;padding:3px;border-radius:3px;display:flex}.st-x:hover{background:#444;color:#fff}
.st-win-body{flex:1;overflow:auto;min-height:0}
.st-win-row{display:flex;gap:8px;justify-content:flex-end;align-items:center;padding:10px 16px;border-top:1px solid #1a1a1a}
.st-gap{flex:1}
.st-pf{display:flex;height:100%;min-height:0}
.st-pf-nav{width:190px;flex:none;background:#1d1d1d;padding:8px;display:flex;flex-direction:column;gap:2px;border-right:1px solid #161616}
.st-pf-nav button{background:none!important;border:0!important;text-align:left;justify-content:flex-start;color:#aaa!important;width:100%}
.st-pf-nav button.on{background:#0070e0!important;color:#fff!important}
.st-pf-pages{flex:1;overflow:auto;padding:4px 22px 20px}
.st-pf-pages h2{color:#fff;font-size:16px;font-weight:600;margin:14px 0 12px}
.st-pf-row{display:grid;grid-template-columns:230px 1fr;gap:4px 14px;align-items:center;padding:10px 0;border-bottom:1px solid #2e2e2e}
.st-pf-row>span{color:#ddd}.st-pf-row small{grid-column:2;color:#888;line-height:1.4}
.st-pf-row select,.st-pf-find input{background:#0f0f0f;border:1px solid #3d3d3d;border-radius:3px;color:#ddd;padding:5px 7px;font:13px "Segoe UI",sans-serif;max-width:340px}
.st-pf-row input[type=checkbox]{justify-self:start;width:16px;height:16px;accent-color:#0070e0}
.st-pf-note{color:#999;line-height:1.5;margin:6px 0 10px}
.st-pf-scale{display:flex;flex-wrap:wrap;gap:4px}.st-pf-scale button{padding:4px 9px}.st-pf-scale button.on{background:#0070e0;border-color:#0070e0;color:#fff}
.st-pf-dir{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.st-pf-dir code{background:#111;border:1px solid #333;border-radius:3px;padding:4px 7px;color:#9fd2ff;font:12px ui-monospace,Consolas,monospace;max-width:320px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.st-pf-find{display:flex;gap:8px;margin:6px 0 10px}.st-pf-find input{flex:1;max-width:none}
.st-pf-keys{border:1px solid #2e2e2e;border-radius:4px}
.st-pf-key{display:grid;grid-template-columns:110px 1fr 110px 120px 26px;gap:8px;align-items:center;padding:5px 10px;border-bottom:1px solid #2a2a2a}
.st-pf-key .g{color:#777;font-size:12px}.st-pf-key .t{color:#ddd}.st-pf-key kbd{justify-self:start}
.st-pf-key .st-pf-set{padding:2px 8px;font-size:12px;justify-content:center}.st-pf-set.wait{background:#0070e0;border-color:#0070e0;color:#fff}
.st-pf-key .st-pf-clr{padding:2px 6px;justify-content:center}
.st-wz{display:flex;flex-direction:column;height:100%}
.st-wz-steps{display:flex;gap:4px;padding:10px 16px;border-bottom:1px solid #1a1a1a;flex-wrap:wrap}
.st-wz-steps span{padding:4px 10px;border-radius:12px;background:#1b1b1b;color:#777;font-size:12px}
.st-wz-steps span.on{background:#0070e0;color:#fff}.st-wz-steps span.done{color:#7fc68a}
.st-wz-body{flex:1;overflow:auto;padding:14px 20px 18px;line-height:1.5}
.st-wz-body h3{color:#fff;font-size:14px;margin:4px 0 8px}
.st-wz-body p{margin:0 0 10px;color:#bbb}
.st-wz-choice{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin:8px 0}
.st-wz-choice label{display:flex;gap:10px;align-items:flex-start;background:#1c1c1c;border:2px solid #333;border-radius:6px;padding:10px;cursor:pointer}
.st-wz-choice label.on{border-color:#0070e0;background:#16212d}
.st-wz-choice b{color:#fff;display:block}.st-wz-choice small{color:#8d8d8d}
.st-wz-check{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px solid #2c2c2c}
.st-wz-check svg{margin-top:2px}.st-wz-check.ok svg{color:#5ec46e}.st-wz-check.warn svg{color:#f0b429}.st-wz-check.error svg{color:#ff6a5c}.st-wz-check.info svg{color:#5aa9ff}
.st-wz-check .t{flex:1}.st-wz-check button{padding:2px 10px;font-size:12px}
.st-wz-steplist{counter-reset:s;margin:0;padding:0;list-style:none}
.st-wz-steplist li{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-bottom:1px solid #2c2c2c}
.st-wz-steplist li::before{counter-increment:s;content:counter(s);flex:none;width:22px;height:22px;border-radius:50%;background:#2f2f2f;color:#ddd;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600}
.st-wz-steplist li.done::before{content:"\\2713";background:#2d6a37;color:#fff}
.st-wz-steplist li.done .t{color:#888}
.st-wz-steplist .t{flex:1}.st-wz-steplist code{background:#111;border:1px solid #333;border-radius:3px;padding:0 5px;color:#9fd2ff;font:12px ui-monospace,Consolas,monospace}
.st-wz-steplist label{display:flex;gap:5px;align-items:center;color:#9a9a9a;font-size:12px;cursor:pointer;white-space:nowrap}
.st-wz-files{background:#161616;border:1px solid #2e2e2e;border-radius:4px;padding:8px 12px;margin:8px 0;font:12px ui-monospace,Consolas,monospace;color:#9fd2ff;white-space:pre-wrap}
.st-ks{columns:3 260px;column-gap:22px}.st-ks section{break-inside:avoid;margin:0 0 12px}.st-ks h4{margin:0 0 4px;font-size:12px;color:#9cf}.st-ks td{padding:2px 8px 2px 0;vertical-align:top;font-size:12px}.st-ks td:first-child{width:46%}.st-ks kbd{white-space:nowrap}.st-ks-m{color:#cfd6dd;font-style:italic}
.st-ks kbd,.st-tour kbd{display:inline-block;border:1px solid #555;border-bottom-width:2px;border-radius:3px;padding:0 4px;background:#2a2a2a;font:11px Consolas,monospace;color:#eee}
.st-tour{position:fixed;z-index:400;width:330px;background:#1d242b;border:1px solid #2a6df4;border-radius:8px;padding:12px 14px;color:#dde;font:13px "Segoe UI",system-ui,sans-serif;box-shadow:0 8px 28px #000a}.st-tour>div{margin:6px 0 10px;line-height:1.4}.st-tour-n{opacity:.6;font-size:12px}
.st-tour-row button{background:none;color:#9ab;border:0;cursor:pointer;padding:4px 8px}.st-tour-row button.main{background:#2a6df4;color:#fff;border-radius:4px;padding:4px 14px;margin-right:6px}
.st-tour-hi{outline:3px solid #ffb04a!important;outline-offset:2px}
.st-presets{display:flex;gap:4px;align-items:center}.st-presets select{flex:1;min-width:0}
`;
const style=document.createElement('style');style.textContent=css;document.head.append(style);

/* ---------------- start ---------------- */
/* ---------------- shortcuts sheet (? or F1) ---------------- */
// every command that has a key, grouped by menu, plus the page's mouse and tool keys; printable
function keySheet(){
  const groups=new Map();for(const c of allCommands()){const k=keysOf(c);if(!k)continue;const g=c.group||'Other';if(!groups.has(g))groups.set(g,[]);if(!groups.get(g).some(x=>x[1]===c.label))groups.get(g).push([k,c.label])}
  let extra=[];try{extra=hooks.sheet?hooks.sheet()||[]:[]}catch(e){}
  for(const[g,rows]of extra){if(!groups.has(g))groups.set(g,[]);for(const r of rows)if(!groups.get(g).some(x=>x[1]===r[1]))groups.get(g).push(r)}
  const body=el('div','st-ks');for(const[g,rows]of groups){if(!rows.length)continue;const t=el('table');for(const[k,l]of rows){const kk=el('td');for(const part of String(k).split(/ or /)){if(kk.childNodes.length)kk.append(' or ');kk.append(part.length>14&&/ [a-z]/.test(part)?el('span','st-ks-m',part):el('kbd','',part))}t.append(el('tr','',kk,el('td','',l)))}body.append(el('section','',el('h4','',g),t))}
  const w=modal('Shortcuts',body,[['Print',()=>{const f=document.createElement('iframe');f.style.cssText='position:fixed;width:0;height:0;border:0';document.body.append(f);const d=f.contentDocument;
      d.open();d.write('<!doctype html><title>Shortcuts</title><style>body{font:11px sans-serif;columns:3;margin:12mm}section{break-inside:avoid;margin-bottom:8px}h4{margin:0 0 3px;font-size:12px}td{padding:1px 6px 1px 0;vertical-align:top}kbd{border:1px solid #999;border-radius:3px;padding:0 3px;font:10px monospace}</style>'+body.innerHTML);d.close();
      setTimeout(()=>{try{f.contentWindow.print()}catch(e){}setTimeout(()=>f.remove(),1000)},50);return false}],['Change shortcuts…',()=>{setTimeout(()=>openPrefs('keys'),0)}],['Close',null,true]],{wide:true});
  return w}
addEventListener('keydown',e=>{if(e.defaultPrevented||palOpen||document.querySelector('.st-modal')||typing(e.target))return;if(e.key==='F1'||e.key==='?'){e.preventDefault();e.stopImmediatePropagation();keySheet()}},true);

/* ---------------- first-run tour ---------------- */
// steps: [css selector, title, text]; shown once per name unless asked for again
function tour(steps,name,force){const key='studioTour'+(name?':'+name:'');if(!force&&store.get(key,null)!=null)return;
  const clear=()=>{const o=document.getElementById('st-tour');if(o)o.remove();document.querySelectorAll('.st-tour-hi').forEach(e=>e.classList.remove('st-tour-hi'))};
  const go=i=>{clear();if(i>=steps.length){store.set(key,1);return}const[q,t,text]=steps[i];const e=typeof q==='function'?q():document.querySelector(q);if(!e||!e.offsetParent)return go(i+1);
    e.classList.add('st-tour-hi');try{e.scrollIntoView({block:'nearest'})}catch(x){}const r=e.getBoundingClientRect(),o=el('div','st-tour');o.id='st-tour';
    o.style.left=Math.max(12,Math.min(innerWidth-352,r.left))+'px';o.style.top=(r.bottom+180>innerHeight?Math.max(12,r.top-170):r.bottom+12)+'px';
    const nx=el('button','main',i===steps.length-1?'Finish':'Next'),sk=el('button','','Skip tour');nx.type=sk.type='button';nx.onclick=()=>go(i+1);sk.onclick=()=>go(1e9);
    o.append(el('b','',t),el('span','st-tour-n',` ${i+1} of ${steps.length}`),el('div','',text),el('div','st-tour-row',nx,sk));document.body.append(o);try{nx.focus({preventScroll:true})}catch(x){}};
  go(0)}

/* ---------------- saveable presets ---------------- */
// a small row: pick a saved preset, save the current settings under a name, delete one. kind keeps villages, sites and so on apart
const PRESETS='studioPresets',SKIP=new Set(['id','pts','u','v','sel']);
function presetData(o){const d={};for(const[k,v]of Object.entries(o||{}))if(!SKIP.has(k)&&typeof v!=='function')d[k]=v;return JSON.parse(JSON.stringify(d))}
function presetList(kind){return store.get(PRESETS,{})[kind]||{}}
function presetSave(kind,name,data){const all=store.get(PRESETS,{});(all[kind]||(all[kind]={}))[name]=data;store.set(PRESETS,all)}
function presetDelete(kind,name){const all=store.get(PRESETS,{});if(all[kind])delete all[kind][name];store.set(PRESETS,all)}
function presets(kind,o){
  const row=el('div','row st-presets'),s=el('select'),save=el('button','','Save…'),del=el('button','','Delete');save.type=del.type='button';s.title='Settings you saved before. Pick one to use it.';
  save.title='Keep the settings above under a name, to use again on this or another map';del.title='Forget the chosen preset';
  const fill=()=>{s.textContent='';s.add(new Option(o.label?'Presets: '+o.label:'Presets',''));for(const n of Object.keys(o.builtIn||{}))s.add(new Option(n+' (built in)','b:'+n));for(const n of Object.keys(presetList(kind)))s.add(new Option(n,'u:'+n));del.disabled=true};fill();
  s.onchange=()=>{const v=s.value;del.disabled=!v.startsWith('u:');if(!v)return;const d=v.startsWith('b:')?o.builtIn[v.slice(2)]:presetList(kind)[v.slice(2)];if(d){o.set(JSON.parse(JSON.stringify(d)));say('Used the preset '+v.slice(2))}};
  save.onclick=()=>{const cur=s.value.startsWith('u:')?s.value.slice(2):'',n=(prompt('Name for these settings',cur||'My '+(o.label||kind).toLowerCase())||'').trim();if(!n)return;presetSave(kind,n,presetData(o.get()));fill();s.value='u:'+n;del.disabled=false;say('Saved the preset '+n)};
  del.onclick=()=>{const v=s.value;if(!v.startsWith('u:'))return;if(!confirm('Delete the preset '+v.slice(2)+'?'))return;presetDelete(kind,v.slice(2));fill()};
  row.append(s,save,del);return row}
function exportPresets(){const b=new Blob([JSON.stringify({studioPresets:store.get(PRESETS,{})},null,1)],{type:'application/json'}),a=el('a');a.href=URL.createObjectURL(b);a.download='studio_presets.json';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function importPresets(){const i=el('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{const f=i.files[0];if(!f)return;try{const d=JSON.parse(await f.text()).studioPresets;if(!d||typeof d!=='object')throw 0;const all=store.get(PRESETS,{});let n=0;for(const[k,L]of Object.entries(d)){all[k]=all[k]||{};for(const[name,v]of Object.entries(L)){all[k][name]=v;n++}}store.set(PRESETS,all);say(`Added ${n} preset${n===1?'':'s'}. Open the panel again to see them.`)}catch(e){alert('That file has no presets in it.')}};i.click()}
command({id:'g:presetsOut',label:'Export presets to a file',group:'Program',icon:'save',run:exportPresets});
command({id:'g:presetsIn',label:'Import presets from a file',group:'Program',icon:'open',run:importPresets});
command({id:'g:sheet',label:'Shortcuts sheet',group:'Help',icon:'keyboard',keys:'?',run:keySheet});

/* ---------------- content browser window: the same library from every tool (Ctrl+Space) ---------------- */
// Buildings made in the Building Maker and sent to the terrain library live in localStorage "studioBuildLib" (full
// meshes in IndexedDB "studioBuildMeshes"); terrains saved to the content browser are in "studioPieceLib".
// Tiles can be dragged: the terrain tools take a dropped building into the map, or into the "Drag your own
// buildings here" areas of the road, village, city and site panels.
const content=(()=>{
  const MIME='application/x-studio-asset',BK='studioBuildLib',PK='studioPieceLib';
  const jget=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
  let win=null,tab='buildings',query='';const thumbs=new Map();
  const buildings=()=>Object.values(jget(BK,{})).filter(b=>b&&b.parts).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  function thumb(L){const key=L.name+':'+L.ver+':'+(L.parts||[]).length;if(thumbs.has(key))return thumbs.get(key);
    const c=document.createElement('canvas');c.width=c.height=112;const g=c.getContext('2d');g.fillStyle='#161b21';g.fillRect(0,0,112,112);
    const P=(L.parts||[]).slice().sort((a,b)=>(a[3]+a[6])-(b[3]+b[6]));let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for(const p of P){const r=Math.max(p[4],p[5])/2;x0=Math.min(x0,p[1]-r);x1=Math.max(x1,p[1]+r);y0=Math.min(y0,p[2]-r);y1=Math.max(y1,p[2]+r)}
    const s=88/Math.max(1,x1-x0,y1-y0),cx=(x0+x1)/2,cy=(y0+y1)/2;
    for(const p of P){const[sh,x,y,,len,dep,,yaw,col]=p;g.save();g.translate(56+(x-cx)*s,56+(y-cy)*s);g.rotate(yaw||0);g.fillStyle=col||'#999';g.strokeStyle='#0008';
      if(sh==='cyl'||sh==='cone'||sh==='dome'){g.beginPath();g.ellipse(0,0,Math.max(1,len*s/2),Math.max(1,dep*s/2),0,0,7);g.fill();g.stroke()}else{g.fillRect(-len*s/2,-dep*s/2,Math.max(1,len*s),Math.max(1,dep*s));g.strokeRect(-len*s/2,-dep*s/2,Math.max(1,len*s),Math.max(1,dep*s))}g.restore()}
    const u=c.toDataURL();thumbs.set(key,u);return u}
  const meshDB=()=>new Promise((ok,no)=>{const r=indexedDB.open('studioBuildMeshes',1);r.onupgradeneeded=()=>r.result.createObjectStore('m');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const meshAll=async()=>{try{const d=await meshDB();return await new Promise(ok=>{const out={},c=d.transaction('m').objectStore('m').openCursor();c.onsuccess=()=>{const k=c.result;if(!k){d.close();ok(out);return}out[k.key]=k.value;k.continue()};c.onerror=()=>ok(out)})}catch(e){return{}}};
  const meshSet=async(name,v)=>{try{const d=await meshDB();await new Promise(ok=>{const t=d.transaction('m','readwrite');v===null?t.objectStore('m').delete(name):t.objectStore('m').put(v,name);t.oncomplete=ok;t.onerror=ok});d.close()}catch(e){}};
  async function exportFile(names){const all=jget(BK,{}),pick=names&&names.length?names:Object.keys(all),out={app:'studio-content',v:1,buildings:{},meshes:{}},m=await meshAll();
    for(const n of pick)if(all[n]){out.buildings[n]=all[n];if(m[n])out.meshes[n]=m[n]}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download=(pick.length===1?pick[0]:'my-buildings')+'.ttcontent';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);say(`Saved ${pick.length} building${pick.length===1?'':'s'} to a file.`)}
  async function importText(text){const d=JSON.parse(text);if(!d||d.app!=='studio-content'||!d.buildings)throw new Error('That is not a content file from this program.');
    const all=jget(BK,{});let n=0;for(const[k,L]of Object.entries(d.buildings)){if(!L||!L.parts)continue;const old=all[k];all[k]={...L,name:k,ver:((old&&old.ver)||0)+1+(L.ver||0),date:Date.now()};if(d.meshes&&d.meshes[k])await meshSet(k,{...d.meshes[k],ver:all[k].ver});n++}
    localStorage.setItem(BK,JSON.stringify(all));emit('content');draw();return n}
  function importFile(){const i=el('input');i.type='file';i.accept='.ttcontent,.json,application/json';i.onchange=async()=>{const f=i.files[0];if(!f)return;try{say(`Added ${await importText(await f.text())} building(s) to the content browser.`)}catch(e){say(e.message||String(e))}};i.click()}
  const meshGet=async name=>{try{const d=await meshDB();const v=await new Promise(ok=>{const g=d.transaction('m').objectStore('m').get(name);g.onsuccess=()=>ok(g.result||null);g.onerror=()=>ok(null)});d.close();return v}catch(e){return null}};
  // a building opens in the Building Maker: straight away when this is the Maker, otherwise the Maker's tab is opened and told which one
  function edit(name){if(hooks&&hooks.page==='maker')return emit('content:edit',name);
    try{localStorage.setItem('studioMakerOpen',JSON.stringify({name,t:Date.now()}))}catch(e){}go('maker.html')}
  async function rename(name){const all=jget(BK,{});if(!all[name])return;const n=String((await (window.askText||(async(a,b)=>prompt(a,b)))('New name for this building:',name))||'').trim().slice(0,40);if(!n||n===name)return;
    if(all[n]&&!confirm(`"${n}" already exists. Replace it?`))return;const m=await meshGet(name);all[n]={...all[name],name:n,ver:(all[name].ver||0)+1,date:Date.now()};delete all[name];
    if(m)await meshSet(n,{...m,ver:all[n].ver});await meshSet(name,null);localStorage.setItem(BK,JSON.stringify(all));emit('content');draw()}
  async function duplicate(name){const all=jget(BK,{});if(!all[name])return;let n=name+' copy',k=2;while(all[n])n=name+' copy '+(k++);const m=await meshGet(name);
    all[n]={...all[name],name:n,ver:1,date:Date.now()};if(m)await meshSet(n,{...m,ver:1});localStorage.setItem(BK,JSON.stringify(all));emit('content');draw()}
  // right-click menu of a tile
  let menuEl=null;const closeMenu=()=>{if(menuEl){menuEl.remove();menuEl=null}};addEventListener('pointerdown',e=>{if(menuEl&&!menuEl.contains(e.target))closeMenu()},true);addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()},true);
  function showMenu(ev,rows){closeMenu();ev.preventDefault();const m=el('div','st-cbm');for(const r of rows){if(!r){m.append(el('hr'));continue}const b=el('button','',r[0]);b.type='button';b.onclick=()=>{closeMenu();r[1]()};m.append(b)}
    document.body.append(m);const w=m.offsetWidth,h=m.offsetHeight;m.style.left=Math.max(4,Math.min(ev.clientX,innerWidth-w-6))+'px';m.style.top=Math.max(4,Math.min(ev.clientY,innerHeight-h-6))+'px';menuEl=m}
  async function remove(name){if(!confirm(`Delete "${name}" from the content browser? Buildings already placed on a map keep their own copy.`))return;const all=jget(BK,{});delete all[name];localStorage.setItem(BK,JSON.stringify(all));await meshSet(name,null);emit('content');draw()}
  const CSS=`.st-cbm{position:fixed;z-index:100060;min-width:210px;background:#232427;border:1px solid #4a4d53;border-radius:5px;box-shadow:0 8px 24px #000a;padding:4px;font:12px system-ui,sans-serif}.st-cbm button{display:block;width:100%;text-align:left;background:none;border:0;color:#d3d6da;padding:5px 10px;border-radius:3px;font:inherit;cursor:pointer}.st-cbm button:hover{background:#2d4a6b}.st-cbm hr{border:0;border-top:1px solid #3a3d42;margin:4px 2px}
.st-cb{position:fixed;left:14%;bottom:34px;width:min(860px,76vw);height:380px;min-width:420px;min-height:240px;resize:both;overflow:hidden;z-index:99990;display:flex;flex-direction:column;background:#1b1b1d;color:#d3d6da;border:1px solid #3a3d42;border-radius:6px;box-shadow:0 10px 36px #000a;font:12px system-ui,sans-serif}
.st-cb header{display:flex;gap:6px;align-items:center;padding:5px 8px;background:#232427;border-bottom:1px solid #35383d;flex:none;cursor:move}.st-cb header b{font-size:13px;margin-right:6px}
.st-cb button,.st-cb input{font:inherit;color:inherit;background:#2b2d31;border:1px solid #42454b;border-radius:3px;padding:3px 8px}.st-cb button:hover{background:#383b41}.st-cb input{flex:1;min-width:60px;cursor:text}
.st-cb .cols{flex:1;display:flex;min-height:0}.st-cb .tree{width:170px;flex:none;overflow:auto;background:#161618;border-right:1px solid #35383d;padding:6px 0}
.st-cb .tn{display:flex;align-items:center;gap:4px;padding:2px 6px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.st-cb .tn:hover{background:#26282c}.st-cb .tn.on{background:#2d4a6b}.st-cb .tn i{font-style:normal;width:12px;color:#8a8f97;text-align:center;flex:none}
.st-cb .fold{display:inline-block;width:15px;height:11px;background:#d9a441;border-radius:2px 2px 1px 1px;position:relative;flex:none;margin-top:3px}.st-cb .fold:before{content:'';position:absolute;left:0;top:-3px;width:7px;height:4px;background:#d9a441;border-radius:2px 2px 0 0}
.st-cb .main{flex:1;display:flex;flex-direction:column;min-width:0}.st-cb .crumbs{display:flex;gap:3px;align-items:center;padding:5px 8px;border-bottom:1px solid #2a2c30;flex:none;color:#9a9fa7}.st-cb .crumbs a{cursor:pointer;color:#d3d6da}.st-cb .crumbs a:hover{text-decoration:underline}
.st-cb .body{flex:1;overflow:auto;padding:8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;align-content:start}
.st-cb .tile{background:#242629;border:1px solid #33363b;border-radius:4px;padding:5px;cursor:grab;user-select:none;position:relative}.st-cb .tile:hover{border-color:#5b8fc7}.st-cb .tile.f{cursor:pointer;background:none;border-color:transparent;text-align:center}.st-cb .tile.f:hover{background:#26282c}
.st-cb .tile img{width:100%;aspect-ratio:1;object-fit:contain;border-radius:3px;background:#161618;display:block;pointer-events:none}.st-cb .tile .big{display:block;margin:6px auto 4px;width:62px;height:46px;background:#d9a441;border-radius:3px 3px 2px 2px;position:relative}.st-cb .tile .big:before{content:'';position:absolute;left:0;top:-8px;width:26px;height:9px;background:#d9a441;border-radius:3px 3px 0 0}
.st-cb .tile b{display:block;margin-top:4px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.st-cb .tile small{color:#8a8f97;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.st-cb .tile .x{position:absolute;top:6px;right:6px;padding:0 5px;opacity:.85}.st-cb .tile .x+.x{right:30px}
.st-cb .note{grid-column:1/-1;color:#8a8f97;padding:6px 2px;line-height:1.5}.st-cb footer{flex:none;padding:4px 10px;color:#8a8f97;border-top:1px solid #35383d}
.st-cb .tile.drop,.st-cb .tn.drop{outline:2px dashed #5b8fc7;outline-offset:-2px}.st-cb .kdBar button:disabled{opacity:.4}
.st-cb.docked{position:static;width:100%;height:100%;min-width:0;min-height:0;resize:none;border:0;border-radius:0;box-shadow:none}.st-cb.docked header{cursor:default}`;
  const sources=[];
  function terrains(){const out=[];const L=jget(PK,{});for(const e of Object.values(L))if(e&&e.kind==='terrain')out.push(e);return out.sort((a,b)=>String(a.name).localeCompare(String(b.name)))}
  const roots=new Set();
  let cur='Content/Buildings';const open_=new Set(['Content','Engine']);
  const flat=new Map();
  const tint=(colour,label)=>{const key=colour+label;if(flat.has(key))return flat.get(key);const c=document.createElement('canvas');c.width=c.height=112;const g=c.getContext('2d');g.fillStyle='#161618';g.fillRect(0,0,112,112);
    g.fillStyle=colour||'#8a8f97';g.beginPath();g.roundRect?g.roundRect(18,18,76,76,10):g.rect(18,18,76,76);g.fill();g.fillStyle='#0009';g.font='bold 30px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(String(label||'?').slice(0,2).toUpperCase(),56,58);const u=c.toDataURL();flat.set(key,u);return u};
  // the folder tree: Content (yours) and Engine (what is built into the program; the page supplies it)
  function engineFolders(){try{return(content.engine&&content.engine())||[]}catch(e){console.error(e);return[]}}
  /* ---- spaces: every kind of thing in Content has its own folders, and things move between folders by dragging ---- */
  const SPACES=[['b','Content/Buildings'],['p','Content/Prefabs'],['t','Content/Terrains'],['h','Content/Heightmaps'],['a','Content/Textures'],['s','Content/Presets']];
  const PKIND={t:'terrain',h:'heightmap',a:'albedo',s:'preset'},PNAME={b:'building',p:'prefab',t:'terrain',h:'heightmap',a:'colour map',s:'preset'};
  function spaceOf(path){for(const[k,b]of SPACES)if(path===b||path.startsWith(b+'/')){if(k==='p'&&!content.kit)return null;return{key:k,base:b,rel:path.slice(b.length+1)}}return null}
  const baseOf=k=>SPACES.find(x=>x[0]===k)[1];
  const ask=(q,d)=>(window.askText||(async(x,y)=>prompt(x,y)))(q,d);
  const cleanName=n=>String(n||'').trim().replace(/[^A-Za-z0-9 _\-]/g,'').slice(0,40);
  const FKEY=k=>k==='t'?'studioPieceFolders':'studioFolders-'+k;
  const withAnc=list=>{const o=new Set();for(const f of list){let a='';for(const q of String(f).split('/').filter(Boolean)){a=a?a+'/'+q:q;o.add(a)}}return[...o].sort()};
  const itemsOf=k=>{
    if(k==='b')return buildings().map(b=>({id:b.name,name:b.name,folder:b.folder||'',raw:b}));
    if(k==='p')return content.kit?content.kit.prefabs().map(p=>({id:p.id,name:p.name,folder:p.folder||'',raw:p})):[];
    return Object.values(jget(PK,{})).filter(e=>e&&e.kind===PKIND[k]).sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(e=>({id:e.id,name:e.name,folder:e.folder||'',raw:e}))};
  function folderList(k){const fs=k==='p'?(content.kit?content.kit.folders():[]):[...jget(FKEY(k),[])];for(const it of itemsOf(k))if(it.folder)fs.push(it.folder);return withAnc(fs)}
  const saveFolders=(k,v)=>{try{localStorage.setItem(FKEY(k),JSON.stringify(withAnc(v)))}catch(e){}};
  const blobDB=()=>new Promise((ok,no)=>{const r=indexedDB.open('studioAssets',1);r.onupgradeneeded=()=>r.result.createObjectStore('blobs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const blobGet=async id=>{try{const d=await blobDB();const v=await new Promise(ok=>{const g=d.transaction('blobs').objectStore('blobs').get(id);g.onsuccess=()=>ok(g.result||null);g.onerror=()=>ok(null)});d.close();return v}catch(e){return null}};
  const blobPut=async(id,v)=>{try{const d=await blobDB();await new Promise(ok=>{const t=d.transaction('blobs','readwrite');v===null?t.objectStore('blobs').delete(id):t.objectStore('blobs').put(v,id);t.oncomplete=ok;t.onerror=ok});d.close()}catch(e){}};
  const savePK=L=>{try{localStorage.setItem(PK,JSON.stringify(L))}catch(e){say('The content library is full: delete something first.')}};
  // save something from a page into the content browser (kind: terrain, heightmap, albedo or preset)
  async function saveAsset({kind,name,folder='',blob,thumb='',edition='',meta}){const L=jget(PK,{}),id=kind[0]+Date.now().toString(36)+Math.random().toString(36).slice(2,4);await blobPut(id,blob);
    L[id]={id,name,kind,folder,edition,thumb,meta,ver:1,date:Date.now(),size:blob.size};savePK(L);const k=Object.keys(PKIND).find(x=>PKIND[x]===kind);if(k&&folder)saveFolders(k,[...jget(FKEY(k),[]),folder]);emit('content');draw();return id}
  const setFolder=(k,id,f)=>{
    if(k==='b'){const all=jget(BK,{});if(all[id]){all[id].folder=f;localStorage.setItem(BK,JSON.stringify(all))}}
    else if(k==='p'){content.kit.setFolder(id,f)}
    else{const L=jget(PK,{});if(L[id]){L[id].folder=f;savePK(L)}}};
  async function copyTo(k,id,f){
    if(k==='b'){const all=jget(BK,{});if(!all[id])return;let n=id+' copy',i=2;while(all[n])n=id+' copy '+(i++);const m=await meshGet(id);all[n]={...all[id],name:n,folder:f,ver:1,date:Date.now()};if(m)await meshSet(n,{...m,ver:1});localStorage.setItem(BK,JSON.stringify(all))}
    else if(k==='p'){content.kit.dup(id,f)}
    else{const L=jget(PK,{}),e=L[id];if(!e)return;const nid=k+Date.now().toString(36)+Math.random().toString(36).slice(2,4),b=await blobGet(id);if(b)await blobPut(nid,b);L[nid]={...e,id:nid,name:e.name+' copy',folder:f,date:Date.now()};savePK(L)}
    emit('content');draw()}
  async function removeItem(k,id){
    if(k==='b')return remove(id);
    if(k==='p'){if(confirm('Delete this prefab?')){content.kit.del(id);draw()}return}
    const L=jget(PK,{}),e=L[id];if(!e||!confirm(`Delete "${e.name}" from the content browser?`))return;delete L[id];savePK(L);await blobPut(id,null);emit('content');draw()}
  async function renameItem(k,id){
    if(k==='b')return rename(id);
    if(k==='p'){await content.kit.rename(id);draw();return}
    const L=jget(PK,{}),e=L[id];if(!e)return;const n=String((await ask('New name:',e.name))||'').trim().slice(0,60);if(!n)return;e.name=n;savePK(L);emit('content');draw()}
  async function moveItem(k,id){const it=itemsOf(k).find(x=>x.id===id);if(!it)return;const n=await ask('Move to which folder? Leave empty for the top level, use / for a folder inside a folder.'+(folderList(k).length?'\nExisting: '+folderList(k).slice(0,12).join(', '):''),it.folder);if(n===null||n===undefined)return;
    const f=n.split('/').map(cleanName).filter(Boolean).join('/');setFolder(k,id,f);if(f)saveFolders(k,[...jget(FKEY(k),[]),f]);emit('content');draw()}
  async function newFolder(path){const sp=spaceOf(path);if(!sp)return say('Open Buildings, Prefabs, Terrains, Heightmaps, Textures or Presets first, then make a folder in it.');
    const n=cleanName(await ask('Folder name:','New folder'));if(!n)return;const full=sp.rel?sp.rel+'/'+n:n;
    if(sp.key==='p')content.kit.newFolder(full);else saveFolders(sp.key,[...jget(FKEY(sp.key),[]),full]);cur=sp.base+'/'+full;open_.add(path);draw()}
  async function renameFolder(path){const sp=spaceOf(path);if(!sp||!sp.rel)return;const old=sp.rel.split('/').pop(),n=cleanName(await ask('New folder name:',old));if(!n||n===old)return;
    const nf=sp.rel.includes('/')?sp.rel.replace(/[^/]*$/,n):n,mv=f=>f===sp.rel?nf:f.startsWith(sp.rel+'/')?nf+f.slice(sp.rel.length):f;
    if(sp.key==='p')content.kit.renameFolder(sp.rel,nf);else{for(const it of itemsOf(sp.key))if(mv(it.folder)!==it.folder)setFolder(sp.key,it.id,mv(it.folder));saveFolders(sp.key,jget(FKEY(sp.key),[]).map(mv))}
    if(cur===path||cur.startsWith(path+'/'))cur=sp.base+'/'+mv(cur.slice(sp.base.length+1));emit('content');draw()}
  async function deleteFolder(path){const sp=spaceOf(path);if(!sp||!sp.rel)return;if(!confirm(`Delete the folder "${sp.rel}"? What is inside moves up one level.`))return;
    const up=sp.rel.includes('/')?sp.rel.replace(/\/[^/]*$/,''):'',mv=f=>f===sp.rel?up:f.startsWith(sp.rel+'/')?(up?up+'/':'')+f.slice(sp.rel.length+1):f;
    if(sp.key==='p')content.kit.deleteFolder(sp.rel,up);else{for(const it of itemsOf(sp.key))if(mv(it.folder)!==it.folder)setFolder(sp.key,it.id,mv(it.folder));saveFolders(sp.key,jget(FKEY(sp.key),[]).filter(f=>f!==sp.rel&&!f.startsWith(sp.rel+'/')))}
    if(cur===path||cur.startsWith(path+'/'))cur=sp.base+(up?'/'+up:'');emit('content');draw()}
  let clip=null,dragging=null;
  async function pasteInto(path){const sp=spaceOf(path);if(!clip)return say('Nothing copied yet. Right-click an asset and choose Copy.');if(!sp||sp.key!==clip.k)return say(`A ${PNAME[clip.k]} can only be pasted into the ${baseOf(clip.k).split('/')[1]} folders.`);await copyTo(clip.k,clip.id,sp.rel)}
  function dropOn(path){const d=dragging;dragging=null;if(!d)return;const sp=spaceOf(path);if(!sp||sp.key!==d.k)return say(`A ${PNAME[d.k]} can only go in the ${baseOf(d.k).split('/')[1]} folders.`);
    setFolder(d.k,d.id,sp.rel);if(sp.rel)saveFolders(sp.key,[...jget(FKEY(sp.key),[]),sp.rel]);emit('content');draw()}
  const common=(k,id)=>[['Copy',()=>{clip={k,id};say('Copied. Right-click a folder, or empty space, and choose Paste.')}],['Duplicate',()=>copyTo(k,id,(itemsOf(k).find(x=>x.id===id)||{}).folder||'')],['Move to folder…',()=>moveItem(k,id)],['Rename…',()=>renameItem(k,id)]];
  function folders(path){
    if(path==='')return['Content','Engine'];
    if(path==='Content')return['Buildings',...(content.kit?['Prefabs']:[]),'Terrains','Heightmaps','Textures','Presets'];
    if(path==='Engine')return[...engineFolders().map(f=>f.folder),...(content.kit?['Kit parts']:[])];
    const sp=spaceOf(path);if(sp){const d=sp.rel?sp.rel.split('/').length:0;return folderList(sp.key).filter(f=>f.split('/').length===d+1&&(!sp.rel||f.startsWith(sp.rel+'/'))).map(f=>f.split('/').pop())}
    return[]}
  function assets(path){
    const sp=spaceOf(path);
    if(sp&&sp.key==='b')return itemsOf('b').filter(x=>x.folder===sp.rel).map(({raw:b})=>({name:b.name,sub:`${b.w} × ${b.d} × ${b.h} m`,thumb:thumb(b),mv:{k:'b',id:b.name},tip:`${b.name}: ${b.w} × ${b.d} × ${b.h} m, ${b.parts.length} parts.\n${hooks&&hooks.page==='maker'?'Double-click opens it here to edit.':'Drag it onto the map, or into a "Drag your own buildings here" area. Double-click places it in the middle of the view.'}\nDrag onto a folder to move it. Right-click for more.`,drag:{kind:'building',name:b.name},act:()=>emit('content:place',b.name),
      menu:[...(hooks&&hooks.page==='maker'?[]:[['Place at the centre of the view',()=>emit('content:place',b.name)]]),['Edit in the Building Maker',()=>edit(b.name)],null,...common('b',b.name),['Save to a file…',()=>exportFile([b.name])],null,['Delete…',()=>remove(b.name)]]}));
    if(sp&&sp.key==='p')return itemsOf('p').filter(x=>x.folder===sp.rel).map(({raw:p})=>({name:p.name,sub:p.count+' pieces',thumb:p.thumb,mv:{k:'p',id:p.id},text:'kit:pf:'+p.id,drag:{kind:'prefab',id:p.id},tip:p.name+' (prefab).\nDrag it into the Modular kit viewport, or double-click to add it. Drag onto a folder to move it. Right-click for more.',act:()=>content.kit.add('pf',p.id),
      menu:[['Add to the assembly',()=>content.kit.add('pf',p.id)],['Export this as FBX…',()=>content.kit.exportOne('pf',p.id)],null,...common('p',p.id),null,['Delete…',()=>removeItem('p',p.id)]]}));
    if(sp&&PKIND[sp.key])return itemsOf(sp.key).filter(x=>x.folder===sp.rel).map(({raw:e})=>({name:e.name,sub:(e.edition||PNAME[sp.key])+(e.size?' · '+(e.size/1048576).toFixed(1)+' MB':''),thumb:e.thumb,mv:{k:sp.key,id:e.id},
      tip:e.name+' ('+PNAME[sp.key]+')\n'+(sp.key==='t'?'Double-click to open it in the terrain tool.':'Double-click to use it in the open map.')+'\nDrag onto a folder to move it. Right-click for more.',act:()=>{if(sp.key==='t'){if(content.openTerrain)content.openTerrain(e.id);else say('Open this terrain from its terrain tool.')}else if(content.openAsset)content.openAsset(e);else say('Open this from a terrain tool.')},
      menu:[['Open',()=>{if(sp.key==='t'&&content.openTerrain)content.openTerrain(e.id);else if(content.openAsset)content.openAsset(e);else say('Open this from a terrain tool.')}],['Save to a file…',async()=>{const b=await blobGet(e.id);if(!b)return say('That file is no longer stored.');const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=e.name.replace(/[^A-Za-z0-9_-]+/g,'_')+({t:'.ohdterrain',h:'.png',a:'.png',s:'.json'}[sp.key]);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}],null,...common(sp.key,e.id),null,['Delete…',()=>removeItem(sp.key,e.id)]]}));
    if(path==='Engine/Kit parts'&&content.kit)return content.kit.parts().map(q=>({name:q.label,sub:'kit part',thumb:q.thumb,text:'kit:part:'+q.name,drag:{kind:'part',id:q.name},tip:q.label+' (kit part).\nDrag it into the Modular kit viewport, or double-click to add it.',act:()=>content.kit.add('part',q.name),menu:[['Add to the assembly',()=>content.kit.add('part',q.name)],['Export this as FBX…',()=>content.kit.exportOne('part',q.name)]]}));
    if(path.startsWith('Engine/')){const f=engineFolders().find(x=>x.folder===path.slice(7));return f?f.items:[]}
    return[]}
  const crumbs=p=>['All',...(p?p.split('/'):[])];
  // a folder (in the tree or as a tile) takes dropped assets and has its own right-click menu
  function dropTarget(node,path){const sp=spaceOf(path);node.addEventListener('dragover',e=>{if(dragging&&sp&&sp.key===dragging.k){e.preventDefault();e.stopPropagation();node.classList.add('drop')}});node.addEventListener('dragleave',()=>node.classList.remove('drop'));
    node.addEventListener('drop',e=>{node.classList.remove('drop');if(!dragging)return;e.preventDefault();e.stopPropagation();dropOn(path)})}
  function folderMenu(node,path){const sp=spaceOf(path);if(!sp)return;node.addEventListener('contextmenu',e=>{e.stopPropagation();showMenu(e,[['New folder',()=>newFolder(path)],['Paste here',()=>pasteInto(path)],...(sp.rel?[null,['Rename folder…',()=>renameFolder(path)],['Delete folder…',()=>deleteFolder(path)]]:[])])})}
  function drawOne(win){
    const tree=win.querySelector('.tree'),body=win.querySelector('.body'),bar=win.querySelector('.crumbs'),qq=query.toLowerCase();
    tree.replaceChildren();body.replaceChildren();bar.replaceChildren();
    const node=(path,label,depth)=>{const kids=folders(path),row=el('div','tn');row.style.paddingLeft=(6+depth*12)+'px';row.classList.toggle('on',cur===path);
      const arrow=el('i','',kids.length?(open_.has(path)?'▾':'▸'):'');arrow.onclick=e=>{e.stopPropagation();open_.has(path)?open_.delete(path):open_.add(path);draw()};
      row.append(arrow,el('span','fold'),el('span','',label));row.onclick=()=>{cur=path;if(kids.length)open_.add(path);draw()};dropTarget(row,path);folderMenu(row,path);tree.append(row);
      if(open_.has(path)||path==='')for(const k of kids)node(path?path+'/'+k:k,k,depth+1)};
    {const r=el('div','tn');r.classList.toggle('on',cur==='');r.append(el('i','','▾'),el('span','fold'),el('span','','All'));r.onclick=()=>{cur='';draw()};tree.append(r);for(const k of folders(''))node(k,k,1)}
    crumbs(cur).forEach((c,i,a)=>{const path=a.slice(1,i+1).join('/');const l=el('a','',c);l.onclick=()=>{cur=path;draw()};bar.append(l);if(i<a.length-1)bar.append(el('span','','›'))});
    const note=t=>{const d=el('div','note');d.innerHTML=t;body.append(d)};
    let list=[],n=0;
    if(qq){// searching looks in every folder
      const walk=p=>{for(const a of assets(p))if(String(a.name).toLowerCase().includes(qq))list.push(a);for(const k of folders(p))walk(p?p+'/'+k:k)};walk('')}
    else{for(const k of folders(cur)){const t=el('div','tile f');t.append(el('span','big'),el('b','',k));const fp=cur?cur+'/'+k:k;t.ondblclick=t.onclick=()=>{cur=fp;open_.add(cur.split('/').slice(0,-1).join('/'));draw()};dropTarget(t,fp);folderMenu(t,fp);body.append(t)}list=assets(cur)}
    for(const a of list){n++;const t=el('div','tile');t.title=a.tip||a.name;const im=new Image();im.src=a.thumb||tint(a.colour,a.name);t.append(im);
      if(a.del){const x=el('button','x','✕');x.title='Delete from the content browser';x.onclick=ev=>{ev.stopPropagation();a.del()};t.append(x)}
      if(a.save){const sv=el('button','x','⤓');sv.title='Save this building to a file';sv.onclick=ev=>{ev.stopPropagation();a.save()};t.append(sv)}
      t.append(el('b','',a.name),el('small','',a.sub||''));
      if(a.drag||a.mv){t.draggable=true;t.ondragstart=ev=>{dragging=a.mv||null;if(a.drag)ev.dataTransfer.setData(MIME,JSON.stringify(a.drag));ev.dataTransfer.setData('text/plain',a.text||a.name);ev.dataTransfer.effectAllowed='copyMove'};t.ondragend=()=>{dragging=null}}
      if(a.act)t.ondblclick=a.act;
      if(a.menu)t.oncontextmenu=ev=>showMenu(ev,a.menu);body.append(t)}
    if(!list.length&&!folders(cur).length||qq&&!list.length){
      if(cur==='Content/Buildings'&&!qq)note('No buildings yet. In the Building Maker press <b>Save building</b> (or right-click a building in its Variants list). It is kept here, inside the program, and can be dragged onto any terrain map, used in every road, village and city panel, or opened in the Building Maker again. <b>Import file…</b> above adds buildings from a file.');
      else if(cur==='Content/Prefabs'&&!qq)note('No prefabs yet. In the Modular kit, build something and press <b>Save as prefab…</b>. Right-click for <b>New folder</b>.');
      else if(cur==='Content/Heightmaps'&&!qq)note('No heightmaps saved yet. In a terrain tool use <b>File › Save heightmap to content browser</b>.');
      else if(cur==='Content/Textures'&&!qq)note('No colour maps saved yet. In a terrain tool use <b>File › Save colour map to content browser</b>.');
      else if(cur==='Content/Presets'&&!qq)note('No presets saved yet. In a terrain tool use <b>File › Save map preset to content browser</b>.');
      else if(cur==='Content/Terrains'&&!qq)note('No terrains saved yet. In a terrain tool use <b>File › Save to content browser</b>.');
      else note(qq?'Nothing matches that search.':'Empty.')}
    {const sp=spaceOf(cur);body.oncontextmenu=ev=>{if(ev.target.closest('.tile'))return;ev.preventDefault();if(!sp)return;showMenu(ev,[['New folder',()=>newFolder(cur)],['Paste',()=>pasteInto(cur)]])};
      body.ondragover=ev=>{if(dragging&&sp&&sp.key===dragging.k)ev.preventDefault()};body.ondrop=ev=>{if(dragging){ev.preventDefault();dropOn(cur)}}}
    win.querySelector('footer').textContent=`${n} item${n===1?'':'s'}${cur.startsWith('Engine')?' · built into the program: double-click one to use it'+(cur==='Engine/Buildings'||cur==='Engine/Sites'?', or drag it onto the map':''):''}`}
  const draw=()=>{for(const r of roots)drawOne(r)};
  let styled=false;
  // the browser itself: docked in a panel (docked=true) or a floating window
  function build(docked){
    if(!styled){const st=el('style');st.textContent=CSS;document.head.append(st);styled=true}
    const win=el('div','st-cb'+(docked?' docked':''));
    const head=el('header'),title=el('b','','Content Browser');
    const q=el('input');q.type='search';q.placeholder='Search all folders…';q.oninput=()=>{query=q.value;draw()};
    const imp=el('button','','Import file…');imp.title='Add buildings from a .ttcontent file';imp.onclick=importFile;
    const exp=el('button','','Export all…');exp.title='Save every building of yours to one file you can keep or send';exp.onclick=()=>exportFile();
    const extras=(content.extra||[]).map(e=>{const b=el('button','',e.label);b.title=e.title||'';b.onclick=e.run;return b});
    head.append(...(docked?[]:[title]),q,...extras,imp,exp);
    if(!docked){const x=el('button','','✕');x.onclick=()=>{win.style.display='none'};x.title='Close (Ctrl+Space)';head.append(x)}
    const cols=el('div','cols'),main=el('div','main');main.append(el('div','crumbs'),el('div','body'));cols.append(el('div','tree'),main);
    const kb=content.kit&&content.kit.toolbar?content.kit.toolbar():null;win.append(head,...(kb?[kb]:[]),cols,el('footer'));roots.add(win);
    if(!docked){let drag=null;head.onpointerdown=e=>{if(e.target!==head&&e.target!==title)return;const r=win.getBoundingClientRect();drag={dx:e.clientX-r.left,dy:e.clientY-r.top};head.setPointerCapture(e.pointerId)};
      head.onpointermove=e=>{if(!drag)return;win.style.left=Math.max(0,e.clientX-drag.dx)+'px';win.style.top=Math.max(0,e.clientY-drag.dy)+'px';win.style.bottom='auto'};head.onpointerup=()=>{drag=null}}
    drawOne(win);return win}
  addEventListener('storage',e=>{if(e.key===BK||e.key===PK){draw();if(e.key===BK)emit('content')}});
  let floating=null;
  // Ctrl+Space shows the docked panel when the page has one, otherwise a floating window
  function toggle(){if(content.dock)return content.dock();if(floating&&floating.style.display!=='none'){floating.style.display='none';return}
    if(!floating){floating=build(false);document.body.append(floating)}floating.style.display='flex';draw()}
  const open=toggle;
  addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();toggle()}},true);
  command({id:'g:content',label:'Content Browser (your buildings and terrains)',group:'Window',icon:'folder',run:toggle});
  return{open,toggle,build,draw,buildings,thumb,exportFile,importText,edit,MIME,openTerrain:null,openAsset:null,kit:null,saveAsset,getBlob:id=>blobGet(id),folderNames:kind=>{const k=Object.keys(PKIND).find(x=>PKIND[x]===kind);return k?folderList(k):[]},get cur(){return cur},goto:p=>{cur=p;const q=p.split('/');for(let i=1;i<q.length;i++)open_.add(q.slice(0,i).join('/'));draw()},engine:null,extra:[],dock:null,reveal:null,get isOpen(){return!!floating&&floating.style.display!=='none'}}
})();

function init(o){
  hooks=o||{};
  if(hooks.menus)for(const[t,items]of hooks.menus)menuSource(t,items);
  if(hooks.commands)for(const c of hooks.commands)command(c);
  if(hooks.busy)watchBusy(hooks.busy);
  if(typeof window.zip==='function'&&!window.zip.studio){const z=zipWithProgress(window.zip);z.studio=true;window.zip=z}
  applyPrefs();document.documentElement.classList.toggle('st-hosted',hosted);
  if(hosted){tell();setInterval(tell,1000);host.post({t:'hello',page:hooks.page,title:hooks.title?hooks.title():document.title})}
}
return{desktopMenu,get job(){return job},init,on,emit,icon,iconNode,ICONS,decorate,tip,pref,setPref,get prefs(){return{...prefs}},len,command,menuSource,allCommands,combo,source:f=>SOURCES.push(f),
  keySheet,tour,presets,presetData,presetList,presetSave,exportPresets,importPresets,openPalette,closePalette,progress,task,isCancel,Cancelled,empty,problems,recent,thumb,host,grabKeys,go,home,desk,modal,openPrefs,wizard,reveal,say,store,content}})();

/* ---------------- type a number into any slider ---------------- */
// The number beside a slider (the <b> or <output> next to it) can be clicked and typed over. Enter or leaving the box applies it
// exactly, even between the slider's steps; Escape puts the old number back. A value outside the slider's range is pulled in to it.
(()=>{
  const st=document.createElement('style');
  st.textContent='.st-numed{cursor:text;border-radius:3px;outline:1px solid transparent;transition:outline-color .1s}.st-numed:hover{outline-color:#5d6570}.st-numed:focus{outline:1px solid #26a0ff;background:#101216;color:#fff}';
  document.head.append(st);
  const unitOf=t=>{const m=/^[\s\-+0-9.,eE]*(.*)$/.exec(t);return m?m[1]:''};
  const enhance=r=>{
    if(r.dataset.numed||r.type!=='range')return;
    const b=r.nextElementSibling;if(!b||!/^(B|OUTPUT)$/.test(b.tagName))return;
    r.dataset.numed='1';b.classList.add('st-numed');b.contentEditable='plaintext-only';b.spellcheck=false;b.title='Click and type a number, then press Enter';
    let before='',applied=false;
    const done=ok=>{
      applied=true;
      if(!ok){b.textContent=before;return}
      const v=parseFloat(b.textContent.replace(',','.').replace(/[^0-9.eE+\-]/g,''));
      if(!isFinite(v)){b.textContent=before;return}
      const lo=r.min===''?-Infinity:+r.min,hi=r.max===''?Infinity:+r.max,c=Math.min(hi,Math.max(lo,v)),step=+r.step||0;
      if(step>0&&Math.abs(((c-(isFinite(lo)?lo:0))/step)-Math.round((c-(isFinite(lo)?lo:0))/step))>1e-6){r.dataset.step0=r.step;r.step='any'}
      r.value=c;
      const e1=new Event('input',{bubbles:true});e1.numEntry=true;r.dispatchEvent(e1);r.dispatchEvent(new Event('change',{bubbles:true}));
      if(b.textContent===before||!b.textContent.trim())b.textContent=(+c.toFixed(4))+unitOf(before)};
    b.addEventListener('focus',()=>{before=b.textContent;applied=false;const g=getSelection(),k=document.createRange();k.selectNodeContents(b);g.removeAllRanges();g.addRange(k)});
    b.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();done(true);b.blur()}else if(e.key==='Escape'){e.preventDefault();done(false);b.blur()}});
    b.addEventListener('keyup',e=>e.stopPropagation());
    b.addEventListener('blur',()=>{if(!applied&&b.textContent!==before)done(true)});
    b.addEventListener('mousedown',e=>e.stopPropagation());
    // the number sits inside the slider's <label>: a click would hand the focus to the slider
    b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
    r.addEventListener('pointerdown',()=>{if(r.dataset.step0){r.step=r.dataset.step0;delete r.dataset.step0}});
  };
  const scan=root=>{if(root.nodeType!==1)return;if(root.matches&&root.matches('input[type=range]'))enhance(root);root.querySelectorAll&&root.querySelectorAll('input[type=range]').forEach(enhance)};
  const start=()=>{scan(document.body);new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(scan)}).observe(document.body,{childList:true,subtree:true})};
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
