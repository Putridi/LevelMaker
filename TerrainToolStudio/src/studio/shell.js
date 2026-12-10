/* Editor layout: moves the tool's own controls into menu bar, toolbar, mode panel, outliner and details. */
window.__errs=window.__errs||[];
(()=>{const add=m=>{__errs.push(new Date().toISOString().slice(11,19)+' '+String(m).slice(0,300));if(__errs.length>30)__errs.shift()};
addEventListener('error',e=>add((e.message||'error')+' @'+String(e.filename||'').split('/').pop()+':'+(e.lineno||'')));
addEventListener('unhandledrejection',e=>add('promise: '+((e.reason&&e.reason.message)||e.reason)));
const ce=console.error;console.error=function(...a){try{add('console: '+a.map(x=>x&&x.message||String(x)).join(' '))}catch(e){}return ce.apply(console,a)};
window.copyDiagnostics=async()=>{const t=['Terrain Tool Studio diagnostics','Page: '+location.pathname.split('/').pop(),'Browser: '+navigator.userAgent,'Window: '+innerWidth+'x'+innerHeight,'Recent errors:'].concat(__errs.length?__errs:['(none)']).join('\n');
  let done=false;try{await navigator.clipboard.writeText(t);done=true}catch(e){}
  const say=window.toastMsg||window.toast,m=done?'Diagnostics copied. Paste them into your message.':'Could not copy automatically.';
  if(typeof say==='function')say(m);
  if(!done){if(window.askText)askText('Copy this text and send it with your problem report:',t,{long:true,readOnly:true,only:true,ok:'Close'});else prompt('Copy this text and send it with your problem report:',t)}}})();
(()=>{
const S=window.STUDIO;
const ICON={
  raise:'M3 19h18M6 19l6-9 6 9M12 3v4M10 5l2-2 2 2',lower:'M3 19h18M12 3v10M8 9l4 4 4-4',smooth:'M3 15c3-8 6-8 9 0s6 8 9 0',
  flatten:'M3 15h18M7 5v6M5 9l2 2 2-2M17 5v6M15 9l2 2 2-2',set:'M3 12h18M3 19h18M12 4v8M9 7l3-3 3 3',noise:'M3 15l3-5 2 4 3-8 3 10 2-6 2 5 3-3',
  terrace:'M3 20h5v-5h5v-5h5V5h3',erode:'M7 4c-4 5-4 8 0 8s4-3 0-8M16 8c-4 5-4 8 0 8s4-3 0-8M3 20h18',crater:'M2 12h4c2 8 10 8 12 0h4M9 8l-2-3M15 8l2-3M12 7V3',
  hill:'M2 19c5 0 5-10 10-10s5 10 10 10z',peak:'M2 20L10 5l4 7 2-3 6 11z',bowl:'M2 8h3c1 12 13 12 14 0h3',
  river:'M8 3c8 4-6 8 2 12s2 6 2 6M14 3c8 4-6 8 2 12s2 6 2 6',road:'M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3',ramp:'M3 19h18V7z',
  trench:'M3 7h5v10h8V7h5',ridge:'M2 18l10-11 10 11M12 7v11',bank:'M2 18h4l4-8h4l4 8h4',
  froad:'M7 3L3 21M17 3l4 18M12 4v3M12 10.500v3M12 17v3',fwall:'M3 6h18v12H3zM3 12h18M9 6v6M15 12v6',fsel:'M5 3l14 8-6 1.500-3 6.500z',
  fhouse:'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',fvillage:'M2 12l5-4 5 4M3 11v8h8v-8M12 9l5-5 5 5M13 8v11h8V8',
  fbridge:'M2 9h20M4 9v11M20 9v11M4 17c3-9 13-9 16 0',ftrench:'M2 8h5v5h5V8h5v5h5M2 17h20',ffield:'M3 4h18v16H3zM3 11h10M13 4v16M13 14h8',
  fcity:'M3 21V9h6v12M9 21V3h7v18M16 21v-9h5v9M2 21h20M12 7h1M12 11h1M12 15h1',fforest:'M8 3l-5 8h3l-4 6h12l-4-6h3zM8 17v4M17 6l-3 5h2l-3 5h9l-3-5h2zM17 16v5',
  fbase:'M3 20V8l9-4 9 4v12zM8 20v-7h8v7M3 8h18',fdetail:'M5 21V4h5M10 4v3M8 7h4M13 21v-3h8v3M13 18v-2h8v2M15 13h4l1 3h-6z',fsite:'M3 21h18M5 21V11l5-3v13M10 21V6l9 4v11M13 13h3M13 16h3',fgarage:'M3 20V9l9-5 9 5v11M6 20v-8h12v8M6 15h12',fdam:'M2 20h20M5 20l3-14h8l3 14M8 6h8M3 11c2 1 3-1 5 0M3 15c2 1 3-1 5 0',fdamage:'M4 20V9l5-4 4 3M13 8l3-2 4 3v11M9 20v-5h3M15 12l-2 3 3 1-1 4M4 20h16',fmark:'M6 21V3M6 4h12l-3 4 3 4H6',fbound:'M4 7l8-4 9 6-4 11H6z',
  fbalance:'M12 4v17M7 21h10M4 7h16M4 7l-2 7h6zM20 7l-2 7h6z',flos:'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 100 6 3 3 0 000-6',
  plant:'M12 21v-9M12 12c-6 1-8-3-8-7 6 0 8 2 8 7zM12 14c5 1 8-2 8-6-6 0-8 2-8 6',unplant:'M5 19l9-14 6 5-6 9zM3 21h18M10 11l7 6',
  single:'M12 3l-6 9h4l-5 6h14l-5-6h4zM12 18v4',hedge:'M2 18c0-6 6-6 6-2 0-6 8-6 8 0 0-4 6-4 6 2z',
  world:'M12 3a9 9 0 100 18 9 9 0 000-18M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',sculpt:'M2 20L10 6l4 7 3-4 5 11z',
  paint:'M4 20c5 0 3-6 7-6l8-10 2 2-10 8c0 5-3 6-7 6z',foliage:'M12 3l-7 10h4l-5 6h16l-5-6h4zM12 19v3',build:'M4 21V10l8-6 8 6v11zM9 21v-6h6v6',
  planning:'M9 4L3 7v13l6-3 6 3 6-3V4l-6 3zM9 4v13M15 7v13',export:'M12 3v12M7 8l5-5 5 5M4 15v6h16v-6',
  save:'M4 4h13l3 3v13H4zM8 4v5h8V4M8 20v-7h8v7',open:'M3 6h6l2 2h10v11H3z',undo:'M8 5L3 10l5 5M3 10h11a6 6 0 016 6v3',redo:'M16 5l5 5-5 5M21 10H10a6 6 0 00-6 6v3',
  heightmap:'M3 4h18v16H3zM12 6v8M8 11l4 4 4-4M6 18h12',
  logo:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10'};
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[k]||ICON.logo}"/></svg>`;
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(Boolean));return e};
const btn=(text,fn,props={})=>{const b=make('button',{type:'button',textContent:text,...props});b.onclick=fn;return b};

const old=document.querySelector('aside'),main=document.querySelector('main'),nav=main.querySelector('nav'),views=$('views');
const section=name=>[...old.querySelectorAll(':scope>details')].find(d=>d.querySelector('summary').textContent.trim()===name);
const body=name=>{const d=section(name);return d?[...d.children].filter(c=>c.tagName!=='SUMMARY'):[]};
const lineOf=id=>$(id)&&$(id).closest('label,.row');
// the nodes that follow a heading, up to the next heading
const after=(h,n)=>{const out=[];for(let e=h.nextElementSibling;e&&e.tagName!=='H3';e=e.nextElementSibling)out.push(e);return n?out.slice(0,n):out};
const cat=(title,nodes,open=true)=>{const d=make('details',{className:'cat',open},make('summary',{textContent:title}));d.append(make('div',{className:'body'},...nodes));return d};

/* ----- take the old sidebar apart ----- */
const intro=[...old.querySelectorAll(':scope>p')];
const tools=body('Tools'),build=body('Roads, buildings and walls'),foliageNodes=body('Foliage');
const heads=list=>list.filter(e=>e.tagName==='H3');
const [hBrush,hStamp,hLine]=heads(tools);
const grid=h=>h.nextElementSibling;
const brushGrid=grid(hBrush),stampGrid=grid(hStamp),lineGrid=grid(hLine);
const keys=tools.filter(e=>e.tagName==='P').pop(),history=lineOf('undo');
const buildGrid=build.find(e=>e.matches('[data-tools]'));
const [hPlan,hOver,hEngine]=heads(build);
const planGrid=grid(hPlan),overview=after(hOver),engine=after(hEngine);
const options=[lineOf('ftie'),lineOf('fclear'),lineOf('fkeep'),make('h3',{textContent:'Boundaries round buildings'}),lineOf('yardAllKind'),lineOf('yardAdd'),make('h3',{textContent:'Start again'}),lineOf('fclearAll'),$('ftotal')];
const fileRow=lineOf('fobj')||lineOf('fue')||lineOf('fcsv');
const plantGrid=foliageNodes.find(e=>e.matches('[data-tools]')),plantHelp=plantGrid.nextElementSibling;
const [hBrushSet,hLayers,hPlantOut]=heads(foliageNodes);
const brushSet=[lineOf('pfade'),lineOf('pspace'),lineOf('psize'),lineOf('pvary'),lineOf('pback'),lineOf('brushReset')];
const paintBrush=[lineOf('pden'),$('pdenNote'),lineOf('eden')];
const typeNodes=[$('types'),lineOf('addType'),lineOf('obey'),lineOf('eraseSel'),lineOf('clumps'),lineOf('fill'),lineOf('tidy'),$('plantTotal'),$('plantNote')];
const plantShow=[lineOf('showPlants'),lineOf('plantScale'),lineOf('showFig'),lineOf('figMul'),lineOf('figPlace')];
const layerNodes=after(hLayers),plantOut=after(hPlantOut);
const statusLine=$('status'),project=body('Project').filter(e=>e!==statusLine),mapNodes=body('Map'),viewAll=body('View'),smooth=body('Auto smooth'),land=body('Auto landscape'),whole=body('Whole map'),texture=body('Auto texture painting');
const levelNodes=[lineOf('water'),lineOf('vert')],viewNodes=viewAll.filter(e=>!levelNodes.includes(e));
const exportName=[...old.querySelectorAll(':scope>details>summary')].map(e=>e.textContent.trim()).find(n=>/export/i.test(n)),exportNodes=body(exportName);

const tiles=g=>{g.classList.remove('grid');g.classList.add('tiles');
  for(const b of g.querySelectorAll('button[data-t]')){const label=b.textContent.trim();b.innerHTML=svg(b.dataset.t);b.append(make('span',{textContent:label}));b.title=hints[b.dataset.t]||label}
  return g};
for(const g of[brushGrid,stampGrid,lineGrid,buildGrid,planGrid,plantGrid])tiles(g);
plantGrid.querySelector('[data-t=plant] span').textContent='Foliage brush';
plantGrid.querySelector('[data-t=unplant] span').textContent='Erase brush';
hints.plant='Hold the left button and drag to paint. Shift erases. Ctrl+wheel or [ and ] change the brush size.';
hints.unplant='Hold the left button and drag to erase plants. Ctrl+wheel or [ and ] change the brush size.';
plantHelp.textContent='Pick what to paint below, then drag on either view.';

/* ----- the foliage palette: one card for each plant, click to put it on the brush ----- */
const SHAPE={pine:'M12 2L6 10h3l-5 7h6v5h4v-5h6l-5-7h3z',bush:'M4 20c-3-5 1-9 4-8 0-5 8-5 8 0 3-1 7 3 4 8z',tuft:'M4 21C6 14 5 10 3 7c5 2 6 6 7 9 0-6 1-10 3-13 1 4 1 9 1 13 2-4 4-7 7-8-3 4-3 9-3 13z',
  column:'M12 2c5 3 5 13 1 15v5h-2v-5C7 15 7 5 12 2z',leaf:'M12 2c4 0 6 3 5.500 5 3 1 3.500 7-1 8-1 1.500-2.500 1.500-3.500 1v6h-2v-6c-1 .500-2.500.500-3.500-1-4.500-1-4-7-1-8C6 5 8 2 12 2z'};
const palette=make('div',{id:'palette'});
function renderPalette(){
  palette.replaceChildren(...foliage.types.map(t=>{
    const card=make('button',{type:'button',className:'plantcard'+(t.use?' on':''),title:(t.use?'On the brush: click to take off':'Click to put on the brush')});
    card.dataset.id=t.id;
    card.innerHTML=`<svg viewBox="0 0 24 24"><path d="${SHAPE[treeKind(t)]||SHAPE.leaf}"/></svg>`;
    card.firstChild.style.fill=t.color;
    card.append(make('span',{textContent:t.name}),make('small'));
    card.onclick=()=>{t.use=!t.use;buildFoliage();densityNote();touch();if(showGrow)paintAll()};
    return card}));
  countPalette();
}
function countPalette(){
  const n=new Map();for(const p of foliage.plants)n.set(p[2],(n.get(p[2])||0)+1);
  for(const c of palette.children)c.lastChild.textContent=(n.get(+c.dataset.id)||0).toLocaleString();
}
// planning needs the select tool to hand as well
const pick=buildGrid.querySelector('[data-t=fsel]'),pick2=pick.cloneNode(true);planGrid.prepend(pick2);buildGrid.prepend(pick);
pick2.onclick=()=>setTool('fsel');

/* ----- modes ----- */
const SCULPT=[brushGrid,stampGrid,lineGrid].flatMap(g=>[...g.querySelectorAll('[data-t]')].map(b=>b.dataset.t));
const PLANTS=['plant','unplant','single','hedge'],PLAN=['fmark','fbound','fbalance','flos'];
const toolMode=t=>t==='fsel'?null:SCULPT.includes(t)?'sculpt':PLANTS.includes(t)?'foliage':PLAN.includes(t)?'planning':'build';
const MODES={
  world:['World','Map setup and view',[cat('Project',project),cat('Map',mapNodes),cat('View',viewNodes),cat('About',intro,false)]],
  sculpt:['Landscape','Shape the ground',[cat('Sculpt brushes',[brushGrid]),cat('Stamps (click once)',[stampGrid]),cat('Lines (drag a path)',[lineGrid]),cat('Generate a landscape',land),cat('Water level and height',levelNodes),cat('Auto smooth',smooth),cat('Whole map',whole,false)]],
  paint:['Textures','Textures paint themselves by slope and height',[cat('Auto texture painting',texture)]],
  foliage:['Foliage','Trees, bushes and grass',[cat('Foliage brush',[plantGrid,plantHelp]),cat('What the brush paints',[palette]),cat('Plant settings, filters and fill',typeNodes,false),cat('Spawn by texture layer',layerNodes,false)]],
  build:['Build','Roads, villages, cities and more',[cat('Place',[buildGrid]),cat('Build options',options)]],
  planning:['Planning','Spawns, objectives and balance',[cat('Planning tools',[planGrid])]],
  export:['Export','Get your map out of the tool',[cat(exportName,exportNodes),cat('Buildings and engine files',[fileRow,...engine,make('h3',{textContent:'Which one for Unreal?'}),
    ...($('fue')?[make('p',{textContent:'Paste file for Unreal: made of the engine’s own cube. Nothing to import, just copy and paste, but every piece is a separate block.'})]:[]),
    make('p',{textContent:'Unreal kit: shared meshes that are easy to swap. First import the FBX files in its Meshes folder into the content folder above, then paste the paste_ files. Use a different content folder for each map.'})]),cat('Plant files',plantOut),cat('Overview map picture',overview)]]};
const importCard=()=>{const nb=btn('',()=>createTerrain(),{className:'main importbig'});nb.innerHTML=svg('plus');nb.append(make('span',{textContent:'Create terrain…'}));const b=btn('',()=>$('importImg').click(),{className:'importbig'});b.innerHTML=svg('heightmap');b.append(make('span',{textContent:'Import heightmap image…'}));
  return cat('New terrain',[nb,b,make('p',{textContent:'Create a blank or generated terrain at the size and resolution you choose, or load a PNG or JPG height image, or drag the file onto the window.'})])};
