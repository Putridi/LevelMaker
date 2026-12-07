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
// copies the library data of every placed library building into the project
function adoptLibs(){
  features.libs=features.libs||{};
  for(const b of features.buildings)if(typeof b.type==='string'&&b.type.startsWith('lib:')){const n=b.type.slice(4);if(!features.libs[n]&&BUILD[b.type])features.libs[n]=BUILD[b.type].lib}
}
function refreshLibs(){const st=libStore();change(()=>{features.libs=features.libs||{};for(const n of Object.keys(features.libs))if(st[n])features.libs[n]=st[n];syncLib()})}
// a library building is a list of parts, each [shape,x,y,z,len,depth,height,yaw,colour]; they follow the building's size sliders
function customKit(b,t,put){
  const L=(features.libs&&features.libs[t.custom])||t.lib;if(!L||!L.parts)return;
  const sx=b.w/L.w,sy=b.d/L.d,sz=b.h/L.h;
  for(const[shape,x,y,z,len,depth,height,yaw,colour]of L.parts){
    const turned=Math.abs(Math.sin(yaw))>.7;
    put(x*sx,y*sy,{shape,len:len*(turned?sy:sx),depth:depth*(turned?sx:sy),height:height*sz,lift:z*sz,yaw:b.rot+yaw,colour});
  }
}

/* --- site parts: each one is a block-out kit like the buildings above --- */
const CONTAINER_COLOURS=['#b5452f','#2f5fa0','#d4a62c','#3d7a4a','#8a8c90','#c26a2c','#4b3f6a','#a8322d'];
function siteKit(b,t,colour,put){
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
  shop:{label:'Shop with awning',w:[6,10],d:[8,12],h:7,roof:'gable',colour:'#d8c9ae',colours:['#d8c9ae','#c9b79a','#e0d6c0','#bfae96'],site:'shop'}});
// towns with shops along the street (Village tool)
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
    gen(S){const{B,M,Rd,Wl,s,r}=S,R=55+45*s,depth=Math.min(26,Math.max(8,maxH()*.25))*(.7+.3*s);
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
};
let lastSite=null;
// digs a terraced pit: stepped benches on the way down, with the floor eased towards the middle height
function digPit(S,R,depth){
  strip();
  const cm=cellM(),mh=maxH(),dm=depth/mh,benches=4,c=Math.cos(S.rot),sn=Math.sin(S.rot),reach=R*1.2,h0=getH(S.X/cm,S.Y/cm);
  const i0=Math.max(0,Math.floor((S.X-reach)/cm)),i1=Math.min(N-1,Math.ceil((S.X+reach)/cm)),j0=Math.max(0,Math.floor((S.Y-reach)/cm)),j1=Math.min(N-1,Math.ceil((S.Y+reach)/cm));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const dx=i*cm-S.X,dy=j*cm-S.Y,lx=dx*c+dy*sn,ly=-dx*sn+dy*c,d=Math.hypot(lx/R,ly/(R*.8));if(d>=1.05)continue;
    const q=clamp((1.05-d)/1.05),mix=.7*Math.floor(q*benches)/benches+.3*q,k=j*N+i;
    H[k]=clamp(Math.min(H[k],lerp(H[k],h0,.5*q)-mix*dm));
  }
}
function placeSite(u,v){
  const o=opt.site,site=SITES[o.kind];if(!site)return;
  const m=mapM(),id=newId(),r=rng(o.seed*977+13),rot=o.angle/57.2958,X=u*m,Y=v*m,c=Math.cos(rot),sn=Math.sin(rot);
  const W=(lx,ly)=>[X+lx*c-ly*sn,Y+lx*sn+ly*c],ok=q=>q[0]>6&&q[1]>6&&q[0]<m-6&&q[1]<m-6;
  const B=(type,lx,ly,turn,w,d,h,more)=>{const q=W(lx,ly),t=BUILD[type];if(!t||!ok(q)||features.buildings.length>=3000)return null;
    const b={type,u:q[0]/m,v:q[1]/m,rot:rot+turn,w:+w.toFixed(1),d:+(t.round?w:d).toFixed(1),h:+h.toFixed(2),roof:t.roof||'flat',blend:2,yard:'none',margin:0,yardH:1,gate:false,site:id,tone:(r()*1000)|0,...more};
    features.buildings.push(b);return b};
  // the main building can be one of your own from the Building Maker
  const M=(type,lx,ly,turn,w,d,h)=>{const key=o.lib&&'lib:'+o.lib,L=key&&BUILD[key];return L?B(key,lx,ly,turn,L.w[0],L.d[0],L.h):B(type,lx,ly,turn,w,d,h)};
  const Rd=(kind,pts)=>{const q=pts.map(p=>W(...p));if(q.every(ok)){const p=addStreet(q,kind);p.site=id}};
  const Wl=(kind,height,pts)=>{const q=pts.map(p=>W(...p).map(z=>clamp(z,6,m-6)/m));if(q.length<2)return;const w={kind,height,pts:q,site:id};features.walls.push(w)};
  // roads go in first, because a new road clears whatever stands on it
  site.gen({B,M,Rd,Wl,s:o.size,r,X,Y,rot,id});
  lastSite=id;
}
function removeSite(id){change(()=>{features.buildings=features.buildings.filter(b=>b.site!==id);features.paths=features.paths.filter(p=>p.site!==id);features.walls=features.walls.filter(w=>w.site!==id);sel=null})}
function siteFields(range,choose,button,head){
  const o=opt.site;
  return[head('New site'),choose('Site',Object.entries(SITES).map(([k,v])=>[k,v.label]),o.kind,v=>o.kind=v),el('p',{textContent:SITES[o.kind].note}),
    range('Size',.6,1.8,.1,o,'size'),range('Rotation',0,359,1,o,'angle','°'),range('Layout seed',0,99,1,o,'seed'),
    choose('Main building',[['','Procedural'],...libNames()],o.lib||'',v=>o.lib=v),
    el('div',{className:'row'},button('Refresh library buildings',refreshLibs)),
    el('div',{className:'row'},button('Remove last site',()=>{if(lastSite)removeSite(lastSite);lastSite=null}),button('Remove all sites',()=>{if(!features.buildings.some(b=>b.site)&&!features.walls.some(w=>w.site))return;if(confirm('Remove every site?'))change(()=>{features.buildings=features.buildings.filter(b=>!b.site);features.paths=features.paths.filter(p=>!p.site);features.walls=features.walls.filter(w=>!w.site);sel=null})})),
    el('p',{textContent:'Dams: use the Wall tool, pick Dam wall, and click along the dam. Its height is how far the top stands above the highest ground under it. Every site part can be selected and edited afterwards; "Remove the whole site" is on the selected building.'})];
}
