/* --- site art pass: more realistic parts and layouts for the twelve sites --- */
// Every part is still a plain block-out (box, cylinder, cone, dome or gable) so it draws, exports and
// collides like every other building. Parts that are ground markings (car parks, runways, aprons, paving)
// carry flat:true: they are never turned into ruins and nobody treats them as a building to walk round.
// Small dressing (trees, lamps, benches, cars) carries soft:true: damage leaves it alone.
const CAR_COLOURS=['#c9c9c4','#2b2d30','#8a1f1f','#1f3a6a','#6a6d70','#e8e6e0','#3d5a3a','#9a8a6a','#5a6f8a'];
Object.assign(BUILD,{
  // docks
  rtg:{label:'Yard gantry crane (RTG)',w:[12,12],d:[24,24],h:20,roof:'flat',colour:'#d8b231',site:'rtg'},
  lightmast:{label:'Floodlight mast',w:[1.2,1.2],d:[1.2,1.2],h:30,roof:'flat',colour:'#9a9d9f',site:'lightmast'},
  truckgate:{label:'Truck gate (booths under a canopy)',w:[22,30],d:[10,12],h:6.5,roof:'flat',colour:'#dcdad3',site:'truckgate'},
  bays:{label:'Car park with marked bays',w:[30,60],d:[16,34],h:.1,roof:'flat',colour:'#4d5053',site:'bays',flat:true},
  // quarry
  excavator:{label:'Tracked excavator',w:[7,7],d:[3.4,3.4],h:4,roof:'flat',colour:'#d8a520',site:'excavator'},
  loghandler:{label:'Log handler (grab machine)',w:[7,7],d:[3.4,3.4],h:4,roof:'flat',colour:'#b8402e',site:'excavator'},
  dumptruck:{label:'Dump truck',w:[9,9],d:[5,5],h:4.5,roof:'flat',colour:'#d8a520',site:'dumptruck'},
  loader:{label:'Wheel loader',w:[7,7],d:[2.8,2.8],h:3.4,roof:'flat',colour:'#d8a520',site:'loader'},
  rockpile:{label:'Blasted rock',w:[10,16],d:[8,12],h:4,roof:'flat',colour:'#8d887c',site:'rockpile'},
  screen:{label:'Screening plant',w:[10,12],d:[8,10],h:14,roof:'flat',colour:'#6f7a6c',site:'screen'},
  pond:{label:'Pond / lagoon',w:[16,30],d:[10,20],h:.06,roof:'flat',colour:'#4f6b6e',site:'pond',flat:true},
  weighbridge:{label:'Weighbridge',w:[18,18],d:[3.4,3.4],h:.3,roof:'flat',colour:'#8a8c88',site:'weighbridge',flat:true},
  cabin:{label:'Site cabin',w:[8,10],d:[3,3.2],h:2.8,roof:'flat',colour:'#d6d1bf',colours:['#d6d1bf','#c9c7bd','#7f9a86','#4f6f8a'],site:'cabin'},
  // timber yard
  kiln:{label:'Timber drying kilns',w:[20,28],d:[10,12],h:6,roof:'flat',colour:'#a7a9a6',site:'kiln'},
  chipsilo:{label:'Sawdust silo with cyclone',w:[6,7],d:[6,7],h:16,roof:'flat',colour:'#a9adb0',site:'chipsilo',round:true},
  logtruck:{label:'Log truck',w:[16,18],d:[2.6,2.6],h:3.8,roof:'flat',colour:'#3f5f8a',site:'logtruck'},
  // power station
  turbinehall:{label:'Turbine hall',w:[60,80],d:[24,30],h:20,roof:'gable',colour:'#b7bcbe',site:'turbinehall'},
  boilerhall:{label:'Boiler house',w:[40,56],d:[26,32],h:50,roof:'flat',colour:'#a8adb1',site:'boilerhall'},
  precip:{label:'Flue gas filter (precipitator)',w:[16,22],d:[12,16],h:18,roof:'flat',colour:'#8d9599',site:'precip'},
  duct:{label:'Flue duct',w:[10,20],d:[5,7],h:16,roof:'flat',colour:'#7f878b',site:'duct'},
  gallery:{label:'Conveyor gallery (enclosed, rising)',w:[40,100],d:[4,4],h:30,roof:'flat',colour:'#9aa0a3',site:'gallery'},
  stacker:{label:'Stacker-reclaimer on rails',w:[60,80],d:[8,8],h:14,roof:'flat',colour:'#c9a02b',site:'stacker'},
  switchyard:{label:'Switchyard',w:[50,70],d:[30,40],h:12,roof:'flat',colour:'#9a958a',site:'switchyard',flat:true},
  bund:{label:'Tank bund wall',w:[20,40],d:[16,30],h:1.4,roof:'flat',colour:'#a9a69c',site:'bund'},
  // sewage works
  tfilter:{label:'Trickling filter',w:[22,30],d:[22,30],h:2.2,roof:'flat',colour:'#a6a8a3',site:'tfilter',round:true},
  gasholder:{label:'Gas holder',w:[14,18],d:[14,18],h:8,roof:'flat',colour:'#5f7a63',site:'gasholder',round:true},
  inlet:{label:'Inlet works and screens',w:[20,26],d:[10,12],h:5,roof:'flat',colour:'#b9b2a2',site:'inlet'},
  beds:{label:'Sludge drying beds',w:[24,36],d:[18,26],h:.8,roof:'flat',colour:'#a9a69c',site:'beds',flat:true},
  // hospital
  aande:{label:'Emergency department with ambulance bay',w:[20,26],d:[14,18],h:7,roof:'flat',colour:'#e4e2da',site:'aande'},
  helipad:{label:'Helipad',w:[18,18],d:[18,18],h:.15,roof:'flat',colour:'#8d8f8a',military:'pad',flat:true},
  // radio station
  monopole:{label:'Phone mast (monopole)',w:[1.4,1.6],d:[1.4,1.6],h:30,roof:'flat',colour:'#b9bcbd',site:'monopole',round:true},
  shelter:{label:'Equipment shelter',w:[6,9],d:[3,4],h:3,roof:'flat',colour:'#d7d4c9',site:'shelter'},
  cablebridge:{label:'Cable bridge',w:[6,16],d:[.8,.8],h:2.8,roof:'flat',colour:'#8a8d90',site:'cablebridge'},
  generator:{label:'Generator set',w:[4,6],d:[2,2.6],h:2.4,roof:'flat',colour:'#4f6b4a',site:'generator'},
  dish:{label:'Satellite dish',w:[2.4,4],d:[2.4,4],h:3,roof:'flat',colour:'#e8e6e0',site:'dish'},
  gravel:{label:'Gravel hard standing',w:[30,70],d:[30,60],h:.08,roof:'flat',colour:'#9b968a',site:'slab',flat:true},
  // airport
  taxiway:{label:'Taxiway',w:[300,1600],d:[18,23],h:.3,roof:'flat',colour:'#55585a',site:'taxiway',flat:true},
  apron:{label:'Apron (aircraft stands)',w:[150,400],d:[60,90],h:.35,roof:'flat',colour:'#9b9c97',site:'apron',flat:true},
  firestation:{label:'Airport fire station',w:[24,30],d:[14,16],h:7,roof:'flat',colour:'#d2d0c8',site:'firestation'},
  windsock:{label:'Windsock',w:[3.6,3.6],d:[1,1],h:6,roof:'flat',colour:'#e06a1f',site:'windsock'},
  applights:{label:'Approach lights',w:[300,600],d:[4,4],h:1.2,roof:'flat',colour:'#6a6d70',site:'applights'},
  radar:{label:'Radar tower',w:[5,6],d:[5,6],h:20,roof:'flat',colour:'#d2d0c8',site:'radar'},
  // farm
  silo:{label:'Concrete stave silo',w:[6,7],d:[6,7],h:18,roof:'flat',colour:'#c4bdaa',site:'silo',round:true},
  grainbin:{label:'Grain bin',w:[8,11],d:[8,11],h:8,roof:'flat',colour:'#c8cbcc',site:'grainbin',round:true},
  cattleshed:{label:'Cattle shed',w:[30,40],d:[14,18],h:4.2,roof:'gable',colour:'#8a8478',site:'cattleshed'},
  slurry:{label:'Slurry tank',w:[16,22],d:[16,22],h:3,roof:'flat',colour:'#6d6f6a',site:'slurry',round:true},
  muckheap:{label:'Manure heap',w:[8,12],d:[6,9],h:2.4,roof:'flat',colour:'#4f4234',site:'pile'},
  tractor:{label:'Tractor',w:[4.4,4.4],d:[2.4,2.4],h:3,roof:'flat',colour:'#2f7a3a',colours:['#2f7a3a','#b8322c','#2f5f97','#d1a12b'],site:'tractor',soft:true},
  farmyard:{label:'Concrete yard',w:[20,50],d:[16,40],h:.12,roof:'flat',colour:'#8f8c84',site:'slab',flat:true},
  // market, fuel station, school
  plaza:{label:'Paved square',w:[40,80],d:[30,60],h:.12,roof:'flat',colour:'#a69d8f',site:'plaza',flat:true},
  mstall:{label:'Market stall (striped awning)',w:[3,4],d:[2.2,2.8],h:2.3,roof:'gable',colour:'#7a5a3c',site:'mstall'},
  markethall:{label:'Market hall / town hall',w:[22,30],d:[12,15],h:11,roof:'gable',colour:'#d8c9ae',colours:['#d8c9ae','#c9a98a','#e0d6c0'],site:'markethall'},
  tree:{label:'Tree (street / park)',w:[6,9],d:[6,9],h:9,roof:'flat',colour:'#4d6b35',site:'tree',round:true,soft:true},
  lamppost:{label:'Lamp post',w:[.3,.3],d:[.3,.3],h:5,roof:'flat',colour:'#3a3d40',site:'lamppost',soft:true},
  bench:{label:'Bench',w:[1.8,1.8],d:[.6,.6],h:.9,roof:'flat',colour:'#6a4f3a',site:'bench',soft:true},
  forecourt:{label:'Forecourt (concrete)',w:[30,60],d:[24,40],h:.12,roof:'flat',colour:'#9c9d98',site:'slab',flat:true},
  fuelshop:{label:'Fuel station shop',w:[12,16],d:[8,10],h:4.2,roof:'flat',colour:'#e4e2dc',site:'fuelshop'},
  totem:{label:'Price sign (totem)',w:[2,2.4],d:[.4,.4],h:7,roof:'flat',colour:'#c8362c',site:'totem',soft:true},
  carwash:{label:'Car wash',w:[10,12],d:[5,6],h:4.2,roof:'flat',colour:'#d8d6d0',site:'carwash'},
  pitchlines:{label:'Football pitch (marked, with goals)',w:[60,100],d:[40,64],h:.1,roof:'flat',colour:'#4f7a3f',site:'pitchlines',flat:true},
  runtrack:{label:'Running track',w:[90,120],d:[56,74],h:.08,roof:'flat',colour:'#a5523f',site:'runtrack',flat:true},
  court:{label:'Basketball court',w:[28,28],d:[15,15],h:.1,roof:'flat',colour:'#3f6f6a',site:'court',flat:true},
  bikeshed:{label:'Bike shelter',w:[8,12],d:[2.4,3],h:2.4,roof:'flat',colour:'#7a8a8f',site:'bikeshed'},
  flagpole:{label:'Flag pole',w:[.3,.3],d:[.3,.3],h:9,roof:'flat',colour:'#d8d8d4',site:'flagpole',soft:true}});
