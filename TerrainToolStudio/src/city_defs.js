/* --- city buildings and city types --- */
Object.assign(BUILD,{
  shophouse:{label:'City shop with flats',w:[7,11],d:[9,13],h:10,hv:[7,13],roof:'flat',colour:'#c9b8a0',colours:['#c9b8a0','#b98a74','#d6cdb8','#9aa6a8','#c4a46c'],city:'shop'},
  tenement:{label:'City apartment building',w:[14,24],d:[11,15],h:17,hv:[13,23],roof:'flat',colour:'#b9ab96',colours:['#b9ab96','#a8735c','#cfc5b0','#8f9597'],city:'mid'},
  boulevard:{label:'European boulevard block',w:[16,28],d:[12,15],h:18,hv:[15,21],roof:'gable',colour:'#d8ceb6',colours:['#d8ceb6','#cdbfa2','#e0d8c6'],roofColour:'#5e666e',city:'mid'},
  brownstone:{label:'American brick row house',w:[7,9],d:[11,14],h:11,hv:[9,14],roof:'flat',colour:'#8f5546',colours:['#8f5546','#a46b52','#76463c','#b08a6d'],city:'row'},
  office:{label:'Office block',w:[18,30],d:[14,22],h:26,hv:[18,38],roof:'flat',colour:'#b9bcb8',colours:['#b9bcb8','#c9bda6','#9fa7ad'],city:'office'},
  skyscraper:{label:'Skyscraper',w:[22,32],d:[20,28],h:80,hv:[55,130],roof:'flat',colour:'#a9adb0',colours:['#a9adb0','#c2b9a7','#8d9aa6'],city:'sky',apart:true},
  glasstower:{label:'Glass tower',w:[18,28],d:[18,26],h:62,hv:[35,100],roof:'flat',colour:'#5f87a3',colours:['#5f87a3','#4f7d7a','#6d7b8c'],city:'glass',apart:true},
  carpark:{label:'Multi-storey car park',w:[26,36],d:[16,22],h:12,hv:[9,18],roof:'flat',colour:'#a7a59e',city:'carpark'},
  cityhall:{label:'City hall',w:[34,44],d:[22,28],h:14,roof:'flat',colour:'#dcd5c2',city:'civic'},
  cityme:{label:'Middle Eastern city block',w:[9,16],d:[9,13],h:10,hv:[6.5,16],roof:'flat',colour:'#cdb58c',colours:['#cdb58c','#bea078','#d9c7a4','#b8aa92'],city:'shop'},
  monument:{label:'Monument',w:[6,6],d:[6,6],h:12,roof:'flat',colour:'#c9c4b6',city:'monument'},
  fountain:{label:'Fountain',w:[9,9],d:[9,9],h:1,roof:'flat',colour:'#bdb8aa',city:'fountain'}});