for(const k of['world','sculpt'])MODES[k][2].unshift(importCard());
const ORDER=Object.keys(MODES);

/* ----- build the frame ----- */
const modeScroll=make('div',{className:'pscroll'}),modeTitle=make('span');
const modePanel=make('section',{id:'modePanel',className:'panel'},modeScroll);
const pages={};
for(const k of ORDER){pages[k]=make('div',{className:'page'},...MODES[k][2]);modeScroll.append(pages[k])}

const help=make('div',{id:'help'},make('strong'),$('hint'));
const nothing=Studio.empty('Pick a tool or click something in a view or the Outliner. Its settings appear here.',[['Sculpt',()=>showMode('sculpt',true),'mountain'],['Build',()=>showMode('build',true),'build'],['Select',()=>setTool('fsel'),'cursor']]);
const brushBox=make('div',{id:'brushBox'},cat('Brush',[lineOf('radius'),lineOf('str'),lineOf('soft'),lineOf('target'),lineOf('step'),keys]));
const plantBox=make('div',{id:'plantBox'},cat('Planting brush',paintBrush),cat('Brush settings',brushSet,false),cat('Plants in the view',plantShow,false));
const featBox=make('div',{id:'featBox'},$('ffields'),$('fnote'));
const find=make('input',{id:'find',type:'text',placeholder:'Search the outliner…'}),tree=make('div',{id:'tree'});
const outliner=make('section',{id:'outliner',className:'panel'},find,make('div',{className:'pscroll'},tree));
const detailScroll=make('div',{className:'pscroll'},brushBox,plantBox,featBox,nothing);
const details=make('section',{id:'details',className:'panel'},detailScroll);

for(const[id,text]of[['v2','Top'],['v3','Perspective']])$(id).append(make('div',{className:'tag',textContent:text}));

const toolbar=make('div',{id:'toolbar'}),menubar=make('div',{id:'menubar'});
const status=make('footer',{id:'statusbar'},help,statusLine,$('info'));
const dockHost=make('div',{id:'body',className:'dk-root'});
const frame=make('div',{id:'ue'},menubar,toolbar,dockHost,status);
document.body.prepend(frame);
/* ----- every panel can be docked anywhere, tabbed together or floated; the layout is remembered ----- */
const LAYOUT={s:'h',k:[{t:['modes'],a:0},{s:'v',k:[{t:['viewport'],a:0},{t:['content'],a:0}],f:[70,30]},{s:'v',k:[{t:['outliner','problems'],a:0},{t:['details'],a:0}],f:[34,66]}],f:[20,58,22]};
const probs=Studio.problems({check:()=>terrainProblems(),onCount:n=>dock.title('problems',n?'Problems ('+n+')':'Problems'),clear:'No problems found. Buildings, roads, spawns and export settings are checked as you work.'});
const problemPanel=make('section',{id:'problemPanel',className:'panel'},probs.el);
const contentPanel=make('section',{id:'contentPanel',className:'panel'},Studio.content.build(true));
const dock=Dock.create(dockHost,{key:'terrain',main:'viewport',layout:LAYOUT,floatHost:frame,
  panels:[{id:'modes',title:'Landscape',tip:'The tools and settings of the mode chosen in the toolbar',el:modePanel,home:'details',help:'mode'},
    {id:'viewport',title:'Viewport',tip:'The top and perspective views',el:main,closable:false,help:'viewport'},
    {id:'outliner',title:'Outliner',tip:'Everything placed on the map',el:outliner,home:'details',help:'outliner'},
    {id:'details',title:'Details',tip:'The brush, and the settings of what is selected',el:details,home:'outliner',help:'details'},
    {id:'content',title:'Content Browser',tip:'Your buildings from the Building Maker and your saved terrains. Drag a building onto the map or into a road, village or city panel',el:contentPanel,home:'viewport',help:'viewport'},
    {id:'problems',title:'Problems',tip:'Things to fix before exporting: floating buildings, steep roads, spawns, export settings',el:problemPanel,home:'outliner',help:'problems'}],
  presets:{'wide viewport':{root:{s:'h',k:[{t:['viewport'],a:0},{s:'v',k:[{t:['modes','outliner','problems'],a:0},{t:['details'],a:0}],f:[58,42]}],f:[74,26]}},
    'mirrored':{root:{s:'h',k:[{s:'v',k:[{t:['outliner','problems'],a:0},{t:['details'],a:0}],f:[34,66]},{t:['viewport'],a:0},{t:['modes'],a:0}],f:[22,58,20]}}},
  help:k=>openHelp(k),onResize:()=>schedule()});
Studio.content.dock=()=>dock.toggle('content');

const iconButton=(icon,text,fn,title,optional)=>{const b=make('button',{type:'button',title:title||text});b.innerHTML=svg(icon);if(text)b.append(make('span',{textContent:text,className:optional?'opt':''}));b.onclick=fn;return b};
const press=id=>()=>$(id)&&$(id).click();

let mode='sculpt',lastSculpt='raise',lastPlant='plant';
const modeButtons={};
const modes=make('div',{id:'modes'});
ORDER.forEach((k,i)=>{modeButtons[k]=iconButton(k,MODES[k][0],()=>showMode(k,true),`${MODES[k][0]}: ${MODES[k][1]} (Shift+${i+1})`);modes.append(modeButtons[k])});
const viewpick=make('div',{id:'viewpick'},...nav.querySelectorAll('[data-v]'));
nav.remove();

/* ----- menus ----- */
const menu=(title,items,extra='')=>{if(!/▾/.test(title))Studio.menuSource(title,items);const drop=make('div',{className:'drop'}),head=make('button',{type:'button',textContent:title}),m=make('div',{className:'menu '+extra},head,drop);
  const fill=()=>{drop.textContent='';let pending=null,shown=0;for(const it of(typeof items==='function'?items():items)){if(!it){if(shown)drop.append(make('hr'));continue}
    if(it.head){pending=make('div',{className:'dhead',textContent:it.head});continue}
    const[text,fn,key,id,desc]=it;if(id&&!$(id))continue;
    if(pending){drop.append(pending);pending=null}shown++;
    const b=make('button',{type:'button',title:desc||''},make('span',{className:'t',textContent:text}),make('kbd',{textContent:keyOf(title,text,key)}));b.prepend(it[5]?Studio.iconNode(it[5]):make('span',{className:'ic'}));if(desc)b.append(make('small',{className:'d',textContent:desc}));b.onclick=()=>{close();fn()};drop.append(b)}};
  head.onclick=e=>{e.stopPropagation();const was=m.classList.contains('open');close();if(!was){fill();m.classList.add('open')}};
  head.onpointerenter=()=>{if(document.querySelector('#menubar .menu.open')&&!m.classList.contains('open')&&m.closest('#menubar')){close();fill();m.classList.add('open')}};
  return m};
// your own shortcut from Preferences is shown in place of the built-in one
const keyOf=(title,text,key)=>(Studio.prefs.keys||{})['m:'+title+'/'+String(text).replace(/^[✓\s]+/,'').replace(/…$/,'').trim()]||key||'';
const close=()=>document.querySelectorAll('.menu.open').forEach(m=>m.classList.remove('open'));
addEventListener('pointerdown',e=>{if(!e.target.closest||!e.target.closest('.menu'))close()},true);
const item=(text,id,key)=>[text,press(id),key,id];
// in the tab host these open the start screen or another tab; on their own they go to that page
const browser=async()=>{try{await autosave()}catch(e){}if(!Studio.host.hosted)unsaved=false;Studio.home()};
const maker=async()=>{try{await autosave()}catch(e){}if(!Studio.host.hosted)unsaved=false;Studio.go('maker.html')};
const GAME={er2:'Easy Red 2',ohd:'Harsh Doorstop',squad:'Squad',unreal:'Unreal'}[S.key]||'your game';
const exportItem=(text,id,desc)=>[text,press(id),'',id,desc];
const exportItems=[['Export window… (pick, see the size, save)',()=>exportWindow(),'',null,'Every export in one list. Shows how big the file will be before you save it.'],null,{head:(S.key==='er2'?'Buildings and walls':'Recommended for Unreal, Squad and Harsh Doorstop')},
  exportItem('Landscape pack (everything for Unreal)','uePack','One zip with the heightmap, colour picture, paint layers, plants and import notes. Use this with the Terrain Tool plugin.'),
  exportItem('Paste file for Unreal (buildings and walls)','fue','Text you paste into the Unreal viewport with Ctrl+V: blocks, walls, buildings and plants appear in place.'),
  exportItem('Unreal kit (buildings and walls)','fkit','Building and wall meshes plus a script that places them in an Unreal level.'),
  {head:'Heightmaps (the shape of the land only)'},
  exportItem('16-bit heightmap (PNG)','ueHeight','Terrain height with full detail, for Unreal\'s Import from File.'),
  exportItem('16-bit RAW heightmap','raw','The same height data as a raw file, for engines that ask for .r16 or .raw.'),
  exportItem('Standard heightmap (8-bit PNG)','export','A plain grey picture. Only 256 height steps, so use it for previews.'),
  exportItem('Heightmap for the ER2 editor','exportGame','The heightmap in the format the Easy Red 2 map editor reads.'),
  exportItem('16-bit PNG for ER2 (experimental)','png16','A higher-detail version for ER2. May not work with every ER2 version.'),
  {head:'Pictures'},
  exportItem('Albedo colour picture','colorMap','The map\'s colours as one picture, so artists can see the layout and style while blocking out.'),
  exportItem('Layer colour map','layerMap','Which paint layer is where, drawn in flat colours.'),
  exportItem('Overview map (PNG)','ovSave','A map picture with grid squares and contour lines, for planning or printing.'),
  {head:'Other engines and lists'},
  exportItem('Unity package','funity','Blocks, walls and buildings as a Unity package.'),
  exportItem('3D model (OBJ)','fobj','All buildings and walls as one 3D model for any 3D program.'),
  exportItem('Building list (CSV)','fcsv','A spreadsheet of every building with its position and size.'),
  null,['All export settings…',()=>showMode('export',true),'',null,'Folder names, picture sizes and other options for the exports above.']];

/* ----- the Export window: every export in one list, with the real file size before saving ----- */
// it runs the chosen export with the download caught, so the size shown is exact and Save writes the same files
const catchExport=id=>new Promise(done=>{
  const real=window.download,got=[];let last=Date.now(),start=Date.now();
  window.download=(blob,name)=>{got.push({blob,name});last=Date.now()};
  const busy=()=>{const b=document.getElementById('busy');return b&&b.style.display&&b.style.display!=='none'};
  const finish=()=>{window.download=real;done(got)};
  try{$(id).click()}catch(e){console.error(e);return finish()}
  const tick=()=>{const now=Date.now();
    if(busy())last=now;
    if(got.length&&now-last>900)return finish();
    if(!got.length&&!busy()&&now-start>3000)return finish();
    if(now-start>240000)return finish();
    setTimeout(tick,150)};
  setTimeout(tick,150)});
const sizeText=n=>n<1048576?(n/1024).toFixed(0)+' KB':(n/1048576).toFixed(1)+' MB';
function exportWindow(){
  close();const old=document.getElementById('xwin');if(old)old.remove();
  const list=exportItems.filter(it=>Array.isArray(it)&&it[3]&&$(it[3]));
  const cache=new Map();let pick=localStorage.getItem('studioExportPick');if(!list.some(it=>it[3]===pick))pick=list[0][3];
  const back=make('div',{id:'xwin',style:'position:fixed;inset:0;background:#000b;z-index:100000;display:flex;align-items:center;justify-content:center'});
  const box=make('div',{style:'background:#1c1c1c;border:1px solid #444;border-radius:6px;width:680px;max-height:86vh;display:flex;flex-direction:column;color:#ddd;box-shadow:0 12px 40px #000'});
  const rows=make('div',{style:'overflow:auto;padding:6px 10px;flex:1'}),info=make('div',{style:'padding:10px 16px;border-top:1px solid #333;color:#9fd2ff;min-height:20px'});
  const btn=(t,main)=>make('button',{type:'button',textContent:t,className:main?'main':'',style:'padding:6px 14px'});
  const check=btn('Check size'),save=btn('Save…',true),cancel=btn('Close');
  box.append(make('div',{style:'padding:14px 16px 4px'},make('h2',{textContent:'Export',style:'margin:0;font-size:16px;color:#fff'}),make('div',{textContent:'Pick what to export. Check size builds it once and shows exactly how big it is; Save then writes that same file.',style:'color:#999;margin-top:3px'})),rows,info,make('div',{style:'display:flex;gap:8px;justify-content:flex-end;padding:0 16px 14px'},cancel,check,save));
  back.append(box);document.body.append(back);
  const shown=()=>{const c=cache.get(pick);info.style.color='#9fd2ff';
    info.textContent=c?(c.length?`Size: ${sizeText(c.reduce((n,f)=>n+f.blob.size,0))}${c.length>1?` in ${c.length} files`:''} (${c.map(f=>f.name).join(', ')})`:'Nothing was made: see the message it gave.'):'Size: not checked yet.'};
  for(const it of list){const[text,,,id,desc]=it,r=make('label',{style:'display:flex;gap:10px;padding:7px 6px;border-radius:4px;cursor:pointer'});
    const radio=make('input',{type:'radio',name:'xpick',checked:id===pick});radio.onchange=()=>{pick=id;localStorage.setItem('studioExportPick',id);shown()};
    r.append(radio,make('div',{},make('div',{textContent:text,style:'color:#eee'}),make('div',{textContent:desc||'',style:'color:#8d8d8d;font-size:12px'})));rows.append(r)}
  const run=async()=>{if(cache.has(pick))return cache.get(pick);info.style.color='#9fd2ff';info.textContent='Building it…';check.disabled=save.disabled=true;
    try{const got=await catchExport(pick);cache.set(pick,got);return got}finally{check.disabled=save.disabled=false}};
  check.onclick=async()=>{await run();shown()};
  save.onclick=async()=>{const got=await run();shown();if(!got.length)return;
    got.forEach((f,k)=>setTimeout(()=>window.download(f.blob,f.name),k*400));
    info.textContent=`Saved ${got.map(f=>f.name).join(', ')} (${sizeText(got.reduce((n,f)=>n+f.blob.size,0))}).`};
  cancel.onclick=()=>back.remove();back.addEventListener('pointerdown',e=>{if(e.target===back)back.remove()});
  shown()}
window.exportWindow=exportWindow;
const sheet=make('div',{id:'sheet'});document.body.append(sheet);
const popup=(title,rows)=>{const t=make('table',{},...rows.map(([a,b])=>make('tr',{},make('td',{textContent:a}),make('td',{textContent:b}))));
  sheet.textContent='';sheet.append(make('div',{},make('div',{className:'ptitle'},make('i'),make('span',{textContent:title})),t,make('div',{className:'row'},btn('Close',()=>sheet.classList.remove('on'),{className:'main'}))));sheet.classList.add('on')};
sheet.onclick=e=>{if(e.target===sheet)sheet.classList.remove('on')};
const CONTROLS=[['Left click or drag','Use the tool in hand'],['Right click','Finish a line or area, or put the tool away'],['Alt+drag a border or line','Add a new point there and drag it'],['Right drag','Top view: pan. Perspective: rotate'],['Middle or Shift+right drag','Pan the perspective view'],['Mouse wheel','Zoom'],['Esc','Cancel, deselect or put the tool away'],['F','Look at the selected thing'],['Delete','Remove the selected thing'],['Q / E','Turn a building'],['[ and ] or Ctrl+wheel','Smaller or larger brush'],['Shift (held)','Reverse Raise, Lower and stamps'],['Shift+1 to Shift+7','Switch mode'],['Ctrl+S / Ctrl+Shift+S','Save / Save as'],['Ctrl+Z / Ctrl+Y','Undo / Redo'],['W / E / R','Gizmo: move, turn, scale the selected thing'],['Shift+click','Add to or take from the selection'],['Drag a box (select tool, top view)','Pick everything inside'],['Ctrl+A / Ctrl+D','Pick all of a kind / copy the selection'],['Alt (held)','No snapping while moving'],['Ctrl+H','History list'],['? or F1','This shortcuts sheet']];
const controls=()=>popup('Controls',CONTROLS);
const TOUR=[['#modes','Modes','The editor works in modes, like Unreal: World, Landscape, Textures, Build, Foliage, Planning and Export. Shift+1 to Shift+7 switch between them.'],['#modePanel','Tools','Each mode has its tools here. Pick one, then click or drag in the viewport.'],['#viewport','Viewport','Right-drag to look round, the wheel zooms. Top, Front, 3D and Split views are at the top; F11 makes it full screen.'],['#details','Details','Settings for the tool in hand, or for what you picked. The blue box at the top says what the tool does. Save settings you like as presets.'],['#outliner','Outliner','Everything on the map, by kind. Click a line to pick it.'],['#menubar','Menus and search','Ctrl+K searches every command and setting. ? shows all the shortcuts. Help has this tour again.']];