// the old flat parts are markings too
for(const k of['carpark','quay','runway','garageslab','pitch'])if(BUILD[k])BUILD[k].flat=true;
Object.assign(BUILD.smokestack,{colour:'#b9b6ae',w:[7,9],d:[7,9],h:120});
Object.assign(BUILD.cooltower,{w:[56,66],d:[56,66],h:90});
Object.assign(BUILD.conveyor,{label:'Conveyor (rising to its +x end)',h:10});
Object.assign(BUILD.plane,{w:[30,40],d:[28,36],h:12});
Object.assign(BUILD.tower,{w:[6,8],d:[6,8],h:30});

// the art pass kits; true when the part was drawn here
function siteArt(b,t,colour,put){
  const w=b.w,d=b.d,h=b.h,tone=b.tone||0,k=t.site,r=rng(tone*7+3);
  const box=(x,y,len,depth,height,lift,c,more)=>put(x,y,{len,depth,height,lift:lift||0,colour:c,...more});
  const cyl=(x,y,dia,height,lift,c)=>put(x,y,{shape:'cyl',len:dia,depth:dia,height,lift:lift||0,colour:c});
  const yawed=(a,x,y,len,depth,height,lift,c)=>{const cs=Math.cos(a),sn=Math.sin(a);put(x*cs-y*sn,x*sn+y*cs,{len,depth,height,lift,colour:c,yaw:b.rot+a})};
  const carAt=(x,y,a,c)=>{const cs=Math.cos(a),sn=Math.sin(a),at=(u,v)=>[x+u*cs-v*sn,y+u*sn+v*cs];
    let[p,q]=at(0,0);put(p,q,{len:4.3,depth:1.8,height:.75,lift:.3,colour:c,yaw:b.rot+a});
    [p,q]=at(-.3,0);put(p,q,{len:2.2,depth:1.6,height:.6,lift:1.05,colour:c,yaw:b.rot+a});
    [p,q]=at(.55,0);put(p,q,{len:.08,depth:1.5,height:.45,lift:1.1,colour:'#26323a',yaw:b.rot+a})};

  /* --- docks --- */
  if(k==='quay'){box(0,0,w,d,h,0,colour);
    if(d>=20){box(0,d/2-.45,w,.9,.25,h,'#c9c6bc');   // capping beam along the water edge
      for(let x=-w/2+5;x<w/2-2;x+=12){cyl(x,d/2-.5,.5,.5,h+.25,'#2a2c2e');put(x,d/2-.5,{shape:'dome',len:.75,depth:.75,height:.22,lift:h+.75,colour:'#2a2c2e'})}   // bollards
      for(let x=-w/2+3;x<w/2;x+=9)box(x,d/2+.3,1.6,.6,2.4,h-2.2,'#1d1e1f');   // rubber fenders on the quay face
      for(const y of[d/2-2.5,d/2-19.5])if(y>-d/2)box(0,y,w,.4,.05,h,'#3b3d40');   // crane rails
      box(0,d/2-24,w,.2,.03,h,'#d6b52c')}   // lane line
    return true}
  if(k==='crane'){const hh=h*.6,lx=w/2-.6,ly=d/2-.5,dark='#3f4245';
    for(const i of[-1,1])for(const j of[-1,1]){box(i*lx,j*ly,1.1,1.1,hh,0,colour);box(i*lx,j*ly,3.4,1.4,1.1,0,dark)}   // legs on bogies (they run along the rails)
    for(const i of[-1,1])box(i*lx,0,1.2,d,1.8,hh-1.8,colour);for(const j of[-1,1])box(0,j*ly,w,1.2,1.4,hh-1.4,colour);   // portal and cross beams
    for(const j of[-1,1])box(0,j*ly,w,.6,.6,hh*.4,colour);   // lower ties
    const y0=-d/2-14,y1=d/2+34;for(const i of[-1,1])box(i*1.4,(y0+y1)/2,.9,y1-y0,2.4,hh,colour);   // boom girders: back reach and out over the water
    for(let y=y0+4;y<y1;y+=12)box(0,y,3.7,.5,.4,hh+2,colour);
    for(const i of[-1,1])box(i*1.6,-ly+2,.9,.9,h-hh-2.4,hh+2.4,colour);box(0,-ly+2,4.4,1,1,h-1,colour);   // A-frame apex
    box(0,y0+5,6.5,9,4.2,hh+2.4,'#e2e0da');   // machinery house
    const ty=y1-22;box(0,ty,3.4,4,1,hh+2.4,dark);box(1.6,ty-2,2.4,2.6,2.6,hh-2.6,'#34495a');   // trolley and the driver's cab
    for(const i of[-1,1])box(i*1.2,ty,.08,.08,hh*.45,hh*.55,'#222');box(0,ty,6,2.5,.6,hh*.55-.6,colour);   // hoist ropes and spreader
    return true}
  if(k==='rtg'){const lx=w/2-.6,ly=d/2-.6,top=h-1.6;
    for(const i of[-1,1])for(const j of[-1,1]){box(i*lx,j*ly,.9,.9,top,1,colour);box(i*lx,j*ly,1.9,1.3,1.3,0,'#1f2022')}   // legs and tyres
    for(const j of[-1,1])box(0,j*ly,w,.9,.9,1.3,colour);for(const i of[-1,1])box(i*lx,0,1,d,1.6,top,colour);   // sills and top girders
    const ty=((tone%7)/6-.5)*(d-7);box(0,ty,w-1,3.6,1.3,top+1.6,colour);box(lx-1.6,ty,1.8,2,2.2,top-2.4,'#34495a');box(0,ty,5.5,2.4,.5,top*.45,colour);
    box(-lx,-ly-1.6,2.4,2.2,2.4,2.2,'#e2e0da');return true}
  if(k==='lightmast'){cyl(0,0,.7,h,0,colour);cyl(0,0,1.2,1.2,0,colour);box(0,0,3.4,1.2,.25,h-.1,'#7a7d80');for(const i of[-1,0,1])box(i*1.05,.25,.8,.5,.5,h+.15,'#efeee4');return true}
  if(k==='truckgate'){const n=Math.max(2,Math.round(w/5.5)),lw=w/n;
    for(let i=0;i<=n;i++){const x=-w/2+i*lw;box(x,0,1.3,d*.8,.25,0,'#b7b3a8');if(i>0&&i<n)box(x,-d*.12,1,2,2.6,.25,'#e5e3dc');cyl(x,d*.28,.45,h-.8,.25,'#c9c7bf')}
    for(let i=0;i<n;i++){box(-w/2+(i+.5)*lw,d*.38,lw*.75,.14,.14,1,'#e8e6e0');box(-w/2+(i+.5)*lw-lw*.2,d*.38,lw*.15,.16,.16,1,'#c8362c')}   // barrier arms
    box(0,0,w+1,d,.8,h-.8,colour);box(0,d/2+.03,w+1,.1,.55,h-.7,'#1f5f96');return true}
  if(k==='bays'){box(0,0,w,d,h,0,colour);const L='#e8e6dc',bw=2.5,rowD=5,aisle=6.5,rows=[];
    if(d<2*rowD+aisle)rows.push([-d/2+rowD/2+.4,1]);else for(let y=-d/2+.4;y+2*rowD+aisle<=d/2+.01;y+=2*rowD+aisle)rows.push([y+rowD/2,1],[y+rowD+aisle+rowD/2,-1]);
    const n=Math.max(1,Math.floor((w-1)/bw));
    for(const[yc,face]of rows){for(let i=0;i<=n;i++)box(-n*bw/2+i*bw,yc,.12,rowD-.4,.03,h,L);
      for(let i=0;i<n;i++)if(r()<.55)carAt(-n*bw/2+(i+.5)*bw,yc+face*.15,Math.PI/2+(r()-.5)*.1,CAR_COLOURS[(r()*CAR_COLOURS.length)|0])}
    return true}

  /* --- quarry and heavy plant --- */
  if(k==='excavator'){const a=(tone%8)*.75;
    for(const s of[-1,1])box(0,s*1.3,4.6,.9,1,0,'#2a2b2d');box(0,0,3.6,2.2,.4,1,'#3a3b3d');
    yawed(a,-.6,0,3.6,2.8,1.4,1.4,colour);yawed(a,-2.3,0,.6,2.6,1.2,1.5,'#3a3b3d');yawed(a,.7,-.85,1.4,1,1.5,2.8,'#34495a');
    yawed(a,2.1,.5,2.8,.6,.7,2.8,colour);yawed(a,3.9,.5,1.6,.55,.6,3.3,colour);yawed(a,4.8,.5,.5,.5,3,.9,colour);yawed(a,4.8,.5,1.2,1.4,.9,.2,'#4a4a48');return true}
  if(k==='dumptruck'){for(const x of[-w*.3,w*.32])for(const s of[-1,1])box(x,s*(d/2-.5),1.9,1,1.9,0,'#232425');box(0,0,w*.9,d*.6,.8,1,'#3a3b3d');
    box(w*.33,-d*.15,w*.22,d*.55,1.5,1.8,colour);box(w*.36,-d*.15,w*.16,d*.45,.7,2.6,'#34495a');box(-w*.12,0,w*.62,d,1.8,1.8,colour);box(-w*.12,0,w*.58,d-.4,.12,3.55,'#8a7a62');box(w*.2,0,w*.06,d,.5,3.3,colour);return true}
  if(k==='loader'){for(const x of[-w*.28,w*.25])for(const s of[-1,1])box(x,s*(d/2-.35),1.5,.7,1.5,0,'#232425');box(-w*.1,0,w*.6,d*.7,1.3,.9,colour);box(-w*.05,0,w*.22,d*.6,1.2,2.2,'#34495a');box(w*.2,0,w*.2,d*.6,.8,1,colour);box(w*.44,0,w*.14,d,.9,.2,'#5a5a58');return true}
  if(k==='rockpile'){put(0,0,{shape:'cone',len:w,depth:d,height:h,colour});put(-w*.22,d*.1,{shape:'cone',len:w*.6,depth:d*.6,height:h*.7,colour:'#7d786c'});put(w*.25,-d*.15,{shape:'cone',len:w*.5,depth:d*.55,height:h*.55,colour:'#9a958a'});
    for(let i=0;i<5;i++)put((r()-.5)*w*.9,(r()-.5)*d*.9,{shape:'rock',len:1+r()*1.4,depth:1+r(),height:.7+r()*.6,colour:'#8a857a'});return true}
  if(k==='screen'){const lift=h*.45;for(const i of[-1,1])for(const j of[-1,1])box(i*(w/2-.4),j*(d/2-.4),.5,.5,lift,0,'#4a4e50');
    box(0,0,w,d,h*.3,lift,colour);for(let i=0;i<3;i++)box(-w*.15+i*w*.12,0,w*.7-i*w*.15,d*.9,.6,lift+h*.3+i*.6,'#5a6058');   // stepped deck screens
    box(-w/2+1.5,0,3,d*.6,h*.2,lift+h*.3+1.8,'#7a7f72');box(0,0,w*.5,d*.6,1.4,lift-1.4,'#5a5e5a');return true}
  if(k==='crusher'){box(0,0,w,d,h*.5,0,colour);box(0,0,w*.6,d*.6,h*.3,h*.5,'#7b7e72');
    for(let i=0;i<3;i++)box(-w*.1,0,w*.8-i*w*.18,d*.8-i*d*.15,.8,h*.8+i*.8,'#59605a');   // feed hopper, wide at the top
    box(w/2+3,0,6,d*.7,.3,h*.62,'#3a3b3d');box(w/2+5.5,0,.4,d*.6,h*.62,0,'#3a3b3d');   // tipping ramp edge
    box(-w/2-1.5,0,3,d*.4,2.2,.5,'#4a4a45');return true}
  if(k==='conveyor'){const n=Math.max(4,Math.round(w/2.4)),seg=w/n,h0=1.2;
    for(let i=0;i<n;i++){const x=-w/2+(i+.5)*seg,z=h0+(h-h0)*(i+.5)/n;box(x,0,seg+.06,Math.max(.9,d),.45,z-.45,'#3f4144');if(i%3===1)for(const s of[-1,1])box(x,s*Math.max(.35,d/2-.1),.18,.18,z-.45,0,'#5a5e62')}
    box(w/2-.4,0,1.2,1.4,.8,h-.6,'#6a6e70');return true}
  if(k==='pond'){box(0,0,w+2.4,d+2.4,.12,0,'#8d8a7c');put(0,0,{shape:'cyl',len:w,depth:d,height:h+.08,lift:0,colour});return true}
  if(k==='weighbridge'){box(0,0,w,d,h,0,'#6f726f');box(0,0,w-.6,d-.6,.04,h,'#8a8d8a');for(const s of[-1,1])box(0,s*(d/2+.25),w,.3,.6,0,'#d6b52c');return true}
  if(k==='cabin'){box(0,0,w,d,h,.25,colour);box(0,0,w+.15,d+.15,.18,h+.25,'#7a7d7a');for(const x of[-.3,0,.3])box(x*w,d/2+.03,1.2,.08,.9,1.3,'#2d3d46');box(w*.4,d/2+.03,.9,.08,2,.3,'#4a4e50');
    for(const x of[-.4,.4])box(x*w,0,.4,d-.2,.25,0,'#4a4a48');return true}

  /* --- timber yard --- */
  if(k==='kiln'){const n=Math.max(2,Math.round(w/8));box(0,0,w,d,h,0,colour);box(0,0,w+.3,d+.3,.4,h,'#8d9092');
    for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n;box(x,d/2+.04,w/n*.8,.1,h*.82,0,'#7c8384');for(const j of[-.3,.3])box(x,j*d,1.4,1.4,.9,h+.4,'#6f7476')}
    return true}
  if(k==='chipsilo'){const lift=h*.35;for(const i of[-1,1])for(const j of[-1,1])box(i*w*.32,j*w*.32,.4,.4,lift,0,'#5a5e62');
    cyl(0,0,w*.45,1.2,lift-2.2,colour);cyl(0,0,w*.75,1.2,lift-1,colour);cyl(0,0,w,h*.45,lift,colour);put(0,0,{shape:'cone',len:w*1.02,depth:w*1.02,height:1.4,lift:lift+h*.45,colour:'#7d8386'});
    cyl(w*.2,0,w*.42,h*.1,lift+h*.45+1,'#c9ccce');cyl(w*.2,0,w*.2,h*.08,lift+h*.55+1,'#c9ccce');box(w*.2-w*.21,0,w*.06+.6,.6,.6,lift+h*.45+.6,'#8a8f92');
    box(-w*.55,0,.4,.6,lift+h*.45,0,'#6a6e70');return true}
  if(k==='logtruck'){const cab=w*.2;box(w/2-cab/2,0,cab,d,2.6,.7,colour);box(w/2-cab*.3,0,cab*.4,d*.94,.9,2,'#26323a');
    box(-cab/2,0,w-cab,d*.9,.3,1.1,'#2b2c2e');for(const x of[w/2-cab*.6,-w*.05,-w*.3,-w*.42])for(const s of[-1,1])box(x,s*(d/2-.3),1.1,.55,1.1,0,'#1f2022');
    for(const x of[-w*.08,-w*.38])for(const s of[-1,1])box(x,s*(d/2-.08),.15,.15,2.4,1.3,'#2b2c2e');
    for(let i=0;i<3;i++)box(-w*.24,(i-1)*.75,w*.62,.7,.7,1.4,'#8a6a45');for(let i=0;i<2;i++)box(-w*.24,(i-.5)*.75,w*.6,.7,.65,2.05,'#7a5a3a');return true}

  /* --- power station --- */
  if(k==='turbinehall'){box(0,0,w,d,h,0,colour);const rib='#a3a9ac';
    for(let x=-w/2+3;x<w/2-1;x+=5)for(const s of[-1,1])box(x,s*(d/2+.04),.25,.1,h,0,rib);
    for(const s of[-1,1])box(0,s*(d/2+.07),w*.96,.08,2.2,h-3.4,'#3a4c58');   // clerestory windows
    put(0,0,{shape:'gable',len:w+.6,depth:d+.6,height:d*.09,lift:h,colour:'#7c8386'});box(0,0,w*.6,1.6,1,h+d*.09-.3,'#8e9496');
    box(w/2+.05,0,.1,d*.35,h*.5,0,'#55606a');box(0,d/2+.08,w*.9,.06,1,1,'#2f6a96');return true}
  if(k==='boilerhall'){box(0,0,w,d,h,0,colour);const rib='#979ca0';
    for(let x=-w/2+3;x<w/2-1;x+=4.5)for(const s of[-1,1])box(x,s*(d/2+.04),.25,.1,h,0,rib);
    for(const f of[.3,.62,.9])for(const s of[-1,1])box(0,s*(d/2+.07),w*.92,.08,1.3,h*f,'#3a4c58');
    box(0,0,w+.5,d+.5,.6,h,'#8e9398');box(-w*.18,0,w*.4,d*.5,5,h+.6,'#a3a8ac');box(w*.25,0,w*.18,d*.3,3,h+.6,'#9a9fa3');
    box(w/2+2.4,-d*.3,4.8,4.8,h+4,0,'#c9b79a');box(w/2+2.4,-d*.3+2.45,4.4,.08,h,0,'#3a4c58');return true}
  if(k==='precip'){const lift=h*.35;for(const i of[-1,1])for(const j of[-1,1])box(i*(w/2-.6),j*(d/2-.6),.8,.8,lift,0,'#6f7376');
    const nh=Math.max(2,Math.round(w/6));for(let i=0;i<nh;i++){const x=-w/2+(i+.5)*w/nh;box(x,0,w/nh*.8,d*.8,lift*.35,lift*.65,colour);box(x,0,w/nh*.45,d*.45,lift*.3,lift*.35,colour)}
    box(0,0,w,d,h-lift,lift,colour);box(0,0,w+.4,d+.4,.4,h,'#7a7f83');for(let x=-w/2+2;x<w/2;x+=4)box(x,d/2+.04,.2,.1,h-lift,lift,'#7d8488');return true}
  if(k==='duct'){box(0,0,w,d,h*.3,h*.7,colour);for(const i of[-1,1])box(i*(w/2-1),0,.6,d*.8,h*.7,0,'#6f7376');return true}
  if(k==='gallery'){const n=Math.max(5,Math.round(w/3)),seg=w/n,h0=3;
    for(let i=0;i<n;i++){const x=-w/2+(i+.5)*seg,z=h0+(h-h0-2.4)*(i+.5)/n;box(x,0,seg+.08,d,2.4,z,colour);box(x,0,seg+.08,d+.2,.15,z+2.4,'#7a8084');
      if(i%4===2)for(const s of[-1,1])box(x,s*(d/2-.3),.4,.4,z,0,'#6a6e70')}
    return true}
  if(k==='stacker'){for(const s of[-1,1])box(0,s*3,w,.3,.25,0,'#3b3d40');const at=((tone%5)/4-.5)*w*.6,a=.5+(tone%3)*.35;
    box(at,0,8,7,2,0,colour);box(at,0,3.5,3.5,h*.5,2,colour);box(at,0,5,4,2.4,h*.5+2,'#e2e0da');
    const cs=Math.cos(a),sn=Math.sin(a),arm=(u,len,dep,hgt,lift,c)=>put(at+u*cs,u*sn,{len,depth:dep,height:hgt,lift,colour:c,yaw:b.rot+a});
    arm(14,30,1.6,1.6,h*.62,colour);arm(-9,10,3,3,h*.5+1,'#6a6e70');arm(28,3.4,3.4,3.4,h*.5,'#5a5e5a');return true}
  if(k==='switchyard'){box(0,0,w,d,h*.01+.06,0,'#9b968a');const rows=Math.max(2,Math.round(d/12)),bays=Math.max(2,Math.round(w/14)),mt='#8a8f93';
    for(let j=0;j<rows;j++){const y=-d/2+(j+.5)*d/rows;
      for(let i=0;i<=bays;i++){const x=-w/2+2+i*(w-4)/bays;for(const s of[-1,1])box(x,y+s*1.6,.6,.6,h,0,mt);box(x,y,.7,4,.7,h-.7,mt);for(const s of[-1,0,1])box(x,y+s*1.3,.15,.15,1.4,h-2.1,'#c8c2b0')}   // gantries and insulators
      for(const s of[-1,0,1])box(0,y+s*1.3,w-4,.1,.1,h-2.2,'#7a6a5a');   // busbars
      for(let i=0;i<bays;i++){const x=-w/2+2+(i+.5)*(w-4)/bays;box(x,y+3.2,1.4,1,2.6,0,'#7a8088');box(x,y+3.2,1,.6,1.6,2.6,'#c8c2b0')}}   // breakers
    for(const s of[-1,1])box(0,s*(d/2-.1),w,.1,2.4,0,'#7d7f80');return true}
  if(k==='pylon'){const n=6,top=h*.74,seg=top/n;
    for(let i=0;i<n;i++){const half=w/2*(1-i/n*.75);for(const a of[-1,1])for(const c of[-1,1])box(a*half,c*half,.25,.25,seg+.05,i*seg,colour);box(0,0,half*2,.12,.12,i*seg+seg*.9,colour);box(0,0,.12,half*2,.12,i*seg+seg*.9,colour)}
    const tw=w*.13;for(const a of[-1,1])for(const c of[-1,1])box(a*tw,c*tw,.22,.22,h-top,top,colour);
    for(const[f,L]of[[.76,w*1.9],[.87,w*1.5],[.97,w*1.1]]){box(0,0,.4,L,.4,h*f,colour);for(const sd of[-1,1])box(0,sd*(L/2-.2),.12,.12,1.8,h*f-1.8,'#c8c2b0')}
    box(0,0,.12,.12,1.2,h,colour);return true}
  if(k==='bund'){for(const s of[-1,1]){box(0,s*(d/2-.15),w,.3,h,0,colour);box(s*(w/2-.15),0,.3,d,h,0,colour)}box(0,0,w,d,.06,0,'#8f8c84');return true}
  if(k==='cooling'){const R=w/2,th=.8,rad=t=>R*(t<th?.6+.4*Math.pow((th-t)/th,2):.6+.07*Math.pow((t-th)/(1-th),1.5)),legs=7,n=12;
    cyl(0,0,w*.96,legs,0,'#4e4f4c');for(let i=0;i<16;i++){const a=i/16*6.2832;box(Math.cos(a)*R*.97,Math.sin(a)*R*.97,1,1,legs,0,colour)}
    for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,z0=legs+(h-legs)*t0;cyl(0,0,rad((t0+t1)/2)*2,(h-legs)/n+.05,z0,i>=n-2?'#a9a7a0':colour)}
    cyl(0,0,rad(1)*1.84,.08,h,'#3a3b3a');return true}
  if(k==='stack'){const n=8,seg=h/n;for(let i=0;i<n;i++){const top=i>=n-2;cyl(0,0,w*(1-i*.045),seg+.05,i*seg,top?(i%2?'#e8e6e0':'#b8473a'):colour)}
    cyl(0,0,w*.62,.4,h,'#2f302f');for(const f of[.5,.82])cyl(0,0,w*(1-f*n*.045)+1.4,.3,f*h,'#6a6d70');return true}

  /* --- sewage works --- */
  if(k==='clarifier'){cyl(0,0,w,h,0,colour);cyl(0,0,w-1.2,.06,h,'#4d6b64');cyl(0,0,2.2,1.4,h,'#9a9d9a');
    const a=(tone%6)*.9;yawed(a,w/4,0,w/2-.6,1.4,.5,h+.9,'#8a8d88');for(const s of[-1,1])yawed(a,w/4,s*.65,w/2-.6,.06,.9,h+1.4,'#d6b52c');yawed(a,w/2-.9,0,1.6,1.8,1,h+.2,'#6a6e70');
    return true}
  if(k==='basin'){box(0,0,w,d,h,0,colour);const water=tone%2?'#6f6d55':'#4d6b64';box(0,0,w-1,d-1,.05,h,water);
    if(d>=10){const lanes=Math.max(2,Math.round(d/7));for(let i=1;i<lanes;i++)box(0,-d/2+i*d/lanes,w-1,.3,.35,h,colour)}
    box(0,d/2+.9,w,1.6,.2,h,'#9a9d9a');for(const o of[.2,1.7])box(0,d/2+o,w,.06,.9,h+.2,'#d6b52c');   // walkway and handrails
    return true}
  if(k==='tfilter'){cyl(0,0,w,h,0,colour);cyl(0,0,w-1,.08,h,'#6f6a5c');cyl(0,0,1.4,1.8,h,'#8a8d88');
    const a=(tone%5)*.6;for(const q of[0,Math.PI/2])yawed(a+q,0,0,w-1.6,.35,.35,h+.6,'#6a6e70');return true}
  if(k==='digester'){cyl(0,0,w,h,0,colour);put(0,0,{shape:'dome',len:w,depth:w,height:w*.3,lift:h,colour:'#a9a9a2'});cyl(0,0,1.4,1.2,h+w*.28,'#7a7d80');
    box(w/2+1.4,0,2.6,2.6,h+1.2,0,'#8e9398');for(let i=1;i<4;i++)cyl(0,0,w+.15,.12,i*h/4,'#9a9a94');return true}
  if(k==='gasholder'){cyl(0,0,w,h*.7,0,colour);put(0,0,{shape:'dome',len:w,depth:w,height:h*.3,lift:h*.7,colour});cyl(0,0,w+.6,.3,0,'#8a8d88');return true}
  if(k==='inlet'){box(-w*.15,0,w*.6,d,h,0,colour);put(-w*.15,0,{shape:'gable',len:w*.6+.4,depth:d+.4,height:1.4,lift:h,colour:'#6e6a62'});
    box(w*.3,0,w*.4,d*.45,1.2,0,'#a6a8a3');box(w*.3,0,w*.4-.6,d*.3,.05,1.2,'#5a5a46');for(let i=0;i<3;i++)box(w*.18+i*w*.1,0,.5,d*.5,2.2,1.2,'#5f6a72');
    for(const s of[-1,1])box(w*.3,s*(d*.225+.3),w*.4,.06,.9,1.4,'#d6b52c');return true}
  if(k==='beds'){const nx=Math.max(2,Math.round(w/12)),ny=Math.max(1,Math.round(d/10));
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=-w/2+(i+.5)*w/nx,y=-d/2+(j+.5)*d/ny;box(x,y,w/nx-.6,d/ny-.6,h*.5,0,['#5a4a38','#6f5d45','#7d6b52'][(i+j+tone)%3])}
    for(let i=0;i<=nx;i++)box(-w/2+i*w/nx,0,.3,d,h,0,colour);for(let j=0;j<=ny;j++)box(0,-d/2+j*d/ny,w,.3,h,0,colour);return true}

  /* --- hospital --- */
  if(k==='hospital'){const floors=Math.max(1,Math.round(h/3.6)),fh=h/floors;
    box(0,0,w,d,h,0,colour);box(0,0,w+.6,d+.6,.8,0,'#bdb9ae');   // plinth
    for(let i=0;i<floors;i++)for(const s of[-1,1]){box(0,s*(d/2+.03),w*.94,.1,1.4,i*fh+1.05,'#38505c');box(0,s*(d/2+.05),w*.95,.08,.18,i*fh+fh-.25,'#cfcbc0')}
    for(const s of[-1,1])box(s*(w/2+.03),0,.1,d*.6,h*.9,.5,'#38505c');
    box(0,0,w+.5,d+.5,.6,h,'#d4d2ca');box(w*.18,0,w*.22,d*.55,3,h+.6,'#8d9092');for(let i=0;i<5;i++)box(w*.18,0,w*.22+.04,d*.55+.04,.12,h+1+i*.5,'#7a7d80');   // louvred plant room
    for(const s of[-1,1])box(s*(w/2-3),0,4,5,2.8,h+.6,'#c9c7bf');   // stair cores
    if(w>40){box(0,d/2+4,12,8,.45,3.8,'#c9c7bf');for(const i of[-1,1])cyl(i*5,d/2+7.4,.4,3.8,0,'#9a9d9e');box(0,d/2+.06,8,.1,3.4,0,'#2f4655');   // main entrance canopy and glazed doors
      box(-w*.3,d/2+.07,3,.08,.9,h-2.6,'#c8302b');box(-w*.3,d/2+.07,.9,.08,3,h-3.6,'#c8302b')}
    return true}
  if(k==='aande'){box(0,0,w,d,h,0,colour);box(0,0,w+.5,d+.5,.5,h,'#d4d2ca');for(const s of[-1,1])box(0,s*(d/2+.03),w*.9,.1,1.3,3.9,'#38505c');
    box(-w*.2,d/2+5,w*.55,10,.45,4.4,'#c9c7bf');for(const i of[-1,1])for(const j of[4,9.6])cyl(-w*.2+i*w*.24,d/2+j,.4,4.4,0,'#9a9d9e');   // ambulance canopy
    for(const i of[-1,1]){const x=-w*.2+i*3.2;box(x,d/2+6,2.3,6,2.2,.4,'#f2f1ea');box(x,d/2+3.2,2.2,.1,1.2,1,'#d6b52c');box(x,d/2+6,2.34,6.04,.3,1.4,'#2f6a3a')}
    box(w*.25,d/2+.06,4,.1,2.8,0,'#2f4655');box(w*.25,d/2+.08,4.4,.08,.8,3,'#c8302b');return true}

  /* --- radio station --- */
  if(k==='mast'){const n=12,seg=h/n,base=w/2;
    for(let i=0;i<n;i++){const half=base*(1-i/n*.8),col=i>=n-4?(i%2?'#e8e8e4':'#c8362c'):'#a9adb0';
      const P=[0,2.0944,4.1888].map(a=>[Math.cos(a+1.5708)*half,Math.sin(a+1.5708)*half]);
      for(const[x,y]of P)box(x,y,.28,.28,seg+.05,i*seg,col);
      for(let e=0;e<3;e++){const p=P[e],q=P[(e+1)%3],L=Math.hypot(q[0]-p[0],q[1]-p[1]),a=Math.atan2(q[1]-p[1],q[0]-p[0]);put((p[0]+q[0])/2,(p[1]+q[1])/2,{len:L,depth:.12,height:.12,lift:i*seg+seg*.95,colour:'#9a9d9f',yaw:b.rot+a})}}
    for(const f of[.58,.78,.93]){const z=h*f,half=base*(1-f*.8)+.6;for(let s=0;s<3;s++){const a=s*2.0944+.3;box(Math.cos(a)*half,Math.sin(a)*half,.35,.7,1.8,z,'#e8e6e0')}
      cyl(0,0,half*2+.6,.15,z-.2,'#8a8d90')}
    box(base*.4,0,.5,1.2,1.2,h*.68,'#d8d6d0');box(-base*.3,base*.2,.5,1,1,h*.5,'#d8d6d0');   // microwave dishes
    box(0,0,.3,.3,h*.06,h,'#d8d8d4');box(0,0,.5,.5,.3,h*1.06,'#c8362c');return true}
  if(k==='monopole'){cyl(0,0,w,h*.5,0,colour);cyl(0,0,w*.8,h*.5,h*.5,colour);cyl(0,0,w*.6+1.8,.2,h-2.4,'#8a8d90');for(let s=0;s<3;s++){const a=s*2.0944;box(Math.cos(a)*(w*.3+.9),Math.sin(a)*(w*.3+.9),.3,.6,2,h-2.2,'#e8e6e0')}return true}
  if(k==='shelter'){box(0,0,w,d,h,.3,colour);box(0,0,w+.2,d+.2,.15,h+.3,'#9a9d9e');box(-w*.3,d/2+.03,1,.08,2.1,.3,'#6a6e70');for(const x of[.1,.3])box(x*w,d/2+.25,.9,.5,.9,1,'#d0d0ca');for(const x of[-.4,.4])box(x*w,0,.4,d,.3,0,'#7a7a76');return true}
  if(k==='cablebridge'){box(0,0,w,d,.2,h,colour);box(0,0,w,d,.06,h+.5,colour);for(let x=-w/2+.4;x<=w/2;x+=3)box(x,0,.15,.15,h,0,'#6a6e70');return true}
  if(k==='generator'){box(0,0,w,d,h,.2,colour);box(0,0,w+.4,d+.4,.2,0,'#8a8a86');for(let x=-w/2+.6;x<w/2;x+=.5)box(x,d/2+.03,.06,.06,h*.6,.6,'#3a4a38');cyl(w*.35,0,.25,1.2,h+.2,'#3a3b3d');return true}
  if(k==='dish'){box(0,0,w*.35,w*.35,h*.45,0,'#8a8d90');put(0,0,{shape:'dome',len:w,depth:w,height:w*.22,lift:h*.45,colour});box(0,0,.12,.12,w*.45,h*.45+w*.1,'#8a8d90');return true}

  /* --- airport --- */
  if(k==='runway'){box(0,0,w,d,h,0,colour);const L='#ecebe6',z=h;
    for(const s of[-1,1])box(0,s*(d/2-1.2),w-4,.9,.04,z,L);   // edge lines
    for(let x=-w/2+80;x<w/2-80;x+=50)box(x,0,30,.9,.04,z,L);   // centreline
    for(const s of[-1,1]){const e=s*(w/2-4),nk=d>=40?8:d>=30?6:4;
      for(let j=0;j<nk;j++){const y=((j+.5)/nk-.5)*(d-6);if(Math.abs(y)<2.5)continue;box(e-s*15,y,30,1.8,.04,z,L)}   // threshold stripes
      box(e-s*42,0,4,d*.24,.04,z,L);box(e-s*48,0,4,d*.24,.04,z,L);   // runway number (two blocks)
      for(const[at,nb]of[[150,3],[300,0],[450,2],[600,2],[750,1],[900,1]]){if(at>w/2-60)continue;const x=e-s*at;
        if(!nb){for(const j of[-1,1])box(x,j*d*.27,45,Math.min(9,d*.18),.04,z,L);continue}
        for(const j of[-1,1])for(let q=0;q<nb;q++)box(x,j*(d*.16+q*2.6),22.5,1.8,.04,z,L)}}
    return true}
  if(k==='taxiway'){box(0,0,w,d,h,0,colour);box(0,0,w,.3,.04,h,'#e0b828');for(const s of[-1,1])for(const o of[0,.45])box(0,s*(d/2-1-o),w,.15,.04,h,'#e0b828');return true}
  if(k==='apron'){box(0,0,w,d,h,0,colour);for(let x=-w/2+10;x<w/2-1;x+=10)box(x,0,.08,d,.02,h,'#8a8b86');for(let y=-d/2+10;y<d/2-1;y+=10)box(0,y,w,.08,.02,h,'#8a8b86');
    for(let x=-w/2+30;x<w/2-20;x+=48){box(x,6,.3,d-12,.03,h+.01,'#e0b828');box(x,-d/2+14,6,.3,.03,h+.01,'#e0b828')}   // stand lead-in lines and stop bars
    box(0,d/2-3,w-4,.3,.03,h+.01,'#e0b828');return true}
  if(k==='plane'){const L=w,span=d,f=Math.max(2.4,L*.095),liv=['#1f4e8a','#b8322c','#2f7a3a','#e0a020','#5a2f7a'][tone%5],white='#eceae4',grey='#c3c7c9',dark='#2b2e31',z=1.5;
    box(-L*.04,0,L*.7,f,f,z,white);box(L*.36,0,L*.1,f*.9,f*.82,z+.1,white);box(L*.45,0,L*.05,f*.65,f*.55,z+.3,white);box(L*.42,0,L*.05,f*.7,.3,z+f*.6,dark);   // fuselage, nose, cockpit
    box(-L*.44,0,L*.18,f*.72,f*.7,z+f*.22,white);box(-L*.04,0,L*.7+.02,f+.04,f*.12,z+f*.3,liv);for(const s of[-1,1])box(-L*.04,s*(f/2+.02),L*.66,.05,.22,z+f*.6,dark);
    for(const s of[-1,1]){box(L*.03,s*(f/2+span*.1),L*.17,span*.2,.35,z+.1,grey);box(-L*.04,s*(f/2+span*.3),L*.11,span*.2,.3,z+.25,grey);box(-L*.09,s*(span/2-.4),L*.05,.8,.28,z+.4,grey);   // swept wings
      box(L*.09,s*(f/2+span*.12),L*.13,f*.55,f*.55,z-f*.42,grey);box(L*.155,s*(f/2+span*.12),.2,f*.48,f*.48,z-f*.38,dark)}   // engines
    box(-L*.43,0,L*.11,.4,f*1.1,z+f*.75,liv);box(-L*.47,0,L*.07,.36,f*.9,z+f*1.8,liv);for(const s of[-1,1])box(-L*.46,s*span*.1,L*.08,span*.14,.22,z+f*.55,grey);   // fin and tailplane
    box(L*.38,0,.3,.3,z,0,dark);for(const s of[-1,1])box(0,s*f*.7,.8,.5,z,0,dark);return true}
  if(k==='terminal'){box(0,0,w,d,h,0,colour);box(0,d/2+.04,w*.96,.1,h*.7,1,'#3a5262');box(0,-d/2-.04,w*.6,.1,h*.45,1,'#3a5262');
    box(0,0,w+3,d+3,.6,h,'#8e9396');box(0,-d/2-4,w*.7,8,.45,h*.55,'#b9bcbd');for(const i of[-1,0,1])cyl(i*w*.3,-d/2-7.4,.5,h*.55,0,'#7a7d80');
    box(w*.2,0,8,6,2,h+.6,'#9a9d9e');box(-w*.25,0,6,5,1.6,h+.6,'#9a9d9e');
    const nb=Math.max(1,Math.round(w/32));for(let i=0;i<nb;i++){const x=((i+.5)/nb-.5)*w*.85;cyl(x,d/2+2.5,4,3.4,3.8,'#cfd0cc');box(x,d/2+12,3,18,3,4,'#d9dad6');cyl(x,d/2+17,.6,4,0,'#8a8d90');box(x,d/2+17,2.6,1.4,1.2,.2,'#3a3d40');box(x,d/2+21.5,3.6,3,3.2,3.9,'#cfd0cc')}
    return true}
  if(k==='tower'){const sh=h*.78;box(0,0,w*2.4,w*1.8,4,0,'#cfcdc5');box(0,0,w*2.4,.1,1.4,1.6,'#3a5262');cyl(0,0,w,sh,0,colour);cyl(0,0,w*1.5,.8,sh-2.2,'#bdbbb3');
    cyl(0,0,w*1.8,1.2,sh-1.2,'#b9b7b0');cyl(0,0,w*1.95,h*.12,sh,'#2e4654');cyl(0,0,w*2.15,.5,sh+h*.12,'#d4d2ca');box(.4,0,.15,.15,4,sh+h*.12+.5,'#d8d8d4');box(-.6,.4,2.6,.3,.6,sh+h*.12+1.2,'#d8d8d4');return true}
  if(k==='hangar'){box(0,0,w,d,h,0,colour);put(0,0,{shape:'gable',len:w+.4,depth:d+.4,height:d*.1,lift:h,colour:'#8d9396'});put(0,0,{shape:'gable',len:w+.4,depth:d*.6,height:d*.05,lift:h+d*.05,colour:'#8d9396'});
    const n=Math.max(4,Math.round(w/7));for(let i=0;i<n;i++)box(-w/2+(i+.5)*w/n,d/2+.06,w/n-.2,.12,h*.9,0,i%2?'#9ea4a7':'#b0b6b9');
    box(-w/2-2,0,4,d*.8,h*.4,0,'#b9bcbd');for(const y of[-.2,.2])box(-w/2-4.03,y*d,.08,2,1,1.4,'#2d3d46');return true}
  if(k==='firestation'){box(0,0,w,d,h,0,colour);box(0,0,w+.4,d+.4,.4,h,'#bdbbb3');const n=Math.max(3,Math.round(w/7));
    for(let i=0;i<n;i++)box(-w/2+(i+.5)*w/n,d/2+.05,w/n*.75,.1,h*.62,0,'#b8322c');box(0,d/2+.07,w*.9,.06,.7,h*.75,'#b8322c');
    box(w/2-2,-d/2+2,4,4,h+6,0,colour);box(w/2-2,-d/2+2,4.4,4.4,.4,h+6,'#bdbbb3');return true}
  if(k==='windsock'){box(0,0,.15,.15,h,0,'#d8d8d4');for(let i=0;i<5;i++)box(.4+i*.62,0,.62,.9-i*.1,.9-i*.1,h-.9+i*.05,i%2?'#f0f0ea':colour);return true}
  if(k==='applights'){for(let x=-w/2+15;x<w/2;x+=30){const far=(x+w/2)/w;box(x,0,.3,.3,h+far*2,0,colour);box(x,0,.6,.6,.4,h+far*2,'#e8e6d0');
      if(Math.abs(((x+w/2)%150)-15)<1)box(x,0,.3,d+8,.3,h+far*2-.3,colour)}
    return true}
  if(k==='radar'){for(const i of[-1,1])for(const j of[-1,1])box(i*w*.35,j*w*.35,.3,.3,h,0,'#9a9d9f');for(const f of[.3,.6,.9])box(0,0,w*.75,w*.75,.15,h*f,'#9a9d9f');
    box(0,0,w,w,.4,h,'#8a8d90');cyl(0,0,1.2,1.4,h+.4,'#6a6e70');yawed((tone%7)*.8,0,0,.6,w*1.6,2.2,h+1.8,'#d8d8d4');box(w*.8,w*.8,4,3,3,0,colour);return true}

  /* --- farm --- */
  if(k==='silo'){cyl(0,0,w,h,0,colour);for(let z=1.5;z<h;z+=1.6)cyl(0,0,w+.14,.1,z,'#7f7a6e');put(0,0,{shape:'dome',len:w,depth:w,height:w*.45,lift:h,colour:'#a9aeb1'});
    box(w/2+.2,0,.8,.8,h,0,'#9a958a');box(w/2+.75,.6,.25,.6,h-1,1,'#6a6e70');return true}
  if(k==='grainbin'){cyl(0,0,w,h,0,colour);for(let z=.9;z<h;z+=.9)cyl(0,0,w+.08,.08,z,z%1.8<.9?'#b4b8b9':'#dadcdc');put(0,0,{shape:'cone',len:w*1.05,depth:w*1.05,height:w*.3,lift:h,colour:'#b7bbbc'});
    cyl(0,0,1.2,.6,h+w*.3-.4,'#9a9ea0');box(0,w/2+.04,1.2,.1,1.8,.2,'#6a6e70');box(w*.4,-w*.3,.6,.6,h+w*.3+2,0,'#9a9ea0');return true}
  if(k==='cattleshed'){box(0,0,w,d,1.3,0,'#a9a69c');box(0,0,w,d,h-1.3,1.3,colour);for(let x=-w/2+.2;x<w/2;x+=.45)for(const s of[-1,1])box(x,s*(d/2+.03),.2,.06,h-1.5,1.4,'#5f5548');
    put(0,0,{shape:'gable',len:w+.6,depth:d+1.2,height:d*.18,lift:h,colour:'#8a8d86'});box(0,0,w+.6,.8,.4,h+d*.18-.1,'#6a6d68');
    for(const s of[-1,1])box(s*(w/2+.05),0,.1,d*.35,h*.8,0,'#5a5148');return true}
  if(k==='slurry'){cyl(0,0,w,h,0,colour);cyl(0,0,w-.5,.06,h,'#4a3f30');box(w/2+.6,0,1.2,1.2,h+.8,0,'#6a6e70');return true}
  if(k==='tractor'){box(.3,0,w*.55,d*.55,1,1,colour);box(-w*.18,0,w*.32,d*.8,1.8,1.2,'#2b343c');box(-w*.18,0,w*.36,d*.84,.12,3,colour);
    for(const s of[-1,1]){box(-w*.22,s*(d/2-.3),1.6,.55,1.6,0,'#1f2022');box(w*.3,s*(d/2-.4),.9,.4,.9,0,'#1f2022')}cyl(w*.28,.3,.12,1,2,'#3a3b3d');return true}

  /* --- market --- */
  if(k==='plaza'){box(0,0,w+.8,d+.8,h*.7,0,'#c2bdb2');box(0,0,w,d,h,0,colour);
    for(let x=-w/2+5;x<w/2-1;x+=5)box(x,0,.1,d,.02,h,'#8d857a');for(let y=-d/2+5;y<d/2-1;y+=5)box(0,y,w,.1,.02,h,'#8d857a');return true}
  if(k==='mstall'){const pal=[['#b8322c','#efece4'],['#2f6a3a','#efece4'],['#2f5f97','#efece4'],['#d1a12b','#efece4'],['#8a3f7a','#e9dfc9']][tone%5];
    for(const i of[-1,1])for(const j of[-1,1])box(i*(w/2-.1),j*(d/2-.1),.1,.1,h,0,'#4a4a48');box(0,d*.15,w-.3,d*.5,.85,0,colour);
    const n=6;for(let i=0;i<n;i++)put(-w/2+(i+.5)*w/n,0,{shape:'gable',len:w/n+.02,depth:d+.5,height:.45,lift:h,colour:pal[i%2]});
    for(let i=0;i<3;i++)box((i-1)*w*.3,d*.15,w*.24,d*.3,.25,.85,['#c9a02b','#9a3a2c','#5f8a3a','#d8762a','#6a2a4a'][(tone+i)%5]);return true}
  if(k==='markethall'){const fh=h*.42,n=Math.max(3,Math.round(w/4));
    for(let i=0;i<=n;i++)for(const j of[-1,1])box(-w/2+.4+i*(w-.8)/n,j*(d/2-.4),.7,.7,fh,0,colour);   // open arcade
    box(0,0,w*.55,d*.4,fh,0,'#8a8478');box(0,0,w,d,h-fh,fh,colour);box(0,0,w+.4,d+.4,.45,fh,'#e8e0cc');
    for(let i=0;i<n;i++)for(const s of[-1,1])box(-w/2+(i+.5)*w/n,s*(d/2+.03),w/n*.42,.08,1.8,fh+1.2,'#2d3d46');
    put(0,0,{shape:'gable',len:w+.6,depth:d+.6,height:d*.32,lift:h,colour:'#6a4a3e'});
    const tz=h+d*.16;box(0,0,3.4,3.4,4,tz,'#e8e0cc');for(const s of[-1,1])box(0,s*1.75,1.4,.08,1.4,tz+1.8,'#f6f3ea');put(0,0,{shape:'cone',len:4.4,depth:4.4,height:3.8,lift:tz+4,colour:'#5f8a7a'});return true}
  if(k==='tree'){const g=['#4d6b35','#56763a','#45632f','#5f7d3f'][tone%4];cyl(0,0,Math.max(.3,w*.07),h*.42,0,'#5a4a3a');
    cyl(0,0,w*.86,h*.16,h*.34,g);put(0,0,{shape:'dome',len:w,depth:w,height:h*.5,lift:h*.48,colour:g});put(w*.15,-w*.1,{shape:'dome',len:w*.6,depth:w*.6,height:h*.36,lift:h*.62,colour:g});return true}
  if(k==='lamppost'){cyl(0,0,w,h,0,colour);box(.45,0,.9,.1,.1,h-.1,colour);box(.85,0,.5,.3,.25,h-.35,'#efeee0');return true}
  if(k==='bench'){box(0,0,w,d*.7,.08,.45,colour);box(0,-d*.4,w,.08,.45,.55,colour);for(const i of[-1,1])box(i*(w/2-.1),0,.08,d*.8,.45,0,'#3a3d40');return true}

  /* --- fuel station --- */
  if(k==='fuel'){const hh=Math.max(4.4,h),n=Math.max(1,Math.round(w/6.5)),brand=['#c8362c','#1f6aa5','#2f7a3a','#e0a020'][tone%4];
    for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n;box(x,0,1.3,d*.72,.22,0,'#b9b6ad');cyl(x,0,.45,hh,.22,'#e8e6e0');
      for(const j of[-1,1]){box(x,j*d*.2,.75,1.1,1.75,.22,'#e8e6e0');box(x,j*d*.2,.78,1.13,.35,1.6,brand);box(x,j*d*.2,.8,.5,.5,1.1,'#26323a')}
      for(const j of[-1,1])cyl(x,j*(d*.36-.2),.3,.9,.22,'#e0c030')}
    box(0,0,w,d,.95,hh,'#f0eee8');box(0,0,w+.06,d+.06,.5,hh+.3,brand);box(0,0,w*.9,d*.85,.04,hh-.04,'#fbfbf6');return true}
  if(k==='fuelshop'){const brand=['#c8362c','#1f6aa5','#2f7a3a','#e0a020'][tone%4];box(0,0,w,d,h,0,colour);box(0,d/2+.04,w*.78,.08,h*.62,.3,'#3a4f5c');box(-w*.2,d/2+.06,1.8,.08,2.3,0,'#26323a');
    box(0,0,w+.5,d+.5,.8,h,brand);box(w*.25,-d*.2,1.4,1,.9,h+.8,'#cfcfca');box(-w*.2,0,1.2,.8,.7,h+.8,'#cfcfca');
    box(w/2+.8,d*.25,1.2,.8,1.1,0,'#e8e6e0');box(w/2+.8,-d*.15,1.2,1,1.6,0,'#9a9d9e');return true}
  if(k==='totem'){for(const i of[-1,1])box(i*w*.35,0,.25,.25,h*.3,0,'#8a8d90');box(0,0,w,d,h*.7,h*.3,colour);for(let i=0;i<3;i++)box(0,d/2+.03,w*.8,.06,h*.12,h*.36+i*h*.15,'#26323a');box(0,d/2+.03,w*.9,.06,h*.12,h*.84,'#f0eee8');return true}
  if(k==='carwash'){for(const s of[-1,1])box(0,s*(d/2-.15),w,.3,h,0,colour);box(0,0,w,d,.4,h,colour);box(0,0,w+.2,d+.2,.3,h+.4,'#1f6aa5');
    for(const x of[-.2,.2])cyl(x*w,0,.9,h*.8,.1,'#2f5f97');box(-w/2-.2,0,.3,d,.8,h-.8,'#e0c030');return true}

  /* --- school --- */
  if(k==='pitchlines'){box(0,0,w,d,h,0,colour);const L='#efeee4',z=h,lw=.12;for(let i=0;i<10;i++)box(-w/2+(i+.5)*w/10,0,w/10,d,.01,z,i%2?'#4a7339':colour);
    for(const s of[-1,1]){box(0,s*(d/2-1),w-2,lw,.02,z+.01,L);box(s*(w/2-1),0,lw,d-2,.02,z+.01,L);
      const bx=Math.min(16.5,w*.16),by=Math.min(40,d*.62);box(s*(w/2-1-bx),0,lw,by,.02,z+.01,L);for(const j of[-1,1])box(s*(w/2-1-bx/2),j*by/2,bx,lw,.02,z+.01,L);
      for(const j of[-1,1])box(s*(w/2-1),j*3.66,.12,.12,2.44,z,'#f4f4f0');box(s*(w/2-1),0,.12,7.32,.12,z+2.32,'#f4f4f0');box(s*(w/2-1.8),0,1.6,7.4,.06,z+2.3,'#d8d8d4')}   // penalty areas and goals
    box(0,0,lw,d-2,.02,z+.01,L);for(let i=0;i<12;i++){const a=i/12*6.2832;put(Math.cos(a)*9.15,Math.sin(a)*9.15,{len:4.8,depth:lw,height:.02,lift:z+.01,colour:L,yaw:b.rot+a+1.5708})}
    return true}
  if(k==='runtrack'){const R=d/2,lane=Math.min(9,d*.14),c=w/2-R;box(0,0,w-2*R,d,h,0,colour);box(0,0,w-2*R,d-2*lane,h+.01,0,'#4f7a3f');
    for(const s of[-1,1]){for(let i=0;i<10;i++){const a=-1.5708+(i+.5)/10*3.1416,rr=R-lane/2;put(s*(c+Math.cos(a)*rr),Math.sin(a)*rr*1,{len:lane,depth:rr*3.1416/10+.4,height:h,lift:0,colour,yaw:b.rot+(s>0?a:Math.PI-a)})}
      put(s*c,0,{shape:'cyl',len:(R-lane)*2,depth:(R-lane)*2,height:h+.01,lift:0,colour:'#4f7a3f'})}
    for(const s of[-1,1])for(let q=1;q<4;q++)box(0,s*(R-q*lane/4),w-2*R,.08,.02,h,'#efeee4');return true}
  if(k==='court'){box(0,0,w,d,h,0,colour);const L='#efeee4';for(const s of[-1,1]){box(0,s*(d/2-.5),w-1,.1,.02,h,L);box(s*(w/2-.5),0,.1,d-1,.02,h,L);
      box(s*(w/2-1.2),0,.15,.15,3.05,h,'#5a5e62');box(s*(w/2-1.4),0,.1,1.8,1.1,h+2.9,'#f4f4f0');box(s*(w/2-3.6),0,5.8,.1,.02,h,L)}box(0,0,.1,d-1,.02,h,L);return true}
  if(k==='bikeshed'){for(let x=-w/2+.2;x<=w/2;x+=w/3)box(x,-d/2+.15,.12,.12,h,0,'#5a5e62');put(0,0,{shape:'gable',len:w,depth:d,height:.4,lift:h-.2,colour});box(0,-d/2+.1,w,.06,1.2,.9,'#7f9aa6');
    for(let x=-w/2+.6;x<w/2;x+=.8)box(x,0,.08,1.6,1,0,'#2b2d30');return true}
  if(k==='flagpole'){cyl(0,0,.25,h,0,colour);box(.7,0,1.4,.04,.9,h-1,['#c8362c','#1f4e8a','#2f7a3a','#e0a020'][tone%4]);box(0,0,.6,.6,.4,0,'#a9a69c');return true}
  return false;
}

