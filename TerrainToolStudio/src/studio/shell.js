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
  fbase:'M3 20V8l9-4 9 4v12zM8 20v-7h8v7M3 8h18',fmark:'M6 21V3M6 4h12l-3 4 3 4H6',fbound:'M4 7l8-4 9 6-4 11H6z',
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
const options=[lineOf('yardAllKind'),lineOf('yardAdd'),lineOf('ftie'),lineOf('fclear'),lineOf('fkeep'),$('ftotal')];
const fileRow=lineOf('fobj')||lineOf('fue')||lineOf('fcsv');
const plantGrid=foliageNodes.find(e=>e.matches('[data-tools]')),plantHelp=plantGrid.nextElementSibling;
const [hBrushSet,hLayers,hPlantOut]=heads(foliageNodes);
const brushSet=[lineOf('pfade'),lineOf('pspace'),lineOf('psize'),lineOf('pvary'),lineOf('pback'),lineOf('brushReset')];
const paintBrush=[lineOf('pden'),$('pdenNote'),lineOf('eden')];
const typeNodes=[$('types'),lineOf('addType'),lineOf('obey'),lineOf('eraseSel'),lineOf('clumps'),lineOf('fill'),lineOf('tidy'),$('plantTotal'),$('plantNote')];
const plantShow=[lineOf('showPlants'),lineOf('plantScale'),lineOf('showFig'),lineOf('figMul'),lineOf('figPlace')];
const layerNodes=after(hLayers),plantOut=after(hPlantOut);
const statusLine=$('status'),project=body('Project').filter(e=>e!==statusLine),mapNodes=body('Map'),viewNodes=body('View'),smooth=body('Auto smooth'),land=body('Auto landscape'),whole=body('Whole map'),texture=body('Auto texture painting');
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
  sculpt:['Landscape','Shape the ground',[cat('Sculpt brushes',[brushGrid]),cat('Stamps (click once)',[stampGrid]),cat('Lines (drag a path)',[lineGrid]),cat('Generate a landscape',land),cat('Auto smooth',smooth),cat('Whole map',whole,false)]],
  paint:['Textures','Textures paint themselves by slope and height',[cat('Auto texture painting',texture)]],
  foliage:['Foliage','Trees, bushes and grass',[cat('Foliage brush',[plantGrid,plantHelp]),cat('What the brush paints',[palette]),cat('Plant settings, filters and fill',typeNodes,false),cat('Spawn by texture layer',layerNodes,false)]],
  build:['Build','Roads, villages, cities and more',[cat('Place',[buildGrid]),cat('Build options',options)]],
  planning:['Planning','Spawns, objectives and balance',[cat('Planning tools',[planGrid])]],
  export:['Export','Get your map out of the tool',[cat(exportName,exportNodes),cat('Buildings and engine files',[fileRow,...engine,make('h3',{textContent:'Which one for Unreal?'}),
    ...($('fue')?[make('p',{textContent:'Paste file for Unreal: made of the engine’s own cube. Nothing to import, just copy and paste, but every piece is a separate block.'})]:[]),
    make('p',{textContent:'Unreal kit: shared meshes that are easy to swap. First import the FBX files in its Meshes folder into the content folder above, then paste the paste_ files. Use a different content folder for each map.'})]),cat('Plant files',plantOut),cat('Overview map picture',overview)]]};
const importCard=()=>{const b=btn('',()=>$('importImg').click(),{className:'main importbig'});b.innerHTML=svg('heightmap');b.append(make('span',{textContent:'Import heightmap image…'}));
  return cat('Import a heightmap',[b,make('p',{textContent:'Load a PNG or JPG height image, or drag the file onto the window.'})])};
for(const k of['world','sculpt'])MODES[k][2].unshift(importCard());
const ORDER=Object.keys(MODES);

/* ----- build the frame ----- */
const modeScroll=make('div',{className:'pscroll'}),modeTitle=make('span');
const modePanel=make('section',{id:'modePanel',className:'panel'},modeScroll);
const pages={};
for(const k of ORDER){pages[k]=make('div',{className:'page'},...MODES[k][2]);modeScroll.append(pages[k])}