const quick=()=>popup('Quick start',[['1. World','Pick the map size.'],['2. Landscape','Generate a landscape, then sculpt it.'],['3. Textures','Adjust which textures appear on slopes and heights.'],['4. Build','Draw roads, villages, cities, fields and woods.'],['5. Foliage','Pick plants, then drag the foliage brush over the ground.'],['6. Planning','Place spawns and objectives and check the balance.'],['7. Export','Save the files your game or engine needs.'],['Tip','The blue box at the top of Details says what the tool in hand does.']]);
menubar.append(make('span',{className:'logo',innerHTML:svg('logo')}),make('button',{type:'button',className:'homebtn',textContent:'◂ Main menu',title:'Back to the list of tools (your work is saved automatically)',onclick:()=>browser()}),
  menu('File',()=>[['Create terrain…',createTerrain,'',null,'Choose the size, resolution, height and starting shape, then create it.','plus'],[...item('New map (same size)','newProj'),'','plus'],['New from a preset map…',()=>Studio.reveal($('scenario')),'',null,'Bocage, Afghan valley, Italian hills and more: terrain, towns, fields, woods and roads in one go.','wand'],[...item('Open…','loadBtn'),'','open'],...recentItems(),null,[...item('Save','saveProj','Ctrl+S'),'','save'],item('Save as…','saveAs','Ctrl+Shift+S'),null,[...item('Import heightmap image…','importImg'),'','heightmap'],null,['Save to content browser…',()=>saveToBrowser(false),'',null,'','library'],['Save as new content browser asset…',()=>saveToBrowser(true)],['Open from content browser…',openBrowserList],null,['Save heightmap to content browser…',()=>saveMapAsset('heightmap')],['Save colour map to content browser…',()=>saveMapAsset('albedo')],['Save map preset to content browser…',()=>saveMapAsset('preset')],null,['Recover an earlier autosave…',openRecover,'',null,'','history'],null,['Building maker…',maker,'',null,'','build'],['Start screen (recent projects and templates)',browser,'',null,'','home']]),
  menu('Edit',[['Undo',()=>undo(),'Ctrl+Z',null,'','undo'],['Redo',()=>redo(),'Ctrl+Y',null,'','redo'],['History…',openHistory,'Ctrl+H',null,'','history'],null,['Delete selected',()=>removeSelected(),'Del',null,'','trash'],['Regenerate everything…',()=>regenerateAll(),'',null,'','refresh'],['Look at selected',()=>look(),'F',null,'','frame'],null,['Search commands and settings…',()=>Studio.openPalette(),'Ctrl+K',null,'','search'],['Preferences…',()=>Studio.openPrefs(),'Ctrl+,',null,'','gear']]),
  menu('View',typeof VP!=='undefined'?[['Top and perspective (2D + 3D)',()=>VP.layout('split')],['Top only',()=>VP.layout('top'),'Alt+J'],['Front (flat side view)',()=>VP.layout('front'),'Alt+H'],['Perspective only',()=>VP.layout('3d'),'Alt+G'],['Fly camera',()=>{if(typeof FLY!=='undefined')FLY.toggle()},'Alt+F',null,'In the 3D view: hold the right mouse button and use W A S D.'],['Full screen viewport',()=>VP.maximise(),'F11'],null,...VP.modes.map(([k,t,key,tip])=>['View mode: '+t,()=>VP.mode(k),key,null,tip]),null,['Game view / edit view',()=>GZ.setGame(),'G',null,'Hide or show the splines and handles.'],['Reset cameras',press('resetView')],['Grid lines on / off',press('grid')],['Lines in the 3D view on / off',()=>toggle3d()],['Plants on / off',press('showPlants')],null,['Reset the layout',()=>dock.reset()]]:[['Top and perspective',()=>viewpick.children[0].click()],['Top only',()=>viewpick.children[1].click()],['Perspective only',()=>viewpick.children[2].click()],null,['Game view / edit view',()=>GZ.setGame(),'G',null,'Hide or show the splines and handles.'],['Reset cameras',press('resetView')],['Grid lines on / off',press('grid')],['Lines in the 3D view on / off',()=>toggle3d()],['Plants on / off',press('showPlants')],null,['Reset the layout',()=>dock.reset()]]),
  menu('Window',()=>dock.menu(m=>toastMsg(m))),
  menu('Export',()=>[['Export to '+GAME+'… (guided)',()=>exportWizard(),'',null,'Step by step: checks your map, exports the right files and lists the import steps with a tick for each.','wand'],null,...exportItems]),
  (Studio.desk&&Studio.desk.installBoth?menu('Install',[['Install Unreal plugins (Python and C++)…',()=>Studio.desk.installBoth(),'',null,'Copies the Python plugin and builds the native C++ plugin, into your engine or one project, in one go.','download'],null,['Install the Python plugin only…',()=>Studio.desk.installPlugin(),'',null,'Copies just the Python plugin.'],['Build the native plugin only…',()=>Studio.desk.installNative(),'',null,'Builds just the C++ plugin (needs Visual Studio).'],['Uninstall plugins…',()=>Studio.desk.removePlugins()]]):''),
  menu('Help',[['Help for the panels',()=>openHelp(mode),'',null,'','help'],['Search commands and settings',()=>Studio.openPalette(),'Ctrl+K',null,'','search'],['Shortcuts sheet',()=>Studio.keySheet(),'?',null,'','keyboard'],['Keyboard shortcuts…',()=>Studio.openPrefs('keys')],['Tour of the editor',()=>Studio.tour(TOUR,'terrain',true)],['Quick start',quick],['Controls',controls],['Unreal / SDK setup guide',()=>open('setup.html')],['User guide',()=>open(S.guide)],null,['Copy diagnostics (for a problem report)',()=>copyDiagnostics()],...Studio.desktopMenu()]));
const docName=make('b'),doc=make('span',{id:'doc'},docName,make('span',{textContent:'  ·  '+S.label}));menubar.append(doc);
// the search box and preferences, at the right of the menu bar as in an engine editor
const searchBtn=make('button',{type:'button',className:'mbsearch',title:'Search every command, setting and help topic (Ctrl+K)',onclick:()=>Studio.openPalette()});searchBtn.innerHTML=Studio.icon('search')+'<span>Search</span><kbd>Ctrl+K</kbd>';
const prefsBtn=make('button',{type:'button',className:'mbicon',title:'Preferences (Ctrl+,)',onclick:()=>Studio.openPrefs()});prefsBtn.innerHTML=Studio.icon('gear');
const contentBtn=make('button',{type:'button',className:'mbsearch',title:'Content Browser: your buildings from the Building Maker and your saved terrains. Drag a building onto the map (Ctrl+Space)',onclick:()=>dock.toggle('content')});contentBtn.innerHTML=Studio.icon('folder')+'<span>Content</span><kbd>Ctrl+Space</kbd>';
menubar.append(contentBtn,searchBtn,prefsBtn);

const exportMenu=menu('Export ▾',exportItems,'right');
const importButton=iconButton('heightmap','Import heightmap',press('importImg'),'Import a heightmap image (PNG or JPG)');importButton.id='importTop';
const wizardBtn=make('button',{type:'button',className:'wizbtn',title:'Export to '+GAME+': checks your map, exports the right files and shows the import steps',onclick:()=>exportWizard()});wizardBtn.innerHTML=Studio.icon('wand')+'<span>Get it into '+GAME+'</span>';
toolbar.append(iconButton('save','Save',press('saveProj'),'Save (Ctrl+S)',true),iconButton('open','Open',press('loadBtn'),'Open a project',true),importButton,make('span',{className:'gap'}),
  iconButton('undo','',()=>undo(),'Undo (Ctrl+Z)'),iconButton('redo','',()=>redo(),'Redo (Ctrl+Y)'),make('span',{className:'gap'}),modes,make('span',{className:'space'}),viewpick,exportMenu,wizardBtn,make('button',{type:'button',className:'helpbtn',textContent:'?',title:'Help for the panels, the controls and the guides',onclick:()=>openHelp(mode)}));
const heading=()=>{docName.textContent=$('pname').value||'Untitled';document.title=docName.textContent+' - '+S.label+' - Terrain Tool Studio'};
$('pname').addEventListener('input',heading);

/* ----- details ----- */
const TITLE={};for(const b of frame.querySelectorAll('button[data-t]'))TITLE[b.dataset.t]=b.textContent.trim();
const off=(el,yes)=>el.classList.toggle('off',yes);
function showDetails(){
  const sculpt=mode==='sculpt',planting=mode==='foliage',ring=ringTool(),picked=!!sel&&FEATURE_TOOLS.includes(tool);
  off(brushBox,!(sculpt||planting||ring));
  for(const id of['str'])off(lineOf(id),!(sculpt||planting));
  for(const id of['soft','target','step'])off(lineOf(id),!sculpt);
  off(keys,!sculpt);
  off(plantBox,!planting);
  if(planting&&paint)renderLayers();
  off(featBox,!(mode==='build'||mode==='planning'||picked));
  const quiet={world:'Set the map size and how it is shown.',paint:'Change the rules on the left. The ground repaints as you go.',export:'Choose what to save on the left.'}[mode];
  help.querySelector('strong').textContent=quiet?MODES[mode][0]:picked&&tool==='fsel'?'Selected':TITLE[tool]||MODES[mode][0];
  off($('hint'),!!quiet);let q=help.querySelector('.quiet');if(!q){q=make('p',{className:'quiet'});help.append(q)}q.textContent=quiet||'';off(q,!quiet);
  off(nothing,[brushBox,plantBox,featBox].some(b=>!b.classList.contains('off'))&&(!featBox.classList.contains('off')?featBox.textContent.trim().length>0:true));
}
function showMode(k,choosing){
  mode=k;
  for(const m of ORDER){pages[m].classList.toggle('on',m===k);modeButtons[m].classList.toggle('on',m===k)}
  modeTitle.textContent=MODES[k][0];modeScroll.scrollTop=0;dock.title('modes',MODES[k][0]);if(choosing)dock.show('modes');
  if(choosing){const want=k==='sculpt'?lastSculpt:k==='foliage'?lastPlant:toolMode(tool)===k?tool:'fsel';if(want!==tool){setTool(want);return}}
  showDetails();
}
const brushSize={sculpt:null,plant:'460'};let brushFor='sculpt';
function ownBrush(t){
  const want=PLANTS.includes(t)?'plant':SCULPT.includes(t)?'sculpt':brushFor;
  if(want===brushFor)return;
  brushSize[brushFor]=$('radius').value;brushFor=want;
  if(brushSize[want]!==null)$('radius').value=brushSize[want];
  labels();
}
const plainSetTool=setTool;
setTool=function(t){
  plainSetTool(t);ownBrush(t);
  if(SCULPT.includes(t))lastSculpt=t;if(PLANTS.includes(t))lastPlant=t;
  const m=toolMode(t);
  if(m&&m!==mode)showMode(m,false);else if(!m&&(mode==='sculpt'||mode==='foliage'))showMode(sel&&(sel.type==='markers'||sel.type==='areas')?'planning':'build',false);else showDetails();
};

/* ----- outliner ----- */
const GROUPS=[
  ['cities','Cities',o=>CITIES[o.preset].label],
  ['bases','Military bases',o=>(BASES[o.kind]||BASES[o.preset]||{label:'Base'}).label],
  ['paths','Roads, tracks and rivers',o=>isDug(o)?'Trench':PATHS[o.kind].label,o=>!o.city&&!o.base&&!o.forest],
  ['walls','Walls and fences',o=>o.kind==='dam'&&o.style!==undefined&&typeof DAM_STYLES!=='undefined'?'Dam: '+DAM_STYLES[damStyle(o)].label.split(' (')[0]:WALLS[o.kind].label,o=>!o.base],
  ['bridges','Bridges',()=>'Bridge'],
  ['buildings','Buildings',o=>BUILD[o.type].label,o=>!o.city&&!o.base],
  ['fields','Farmland',o=>(FIELD_PRESETS[o.preset]||{label:'Farmland'}).label],
  ['forests','Woodland',o=>FORESTS[o.preset].label],
  ['markers','Spawns and objectives',o=>o.name],
  ['areas','Play boundaries',()=>'Boundary'],
  ['details','Street details',o=>o.owner?'City details':'Street details']];
const opened=new Set(['cities','bases','markers']);
function listOutliner(){
  const want=find.value.trim().toLowerCase(),out=[];
  for(const[type,title,name,keep]of GROUPS){
    const all=(features[type]||[]).filter(o=>!keep||keep(o));if(!all.length)continue;
    const named=all.map((o,i)=>[o,type==='markers'?name(o):`${name(o)} ${i+1}`]).filter(([,n])=>!want||n.toLowerCase().includes(want)||title.toLowerCase().includes(want));
    if(!named.length)continue;
    const isOpen=!!want||opened.has(type)||!!sel&&sel.type===type;
    const g=make('div',{className:'grp'+(isOpen?' open':'')},make('span',{textContent:title}),make('em',{textContent:all.length}));
    if(MOVABLE.includes(type)&&all.length>1){const every=btn('edit all',e=>{e.stopPropagation();editAll(type)},{className:'every',title:'Select these and change them together'});g.append(every)}
    g.onclick=()=>{opened.has(type)?opened.delete(type):opened.add(type);if(sel&&sel.type===type&&!opened.has(type)){sel=null;showFields();schedule()}listOutliner()};out.push(g);
    if(!isOpen)continue;
    let shown=named.slice(0,150);const chosen=sel&&sel.type===type&&named.find(([o])=>o===sel.o);if(chosen&&!shown.includes(chosen))shown=shown.concat([chosen]);
    for(const[o,n]of shown){const row=make('div',{className:'itm'+(sel&&sel.o===o?' on':''),textContent:n,title:'Click to select, double-click to look at it'});
      row.onclick=()=>choose(type,o);row.ondblclick=()=>{choose(type,o);look()};out.push(row)}
    if(named.length>shown.length)out.push(make('p',{textContent:`${named.length-shown.length} more. Use the search box.`}));
  }
  if(!out.length)out.push(want?make('p',{textContent:'Nothing matches.'}):Studio.empty('Nothing placed yet. Roads, villages, woods and markers you add are listed here.',[['Road',()=>setTool('froad'),'road'],['Village',()=>setTool('fvillage'),'build'],['Wood',()=>setTool('fforest'),'tree'],['Preset map',()=>Studio.reveal($('scenario')),'wand']],'list'));
  const at=tree.parentNode.scrollTop;tree.replaceChildren(...out);tree.parentNode.scrollTop=at;
}
let listing=0;const relist=()=>{if(!listing)listing=requestAnimationFrame(()=>{listing=0;listOutliner();showDetails();if(!session)renderEdit();probs.soon(1500)})};
function choose(type,o){
  if(draft){draft=null}
  const m=type==='markers'||type==='areas'?'planning':'build';
  if(tool!=='fsel')setTool('fsel');
  sel={type,o};showMode(m,false);showFields();schedule();
}
// brings the cameras to the selected thing
function look(){
  if(!sel)return;const o=sel.o,m=mapM();let pts=o.pts;
  if(!pts&&o.u!==undefined)pts=[[o.u,o.v]];
  if(!pts)return;
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
  const span=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys),60/m);
  v2.x=v3.x=x;v2.y=v3.z=y;v2.z=clamp(.6/span,1,40);v3.zoom=clamp(.55/span,1,30);schedule();
}
find.oninput=listOutliner;
const plainShowFields=showFields;showFields=function(){if(liveNow)return;plainShowFields();relist()};
const plainRefresh=refresh;refresh=function(...a){const r=plainRefresh.apply(this,a);relist();return r};
const plainOpen=openProject;openProject=async function(...a){const r=await plainOpen.apply(this,a);heading();relist();return r};
$('newProj').addEventListener('click',()=>setTimeout(()=>{heading();relist()},100));