/* --- the twelve layouts --- */
// Local x runs along the site's rotation and y across it (docks: water on the +y side).
Object.assign(SITES.dock,{note:'A quay with bollards, fenders and crane rails; ship-to-shore cranes with booms over the water; container blocks with yard gantry cranes and floodlight masts; transit sheds, offices, a truck gate and a fenced yard. Turn the site so +y faces the water.',
  gen(S){const{B,M,Rd,Wl,s,r}=S,len=Math.round((110+90*s)/6)*6,nc=s<.9?2:s<1.4?3:4,blocksY=s<.9?2:3,bays=5,blockL=bays*12.9,gap=14,nb=Math.max(1,Math.floor((len+gap)/(blockL+gap))),back=-60-blocksY*32;
    const gx=Math.round(len*.28);
    Rd('road',[[-len/2-40,back-22],[len/2+40,back-22]]);Rd('road',[[gx,back-22],[gx,back-6]]);
    B('quay',0,-17,0,len+8,34,.5);
    for(let i=0;i<nc;i++)B('portcrane',((i+.5)/nc-.5)*len*.82,-11,0,14,18,44+4*s);
    for(let bi=0;bi<blocksY;bi++){const yc=-46-bi*32;
      for(let bx=0;bx<nb;bx++){const xc=((bx+.5)/nb-.5)*(nb*(blockL+gap)-gap);
        for(let c=0;c<bays;c++)for(let q=0;q<6;q++){const tall=1+Math.floor(r()*r()*4.2);B('container',xc+(c-(bays-1)/2)*12.9,yc+(q-2.5)*2.9,0,12.2,2.4,2.6*tall,{blend:0})}
        B('rtg',xc+((bx+bi)%2?blockL*.28:-blockL*.28),yc-3.2,0,12,24,20)}
      for(let x=-len/2+20;x<len/2-10;x+=60)B('lightmast',x,yc-16,0,1.2,1.2,30)}
    // empty containers stacked high at one end
    for(let q=0;q<3;q++)for(let c=0;c<2;c++)B('container',-len/2-14,-40-q*8.5-c*2.9,1.5708*0,12.2,2.4,2.6*(4+((q+c)%2)),{blend:0});
    M('warehouse',-len*.22,back,0,40,20,9);B('warehouse',len*.02,back,0,30,20,9);B('block',-len/2+10,back-2,0,16,11,9);
    B('truckgate',gx,back+2,0,24,10,6.5);B('bays',len*.4,back+2,0,32,18,.1);B('cabin',gx+16,back+8,0,9,3,2.8);
    for(let i=0;i<3;i++)B('tree',-len/2+4+i*11,back-12,0,6,6,7);
    Wl('wire',2.2,[[gx-15,back-6],[-len/2-24,back-6],[-len/2-24,2]]);Wl('wire',2.2,[[gx+15,back-6],[len/2+10,back-6],[len/2+10,2]])}});