function cityKit(b,t,colour,put){
  const w=b.w,d=b.d,h=b.h,glass='#43525e',dark='#33271d',floors=Math.max(1,Math.round(h/3.3));
  const bands=(bw,bd,from,to,tall,tone,x=0,y=0)=>{for(let z=from;z+tall<to;z+=3.3)put(x,y,{len:bw+.1,depth:bd+.1,height:tall,lift:z,colour:tone})};
  const parapet=(bw,bd,z)=>{for(const s of[-1,1]){put(0,s*(bd/2-.15),{len:bw+.2,depth:.3,height:.8,lift:z});put(s*(bw/2-.15),0,{len:.3,depth:bd-.4,height:.8,lift:z})}};
  const front=(tone='#5a4a3e')=>{put(0,d/2,{len:w-1,depth:.16,height:2.7,colour:glass});put(0,d/2+.55,{len:w-.6,depth:1.1,height:.16,lift:2.8,colour:tone});put(w*.3,d/2+.04,{len:1.2,depth:.16,height:2.3,colour:dark})};
  const plant=(x,y,s,z)=>put(x,y,{len:s,depth:s*.7,height:1.6,lift:z,colour:'#7b7d78'});
  if(t.city==='shop'){put(0,0,{len:w,depth:d,height:h});front(['#8f3f36','#3f6a57','#42597c','#b08a45'][Math.floor(b.u*9173+b.v*7717)%4]);bands(w,d,4,h,1.25,glass);put(0,0,{len:w+.2,depth:d+.2,height:.25,lift:h,colour:'#8a8276'});parapet(w,d,h);plant(-w*.2,-d*.2,2,h+.25)}
  else if(t.city==='mid'){put(0,0,{len:w,depth:d,height:h});front('#6b6258');bands(w,d,4,h,1.35,glass);put(0,0,{len:w+.5,depth:d+.5,height:.3,lift:3.35,colour:'#e3dccb'});
    if(b.roof==='gable')put(0,0,{shape:'gable',len:w+.5,depth:d+.5,height:Math.min(4,d*.28),lift:h,colour:t.roofColour||'#5e666e'});else{put(0,0,{len:w+.3,depth:d+.3,height:.3,lift:h,colour:'#807a6f'});parapet(w,d,h+.2);plant(w*.2,0,3,h+.3)}}
  else if(t.city==='row'){put(0,0,{len:w,depth:d,height:h});bands(w*.82,d,1.6,h,1.5,glass);put(0,0,{len:w+.3,depth:d+.4,height:.5,lift:h-.3,colour:'#d9d0bf'});put(-w*.22,d/2+.8,{len:2,depth:1.6,height:1,colour:'#9b948a'});put(-w*.22,d/2,{len:1.2,depth:.16,height:2.3,lift:1,colour:dark});plant(w*.2,-d*.25,1.6,h+.2)}
  else if(t.city==='office'){put(0,0,{len:w,depth:d,height:h});front('#55585a');bands(w,d,3.8,h,1.9,glass);put(0,0,{len:w+.2,depth:d+.2,height:.35,lift:h,colour:'#85868a'});parapet(w,d,h+.2);plant(-w*.18,0,w*.25,h+.35);plant(w*.22,d*.15,w*.16,h+.35)}
  else if(t.city==='sky'||t.city==='glass'){const sky=t.city==='sky',base=sky?Math.min(10,h*.2):4.5,sw=sky?w*.76:w*.88,sd=sky?d*.76:d*.88,top=sky&&h>75?h*.72:h;
    put(0,0,{len:w,depth:d,height:base,colour:sky?colour:'#c7c9c6'});put(0,d/2,{len:w-2,depth:.18,height:3.6,colour:glass});put(0,d/2+1,{len:7,depth:2,height:.3,lift:4,colour:'#dcdad2'});
    put(0,0,{len:sw,depth:sd,height:top-base,lift:base});bands(sw,sd,base+1,top,sky?1.8:2.8,sky?glass:'#7fa9c4');
    if(top<h){put(0,0,{len:sw*.76,depth:sd*.76,height:h-top,lift:top});bands(sw*.76,sd*.76,top+1,h,1.8,glass)}
    put(0,0,{len:sw*.4,depth:sd*.4,height:3,lift:h,colour:'#6f7478'});put(0,0,{len:.4,depth:.4,height:h*.09+4,lift:h+3,colour:'#c5c8ca'})}
  else if(t.city==='carpark'){for(let z=0;z<=h+.1;z+=3){put(0,0,{len:w,depth:d,height:.35,lift:z});if(z<h-1)for(const s of[-1,1])put(0,s*(d/2-.12),{len:w,depth:.24,height:1,lift:z+.35})}
    for(let i=0;i<=4;i++)for(const s of[-1,0,1])put((i/4-.5)*(w-.8),s*(d/2-.4),{len:.5,depth:.5,height:h,colour:'#8d8b84'});put(-w/2+2,-d/2+2,{len:4,depth:4,height:h+3,colour:'#97958d'})}
  else if(t.city==='civic'){put(0,-2,{len:w,depth:d-4,height:h});bands(w,d-4,2,h,1.8,glass,0,-2);put(0,d/2-1,{len:w*.5,depth:5,height:.8,colour:'#b9b3a4'});
    for(let k=0;k<7;k++)put((k/6-.5)*w*.44,d/2-.6,{shape:'cyl',len:1.1,depth:1.1,height:h*.72,lift:.8,colour:'#eee8da'});
    put(0,d/2-1.6,{len:w*.5,depth:4,height:1,lift:h*.72+.8,colour:'#e3dccb'});put(0,d/2-1.6,{shape:'gable',len:w*.5,depth:4,height:2.4,lift:h*.72+1.8,colour:'#cfc7b3'});
    put(0,-2,{len:w+.5,depth:d-3.5,height:.5,lift:h,colour:'#b9b3a4'});put(0,-3,{shape:'cyl',len:d*.45,depth:d*.45,height:3.5,lift:h+.5});put(0,-3,{shape:'dome',len:d*.45,depth:d*.45,height:d*.24,lift:h+4,colour:'#6f9488'})}
  else if(t.city==='monument'){put(0,0,{len:w,depth:d,height:.6});put(0,0,{len:w*.55,depth:d*.55,height:2.2,lift:.6,colour:'#aaa596'});put(0,0,{len:1.3,depth:1.3,height:h,lift:2.8});put(0,0,{shape:'cone',len:1.8,depth:1.8,height:1.8,lift:h+2.8,colour:'#8f7d4a'})}
  else if(t.city==='fountain'){put(0,0,{shape:'cyl',len:w,depth:w,height:.8});put(0,0,{shape:'cyl',len:w-.9,depth:w-.9,height:.1,lift:.8,colour:'#5f93a8'});put(0,0,{shape:'cyl',len:1.2,depth:1.2,height:2.4,lift:.6});put(0,0,{shape:'cyl',len:3,depth:3,height:.3,lift:2.4})}
}
const CITIES={
  european:{label:'European city centre',blockW:72,blockD:56,street:8,avenue:16,every:3,jitter:.2,pave:2.5,core:.45,parks:.07,squares:.05,gap:.2,fill:.95,trees:true,tree:'broadleaf',ground:'Pavement',surface:'Asphalt',
    districts:[{boulevard:6,tenement:3,shophouse:1},{boulevard:2,tenement:4,shophouse:4},{shophouse:4,tenement:2,house:3,shed:1}],landmarks:['cityhall','chiesa']},
  oldtown:{label:'Old town with narrow streets',blockW:38,blockD:32,street:4.5,avenue:8,every:4,jitter:.38,pave:.5,core:.5,parks:.03,squares:.07,gap:.1,fill:.97,trees:false,tree:'broadleaf',ground:'Pavement',surface:'Gravel',
    districts:[{shophouse:5,casa:4,palazzo:1},{shophouse:4,casa:4,house:2},{house:5,cottage:3,shed:2}],landmarks:['church','cityhall']},
  italian:{label:'Italian city',blockW:50,blockD:42,street:6,avenue:12,every:3,jitter:.28,pave:1.2,core:.5,parks:.05,squares:.08,gap:.15,fill:.96,trees:true,tree:'cypress',ground:'Pavement',surface:'Gravel',
    districts:[{palazzo:4,casa:5,shophouse:1},{casa:7,palazzo:2},{casa:5,villa:3,shed:1}],landmarks:['chiesa','palazzo']},
  american:{label:'American downtown',blockW:86,blockD:62,street:12,avenue:20,every:3,jitter:0,pave:3.5,core:.42,parks:.05,squares:.03,gap:1,fill:.96,trees:true,tree:'broadleaf',ground:'Pavement',surface:'Asphalt',
    districts:[{skyscraper:4,glasstower:2,office:3},{office:4,tenement:2,shophouse:2,carpark:1},{brownstone:6,shophouse:3,diner:1,carpark:.5}],landmarks:['cityhall']},
  modern:{label:'Modern business district',blockW:90,blockD:72,street:12,avenue:24,every:2,jitter:.08,pave:6,core:.6,parks:.14,squares:.12,gap:8,fill:.9,trees:true,tree:'broadleaf',ground:'Pavement',surface:'Asphalt',
    districts:[{glasstower:6,skyscraper:2,office:2},{office:5,glasstower:2,carpark:1},{office:4,tenement:3,carpark:2}],landmarks:['monument']},
  soviet:{label:'Soviet city',blockW:128,blockD:104,street:11,avenue:30,every:2,jitter:0,pave:6,core:.3,parks:.1,squares:.07,gap:10,fill:.92,trees:true,tree:'birch',ground:'Pavement',surface:'Asphalt',
    districts:[{apartment:3,highrise:2,block:3},{apartment:7,highrise:2},{apartment:6,block:2,shed:1}],landmarks:['culture','monument']},
  mideast:{label:'Middle Eastern city',blockW:46,blockD:40,street:5.5,avenue:14,every:4,jitter:.34,pave:.8,core:.45,parks:.02,squares:.07,gap:.3,fill:.95,trees:true,tree:'olive',ground:'Dirt',surface:'Asphalt',
    districts:[{cityme:7,tall:2,office:.6},{cityme:4,tall:4,flat:3},{flat:6,mudhouse:3,shed:2}],landmarks:['mosque','mosque','fountain']},
  industrial:{label:'Industrial district',blockW:96,blockD:76,street:10,avenue:16,every:3,jitter:.04,pave:3,core:.4,parks:0,squares:.06,gap:6,fill:.85,trees:false,tree:'broadleaf',ground:'Gravel',surface:'Asphalt',
    districts:[{factory:4,warehouse:4,office:1},{warehouse:6,factory:2,container:2},{warehouse:3,shed:4,container:4}],landmarks:[]}};
const cityType=key=>{const p={...CITIES[key]};for(const k of['label','districts','landmarks','gap','tree','surface'])delete p[k];return{...p,preset:key}};
const defaultCity=()=>({...cityType('european'),align:true,turn:0,heights:1,landmark:true,flatten:.9,blend:25,join:true,seed:5});