const help=make('div',{id:'help'},make('strong'),$('hint'));
const nothing=make('p',{className:'empty',textContent:'Pick a tool or select something to see its settings here.'});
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
const LAYOUT={s:'h',k:[{t:['modes'],a:0},{t:['viewport'],a:0},{s:'v',k:[{t:['outliner'],a:0},{t:['details'],a:0}],f:[34,66]}],f:[20,58,22]};
const dock=Dock.create(dockHost,{key:'terrain',main:'viewport',layout:LAYOUT,floatHost:frame,
  panels:[{id:'modes',title:'Landscape',tip:'The tools and settings of the mode chosen in the toolbar',el:modePanel,home:'details',help:'mode'},
    {id:'viewport',title:'Viewport',tip:'The top and perspective views',el:main,closable:false,help:'viewport'},
    {id:'outliner',title:'Outliner',tip:'Everything placed on the map',el:outliner,home:'details',help:'outliner'},
    {id:'details',title:'Details',tip:'The brush, and the settings of what is selected',el:details,home:'outliner',help:'details'}],
  presets:{'wide viewport':{root:{s:'h',k:[{t:['viewport'],a:0},{s:'v',k:[{t:['modes','outliner'],a:0},{t:['details'],a:0}],f:[58,42]}],f:[74,26]}},
    'mirrored':{root:{s:'h',k:[{s:'v',k:[{t:['outliner'],a:0},{t:['details'],a:0}],f:[34,66]},{t:['viewport'],a:0},{t:['modes'],a:0}],f:[22,58,20]}}},
  help:k=>openHelp(k),onResize:()=>schedule()});

const iconButton=(icon,text,fn,title,optional)=>{const b=make('button',{type:'button',title:title||text});b.innerHTML=svg(icon);if(text)b.append(make('span',{textContent:text,className:optional?'opt':''}));b.onclick=fn;return b};
const press=id=>()=>$(id)&&$(id).click();

let mode='sculpt',lastSculpt='raise',lastPlant='plant';
const modeButtons={};
const modes=make('div',{id:'modes'});
ORDER.forEach((k,i)=>{modeButtons[k]=iconButton(k,MODES[k][0],()=>showMode(k,true),`${MODES[k][0]}: ${MODES[k][1]} (Shift+${i+1})`);modes.append(modeButtons[k])});
const viewpick=make('div',{id:'viewpick'},...nav.querySelectorAll('[data-v]'));
nav.remove();

/* ----- menus ----- */
const menu=(title,items,extra='')=>{const drop=make('div',{className:'drop'}),head=make('button',{type:'button',textContent:title}),m=make('div',{className:'menu '+extra},head,drop);
  const fill=()=>{drop.textContent='';let pending=null,shown=0;for(const it of(typeof items==='function'?items():items)){if(!it){if(shown)drop.append(make('hr'));continue}
    if(it.head){pending=make('div',{className:'dhead',textContent:it.head});continue}
    const[text,fn,key,id,desc]=it;if(id&&!$(id))continue;
    if(pending){drop.append(pending);pending=null}shown++;
    const b=make('button',{type:'button',title:desc||''},make('span',{className:'t',textContent:text}),make('kbd',{textContent:key||''}));if(desc)b.append(make('small',{className:'d',textContent:desc}));b.onclick=()=>{close();fn()};drop.append(b)}};
  head.onclick=e=>{e.stopPropagation();const was=m.classList.contains('open');close();if(!was){fill();m.classList.add('open')}};
  head.onpointerenter=()=>{if(document.querySelector('#menubar .menu.open')&&!m.classList.contains('open')&&m.closest('#menubar')){close();fill();m.classList.add('open')}};
  return m};