Object.assign(SITES.quarry,{note:'A terraced pit (Undo brings the ground back) with an excavator loading dump trucks at the working face, blasted rock and a sump pond on the floor, and a haul road up to the rim. On the rim: a crusher with its tipping ramp, a screening plant, rising conveyors feeding product stockpiles, a loader, a weighbridge, cabins, a silt lagoon and a fence.',
  gen(S){const{B,M,Rd,Wl,s,r}=S,R=55+45*s,depth=S.depth>0?S.depth:Math.min(26,Math.max(8,maxH()*.25))*(.7+.3*s);
    digPit(S,R,depth);
    Rd('track',[[R*1.4+96,0],[R*1.15,0],[R*.75,R*.22],[R*.3,R*.25]]);
    B('rockpile',-R*.3,-R*.14,0,14,10,4);B('excavator',-R*.2,-R*.05,0,7,3.4,4);B('dumptruck',-R*.06,R*.02,.4,9,5,4.5);B('dumptruck',R*.5,R*.24,.3,9,5,4.5);
    B('pond',R*.1,-R*.32,0,18,10,.06);B('loader',-R*.12,R*.16,2.2,7,2.8,3.4);
    const px=R*1.4;
    M('crusher',px,-20,0,13,11,12);B('conveyor',px,-34,-1.5708,18,1.2,12);B('screen',px,-52,0,12,10,16);
    for(const[ex,ey]of[[-30,-70],[0,-84],[30,-70]]){const ax=px,ay=-58,L=Math.hypot(ex,ey-ay),a=Math.atan2(ey-ay,ex);B('conveyor',ax+ex/2,(ay+ey)/2,a,L,1.1,10);B('stockpile',ax+ex*1.12,ey+(ey-ay)*.12,0,18,18,9)}
    B('loader',px+40,-46,.8,7,2.8,3.4);B('dumptruck',px+30,10,3.1416,9,5,4.5);
    B('weighbridge',R*1.62,7,0,18,3.4,.3);B('cabin',R*1.62,15,0,10,3,2.8);B('cabin',R*1.62+12,15,0,8,3,2.8);B('pond',px+44,-10,0,22,14,.06);
    B('stockpile',-R*1.34,R*.4,0,22,18,7);B('stockpile',-R*1.34,-R*.12,0,20,16,6);   // overburden heaps
    const ring=Array.from({length:19},(_,i)=>[Math.cos(i/18*6.2832)*R*1.12,Math.sin(i/18*6.2832)*R*.9]);Wl('wire',1.6,ring.slice(2,18));   // edge protection round the pit
    // the boundary fence round the pit and the plant, with a gate where the haul road comes in
    const x0=-R*1.62,x1=px+64,y0=-Math.max(R*1.02,102),y1=R*1.02;Wl('wire',2,[[x1,7],[x1,y1],[x0,y1],[x0,y0],[x1,y0],[x1,-7]])}});