/* ----- keys ----- */
addEventListener('keydown',e=>{
  if(sheet.classList.contains('on')&&e.key==='Escape'){sheet.classList.remove('on');e.stopImmediatePropagation();return}
  close();
  if(e.target.matches&&e.target.matches('input[type=text],input[type=number],textarea,select'))return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const n=e.shiftKey&&/^Digit([1-7])$/.exec(e.code);
  if(n){e.preventDefault();showMode(ORDER[n[1]-1],true)}else if(e.key.toLowerCase()==='f'&&sel){e.preventDefault();look()}
},true);

/* ----- painting only on chosen texture layers ----- */
// foliage.paintOn lists texture names the brush may plant on; empty means anywhere. It is saved with the project.
const layerPick=make('div',{id:'layerPick'});
const showWhere=btn('Show where the brush can paint',()=>{$('grow').click();showWhere.classList.toggle('on',showGrow)});
const layerHelp=make('p',{className:'keep'});
const chosenLayers=()=>(foliage.paintOn||[]).filter(n=>paint.materials.some(m=>m.name===n));
let gate=false,LW=new Float32Array(0),listedLayers='';
function onLayers(gx,gy){
  const x=clamp(Math.round(gx),0,N-1),y=clamp(Math.round(gy),0,N-1);
  if(LW.length!==paint.materials.length)LW=new Float32Array(paint.materials.length);
  LW.fill(0);weightsAt(x,y,H[y*N+x],slopeAt(x,y)[2],LW);
  const want=chosenLayers();let share=0;paint.materials.forEach((m,i)=>{if(want.includes(m.name))share+=LW[i]||0});
  return share>=.5;
}
const gated=fn=>function(...a){const was=gate;gate=true;try{return fn.apply(this,a)}finally{gate=was}};
plantDab=gated(plantDab);placeSingle=gated(placeSingle);hedgerow=gated(hedgerow);colourRect=gated(colourRect);
const plainBlockedBy=blockedBy;
blockedBy=function(t,gx,gy){
  if(!gate||!chosenLayers().length)return plainBlockedBy(t,gx,gy);
  if(!onLayers(gx,gy))return'not on the chosen layers';
  // choosing layers by hand overrides each plant's own list of ground it avoids
  const keep=t.blocked;t.blocked=[];try{return plainBlockedBy(t,gx,gy)}finally{t.blocked=keep}
};
const plainTryPlant=tryPlant;
tryPlant=function(t,u,v,...rest){
  if(gate&&chosenLayers().length&&!onLayers(u*(N-1),v*(N-1))){tally['not on the chosen layers']=(tally['not on the chosen layers']||0)+1;return false}
  return plainTryPlant(t,u,v,...rest);
};
function setLayers(list){foliage.paintOn=list;touch();renderLayers(true);if(showGrow)paintAll()}
function renderLayers(force){
  const names=layerNames(),want=chosenLayers(),stamp=names.join()+'|'+want.join()+'|'+names.map(n=>swatch(n)).join();
  if(!force&&stamp===listedLayers)return;listedLayers=stamp;
  const all=[...new Set(names.concat(want))];
  const chip=(text,colour,on,fn)=>{const b=btn('',fn,{className:'layerchip'+(on?' on':'')});const i=make('i');if(colour)i.style.background=colour;else i.className='any';b.append(i,make('span',{textContent:text}));return b};
  layerPick.replaceChildren(chip('Any layer','',!want.length,()=>setLayers([])),
    ...all.map(n=>chip(n,swatch(n),want.includes(n),()=>setLayers(want.includes(n)?want.filter(o=>o!==n):[...want,n]))));
  layerHelp.textContent=want.length?'The brush only plants on: '+want.join(', ')+'.':'';
}
function swatch(name){const i=paint.materials.findIndex(m=>m.name===name),c=texCache[i]&&texCache[i].rgb;return c?`rgb(${c.map(Math.round).join()})`:'#666'}
pages.foliage.insertBefore(cat('Paint only on these layers',[layerPick,layerHelp,make('div',{className:'row'},showWhere)]),pages.foliage.lastElementChild);

/* ----- brush size on Ctrl+wheel, and what the brush just did shown over the view ----- */
addEventListener('wheel',e=>{
  if(!e.ctrlKey||!(e.target.tagName==='CANVAS')||!(SCULPT.includes(tool)||PLANTS.includes(tool)))return;
  e.preventDefault();e.stopPropagation();$('radius').value=+$('radius').value+(e.deltaY>0?-25:25);labels();schedule();
},{capture:true,passive:false});
const toast=make('div',{id:'toast'});main.append(toast);let fading=0,before=0;
window.toastMsg=m=>{toast.textContent=m;toast.classList.add('on');clearTimeout(fading);fading=setTimeout(()=>toast.classList.remove('on'),3500)};
addEventListener('pointerdown',e=>{if(e.target.tagName==='CANVAS')before=foliage.plants.length},true);
new MutationObserver(()=>{const text=$('plantNote').textContent;if(!text||mode!=='foliage')return;
  // while a stroke is going, count the whole stroke and not just the last dab of it
  const added=foliage.plants.length-before;
  toast.textContent=text.startsWith('Placed ')&&tool!=='unplant'&&added>0?`Painted ${added.toLocaleString()} plant${added>1?'s':''}.`:text;toast.classList.add('on');clearTimeout(fading);fading=setTimeout(()=>toast.classList.remove('on'),3500)}).observe($('plantNote'),{childList:true,characterData:true,subtree:true});
const plainBuildFoliage=buildFoliage;buildFoliage=function(){plainBuildFoliage();renderPalette()};
const plainFoliageInfo=foliageInfo;foliageInfo=function(){plainFoliageInfo();countPalette()};

/* ----- changing things already placed: live sliders, change-all and regenerate ----- */
let liveNow=false,session=null,timer=0,panelEdit=false,together=false,whileDragging=true;
const slowOnes=new WeakSet();
const MOVABLE=['paths','walls','buildings','bridges','fields','forests','cities','bases'];
const own=o=>!o.city&&!o.base&&!o.forest;
const kindOf=(type,o)=>type==='paths'?(isDug(o)?'trench':o.kind):type==='walls'?o.kind:type==='buildings'?o.type:type==='bases'?String(o.kind||o.preset):type;
function pluralOf(type,o){
  if(type==='paths')return isDug(o)?'trenches':PATHS[o.kind].label.toLowerCase()+'s';
  if(type==='walls')return WALLS[o.kind].label.toLowerCase()+' lines';
  if(type==='buildings')return BUILD[o.type].label.toLowerCase()+' buildings';
  return{bridges:'bridges',fields:'farm areas',forests:'woods',cities:'cities',bases:'bases of this kind'}[type];
}
const peers=(type,o)=>features[type].filter(p=>p!==o&&kindOf(type,p)===kindOf(type,o)&&(type!=='paths'&&type!=='walls'&&type!=='buildings'||own(p))&&!p.branchOf);
function rebuild(type,o){
  if(!features[type].includes(o))return;
  const f={paths:relayout,fields:relayoutField,bases:relayoutBase,forests:relayoutForest,cities:relayoutCity}[type];if(f)f(o);
}
// what belongs to one thing only, and is never copied to the others
const PRIVATE=new Set(['id','pts','u','v','rot','seed','name','z','under','sides','branchOf','closed','city','base','forest','field','kindLocked','laid']);
const settings=o=>Object.fromEntries(Object.keys(o).filter(k=>!PRIVATE.has(k)).map(k=>[k,JSON.stringify(o[k])]));
const plainChange=change;
change=function(fn){
  if(!panelEdit||!together||!sel||!MOVABLE.includes(sel.type))return plainChange(fn);
  const picked=sel,others=peers(picked.type,picked.o),before=settings(picked.o);
  return plainChange(()=>{
    fn();
    const after=settings(picked.o),changed=Object.keys(after).filter(k=>after[k]!==before[k]);
    if(!changed.length)return;
    for(const other of others){
      for(const k of changed){
        const value=after[k]===undefined?undefined:JSON.parse(after[k]);
        if(k==='houses'&&value&&other.houses){value.seed=other.houses.seed;value.circle=other.houses.circle}
        other[k]=value;
      }
      rebuild(picked.type,other);
    }
  });
};
const plainBusy=busy;busy=function(fn){if(liveNow){fn();return}return plainBusy(fn)};
const plainPushUndo=pushUndo;pushUndo=function(){if(liveNow&&session&&session.pushed)return;plainPushUndo();if(liveNow&&session)session.pushed=true};
const plainClearUnder=clearUnder;clearUnder=function(){
  const entry=undoStack[undoStack.length-1],first=liveNow&&entry&&entry.pl;plainClearUnder();if(first)entry.pl=first};
const plainGrowSlider=growSlider;growSlider=function(...a){const line=plainGrowSlider.apply(this,a);line.querySelector('input').dataset.own='1';return line};
function applyLive(){
  clearTimeout(timer);timer=0;
  if(!session||session.input.value===session.done)return 0;
  const start=performance.now();session.done=session.input.value;
  liveNow=true;panelEdit=true;
  try{session.input.onchange({target:session.input})}finally{liveNow=false;panelEdit=false}
  schedule();return performance.now()-start;
}
function finishLive(){
  if(!session)return;
  applyLive();session=null;showFields();schedule();
}
featBox.addEventListener('input',e=>{
  const i=e.target;
  if(e.numEntry||i.type!=='range'||i.dataset.own||!i.onchange||!whileDragging||!sel||!i.closest('#ffields')||slowOnes.has(sel.o))return;
  if(!session||session.input!==i){finishLive();session={input:i,pushed:false,done:null,cost:0}}
  if(!timer)timer=setTimeout(()=>{if(!session)return;const picked=sel&&sel.o,cost=applyLive();session.cost=cost;
    // something too big to rebuild on the move waits until the slider is let go
    if(cost>700&&picked){slowOnes.add(picked);$('fnote').textContent='This one is large, so it rebuilds when you let go of the slider.'}},Math.max(60,Math.min(400,session.cost*.6)));
});
featBox.addEventListener('change',e=>{
  if(session&&e.target===session.input){e.stopImmediatePropagation();finishLive();return}
  if(e.target.closest('#ffields')){panelEdit=true;setTimeout(()=>panelEdit=false)}
},true);
addEventListener('pointerup',()=>{if(session)setTimeout(finishLive)});

function regenerate(list){
  if(!list.length)return;
  plainChange(()=>{strip();for(const[type,o]of list){if(type==='forests')o.laid='';rebuild(type,o)}});
}
function regenerateAll(){
  const list=['cities','bases','fields','forests','paths'].flatMap(type=>features[type].filter(o=>type!=='paths'||own(o)&&!o.branchOf).map(o=>[type,o]));
  if(!list.length)return alert('There is nothing placed to rebuild yet.');
  if(confirm('Rebuild every road, village, field, wood, city and base from its settings?\n\nBuildings you moved or deleted by hand inside them are put back. Undo reverses it.'))regenerate(list);
}
const editBox=make('div',{id:'editBox'});
let editing_=null;
const switchLine=(text,on,fn)=>{const i=make('input',{type:'checkbox',checked:on});i.onchange=()=>fn(i.checked);return make('label',{},make('span',{textContent:text}),i)};
function renderEdit(){
  const picked=!!sel&&FEATURE_TOOLS.includes(tool)&&MOVABLE.includes(sel.type)&&features[sel.type].includes(sel.o);
  const nodes=[];
  // change-all never carries over to a newly picked thing
  if(picked&&sel.o!==editing_){editing_=sel.o;together=false}
  if(picked){
    const type=sel.type,o=sel.o,n=peers(type,o).length,many=pluralOf(type,o);
    if(n)nodes.push(switchLine(`Change all ${n+1} ${many} together`,together,v=>{together=v;renderEdit()}));
    nodes.push(switchLine('Update while dragging sliders',whileDragging,v=>{whileDragging=v}));
    const row=make('div',{className:'row'},btn('Regenerate',()=>regenerate(together&&n?[o,...peers(type,o)].map(p=>[type,p]):[[type,o]]),{className:'main',title:'Build it again from its settings'}),btn('Regenerate everything',regenerateAll));
    nodes.push(row);
    if(together&&n)nodes.push(make('p',{textContent:`Settings you change below are copied to the other ${n} too. Shapes and positions stay as they are.`}));
  }else if(mode==='build'&&hasFeatures()){
    nodes.push(make('p',{textContent:'To change something already placed, click it in a view or in the Outliner.'}),make('div',{className:'row'},btn('Regenerate everything',regenerateAll)));
  }
  editBox.replaceChildren(...(nodes.length?[cat(picked?'Editing':'Placed work',nodes)]:[]));
}
featBox.prepend(editBox);
function editAll(type){
  const first=features[type].find(o=>(type!=='paths'&&type!=='walls'&&type!=='buildings'||own(o))&&!o.branchOf);
  if(first){choose(type,first);editing_=first;together=true;renderEdit()}
}

/* ----- drop a heightmap or a project file anywhere on the window ----- */
const veil=make('div',{id:'dropveil',textContent:'Drop to load this heightmap or project'});document.body.append(veil);let inside=0;
const hasFile=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
addEventListener('dragenter',e=>{if(!hasFile(e)||e.target.type==='file')return;e.preventDefault();inside++;veil.classList.add('on')});
addEventListener('dragover',e=>{if(hasFile(e))e.preventDefault()});
addEventListener('dragleave',e=>{if(hasFile(e)&&--inside<=0){inside=0;veil.classList.remove('on')}});
addEventListener('drop',e=>{
  if(!hasFile(e))return;e.preventDefault();inside=0;veil.classList.remove('on');
  const f=e.dataTransfer.files[0];if(!f)return;
  if(!/\.(png|jpe?g|er2terrain|ohdterrain)$/i.test(f.name))return alert('Drop a PNG or JPG height image, or a saved terrain project.');
  const list=new DataTransfer();list.items.add(f);$('file').files=list.files;$('file').dispatchEvent(new Event('change'));
});

/* ----- lines, points and outlines drawn over the perspective view ----- */
const overlay=make('canvas',{id:'lines3d'});$('v3').append(overlay);
let show3d=true;try{show3d=localStorage.getItem('studioLines3d')!=='off'}catch(e){}
const tag3d=btn('',()=>toggle3d(),{id:'tag3d',title:'Show or hide splines, points and outlines in the 3D view'});$('v3').append(tag3d);
const label3d=()=>{tag3d.textContent=show3d?'Lines: on':'Lines: off';tag3d.classList.toggle('on',show3d)};
function toggle3d(){show3d=!show3d;try{localStorage.setItem('studioLines3d',show3d?'on':'off')}catch(e){}label3d();schedule()}
label3d();
// the 3D view can exaggerate heights; say so on screen, because exports and Unreal always use the true heights
const boostTag=btn('',()=>{const v=$('vert');if(+v.value!==5){boostTag.prev=v.value;v.value=5}else v.value=boostTag.prev||7;v.dispatchEvent(new Event('input'));v.dispatchEvent(new Event('change'));schedule()},{id:'boostTag',title:'The 3D view exaggerates heights by this much. Unreal and every export use the true heights, so set it to 5 (true) to see the terrain as it will look there. Click to switch between true height and your boost.'});$('v3').append(boostTag);
const labelBoost=()=>{const v=+$('vert').value,b=v<=5?v/5:1+(v-5);boostTag.textContent=v===5?'Height: true':b===0?'Height: flat':'Height x'+(+b.toFixed(2));boostTag.classList.toggle('on',v!==5)};
// size readout: how big the landscape is and how coarse the points are, in both views; click to type a different size
const fmtM=m=>m>=1000?(m/1000).toFixed(m%1000?2:0).replace(/\.?0+$/,'')+' km':Math.round(m)+' m';
const sizeTags=['v2','v3'].map(id=>{const e=$(id);if(!e)return null;const t=btn('',()=>{const v=prompt('Map size in metres (each side). Now '+mapM()+' m.\n\nThis sets how big the heightmap is in the world: a 15 km map is 15000.',mapM());const m=Math.round(+v);if(!(m>=100))return;const hv=prompt('How high is pure white in the heightmap, in metres?\n\nNow '+maxH()+' m. This sets how tall the land is: a landscape that looks flat usually needs a bigger number here (the highest peak minus the lowest valley).',maxH()),hh=Math.round(+hv);if(hh>=20){$('maxH').value=Math.min(9000,hh);for(const ev of['input','change'])$('maxH').dispatchEvent(new Event(ev))}
  if(![...$('mapSize').options].some(o=>+o.value===m))$('mapSize').add(new Option(`${m} × ${m} m`,m));$('mapSize').value=m;for(const ev of['input','change'])$('mapSize').dispatchEvent(new Event(ev));schedule()},{className:'sizeTag',title:'The size and height of the whole landscape. Click to change them, for example after importing a heightmap that covers 15 km: the landscape looks flat until the height of white matches the real mountains.'});e.append(t);return t}).filter(Boolean);