const close=()=>document.querySelectorAll('.menu.open').forEach(m=>m.classList.remove('open'));
addEventListener('pointerdown',e=>{if(!e.target.closest||!e.target.closest('.menu'))close()},true);
const item=(text,id,key)=>[text,press(id),key,id];
const browser=async()=>{try{await autosave()}catch(e){}unsaved=false;location.href='index.html'};
const maker=async()=>{try{await autosave()}catch(e){}unsaved=false;location.href='maker.html'};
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
const controls=()=>popup('Controls',[['Left click or drag','Use the tool in hand'],['Right click','Finish a line or area, or put the tool away'],['Alt+drag a border or line','Add a new point there and drag it'],['Right drag','Top view: pan. Perspective: rotate'],['Middle or Shift+right drag','Pan the perspective view'],['Mouse wheel','Zoom'],['Esc','Cancel, deselect or put the tool away'],['F','Look at the selected thing'],['Delete','Remove the selected thing'],['Q / E','Turn a building'],['[ and ] or Ctrl+wheel','Smaller or larger brush'],['Shift (held)','Reverse Raise, Lower and stamps'],['Shift+1 to Shift+7','Switch mode'],['Ctrl+S / Ctrl+Shift+S','Save / Save as'],['Ctrl+Z / Ctrl+Y','Undo / Redo']]);
const quick=()=>popup('Quick start',[['1. World','Pick the map size.'],['2. Landscape','Generate a landscape, then sculpt it.'],['3. Textures','Adjust which textures appear on slopes and heights.'],['4. Build','Draw roads, villages, cities, fields and woods.'],['5. Foliage','Pick plants, then drag the foliage brush over the ground.'],['6. Planning','Place spawns and objectives and check the balance.'],['7. Export','Save the files your game or engine needs.'],['Tip','The blue box at the top of Details says what the tool in hand does.']]);
menubar.append(make('span',{className:'logo',innerHTML:svg('logo')}),make('button',{type:'button',className:'homebtn',textContent:'◂ Main menu',title:'Back to the list of tools (your work is saved automatically)',onclick:()=>browser()}),
  menu('File',[item('New map','newProj'),item('Open…','loadBtn'),item('Save','saveProj','Ctrl+S'),item('Save as…','saveAs','Ctrl+Shift+S'),null,item('Import heightmap image…','importImg'),null,['Save to content browser…',()=>saveToBrowser(false)],['Save as new content browser asset…',()=>saveToBrowser(true)],['Open from content browser…',openBrowserList],null,['Recover an earlier autosave…',openRecover],['Building maker…',maker],['Main menu (choose another tool)',browser]]),
  menu('Edit',[['Undo',()=>undo(),'Ctrl+Z'],['Redo',()=>redo(),'Ctrl+Y'],['History…',openHistory],null,['Delete selected',()=>removeSelected(),'Del'],['Regenerate everything…',()=>regenerateAll()],['Look at selected',()=>look(),'F']]),
  menu('View',[['Top and perspective',()=>viewpick.children[0].click()],['Top only',()=>viewpick.children[1].click()],['Perspective only',()=>viewpick.children[2].click()],null,['Reset cameras',press('resetView')],['Grid lines on / off',press('grid')],['Lines in the 3D view on / off',()=>toggle3d()],['Plants on / off',press('showPlants')],null,['Reset the layout',()=>dock.reset()]]),
  menu('Window',()=>dock.menu(m=>toastMsg(m))),
  menu('Export',exportItems),
  menu('Help',[['Help for the panels',()=>openHelp(mode)],['Quick start',quick],['Controls',controls],['Unreal / SDK setup guide',()=>open('setup.html')],['User guide',()=>open(S.guide)],null,['Copy diagnostics (for a problem report)',()=>copyDiagnostics()]]));
const docName=make('b'),doc=make('span',{id:'doc'},docName,make('span',{textContent:'  ·  '+S.label}));menubar.append(doc);