Object.assign(SITES.timber,{note:'A sawmill with a sawdust silo and cyclone, a log yard with log piles, a log handler and a log truck, sawn timber stacks under open drying sheds, drying kilns, an office cabin and a fenced yard with a track through it.',
  gen(S){const{B,M,Rd,Wl,s,r}=S,logs=Math.round(5+4*s),stacks=Math.round(4+3*s),far=36+Math.ceil(logs/4)*10+8;
    Rd('track',[[-110,22],[0,22],[110,22]]);
    M('sawmill',0,0,0,38,16,8);B('chipsilo',24,-4,0,6,6,16);
    for(let i=0;i<logs;i++)B('logpile',((i%4)-1.5)*26,36+Math.floor(i/4)*10,0,18+r()*6,6,2+Math.floor(r()*3));
    B('loghandler',-6,30,.6,7,3.4,4);B('logtruck',40,28,3.1416,17,2.6,3.8);
    for(let i=0;i<stacks;i++)B('timberstack',30+(i%3)*10,-22-Math.floor(i/3)*7,0,8,3.5,3.2);
    B('openshed',-30,-24,0,26,8,4.5);B('openshed',-30,-36,0,26,8,4.5);B('kiln',-30,-50,0,24,11,6);
    B('stockpile',22,12,0,8,8,4);B('cabin',-50,10,0,10,3,2.8);B('garage',-50,-2,0,5,6,2.8);B('loader',8,-20,1.2,7,2.8,3.4);
    Wl('fence',1.8,[[-72,-60],[72,-60],[72,far],[-72,far],[-72,-60]])}});