const labelSize=()=>{const m=mapM(),txt=`${fmtM(m)} × ${fmtM(m)} · ${cellM().toFixed(cellM()<10?2:1)} m per point · max ${maxH()} m`;for(const t of sizeTags)if(t.textContent!==txt)t.textContent=txt};
for(const id of['mapSize','maxH','detail'])$(id).addEventListener('input',labelSize),$(id).addEventListener('change',labelSize);setInterval(labelSize,700);labelSize();
for(let m=7000;m<=16000;m+=1000)if(![...$('mapSize').options].some(o=>+o.value===m))$('mapSize').add(new Option(`${m} × ${m} m`,m));
$('vert').addEventListener('input',labelBoost);$('vert').addEventListener('change',labelBoost);labelBoost();
function draw3dLines(){
  if(!glc.clientWidth)return;
  const W=glc.width,Ht=glc.height;
  if(overlay.width!==W||overlay.height!==Ht){overlay.width=W;overlay.height=Ht}
  Object.assign(overlay.style,{left:glc.offsetLeft+'px',top:glc.offsetTop+'px',width:glc.clientWidth+'px',height:glc.clientHeight+'px'});
  const c=overlay.getContext('2d');c.clearRect(0,0,W,Ht);
  if(!show3d||GAMEVIEW||(typeof FLY!=='undefined'&&FLY.on()&&FLY.state.walk))return;
  const m=mapM(),mh=maxH(),px=devicePixelRatio,aspect=W/Ht,vs=vscale();
  const cy=Math.cos(v3.yaw),sy=Math.sin(v3.yaw),cp=Math.cos(v3.pitch),sp=Math.sin(v3.pitch);
  // the same camera as the terrain's own shader; points are in metres, lifted a little off the ground
  const at=(q,lift=.8)=>{
    const u=clamp(q[0]/m),v=clamp(q[1]/m),x=u-v3.x,y=surfaceY(getH(u*(N-1),v*(N-1)))+lift/mh*vs-(v3.oy||0),z=v-v3.z;
    const x1=cy*x-sy*z,z1=sy*x+cy*z,y2=cp*y-sp*z1,d=v3.ortho?2:2-(sp*y+cp*z1);
    if(d<.05)return null;
    return[(x1*2.6*v3.zoom/Math.max(aspect,1)/d+1)*W/2,(1-y2*2.6*v3.zoom*Math.min(aspect,1)/d)*Ht/2]};
  // long straight pieces are cut up so that a line lies over the hills and not through them
  const drape=pts=>{const out=[],step=Math.max(2,m/600);pts.forEach((q,k)=>{if(k){const a=pts[k-1],n=Math.min(300,Math.ceil(Math.hypot(q[0]-a[0],q[1]-a[1])/step));for(let i=1;i<n;i++)out.push([lerp(a[0],q[0],i/n),lerp(a[1],q[1],i/n)])}out.push(q)});return out};
  const line=(pts,colour,width,dash,close)=>{
    if(pts.length<2)return;
    c.beginPath();let pen=false;for(const q of drape(close?pts.concat([pts[0]]):pts)){const s=at(q);if(!s){pen=false;continue}c[pen?'lineTo':'moveTo'](...s);pen=true}
    c.setLineDash(dash?dash.map(v=>v*px):[]);c.strokeStyle='#000a';c.lineWidth=(width+2)*px;c.stroke();c.strokeStyle=colour;c.lineWidth=width*px;c.stroke();c.setLineDash([])};
  const dot=(q,r,fill,text)=>{const s=at(q,1.2);if(!s)return;c.beginPath();c.arc(s[0],s[1],r*px,0,7);c.fillStyle=fill;c.fill();c.strokeStyle='#000';c.lineWidth=px;c.stroke();
    if(text){c.fillStyle='#000';c.font=`bold ${r*1.35*px}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,s[0],s[1]+px*.5)}};
  const tag=(q,text,bar,lift=1.2)=>{const s=at(q,lift);if(!s||!text)return;c.font=`bold ${11*px}px sans-serif`;c.textAlign='center';c.textBaseline='middle';const w=c.measureText(text).width+10*px,y=s[1]-18*px;
    c.fillStyle='#111d';c.fillRect(s[0]-w/2,y-9*px,w,18*px);c.fillStyle=bar;c.fillRect(s[0]-w/2,y+7*px,w,2*px);c.fillStyle='#fff';c.fillText(text,s[0],y)};
  const M=q=>[q[0]*m,q[1]*m],Ms=pts=>pts.map(M);
  const dots=(pts,active)=>pts.forEach((q,k)=>dot(M(q),k===active?6:4,k===active?'#ffdd55':'#fff'));
  const picked=o=>!!sel&&sel.o===o,editing3=tool==='fsel';
  c.lineCap=c.lineJoin='round';
  if(FEATURE_TOOLS.includes(tool)){
    for(const p of features.paths){if(p.pts.length>1)line(spline(p.pts,Math.max(3,m/700)),picked(p)?'#ffdd55':'#ffffffcc',picked(p)?3:1.3);if(editing3&&(!p.city||picked(p)))dots(p.pts,picked(p)?sel.point:-1)}
    for(const b of features.bridges){if(picked(b))line(spline(b.pts,3),'#ffdd55',3);if(editing3)dots(b.pts,picked(b)?sel.point:-1)}
    for(const f of features.fields){line(Ms(f.pts),picked(f)&&sel.side===undefined?'#ffdd55':'#ffffffaa',picked(f)&&sel.side===undefined?3:1.2,null,true);
      if(picked(f)&&sel.side!==undefined)line(Ms([f.pts[sel.side],f.pts[(sel.side+1)%f.pts.length]]),'#ffdd55',3);if(editing3)dots(f.pts,picked(f)?sel.point:-1)}
    for(const w of features.walls){if(w.base)continue;line(Ms(w.pts),picked(w)?'#ffdd55':'#ffd9a0aa',picked(w)?3:1);if(editing3)dots(w.pts,picked(w)?sel.point:-1)}
    if(sel&&sel.type==='rows')line(quadOf(sel.plot),'#ffdd55',3,null,true);
    if(sel&&(sel.type==='buildings'||sel.type==='bases')){line(corners(sel.o,.8),'#ffdd55',3,null,true)}
    for(const[list,colour,dash]of[[features.cities,'#9fd0ff',[10,5]],[features.forests,'#b8f0a0',[6,4]],[features.details||[],'#ffb347',[3,4]]])
      for(const f of list){line(Ms(f.pts),picked(f)?'#ffdd55':colour,picked(f)?3:1.5,dash,true);if(editing3&&!f.owner)dots(f.pts,picked(f)?sel.point:-1)}
  }
  if(opt.mark.show){
    for(const a of features.areas){line(Ms(a.pts),picked(a)?'#ffdd55':'#ff5a4c',picked(a)?3.5:2.5,[12,6],true);if(editing3)dots(a.pts,picked(a)?sel.point:-1)}
    for(const k of features.markers){const kind=MARKS[k.kind],q=[k.u*m,k.v*m],r=k.radius||kind.radius;
      if(r)line(Array.from({length:49},(_,i)=>[q[0]+Math.cos(i/48*6.2832)*r,q[1]+Math.sin(i/48*6.2832)*r]),picked(k)?'#ffdd55':kind.colour,picked(k)?3:2);
      dot(q,9,kind.colour,kind.letter);tag(q,k.name,picked(k)?'#ffdd55':kind.colour,6)}
  }
  if(tool==='flos'&&sight){const A=M(sight.a);if(sight.b){const r=sightResult(),B=M(sight.b),mid=r.block?[lerp(A[0],B[0],r.block.t),lerp(A[1],B[1],r.block.t)]:B;
      line([A,mid],'#3ee06a',2.5);if(r.block){line([mid,B],'#ff4a3c',2.5);dot(mid,8,'#ff4a3c','×')}dot(B,8,'#fff','B')}dot(A,8,'#fff','A')}
  if(tool==='fbalance'&&!(drag&&drag.moved))for(const r of shownRows())for(const[n,t]of[[1,r.one],[2,r.two]]){if(!t)continue;const colour=MARKS['spawn'+n].colour;
    line(t.line,colour,2.8);tag(t.line[Math.floor((t.line.length-1)*.55)],`${Math.round(t.dist)} m · ${timeText(t.time)}`,colour)}
  // the line being drawn right now
  if(draft){const{pts,snap}=draftLine();
    if(pts.length>1)line(spline(pts,3,isRegion(draft.tool)),'#ffdd55',2.8);
    dots(draft.pts,-1);
    if(snap){const s=at(M(draft.pts[0]),1.2);if(s){c.beginPath();c.arc(s[0],s[1],11*px,0,7);c.strokeStyle='#ffdd55';c.lineWidth=3*px;c.stroke()}}}
  if(editing&&LINES.includes(tool)&&stroke.length>1)line(stroke.map(p=>[p[0]*cellM(),p[1]*cellM()]),'#ffdd55',3);
}
const plainRender=render;render=function(){plainRender();draw3dLines()};

/* ----- tracks through a wood stay where they are when the wood is moved or reshaped ----- */
// they are laid again only when the track settings change, or on Regenerate
const trackKey=f=>[f.tracks,f.track,f.seed].join();
const stampWoods=()=>{for(const f of features.forests)if(f.laid===undefined)f.laid=trackKey(f)};
const plainRelayoutForest=relayoutForest;
relayoutForest=function(f){
  const key=trackKey(f);
  if(f.laid===key||f.laid===undefined&&features.paths.some(p=>p.forest===f.id)){strip();forestTypes(f)}else plainRelayoutForest(f);
  f.laid=key;
};
const plainAddForest=addForest;addForest=function(pts,settings){const fresh={...settings};delete fresh.laid;return plainAddForest(pts,fresh)};
const showWoods=showFields;showFields=function(){stampWoods();showWoods()};
const undoWoods=pushUndo;pushUndo=function(){stampWoods();undoWoods()};
stampWoods();

/* ----- Alt+drag a border to put a new point in it; dragging a selected area leaves roads alone ----- */
// how far a point is from the piece a-b, and the nearest spot on it
function nearOn(X,Y,a,b){const ex=b[0]-a[0],ey=b[1]-a[1],t=clamp(((X-a[0])*ex+(Y-a[1])*ey)/(ex*ex+ey*ey||1)),q=[a[0]+ex*t,a[1]+ey*t];return{d:Math.hypot(X-q[0],Y-q[1]),q}}
function borderAt(X,Y,r){
  const m=mapM();let best=null;
  const take=(type,o,k,hit)=>{const d=hit.d-(sel&&sel.o===o?r*.5:0);if(hit.d<r&&(!best||d<best.rank))best={type,o,k,q:hit.q,rank:d}};
  // outlines of areas come first: that is where tracks tend to start, and it is the border that was asked for
  for(const type of['forests','cities','fields','areas'])if(type!=='areas'||opt.mark.show)for(const o of features[type]){const P=o.pts.map(q=>[q[0]*m,q[1]*m]);for(let k=0;k<P.length;k++)take(type,o,k,nearOn(X,Y,P[k],P[(k+1)%P.length]))}
  if(best)return best;
  for(const type of['paths','bridges','walls'])for(const o of features[type]){
    if(o.base||o.pts.length<2)continue;
    const P=o.pts.map(q=>[q[0]*m,q[1]*m]),straight=type==='walls',step=Math.max(1,r/3),line=spline(o.pts,step,straight),wide=(o.width||0)/2;
    let at=0;
    for(let k=0;k<P.length-1;k++){const n=Math.max(1,Math.ceil(Math.hypot(P[k+1][0]-P[k][0],P[k+1][1]-P[k][1])/step));
      for(let i=0;i<n;i++,at++){const hit=nearOn(X,Y,line[at],line[at+1]);hit.d=Math.max(0,hit.d-Math.max(0,wide-r*.5));take(type,o,k,hit)}}
  }
  return best;
}
const pointNear=(o,X,Y,r)=>{const m=mapM();let k=-1,least=r;o.pts.forEach((q,i)=>{const d=Math.hypot(q[0]*m-X,q[1]*m-Y);if(d<least){least=d;k=i}});return k};
function altPoint(p,e){
  lastView=e.target;
  const m=mapM(),u=p[0]/(N-1),v=p[1]/(N-1),X=u*m,Y=v*m,r=reachM(),hit=borderAt(X,Y,r*1.4);
  if(!hit)return false;
  const{type,o}=hit;
  choose(type,o);
  let k=pointNear(o,hit.q[0],hit.q[1],r*.7);
  const fresh=k<0;
  if(fresh){
    pushUndo();k=hit.k+1;
    if(type==='fields'){const sides=o.sides||(o.sides=[]);while(sides.length<o.pts.length)sides.push('');sides.splice(k,0,sides[k-1])}
    o.pts.splice(k,0,[+(hit.q[0]/m).toFixed(6),+(hit.q[1]/m).toFixed(6)]);featVersion++;
  }
  sel={type,o,point:k};editing=true;drag={u,v,moved:fresh,start:o.pts.map(q=>q.slice())};
  showFields();schedule();
  $('fnote').textContent=fresh?'Point added. Drag it to reshape.':'There is already a point here, so this drags it.';
  return true;
}
// With an area selected, dragging inside it moves that area, not a road or river that happens to run under the cursor.
// A click without dragging still picks the road.
let underneath=null;
function holdArea(p,e){
  if(!sel||!['forests','cities','fields','areas'].includes(sel.type)||!features[sel.type].includes(sel.o))return false;
  lastView=e.target;
  const m=mapM(),u=p[0]/(N-1),v=p[1]/(N-1),X=u*m,Y=v*m,o=sel.o,type=sel.type,k=pointNear(o,X,Y,reachM());
  if(k<0&&!inPoly([X,Y],o.pts.map(q=>[q[0]*m,q[1]*m])))return false;
  const under=hitTest(u,v);
  if(!under||!['paths','bridges','walls'].includes(under.type))return false;
  underneath=under;sel=k<0?{type,o}:{type,o,point:k};editing=true;drag={u,v,moved:false,start:o.pts.map(q=>q.slice())};
  showFields();schedule();return true;
}
const plainBeginEdit=beginEdit;
beginEdit=function(p,e){
  underneath=null;
  if(GAMEVIEW&&FEATURE_TOOLS.includes(tool))return;   // game view: look only
  if(!draft&&FEATURE_TOOLS.includes(tool)){
    if(e.altKey){if(altPoint(p,e))return}
    else if(tool==='fsel'&&holdArea(p,e))return;
  }
  return plainBeginEdit(p,e);
};
const plainFeatureUp=featureUp;
featureUp=function(){
  const under=underneath;underneath=null;
  if(under&&drag&&!drag.moved){drag=null;sel=under;showFields();schedule();return}
  return plainFeatureUp();
};
hints.fsel+=' Alt+drag a border or line to add a new point there.';
// letting go of Alt must not jump to the window's own menu
addEventListener('keyup',e=>{if(e.key==='Alt')e.preventDefault()});

try{localStorage.removeItem('studioPanels')}catch(e){}
old.remove();
/* ----- the help page: the explanations that used to sit beside the controls ----- */
const HELP={layout:[],viewport:[],outliner:[],details:[]};
const taken=new Set();
const movable=p=>!taken.has(p)&&!p.id&&!p.closest('#ffields,#editBox,.keep')&&!p.classList.contains('keep')&&!p.querySelector('input,select,button,textarea')&&p.textContent.trim().length>20;
const gather=(key,title,nodes)=>{nodes=nodes.filter(n=>n&&!taken.has(n));if(!nodes.length)return;nodes.forEach(n=>{taken.add(n);n.remove()});(HELP[key]=HELP[key]||[]).push({title,nodes})};
// a paragraph under a heading inside a category keeps that heading in the help page
const headed=ps=>{const out=[],seen=new Set();for(const p of ps){let h=p.previousElementSibling;while(h&&h.tagName!=='H3')h=h.previousElementSibling;
  if(h&&!seen.has(h)){seen.add(h);out.push(make('h4',{textContent:h.textContent}))}out.push(p)}return out};
for(const k of ORDER)for(const c of pages[k].querySelectorAll('details.cat')){
  const ps=[...c.querySelectorAll('p')].filter(movable);if(!ps.length)continue;
  const sum=c.querySelector('summary');sum.title=ps.map(p=>p.textContent.trim()).join('\n\n');gather(k,sum.textContent.trim(),headed(ps))}
gather('details','The brush',[keys,...[...brushBox.querySelectorAll('p')].filter(movable)]);
gather('details','Foliage brush',[...plantBox.querySelectorAll('p')].filter(movable));
gather('viewport','Using the mouse in the views',[...document.querySelectorAll('.view>.cap')]);
gather('foliage','Paint only on these layers',[make('p',{textContent:'Click one or more texture layers to keep the foliage brush on them. Plants then go only where those layers are painted, and each plant\u2019s own ground filter is set aside; height, slope and water filters still apply. Show where the brush can paint colours the map green and red. Any layer turns it off. Erasing is not limited by layer.'})]);
// a heading left with nothing under it goes, then a category left empty
for(const k of ORDER)for(const h of pages[k].querySelectorAll('h3')){const n=h.nextElementSibling;if(!n||n.tagName==='H3')h.remove()}
for(const k of ORDER)for(const c of pages[k].querySelectorAll('details.cat')){const b=c.querySelector(':scope>.body');if(b&&!b.children.length)c.remove()}
const helpPage=make('div',{id:'helpPage'});document.body.append(helpPage);
const para=t=>make('p',{textContent:t});
const ownHelp={
  layout:['Layout and windows',[
    'Every panel has a tab at its top. Drag a tab onto the left, right, top or bottom part of another panel to dock it beside that panel. Drop it on the middle of a panel, or on its row of tabs, to join it as another tab. Drop it on the very edge of the window to dock it along that whole side, or anywhere outside the panels to float it in its own window, which you can move by its tab row and resize from the corner.',
    'Drag the thin bars between panels to resize them. The × on a tab closes that panel; Window brings it back where it was. The layout is remembered for next time.',
    'Window > Save layout as… keeps the current layout under a name, and the saved layouts are listed there to load again. Window > Reset to the default layout puts everything back. Export layouts to a file copies your layouts to another computer.',
    'The ? at the right of a panel\u2019s tabs opens the part of this page about that panel. The line at the bottom of the window says what the tool in hand does.']],
  viewport:['Viewport',['Split, Top view and 3D view in the toolbar choose which views show. Lines: on / off beside the Perspective label hides splines, outlines and markers in the 3D view. F looks at the selected thing.']],
  outliner:['Outliner',['Everything you have placed is listed by kind. Click an entry to select it, double-click to look at it, and type in the search box to find something by name. edit all beside a group selects every one of that kind so a setting you change is copied to all of them.']],
  details:['Details',['Shows the brush while sculpting or planting, and the settings of the selected road, building, wood, city or marker. Tick Update while dragging sliders to see changes as you drag.']],
  problems:['Problems',['Lists things worth fixing before you export, and checks again a moment after every change: buildings floating above or sunk into the ground after sculpting, buildings under water, roads steeper than vehicles can climb, missing or too-close team spawns, objectives outside the play boundary, a missing map name and, for the SDKs, the content folder. Click a line to go to it; some lines have a button that fixes them. Warnings do not stop an export.']],
  search:['Search and shortcuts',['Press Ctrl+K anywhere to search every command, menu item, setting and help topic. Type a few letters, such as river, export or brush size, then Enter. Recently used commands come first.','Edit > Preferences (Ctrl+,) sets the size of everything, the units for sizes, how often recovery copies are kept, where exports go in the desktop program, and your own keyboard shortcuts.']]};
const sections=()=>['layout','search','viewport','outliner','details','problems',...ORDER].map(k=>[k,ownHelp[k]?ownHelp[k][0]:MODES[k][0]+' mode']);
let helpBuilt=false;
function buildHelp(){
  const nav=make('nav'),body=make('div',{className:'hbody'});
  for(const[k,title]of sections()){
    const sec=make('section',{id:'help-'+k},make('h2',{textContent:title}));
    if(ownHelp[k])sec.append(...ownHelp[k][1].map(para));
    if(!ownHelp[k])sec.append(para(MODES[k][1]+'.'));
    for(const g of HELP[k]||[]){sec.append(make('h3',{textContent:g.title}));for(const n of g.nodes){n.classList.remove('off');sec.append(n)}}
    body.append(sec);
    const a=make('button',{type:'button',textContent:title});a.onclick=()=>show(k);a.dataset.k=k;nav.append(a)}
  nav.append(make('hr'),btn('Controls',()=>{closeHelp();controls()}),btn('User guide',()=>open(S.guide)),btn('Unreal / SDK setup guide',()=>open('setup.html')));
  const shut=btn('Close',()=>closeHelp(),{className:'main'});
  helpPage.append(make('div',{className:'hwin'},make('div',{className:'ptitle'},make('i'),make('span',{textContent:'Help'}),make('span',{className:'space'}),shut),make('div',{className:'hmain'},nav,body)));
  const show=k=>{const t=$('help-'+k);if(t)body.scrollTop=t.offsetTop-body.offsetTop-6;nav.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',b.dataset.k===k))};
  helpPage.show=show;helpBuilt=true}
function openHelp(k){if(!helpBuilt)buildHelp();helpPage.classList.add('on');helpPage.show(k==='mode'?mode:k||mode)}
function closeHelp(){helpPage.classList.remove('on')}
helpPage.onpointerdown=e=>{if(e.target===helpPage)closeHelp()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&helpPage.classList.contains('on')){closeHelp();e.stopImmediatePropagation()}},true);
window.openHelp=openHelp;
if(foliage.types.length)renderPalette();
showMode(toolMode(tool)||'build',false);setTool(tool);heading();relist();
window.studio={showMode,look,choose,get mode(){return mode}};
/* ----- history list and recoverable autosaves ----- */
const listPopup=(title,items,empty)=>{
  sheet.textContent='';
  const list=make('div',{className:'plist'},...(items.length?items.map(([label,fn])=>btn(label,()=>{sheet.classList.remove('on');fn()},{})):[make('p',{textContent:empty||'Nothing here yet.'})]));
  sheet.append(make('div',{},make('div',{className:'ptitle'},make('i'),make('span',{textContent:title})),list,make('div',{className:'row'},btn('Close',()=>sheet.classList.remove('on'),{className:'main'}))));sheet.classList.add('on');
};
const ago=t=>{const s=Math.max(0,Math.round((Date.now()-t)/1000));return s<60?s+' s ago':s<3600?Math.round(s/60)+' min ago':Math.round(s/3600)+' h ago'};
// each undo step remembers which tool was in hand and when, so the list means something
const tagUndo=pushUndo;
pushUndo=function(){tagUndo();const e=undoStack[undoStack.length-1],on=document.querySelector('[data-t].on');if(e&&!e.when){e.when=Date.now();e.what=on?on.textContent.trim():'Edit'}};
function openHistory(){
  // names come from src/history.js (the button or key used) when there, else the tool in hand
  const name=e=>e.plants?'Foliage':(e.label||e.what||'Edit'),when=e=>e.when?'  ·  '+ago(e.when):e.time?'  ·  '+e.time:'';
  const n=undoStack.length,items=undoStack.map((e,i)=>{const back=n-i;return[`${name(e)}${when(e)}  (go back ${back} step${back>1?'s':''})`,()=>busy(()=>{for(let k=0;k<back;k++)undo()})]}).reverse();
  // undone steps sit above, the furthest at the top; clicking one redoes forward to it
  redoStack.slice().reverse().forEach((e,i)=>items.unshift([`↷ ${name(e)}  (redo ${i+1} step${i?'s':''})`,()=>busy(()=>{for(let k=0;k<=i;k++)redo()})]));
  listPopup('History: click a step to go back to before it, or ↷ to redo forward to it',items,'No steps yet. Edit something and it appears here.');
}
window.openHistory=openHistory;
// a copy of the map is kept every few minutes, so a bad change or crash can be wound back further than the last autosave
const plainAutosave=autosave;let lastKeep=0;
const keeps=()=>{try{return JSON.parse(localStorage.getItem('studioKeeps-'+S.key)||'[]')}catch(e){return[]}};
autosave=async function(){
  await plainAutosave();
  if(editing||Date.now()-lastKeep<(+Studio.pref('keepMin')||2)*60000)return;
  lastKeep=Date.now();
  try{
    const all=keeps(),n=all.length?Math.max(...all.map(a=>a.n))+1:1;
    await request((await store('readwrite')).put({blob:projectBlob(),unsaved},'keep'+n));
    all.push({n,t:Date.now(),name:$('pname').value});
    while(all.length>(+Studio.pref('keepCount')||5)){const old=all.shift();await request((await store('readwrite')).delete('keep'+old.n))}
    localStorage.setItem('studioKeeps-'+S.key,JSON.stringify(all));
  }catch(e){}
};
function openRecover(){
  const items=keeps().slice().reverse().map(a=>[`${new Date(a.t).toLocaleString()}  ·  ${a.name||'My terrain'}  (${ago(a.t)})`,async()=>{
    if(!replaceOk())return;
    try{const rec=await request((await store('readonly')).get('keep'+a.n));if(!rec)throw new Error('missing');
      loading=true;try{await openProject(rec.blob)}finally{loading=false}
      unsaved=true;status('Recovered the autosave from '+new Date(a.t).toLocaleTimeString()+'. Save it to keep it.')}
    catch(e){alert('That autosave could not be opened.')}}]);
  listPopup('Recover an earlier autosave',items,'None yet. A copy is kept every few minutes while you work.');
}

/* ----- content browser: terrain projects live in the same library as building pieces, in folders ----- */
const LIB='studioPieceLib',LIBF='studioPieceFolders',lib=()=>{try{return JSON.parse(localStorage.getItem(LIB))||{}}catch(e){return{}}},libFolders=()=>{try{return JSON.parse(localStorage.getItem(LIBF))||[]}catch(e){return[]}};
const assetDB=()=>new Promise((ok,no)=>{const r=indexedDB.open('studioAssets',1);r.onupgradeneeded=()=>r.result.createObjectStore('blobs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const assetPut=async(id,blob)=>{const d=await assetDB();return new Promise((ok,no)=>{const t=d.transaction('blobs','readwrite');t.objectStore('blobs').put(blob,id);t.oncomplete=ok;t.onerror=()=>no(t.error)})};
const assetGet=async id=>{const d=await assetDB();return new Promise((ok,no)=>{const q=d.transaction('blobs').objectStore('blobs').get(id);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})};
const curKey='studioCurAsset-'+S.key;
function assetThumb(){try{let best=null;for(const c of document.querySelectorAll('canvas')){if(!c.width||c.offsetParent===null)continue;if(!best||c.width*c.height>best.width*best.height)best=c}if(!best)return'';const o=document.createElement('canvas');o.width=192;o.height=120;const g=o.getContext('2d');g.fillStyle='#0f1317';g.fillRect(0,0,192,120);const k=Math.min(192/best.width,120/best.height);g.drawImage(best,(192-best.width*k)/2,(120-best.height*k)/2,best.width*k,best.height*k);return o.toDataURL('image/jpeg',.6)}catch(e){return''}}
async function saveToBrowser(asNew){
  const L=lib(),F=libFolders();let id=!asNew&&localStorage.getItem(curKey);const old=id&&L[id];const name0=$('pname').value||'My terrain';
  let name=old?old.name:await askText('Name this terrain in the content browser',name0);if(!name)return;
  let folder=old?old.folder||'':null;
  if(folder===null){const f=await askText('Save in which folder? Leave blank for the top level. Use / for sub-folders, for example Squad/Maps'+(F.length?'\nExisting: '+F.slice(0,12).join(', '):''),'');if(f===null)return;folder=f.split('/').map(x=>x.trim()).filter(Boolean).join('/')}
  try{const blob=projectBlob();id=old?id:'t'+Date.now().toString(36);await assetPut(id,blob);
    const L2=lib();L2[id]={id,name,kind:'terrain',folder,edition:S.key,thumb:assetThumb(),ver:((old&&old.ver)||0)+1,date:Date.now(),size:blob.size};localStorage.setItem(LIB,JSON.stringify(L2));
    let acc='';const F2=libFolders();for(const seg of folder.split('/').filter(Boolean)){acc=acc?acc+'/'+seg:seg;if(!F2.includes(acc))F2.push(acc)}localStorage.setItem(LIBF,JSON.stringify(F2));localStorage.setItem(curKey,id);
    status(`Saved "${name}" to the content browser${folder?' in '+folder:''}.`)}
  catch(e){alert('Could not save to the content browser: '+(e&&e.message||e))}}
async function openFromBrowser(id){try{const blob=await assetGet(id);if(!blob)throw new Error('missing');loading=true;try{await openProject(blob)}finally{loading=false}localStorage.setItem(curKey,id);unsaved=false;status('Opened "'+(lib()[id]||{}).name+'" from the content browser.')}catch(e){alert('That terrain could not be opened from the content browser.')}}
Studio.content.openTerrain=id=>{const a=lib()[id];if(a&&a.edition&&a.edition!==S.key)return Studio.say('That terrain was saved by another game edition. Open it from that edition.');if(!replaceOk())return;openFromBrowser(id)};
function openBrowserList(){const L=Object.values(lib()).filter(a=>a.kind==='terrain'&&a.edition===S.key).sort((a,b)=>(a.folder||'').localeCompare(b.folder||'')||a.name.localeCompare(b.name));
  listPopup('Content browser · terrains',L.map(a=>[`${a.folder?a.folder+'  /  ':''}${a.name}   ·   ${ago(a.date)}   ·   ${(a.size/1048576).toFixed(1)} MB`,()=>{if(!replaceOk())return;openFromBrowser(a.id)}]),'No terrains saved for this game yet. Use File > Save to content browser.')}
// heightmaps, colour maps and map presets go in the same library as terrains, so everything can be kept, sorted into folders and reused
function captureDownload(trigger){return new Promise(ok=>{const real=download;const t=setTimeout(()=>{download=real;ok(null)},20000);download=(b,n)=>{download=real;clearTimeout(t);ok({blob:b,name:n})};try{trigger()}catch(e){download=real;clearTimeout(t);ok(null)}})}
async function blobThumb(blob){try{const bm=await createImageBitmap(blob),o=document.createElement('canvas');o.width=192;o.height=120;const g=o.getContext('2d');g.fillStyle='#0f1317';g.fillRect(0,0,192,120);const k=Math.min(192/bm.width,120/bm.height);g.drawImage(bm,(192-bm.width*k)/2,(120-bm.height*k)/2,bm.width*k,bm.height*k);return o.toDataURL('image/jpeg',.7)}catch(e){return''}}
function presetBlob(){const meta={app:'studio-map-preset',v:1,paint,foliage};for(const id of SETTINGS)meta[id]=$(id).value;for(const id of CHECKS)meta[id]=$(id).checked;return new Blob([JSON.stringify(meta)],{type:'application/json'})}

// Create terrain: a window for the size, resolution, height and starting shape, then a fresh map
function createTerrain(){
  if(!replaceOk())return;
  const row=(label,ctl,note)=>make('label',{className:'ct-row'},make('span',{textContent:label}),ctl,note?make('small',{textContent:note}):null);
  const sel=(opts,val)=>{const e=make('select');for(const[v,t]of opts)e.add(new Option(t,v));e.value=val;return e};
  const num=(v,min,max,step)=>make('input',{type:'number',value:v,min,max,step});
  const name=make('input',{type:'text',value:'My terrain'});
  const size=num(2000,100,16000,100),res=sel([[256,'256 × 256 (very fast)'],[512,'512 × 512 (fast)'],[1024,'1024 × 1024'],[2048,'2048 × 2048 (fine, slower)'],[4096,'4096 × 4096 (very fine, heavy)']],1024);
  const maxh=num(200,20,9000,10),water=make('input',{type:'range',min:0,max:1,step:.01,value:0}),base=make('input',{type:'range',min:0,max:1,step:.01,value:.3});
  const pre=make('select');for(const o of $('preset').options)pre.add(new Option(o.textContent,o.value));pre.value='flat';
  const seed=num(+$('seed').value||1944,0,999999,1),scale=num(+$('scale').value,1,10,.5),amp=make('input',{type:'range',min:.05,max:1,step:.05,value:+$('amp').value}),rough=make('input',{type:'range',min:.25,max:.65,step:.01,value:+$('rough').value});
  const info=make('p',{className:'ct-info'}),show=()=>{const m=+size.value||0,n=+res.value;info.textContent=`${m} × ${m} m, ${n} × ${n} points: one point every ${(m/(n-1)).toFixed(2)} m. Highest ground ${+maxh.value} m.`;
    const flat=pre.value==='flat';for(const e of[seed,scale,amp,rough])e.closest('label').style.display=flat?'none':'';base.closest('label').style.display=flat?'':'none'};
  const body=make('div',{className:'ct'},row('Name',name),row('Map size (metres)',size,'Each side. Unreal landscapes are usually 1 km to 8 km.'),row('Resolution',res,'More points means finer sculpting but slower editing and bigger exports.'),
    row('Highest ground (metres)',maxh,'The height of pure white in a heightmap.'),row('Start as',pre),row('Flat ground height',base),row('Seed',seed),row('Feature count',scale),row('Relief',amp),row('Roughness',rough),row('Water level',water,'0 is no water.'),info);
  for(const e of body.querySelectorAll('input,select'))e.addEventListener('input',show);show();
  const css=document.getElementById('ctCss')||document.head.appendChild(make('style',{id:'ctCss',textContent:'.ct{display:grid;gap:8px;min-width:340px}.ct-row{display:grid;grid-template-columns:150px 1fr;gap:2px 10px;align-items:center}.ct-row small{grid-column:2;opacity:.65}.ct-row input[type=text],.ct-row input[type=number],.ct-row select{width:100%}.ct-info{margin:4px 0 0;opacity:.8}'}));
  Studio.modal('Create terrain',body,[['Cancel',null],['Create',()=>{
    const m=Math.round(+size.value),n=+res.value;if(!(m>=100)){alert('Choose a map size of at least 100 m.');return false}
    if(![...$('mapSize').options].some(o=>+o.value===m))$('mapSize').add(new Option(`${m} × ${m} m`,m));
    if(![...$('detail').options].some(o=>+o.value===n))$('detail').add(new Option(String(n),n));
    $('mapSize').value=m;$('maxH').value=Math.max(20,+maxh.value||200);$('water').value=water.value;$('preset').value=pre.value;$('seed').value=seed.value;$('scale').value=scale.value;$('amp').value=amp.value;$('rough').value=rough.value;$('target').value=base.value;$('detail').value=n;
    unsaved=false;
    if(N!==n)allocate(n);
    $('newProj').onclick();$('pname').value=name.value||'My terrain';labels();return true},true]],{sticky:true})}

async function saveMapAsset(kind){
  const label={heightmap:'heightmap',albedo:'colour map',preset:'map preset'}[kind],F=Studio.content.folderNames?Studio.content.folderNames(kind):[];
  const name=await askText(`Name this ${label} in the content browser`,($('pname').value||'My terrain')+({heightmap:' heightmap',albedo:' colour map',preset:' preset'}[kind]));if(!name)return;
  const f=await askText('Save in which folder? Leave blank for the top level. Use / for sub-folders.'+(F.length?'\nExisting: '+F.slice(0,12).join(', '):''),'');if(f===null)return;const folder=f.split('/').map(x=>x.trim()).filter(Boolean).join('/');
  let blob,thumb='';
  if(kind==='preset'){blob=presetBlob();thumb=assetThumb()}
  else{const got=await captureDownload(()=>($(kind==='heightmap'?'ueHeight':'colorMap')||$('export')).onclick());if(!got)return alert('The picture could not be made. Try a smaller PNG size.');blob=got.blob;thumb=await blobThumb(blob)}
  try{await Studio.content.saveAsset({kind,name,folder,blob,thumb,edition:S.key});status(`Saved the ${label} "${name}" to the content browser${folder?' in '+folder:''}.`)}
  catch(e){alert('Could not save to the content browser: '+(e&&e.message||e))}}
Studio.content.saveMap=saveMapAsset;Studio.content.createTerrain=createTerrain;
Studio.content.openAsset=async e=>{
  if(e.kind==='albedo')return Studio.say('A colour map is kept for exporting and sharing. Right-click it and choose Save to a file.');
  if(e.edition&&e.edition!==S.key&&e.kind==='preset')return Studio.say('That preset was saved by another game edition.');
  const b=await Studio.content.getBlob(e.id);if(!b)return Studio.say('That file is no longer stored.');
  if(e.kind==='heightmap'){if(!replaceOk())return;try{await openFileHere(new File([b],e.name+'.png',{type:'image/png'}));status(`Used the heightmap "${e.name}".`)}catch(x){alert('That heightmap could not be opened.')}return}
  if(e.kind==='preset'){if(!confirm('Apply this preset? It changes the generator settings, paint and plants. Heights and roads stay. Undo reverses it.'))return;
    try{const meta=JSON.parse(await b.text());if(meta.app!=='studio-map-preset')throw 0;pushUndo();for(const id of SETTINGS)if(meta[id]!==undefined)$(id).value=meta[id];for(const id of CHECKS)if(meta[id]!==undefined)$(id).checked=meta[id];
      paint=meta.paint||defaultPaint();foliage=meta.foliage||{types:defaultTypes(),plants:[]};prepareMaterials();buildPanel();rebuildBuckets();plantVersion++;buildFoliage();labels();refresh();status(`Applied the preset "${e.name}".`)}
    catch(x){alert('That preset could not be applied.')}}};
addEventListener('load',()=>setTimeout(async()=>{const id=localStorage.getItem('studioOpenAsset');if(!id)return;const a=lib()[id];if(a&&a.kind==='terrain'&&a.edition===S.key){localStorage.removeItem('studioOpenAsset');await openFromBrowser(id)}},1600));
// a map opened from the Building Maker while this tool is already open in another tab
addEventListener('storage',e=>{if(e.key!=='studioOpenAsset'||!e.newValue)return;const a=lib()[e.newValue];if(a&&a.kind==='terrain'&&a.edition===S.key){localStorage.removeItem('studioOpenAsset');openFromBrowser(e.newValue)}});

/* ===== Studio kit: Problems, recent projects, desktop files, templates, the guided export, search ===== */
const desk=Studio.desk,EXT=S.key==='er2'?'er2terrain':'ohdterrain';
let deskPath=null,openingPath=null;
$('pname').addEventListener('input',()=>{deskPath=null});
const isProject=name=>/\.(er2|ohd)terrain$/i.test(name||'');
// a project saved or opened goes on the start screen's recent list, with a small picture of the map
function rememberProject(path,name,blob){
  try{Studio.recent.add({page:S.key,kind:'terrain',label:S.label,name:$('pname').value||'My terrain',file:name,path:path||'',thumb:assetThumb()},path&&desk?null:(blob||projectBlob()))}catch(e){console.error(e)}}
function recentItems(){
  const list=Studio.recent.list().filter(e=>e.page===S.key).slice(0,6);if(!list.length)return[];
  return[{head:'Recent'},...list.map(e=>[e.name+(e.file?'  ·  '+e.file:''),()=>openRecentHere(e.id),'',null,(e.path||'Kept in the program')+' · '+ago(e.when),'clock'])]}
async function openRecentHere(id){try{const r=await Studio.recent.load(id);await openFileHere(r.file,r.path)}catch(e){alert(e.message||String(e))}}
async function openFileHere(file,path){
  if(isProject(file.name)&&!replaceOk())return false;
  openingPath=path||null;
  try{return await loadFile(file)}finally{openingPath=null}}
const plainLoadFile=loadFile;
loadFile=async function(f){
  const path=openingPath,ok=await plainLoadFile(f);
  if(ok&&isProject(f.name)){handle=null;deskPath=path;setTimeout(()=>rememberProject(path,f.name,path&&desk?null:f),400)}
  return ok};
if(desk&&desk.saveFile){
  // the desktop program saves straight to the file on disk, so Save writes the same file again and the path is remembered
  save=async function(asNew){
    const blob=projectBlob(),r=await desk.saveFile({path:asNew?null:deskPath,name:fileName()+'.'+EXT,data:await blob.arrayBuffer(),filters:[{name:'Terrain project',extensions:[EXT]}]});
    if(!r)return;deskPath=r.path;handle=null;saved(`Saved ${r.name}.`);rememberProject(r.path,r.name)};
  $('loadBtn').onclick=async()=>{
    if(!replaceOk())return;
    const r=await desk.openFile({filters:[{name:'Terrain project or height image',extensions:['er2terrain','ohdterrain','png','jpg','jpeg']}]});
    if(r){openingPath=r.path;try{await loadFile(new File([r.data],r.name))}finally{openingPath=null}}};
}else{
  const plainSave=save;
  save=async function(asNew){await plainSave(asNew);if(!unsaved)rememberProject('',(handle&&handle.name)||fileName()+'.'+EXT)}}

/* ----- the Problems panel: what to fix before exporting ----- */
function terrainProblems(){
  const out=[],m=mapM(),mh=maxH(),wl=+$('water').value*mh,at=(x,y)=>heightAtM(x,y)*mh;
  const pick=(type,o)=>()=>{choose(type,o);look()};
  const air=[],sunk=[],wet=[];
  for(const b of features.buildings){
    const z=(b.z??heightAtM(b.u*m,b.v*m))*mh;let lo=1e9,hi=-1e9;
    for(const[x,y]of corners(b)){const g=at(x,y);if(g<lo)lo=g;if(g>hi)hi=g}
    if(z-lo>3)air.push([b,z-lo]);else if(hi-z>3)sunk.push([b,hi-z]);
    if(wl>0&&z<wl-.5)wet.push([b,wl-z])}
  const worst=list=>list.sort((a,b)=>b[1]-a[1])[0];
  if(air.length){const[b,d]=worst(air);out.push({level:'warn',text:air.length===1?`A building stands ${Studio.len(d)} above the ground at one corner. Click to go to it, then Regenerate or move it so it settles.`:`${air.length} buildings stand more than ${Studio.len(3,0)} above the ground at a corner (the worst ${Studio.len(d)}). Click to go to the worst one.`,go:pick('buildings',b)})}
  if(sunk.length){const[b,d]=worst(sunk);out.push({level:'warn',text:sunk.length===1?`A building is sunk ${Studio.len(d)} into the ground at one corner.`:`${sunk.length} buildings are sunk more than ${Studio.len(3,0)} into the ground at a corner (the worst ${Studio.len(d)}).`,go:pick('buildings',b)})}
  if(wet.length){const[b]=worst(wet);out.push({level:'warn',text:`${wet.length} building${wet.length>1?'s are':' is'} below the water level.`,go:pick('buildings',b)})}
  const steep=[];
  for(const p of features.paths){
    if(!['road','track'].includes(p.kind)||p.pts.length<2||(typeof isDug==='function'&&isDug(p)))continue;
    const line=spline(p.pts,10);let g=0;
    for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<4)continue;g=Math.max(g,Math.abs(at(b[0],b[1])-at(a[0],a[1]))/d)}
    if(g>.2)steep.push([p,g])}
  steep.sort((a,b)=>b[1]-a[1]).slice(0,3).forEach(([p,g])=>out.push({level:'warn',text:`${PATHS[p.kind].label} with a ${Math.round(g*100)}% slope, steeper than most vehicles can climb. Tick Shape the terrain on it, or lower the hill.`,go:pick('paths',p)}));
  if(steep.length>3)out.push({level:'warn',text:`${steep.length-3} more steep roads or tracks.`});
  const marks=features.markers,team=n=>marks.filter(k=>k.kind==='spawn'+n);
  if(marks.length&&S.key!=='er2')for(const n of[1,2])if(!team(n).length)out.push({level:'warn',text:`There is no Team ${n} spawn yet. Planning > Spawns / objectives places one.`,go:()=>setTool('fmark')});
  for(const a of team(1))for(const b of team(2)){const d=Math.hypot(a.u-b.u,a.v-b.v)*m;if(d<250)out.push({level:'warn',text:`The team spawns are only ${Studio.len(d,0)} apart.`,go:pick('markers',a)})}
  for(const k of marks){if(k.u<0||k.u>1||k.v<0||k.v>1)out.push({level:'error',text:`${k.name||MARKS[k.kind].label} is outside the map.`,go:pick('markers',k)});else if(wl>0&&at(k.u*m,k.v*m)<wl)out.push({level:'warn',text:`${k.name||MARKS[k.kind].label} is under water.`,go:pick('markers',k)})}
  if(features.areas.length){const polys=features.areas.map(a=>a.pts.map(q=>[q[0]*m,q[1]*m]));
    for(const k of marks)if(k.kind!=='point'&&!polys.some(P=>inPoly([k.u*m,k.v*m],P)))out.push({level:'warn',text:`${k.name||MARKS[k.kind].label} is outside the play boundary.`,go:pick('markers',k)})}
  const np=foliage.plants.length;if(np>250000)out.push({level:'warn',text:`${np.toLocaleString()} painted plants: exports and the engine will be slow. Lower the density or erase some.`,go:()=>showMode('foliage',true)});
  if(/^(ohd|squad)$/.test(S.key)&&typeof contentFolder==='function'&&contentFolder()==='/Game/TerrainToolBlockout')out.push({level:'info',text:'The Unreal content folder is still the default. For an SDK mod set it to a folder inside your mod, or the files are not packaged.',fix:['Change it',()=>Studio.reveal($('ueFolder'))]});
  const nm=$('pname').value.trim();if(!nm||nm==='My terrain')out.push({level:'info',text:'The map has no name of its own yet, so exports are called '+fileName()+'.',fix:['Name it',()=>Studio.reveal($('pname'))]});
  if(unsaved&&hasFeatures())out.push({level:'info',text:'Changes are kept in the program but not yet saved to a file.',fix:['Save',()=>save(false)]});
  const rank={error:0,warn:1,info:2};return out.sort((a,b)=>rank[a.level]-rank[b.level])}
for(const id of['water','maxH','mapSize','pname','ueFolder'])if($(id))$(id).addEventListener('change',()=>probs.soon(600));
setTimeout(()=>probs.run(),2500);

/* ----- progress with Cancel for exports ----- */
// the export runs as before; Cancel stops the packing and nothing is saved
let exporting=null;
const guarded=(title,run)=>Studio.task(title,async j=>{
  const real=window.download,was=exporting;exporting=j;window.download=(...a)=>{if(!j.cancelled)real(...a)};
  try{await run();j.check()}finally{window.download=real;exporting=was}});
if(typeof slow==='function'){const plainSlow=slow;slow=work=>guarded('Exporting…',()=>plainSlow(work))}
const plainEngine=engineExport;engineExport=(work,name)=>guarded('Exporting '+name+'…',()=>plainEngine(work,name));
// an export stopped with Cancel is not reported as failed
const plainAlert=window.alert;window.alert=function(m){if(exporting&&exporting.cancelled&&/^Export failed/.test(String(m)))return;return plainAlert.call(window,m)};

/* ----- preset maps as templates from the start screen ----- */
async function useTemplate(key){
  if(typeof SCENARIOS==='undefined'||!SCENARIOS[key])return;
  if(!replaceOk())return;
  handle=null;deskPath=null;$('pname').value=SCENARIOS[key].label;heading();
  $('seed').value=1+Math.floor(Math.random()*99999);$('scenario').value=key;
  busy(()=>{buildScenario(key);undoStack=[];touch();relist()});
  toastMsg('Made a new map from the '+SCENARIOS[key].label+' preset. Save it to keep it as a file.')}

/* ----- Export to your game: checks, export, then the import steps ----- */
function exportWizard(){
  close();const T=[];
  if(S.key==='er2')T.push(['er2','Easy Red 2','The in-game map editor: the heightmap, plus pictures to plan with.','map']);
  if(S.key==='ohd')T.push(['ohd','Harsh Doorstop SDK','Unreal 4.25 with the OHD mod kit: landscape, layers, plants and block-outs.','cube']);
  if(S.key==='squad')T.push(['squad','Squad SDK','The Squad SDK: landscape, layers, plants and block-outs.','cube']);
  if($('uePack'))T.push(['ue5','Unreal Engine 5','Any UE5 project.','cube'],['ue4','Unreal Engine 4','Any UE 4.25 to 4.27 project.','cube']);
  const memo=Studio.store.get('studioWizard:'+S.key,{});
  const data={target:T.some(t=>t[0]===memo.target)?memo.target:T[0][0],files:[],done:memo.done||{}};
  const unreal=()=>data.target!=='er2',sdk=()=>/^(ohd|squad)$/.test(data.target),tname=()=>T.find(t=>t[0]===data.target)[1];
  const keep=()=>Studio.store.set('studioWizard:'+S.key,{target:data.target,done:data.done});
  const P=(t,cls)=>make('p',{textContent:t,className:cls||''});
  const OUTS=()=>unreal()?[['uePack','Landscape pack (heightmap, colours, paint layers, plants, notes)',true],['fue','Paste file for buildings, walls and block-out plants',pieces().length>0],['fkit','Unreal kit (shared building meshes you can swap later)',false]]
    :[['exportGame','Heightmap for the ER2 editor',true],['png16','16-bit PNG for ER2 (experimental, more height steps)',false],['ovSave','Overview map with grid squares (to plan by)',hasFeatures()],['colorMap','Albedo colour picture',false]];
  const picked=new Set();
  Studio.wizard('Export to '+GAME,[
    {title:'Where it goes',draw(box){
      box.append(make('h3',{textContent:'Where is this map going?'}),P('Pick the game or engine. The next steps check the map for it, export the right files, then list the import steps.'));
      const grid=make('div',{className:'st-wz-choice'});
      for(const[k,label,desc,ic]of T){const l=make('label',{className:k===data.target?'on':''}),r=make('input',{type:'radio',name:'wzT',checked:k===data.target});
        r.onchange=()=>{data.target=k;keep();grid.querySelectorAll('label').forEach(x=>x.classList.toggle('on',x===l))};
        const i=Studio.iconNode(ic);l.append(r,make('div',{},make('b',{textContent:label}),make('small',{textContent:desc})),i);grid.append(l)}
      box.append(grid)}},
    {title:'Check',async draw(box,wiz){
      box.append(make('h3',{textContent:'Checking the map for '+tname()}));const list=make('div');box.append(list);
      const row=(level,text,fix)=>{const r=make('div',{className:'st-wz-check '+level});r.append(Studio.iconNode(level==='ok'?'check':level),make('span',{className:'t',textContent:text}));
        if(fix){const b=make('button',{type:'button',textContent:fix[0]});b.onclick=()=>fix[1]();r.append(b)}list.append(r)};
      const nm=$('pname').value.trim();
      if(!nm||nm==='My terrain')row('warn','The map has no name of its own, so the files will be called '+fileName()+'.',['Name it',()=>{wiz.w.close();Studio.reveal($('pname'))}]);else row('ok','Map name: '+nm+'. Files start with '+fileName()+'.');
      if(unreal()){const R=exportSize(),mpp=mapM()/(R-1);row(Math.abs(mpp-1)<.03?'ok':'info',`Landscape ${R} × ${R} pixels for a ${mapM()} m map (${mpp.toFixed(2)} m per pixel). import_settings.txt carries the scale.`);
        const cf=typeof contentFolder==='function'?contentFolder():'';
        if(sdk()&&cf==='/Game/TerrainToolBlockout')row('warn','The Unreal content folder is the default ('+cf+'). For an SDK mod it must be inside your mod’s folder, or the files are not packaged.',['Change it',()=>{wiz.w.close();Studio.reveal($('ueFolder'))}]);else if(cf)row('ok','Unreal content folder: '+cf);
        if(desk&&desk.pluginInfo){let pi={};try{pi=await desk.pluginInfo()||{}}catch(e){}
          if(pi.python||pi.native)row('ok','Unreal plugin installed'+(pi.python?' in '+pi.python:'')+(pi.native?' (native plugin built for '+pi.native+')':'')+'.');
          else row('warn','The Unreal plugin is not installed yet. It brings in the colours, paint layers and plants for you.',['Install…',()=>desk.installPlugin()])}
        else row('info','The Unreal plugin is installed from the desktop program (Studio > Install Unreal plugin). It brings in the colours, paint layers and plants.')}
      else row('info','Importing into Easy Red 2 has not been checked in the game yet. Buildings, walls and plants cannot go into its map editor: only the ground does.');
      probs.run();const pl=probs.list.filter(p=>p.level!=='info');
      if(pl.length)row(pl.some(p=>p.level==='error')?'error':'warn',`${pl.length} thing${pl.length>1?'s':''} in the Problems panel: ${pl.slice(0,2).map(p=>p.text).join(' ')}`,['Show them',()=>{wiz.w.close();dock.show('problems')}]);else row('ok','No problems found in the map.');
      const np=foliage.plants.length;if(unreal()&&np)row('ok',np.toLocaleString()+' painted plants'+(data.target==='ohd'?'. In Unreal 4.25 real Foliage-tool plants need the native plugin; without it they come in as one instanced actor per plant type.':'.'));
      if(unsaved)row('info','The map is not saved to a file yet. Save it too, so you can change it later.',['Save',()=>save(false)])}},
    {title:'Export',next:'Export',draw(box){
      box.append(make('h3',{textContent:'What to export'}),P(desk&&Studio.pref('exportDir')&&!Studio.pref('exportAsk')?'The files go into '+Studio.pref('exportDir')+'.':'You choose where each file goes, or it goes to your Downloads folder.'));
      picked.clear();for(const[id,label,on]of OUTS()){if(!$(id))continue;const c=make('input',{type:'checkbox',checked:on});if(on)picked.add(id);c.onchange=()=>c.checked?picked.add(id):picked.delete(id);
        box.append(make('label',{className:'st-wz-check info',style:'cursor:pointer'},c,make('span',{className:'t',textContent:label})))}
      if(data.files.length)box.append(P('Exported last time: '+data.files.map(f=>f.name).join(', ')))},
      async go(wiz){
        if(!picked.size){toastMsg('Tick at least one thing to export.');return false}
        data.files=[];const ids=[...picked],stage=wiz.w.body.querySelector('.st-wz-body');const line=P('','');stage.append(line);
        for(let i=0;i<ids.length;i++){line.textContent=`Making ${i+1} of ${ids.length}…`;const got=await catchExport(ids[i]);
          for(const f of got)data.files.push({name:f.name,size:f.blob.size,blob:f.blob})}
        if(!data.files.length){toastMsg('Nothing was made: see the message it gave.');return false}
        data.files.forEach((f,k)=>setTimeout(()=>window.download(f.blob,f.name),k*400));return true}},
    {title:'Import into '+(T.length>1?'the game':GAME),next:'Done',draw(box){
      const names=data.files.map(f=>`${f.name}  (${sizeText(f.size)})`).join('\n');
      box.append(make('h3',{textContent:'Saved. Now in '+tname()+':'}));if(names)box.append(make('div',{className:'st-wz-files',textContent:names}));
      const zipName=(data.files.find(f=>/\.zip$/.test(f.name))||{}).name||'the landscape pack zip',paste=(data.files.find(f=>/paste/i.test(f.name))||{}).name,kit=data.files.find(f=>/kit/i.test(f.name));
      const R=exportSize(),half=Math.round(mapM()*50),steps=[];
      if(unreal()){
        steps.push(['Install the Unreal plugin (once)','In this program use Studio > Install Unreal plugin… and choose your '+(sdk()?'SDK':'engine or project')+' folder. In Unreal, Edit > Plugins: tick <b>Terrain Tool Studio</b> and <b>Python Editor Script Plugin</b>, then restart.',desk&&desk.installPlugin?['Install now',()=>desk.installPlugin()]:null]);
        steps.push(['Unzip the pack','Unzip <code>'+zipName+'</code> somewhere easy, such as your Desktop. Keep the files together.']);
        if(sdk())steps.push(['Make your content folder','In the Content Browser make the folder <code>'+(typeof contentFolder==='function'?contentFolder():'/Game/YourMod')+'</code> inside your mod, if it is not there yet.']);
        steps.push(['Import the landscape','Landscape mode (Shift+2) > New Landscape > Import from File, and pick <code>heightmap_'+R+'.r16</code>. Type in the numbers from <code>import_settings.txt</code> (Scale X and Y 100, Scale Z, section size and components), then press Import.']);
        steps.push(['Put it in place','Select the landscape and set Details > Transform > Location X and Y to <code>-'+half+'</code>, so its corner sits at 0 and everything lines up.']);
        steps.push(['Show the colours','Click the Terrain Tool toolbar button > Landscape layers, Browse to <code>albedo.png</code> and press Show albedo on landscape. Without the native plugin use the Terrain Tool menu > Paint the landscape from an export.']);
        steps.push(['Paint the material layers','On the same tab pick your landscape material, check which material layer each colour paints, then press Paint with the material layers (needs the native plugin).']);
        if(foliage.plants.length||allPlants().length)steps.push(['Place the plants','Terrain Tool window > Foliage tab > choose <code>foliage_instances.json</code>, pick a mesh for each plant type or leave the block-out, then press Accept.'+(data.target==='ohd'?' In 4.25 without the native plugin, plants arrive as one instanced actor per type.':'')]);
        if(paste)steps.push(['Place buildings and walls','Open <code>'+paste+'</code> in Notepad, select all and copy, click in the Unreal viewport and press Ctrl+V.']);
        else if(kit)steps.push(['Place buildings and walls','Unzip <code>'+kit.name+'</code>, import the FBX files in its Meshes folder into the content folder its READ ME names, then paste its paste_ files into the viewport.']);
        steps.push(['Save','File > Save All.']);
      }else{
        steps.push(['Start a map of the same size','Open the Easy Red 2 map editor and start a new map of '+mapM()+' m.']);
        steps.push(['Load the heightmap','Use the editor’s heightmap import and pick <code>'+((data.files.find(f=>/\.png$/.test(f.name))||{}).name||'the heightmap PNG')+'</code>. The file name records the map size, pixels and white height.']);
        steps.push(['Set the height','If the editor asks for a height scale, use the white height in the file name.']);
        steps.push(['Place the rest by hand','Buildings, walls and plants do not go into the in-game editor: use the overview map as your guide.']);
      }
      const done=data.done[data.target]||[],ol=make('ol',{className:'st-wz-steplist'});
      steps.forEach(([title,html,act],i)=>{const li=make('li',{className:done.includes(i)?'done':''}),t=make('div',{className:'t'});t.innerHTML='<b>'+title+'.</b> '+html;
        const c=make('input',{type:'checkbox',checked:done.includes(i)});c.onchange=()=>{const d=new Set(data.done[data.target]||[]);c.checked?d.add(i):d.delete(i);data.done[data.target]=[...d];keep();li.classList.toggle('done',c.checked)};
        li.append(t);if(act){const b=make('button',{type:'button',textContent:act[0]});b.onclick=act[1];li.append(b)}li.append(make('label',{},c,'Done'));ol.append(li)});
      box.append(ol,make('p',{className:'st-pf-note',textContent:'Your ticks are kept, so you can close this and come back with Export > Export to '+GAME+'. The Unreal / SDK setup guide (Help menu) has the details and a troubleshooting table.'}))}}])}

/* ----- search (Ctrl+K), icons, and the link to the start screen and tabs ----- */
const where=t=>{const pg=t.closest('.page');const cat=t.closest('details.cat');const c=cat?cat.querySelector('summary').textContent.trim():'';
  if(pg){const k=ORDER.find(k=>pages[k]===pg);return MODES[k][0]+(c?' › '+c:'')}
  if(t.closest('#details'))return'Details'+(c?' › '+c:'');return''};
Studio.decorate({'#newProj':'plus','#loadBtn':'open','#saveAs':'save','#rand':'dice','#scenGo':'wand','#yardAdd':'check','#fclearAll':'trash','#fue':'export','#fcsv':'list','#biomeGo':'paint','#biomeUndo':'undo','#biomeSave':'save','#biomeUpdate':'refresh','#biomeDelete':'trash','#biomeExport':'export','#biomeImport':'import','#addRule':'plus','#resetRules':'refresh','#brushReset':'refresh','#addType':'plus','#resetTypes':'refresh','#grow':'eye','#tidy':'hammer','#clearPlants':'trash','#layerDefaults':'wand','#layerNone':'clear','#t3d':'export','#csv':'list','#cmpSet':'keep','#cmpShow':'eye','#cmpForget':'trash','#ueHeight':'heightmap','#colorMap':'paint','#ueCopy':'file','#ovSave':'map','#exportGame':'heightmap','#png16':'heightmap','#export':'heightmap','#layerMap':'layers','#funity':'export','#fobj':'export','#fkit':'export','#uePack':'export','#raw':'heightmap'},modePanel);
Studio.init({page:S.key,busy:$('busy'),sheet:()=>[['Mouse and keys',CONTROLS]],
  title:()=>($('pname').value||'Untitled')+' · '+GAME,dirty:()=>unsaved,
  controls:()=>[modePanel,details],where,opens:p=>p===brushBox||p===plantBox,
  reveal:t=>{const pg=t.closest('.page');
    if(t.closest('#brushBox')&&brushBox.classList.contains('off'))showMode('sculpt',true);
    else if(t.closest('#plantBox')&&plantBox.classList.contains('off'))showMode('foliage',true);
    if(pg){const k=ORDER.find(k=>pages[k]===pg);if(k&&k!==mode)showMode(k,false);dock.show('modes')}
    else if(t.closest('#details'))dock.show('details')},
  help:()=>sections().map(([k,t])=>[k,'Help: '+t,()=>openHelp(k)]),
  openFile:openFileHere,template:useTemplate,
  beforeClose:async()=>{try{await autosave()}catch(e){}},
  save:()=>save(false),saveAs:()=>save(true),open:()=>$('loadBtn').click(),wizard:exportWizard,undo:()=>undo(),redo:()=>redo(),shown:()=>schedule(),
  commands:[...ORDER.map((k,i)=>({id:'mode:'+k,label:MODES[k][0]+' mode',group:'Modes',keys:'Shift+'+(i+1),svg:svg(k),run:()=>showMode(k,true)})),
    ...[...frame.querySelectorAll('button[data-t]')].filter((b,i,a)=>a.findIndex(x=>x.dataset.t===b.dataset.t)===i).map(b=>({id:'tool:'+b.dataset.t,label:TITLE[b.dataset.t]||b.textContent.trim(),group:'Tools · '+(MODES[toolMode(b.dataset.t)]||['Build'])[0],svg:svg(b.dataset.t),desc:hints[b.dataset.t]||'',run:()=>setTool(b.dataset.t)})),
    {id:'wizard',label:'Export to '+GAME+' (guided)',group:'Export',icon:'wand',run:exportWizard},
    {id:'problems',label:'Show the Problems panel',group:'Window',icon:'warn',run:()=>{dock.show('problems');probs.run()}}]});
setTimeout(()=>Studio.tour(TOUR,'terrain'),1500);
})();