const exportMenu=menu('Export ▾',exportItems,'right');
const importButton=iconButton('heightmap','Import heightmap',press('importImg'),'Import a heightmap image (PNG or JPG)');importButton.id='importTop';
toolbar.append(iconButton('save','Save',press('saveProj'),'Save (Ctrl+S)',true),iconButton('open','Open',press('loadBtn'),'Open a project',true),importButton,make('span',{className:'gap'}),
  iconButton('undo','',()=>undo(),'Undo (Ctrl+Z)'),iconButton('redo','',()=>redo(),'Redo (Ctrl+Y)'),make('span',{className:'gap'}),modes,make('span',{className:'space'}),viewpick,exportMenu,make('button',{type:'button',className:'helpbtn',textContent:'?',title:'Help for the panels, the controls and the guides',onclick:()=>openHelp(mode)}));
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
  ['walls','Walls and fences',o=>WALLS[o.kind].label,o=>!o.base],
  ['bridges','Bridges',()=>'Bridge'],
  ['buildings','Buildings',o=>BUILD[o.type].label,o=>!o.city&&!o.base],
  ['fields','Farmland',o=>(FIELD_PRESETS[o.preset]||{label:'Farmland'}).label],
  ['forests','Woodland',o=>FORESTS[o.preset].label],
  ['markers','Spawns and objectives',o=>o.name],
  ['areas','Play boundaries',()=>'Boundary']];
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
  if(!out.length)out.push(make('p',{textContent:want?'Nothing matches.':'Nothing placed yet. Roads, buildings, woods and markers you add are listed here.'}));
  const at=tree.parentNode.scrollTop;tree.replaceChildren(...out);tree.parentNode.scrollTop=at;
}
let listing=0;const relist=()=>{if(!listing)listing=requestAnimationFrame(()=>{listing=0;listOutliner();showDetails();if(!session)renderEdit()})};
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
  if(i.type!=='range'||i.dataset.own||!i.onchange||!whileDragging||!sel||!i.closest('#ffields')||slowOnes.has(sel.o))return;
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
function draw3dLines(){
  if(!glc.clientWidth)return;
  const W=glc.width,Ht=glc.height;
  if(overlay.width!==W||overlay.height!==Ht){overlay.width=W;overlay.height=Ht}
  Object.assign(overlay.style,{left:glc.offsetLeft+'px',top:glc.offsetTop+'px',width:glc.clientWidth+'px',height:glc.clientHeight+'px'});
  const c=overlay.getContext('2d');c.clearRect(0,0,W,Ht);
  if(!show3d)return;
  const m=mapM(),mh=maxH(),px=devicePixelRatio,aspect=W/Ht,vs=vscale();
  const cy=Math.cos(v3.yaw),sy=Math.sin(v3.yaw),cp=Math.cos(v3.pitch),sp=Math.sin(v3.pitch);
  // the same camera as the terrain's own shader; points are in metres, lifted a little off the ground
  const at=(q,lift=.8)=>{
    const u=clamp(q[0]/m),v=clamp(q[1]/m),x=u-v3.x,y=surfaceY(getH(u*(N-1),v*(N-1)))+lift/mh*vs,z=v-v3.z;
    const x1=cy*x-sy*z,z1=sy*x+cy*z,y2=cp*y-sp*z1,d=2-(sp*y+cp*z1);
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
    for(const[list,colour,dash]of[[features.cities,'#9fd0ff',[10,5]],[features.forests,'#b8f0a0',[6,4]]])
      for(const f of list){line(Ms(f.pts),picked(f)?'#ffdd55':colour,picked(f)?3:1.5,dash,true);if(editing3)dots(f.pts,picked(f)?sel.point:-1)}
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
  details:['Details',['Shows the brush while sculpting or planting, and the settings of the selected road, building, wood, city or marker. Tick Update while dragging sliders to see changes as you drag.']]};
const sections=()=>['layout','viewport','outliner','details',...ORDER].map(k=>[k,ownHelp[k]?ownHelp[k][0]:MODES[k][0]+' mode']);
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
  const n=undoStack.length,items=undoStack.map((e,i)=>{const back=n-i;return[`${e.plants?'Foliage':(e.what||'Edit')}${e.when?'  ·  '+ago(e.when):''}  (go back ${back} step${back>1?'s':''})`,()=>busy(()=>{for(let k=0;k<back;k++)undo()})]}).reverse();
  if(redoStack.length)items.unshift([`Redo all ${redoStack.length} undone step${redoStack.length>1?'s':''}`,()=>busy(()=>{while(redoStack.length)redo()})]);
  listPopup('History: click a step to go back to before it',items,'No steps yet. Edit something and it appears here.');
}
// a copy of the map is kept every few minutes, so a bad change or crash can be wound back further than the last autosave
const plainAutosave=autosave;let lastKeep=0;
const KEEPS=5,keeps=()=>{try{return JSON.parse(localStorage.getItem('studioKeeps-'+S.key)||'[]')}catch(e){return[]}};
autosave=async function(){
  await plainAutosave();
  if(editing||Date.now()-lastKeep<120000)return;
  lastKeep=Date.now();
  try{
    const all=keeps(),n=all.length?Math.max(...all.map(a=>a.n))+1:1;
    await request((await store('readwrite')).put({blob:projectBlob(),unsaved},'keep'+n));
    all.push({n,t:Date.now(),name:$('pname').value});
    while(all.length>KEEPS){const old=all.shift();await request((await store('readwrite')).delete('keep'+old.n))}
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
function openBrowserList(){const L=Object.values(lib()).filter(a=>a.kind==='terrain'&&a.edition===S.key).sort((a,b)=>(a.folder||'').localeCompare(b.folder||'')||a.name.localeCompare(b.name));
  listPopup('Content browser · terrains',L.map(a=>[`${a.folder?a.folder+'  /  ':''}${a.name}   ·   ${ago(a.date)}   ·   ${(a.size/1048576).toFixed(1)} MB`,()=>{if(!replaceOk())return;openFromBrowser(a.id)}]),'No terrains saved for this game yet. Use File > Save to content browser.')}
addEventListener('load',()=>setTimeout(async()=>{const id=localStorage.getItem('studioOpenAsset');if(!id)return;localStorage.removeItem('studioOpenAsset');const a=lib()[id];if(a&&a.kind==='terrain'&&a.edition===S.key)await openFromBrowser(id)},1600));
})();