Object.assign(SITES.power,{note:'A coal power station: turbine hall, boiler house, flue gas filters and a tall chimney, hyperbolic cooling towers, a coal yard with long piles, a stacker-reclaimer and an enclosed conveyor gallery up to the boiler house, a switchyard with a power line leaving it, oil tanks in a bund, offices with a car park and a concrete wall.',
  gen(S){const{B,M,Rd,Wl,s,r}=S,towers=s<.9?1:s<1.4?2:3,dia=56+6*s,th=80+20*s;
    const E=Math.max(150,70+(towers-1)*(dia+8)+dia/2+14);   // the east wall clears the last cooling tower
    Rd('road',[[-190,80],[E+20,80]]);
    M('turbinehall',0,0,0,72,26,20);B('boilerhall',0,-34,0,52,30,50);
    B('precip',-14,-66,0,20,14,18);B('precip',14,-66,0,20,14,18);B('duct',0,-82,1.5708,14,7,16);
    B('smokestack',0,-96,0,9,9,120+40*s);
    for(let i=0;i<towers;i++)B('cooltower',70+i*(dia+8),-62,0,dia,dia,th);
    for(let i=0;i<3;i++)B('transformer',-20+i*14,20,0,8,6,6);
    B('coalpile',-150,-22,0,64,22,9);B('coalpile',-150,-62,0,64,22,9);B('stacker',-150,-42,0,80,8,14);
    B('gallery',-74,-36,0,100,4,38);
    B('switchyard',70,36,0,64,36,12);for(let i=0;i<3;i++)B('pylon',E+18+i*44,36,0,8,8,34);
    B('bund',-70,48,0,40,22,1.4);B('tank',-80,48,0,14,14,11);B('tank',-60,48,0,14,14,11);
    B('block',-140,52,0,26,12,9);B('bays',-110,58,0,26,16,.1);for(let i=0;i<4;i++)B('tree',-160+i*10,66,0,6,6,8);
    Wl('concrete',2.4,[[-92,72],[E,72],[E,-100],[-190,-100],[-190,72],[-128,72]])}});   // a gate by the car park

Object.assign(SITES.sewage,{note:'Inlet works with screens, round primary settlement tanks with rotating bridges, aeration lanes with walkways, final settlement tanks, trickling filters, sludge digesters with a gas holder, drying beds, a control building with a car park and a fence.',
  gen(S){const{B,M,Rd,Wl,s,r}=S,n=2+Math.round(s),X=-20+n*36;
    Rd('track',[[-150,12],[-96,12]]);
    M('block',-82,30,0,16,12,6);B('bays',-82,46,0,18,12,.1);B('inlet',-82,-6,0,22,10,5);
    for(let i=0;i<n;i++)B('clarifier',-40+i*34,-34,0,28,28,3.4);
    for(let i=0;i<n;i++){B('basin',-26+i*50,8,0,44,14,3);B('basin',-26+i*50,26,0,44,14,3)}
    B('block',-56,17,0,10,8,5);
    for(let i=0;i<n;i++)B('clarifier',-34+i*36,60,0,30,30,3.2);
    if(s>.9)for(let i=0;i<2;i++)B('tfilter',X+30+i*30,56,0,26,26,2.2);
    B('digester',X+10,-34,0,16,16,14);B('digester',X+30,-34,0,16,16,14);B('gasholder',X+52,-30,0,16,16,9);
    B('beds',X+30,4,0,36,24,.8);B('tank',X+52,-6,0,8,8,6);
    const right=X+(s>.9?62:44);Wl('fence',2,[[-104,-58],[right,-58],[right,82],[-104,82],[-104,-58]])}});

Object.assign(SITES.hospital,{note:'A main block with a canopied entrance, two ward wings, an emergency department with an ambulance bay, a helipad, a boiler house with chimney, staff residences, marked car parks, trees and a fence.',
  gen(S){const{B,M,Rd,Wl,s,r}=S;
    Rd('road',[[0,110],[0,46]]);Rd('road',[[0,46],[60,46],[60,26]]);
    M('hospital',0,0,0,64,18,18);B('hospital',-24,-32,1.5708,42,15,14);B('hospital',24,-32,1.5708,42,15,11);
    B('aande',48,8,0,22,16,7);B('helipad',-70,-18,0,18,18,.15);B('windsock',-82,-6,0,3.6,1,6);
    B('boilerhouse',-58,-54,0,16,12,6);B('bays',-30,60,0,52,26,.1);B('bays',-74,28,0,24,22,.1);
    for(let i=0;i<Math.round(1+s*1.5);i++)B('block',72,-30-i*20,1.5708,16,11,9);
    for(let i=0;i<7;i++)B('tree',-58+i*13,80,0,7,7,9);for(let i=0;i<3;i++)B('tree',30+i*12,66,0,7,7,9);
    Wl('fence',1.6,[[-96,-70],[92,-70],[92,92],[-96,92],[-96,-70]])}});

Object.assign(SITES.radio,{note:'A tall three-legged lattice mast with antennas and dishes, a smaller mast and a phone monopole on a gravel compound, an equipment shelter with a cable bridge to the mast, a generator and fuel tank, satellite dishes, a floodlight and a fenced compound with a track.',
  gen(S){const{B,M,Rd,Wl,s,r}=S;
    Rd('track',[[0,80],[0,30]]);
    B('gravel',0,0,0,70,60,.08);
    B('mast',0,-4,0,10,10,80+50*s);B('mast',-24,-16,0,4,4,34+12*s);B('monopole',24,-16,0,1.6,1.6,30);
    M('shelter',14,14,0,8,4,3);B('cablebridge',7,5,-.95,13,.8,2.8);B('generator',-12,16,0,5,2.4,2.4);B('tank',-21,16,0,4,4,2.4);
    B('dish',-26,4,0,3.4,3.4,3);B('dish',24,2,0,2.6,2.6,2.6);B('lightmast',28,24,0,1,1,10);
    Wl('wire',2.4,[[-34,-30],[34,-30],[34,28],[-34,28],[-34,-30]])}});

Object.assign(SITES.airport,{note:'A runway with threshold, touchdown and centreline markings and approach lights, a parallel taxiway with links, an apron with marked stands and parked aircraft, a terminal with jet bridges, a control tower, hangars, a fire station, a fuel farm in a bund, a radar, a windsock, a car park and a fence. The runway runs along the site\'s rotation.',
  gen(S){const{B,M,Rd,Wl,s,r}=S,len=Math.round((900+600*s)/50)*50,hangars=1+Math.round(s*2),stands=Math.max(3,Math.round(3+s*3)),apL=Math.max(200,stands*48+20);
    levelPad(S,-len/2-40,len/2+40,-290,50,90);
    Rd('road',[[-len*.35,-270],[len*.35,-270]]);
    B('runway',0,0,0,len,45,.3,{blend:3});B('taxiway',0,-100,0,len*.9,23,.3,{blend:3});
    for(let i=0;i<4;i++)B('taxiway',-len*.4+i*len*.8/3,-50,1.5708,78,23,.3,{blend:3});
    B('apron',-len*.05,-160,0,apL,80,.35,{blend:3});
    for(let i=0;i<stands;i++)B('plane',-len*.05-apL/2+30+i*48,-162,-1.5708,32+r()*8,30+r()*6,12);
    M('terminal',-len*.05,-222,0,apL*.8,26,12);B('tower',-len*.05+apL*.45+16,-230,0,7,7,32);
    B('bays',-len*.05,-252,0,apL*.6,22,.1);
    for(let i=0;i<hangars;i++)B('hangar',len*.12+i*52,-152,0,44,36,13);
    B('firestation',-len*.05-apL/2-40,-130,0,26,15,7);
    B('bund',-len*.36,-230,0,40,24,1.4);B('tank',-len*.36-9,-230,0,14,14,10);B('tank',-len*.36+9,-230,0,14,14,10);
    B('radar',len*.3,-235,0,5,5,20);B('windsock',len*.25,32,0,3.6,1,6);B('windsock',-len*.25,32,0,3.6,1,6);
    for(const sd of[-1,1])B('applights',sd*(len/2+160),0,0,300,4,1.2);
    Wl('fence',2,[[-len/2-40,-285],[len/2+40,-285],[len/2+40,45],[-len/2-40,45],[-len/2-40,-285]])}});

Object.assign(SITES.farm,{note:'A farmhouse with trees, a concrete yard, a barn, a cattle shed, an open machinery shed, concrete silos and grain bins, a slurry tank and muck heap, hay bales, a tractor and a stock paddock behind a fence, with a track to the road. Use the Fields tool for the crops around it.',
  gen(S){const{B,M,Rd,Wl,s,r}=S,bins=1+Math.round(s*2),barns=1+Math.round(s*.8);
    Rd('track',[[0,80],[0,26]]);
    B('farmyard',8,-2,0,56,40,.12);
    M('house',-24,20,0,11,9,5.5);for(let i=0;i<3;i++)B('tree',-38+i*7,32+(i%2)*3,0,7,7,9);
    for(let i=0;i<barns;i++)B('barn',26,-8-i*18,0,20,11,6);
    B('cattleshed',-4,-30,0,34,15,4.2);B('openshed',-34,-4,1.5708,20,8,4.8);
    B('silo',44,16,0,6,6,18);if(s>.8)B('silo',51,16,0,6,6,16);
    for(let i=0;i<bins;i++)B('grainbin',-40+i*11,-48,0,9,9,8);
    B('slurry',30,-48,0,16,16,3);B('muckheap',10,-52,0,10,7,2.4);
    B('baleheap',14,12,0,10,6,3);B('baleheap',6,4,0,8,6,3);B('tractor',-10,6,.7,4.4,2.4,3);
    B('tank',-48,-26,0,3,3,2.2);
    Wl('fence',1.4,[[-56,-62],[64,-62],[64,40],[-56,40],[-56,-62]]);
    Wl('fence',1.2,[[64,-62],[124,-62],[124,40],[64,40]])}});

Object.assign(SITES.market,{note:'A paved square with striped market stalls in rows round a fountain, a market hall with a clock turret, shops along the sides, trees, lamp posts, benches, kiosks and a bus stop.',
  gen(S){const{B,M,Rd,Wl,s,r}=S,n=Math.round(3+s*2);
    B('plaza',0,0,0,78,58,.12);M('fountain',0,0,0,9,9,1);
    for(let i=0;i<n;i++)for(const j of[-1,1])B('mstall',(i-(n-1)/2)*6.5,j*13,j>0?3.1416:0,3.6,2.6,2.3);
    for(let i=0;i<n;i++)for(const j of[-1,1])B('mstall',(i-(n-1)/2)*6.5,j*19,j>0?0:3.1416,3.6,2.6,2.3);
    B('markethall',0,-36,0,28,14,11);
    for(let i=0;i<3;i++){B('shop',-32+i*12,38,3.1416,10,11,8);B('shop',22+i*12,38,3.1416,10,11,8)}
    for(let i=0;i<3;i++){B('shop',-46,-18+i*14,-1.5708,12,11,8);B('shop',46,-18+i*14,1.5708,12,11,8)}   // shop fronts (local +y) face the square
    for(const x of[-36,-24,24,36])for(const y of[-26,26])B('tree',x,y,0,6,6,8);
    for(const x of[-30,30])for(const y of[-8,8])B('lamppost',x,y,0,.3,.3,5);
    for(const y of[-6,6])B('bench',0+(y>0?7:-7),y*0+y,y>0?3.1416:0,1.8,.6,.9);
    B('kiosk',-36,0,-1.5708,4,3,2.7);B('kiosk',36,0,1.5708,4,3,2.7);B('busstop',25,-25,0,4,2,2.6)}});   // kiosk fronts face the square; the bus stop clears the hall's arcade

Object.assign(SITES.fuel,{note:'A forecourt with a canopy over pump islands, a shop with a car park, a car wash, an air and water point, a price sign by the road, tank fill points and a fence at the back.',
  gen(S){const{B,M,Rd,Wl,s,r}=S;
    Rd('road',[[-80,42],[80,42]]);
    B('forecourt',0,14,0,64,40,.12);M('fuelcanopy',-4,16,0,20,10,5);
    B('fuelshop',-6,-4,0,14,9,4.2);B('bays',20,0,0,18,11,.1);B('carwash',-28,0,1.5708,11,5.5,4.2);
    B('totem',26,34,0,2.2,.4,7);B('shed',18,22,0,1.2,1,1.4);
    for(let i=0;i<4;i++)B('shed',-20+i*3,30,0,.9,.9,.2);
    B('tree',-30,-14,0,6,6,7);B('tree',30,-14,0,6,6,7);
    Wl('fence',1.6,[[-34,-14],[34,-14]])}});

Object.assign(SITES.school,{note:'A school and a kindergarten, a playground, a marked football pitch inside a running track, a basketball court, a bike shelter, a flag pole, a car park, trees and a fence.',
  gen(S){const{B,M,Rd,Wl,s,r}=S;
    Rd('road',[[-110,62],[110,62]]);
    M('school',-20,14,0,46,22,10);B('kindergarten',-80,18,0,28,14,6.4);B('playground',-80,-6,0,18,14,3);
    B('runtrack',50,-28,0,96,58,.08);B('pitchlines',50,-28,0,62,36,.1);
    B('court',-38,-32,0,28,15,.1);B('bikeshed',8,30,0,10,2.6,2.4);B('flagpole',-20,32,0,.3,.3,9);
    B('bays',-62,44,0,30,14,.1);B('substation',-104,-30,0,4,3.5,3.2);
    for(let i=0;i<5;i++)B('tree',-100+i*12,52,0,6,6,8);for(let i=0;i<3;i++)B('tree',-104,-12+i*14,0,6,6,8);
    Wl('fence',2,[[-110,-62],[104,-62],[104,54],[-110,54],[-110,-62]])}});

// the repeated parts that Density thins out and Jitter nudges
for(const k of['rtg','lightmast','mstall','tree','lamppost','bench','dumptruck','loader','excavator','loghandler','logtruck','cabin','grainbin','dish','silo','tractor','muckheap','rockpile','pond'])SITE_FILLER.add(k);
