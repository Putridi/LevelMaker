/* ===== Building Maker: procedural block-out buildings =====
   A building is a list of pieces {shape,x,y,z,len,depth,height,yaw,colour,collide}, in metres, centred on the
   footprint with the floor at z=0 and the door side at +y (the same convention as the map editor's buildings). */
const blendHex=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const mixHex=(hex,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
const rngm=seed=>{let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}};
const pick=(r,list)=>list[Math.floor(r()*list.length)%list.length];
const between=(r,a,b)=>a+(b-a)*r();
const weighted=(r,table)=>{const e=Object.entries(table),t=e.reduce((n,x)=>n+x[1],0);let k=r()*t;for(const[name,w]of e)if((k-=w)<=0)return name;return e[0][0]};

// extra solids on top of the map editor's: hipped roof, pyramid, mono-pitch roof
const pieceSolid=p=>p.mesh||solidM(p.shape);
function solidM(shape){
  const A=[-.5,0,-.5],B=[.5,0,-.5],C=[.5,0,.5],D=[-.5,0,.5];
  if(shape==='hip')return{v:[A,B,C,D,[-.22,1,0],[.22,1,0]],f:[[3,2,5,4],[1,0,4,5],[2,1,5],[0,3,4],[0,1,2,3]]};
  if(shape==='pyr')return{v:[A,B,C,D,[0,1,0]],f:[[3,2,4],[1,0,4],[2,1,4],[0,3,4],[0,1,2,3]]};
  if(shape==='mono')return{v:[A,B,C,D,[-.5,1,-.5],[.5,1,-.5]],f:[[3,2,5,4],[1,0,4,5],[2,1,5],[0,3,4],[0,1,2,3]]};
  if(shape==='ball'){const La=5,Lo=10,v=[[0,1,0]],f=[];for(let i=1;i<=La;i++){const t=Math.PI*i/(La+1);for(let j=0;j<Lo;j++){const a=2*Math.PI*j/Lo;v.push([.5*Math.sin(t)*Math.cos(a),.5+.5*Math.cos(t),.5*Math.sin(t)*Math.sin(a)])}}v.push([0,0,0]);
    const id=(i,j)=>1+(i-1)*Lo+((j%Lo)+Lo)%Lo,bot=v.length-1;for(let j=0;j<Lo;j++){f.push([0,id(1,j+1),id(1,j)]);f.push([bot,id(La,j),id(La,j+1)]);for(let i=1;i<La;i++)f.push([id(i,j),id(i,j+1),id(i+1,j+1),id(i+1,j)])}return{v,f}}
  return solid(shape);
}

/* ----- the styles ----- */
// win: window width and height, sill height, how far apart (m); balcony: iron|loggia|wood|none
const STYLES={
  afghan:{label:'Afghan',walls:['#b89a72','#a98d68','#c2a67c','#b09470'],roofs:['#a98d68'],trim:'#8b7350',glass:'#2a2622',storey:3,floors:[1,3],width:[8,16],depth:[7,13],
    win:{w:.55,h:.85,sill:1.5,gap:3.6,look:'slit'},roof:'flat',parapet:.7,balcony:'wood',stairs:'roof',door:[1.2,2.1],shapes:{rect:3,L:2,U:2,court:3,stepped:1}},
  italian:{label:'Italian',walls:['#d9b98a','#c9a37a','#e0c9a0','#bf8f6a','#d6c3a0'],roofs:['#a4532f','#9a4a2a'],trim:'#efe6d2',glass:'#2b343c',storey:3.3,floors:[2,4],width:[10,20],depth:[8,13],
    win:{w:1,h:1.7,sill:.9,gap:3.4,look:'tall'},roof:'hip',overhang:.6,balcony:'iron',stairs:'side',door:[1.5,2.6],shutters:'#4d6a49',chimney:1,shapes:{rect:4,L:3,U:1,T:1}},
  european:{label:'European',walls:['#b8a58f','#c9b89e','#a99a8a','#b0614a','#c7c0b2'],roofs:['#5b4a45','#6a4b3e','#4e545c'],trim:'#e6e2d6',glass:'#2b343c',storey:3.1,floors:[2,5],width:[10,22],depth:[9,14],
    win:{w:1.1,h:1.5,sill:.9,gap:3,look:'tall'},roof:'gable',overhang:.4,balcony:'iron',stairs:'none',door:[1.4,2.5],shutters:'#6a7a5f',chimney:2,shapes:{rect:4,L:3,U:2,T:1,court:1}},
  soviet:{label:'Soviet',walls:['#bdb7a6','#a9a595','#c6bfae','#b2ada0'],roofs:['#4a4a48'],trim:'#8c8a82',glass:'#27323a',storey:2.8,floors:[5,9],width:[28,46],depth:[11,13],
    win:{w:1.4,h:1.5,sill:.9,gap:3,look:'wide'},roof:'flat',parapet:.4,balcony:'loggia',stairs:'none',door:[1.6,2.3],extras:'tank',shapes:{rect:6,L:2}},
  japanese:{label:'Japanese',walls:['#d8cfbd','#c9bfa8','#b9a98a','#8b6b4a'],roofs:['#4b4d52','#3f4247'],trim:'#5b4129',glass:'#d9d4c6',storey:3,floors:[1,2],width:[8,14],depth:[7,11],
    win:{w:1.9,h:1.8,sill:.5,gap:3.2,look:'shoji'},roof:'irimoya',overhang:1.2,balcony:'wood',stairs:'none',door:[1.5,2.1],porch:'veranda',shapes:{rect:4,L:3,U:1}},
  american:{label:'American',walls:['#d9d4c8','#9fb2bf','#c9b49a','#b4c0a4','#c2998a','#a9473c'],roofs:['#4e5057','#5b4a45'],trim:'#f1efe8',glass:'#2b343c',storey:3,floors:[1,2],width:[9,15],depth:[8,12],
    win:{w:1.1,h:1.5,sill:.9,gap:3,look:'tall'},roof:'gable',overhang:.45,balcony:'none',stairs:'stoop',door:[1,2.1],porch:'porch',chimney:1,shapes:{rect:4,L:3,T:1},
    tower:{label:'American downtown',walls:['#a9473c','#8b5a44','#b0a79a','#7e7f86'],roofs:['#55575c'],floors:[4,12],width:[16,30],depth:[16,26],roof:'flat',parapet:.9,balcony:'none',stairs:'fire',porch:null,chimney:0,shapes:{rect:5,stepped:2,L:1},win:{w:1.3,h:1.9,sill:.9,gap:2.8,look:'tall'},storey:3.5}},
  african:{label:'African',walls:['#c98f66','#b9825a','#d3a77e','#a67a5c','#cdb88f'],roofs:['#7b7f80','#8e5b42'],trim:'#8b5a3a',glass:'#2a2622',storey:2.9,floors:[1,2],width:[7,14],depth:[6,10],
    win:{w:.8,h:1,sill:1.2,gap:3.2,look:'tall'},roof:'mono',overhang:.5,balcony:'none',stairs:'roof',door:[1.1,2.1],shapes:{rect:4,L:2,court:2,U:1}},
  middleeast:{label:'Middle Eastern',walls:['#d7bf96','#cdb085','#e0cba6','#bfa57d'],roofs:['#cdb085'],trim:'#a8895d',glass:'#2a2622',storey:3.1,floors:[1,3],width:[9,18],depth:[8,14],
    win:{w:.8,h:1.1,sill:1.3,gap:3.2,look:'arch'},roof:'flat',parapet:.9,balcony:'wood',stairs:'roof',door:[1.3,2.4],extras:'dome',shapes:{rect:3,court:3,L:2,U:2}}
};
STYLES.industrial={label:'Warehouse',walls:['#8c9096','#a39d8f','#7b8a96','#b0a58c'],roofs:['#6b6f75','#59616a'],trim:'#d9b43a',glass:'#2b343c',storey:5,floors:[1,2],width:[22,40],depth:[14,26],
  win:{w:2.4,h:.9,sill:3.6,gap:4.5,look:'wide'},roof:'flat',parapet:.5,balcony:'none',stairs:'fire',door:[3.2,3.6],extras:'tank',shapes:{rect:6,L:2,T:1}};
STYLES.skyscraper={label:'Skyscraper',walls:['#7e8a96','#6c7a88','#9aa5ae','#5f6b75'],roofs:['#4a5057'],trim:'#c9d1d8',glass:'#27323a',storey:3.8,floors:[10,24],width:[24,36],depth:[24,34],
  win:{w:4.6,h:2.6,sill:.8,gap:6,look:'wide'},roof:'flat',parapet:1.1,balcony:'none',stairs:'none',door:[2.4,3.2],shapes:{rect:5,stepped:4}};
STYLES.british={label:'British',walls:['#a5573f','#9c4e38','#b86a4e','#8f7b69'],roofs:['#4e545c','#5b4a45'],trim:'#e8e4d8',glass:'#2b343c',storey:2.9,floors:[2,3],width:[7,12],depth:[8,11],
  win:{w:.9,h:1.4,sill:.9,gap:2.8,look:'tall'},roof:'gable',overhang:.25,balcony:'none',stairs:'stoop',door:[1,2.1],porch:'porch',chimney:2,shapes:{rect:5,L:1}};
STYLES.scandinavian={label:'Scandinavian',walls:['#a8432f','#c9a23a','#d9d6c9','#6d7d8f','#8d6e4a'],roofs:['#3d3f44','#4a3b32'],trim:'#efe9dc',glass:'#2b343c',storey:2.8,floors:[1,2],width:[8,14],depth:[6,9],
  win:{w:.9,h:1.3,sill:.9,gap:3.2,look:'tall'},roof:'gable',overhang:.5,balcony:'wood',stairs:'stoop',door:[1,2.1],porch:'porch',chimney:1,shapes:{rect:4,L:2}};
STYLES.chinese={label:'Chinese',walls:['#d9cdb0','#b8a98a','#cfc4a8'],roofs:['#4a4c50','#3b3d41'],trim:'#9a2f2a',glass:'#2b2a28',storey:3.2,floors:[1,2],width:[10,18],depth:[8,14],
  win:{w:1.1,h:1.5,sill:.9,gap:3.4,look:'tall'},roof:'hip',overhang:1.0,balcony:'wood',stairs:'none',door:[1.6,2.5],porch:'veranda',shapes:{rect:4,court:3,L:1,U:1}};
STYLES.mexican={label:'Mexican',walls:['#d9a441','#c8553d','#4f8f9a','#d98aa0','#e8dcc0','#8fae6a'],roofs:['#b5593a','#a64a2e'],trim:'#f3ecd8',glass:'#2b343c',storey:3.2,floors:[1,2],width:[9,16],depth:[7,12],
  win:{w:.9,h:1.5,sill:.9,gap:3.2,look:'tall'},roof:'gable',overhang:.5,balcony:'iron',stairs:'none',door:[1.4,2.6],shutters:'#2f5d62',shapes:{rect:4,L:2,court:2}};
STYLES.russian={label:'Russian village house',walls:['#7c5b3f','#6d5640','#8a6a48','#5f8a54','#c9b46a','#7a9a8a'],roofs:['#6a665f','#5b3f35','#4a4f52','#7a5a40'],trim:'#eeece4',glass:'#2b343c',storey:2.7,floors:[1,1],width:[7,9],depth:[9,13],
  win:{w:.85,h:1.25,sill:.95,gap:2.8,look:'carved'},roof:'gable',overhang:.55,pitch:.62,balcony:'none',stairs:'none',door:[1,2],porch:'porch',chimney:1,shapes:{rect:5,L:3}};
STYLES.vietnamese={label:'Vietnamese',walls:['#e6d9b8','#c8d6a8','#d9a8a0','#a9c6d1','#e0b858'],roofs:['#a4532f','#7a8a8d'],trim:'#f1efe8',glass:'#2b343c',storey:3.2,floors:[3,5],width:[4,6],depth:[12,18],
  win:{w:1.2,h:1.7,sill:.9,gap:2.6,look:'tall'},roof:'hip',overhang:.35,balcony:'iron',stairs:'none',door:[2.2,2.6],shapes:{rect:1}};
const SHAPES=['any','rect','L','U','T','court','stepped','cross','H','tower','Z'];
const resolve=(style,P)=>{let S=STYLES[style];if(style==='american'&&P&&P.downtown)S={...S,...S.tower,trim:S.trim,glass:S.glass,door:[1.8,2.6]};return P&&P.look?withLook(S,P.look):S};
// the roof and facade editor's changes on top of a style; anything left out keeps the style's own
function withLook(S,L){S={...S,win:{...S.win}};
  if(L.roof)S.roof=L.roof;if(L.pitch!=null)S.pitch=L.pitch;if(L.overhang!=null)S.overhang=L.overhang;if(L.parapet!=null)S.parapet=L.parapet;
  if(L.roofColour)S.roofs=[L.roofColour];if(L.wallColour)S.walls=[L.wallColour];if(L.trim)S.trim=L.trim;
  for(const k of['w','h','sill','gap','look'])if(L['win_'+k]!=null)S.win[k]=L['win_'+k];
  if(L.shutters!=null)S.shutters=L.shutters||undefined;if(L.balcony)S.balcony=L.balcony;if(L.chimney!=null)S.chimney=L.chimney;
  if(L.doorW!=null||L.doorH!=null)S.door=[L.doorW??S.door[0],L.doorH??S.door[1]];
  return S}

/* ----- one building ----- */
function makeBuilding(P,seed){
  const r=rngm(seed),S=resolve(P.style,P),pieces=[];
  const put=(shape,x,y,z,len,depth,height,colour,o={})=>{pieces.push({shape,x,y,z,len,depth,height,yaw:o.yaw||0,colour,collide:o.collide===true,...(o.ecol?{ecol:true}:{}),kind:o.kind||(shape==='gable'||shape==='hip'||shape==='pyr'||shape==='mono'?'roof':'')});};
  const shell=!!P.interior||P.condition==='damaged'||P.condition==='ruin'||!!(P.blasts&&P.blasts.length),ops=[];
  const lo=Math.min(P.floors[0],P.floors[1]),hi=Math.max(P.floors[0],P.floors[1]);
  const floors=lo+Math.floor(r()*(hi-lo+1)),storey=S.storey*between(r,.96,1.04);
  const W=between(r,Math.min(...P.width),Math.max(...P.width)),D=between(r,Math.min(...P.depth),Math.max(...P.depth));
  const wall0=pick(r,S.walls),roofColour=pick(r,S.roofs),wall=(P.condition==='ruin'||P.condition==='damaged')?blendHex(wall0,'#8d8a82',.5):wall0;
  const stairKind=P.stairs==='auto'||!P.stairs?S.stairs:P.stairs;
  const shape=P.shape==='any'?weighted(r,S.shapes):P.shape;
  // volumes: {x,y,w,d,z0,floors}
  const vols=[];
  if(shape==='L'){const d1=D*.55,w2=W*.42,d2=D*.7;vols.push({x:0,y:0,w:W,d:d1,z0:0,floors},{x:-W/2+w2/2,y:-(d1/2+d2/2)+.02,w:w2,d:d2,z0:0,floors:Math.max(1,floors-(r()<.4?1:0))})}
  else if(shape==='U'){const d1=D*.45,aw=W*.28,ad=D*.65;vols.push({x:0,y:-D/2+d1/2,w:W,d:d1,z0:0,floors});for(const s of[-1,1])vols.push({x:s*(W/2-aw/2),y:-D/2+d1+ad/2-.02,w:aw,d:ad,z0:0,floors:Math.max(1,floors-(r()<.3?1:0))})}
  else if(shape==='T'){const d1=D*.5,sw=W*.34,sd=D*.6;vols.push({x:0,y:-D/2+d1/2,w:W,d:d1,z0:0,floors},{x:0,y:-D/2+d1+sd/2-.02,w:sw,d:sd,z0:0,floors:Math.max(1,floors-(r()<.5?1:0))})}
  else if(shape==='court'){const t=Math.min(W,D)*.3;vols.push({x:0,y:-(D/2-t/2),w:W,d:t,z0:0,floors},{x:0,y:D/2-t/2,w:W,d:t,z0:0,floors},{x:-(W/2-t/2),y:0,w:t,d:D-2*t+.04,z0:0,floors},{x:W/2-t/2,y:0,w:t,d:D-2*t+.04,z0:0,floors})}
  else if(shape==='cross'){const t=Math.min(W,D)*.4;vols.push({x:0,y:0,w:W,d:t,z0:0,floors},{x:0,y:0,w:t,d:D,z0:0,floors:Math.max(1,floors-(r()<.35?1:0))})}
  else if(shape==='H'){const aw=W*.28;for(const s of[-1,1])vols.push({x:s*(W/2-aw/2),y:0,w:aw,d:D,z0:0,floors});vols.push({x:0,y:0,w:W-2*aw+.04,d:D*.36,z0:0,floors:Math.max(1,floors-1)})}
  else if(shape==='Z'){vols.push({x:-W*.2,y:-D*.22,w:W*.6,d:D*.56,z0:0,floors},{x:W*.2,y:D*.22,w:W*.6,d:D*.56,z0:0,floors:Math.max(1,floors-(r()<.4?1:0))})}
  else if(shape==='tower'&&floors>=3){const f1=Math.max(1,Math.round(floors*.3));vols.push({x:0,y:0,w:W,d:D,z0:0,floors:f1},{x:0,y:0,w:W*.5,d:D*.5,z0:f1*storey,floors:floors-f1+Math.ceil(floors*.5)})}
  else if(shape==='stepped'&&floors>=3){const f1=Math.ceil(floors*.55),f2=Math.max(1,Math.ceil((floors-f1)*.65)),f3=floors-f1-f2;vols.push({x:0,y:0,w:W,d:D,z0:0,floors:f1},{x:0,y:-D*.06,w:W*.72,d:D*.7,z0:f1*storey,floors:f2});if(f3>0)vols.push({x:0,y:-D*.1,w:W*.45,d:D*.45,z0:(f1+f2)*storey,floors:f3})}
  else vols.push({x:0,y:0,w:W,d:D,z0:0,floors});
  // centre the whole footprint
  const minX=Math.min(...vols.map(v=>v.x-v.w/2)),maxX=Math.max(...vols.map(v=>v.x+v.w/2)),minY=Math.min(...vols.map(v=>v.y-v.d/2)),maxY=Math.max(...vols.map(v=>v.y+v.d/2));
  const cx=(minX+maxX)/2,cy=(minY+maxY)/2;for(const v of vols){v.x-=cx;v.y-=cy;v.top=v.z0+v.floors*storey}
  const inside=(x,y,z,self)=>vols.some(o=>o!==self&&Math.abs(x-o.x)<o.w/2&&Math.abs(y-o.y)<o.d/2&&z>o.z0&&z<o.top);
  const maxTop=Math.max(...vols.map(v=>v.top));

  // walls and plinth
  vols.forEach((v,i)=>{if(!shell)put('box',v.x,v.y,v.z0,v.w,v.d,v.top-v.z0,wall,{collide:true});
    if(v.z0===0&&P.detail>=2)put('box',v.x,v.y,0,v.w+.14,v.d+.14,.55,S.trim,{collide:false})});

  // roofs
  const trimDark='#'+[1,3,5].map(i=>Math.round(parseInt(S.trim.slice(i,i+2),16)*.8).toString(16).padStart(2,'0')).join('');
  const style=P.roof==='auto'?S.roof:P.roof,oh=S.overhang||.4;
  for(const v of vols){
    const top=v.top,ridgeAlongX=v.w>=v.d,L=ridgeAlongX?v.w:v.d,Sd=ridgeAlongX?v.d:v.w,yaw=ridgeAlongX?0:Math.PI/2;
    if(style==='flat'){put('box',v.x,v.y,top,v.w+.2,v.d+.2,.25,roofColour,{collide:true,kind:'roof'});
      const pa=S.parapet||.6;for(const s of[-1,1]){put('box',v.x,v.y+s*(v.d/2),top+.25,v.w+.2,.22,pa,S.trim);put('box',v.x+s*(v.w/2),v.y,top+.25,.22,v.d-.1,pa,S.trim)}
      if(P.detail>=2){const cp=trimDark;for(const s of[-1,1]){put('box',v.x,v.y+s*(v.d/2),top+.25+pa,v.w+.34,.36,.07,cp,{collide:false});put('box',v.x+s*(v.w/2),v.y,top+.25+pa,.36,v.d+.1,.07,cp,{collide:false})}}}
    else if(style==='gable'||style==='irimoya'&&false){if(P.detail>=2){for(const s of[-1,1])put('box',v.x+(ridgeAlongX?0:s*(Sd/2+oh)),v.y+(ridgeAlongX?s*(Sd/2+oh):0),top-.05,ridgeAlongX?L+oh*2:.14,ridgeAlongX?.14:L+oh*2,.24,trimDark,{collide:false})}
      const rise=Math.min(5.5,Sd*(S.pitch||{european:.5,scandinavian:.5,british:.42,mexican:.26}[P.style]||.36));put('gable',v.x,v.y,top,L+oh*2,Sd+oh*2,rise,roofColour,{collide:true,yaw})}
    else if(style==='hip'){const rise=Math.min(4.5,Sd*.3);put(Math.abs(L-Sd)<1.5?'pyr':'hip',v.x,v.y,top,L+oh*2,Sd+oh*2,rise,roofColour,{collide:true,yaw})}
    else if(style==='mono'){put('mono',v.x,v.y,top,v.w+oh*2,v.d+oh*2,Math.min(1.6,v.d*.18),roofColour,{collide:true,yaw:Math.PI})}
    else if(style==='irimoya'){put('hip',v.x,v.y,top,L+oh*2,Sd+oh*2,Math.min(2.2,Sd*.25),roofColour,{collide:true,yaw});put('hip',v.x,v.y,top+Math.min(2.2,Sd*.25)*.55,L*.5,Sd*.5,Math.min(1.6,Sd*.2),roofColour,{collide:false,yaw});
      if(v.z0===0&&v.floors>1)put('box',v.x,v.y,v.z0+storey-.15,v.w+oh*1.4,v.d+oh*1.4,.18,S.trim)}
    else if(style==='dome'){put('box',v.x,v.y,top,v.w+.2,v.d+.2,.25,roofColour,{collide:true})}
  }
  // roof furniture
  const top0=vols.reduce((a,v)=>v.top>a.top?v:a,vols[0]);
  if(S.chimney&&(style==='gable'||style==='hip'||style==='irimoya')){const n=Math.min(S.chimney,vols.length+1);for(let k=0;k<n;k++){const v=vols[k%vols.length];put('box',v.x+(r()-.5)*v.w*.5,v.y-(v.w>=v.d?v.d:0)*.12,v.top,.8,.8,Math.min(5,(Math.min(v.w,v.d)*.3))+1.3,'#7d5043')}}
  if(S.extras==='tank'&&style==='flat'){put('box',top0.x+top0.w*.3,top0.y,top0.top+.25,2.8,2.8,2.4,S.trim,{collide:true});put('cyl',top0.x-top0.w*.2,top0.y,top0.top+.25,2.2,2.2,2.2,'#6f7a80')}
  if(S.extras==='dome'&&P.roof!=='gable'&&r()<.6){const v=vols[0],s=Math.min(v.w,v.d)*.45;put('cyl',v.x,v.y,v.top+.25,s,s,.8,S.trim);put('dome',v.x,v.y,v.top+1.05,s,s,s*.55,'#7aa093',{collide:true})}

  // doors, porches and the way up
  const ground=vols.filter(v=>v.z0===0),front=ground.reduce((a,v)=>v.y+v.d/2>a.y+a.d/2?v:a,ground[0]),fy=front.y+front.d/2;
  const dw=S.door[0],dh=S.door[1];const formal=['italian','european','american','soviet','british','mexican','vietnamese'].includes(P.style);const sovN=P.style==='soviet'?Math.max(1,Math.round(front.w/14)):1;
  let doorX=P.style==='soviet'?front.x+(.5/sovN-.5)*front.w:front.x+(formal?0:Math.round((r()-.5)*(front.w*.3)));
  // the threshold sits on whatever the entrance steps lead up to, and the opening is raised to match so a person standing on it clears the lintel
  const porch=S.porch&&!P.downtown?S.porch:null;
  const thr=porch==='porch'?.3:porch==='veranda'?.55:stairKind==='stoop'?.4:.36;
  put('box',doorX,fy,thr,dw,.2,dh,'#3a2c20',{kind:'door'});ops.push({v:front,side:0,u:doorX-front.x,w:dw,z0:0,z1:thr+dh});
  // Soviet blocks: every section has its own entrance into its own stairwell, a real opening in the wall
  const secDoors=[];if(P.style==='soviet')for(let i=1;i<sovN;i++){const x=front.x+((i+.5)/sovN-.5)*front.w;secDoors.push(x);ops.push({v:front,side:0,u:x-front.x,w:1.6,z0:0,z1:2.3})}
  if(P.detail>=2)put('box',doorX,fy,thr+dh,dw+.5,.3,.18,S.trim);
  if(porch==='porch'){const pw=dw+2.8,pd=1.9;put('box',doorX,fy+pd/2-.15,0,pw,pd+.3,.3,'#9c9a93',{collide:true});put('box',doorX,fy+pd/2,2.6,pw+.4,pd+.2,.18,S.trim);
    for(const s of[-1,1])put('box',doorX+s*(pw/2-.2),fy+pd-.2,.3,.22,.22,2.3,S.trim);put('gable',doorX,fy+pd/2,2.78,pw+.5,pd+.5,.9,roofColour,{ecol:true});
    for(let k=0;k<2;k++)put('box',doorX,fy+pd+.15+k*.3,0,dw+.6,.3,.2-k*.1,'#a8a69f',{collide:true})}
  else if(porch==='veranda'){put('box',front.x,fy+.55,0,front.w+.4,1.7,.55,'#8b6b4a',{collide:true});for(let k=-2;k<=2;k++)put('box',front.x+k*(front.w/4.4),fy+1.3,.55,.18,.18,front.top-.55,S.trim);
    for(let k=0;k<2;k++)put('box',doorX,fy+1.55+k*.28,0,dw+1,.28,.3-k*.12,'#a8a69f',{collide:true})}
  else if(stairKind==='stoop'){put('box',doorX,fy-.15,0,dw,.3,thr,'#8f8a7d',{collide:true});for(let k=0;k<3;k++)put('box',doorX,fy+.2+k*.3,0,dw+.8,.32,.4-k*.13,'#a8a69f',{collide:true})}
  else{put('box',doorX,fy-.15,0,dw,.3,thr,'#8f8a7d',{collide:true});for(let k=0;k<2;k++)put('box',doorX,fy+.25+k*.3,0,dw+.8,.32,.36-k*.17,'#8f8a7d',{collide:true})}

  // steps climbing along a wall, from the ground up to a given height
  const flight=(x,y,dx,dy,width,height,colour,mass=true,z0=0)=>{
    const n=Math.max(2,Math.ceil(height/.2)),riser=height/n,run=Math.min(.3,Math.max(.2,(dx?Math.abs(dx):Math.abs(dy))*0+.28));
    for(let k=0;k<n;k++){const px=x+dx*(k+.5)*run,py=y+dy*(k+.5)*run,h=mass?(k+1)*riser:.1,z=mass?z0:z0+(k+1)*riser-.1;
      put('box',px,py,z,dx?run:width,dy?run:width,h,colour,{collide:true,yaw:0})}
    return n*run};
  const sidePick=r()<.5?1:-1;
  // outside stairs only where they lead somewhere: up to a door on the upper floor, or over the parapet onto a flat roof
  if(stairKind==='roof'&&style==='flat'||stairKind==='side'&&vols[0].floors>=2){
    const v=vols[0],pa=S.parapet||.6,H=stairKind==='roof'?v.top+.25+pa:storey,run=.28,n=Math.ceil(H/.2),len=n*run,wx=v.x+sidePick*(v.w/2+.65),y0=v.y+v.d/2-.4;
    if(len<v.d-1.5){flight(wx,y0,0,-1,1.1,H,S.trim);const ly=y0-len-.5;
      put('box',wx,ly,H-.15,1.1,1,.15,S.trim,{collide:true});
      if(stairKind==='roof')put('box',wx-sidePick*.95,ly,H-.15,1.9,1,.15,S.trim,{collide:true});
      else{put('box',v.x+sidePick*(v.w/2),ly,storey,.2,1.1,2.1,'#3a2c20',{kind:'door'});put('box',wx,ly-.6,H-.15+.15,1.1,.06,.9,'#55585d')}}}
  // a fire escape on the side wall: landings that touch the wall at each floor, joined by stairs that run along it, and a stair down to the ground
  if(stairKind==='fire'||P.downtown&&stairKind!=='none'&&P.stairs==='auto'){
    const v=vols[0],cnt=Math.min(v.floors,8),pd=1.6,run=Math.max(2,Math.ceil(storey/.2))*.28,wx=v.x+v.w/2+.8,iron='#3d3f42',R=pd+run;
    const yk=k=>v.y+(k%2?-R/2:R/2);   // landings alternate along the wall
    if(R<v.d-1)for(let k=1;k<cnt;k++){
      const z=k*storey,y=yk(k);
      put('box',wx,y,z-.1,1.6,pd,.1,iron,{collide:true});
      put('box',wx+.77,y,z,.06,pd,1,iron);for(const e of[-1,1])put('box',wx,y+e*(pd/2-.03),z,1.6,.06,1,iron);
      if(k<cnt-1){const d=yk(k+1)>y?1:-1;flight(wx,y+d*pd/2,0,d,.8,storey,iron,true,z)}}
    if(cnt>1&&R<v.d-1){const y=yk(1),d=y>v.y?1:-1;flight(wx,y+d*(pd/2+run),0,-d,.8,storey,iron,true,0)}}

  // windows and balconies
  const win=S.win,density={few:1.6,normal:1,many:.72}[P.windows]||1,bay=win.gap*density;
  if(P.windows!=='none'){
    for(const v of vols)for(let side=0;side<4;side++){
      const horiz=side<2,L=horiz?v.w:v.d,nx=side===0?0:side===1?0:side===2?1:-1,ny=side===0?1:side===1?-1:0,tx=horiz?1:0,ty=horiz?0:1;
      const off=horiz?v.d/2:v.w/2,n0=Math.max(1,Math.round(L/bay)),n=formal&&horiz&&n0%2===0?n0+1:n0,yaw=horiz?0:Math.PI/2,balCol=new Set(P.balconies==='every'?[...Array(n).keys()]:P.balconies==='some'?[...Array(n).keys()].filter(k=>formal?k===(n-1)/2||k%3===1&&n>5:k%3===1):[]);
      for(let i=0;i<n;i++){const u=(i+.5)/n*L-L/2;if(Math.abs(u)>L/2-win.w/2-.45)continue;
        const px=v.x+nx*off+tx*u,py=v.y+ny*off+ty*u;
        for(let f=0;f<v.floors;f++){const z=v.z0+f*storey+win.sill,zm=z+win.h/2;
          if(inside(px+nx*.7,py+ny*.7,zm,v))continue;
          if(v===front&&side===0&&f===0&&(Math.abs(px-doorX)<dw/2+win.w/2+.4||secDoors.some(x=>Math.abs(px-x)<.8+win.w/2+.4)))continue;
          ops.push({v,side,u:horiz?px-v.x:py-v.y,w:win.w,z0:z,z1:z+win.h});
          const gx=px+nx*.07,gy=py+ny*.07,bal=f>0&&side<2&&S.balcony!=='none'&&balCol.has(i);
          if(bal)balcony(px,py,nx,ny,z-win.sill,yaw,horiz);
          window_(gx,gy,z,yaw,nx,ny,f);
        }}
    }
  }
  function window_(x,y,z,yaw,nx,ny,f){
    const ww=win.w,wh=win.h,look=win.look,gl=S.glass,fr=S.trim;
    if(P.detail<2){put('box',x,y,z,ww,.14,wh,gl,{yaw,kind:'glass'});return}
    // with the glass removed the frame is a ring round the opening, so the window is a real hole (with glass, one plate behind it is lighter)
    if(!P.noGlass)put('box',x,y,z-.06,ww+.2,.12,wh+.12,fr,{yaw});else{const tx=ny,ty=-nx,o=ww/2+.05;put('box',x,y,z-.06,ww+.2,.12,.08,fr,{yaw});put('box',x,y,z+wh-.02,ww+.2,.12,.08,fr,{yaw});
     put('box',x+tx*o,y+ty*o,z-.06,.1,.12,wh+.12,fr,{yaw});put('box',x-tx*o,y-ty*o,z-.06,.1,.12,wh+.12,fr,{yaw})}
    put('box',x+nx*.03,y+ny*.03,z,ww,.14,wh,gl,{yaw,kind:'glass'});
    put('box',x+nx*.12,y+ny*.12,z-.12,ww+.4,.3,.1,fr,{yaw});
    if(look==='carved'){put('box',x+nx*.1,y+ny*.1,z+wh+.02,ww+.5,.24,.16,fr,{yaw});put('gable',x+nx*.1,y+ny*.1,z+wh+.18,ww+.5,.24,.3,fr,{yaw});put('box',x+nx*.1,y+ny*.1,z-.4,ww+.34,.24,.26,fr,{yaw});
      for(const s of[-1,1]){const o=s*(ww/2+.1);put('box',x+(yaw?0:o)+nx*.08,y+(yaw?o:0)+ny*.08,z-.05,yaw?.12:.16,yaw?.16:.12,wh+.1,fr,{yaw:0})}}
    if(P.detail>=3){
      if(look==='shoji'||look==='wide'){const k=look==='shoji'?3:1;for(let m=1;m<=k;m++){const o=(m/(k+1)-.5)*ww;put('box',x+(yaw?0:o)+nx*.1,y+(yaw?o:0)+ny*.1,z,yaw?.14:.05,yaw?.05:.14,wh,fr,{yaw:0})}}
      if(S.shutters&&look!=='slit'){for(const s of[-1,1]){const o=s*(ww/2+ww*.27);put('box',x+(yaw?0:o)+nx*.06,y+(yaw?o:0)+ny*.06,z,yaw?.1:ww*.5,yaw?ww*.5:.1,wh,S.shutters,{yaw:0})}}
      if(look==='tall'||look==='arch')put('box',x+nx*.1,y+ny*.1,z+wh,ww+.5,.26,.2,fr,{yaw});
    }
  }
  // a balcony: slab on corbels, four corner uprights from the slab to a continuous top rail, and balusters between them
  function balcony(px,py,nx,ny,zFloor,yaw,horiz){
    const kind=S.balcony,bw=win.w+.9,bd=kind==='loggia'?1.4:1.15,h=kind==='wood'?.95:1.0,cx=px+nx*(bd/2+.02),cy=py+ny*(bd/2+.02);
    const col=kind==='iron'?'#55585d':kind==='wood'?'#7b5e3e':S.trim,zs=zFloor+.14,box=(x,y,z,lx,ly,hh,c)=>put('box',x,y,z,horiz?lx:ly,horiz?ly:lx,hh,c);
    // lx runs along the wall, ly runs out from it
    const at=(u,o)=>[px+(horiz?u:nx*o),py+(horiz?ny*o:u)];
    const slab=at(0,bd/2+.02);put('box',slab[0],slab[1],zFloor-.02,horiz?bw:bd,horiz?bd:bw,.16,kind==='wood'?'#7b5e3e':S.trim);
    if(P.detail<2)return;
    if(kind==='loggia'){   // a solid concrete parapet on three sides
      for(const[u,o,lx,ly]of[[0,bd,bw,.1],[-(bw/2-.05),bd/2,.1,bd],[bw/2-.05,bd/2,.1,bd]]){const q=at(u,o);box(q[0],q[1],zs,lx,ly,h,col)}return}
    if(kind==='iron'||kind==='wood')for(const u of[-(bw/2-.2),bw/2-.2]){const q=at(u,.3);box(q[0],q[1],zFloor-.34,.14,.6,.32,S.trim)}   // corbels from the wall up to the slab
    const posts=[[-(bw/2-.04),.04],[bw/2-.04,.04],[-(bw/2-.04),bd],[bw/2-.04,bd]];
    for(const[u,o]of posts){const q=at(u,o);box(q[0],q[1],zs,.07,.07,h,col)}
    const top=zs+h-.06;
    {const q=at(0,bd);box(q[0],q[1],top,bw,.08,.06,col)}
    for(const u of[-(bw/2-.04),bw/2-.04]){const q=at(u,bd/2+.02);box(q[0],q[1],top,.08,bd,.06,col)}
    if(P.detail>=3){
      const n=Math.max(2,Math.round((bw-.2)/.2));
      for(let i=1;i<n;i++){const q=at(-(bw/2-.04)+i*(bw-.08)/n,bd);box(q[0],q[1],zs,.03,.03,h-.06,col)}
      const m=Math.max(1,Math.round((bd-.1)/.2));
      for(const u of[-(bw/2-.04),bw/2-.04])for(let i=1;i<m;i++){const q=at(u,.04+i*(bd-.04)/m);box(q[0],q[1],zs,.03,.03,h-.06,col)}}
    else{for(const u of[0]){const q=at(u,bd);box(q[0],q[1],zs+h*.45,bw,.04,.04,col)}}
  }
  // hollow shell: real walls with openings cut for every window and door, floors with a stairwell, rooms and doorways
  if(shell){
    const t=.3,wallcol=wall,dways=[];makeBuilding.doorways=dways;
    // stair cores: a switchback stair in its own enclosed core that opens off the entrance hall, so every flight arrives on a landing with floor beyond it
    const tread=.27,sn=Math.ceil(storey/.18),sn1=Math.ceil(sn/2),sn2=sn-sn1,riser=storey/sn,cores=[],sections=[];
    {const X0=front.x-front.w/2+t,X1=front.x+front.w/2-t,Y0=front.y-front.d/2+t,Y1=front.y+front.d/2-t,secs=P.style==='soviet'?sovN:1;
      for(let i=0;i<secs;i++){const sx0=secs>1?front.x+(i/secs-.5)*front.w+(i?.1:t):X0,sx1=secs>1?front.x+((i+1)/secs-.5)*front.w-(i<secs-1?.1:t):X1;sections.push({x0:sx0,x1:sx1});
        if(front.floors<2)continue;const cxm=secs>1?(sx0+sx1)/2:doorX,cx=clamp(cxm,sx0+1.5,sx1-1.5),yL=Y1-1.3,yB=yL-sn1*tread-1.1,yH=yB+1.1+sn2*tread;
        if(sx1-sx0>=5.8&&yB>Y0+.2)cores.push({cx,x0:cx-1.4,x1:cx+1.4,yL,yB,yH,Y1,Y0,sx0,sx1})}}
    // a stair hall for wings too small for a switchback core (L, U, T and courtyard wings, narrow terrace houses): a straight flight along one wall of a room at the end of a wing
    let hall=null;
    {const vz=vols.filter(v=>v.z0===0),mf=Math.max(...vz.map(v=>v.floors));
      if(mf>=2&&!(front.floors===mf&&cores.length)){
        const sn=Math.ceil(storey/.19),riser=storey/sn,cand=vz.filter(v=>v.floors===mf).sort((a,b)=>(b===front)-(a===front)||b.w*b.d-a.w*a.d);
        for(const v of cand){
          const X0=v.x-v.w/2+t,X1=v.x+v.w/2-t,Y0=v.y-v.d/2+t,Y1=v.y+v.d/2-t,Wi=X1-X0,Di=Y1-Y0,opts=[];
          for(const ax of['y','x']){const L=ax==='y'?Di:Wi,A=ax==='y'?Wi:Di;if(A<1.9||L<sn*.22+1.6)continue;opts.push({ax,L,A,pref:(v===front&&ax==='y'?100:0)+L})}
          if(!opts.length)continue;opts.sort((a,b)=>b.pref-a.pref);const O=opts[0];
          let tread=.26,run=sn*tread;if(run+1.6>O.L){tread=Math.max(.22,(O.L-1.6)/sn);run=sn*tread}
          let Lh=run+1.6;if(O.L-Lh<2.2)Lh=O.L;
          const alo=O.ax==='y'?Y0:X0,ahi=O.ax==='y'?Y1:X1,ulo=O.ax==='y'?X0:Y0,uhi=O.ax==='y'?X1:Y1,cen=O.ax==='y'?v.y:v.x,landOuter=v===front&&O.ax==='y',e=landOuter?1:(cen>=0?1:-1);
          const outer=e>0?ahi:alo,bd=outer-e*Lh,strip=1,two=(uhi-ulo)>=2.5,side=landOuter?(doorX>(ulo+uhi)/2?-1:1):(r()<.5?-1:1);
          const sa=side<0?[ulo+.12,ulo+.12+strip]:[uhi-.12-strip,uhi-.12],sb=side<0?[sa[1]+.12,sa[1]+.12+strip]:[sa[0]-.12-strip,sa[0]-.12];
          hall={v,ax:O.ax,e,outer,bd,s0:landOuter?outer:bd,dirS:landOuter?-e:e,Lh,run,tread,riser,sn,strips:[sa,two?sb:sa],ulo,uhi,alo,ahi,X0,X1,Y0,Y1,rest:O.L-Lh>.01,dpos:side<0?uhi-.7:ulo+.7};break}}}
    const hallXY=(s,u)=>hall.ax==='y'?[u,hall.s0+hall.dirS*s]:[hall.s0+hall.dirS*s,u];
    // doorways between wings that touch
    const joins=[];makeBuilding.joins=joins;
    for(const v of vols)for(let side=0;side<4;side++){const horiz=side<2,sg=side%2===0?1:-1;
      for(const o of vols){if(o===v)continue;
        const near=horiz?Math.abs((v.y+sg*v.d/2)-(o.y-sg*o.d/2))<.35:Math.abs((v.x+sg*v.w/2)-(o.x-sg*o.w/2))<.35;if(!near)continue;
        const a=horiz?Math.max(v.x-v.w/2,o.x-o.w/2):Math.max(v.y-v.d/2,o.y-o.d/2),b=horiz?Math.min(v.x+v.w/2,o.x+o.w/2):Math.min(v.y+v.d/2,o.y+o.d/2);if(b-a<1.8)continue;
        const sideIdx=horiz?(sg>0?0:1):(sg>0?2:3);const base=horiz?v.x:v.y;if(ops.some(p=>p.v===v&&p.side===sideIdx&&p.z0<.5&&p.w<1.7&&!p.isWin&&p.u+base>a+.3&&p.u+base<b-.3))continue;
        // the doorway goes through each wing's corridor: a wing's corridor runs toward the join, so the opening is centred on it
        // (snapped clear of the wing's side walls) instead of landing in the middle of a room
        let pos=(a+b)/2;for(const q of(vols.indexOf(v)<vols.indexOf(o)?[v,o]:[o,v])){if(q===front||(hall&&q===hall.v))continue;
          const lo=(horiz?q.x-q.w/2:q.y-q.d/2)+t,hi=(horiz?q.x+q.w/2:q.y+q.d/2)-t;let c0=Math.max(lo,Math.min(hi-1.25,pos-.625));
          if(c0-lo<2.2)c0=lo;else if(hi-(c0+1.25)<2.2)c0=hi-1.25;pos=c0+.625}
        if(pos<a+.65||pos>b-.65)pos=(a+b)/2;
        const face=horiz?v.y+sg*(v.d/2-t):v.x+sg*(v.w/2-t);if(!(hall&&hall.v===v)&&!joins.some(h=>h.v===v&&h.side===sideIdx&&Math.abs(h.pos-pos)<.01))joins.push({v,side:sideIdx,face,pos,n:horiz?'y':'x'});
        const mid=pos-(horiz?v.x:v.y);for(let f=0;f<Math.min(v.floors,o.floors);f++)ops.push({v,side:sideIdx,u:mid,w:1.3,z0:v.z0+f*storey,z1:v.z0+f*storey+2.1,isWin:false})}}
    // a wall perpendicular to an axis, with doorways: alongY walls sit at x=pos and run in y from a0 to a1
    const pwall=(zb,alongY,pos,a0,a1,doors,th)=>{th=th||.15;for(const d of doors)dways.push({x:alongY?pos:d.c,y:alongY?d.c:pos,z:zb,alongY,w:d.w});const seg=(a,b,z0,z1)=>{if(b-a<.04||z1-z0<.04)return;put('box',alongY?pos:(a+b)/2,alongY?(a+b)/2:pos,z0,alongY?th:b-a,alongY?b-a:th,z1-z0,'#c9c3b2',{kind:'wall',collide:true})};
      let c=a0;for(const d of doors.slice().sort((p,q)=>p.c-q.c)){const a=Math.max(c,d.c-d.w/2),b=Math.min(a1,d.c+d.w/2);seg(c,a,zb,zb+storey);seg(a,b,zb+2.1,zb+storey);c=Math.max(c,b)}seg(c,a1,zb,zb+storey)};
    // rooms: a house plan, not a row of rooms opening into each other. A space deep enough gets a corridor along its long axis
    // with rooms on both sides (one side when shallower); rooms differ in size (one big living room, a small bathroom) and each
    // has its own door off the corridor. Partition walls are moved clear of the windows so none ends in the middle of one.
    // Small spaces are split into a row as before. fromEnd = which end the entrance is at (-1 low, 1 high); unused for corridors,
    // which run the full length so they meet the entrance wherever it is.
    const rnd=k=>{const q=Math.sin(k*12.9898+((seed||0)%9973)*7.31+cores.length*3.3)*43758.5453;return q-Math.floor(q)};
    const clearOfWindows=(ax,p,lo,hi,zb)=>{const bad=[];
      for(const o of ops){const v=o.v;if(o.z1<zb+.1||o.z0>zb+storey-.1)continue;const horiz=o.side<2;
        if(ax==='x'&&horiz){const wy=v.y+(o.side===0?1:-1)*v.d/2;if(Math.abs(wy-lo)<.8||Math.abs(wy-hi)<.8)bad.push([v.x+o.u-o.w/2-.2,v.x+o.u+o.w/2+.2])}
        if(ax==='y'&&!horiz){const wx=v.x+(o.side===2?1:-1)*v.w/2;if(Math.abs(wx-lo)<.8||Math.abs(wx-hi)<.8)bad.push([v.y+o.u-o.w/2-.2,v.y+o.u+o.w/2+.2])}}
      for(const d of[0,.25,-.25,.5,-.5,.75,-.75,1,-1,1.3,-1.3]){const q=p+d;if(!bad.some(([a,b])=>q>a&&q<b))return q}return p};
    const rooms=(zb,x0,x1,y0,y1,axis,fromEnd)=>{if(x1-x0<1.6||y1-y0<1.6)return;const ax=axis||((x1-x0)>=(y1-y0)?'x':'y'),len=ax==='x'?x1-x0:y1-y0,dep=ax==='x'?y1-y0:x1-x0;
      const A0=ax==='x'?x0:y0,B0=ax==='x'?y0:x0,B1=B0+dep,sd=Math.round((x0*31+y0*17+zb*7)*10);
      // a cross wall at distance p along the long axis, from across lo to hi; a long wall at across position q
      const cross=(p,lo,hi,doors)=>pwall(zb,ax==='x',p,lo,hi,doors),long=(q,doors)=>pwall(zb,ax!=='x',q,A0,A0+len,doors);
      // widths for n rooms filling L: varied, none under 2.2 m
      const widths=(L,k0)=>{const n=clamp(Math.round(L/3.6),1,6),w=[];let sum=0;for(let i=0;i<n;i++){const x=.7+.6*rnd(sd+k0+i);w.push(x);sum+=x}
        let out=w.map(x=>x/sum*L);if(n>1&&out.some(x=>x<2.2))out=Array(n).fill(L/n);return out};
      // the hall staircase, if it runs through this space: the corridor keeps clear of it and no partition crosses it,
      // so the stairs end up in a room (as in most houses) with that room's door off the corridor
      let ob=null;if(hall){const a=[hall.s0+hall.dirS*.6,hall.s0+hall.dirS*(1+hall.run)],u=[Math.min(hall.strips[0][0],hall.strips[1][0])-.1,Math.max(hall.strips[0][1],hall.strips[1][1])+.1],
        al=[Math.min(...a),Math.max(...a)],wx=hall.ax==='y'?u:al,wy=hall.ax==='y'?al:u;
        if(wx[1]>x0&&wx[0]<x1&&wy[1]>y0&&wy[0]<y1)ob={along:ax==='x'?wx:wy,across:ax==='x'?wy:wx}}
      const hitsOb=(lo,hi)=>ob&&ob.across[1]>lo&&ob.across[0]<hi;
      if(len<4.5||dep<3.4){const n=clamp(Math.floor(len/3.5),1,4),cuts=[];
        for(let k=1;k<n;k++){let p=clearOfWindows(ax,A0+len*k/n,B0,B1,zb);
          // a partition that would cut through the stairs moves to the nearer end of the flight, or is left out
          if(hitsOb(B0,B1)&&p>ob.along[0]-.3&&p<ob.along[1]+.3){const a=ob.along[0]-.3,b=ob.along[1]+.3;p=p-a<b-p?a:b;if(p<A0+1.6||p>A0+len-1.6)continue}
          if(cuts.some(q=>Math.abs(q-p)<1.6))continue;cuts.push(p)}
        cuts.forEach((p,k)=>{let c=B0+dep*((k+1)%2?.3:.7);
          // a cut at the end of the flight: its door goes beside the stairs, not into them
          if(ob&&p>ob.along[0]-.35&&p<ob.along[1]+.35&&c+.5>ob.across[0]&&c-.5<ob.across[1]){const lo=ob.across[0]-B0,hi=B1-ob.across[1];c=lo>=hi?(B0+ob.across[0])/2:(ob.across[1]+B1)/2}
          cross(p,B0,B1,[{c,w:.95}])});return}
      // one-sided: the corridor runs along the front (+Y, where the doors are) or, across the building, along the side nearest the middle
      let front=ax==='x'?true:(x0+x1)/2<0;const cw=1.25;let double=dep>=8.2;
      // a doorway into the next wing: its corridor meets it. A join at the end of the corridor centres the corridor on it;
      // a join along a long wall puts the corridor against that wall.
      let forced=null;for(const h of joins){const hn=h.n,fa=hn==='x'?[x0,x1]:[y0,y1],al=hn==='x'?[y0,y1]:[x0,x1];
        if(!fa.some(e=>Math.abs(e-h.face)<.06)||h.pos<al[0]-.01||h.pos>al[1]+.01)continue;
        if(hn===ax){forced=Math.max(B0,Math.min(B1-cw,h.pos-cw/2));break}
        const hiSide=Math.abs(h.face-(ax==='x'?y1:x1))<.06;front=hiSide;double=false;forced=null;break}
      if(forced!=null){const f2=forced;double=true;var forcedC0=(f2-B0<2.2)?B0:(B1-(f2+cw)<2.2)?B1-cw:f2}
      let c0=forcedC0!=null?forcedC0:double?B0+(dep-cw)/2:(front?B1-cw:B0);
      if(ob&&hitsOb(c0,c0+cw)){const up=ob.across[1]+.02,dn=ob.across[0]-cw-.02;
        if(double){c0=up+cw<=B1-2.2?up:dn>=B0+2.2?dn:c0}
        // one-sided: the corridor runs right beside the stairs; with no room for it the space stays an open stair hall
        else if(up+cw<=B1+.01){front=false;c0=up}else if(dn>=B0-.01){front=true;c0=dn}else return}
      const c1=c0+cw,bands=double?[[B0,c0,c0],[c1,B1,c1]]:[front?[B0,c0,c0]:[c1,B1,c1]];
      bands.forEach(([lo,hi,wallAt],bi)=>{if(hi-lo<2)return;const ws=widths(len,bi*13),doors=[];let at=A0;
        ws.forEach((w,i)=>{if(at>=A0+len-.5)return;let end=i===ws.length-1?A0+len:clearOfWindows(ax,at+w,lo,hi,zb);
          // a partition never cuts through the stairs: the room grows to take the whole flight
          if(hitsOb(lo,hi)&&end>ob.along[0]-.3&&end<ob.along[1]+.3)end=Math.min(A0+len,ob.along[1]+.3);if(i<ws.length-1&&A0+len-end<1.6)end=A0+len;
          // the door sits near the corridor end of the room nearest the entrance, so furniture can go along the far wall
          const dc=Math.max(at+.6,Math.min(end-.6,(at+end)/2+(rnd(sd+i+bi*7)-.5)*Math.max(0,end-at-1.6)));
          doors.push({c:dc,w:.9});if(end<A0+len-.01)cross(end,lo,hi,[]);at=end});
        long(wallAt,doors)})};
    for(const v of vols){
      for(let f=0;f<=v.floors;f++){const zb=v.z0+f*storey;
        const slab=(x0,x1,y0,y1,z,h)=>{if(x1-x0>.05&&y1-y0>.05)put('box',(x0+x1)/2,(y0+y1)/2,z,x1-x0,y1-y0,h,'#8f8a7d',{kind:'slab',collide:true})};
        const X0=v.x-v.w/2+t,X1=v.x+v.w/2-t,Y0=v.y-v.d/2+t,Y1=v.y+v.d/2-t,vc=v===front?cores:[];
        const slabHoles=(x0,x1,y0,y1,z,h,holes)=>{const xs=[...new Set([x0,x1,...holes.flatMap(q=>[q.x0,q.x1]).filter(x=>x>x0&&x<x1)])].sort((p,q)=>p-q);
          for(let i=0;i+1<xs.length;i++){const a=xs[i],b=xs[i+1],hs=holes.filter(q=>q.x0<b-1e-6&&q.x1>a+1e-6).sort((p,q)=>p.y0-q.y0);let c=y0;for(const q of hs){slab(a,b,c,Math.max(c,q.y0),z,h);c=Math.max(c,q.y1)}slab(a,b,c,y1,z,h)}};
        const hv=hall&&hall.v===v&&f>=1&&f<v.floors;
        if(f===0){if(v.z0===0)slab(X0,X1,Y0,Y1,0,.15)}
        else if(f<v.floors&&vc.length){const z=zb-.2;let cur=X0;for(const c of vc.slice().sort((a,b)=>a.cx-b.cx)){slab(cur,c.cx-1.33,Y0,Y1,z,.2);slab(c.cx-1.33,c.cx+1.33,Y0,c.yB,z,.2);slab(c.cx-1.33,c.cx+1.33,c.yH,Y1,z,.2);cur=c.cx+1.33}slab(cur,X1,Y0,Y1,z,.2)}
        else if(hv){const st=hall.strips[(f-1)%2],p1=hallXY(.8,st[0]),p2=hallXY(.8+hall.run,st[1]);slabHoles(X0,X1,Y0,Y1,zb-.2,.2,[{x0:Math.min(p1[0],p2[0]),x1:Math.max(p1[0],p2[0]),y0:Math.min(p1[1],p2[1]),y1:Math.max(p1[1],p2[1])}])}
        else slab(X0,X1,Y0,Y1,f===v.floors?v.top-.2:zb-.2,.2);
        if(f>=1&&f<v.floors)for(const c of vc){const lower=v.z0+(f-1)*storey,S2='#8f8a7d';
          // steps and landings are slabs, not solid blocks down to the floor: the flight of the floor above sits right over this one,
          // and a solid one left only about half a storey of headroom at the top of each flight
          const step=(x,y,lx,ly,top,th)=>put('box',x,y,lower+Math.max(0,top-th),lx,ly,Math.min(top,th),S2,{kind:'stair',collide:true});
          for(let k=0;k<sn1;k++)step(c.cx-.7,c.yL-(k+.5)*tread,1.2,tread,(k+1)*riser,.45);
          step(c.cx,c.yB+.55,2.6,1.1,sn1*riser,.3);
          for(let k=0;k<sn2;k++)step(c.cx+.7,c.yB+1.1+(k+.5)*tread,1.2,tread,(sn1+k+1)*riser,.45)}
        if(hv){const k=f-1,st=hall.strips[k%2],odd=k%2===1,lower=v.z0+k*storey,uc=(st[0]+st[1])/2;
          for(let i=0;i<hall.sn;i++){const sc=.8+(odd?hall.run-(i+.5)*hall.tread:(i+.5)*hall.tread),p=hallXY(sc,uc);put('box',p[0],p[1],lower,hall.ax==='y'?st[1]-st[0]:hall.tread,hall.ax==='y'?hall.tread:st[1]-st[0],(i+1)*hall.riser,'#8f8a7d',{kind:'stair',collide:true})}}
        if(f===v.floors)break;
        // walls
        for(let side=0;side<4;side++){
          const horiz=side<2,span=horiz?v.w:v.d-2*t,sg=(side===0||side===2)?1:-1,wx=horiz?v.x:v.x+sg*(v.w/2-t/2),wy=horiz?v.y+sg*(v.d/2-t/2):v.y;
          const list=ops.filter(o=>o.v===v&&o.side===side&&o.z0>=zb-.05&&o.z0<zb+storey-.2).sort((a,b)=>a.u-b.u);
          const seg=(a,b,z0,z1)=>{if(b-a<.04||z1-z0<.04)return;put('box',horiz?wx+(a+b)/2:wx,horiz?wy:wy+(a+b)/2,z0,horiz?b-a:t,horiz?t:b-a,z1-z0,wallcol,{kind:'wall',collide:true})};
          let c=-span/2;for(const o of list){const a=clamp(o.u-o.w/2,-span/2,span/2),b=clamp(o.u+o.w/2,-span/2,span/2);if(a<c)continue;seg(c,a,zb,zb+storey);seg(a,b,zb,o.z0);seg(a,b,o.z1,zb+storey);c=b}
          seg(c,span/2,zb,zb+storey)}
        if(!P.interior)continue;
        // interior walls: the stair core, then rooms off it (or the whole floor split into rooms when there is no core)
        if(v===front&&vc.length){
          for(const c of vc){
            pwall(zb,true,c.x0,c.Y0,c.Y1,[{c:c.yL+.65,w:1},...(c.yB-.075-c.Y0>2.2?[{c:(c.Y0+c.yB)/2,w:.95}]:[])]);
            pwall(zb,true,c.x1,c.yB-.075,c.Y1,[{c:c.yL+.65,w:1}]);
            pwall(zb,false,c.yB-.075,c.x0,c.x1,[]);
            rooms(zb,c.sx0,c.x0,c.Y0,c.Y1,null,1);rooms(zb,c.x1,c.sx1,c.Y0,c.Y1,null,-1);
            if(c.yB-.075-c.Y0>2.2)rooms(zb,c.x0,c.x1,c.Y0,c.yB-.075,null,1)}
          for(let i=1;i<sections.length;i++)pwall(zb,true,sections[i].x0-.1,Y0,Y1,[],.2)}
        else if(v===front){for(let i=1;i<sections.length;i++)pwall(zb,true,sections[i].x0-.1,Y0,Y1,[],.2);for(const s of sections)rooms(zb,s.x0,s.x1,Y0,Y1,null,1)}
        else if(hall&&v===hall.v){
          if(hall.rest){const al=hall.ax==='y';pwall(zb,!al,hall.bd,hall.ulo,hall.uhi,[{c:hall.dpos,w:1.1}]);
            if(al)rooms(zb,X0,X1,hall.e>0?Y0:hall.bd,hall.e>0?hall.bd:Y1,'y',1);else rooms(zb,hall.e>0?X0:hall.bd,hall.e>0?hall.bd:X1,Y0,Y1,'x',1)}}
        else{const j=ops.find(o=>o.v===v&&!o.isWin&&o.w===1.3),ax=j?(j.side<2?'y':'x'):null;rooms(zb,X0,X1,Y0,Y1,ax,j?1:0)}
      }}

    // no doorway opens onto a wall: where a partition (or a stair-core wall) stands right in front of a doorway, a doorway-wide gap is cut in it
    {const inBox=(q,x,y,z)=>{const c=Math.cos(q.yaw||0),s=Math.sin(q.yaw||0),dx=x-q.x,dy=y-q.y,lx=dx*c+dy*s,ly=-dx*s+dy*c;return Math.abs(lx)<q.len/2+.02&&Math.abs(ly)<q.depth/2+.02&&z>q.z&&z<q.z+q.height};
     for(const d of dways)for(const sd of[-1,1])for(const off of[.3,.6,.9]){const x=d.x+(d.alongY?sd*off:0),y=d.y+(d.alongY?0:sd*off),z=d.z+1.2;
       const i=pieces.findIndex(q=>q.kind==='wall'&&q.collide&&!q.yaw&&Math.min(q.len,q.depth)<=.22&&inBox(q,x,y,z));if(i<0)continue;
       const q=pieces[i],alongX=q.len>=q.depth,L=alongX?q.len:q.depth,c0=alongX?q.x:q.y,lo=c0-L/2,hi=c0+L/2,mid=alongX?x:y,g0=Math.max(lo,mid-.55),g1=Math.min(hi,mid+.55);
       pieces.splice(i,1);for(const [a,b] of[[lo,g0],[g1,hi]])if(b-a>.04)pieces.push({...q,[alongX?'x':'y']:(a+b)/2,[alongX?'len':'depth']:b-a});
       if(q.z+q.height>d.z+2.15)pieces.push({...q,[alongX?'x':'y']:(g0+g1)/2,[alongX?'len':'depth']:g1-g0,z:d.z+2.1,height:q.z+q.height-(d.z+2.1)});break}}
    // a concrete frame: columns at the corners and between window bays, running the full height
    for(const v of vols){const seen=new Set();
      const addCol=(x,y)=>{const k=x.toFixed(2)+','+y.toFixed(2);if(seen.has(k))return;seen.add(k);put('box',x,y,v.z0,.4,.4,v.top-v.z0,mixHex(wall,.86),{kind:'col',collide:true})};
      const gaps=side=>ops.filter(o=>o.v===v&&o.side===side).map(o=>[o.u-o.w/2-.3,o.u+o.w/2+.3]);
      for(const sx of[-1,1])for(const sy of[-1,1])addCol(v.x+sx*(v.w/2-.2),v.y+sy*(v.d/2-.2));
      for(const side of[0,1,2,3]){const horiz=side<2,sg=side%2===0?1:-1,L=horiz?v.w:v.d,n=Math.max(1,Math.round(L/3.6)),g=gaps(side);
        for(let k=1;k<n;k++){const u=-L/2+.2+k*(L-.4)/n;if(g.some(([a,b])=>u>a&&u<b))continue;addCol(horiz?v.x+u:v.x+sg*(v.w/2-.2),horiz?v.y+sg*(v.d/2-.2):v.y+u)}}}
  }
  // regional character: the details that make each place read as itself (from reference on each region's houses)
  if(P.detail>=2){
    const K=P.style,dark=(c,k)=>{const q=rgb(c);return'#'+q.map(v=>Math.round(v*k).toString(16).padStart(2,'0')).join('')};
    const tops=vols.filter(v=>v.top>=maxTop-.01);
    if(K==='italian'||K==='european'||K==='british'){
      // string course between floors; Italian houses also get a deep eaves cornice and stone quoins at the corners
      for(const v of vols)for(let f=1;f<v.floors;f++)put('box',v.x,v.y,v.z0+f*storey-.12,v.w+.12,v.d+.12,.24,S.trim);
      if(K==='italian')for(const v of vols){put('box',v.x,v.y,v.top-.4,v.w+.5,v.d+.5,.4,S.trim);
        if(P.detail>=3)for(const sx of[-1,1])for(const sy of[-1,1])for(let k=0;k*.6<v.top-v.z0-.5;k++)put('box',v.x+sx*(v.w/2-(k%2?.3:.2)+.02),v.y+sy*(v.d/2-(k%2?.3:.2)+.02),v.z0+k*.6,k%2?.7:.5,k%2?.7:.5,.58,S.trim)}
      // pilasters framing the front door
      for(const s of[-1,1])put('box',doorX+s*(dw/2+.2),fy+.05,0,.3,.25,dh+.1,S.trim);
      // dormer windows in the steep roofs
      if((K==='european'||K==='british')&&style==='gable')for(const v of vols){if(v.w<v.d||v.top<storey*2)continue;const Sd=v.d,rise=Math.min(5.5,Sd*.5);if(rise<2.5)continue;
        const t=Sd*.2,zz=v.top+rise*(1-t/(Sd/2+oh))-.3;
        for(let k=0;k<(v.w>14?3:2);k++){const dx=((k+.5)/(v.w>14?3:2)-.5)*v.w*.7;
          put('box',v.x+dx,v.y+t,zz,1.5,1.1,1.5,wall,{ecol:true});put('gable',v.x+dx,v.y+t+.3,zz+1.5,1.9,2.1,.8,roofColour,{yaw:Math.PI/2,ecol:true});put('box',v.x+dx,v.y+t+.56,zz+.35,.9,.1,.9,S.glass,{kind:'glass'})}}}
    if(K==='soviet'){
      // sections: one entrance with a canopy and a tall stair-window strip per staircase, and a band between floors
      const v=front,n=sovN;
      for(const vv of vols)for(let f=1;f<vv.floors;f++)put('box',vv.x,vv.y,vv.z0+f*storey-.1,vv.w+.08,vv.d+.08,.2,dark(wall,.82));
      for(let i=0;i<n;i++){const x=v.x+((i+.5)/n-.5)*v.w,yy=v.y+v.d/2,y2=v.y-v.d/2;
        if(i>0)put('box',x,yy,0,1.6,.2,2.3,'#3a2c20',{kind:'door'});put('box',x,yy+.9,2.55,3,1.8,.16,S.trim,{collide:true});for(const s of[-1,1])put('box',x+s*1.35,yy+1.7,0,.12,.12,2.55,S.trim);
        put('box',x,yy+.06,.9+storey*.5,1,.1,v.floors*storey-storey*.9,S.glass,{kind:'glass'});put('box',x,y2-.06,.9+storey*.5,1,.1,v.floors*storey-storey*.9,S.glass,{kind:'glass'})}}
    if(K==='afghan'){
      // beam ends poking out under the roof edge, shallow mud domes on some roofs, and a tall mud wall round the yard
      for(const v of tops){const side=1;for(let i=0;i*.8<v.w-.6;i++)put('box',v.x-v.w/2+.5+i*.8,v.y+v.d/2+.1,v.top-.5,.16,.35,.16,'#5b4630');}
      if(r()<.45){const v=pick(r,tops),d=Math.min(v.w,v.d)*.7;put('dome',v.x,v.y,v.top+.25,d,d,d*.35,wall,{collide:true})}
      if(r()<.5){const mx=1.8,mz=2.2,t=.5,x0=minX-cx-mx,x1=maxX-cx+mx,y0=minY-cy-mx,y1=maxY-cy+mx,g=2.2,W2=x1-x0;
        put('box',(x0+x1)/2,y0,0,W2,t,mz,wall,{collide:true});put('box',x0,(y0+y1)/2,0,t,y1-y0,mz,wall,{collide:true});put('box',x1,(y0+y1)/2,0,t,y1-y0,mz,wall,{collide:true});
        const seg=(W2-g)/2;put('box',x0+seg/2,y1,0,seg,t,mz,wall,{collide:true});put('box',x1-seg/2,y1,0,seg,t,mz,wall,{collide:true});
        for(const s of[-1,1])put('box',(x0+x1)/2+s*(g/2+.2),y1,0,.55,.7,mz+.5,S.trim,{collide:true});put('box',(x0+x1)/2,y1,mz,g+.9,.5,.3,S.trim)}}
    if(K==='middleeast'){
      // crenellated parapet, carved wooden oriel windows (mashrabiya) up the front, and domed rooftops
      for(const v of tops)for(const s of[-1,1])for(let i=0;i*1.1<v.w-.6;i++)put('box',v.x-v.w/2+.6+i*1.1,v.y+s*v.d/2,v.top+.25+(S.parapet||.6),.5,.26,.4,S.trim);
      const v=front;if(v.floors>=2)for(const x of v===front&&v.w>12?[-v.w*.28,v.w*.28]:[v.w*.25]){const zz=storey+.5;
        put('box',v.x+x,v.y+v.d/2+.4,zz,2.2,.8,1.5,'#6b4a2b',{collide:true});for(let k=0;k<5;k++)put('box',v.x+x-.8+k*.4,v.y+v.d/2+.82,zz+.1,.06,.06,1.3,'#3f2b18');put('box',v.x+x,v.y+v.d/2+.4,zz+1.5,2.5,.95,.14,S.trim)}}
    if(K==='japanese'||K==='chinese'){
      // dark timber base, posts holding up the deep eaves, and a small gabled genkan porch over the door
      for(const v of vols){if(v.z0)continue;put('box',v.x,v.y,0,v.w+.05,v.d+.05,.9,'#4a3a2a');
        for(const sx of[-1,1])for(const sy of[-1,1])put('box',v.x+sx*(v.w/2+.55),v.y+sy*(v.d/2+.55),0,.2,.2,v.top,S.trim)}
      put('gable',doorX,fy+.9,dh+.3,dw+1.6,1.8,.9,roofColour,{yaw:Math.PI/2*0,ecol:true});put('box',doorX,fy+.5,.0,dw+.9,.9,.12,'#8b6b4a')}
    if(K==='african'||K==='mexican'){
      // lime-washed base, a shaded front veranda and painted shutters
      for(const v of vols)put('box',v.x,v.y,0,v.w+.06,v.d+.06,.7,'#e7dfcc');
      put('box',doorX,fy+.9,storey-.35,Math.min(front.w*.7,7),1.8,.14,roofColour,{collide:true});for(const s of[-1,1])put('box',doorX+s*Math.min(front.w*.35,3.5),fy+1.7,0,.16,.16,storey-.35,'#5b4630')}
    if(K==='american'&&!P.downtown&&r()<.6){
      // an attached garage with its own gable
      const s=r()<.5?-1:1,gw=5,gd=Math.min(7,front.d),gx=front.x+s*(front.w/2+gw/2-.1),gy=fy-gd/2;
      put('box',gx,gy,0,gw,gd,2.8,wall,{collide:true});put('gable',gx,gy,2.8,gw+.7,gd+.7,1.5,roofColour,{collide:true,yaw:Math.PI/2});put('box',gx,fy+.02,0,gw*.8,.12,2.2,'#d8d6cf')}
    if(K==='american'&&P.downtown){
      // shopfront glazing and an awning at street level, and a heavy cornice
      const v=front;put('box',v.x,fy+.05,.4,v.w*.7,.14,2.6,'#3b4a55');put('box',v.x,fy+.5,3.2,v.w*.72,1,.18,'#8a2f2a');
      for(const q of vols)put('box',q.x,q.y,q.top-.5,q.w+.5,q.d+.5,.5,S.trim)}
  }
  // destruction. Blasts (painted by hand, or placed automatically for Damaged and Ruin) knock out wall panels, column tops, floor slabs and
  // roof sections. Whatever loses its support falls or hangs, cut edges are ragged, columns keep their rebar, and rubble piles up below.
  const LV=P.level!==undefined?P.level:P.condition==='ruin'?90:P.condition==='damaged'?40:0,autoD=LV>0&&P.condition!=='intact',blasts=(P.blasts||[]).map(b=>({...b}));
  if(autoD){const ruin=LV>=45,n=1+Math.round(LV/100*6)+(r()<.5?1:0),sc=Math.max(.8,Math.min(1.6,maxTop/9));
    for(let k=0;k<n;k++){const v=pick(r,vols),sd=k===0?0:k===1?(r()<.5?2:3):Math.floor(r()*4),h=sd<2,u=r()-.5,H=v.top-v.z0;
      blasts.push({x:h?v.x+u*v.w*.8:v.x+(sd===2?1:-1)*v.w/2,y:h?v.y+(sd===0?1:-1)*v.d/2:v.y+u*v.d*.8,z:v.z0+(.15+r()*.7)*H,r:(2+LV*.03+r()*(1.6+LV*.015))*sc})}
    if(ruin){const v=pick(r,vols.filter(q=>q.top>=maxTop-.01));blasts.push({x:v.x+(r()-.5)*v.w*.6,y:v.y+(r()-.5)*v.d*.6,z:v.top,r:(4+r()*3)*sc})}}
  if(blasts.length){
    const nzf=(x,y,z)=>{const q=Math.sin(x*12.9898+y*78.233+z*37.719+seed*.013)*43758.5453;return q-Math.floor(q)};
    const strip=LV>=60;
    const field=(x,y,z,j=.4)=>{let f=0;for(const b of blasts)f=Math.max(f,1-Math.hypot(x-b.x,y-b.y,(z-b.z)*1.15)/b.r);f=f>0?f+(nzf(x,y,z)-.5)*j:f;
      if(strip){const hh=z/Math.max(maxTop,1),g=Math.max(0,Math.min(1,(hh-.4)/.4));if(g>0)f=Math.max(f,g*(.25+.9*nzf(Math.floor(x/2.2)+.5,Math.floor(y/2.2)+.5,Math.floor(z/2.6)+.5)))}return f};
    const ext=p=>{const c=Math.abs(Math.cos(p.yaw)),n=Math.abs(Math.sin(p.yaw));return[(c*p.len+n*p.depth)/2,(n*p.len+c*p.depth)/2]};
    const near=(p,m=1.3)=>{const[ex,ey]=ext(p);return blasts.some(b=>Math.hypot(Math.max(0,Math.abs(b.x-p.x)-ex),Math.max(0,Math.abs(b.y-p.y)-ey),Math.max(0,b.z-(p.z+p.height),p.z-b.z))<b.r*m)};
    const concrete=['#9a958a','#8a857a','#a39e92','#7f7a70'],out=[],sup=[],tiles=[],others=[];let nDeb=0;
    const emit=o=>out.push({yaw:0,collide:false,kind:'',pitch:0,roll:0,...o});
    const debris=(x,y,sz,col,hm=.5)=>{if(nDeb++>340)return;emit({shape:'box',x:x+(r()-.5)*1.6,y:y+(r()-.5)*1.6,z:0,len:sz*(.7+r()*.8),depth:sz*(.6+r()*.7),height:sz*hm*(.5+r()),yaw:r()*3.14,pitch:(r()-.5)*.7,roll:(r()-.5)*.7,colour:col,kind:'rubble',collide:sz>.6})};
    for(const p of pieces){
      if(p.kind==='wall'&&p.yaw===0){
        if(!near(p)){out.push(p);sup.push({x:p.x,y:p.y,ex:p.len/2,ey:p.depth/2,top:p.z+p.height});continue}
        // near a blast the wall is cut into small cells so the broken edge is ragged
        const long=p.len>=p.depth,L=long?p.len:p.depth,nu=Math.max(1,Math.min(14,Math.ceil(L/.8))),nv=Math.max(1,Math.min(8,Math.ceil(p.height/.8))),K=[];
        for(let i=0;i<nu;i++){K.push([]);for(let j=0;j<nv;j++){const o=(i+.5)/nu-.5,cx2=long?p.x+o*p.len:p.x,cy2=long?p.y:p.y+o*p.depth,cz2=p.z+(j+.5)/nv*p.height,f=field(cx2,cy2,cz2);K[i].push({cx:cx2,cy:cy2,cz:cz2,f,keep:f<=.3})}}
        for(let j=1;j<nv;j++)for(let i=0;i<nu;i++){const c=K[i][j];if(c.keep&&!K[i][j-1].keep&&!(K[i-1]&&K[i-1][j].keep)&&!(K[i+1]&&K[i+1][j].keep)){c.keep=false;c.fell=true}}
        for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const c=K[i][j],cw=long?L/nu:p.len,cd=long?p.depth:L/nu,ch=p.height/nv;
          if(!c.keep){if(c.fell||c.f>.3&&r()<.35)debris(c.cx,c.cy,Math.max(.3,Math.min(cw,ch)*.9),pick(r,concrete));continue}
          let h=ch;if(c.f>.12&&(j===nv-1||!K[i][j+1].keep))h*=.3+.55*nzf(c.cx,c.cy,c.cz+1);
          out.push({...p,x:c.cx,y:c.cy,z:p.z+j*ch,len:cw,depth:cd,height:h,colour:mixHex(p.colour,.92+nzf(c.cx,c.cy,c.cz)*.14)});sup.push({x:c.cx,y:c.cy,ex:cw/2,ey:cd/2,top:p.z+j*ch+h})}}
      else if(p.kind==='col'){
        if(!near(p,1.2)){out.push(p);sup.push({x:p.x,y:p.y,ex:.2,ey:.2,top:p.z+p.height});continue}
        let cut=p.height;for(let zz=p.z;zz<p.z+p.height;zz+=.35)if(field(p.x,p.y,zz+.17,0)>.3){cut=zz-p.z;break}
        if(cut<.5){debris(p.x,p.y,.5,pick(r,concrete));continue}
        out.push({...p,height:cut});sup.push({x:p.x,y:p.y,ex:.2,ey:.2,top:p.z+cut});
        if(cut<p.height)for(let k=0;k<3;k++)emit({shape:'box',x:p.x+(k-1)*.1,y:p.y+(r()-.5)*.12,z:p.z+cut,len:.035,depth:.035,height:.5+r()*.6,colour:'#7a4a35',pitch:(r()-.5)*.35,roll:(r()-.5)*.35,kind:'rebar'})}
      else if(p.kind==='slab'||p.kind==='roof'){
        if(p.kind==='slab'&&p.z<.1||!near(p,4.5)){out.push(p);tiles.push({...p,far:true});continue}
        const c=Math.cos(p.yaw),n=Math.sin(p.yaw),pitched=p.shape!=='box',max=pitched?2.2:1.8,nx=Math.max(1,Math.ceil(p.len/max)),ny=pitched?1:Math.max(1,Math.ceil(p.depth/max));
        for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const u=((i+.5)/nx-.5)*p.len,w=((j+.5)/ny-.5)*p.depth;
          tiles.push({...p,shape:pitched&&p.shape!=='mono'?'gable':p.shape,x:p.x+u*c-w*n,y:p.y+u*n+w*c,len:p.len/nx,depth:p.depth/ny,src:p})}}
      else others.push(p)}
    // slabs and roof sections: gone in a blast, hanging where they only just hold, fallen where nothing carries them any more
    for(const t of tiles){const[ex,ey]=ext(t);t.ex=ex;t.ey=ey}
    const supp=t=>sup.some(s=>s.top>=t.z-.35&&Math.max(0,Math.abs(s.x-t.x)-s.ex-t.ex)<.9&&Math.max(0,Math.abs(s.y-t.y)-s.ey-t.ey)<.9);
    for(const t of tiles){if(t.far){t.lv=0;t.gone=false;t.f=0;continue}t.f=field(t.x,t.y,t.z+t.height/2);t.gone=t.f>.3;t.lv=supp(t)?0:9}
    for(let pass=1;pass<=2;pass++)for(const t of tiles){if(t.lv<=pass||t.gone)continue;if(tiles.some(o=>o!==t&&!o.gone&&o.lv===pass-1&&Math.abs(o.z-t.z)<.3&&Math.hypot(o.x-t.x,o.y-t.y)<(o.ex+t.ex+o.ey+t.ey)/2+.5))t.lv=pass}
    for(const t of tiles){if(t.far)continue;
      if(t.gone||t.lv===9){if(t.z>.5||t.gone)emit({shape:'box',x:t.x+(r()-.5)*1.6,y:t.y+(r()-.5)*1.6,z:r()*.4,len:t.len*.9,depth:t.depth*.9,height:t.shape==='box'?Math.max(.2,t.height):.22,yaw:t.yaw+(r()-.5)*.6,pitch:(r()-.5)*.6,roll:(r()-.5)*.6,colour:t.shape==='box'&&t.kind==='slab'?t.colour:pick(r,concrete),kind:'rubble'});continue}
      let b=null,bd=1e9;for(const q of blasts){const d=Math.hypot(q.x-t.x,q.y-t.y);if(d<bd){bd=d;b=q}}
      const hang=t.lv>=1||t.f>.12;
      if(hang&&b){const th=t.lv>=2?.45:.25,dx=(b.x-t.x)/(bd||1),dy=(b.y-t.y)/(bd||1),c=Math.cos(t.yaw),n=Math.sin(t.yaw),ldx=dx*c+dy*n,ldy=-dx*n+dy*c;
        out.push({...t,z:t.z-.12*(t.lv+1),pitch:th*ldx,roll:-th*ldy});
        if(t.shape==='box')emit({shape:'box',x:t.x+dx*(t.len/2),y:t.y+dy*(t.len/2),z:t.z-.1,len:.7,depth:.03,height:.03,yaw:Math.atan2(dy,dx),colour:'#7a4a35',kind:'rebar',pitch:0,roll:0})}
      else out.push(t);
      sup.push({x:t.x,y:t.y,ex:t.ex,ey:t.ey,top:t.z+t.height})}
    // windows, balconies and roof furniture stay only where something still carries them
    const roofKept=out.filter(q=>q.kind==='roof');
    const carried=p=>{const[ex,ey]=ext(p);return sup.some(s=>s.top>=p.z+.05&&Math.max(0,Math.abs(s.x-p.x)-s.ex-ex)<.15&&Math.max(0,Math.abs(s.y-p.y)-s.ey-ey)<.15)};
    for(const p of others){
      const f=field(p.x,p.y,p.z+p.height/2,.2);
      if(p.kind==='glass'){if(f>.05||LV>=60&&r()<.6)continue;out.push(p);continue}
      if(p.kind==='rubble'||p.kind==='stair'){if(f<.35)out.push(p);continue}
      if(f>.12)continue;
      if(p.z>=maxTop-.3&&p.z>2.5){const[ex,ey]=ext(p);if(!roofKept.some(t=>{const[tx,ty]=ext(t);return Math.abs(t.x-p.x)<tx+ex&&Math.abs(t.y-p.y)<ty+ey}))continue}
      else if(p.z>.3&&!carried(p))continue;
      out.push(p)}
    pieces.length=0;for(const q of out)pieces.push(q);
    // anything left holding on to nothing falls: walls over a broken wall, slabs and roofs with no support, and the details fixed to them
    {const STR=new Set(['wall','col','slab','roof']),S=out.filter(p=>STR.has(p.kind)&&p.shape),info=new Map();
      for(const p of S){const[ex,ey]=ext(p);info.set(p,{ex,ey,z0:p.z,z1:p.z+p.height,d:p.z<.12?0:99})}
      const grid=new Map(),key=(x,y)=>Math.floor(x/2)+','+Math.floor(y/2);
      for(const p of S){const q=info.get(p);for(let x=Math.floor((p.x-q.ex)/2);x<=Math.floor((p.x+q.ex)/2);x++)for(let y=Math.floor((p.y-q.ey)/2);y<=Math.floor((p.y+q.ey)/2);y++){const k=x+','+y;let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(p)}}
      const cand=p=>{const q=info.get(p),seen=new Set(),res=[];for(let x=Math.floor((p.x-q.ex-.2)/2);x<=Math.floor((p.x+q.ex+.2)/2);x++)for(let y=Math.floor((p.y-q.ey-.2)/2);y<=Math.floor((p.y+q.ey+.2)/2);y++){const l=grid.get(x+','+y);if(l)for(const o of l)if(o!==p&&!seen.has(o)){seen.add(o);res.push(o)}}return res};
      const nbrs=new Map();for(const p of S)nbrs.set(p,cand(p));
      const todo=S.filter(p=>info.get(p).d===0);
      while(todo.length){const a=todo.shift(),A=info.get(a);for(const b of nbrs.get(a)){const B=info.get(b);
        const gx=Math.max(0,Math.abs(a.x-b.x)-A.ex-B.ex),gy=Math.max(0,Math.abs(a.y-b.y)-A.ey-B.ey);if(gx>.15||gy>.15)continue;
        let d=99;if(B.z0>=A.z1-.5&&B.z0<=A.z1+.3)d=A.d;else if(Math.min(A.z1,B.z1)-Math.max(A.z0,B.z0)>.1)d=A.d+1;
        if(d<B.d&&d<=(b.kind==='roof'||b.kind==='slab'?0:3)){B.d=d;todo.push(b)}}}
      const gone=new Set(S.filter(p=>info.get(p).d>(p.kind==='roof'||p.kind==='slab'?0:3)));
      if(gone.size){let k=0;for(const p of gone){if(p.z>.3&&k++<60)debris(p.x,p.y,Math.max(.3,Math.min(p.len,p.depth,p.height,1.2)),pick(r,concrete),.6)}
        const keep=out.filter(p=>!gone.has(p)),ok=keep.filter(p=>STR.has(p.kind)&&p.shape);
        const held=p=>{const[ex,ey]=ext(p);return ok.some(s=>{const q=info.get(s);return q&&Math.max(0,Math.abs(s.x-p.x)-q.ex-ex)<.3&&Math.max(0,Math.abs(s.y-p.y)-q.ey-ey)<.3&&Math.min(q.z1,p.z+p.height)-Math.max(q.z0,p.z)>-.3})};
        out.length=0;for(const p of keep){if(!STR.has(p.kind)&&p.z>.4&&p.kind!=='rubble'&&p.kind!=='rebar'&&p.kind!=='stair'&&!held(p))continue;out.push(p)}}}
    pieces.length=0;for(const q of out)pieces.push(q);
    // piles under every hole, a slab leaned against the wall, and a scatter of small debris all round
    const mnx=minX-cx,mxx=maxX-cx,mny=minY-cy,mxy=maxY-cy;
    for(const b of blasts){const dx=b.x,dy=b.y,l=Math.hypot(dx,dy)||1,ox=dx/l,oy=dy/l;
      if(b.z>1.2)for(let k=0,m=6+Math.floor(b.r*2);k<m;k++)debris(b.x+ox*b.r*.5+(r()-.5)*b.r,b.y+oy*b.r*.5+(r()-.5)*b.r,.35+r()*.9,pick(r,concrete));
      if(b.z<maxTop*.85)for(let k=0;k<1+Math.floor(r()*2);k++)emit({shape:'box',x:b.x+ox*(1.3+k*.6)+(r()-.5),y:b.y+oy*(1.3+k*.6)+(r()-.5),z:0,len:1.6+r()*1.2,depth:.22,height:1.4+r()*.8,yaw:Math.atan2(-ox,oy),roll:.85+r()*.3,pitch:0,colour:pick(r,concrete),kind:'rubble',collide:false})}
    for(let k=0,n=autoD?40+Math.round(LV*.9):70;k<n;k++){const bl=blasts[Math.floor(r()*blasts.length)],near2=r()<.6,x=near2?bl.x+(r()-.5)*bl.r*3.2:between(r,mnx-3,mxx+3),y=near2?bl.y+(r()-.5)*bl.r*3.2:between(r,mny-3,mxy+3);
      emit({shape:'box',x,y,z:0,len:.06+r()*.24,depth:.06+r()*.2,height:.03+r()*.1,yaw:r()*3.14,pitch:(r()-.5)*.8,roll:(r()-.5)*.8,colour:pick(r,concrete),kind:'rubble'})}
  }
  if(LV>0||P.blasts&&P.blasts.length)for(let k=0;k<4&&dropUnsupported(pieces)>0;k++);
  settleLoose(pieces);
  const bb={x0:minX-cx,x1:maxX-cx,y0:minY-cy,y1:maxY-cy};
  return{pieces,info:{style:P.style,shape,floors:Math.max(...vols.map(v=>v.floors+v.z0/storey)),width:+(bb.x1-bb.x0).toFixed(1),depth:+(bb.y1-bb.y0).toFixed(1),height:+(maxTop+(style==='flat'?1:3)).toFixed(1),volumes:vols.length,pieces:pieces.length,colour:wall,condition:P.condition||'intact',interior:!!P.interior}};
}

// whatever is left hanging in the air in a damaged building falls: slabs, roofs, stairs and columns need something under them
const BXC=new WeakMap();
function dropUnsupported(pieces){
  const STR=new Set(['slab','roof','stair','col']);
  const bx=p=>{let c=BXC.get(p);if(c)return c;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(const q of pieceVerts(p)){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];if(q[2]<z0)z0=q[2];if(q[2]>z1)z1=q[2]}c={x0,x1,y0,y1,z0,z1};BXC.set(p,c);return c};
  const idx=[];pieces.forEach((p,i)=>{if(p.shape&&p.kind!=='rubble'&&p.kind!=='rebar'&&p.kind!=='glass'&&!p.gone)idx.push(i)});
  const B=new Map(idx.map(i=>[i,bx(pieces[i])])),grid=new Map(),kx=v=>Math.floor(v/3);
  for(const i of idx){const b=B.get(i);for(let x=kx(b.x0);x<=kx(b.x1);x++)for(let y=kx(b.y0);y<=kx(b.y1);y++){const k=x+','+y;let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(i)}}
  const dead=new Set();let n=0,total=0;
  for(let pass=0;pass<5;pass++){let ch=0;
    for(const i of idx){const p=pieces[i];if(dead.has(i)||!STR.has(p.kind))continue;const b=B.get(i);if(b.z0<.25)continue;
      let ok=false;const seen=new Set();
      loop:for(let x=kx(b.x0);x<=kx(b.x1);x++)for(let y=kx(b.y0);y<=kx(b.y1);y++){const l=grid.get(x+','+y);if(l)for(const j of l){if(j===i||seen.has(j)||dead.has(j))continue;seen.add(j);const o=B.get(j);
        if(o.z1>=b.z0-.35&&o.z1<=b.z0+.3&&Math.min(o.x1,b.x1)-Math.max(o.x0,b.x0)>.1&&Math.min(o.y1,b.y1)-Math.max(o.y0,b.y0)>.1){ok=true;break loop}}}
      if(!ok){dead.add(i);ch++}}
    if(!ch)break}
  // anything not joined, through touching pieces, to the ground falls as well
  {const all=idx.filter(i=>!dead.has(i)),par=new Map(all.map(i=>[i,i])),f=i=>{while(par.get(i)!==i){par.set(i,par.get(par.get(i)));i=par.get(i)}return i},T=.06,g2=new Map();
    for(const i of all){const b=B.get(i);for(let x=kx(b.x0-T);x<=kx(b.x1+T);x++)for(let y=kx(b.y0-T);y<=kx(b.y1+T);y++){const k=x+','+y;let l=g2.get(k);if(!l)g2.set(k,l=[]);l.push(i)}}
    for(const l of g2.values())for(let a=0;a<l.length;a++)for(let c=a+1;c<l.length;c++){const b=B.get(l[a]),o=B.get(l[c]);if(b.x0<=o.x1+T&&o.x0<=b.x1+T&&b.y0<=o.y1+T&&o.y0<=b.y1+T&&b.z0<=o.z1+T&&o.z0<=b.z1+T)par.set(f(l[a]),f(l[c]))}
    const ground=new Set();for(const i of all)if(B.get(i).z0<.25)ground.add(f(i));
    for(const i of all)if(!ground.has(f(i)))dead.add(i)}
  // walls hold only if they stand on something, span a gap between two firm neighbours, or stick out a short way from one
  {const W=idx.filter(i=>!dead.has(i)&&pieces[i].kind==='wall'),firm=idx.filter(i=>!dead.has(i)&&pieces[i].kind!=='wall'),d=new Map();
    for(const i of firm)d.set(i,0);for(const i of W)d.set(i,B.get(i).z0<.25?0:9);
    const nb=new Map(),T=.12;for(const i of W){const b=B.get(i),r=[],seen=new Set();for(let x=kx(b.x0-T);x<=kx(b.x1+T);x++)for(let y=kx(b.y0-T);y<=kx(b.y1+T);y++){const l=grid.get(x+','+y);if(l)for(const j of l){if(j===i||seen.has(j)||dead.has(j))continue;seen.add(j);r.push(j)}}nb.set(i,r)}
    for(let pass=0;pass<12;pass++){let ch=0;
      for(const i of W){if(d.get(i)===0)continue;const b=B.get(i);let best=9,L=false,R=false,Bk=false,F=false;
        for(const j of nb.get(i)){const dj=d.get(j);if(dj===undefined||dj>1)continue;const o=B.get(j),ox=Math.min(o.x1,b.x1)-Math.max(o.x0,b.x0),oy=Math.min(o.y1,b.y1)-Math.max(o.y0,b.y0),oz=Math.min(o.z1,b.z1)-Math.max(o.z0,b.z0);
          if(oz<-.001&&Math.abs(o.z1-b.z0)<=.3&&ox>.1&&oy>.1){best=Math.min(best,dj===0?0:2);continue}   // standing on it
          if(oz>.1){if(Math.abs(o.x1-b.x0)<=T&&oy>.1){dj===0?L=true:F=true}else if(Math.abs(o.x0-b.x1)<=T&&oy>.1){dj===0?R=true:F=true}
            else if(Math.abs(o.y1-b.y0)<=T&&ox>.1){dj===0?L=true:F=true}else if(Math.abs(o.y0-b.y1)<=T&&ox>.1){dj===0?R=true:F=true}}}
        // two firm sides: a lintel or span. One firm side only: a short stub.
        let v=best;if(v>1&&L&&R)v=0;else if(v>1&&(L||R)&&Math.min(b.x1-b.x0,b.y1-b.y0)<=1.7&&Math.max(b.x1-b.x0,b.y1-b.y0)<=2.2)v=1;
        if(v<d.get(i)){d.set(i,v);ch++}}
      if(!ch)break}
    for(const i of W)if(d.get(i)>1)dead.add(i)}
  // window glass with nothing to sit in goes
  const gl=[];pieces.forEach((p,i)=>{if(p.shape&&p.kind==='glass'&&!dead.has(i)&&bx(p).z0>.25)gl.push(i)});
  const solid=idx.filter(i=>!dead.has(i)&&pieces[i].kind!=='glass');
  for(const i of gl){const b=bx(pieces[i]);if(!solid.some(j=>{const o=B.get(j);return b.x0<=o.x1+.12&&o.x0<=b.x1+.12&&b.y0<=o.y1+.12&&o.y0<=b.y1+.12&&b.z0<=o.z1+.12&&o.z0<=b.z1+.12}))dead.add(i)}
  const add=[];for(const i of dead){const p=pieces[i];if(p.kind==='glass'){p.gone=true;continue}if(B.get(i)&&B.get(i).z0>1.8){p.gone=true;if(Math.random()<.4){const sz=Math.max(.25,Math.min(1.1,Math.min(p.len,p.depth,p.height)*.9));add.push({shape:'box',x:p.x+(Math.random()-.5)*3,y:p.y+(Math.random()-.5)*3,z:0,len:sz*(.8+Math.random()*.8),depth:sz*(.7+Math.random()*.6),height:sz*(.4+Math.random()*.5),yaw:Math.random()*3.14,pitch:(Math.random()-.5)*.5,roll:(Math.random()-.5)*.5,colour:p.colour,kind:'rubble',collide:false})}continue}p.kind='rubble';p.collide=false;p.pitch=(p.pitch||0)+(Math.random()-.5)*.5;p.roll=(p.roll||0)+(Math.random()-.5)*.5;p.mat=undefined;n++}
  for(let i=pieces.length-1;i>=0;i--)if(pieces[i].gone)pieces.splice(i,1);for(const q of add)pieces.push(q);total=dead.size;
  // details (frames, trim, glass, rebar) only stay where some structure still holds them
  {const SU=new Set(['wall','col','slab','roof','stair']),str=[],det=[];
    pieces.forEach((p,i)=>{if(!p.shape||p.kind==='rubble')return;(SU.has(p.kind)?str:det).push(i)});
    const g3=new Map(),b3=new Map(),T=.2;for(const i of str){const b=bx(pieces[i]);b3.set(i,b);for(let x=kx(b.x0-T);x<=kx(b.x1+T);x++)for(let y=kx(b.y0-T);y<=kx(b.y1+T);y++){const k=x+','+y;let l=g3.get(k);if(!l)g3.set(k,l=[]);l.push(i)}}
    const drop=new Set();
    for(const i of det){const b=bx(pieces[i]);if(b.z0<.4)continue;let ok=false;const l=g3.get(kx((b.x0+b.x1)/2)+','+kx((b.y0+b.y1)/2));
      for(const [k,lst] of [[0,l]])if(lst)for(const j of lst){const o=b3.get(j);if(b.x0<=o.x1+T&&o.x0<=b.x1+T&&b.y0<=o.y1+T&&o.y0<=b.y1+T&&b.z0<=o.z1+T&&o.z0<=b.z1+T){ok=true;break}}
      if(!ok)drop.add(i)}
    total+=drop.size;if(drop.size){const keep=pieces.filter((p,i)=>!drop.has(i));pieces.length=0;for(const q of keep)pieces.push(q)}}
  return total}
// loose rubble lands: drop each piece straight down until it rests on the ground or on something below it, so nothing hangs in the air
function settleLoose(pieces){
  const box=p=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(const q of pieceVerts(p)){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];if(q[2]<z0)z0=q[2];if(q[2]>z1)z1=q[2]}return{x0,x1,y0,y1,z0,z1}};
  const inf=pieces.map(box),loose=[];pieces.forEach((p,i)=>{if(p.kind==='rubble')loose.push(i)});
  loose.sort((a,b)=>inf[a].z0-inf[b].z0);
  for(const i of loose){const a=inf[i];let top=0;
    for(let j=0;j<pieces.length;j++){if(j===i)continue;const b=inf[j];
      if(b.x1<a.x0+.05||b.x0>a.x1-.05||b.y1<a.y0+.05||b.y0>a.y1-.05)continue;
      if(b.z1<=a.z0+.08&&b.z1>top)top=b.z1}
    const d=a.z0-top;if(Math.abs(d)>.001){pieces[i].z-=d;a.z0-=d;a.z1-=d}}
}

/* ----- pieces to FBX parts (centimetres, door side +y) ----- */
// the corners of a piece in metres: size it, lean it (pitch tips it along its length, roll along its depth), turn it, then place it
function pieceVerts(p){
  if(p.rot){const s0=pieceSolid(p),R=p.rot,c=Math.cos(p.yaw||0),n=Math.sin(p.yaw||0);
    return s0.v.map(([x,y,z])=>{const lx=x*p.len,lz=y*p.height,ly=z*p.depth,wx=R[0]*lx+R[1]*ly+R[2]*lz,wy=R[3]*lx+R[4]*ly+R[5]*lz,wz=R[6]*lx+R[7]*ly+R[8]*lz;return[p.x+wx*c-wy*n,p.y+wx*n+wy*c,p.z+wz]})}
  const s=pieceSolid(p),c=Math.cos(p.yaw),n=Math.sin(p.yaw),cp=Math.cos(p.pitch||0),sp=Math.sin(p.pitch||0),cr=Math.cos(p.roll||0),sr=Math.sin(p.roll||0);
  return s.v.map(([x,y,z])=>{const lx=x*p.len,lz=y*p.height,ly=z*p.depth,x1=lx*cp+lz*sp,z1=-lx*sp+lz*cp,y2=ly*cr-z1*sr,z2=ly*sr+z1*cr;
    return[p.x+x1*c-y2*n,p.y+x1*n+y2*c,p.z+z2]});
}
/* ----- custom buildings: a plan drawn on a snap grid (cells of 0.5 m) becomes walls, floors, doors, windows, stairs and a roof ----- */
const CG=.5;
// room finishes from the plan editor's Details tab: floor material, painted walls with skirting, ceiling style (room[5])
const FIN={wood:{n:'Wood boards',c:'#8a6440',line:'#6e4f33',step:.6},parquet:{n:'Parquet',c:'#9b6b3f',line:'#7a5230',grid:.6},tile:{n:'Tiles',c:'#d6d2c8',line:'#a9a499',grid:.6},
  stone:{n:'Stone flags',c:'#a89f8f',line:'#7f7769',grid:.9},carpet:{n:'Carpet',c:'#6b4f5e',rim:'#4f3a46'},lino:{n:'Lino',c:'#b8a98a'},concrete:{n:'Polished concrete',c:'#9a9890',line:'#85837c',grid:3},
  metal:{n:'Metal plate',c:'#6f7378',line:'#55595e',grid:1.2}};
// low walls and counters drawn in the plan editor (floor.lows: [x0,y0,x1,y1,kind])
const LOWS={low:{n:'Low wall (1.1 m)'},counter:{n:'Kitchen counter'},bar:{n:'Bar counter'},rail:{n:'Railing'},glasswall:{n:'Glass partition'},shelfrow:{n:'Shelving row'}};
const OPW={door:1.0,dbl:1.8,win:1.5,big:2.4,leaf:1.0,arch:2.4,bars:1.0,glass:3.0};
function customRect(r){return{x0:Math.min(r[0],r[2]),y0:Math.min(r[1],r[3]),x1:Math.max(r[0],r[2]),y1:Math.max(r[1],r[3])}}
// the rooms on a floor cover a side of a wall: exterior walls have a room on one side only
function wallIsExt(fl,w){const hor=w[1]===w[3],mx=(w[0]+w[2])/2,my=(w[1]+w[3])/2,e=.5,ins=(x,y)=>fl.rooms.some(r=>{const q=customRect(r);return x>q.x0+.01&&x<q.x1-.01&&y>q.y0+.01&&y<q.y1-.01});
  const a=hor?ins(mx,my-e):ins(mx-e,my),b=hor?ins(mx,my+e):ins(mx+e,my);return a!==b}
// geometry of a stair in its own frame (a across, b along, metres): landing at b=0, treads from there; returns steps, hole and footprint
function stairGeom(kind,storey){if(kind==='H')return{kind,sn:3,riser:.3,tread:.3,w:.9,len:1,hole:[-.55,-.05,.55,.95],foot:[-.55,-.05,.55,.95]};
  if(kind==='L')return{kind,sn:3,riser:.3,tread:.3,w:.7,len:.9,hole:[-.45,0,.45,.9],foot:[-.45,0,.45,.9]};
  const tread=.27,sn=Math.ceil(storey/.18),n1=Math.floor((sn-1)/2),n2=sn-n1,riser=storey/sn;   // the second flight is longer, so the landing above is reached with head room under the floor edge
  if(kind==='S')return{kind,sn,riser,tread,w:1.2,len:sn*tread,hole:[-.65,0,.65,sn*tread],foot:[-.65,0,.65,sn*tread]};
  const bL=1.3,bB=bL+n1*tread+1.1;return{kind,sn,n1,n2,riser,tread,w:2.8,len:bB,hole:[-1.33,bL+1.1+(n1-n2)*tread,1.33,bB+.4],foot:[-1.4,0,1.4,bB]}}   // the well runs past the turn so there is head room on the half landing
function stairXf(s){const k=((s.dir||0)%4+4)%4;return(a,b)=>{const[p,q]=k===0?[a,b]:k===1?[-b,a]:k===2?[-a,-b]:[b,-a];return[s.x*CG+p,s.y*CG+q]}}
function customHoles(fl,storey){const out=[];for(const s of fl.stairs){const g=stairGeom(s.kind,storey),T=stairXf(s),c=[T(g.hole[0],g.hole[1]),T(g.hole[2],g.hole[3])];out.push({x0:Math.min(c[0][0],c[1][0]),y0:Math.min(c[0][1],c[1][1]),x1:Math.max(c[0][0],c[1][0]),y1:Math.max(c[0][1],c[1][1])})}return out}
/* ----- interior level themes ----- */
const THEMES={
  ship:{label:'Spaceship',wall:'#b4b09f',floor:'#4c4f4e',ceil:'#34373a',trim:'#8d897b',light:'#fff3d8',pipe:'#6a6c66',accent:'#8ef0a8',dark:'#2a2c2c',storey:3,grid:[1.2,'#474b4d'],stripe:[.9,'#7d817e',.3],
    bands:[[0,.25,.08,'#2a2c2c'],[.35,.36,.1,'#c3bfae'],[.8,.36,.1,'#b4b09f'],[1.25,.36,.1,'#c3bfae'],[1.7,.36,.1,'#b4b09f'],[-.5,.22,.09,'#8d897b'],[-.28,.28,.12,'#2a2c2c']]},
  office:{label:'Office / building',wall:'#d8d4c8',floor:'#6d675c',ceil:'#e6e3da',trim:'#5b564c',light:'#fff6d6',pipe:'#9a968a',storey:3,grid:[1.2,'#c4c0b2'],bands:[[0,.12,.04,'#4a463e'],[.9,.06,.03,'#bfb9a8'],[-.15,.15,.06,'#f0ede4']]},
  sewer:{label:'Sewer / tunnels',wall:'#6f7568',floor:'#4a5046',ceil:'#5d6358',trim:'#3a3f36',light:'#b7d98a',pipe:'#7a5a3b',storey:3.2,water:'#2f4a3d',wallT:.4,bands:[[0,.45,.07,'#2f3a32'],[.45,.04,.09,'#5a6a4a'],[.9,.05,.03,'#3a3f36'],[1.4,.05,.03,'#3a3f36'],[1.9,.05,.03,'#3a3f36'],[-1,.35,.12,'#6b4a3c'],[-.65,.35,.26,'#6b4a3c'],[-.3,.3,.42,'#5a3c30']]},
  bunker:{label:'Bunker / military',wall:'#8d8b82',floor:'#5f5d56',ceil:'#7b796f',trim:'#4a483f',light:'#f2d38a',pipe:'#5e6b57',storey:2.8,wallT:.5,grid:[2.4,'#55534b'],bands:[[0,.2,.06,'#d9b323'],[.75,.05,.03,'#5f5d56'],[1.5,.05,.03,'#5f5d56'],[1.95,.14,.12,'#5e6b57'],[2.15,.14,.12,'#7a6a3a'],[-.3,.3,.1,'#4a483f']]},
  hospital:{label:'Hospital / clinic',wall:'#cfe0d6',floor:'#9aa8a0',ceil:'#eef3ef',trim:'#4f7f9a',light:'#ffffff',pipe:'#b8c4be',storey:3,grid:[1.2,'#d4dcd7'],bands:[[0,.12,.04,'#7d8f87'],[.12,1.1,.03,'#a8d4c6'],[1.22,.07,.045,'#2f8f72'],[-.1,.1,.04,'#f4f8f5']]},
  prison:{label:'Prison / cell block',wall:'#8a8d90',floor:'#5a5d60',ceil:'#74777a',trim:'#2e3033',light:'#e9e2c4',pipe:'#6a6d70',storey:3.2,wallT:.3,bands:[[0,1.4,.03,'#6c7a70'],[1.4,.08,.05,'#2e3033'],[-.2,.2,.06,'#2e3033']]},
  subway:{label:'Subway station',wall:'#c9c6ba',floor:'#55585c',ceil:'#8b8e92',trim:'#e8c53b',light:'#f4f1e0',pipe:'#6a6d70',storey:4.2,bands:[[0.0,.38,.03,'#e8e6dc'],[0.38,.03,.04,'#b9b6aa'],[0.41,.38,.03,'#e8e6dc'],[0.79,.03,.04,'#b9b6aa'],[0.82,.38,.03,'#e8e6dc'],[1.2,.03,.04,'#b9b6aa'],[1.23,.38,.03,'#e8e6dc'],[1.61,.03,.04,'#b9b6aa'],[1.64,.1,.05,'#2c4a7a'],[1.75,1.9,.03,'#cfcdc2'],[-.7,.3,.1,'#c9c6ba'],[-.4,.4,.2,'#3a3d42']]},
  warehouse:{label:'Warehouse / depot',wall:'#8e9296',floor:'#6a6d6e',ceil:'#55595c',trim:'#d9b43a',light:'#fff1cf',pipe:'#6d727a',storey:5,wallT:.3,grid:[2.4,'#5c5f61'],bands:[[0,.25,.06,'#d9b43a'],[.25,.2,.04,'#6a6d6e'],[3.2,.2,.05,'#4a4e52']]},
  factory:{label:'Factory / plant',wall:'#7f858a',floor:'#4f5356',ceil:'#4a4e52',trim:'#c9822b',light:'#ffe9b5',pipe:'#8a6a3a',storey:4.5,wallT:.35,grid:[1.8,'#464a4d'],bands:[[0,.3,.07,'#c9822b'],[.9,.06,.04,'#5a5f63'],[2.2,.06,.04,'#5a5f63'],[3.6,.3,.08,'#6a6e72'],[-.4,.2,.1,'#c9822b']]},
  school:{label:'School / college',wall:'#d9d5b8',floor:'#8a8472',ceil:'#ece9dc',trim:'#3f6e8a',light:'#ffffff',pipe:'#aaa690',storey:3.3,grid:[1.2,'#c8c4aa'],bands:[[0,.9,.03,'#a6b9a0'],[.9,.06,.04,'#3f6e8a'],[-.1,.1,.04,'#f4f2e8']]},
  hotel:{label:'Hotel',wall:'#d9c8b0',floor:'#6b3f3a',ceil:'#eee7da',trim:'#b8923a',light:'#ffe2b0',pipe:'#a99a86',storey:3,grid:[1.2,'#cdbca2'],bands:[[0,.15,.05,'#5a3a30'],[.95,.07,.04,'#b8923a'],[-.12,.12,.06,'#f4eee0']]},
  church:{label:'Church / cathedral',wall:'#b9b2a2',floor:'#7d776b',ceil:'#8d877a',trim:'#4a443a',light:'#ffd9a0',pipe:'#6a6258',storey:7,wallT:.6,bands:[[0,.5,.05,'#8a8474'],[.5,.06,.07,'#4a443a'],[4.5,.35,.1,'#6a6458'],[-.5,.4,.12,'#5a5448']]},
  castle:{label:'Castle / keep',wall:'#8d8980',floor:'#5e5a52',ceil:'#6f6b62',trim:'#3a362f',light:'#f0b469',pipe:'#5a4a3a',storey:4.5,wallT:.8,stripe:[1.4,'#3a362f',.07],bands:[[0,.45,.04,'#6a665e'],[.45,.45,.04,'#7d796f'],[.9,.45,.04,'#6a665e'],[1.35,.45,.04,'#7d796f'],[-.4,.3,.12,'#4a463e']]},
  laboratory:{label:'Sci-fi laboratory',wall:'#dfe6ea',floor:'#8d99a1',ceil:'#f0f4f6',trim:'#2f8fb0',light:'#e6f6ff',pipe:'#b4c2ca',accent:'#6ee0ff',storey:3.2,grid:[1.2,'#c8d2d8'],bands:[[0,.12,.04,'#9aa8b0'],[1.0,.08,.05,'#2f8fb0'],[-.1,.1,.05,'#ffffff']]},
  cave:{label:'Cave / mine',wall:'#6a5f55',floor:'#4a4239',ceil:'#554b43',trim:'#3a332d',light:'#ffbf6a',pipe:'#5a4a3a',storey:3.6,wallT:.7,rocks:true},
  dungeon:{label:'Dungeon / crypt',wall:'#968f82',floor:'#6a6459',ceil:'#7d776b',trim:'#3d3932',light:'#f0b469',pipe:'#5a4a3a',storey:3.4,wallT:.5,stripe:[1.2,'#3a352e',.07],bands:[[0.0,.43,.03,'#6d675d'],[0.45,.43,.03,'#867f73'],[0.9,.43,.03,'#6d675d'],[1.35,.43,.03,'#867f73'],[1.8,.43,.03,'#6d675d'],[2.25,.43,.03,'#867f73'],[-.9,.35,.14,'#5f5a50'],[-.55,.3,.3,'#5f5a50'],[-.25,.25,.48,'#4d493f']]}
};
const FUR={tank:{n:'Tank',d:[1,1,1.7],c:'#6f7d86',cyl:1},generator:{n:'Generator',d:[1.5,.9,1.1],c:'#8a7a3a'},terminal:{n:'Terminal',d:[.6,.5,1.2],c:'#2f4f66'},sofa:{n:'Sofa',d:[1.8,.8,.8],c:'#5a4a62'},cabinet:{n:'Filing cabinet',d:[.6,.5,1.4],c:'#7a8086'},copier:{n:'Copier',d:[.8,.6,1],c:'#c9c6ba'},bench:{n:'Bench',d:[1.6,.4,.45],c:'#6b5a46'},stretcher:{n:'Stretcher',d:[1.9,.6,.5],c:'#b8c4cc'},toilet:{n:'Toilet',d:[.45,.7,.4],c:'#e4e4e0'},sink:{n:'Sink',d:[.6,.45,.9],c:'#d8d8d4'},rack:{n:'Weapon rack',d:[1.4,.3,1.6],c:'#44464a'},sandbags:{n:'Sandbags',d:[1.4,.5,.8],c:'#8a7b57'},cot:{n:'Cot',d:[1.9,.8,.45],c:'#5d6168'},stalag:{n:'Stalagmite',d:[.6,.6,1.2],c:'#7a7468',cyl:1},vending:{n:'Vending machine',d:[.9,.8,1.8],c:'#a03030'},seats:{n:'Bench seats',d:[2,.5,.5],c:'#4a5f78'},
  bookcase:{n:'Bookcase',d:[1.2,.35,2],c:'#6b4a2e'},pew:{n:'Pew',d:[2,.5,.9],c:'#5a3d26'},altar:{n:'Altar',d:[1.4,.7,1],c:'#9a9588'},throne:{n:'Throne',d:[.9,.9,1.8],c:'#7a2f2f'},counter:{n:'Counter',d:[2,.6,1.05],c:'#6a5a46'},server:{n:'Server rack',d:[.7,.9,2],c:'#2a2d33'},bath:{n:'Bathtub',d:[1.7,.75,.55],c:'#e4e4e0'},fridge:{n:'Fridge',d:[.7,.7,1.8],c:'#cfd3d6'},cooker:{n:'Cooker',d:[.7,.65,.9],c:'#8a8d90'},workbench:{n:'Workbench',d:[1.8,.7,.95],c:'#7a6244'},pallet:{n:'Pallet rack',d:[2.4,1,2.6],c:'#c0852f'},car:{n:'Car',d:[4.2,1.8,1.4],c:'#5a6a7a'},sarcophagus:{n:'Sarcophagus',d:[2,.8,.7],c:'#8a8472'},safe:{n:'Safe',d:[.8,.7,.9],c:'#44474b'},weights:{n:'Weight rack',d:[1.6,.6,1.3],c:'#3a3d42'},treadmill:{n:'Treadmill',d:[.8,1.7,1.3],c:'#2f3236'},
  arrow:{n:'Floor arrow',d:[1.2,.5,.02],c:'#e8e4d0',dec:1},stripe:{n:'Floor line',d:[3,.15,.02],c:'#e0b000',dec:1},numbers:{n:'Bay number',d:[.9,.6,.02],c:'#3f7fc0',dec:1},blood:{n:'Blood pool',d:[1.1,1.1,.02],c:'#5a1414',dec:1},scorch:{n:'Scorch mark',d:[1.4,1.4,.02],c:'#141414',dec:1},hazard:{n:'Hazard stripes',d:[1.6,.3,.02],c:'#e0b000'},stain:{n:'Stain / grime',d:[1.2,1.2,.02],c:'#25221f'},crate:{n:'Crate',d:[.9,.9,.9],c:'#7a6144'},desk:{n:'Desk',d:[1.6,.8,.75],c:'#6b5a46'},table:{n:'Table',d:[1.4,1.4,.75],c:'#7b6a55'},bed:{n:'Bed',d:[2,.9,.5],c:'#d9e2e8'},shelf:{n:'Shelf',d:[1.4,.4,2],c:'#5b4a3a'},console:{n:'Console',d:[1.5,.7,1.1],c:'#3f6a80'},barrel:{n:'Barrel',d:[.6,.6,.9],c:'#6a4a2a',cyl:1},pillar:{n:'Pillar',d:[.5,.5,0],c:'#9a978c'},painting:{n:'Painting (on wall)',d:[.9,.05,.65],c:'#8a6a45',z:1.3,wall:1},mirror:{n:'Mirror (on wall)',d:[.6,.04,.9],c:'#b9c6cc',z:1.1,wall:1},tvwall:{n:'TV (on wall)',d:[1.2,.08,.7],c:'#1d1f22',z:1.2,wall:1},
  shelfw:{n:'Wall shelf (on wall)',d:[1,.25,.05],c:'#7a5a3a',z:1.55,wall:1},cabw:{n:'Wall cupboard (on wall)',d:[1.2,.35,.7],c:'#c9c2b2',z:1.45,wall:1},radiator:{n:'Radiator (on wall)',d:[1,.1,.6],c:'#d8d8d4',z:.15,wall:1},
  lampw:{n:'Wall lamp (on wall)',d:[.18,.15,.25],c:'#f0e0a0',z:1.85,wall:1,light:1},poster:{n:'Poster / notice board (on wall)',d:[.7,.02,.9],c:'#c8b78a',z:1.2,wall:1,dec:1},hooks:{n:'Coat hooks (on wall)',d:[.8,.06,.08],c:'#4a4d52',z:1.7,wall:1},
  clock:{n:'Clock (on wall)',d:[.32,.04,.32],c:'#e8e4da',z:2,wall:1},vent:{n:'Air vent (on wall)',d:[.5,.03,.3],c:'#8a8d90',z:2.2,wall:1},switchbox:{n:'Fuse box (on wall)',d:[.4,.15,.5],c:'#7d8288',z:1.4,wall:1},locker:{n:'Locker',d:[.5,.5,1.9],c:'#5a6f7d'}};
// tunnels: a smoothed path with a round cross-section, built from a ring of flat panels
function tubePath(pts){const P=pts.map(q=>[q[0]*CG,q[1]*CG]);if(P.length<2)return[];const out=[P[0]],n=P.length,lerp=(a,b,t)=>a+(b-a)*t;
  // centripetal Catmull-Rom, the same curve the terrain tool uses for roads and rivers
  const knot=(p,q)=>Math.max(1e-4,Math.sqrt(Math.hypot(q[0]-p[0],q[1]-p[1])));
  for(let k=0;k<n-1;k++){const a=P[Math.max(0,k-1)],b=P[k],c=P[k+1],d=P[Math.min(n-1,k+2)],len=Math.hypot(c[0]-b[0],c[1]-b[1]),m=Math.max(1,Math.ceil(len/.8)),t1=knot(a,b),t2=t1+knot(b,c),t3=t2+knot(c,d);
    for(let s=1;s<=m;s++){const t=lerp(t1,t2,s/m),mix=(p,q,u,v)=>{const f=(t-u)/(v-u);return[lerp(p[0],q[0],f),lerp(p[1],q[1],f)]};
      const A=mix(a,b,0,t1),B=mix(b,c,t1,t2),C=mix(c,d,t2,t3);out.push(mix(mix(A,B,0,t2),mix(B,C,t1,t3),t1,t2))}}
  return out}
// merge near-straight stretches of a tunnel path into long segments (far fewer panels)
function tubeSimplify(path){if(path.length<3)return path;const out=[path[0]];let a=path[0],j=1;
  while(j<path.length){let k=j,ang=Math.atan2(path[j][1]-a[1],path[j][0]-a[0]);
    while(k+1<path.length){const nx=path[k+1],d=Math.hypot(nx[0]-a[0],nx[1]-a[1]);if(d>3.6)break;let ok=true;for(let m=j;m<=k;m++){const p=path[m],t=Math.abs((nx[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(nx[1]-a[1]))/(d||1);if(t>.12){ok=false;break}}if(!ok)break;k++}
    out.push(path[k]);a=path[k];j=k+1}return out}
// rooms with a type get matching furniture
const cntN=(a,m)=>Math.max(1,Math.min(m,Math.floor(a)));
function roomType(t,X0,Y0,X1,Y1,W,D,z0,cx,cy,put,storey,theme){const F=(k,x,y,dir)=>{const f=FUR[k],sw=((dir||0)%2)===1,h=f.d[2]||storey-.4;put(f.cyl?'cyl':'box',x-cx,y-cy,z0,sw?f.d[1]:f.d[0],sw?f.d[0]:f.d[1],h,f.c,{kind:k==='pillar'?'col':'furniture',collide:k==='pillar'})};
  const rowX=(k,n,y,gap,dir)=>{for(let i=0;i<n;i++)F(k,X0+.8+i*gap,y,dir)};
  const nx=Math.max(1,Math.floor((W-1.2)/1.1)),ny=Math.max(1,Math.floor((D-1.2)/1.1));
  const mxX=(X0+X1)/2,myY=(Y0+Y1)/2,P=(sh,x,y,zz,l,d,hh,c,o)=>put(sh,x-cx,y-cy,z0+zz,l,d,hh,c,o||{kind:'furniture'}),SH=theme==='ship',DK='#2a2c2c',BG='#b4b09f',GR='#8ef0a8';
  if(SH&&t==='engine'){const R=Math.min(1.1,Math.min(W,D)/2-.7);if(R>.4){P('cyl',mxX,myY,0,R*2,R*2,storey-.45,'#6a6c66',{kind:'col',collide:true});for(const zz of[.5,1.5,2.4])if(zz<storey-.6)P('cyl',mxX,myY,zz,R*2.5,R*2.5,.22,DK,{kind:'trim'});P('cyl',mxX,myY,.9,R*2.1,R*2.1,.5,GR,{kind:'light'});
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])P('box',mxX+dx*(R+(Math.abs(dx)?(W/2-R)/2:0)),myY+dy*(R+(dy?(D/2-R)/2:0)),0,Math.abs(dx)?W/2-R-.4:.3,dy?D/2-R-.4:.3,.12,DK,{kind:'pipe'})}
    rowX('generator',Math.max(1,Math.floor((W-1)/2)),Y0+.7,2,0);rowX('tank',Math.max(1,Math.floor((W-1)/1.6)),Y1-.7,1.6,0);F('console',X0+.6,myY,1);return}
  if(SH&&t==='bridge'){const wv=Math.max(2,W-1.2);P('box',mxX,Y0+.1,1.1,wv,.1,1,'#7fd0e0',{kind:'screen'});P('box',mxX,Y0+.12,2.15,wv,.1,.35,DK,{kind:'trim'});
    for(let i=0;i<Math.max(2,Math.floor(wv/1.6));i++){const x=X0+.6+(i+.5)*wv/Math.max(2,Math.floor(wv/1.6));P('box',x,Y0+.75,0,1.4,.7,1.05,'#44504f');P('box',x,Y0+.7,1.05,1.3,.5,.05,GR,{kind:'light'})}
    for(const sd of[-1,1])P('box',mxX+sd*Math.min(W/2-.6,2.4),myY-.2,0,.8,2,1.05,'#44504f',{yaw:sd*.5,kind:'furniture'});
    P('cyl',mxX,myY+1,0,.5,.5,.45,DK);P('box',mxX,myY+1,.45,.7,.7,.12,'#8d897b');P('box',mxX,myY+1.3,.5,.7,.12,.8,'#8d897b');
    P('cyl',mxX,myY-.3,0,1,1,.9,'#44504f');P('cyl',mxX,myY-.3,.9,.9,.9,.04,'#7fd0e0',{kind:'light'});return}
  if(SH&&t==='canteen'){const n=Math.max(1,Math.min(3,Math.floor(D/2.2)));for(let j=0;j<n;j++){const y=Y0+1.4+j*2.2;if(y>Y1-1)break;P('box',mxX,y,0,Math.max(1.6,W-2.4),.8,.75,'#b4b09f');for(const sd of[-1,1])P('box',mxX,y+sd*.75,0,Math.max(1.6,W-2.4),.35,.45,DK)}
    P('box',mxX,Y1-.4,0,Math.max(1.6,W-1.4),.6,1,'#44504f');P('box',mxX,Y1-.4,1,Math.max(1.6,W-1.4),.6,.05,GR,{kind:'light'});F('vending',X0+.6,Y0+.6,0);return}
  if(t==='quarters'){const n=Math.max(1,Math.min(4,Math.floor(W/2.3)));for(let i=0;i<n;i++){const x=X0+1.2+i*2.3;if(x>X1-1)break;F('bed',x,Y0+.6,0);P('box',x,Y0+.6,1.1,2,.9,.5,theme==='ship'?'#b4b09f':'#d9e2e8');P('box',x+.9,Y0+.6,0,.08,.08,1.6,DK,{kind:'col'})}F('locker',X1-.4,Y1-.4,0);F('locker',X1-1,Y1-.4,0);F('desk',X0+1,Y1-.6,0);return}
  if(t==='airlock'){P('box',mxX,myY,0,Math.max(1,W-.8),Math.max(1,D-.8),.03,'#d9b323',{kind:'decal'});P('box',mxX,myY,0,Math.max(.6,W-1.4),Math.max(.6,D-1.4),.04,DK,{kind:'decal'});F('locker',X0+.4,Y0+.4,0);F('locker',X0+1,Y0+.4,0);F('bench',X1-1,Y1-.4,0);return}
  if(t==='cryo'){const n=Math.max(1,Math.min(6,Math.floor((W-.8)/1.3)));for(let i=0;i<n;i++){const x=X0+.9+i*(W-1.6)/Math.max(1,n-1||1)*(n>1?1:0);P('box',x,Y0+1.1,0,1,2,.35,DK);P('box',x,Y0+1.1,.35,.9,1.9,.9,'#9fd8e0',{kind:'screen'});P('box',x+.5,Y0+1.1,0,.08,.08,1.8,GR,{kind:'light'})}F('console',mxX,Y1-.5,0);return}
  switch(t){
    case 'armoury':rowX('locker',nx,Y0+.4,.6,0);rowX('shelf',Math.max(1,Math.floor((W-1)/1.5)),Y1-.4,1.5,0);F('crate',(X0+X1)/2,(Y0+Y1)/2,0);break;
    case 'cell':F('bed',X0+1.1,Y0+.6,0);F('barrel',X1-.5,Y1-.5,0);break;
    case 'engine':rowX('console',Math.max(1,Math.floor((W-1)/1.7)),Y0+.5,1.7,0);F('barrel',X1-.7,Y1-.7,0);F('barrel',X1-1.4,Y1-.7,0);F('pillar',(X0+X1)/2,(Y0+Y1)/2,0);break;
    case 'medbay':for(let i=0;i<Math.min(4,Math.floor(W/2.2));i++)F('bed',X0+1.2+i*2.2,Y0+.7,0);F('shelf',X1-.4,Y1-.3,0);break;
    case 'storage':for(let i=0;i<nx;i++)for(let j=0;j<Math.min(ny,3);j++)if((i+j)%2===0)F('crate',X0+.8+i*1.1,Y0+.8+j*1.1,0);break;
    case 'office':for(let i=0;i<Math.min(3,Math.floor(W/2.4));i++)F('desk',X0+1.3+i*2.4,Y0+1.2,0);F('shelf',X1-.3,(Y0+Y1)/2,1);break;
    case 'canteen':for(let i=0;i<Math.min(3,Math.floor(W/2.2));i++)for(let j=0;j<Math.min(2,Math.floor(D/2.2));j++)F('table',X0+1.2+i*2.2,Y0+1.2+j*2.2,0);break;
    case 'bridge':rowX('console',Math.max(1,Math.floor((W-1)/1.7)),Y0+.5,1.7,0);F('console',(X0+X1)/2,(Y0+Y1)/2,0);break;
    case 'toilet':for(let i=0;i<Math.max(1,Math.floor(W/1.2));i++)F('locker',X0+.4+i*1.2,Y0+.3,0);break;
    case 'classroom':{const nc=cntN((W-1)/1.6,5),nr=cntN((D-2.4)/1.6,4);for(let j=0;j<nr;j++)for(let i=0;i<nc;i++)F('desk',X0+1+i*1.6,Y0+2.4+j*1.6,0);F('desk',mxX,Y0+.8,0);F('shelf',X1-.3,myY,1);break}
    case 'library':{for(let j=0;Y0+.8+j*2.2<Y1-2;j++)rowX('bookcase',cntN((W-1)/1.3,8),Y0+.8+j*2.2,1.3,0);F('table',mxX,Y1-.9,0);break}
    case 'gym':{rowX('weights',cntN((W-1)/1.8,5),Y0+.5,1.8,0);rowX('treadmill',cntN((W-1)/1.1,5),Y1-1,1.1,0);F('bench',mxX,myY,0);break}
    case 'kitchen':{rowX('counter',cntN((W-1.4)/2,4),Y0+.4,2,0);F('cooker',X1-.5,Y0+.5,0);F('fridge',X1-.5,Y1-.5,0);F('table',mxX,myY+.4,0);break}
    case 'pub':{P('box',mxX,Y0+.9,0,Math.max(2,W-2),.6,1.05,'#6a5a46');for(let i=0;i<cntN((W-2)/1.1,6);i++)P('cyl',X0+1.3+i*1.1,Y0+1.5,0,.4,.4,.7,'#4a3b2a');for(let i=0;i<cntN((W-1)/2.4,3);i++)for(let j=0;j<cntN((D-4)/2.4,2);j++)F('table',X0+1.4+i*2.4,Y0+3.4+j*2.4,0);rowX('barrel',cntN((W-1)/1.1,4),Y1-.5,1.1,0);break}
    case 'shop':{for(let j=0;Y0+1.4+j*2<Y1-2;j++)rowX('shelf',cntN((W-1)/1.5,5),Y0+1.4+j*2,1.5,0);F('counter',X1-1.6,Y1-.7,0);F('terminal',X1-1,Y1-.7,0);break}
    case 'bath':{F('toilet',X0+.5,Y0+.5,0);F('sink',X0+1.5,Y0+.4,0);F('bath',X1-1,Y1-.5,0);break}
    case 'serverroom':{for(let j=0;Y0+.8+j*2.2<Y1-.6;j++)rowX('server',cntN((W-1)/.8,8),Y0+.8+j*2.2,.8,0);F('terminal',X1-.5,Y1-.4,0);break}
    case 'throne':{F('throne',mxX,Y0+.9,0);F('stripe',mxX,myY,1);for(let y=Y0+2;y<Y1-1;y+=2.5){F('pillar',X0+1.2,y,0);F('pillar',X1-1.2,y,0)}break}
    case 'chapel':{const nr=cntN((D-3)/1.4,6);for(let j=0;j<nr;j++){F('pew',X0+(W/2-1.6),Y0+2.6+j*1.4,0);F('pew',X0+(W/2+1.6),Y0+2.6+j*1.4,0)}F('altar',mxX,Y0+.8,0);break}
    case 'barracks':{const n=cntN((W-.8)/1.1,6);for(let i=0;i<n;i++){F('bed',X0+1+i*2.1,Y0+.6,0);F('bed',X0+1+i*2.1,Y1-.6,0);if(X0+1+i*2.1>X1-2.4)break}F('locker',X1-.4,myY,1);break}
    case 'vault':{rowX('safe',cntN((W-1)/1,6),Y0+.5,1,0);F('crate',mxX,myY,0);F('crate',mxX+1.1,myY,0);break}
    case 'workshop':{rowX('workbench',cntN((W-1)/1.9,4),Y0+.5,1.9,0);F('generator',X1-1,Y1-.7,0);F('barrel',X0+.5,Y1-.5,0);F('barrel',X0+1.2,Y1-.5,0);break}
    case 'warehouse':{for(let j=0;Y0+1+j*3<Y1-1.5;j++)rowX('pallet',cntN((W-1)/2.8,6),Y0+1+j*3,2.8,0);break}
    case 'garage':{for(let j=0;j<cntN((D-.6)/2.4,3);j++)F('car',mxX,Y0+1.2+j*2.4,0);F('workbench',X0+1,Y1-.5,0);break}
    case 'bedroom':{F('bed',X0+1.2,Y0+.8,0);F('cabinet',X1-.4,Y0+.4,0);F('desk',X1-1.2,Y1-.6,0);break}
    case 'living':{F('sofa',mxX,Y1-.6,0);F('table',mxX,myY,0);F('shelf',X0+.3,myY,1);F('terminal',X1-.5,Y0+.5,0);break}
    case 'hall':{for(const[a,b]of[[.28,.28],[.72,.28],[.28,.72],[.72,.72]])F('pillar',X0+W*a,Y0+D*b,0);F('crate',mxX,myY,0);F('crate',X0+1,Y0+1,0);F('crate',X1-1,Y1-1,0);break}
    case 'morgue':{for(let j=0;j<cntN((D-1)/1.2,3);j++)F('stretcher',X0+1.2,Y0+.9+j*1.2,0);F('cabinet',X1-.4,Y0+.4,0);F('sink',X1-.5,Y1-.4,0);break}
    case 'reception':{F('counter',mxX,Y0+1.2,0);F('terminal',mxX,Y0+1.2,0);F('seats',X0+1.4,Y1-.5,0);F('seats',X1-1.4,Y1-.5,0);F('table',mxX,Y1-1.2,0);break}
    case 'lab':F('table',X0+1.2,(Y0+Y1)/2,0);F('table',(X0+X1)/2+1,(Y0+Y1)/2,0);F('shelf',X1-.3,Y0+1.2,1);F('console',X0+.5,Y1-.5,0);break}}
/* ----- modular pieces and layouts: pieces live in a library, a layout places them and snaps their doorways together ----- */
const DOORT=['door','dbl','leaf','arch','bars'];
const emptyFloor=()=>({walls:[],rooms:[],ops:[],stairs:[],items:[],tubes:[],marks:[],plats:[]});
const rotXY=(x,y,k)=>{k=((k%4)+4)%4;for(let i=0;i<k;i++){const t=x;x=-y;y=t}return[x,y]};
// one floor of a piece, turned k quarter-turns and moved by (dx,dy), in grid cells
function xformFloor(fl,k,dx,dy){const P=(x,y)=>{const r=rotXY(x,y,k);return[r[0]+dx,r[1]+dy]},o=emptyFloor();
  for(const r of fl.rooms){const a=P(r[0],r[1]),b=P(r[2],r[3]),n=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];if(r[4])n.push(r[4]);o.rooms.push(n)}
  for(const w of fl.walls){const a=P(w[0],w[1]),b=P(w[2],w[3]);o.walls.push([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1]),...w.slice(4)])}
  for(const op of fl.ops){const p=P(op.x,op.y);o.ops.push({...op,x:p[0],y:p[1]})}
  for(const s2 of fl.stairs||[]){const p=P(s2.x,s2.y);o.stairs.push({...s2,x:p[0],y:p[1],dir:((s2.dir||0)+k)%4})}
  for(const i of fl.items||[]){const p=P(i.x,i.y);o.items.push({...i,x:p[0],y:p[1],dir:((i.dir||0)+k)%4})}
  for(const m of fl.marks||[]){const p=P(m.x,m.y);o.marks.push({...m,x:p[0],y:p[1],dir:((m.dir||0)+k)%4})}
  for(const t of fl.tubes||[])o.tubes.push({...t,pts:t.pts.map(q=>P(q[0],q[1]).map(v=>+v.toFixed(3)))});
  for(const p of fl.plats||[]){const a=P(p.x0,p.y0),b=P(p.x1,p.y1);o.plats.push({...p,x0:Math.min(a[0],b[0]),y0:Math.min(a[1],b[1]),x1:Math.max(a[0],b[0]),y1:Math.max(a[1],b[1])})}
  return o}
// the doorways on a piece's outside walls: where it can be snapped to another piece
function pieceSockets(plan,k=0,dx=0,dy=0){const out=[];(plan.floors||[]).forEach((fl0,f)=>{const fl=k||dx||dy?xformFloor(fl0,k,dx,dy):fl0;
  const ins=(x,y)=>fl.rooms.some(r=>{const q=customRect(r);return x>q.x0+.01&&x<q.x1-.01&&y>q.y0+.01&&y<q.y1-.01});
  for(const o of fl.ops){if(!DOORT.includes(o.t))continue;const w=fl.walls.find(e=>(e[1]===e[3]&&e[1]===o.y&&o.x>=e[0]&&o.x<=e[2])||(e[0]===e[2]&&e[0]===o.x&&o.y>=e[1]&&o.y<=e[3]));if(!w)continue;
    const hor=w[1]===w[3];let nx=0,ny=0;if(hor){const a=ins(o.x,o.y-.5),b=ins(o.x,o.y+.5);if(a===b)continue;ny=a?1:-1}else{const a=ins(o.x-.5,o.y),b=ins(o.x+.5,o.y);if(a===b)continue;nx=a?1:-1}
    out.push({f,x:o.x,y:o.y,nx,ny,t:o.t,w:OPW[o.t]||1})}});return out}
function pieceBounds(plan,k=0){let a=[1e9,1e9],b=[-1e9,-1e9];for(const fl of plan.floors||[]){const F=xformFloor(fl,k,0,0);for(const r of F.rooms){a=[Math.min(a[0],r[0]),Math.min(a[1],r[1])];b=[Math.max(b[0],r[2]),Math.max(b[1],r[3])]}for(const w of F.walls){a=[Math.min(a[0],w[0]),Math.min(a[1],w[1])];b=[Math.max(b[0],w[2]),Math.max(b[1],w[3])]}}return a[0]>b[0]?[0,0,4,4]:[a[0],a[1],b[0],b[1]]}
function addWallMerged(fl,w){const hor=w[1]===w[3];let a=hor?w[0]:w[1],b=hor?w[2]:w[3];const line=hor?w[1]:w[0];if(b-a<.5)return;let parts=[[a,b]];
  for(const e of fl.walls){const eh=e[1]===e[3];if(eh!==hor||(eh?e[1]:e[0])!==line)continue;const ea=eh?e[0]:e[1],eb=eh?e[2]:e[3],nx=[];for(const p of parts){if(eb<=p[0]||ea>=p[1]){nx.push(p);continue}if(ea>p[0])nx.push([p[0],ea]);if(eb<p[1])nx.push([eb,p[1]])}parts=nx}
  for(const p of parts)if(p[1]-p[0]>=.5)fl.walls.push(hor?[p[0],line,p[1],line,...w.slice(4)]:[line,p[0],line,p[1],...w.slice(4)])}
// turns a layout (references to library pieces) into an ordinary plan; piece edits show up here automatically
function resolveLayout(plan,get){const out={...plan,layout:undefined,floors:[emptyFloor()]};
  for(const inst of plan.layout.inst||[]){const p=get&&get(inst.pid);if(!p||!p.plan)continue;const f0=inst.f||0,n=p.plan.floors.length;while(out.floors.length<f0+n)out.floors.push(emptyFloor());
    p.plan.floors.forEach((fl,k)=>{const F=xformFloor(fl,inst.rot||0,inst.x||0,inst.y||0),T=out.floors[f0+k];
      for(const r of F.rooms)T.rooms.push(r);for(const w of F.walls)addWallMerged(T,w);
      for(const o of F.ops){const e=T.ops.find(q=>q.x===o.x&&q.y===o.y);if(!e)T.ops.push(o);else if(['win','big','glass'].includes(e.t)&&!['win','big','glass'].includes(o.t))Object.assign(e,o)}
      for(const kk of['stairs','items','tubes','marks','plats'])for(const o of F[kk])T[kk].push(o)})}
  return out}
// Details tab: floor finish patterns, painted walls with skirting, ceiling beams, low walls and counters
function customDetails(fl,f,zb,storey,cx,cy,put,IN,t0,t1){const zf=zb+(f===0?.15:0);
  for(const r of fl.rooms){const fin=r[5];if(!fin)continue;const q=customRect(r),X0=q.x0*CG,Y0=q.y0*CG,X1=q.x1*CG,Y1=q.y1*CG,W=X1-X0,D=Y1-Y0,mx=(X0+X1)/2-cx,my=(Y0+Y1)/2-cy;
    const F=FIN[fin.f];
    if(F){put('box',mx,my,zf,W-.1,D-.1,.012,F.c,{kind:'decal'});
      if(F.step){const lg=W>=D;for(let u=F.step;u<(lg?D:W)-.1;u+=F.step)put('box',lg?mx:X0+u-cx,lg?Y0+u-cy:my,zf+.012,lg?W-.12:.02,lg?.02:D-.12,.004,F.line,{kind:'decal'})}
      if(F.grid){for(let u=F.grid;u<W-.1;u+=F.grid)put('box',X0+u-cx,my,zf+.012,.02,D-.12,.004,F.line,{kind:'decal'});for(let v=F.grid;v<D-.1;v+=F.grid)put('box',mx,Y0+v-cy,zf+.012,W-.12,.02,.004,F.line,{kind:'decal'})}
      if(F.rim)put('box',mx,my,zf+.012,W-.5,D-.5,.004,F.rim,{kind:'decal'})}
    // painted walls and skirting: a thin lining on the room side of each wall, cut round its doors and windows
    if(fin.w||fin.s){const edges=[[q.x0,q.y0,q.x1,q.y0,0,1],[q.x0,q.y1,q.x1,q.y1,0,-1],[q.x0,q.y0,q.x0,q.y1,1,1],[q.x1,q.y0,q.x1,q.y1,1,-1]];
      for(const[a0,b0,a1,b1,vert,inw]of edges){const line=vert?a0:b0,lo=(vert?b0:a0)*CG,hi=(vert?b1:a1)*CG,wl=fl.walls.find(w=>vert?(w[0]===w[2]&&w[0]===line&&w[1]<=b0+.01&&w[3]>=b1-.01):(w[1]===w[3]&&w[1]===line&&w[0]<=a0+.01&&w[2]>=a1-.01));
        const th=wl?(wl[5]||(IN&&IN.wallT)||(wallIsExt(fl,wl)?t0:t1)):t1,off=line*CG+inw*(th/2+.012),ops=fl.ops.filter(o=>vert?o.x===line&&o.y>b0&&o.y<b1:o.y===line&&o.x>a0&&o.x<a1).map(o=>({t:o.t,c:(vert?o.y:o.x)*CG,w:OPW[o.t]||1})).sort((p,q2)=>p.c-q2.c);
        const seg=(u0,u1,z0,z1,col,dp)=>{if(u1-u0<.04||z1-z0<.01)return;put('box',vert?off-cx:(u0+u1)/2-cx,vert?(u0+u1)/2-cy:off-cy,zf+z0,vert?dp:u1-u0,vert?u1-u0:dp,z1-z0,col,{kind:'trim'})};
        const top=storey-(f===0?.15:0)-.2,head=Math.min(2.3,storey-.4);let c=lo+th/2;
        for(const o of ops){const a=o.c-o.w/2,b=o.c+o.w/2,win=o.t==='win'||o.t==='big'||o.t==='glass',sill=o.t==='glass'?.05:o.t==='big'?.5:.9,hd=o.t==='glass'?storey-.25:o.t==='arch'?Math.min(2.5,storey-.3):win?head:Math.min(2.1,storey-.5);
          if(fin.w){seg(c,a,0,top,fin.w,.02);if(win)seg(a,b,0,sill,fin.w,.02);seg(a,b,hd,top,fin.w,.02)}if(fin.s){seg(c,a,0,.1,fin.sc||'#ece8de',.03);if(win)seg(a,b,0,.1,fin.sc||'#ece8de',.03)}c=b}
        if(fin.w)seg(c,hi-th/2,0,top,fin.w,.02);if(fin.s)seg(c,hi-th/2,0,.1,fin.sc||'#ece8de',.03)}}
    // ceiling: exposed beams across the short side, or a coffered grid
    if(fin.c==='beams'||fin.c==='coffer'){const lg=W>=D,zc=zb+storey-.2-.22,bc=fin.c==='beams'?'#6b4a2f':'#d9d4c8';
      for(let u=1.2;u<(lg?W:D)-.4;u+=fin.c==='beams'?1.2:1.5)put('box',lg?X0+u-cx:mx,lg?my:Y0+u-cy,zc,lg?.18:W-.1,lg?D-.1:.18,.22,bc,{kind:'beam'});
      if(fin.c==='coffer')for(let v=1.5;v<(lg?D:W)-.4;v+=1.5)put('box',lg?mx:X0+v-cx,lg?Y0+v-cy:my,zc,lg?W-.1:.18,lg?.18:D-.1,.22,bc,{kind:'beam'})}}
  // low walls, counters, railings, glass partitions and shelving rows
  for(const L of fl.lows||[]){const[a0,b0,a1,b1,k]=L,hor=b0===b1,x0=a0*CG-cx,y0=b0*CG-cy,len=(hor?a1-a0:b1-b0)*CG,mx=hor?x0+len/2:x0,my=hor?y0:y0+len/2,B=(l,d,z,h,c,o)=>put('box',mx,my,zf+z,hor?l:d,hor?d:l,h,c,o||{kind:'furniture',collide:true}),wc=IN?IN.wall:'#c9c3b2';
    if(len<.3)continue;
    if(k==='counter'){B(len,.6,0,.86,'#c9c2b2');B(len+.04,.64,.86,.04,'#5c5a55',{kind:'trim'})}
    else if(k==='bar'){B(len,.45,0,1.05,'#6b4a2f');B(len+.1,.6,1.05,.05,'#3a2c20',{kind:'trim'})}
    else if(k==='rail'){const n=Math.max(1,Math.round(len/1.2));for(let i=0;i<=n;i++){const u=-len/2+i*len/n;put('box',hor?mx+u:mx,hor?my:my+u,zf,.05,.05,1,'#5d6168',{kind:'rail',collide:true})}B(len,.05,.97,.05,'#7a7d82',{kind:'rail',collide:true});B(len,.03,.5,.03,'#7a7d82',{kind:'rail'})}
    else if(k==='glasswall'){B(len,.12,0,1,wc,{kind:'wall',collide:true});B(len,.04,1,Math.min(1.1,storey-1.4),'#2b343c',{kind:'glass',collide:true})}
    else if(k==='shelfrow'){B(len,.5,0,1.9,'#7a7d82');for(const z of[.4,.85,1.3,1.75])B(len,.52,z,.03,'#5d6168',{kind:'trim'})}
    else{B(len,.15,0,1.1,wc,{kind:'wall',collide:true});B(len,.22,1.1,.04,IN?IN.trim:'#d9d4c8',{kind:'trim'})}}}
function makeCustom(plan){if(plan.layout)plan=resolveLayout(plan,typeof PIECE_GET==='function'?PIECE_GET:null);
  const S=resolve(plan.style,{style:plan.style}),IN=plan.interior?(THEMES[plan.theme]||THEMES.ship):null,storey=plan.storey||(IN?IN.storey:3),pieces=[],nf=plan.floors.length,t0=IN?.3:.3,t1=IN?.2:.15;
  const put=(shape,x,y,z,len,depth,height,colour,o={})=>pieces.push({shape,x,y,z,len,depth,height,yaw:o.yaw||0,colour,collide:o.collide===true,mat:IN?'solid':undefined,kind:o.kind||(shape==='gable'||shape==='hip'||shape==='pyr'||shape==='mono'?'roof':''),...(o.dm?{dm:o.dm,ax:o.ax}:{})});
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const grow=(x,y)=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)};
  for(const fl of plan.floors){for(const r of fl.rooms){const q=customRect(r);grow(q.x0*CG,q.y0*CG);grow(q.x1*CG,q.y1*CG)}for(const w of fl.walls){grow(w[0]*CG,w[1]*CG);grow(w[2]*CG,w[3]*CG)}for(const tb of fl.tubes||[])for(const q of tb.pts){grow(q[0]*CG-tb.r,q[1]*CG-tb.r);grow(q[0]*CG+tb.r,q[1]*CG+tb.r)}}
  if(x0>x1){x0=y0=0;x1=y1=4}
  const cx=(x0+x1)/2,cy=(y0+y1)/2;
  const slab=(ax0,ay0,ax1,ay1,z,h,holes,col2)=>{let rs=[[ax0,ay0,ax1,ay1]];for(const H of holes){const nx=[];for(const r of rs){if(H.x1<=r[0]||H.x0>=r[2]||H.y1<=r[1]||H.y0>=r[3]){nx.push(r);continue}
      if(H.x0>r[0])nx.push([r[0],r[1],H.x0,r[3]]);if(H.x1<r[2])nx.push([H.x1,r[1],r[2],r[3]]);const lx=Math.max(r[0],H.x0),hx=Math.min(r[2],H.x1);if(H.y0>r[1])nx.push([lx,r[1],hx,H.y0]);if(H.y1<r[3])nx.push([lx,H.y1,hx,r[3]])}rs=nx}
    for(const r of rs)if(r[2]-r[0]>.05&&r[3]-r[1]>.05)put('box',(r[0]+r[2])/2-cx,(r[1]+r[3])/2-cy,z,r[2]-r[0],r[3]-r[1],h,col2||(IN?IN.floor:'#8f8a7d'),{kind:'slab',collide:true})};
  plan.floors.forEach((fl,f)=>{const zb=f*storey,holes=f>0?customHoles(plan.floors[f-1],storey):[];
    // floors
    for(const r of fl.rooms){const q=customRect(r);slab(q.x0*CG,q.y0*CG,q.x1*CG,q.y1*CG,f===0?0:zb-.2,f===0?.15:.2,holes)}
    // walls with their doorways and windows cut out
    for(const w of fl.walls){const hor=w[1]===w[3],ext=wallIsExt(fl,w),th=w[5]||(IN&&IN.wallT)||(ext?t0:t1),col=IN?IN.wall:ext?(plan.wallColour||S.walls[0]):'#c9c3b2',a0=(hor?w[0]:w[1])*CG-th/2,a1=(hor?w[2]:w[3])*CG+th/2,line=(hor?w[1]:w[0])*CG;
      const ops=fl.ops.filter(o=>hor?(o.y===w[1]&&o.x>=w[0]&&o.x<=w[2]):(o.x===w[0]&&o.y>=w[1]&&o.y<=w[3])).map(o=>({o,c:(hor?o.x:o.y)*CG,w:OPW[o.t]||1})).sort((p,q)=>p.c-q.c);
      const seg=(a,b,z0,z1)=>{if(b-a<.03||z1-z0<.03)return;put('box',hor?(a+b)/2-cx:line-cx,hor?line-cy:(a+b)/2-cy,zb+z0,hor?b-a:th,hor?th:b-a,z1-z0,col,{kind:'wall',collide:true});if(w[4]===1)pieces[pieces.length-1].destr=true;
        // cave: rough boulders along the walls
        if(IN&&IN.rocks&&z0===0&&z1===storey&&b-a>.7){const n=Math.max(2,Math.round((b-a)/.7));for(let k=0;k<n;k++){const rv=(i2)=>{const v=Math.sin((a*12.9898+line*78.233+k*37.719+i2*4.581)*43758.5453);return v-Math.floor(v)};
          const pp=a+(k+.5)*(b-a)/n,bw=.7+rv(1)*.8,bh=.5+rv(2)*1.1,z2=rv(3)*(storey-bh),pr=.12+rv(4)*.3,sh=.75+rv(5)*.4,cc=shadeHex(IN.wall,sh);
          put('box',hor?pp-cx:line-cx,hor?line-cy:pp-cy,zb+z2,hor?bw:th+pr*2,hor?th+pr*2:bw,bh,'#'+cc.map(v=>v.toString(16).padStart(2,'0')).join(''),{kind:'trim',yaw:(rv(6)-.5)*.5})}}
        // theme wall dressing: skirting, padding, tiles or mortar courses on every full-height wall run
        if(IN&&IN.bands&&z0===0&&z1===storey&&b-a>.7){const m=(a+b)/2,L2=b-a-.04;for(const bd of IN.bands){const zz=bd[0]<0?storey+bd[0]:bd[0];if(zz+bd[1]>storey+.001)continue;put('box',hor?m-cx:line-cx,hor?line-cy:m-cy,zb+zz,hor?L2:th+bd[2]*2,hor?th+bd[2]*2:L2,bd[1],bd[3],{kind:'trim'})}}};
      const head=Math.min(2.3,storey-.4);let c=a0;
      for(const q of ops){const lo=Math.max(c,q.c-q.w/2),hi=Math.min(a1,q.c+q.w/2);seg(c,lo,0,storey);
        if(q.o.t==='win'||q.o.t==='big'||q.o.t==='glass'){const gl=q.o.t==='glass',sill=gl?.05:q.o.t==='big'?.5:.9,hd=gl?storey-.25:head;seg(lo,hi,0,sill);seg(lo,hi,hd,storey);
          put('box',hor?(lo+hi)/2-cx:line-cx,hor?line-cy:(lo+hi)/2-cy,zb+sill,hor?hi-lo:.05,hor?.05:hi-lo,hd-sill,S.glass||'#2b343c',{kind:'glass'});
          if(ext&&!IN)put('box',hor?(lo+hi)/2-cx:line-cx,hor?line-cy:(lo+hi)/2-cy,zb+sill-.06,hor?hi-lo+.2:th+.14,hor?th+.14:hi-lo+.2,.06,S.trim);
          if(ext&&!IN&&!gl&&(plan.winLook==='carved'||(plan.winLook===undefined&&S.win&&S.win.look==='carved'))){const mx=(lo+hi)/2,wd=hi-lo,P2=(o,z,l,h,dp)=>put('box',hor?mx+o-cx:line-cx,hor?line-cy:mx+o-cy,zb+z,hor?l:dp,hor?dp:l,h,S.trim);
            P2(0,hd+.02,wd+.4,.16,th+.16);P2(0,hd+.18,wd*.6,.14,th+.1);P2(0,sill-.3,wd+.3,.22,th+.2);P2(-(wd/2+.06),sill-.05,.12,hd-sill+.1,th+.1);P2(wd/2+.06,sill-.05,.12,hd-sill+.1,th+.1)}}
        else{const dh=q.o.t==='arch'?Math.min(2.5,storey-.3):Math.min(2.1,storey-.5);seg(lo,hi,dh,storey);
          if(q.o.m&&DOORT.includes(q.o.t)&&q.o.t!=='arch'&&q.o.t!=='bars'){const mid=(lo+hi)/2,wd=hi-lo-.2,cl={slide:'#6d7882',lock:'#7a3b3b',break:'#8a5a3a'}[q.o.m];if(q.o.m==='slide'){put('box',hor?mid-cx:line-cx+th/2+.05,hor?line-cy+th/2+.05:mid-cy,zb,hor?wd:.05,hor?.05:wd,dh-.05,cl,{kind:'door',dm:'slide',ax:hor?'x':'y'})}else{put('box',hor?mid-cx:line-cx,hor?line-cy:mid-cy,zb,hor?wd:.06,hor?.06:wd,dh-.05,cl,{kind:'door',collide:true,dm:q.o.m,ax:hor?'x':'y'});if(q.o.m==='lock')put('box',hor?mid+wd*.3-cx:line-cx+.05,hor?line-cy+.05:mid+wd*.3-cy,zb+1,.08,.08,.12,'#ffd24d',{kind:'light'})}}
          else if(q.o.t==='leaf'){put('box',hor?(lo+hi)/2-cx:line-cx,hor?line-cy:(lo+hi)/2-cy,zb,hor?hi-lo-.2:.06,hor?.06:hi-lo-.2,dh-.05,IN?'#7a6a55':'#3a2c20',{kind:'door',dm:'leaf',ax:hor?'x':'y'})}
          if(q.o.t==='bars'){const n=Math.floor((hi-lo)/.14);for(let k=0;k<=n;k++){const pp=lo+.05+k*((hi-lo-.1)/n);put('box',hor?pp-cx:line-cx,hor?line-cy:pp-cy,zb,.025,.025,dh,'#3a3d42',{kind:'bars'})}}
          if(IN&&plan.theme==='ship'&&q.o.t!=='arch')put('box',hor?lo-.16-cx:line-cx+th/2+.03,hor?line-cy+th/2+.03:lo-.16-cy,zb+1.35,.06,.06,.2,IN.accent,{kind:'light'});
          if(IN&&q.o.t!=='arch'){const fw=.1,mid=(lo+hi)/2;for(const sd of[-1,1]){const p=mid+sd*((hi-lo)/2-fw/2);put('box',hor?p-cx:line-cx,hor?line-cy:p-cy,zb,hor?fw:th+.04,hor?th+.04:fw,dh,IN.trim)}put('box',hor?mid-cx:line-cx,hor?line-cy:mid-cy,zb+dh-.1,hor?hi-lo:th+.04,hor?th+.04:hi-lo,.1,IN.trim)}
          if(!IN&&f===0&&ext&&q.o.t!=='dbl')put('box',hor?(lo+hi)/2-cx:line-cx,hor?line-cy:(lo+hi)/2-cy,zb,hor?hi-lo:.08,hor?.08:hi-lo,dh,'#3a2c20',{kind:'door'})}
        c=Math.max(c,hi)}
      seg(c,a1,0,storey)}
    // stairs up to the next floor
    for(const s of fl.stairs){const g=stairGeom(s.kind,storey),T=stairXf(s),sb=(a,b,len,dep,z,h)=>{const p=T(a,b),sw=((s.dir||0)%2)===1,thin=f>0&&s.kind!=='L'&&s.kind!=='H'&&h>.25;   // flights above the ground floor are thin treads, so the flight below can arrive under them
      put('box',p[0]-cx,p[1]-cy,zb+(thin?z+h-.22:z),sw?dep:len,sw?len:dep,thin?.22:h,'#8f8a7d',{kind:'stair',collide:true})};
      if(g.kind==='L'||g.kind==='H'){const T2=T(0,.2),nr=Math.floor(storey/.3);for(const sx of[-.25,.25]){const p=T(sx,.2);put('box',p[0]-cx,p[1]-cy,zb,.05,.05,storey,'#5d6168',{kind:'ladder'})}for(let k=1;k<=nr;k++)sb(0,.2,.5,.04,k*.3-.04,.04);for(const q of pieces.slice(-nr))q.colour='#8c9096';if(g.kind==='H'){const hz=zb+storey,fr=(x,y,w,d)=>{const p=T(x,y);const sw=((s.dir||0)%2)===1;put('box',p[0]-cx,p[1]-cy,hz,sw?d:w,sw?w:d,.08,'#3a3d42',{kind:'hatch'})};fr(0,-.05,1.2,.1);fr(0,.95,1.2,.1);fr(-.55,.45,.1,1);fr(.55,.45,.1,1);const lp=T(0,.95),k4=((s.dir||0)%4+4)%4;pieces.push({shape:'box',x:lp[0]-cx,y:lp[1]-cy,z:hz+.05,len:1.1,depth:.06,height:.95,yaw:k4*Math.PI/2,pitch:0,roll:-1.25,colour:'#6a6d70',collide:false,kind:'hatch',mat:IN?'solid':undefined})}}
      // every flight arrives on a landing at the top, level with the floor above, so it never ends at a bare floor edge
      else if(g.kind==='S'){for(let k=0;k<g.sn;k++)sb(0,(k+.5)*g.tread,1.2,g.tread,0,(k+1)*g.riser);sb(0,g.sn*g.tread+.5,1.3,1,storey-.2,.2)}
      else{for(let k=0;k<g.n1;k++)sb(-.7,1.3+(k+.5)*g.tread,1.2,g.tread,0,(k+1)*g.riser);sb(0,1.3+g.n1*g.tread+.55,2.6,1.1,0,g.n1*g.riser);
        for(let k=0;k<g.n2;k++)sb(.7,1.3+g.n1*g.tread+1.1-(k+.5)*g.tread,1.2,g.tread,0,(g.n1+k+1)*g.riser);
        {const e=1.3+g.n1*g.tread+1.1-g.n2*g.tread;sb(0,e-.5,2.6,1,storey-.2,.2)}}}
    // furniture placed by hand in the plan editor (wall details hang at their own height)
    for(const it of fl.items||[]){const F=FUR[it.k];if(!F)continue;const sw=((it.dir||0)%2)===1,h=F.d[2]||storey-.4;put(F.cyl?'cyl':'box',it.x*CG-cx,it.y*CG-cy,zb+(f===0?.15:0)+(F.z||0),sw?F.d[1]:F.d[0],sw?F.d[0]:F.d[1],h,F.c,{kind:it.k==='pillar'?'col':F.light?'light':F.dec?'decal':'furniture',collide:it.k==='pillar'})}
    customDetails(fl,f,zb,storey,cx,cy,put,IN,t0,t1);
    // raised platforms, catwalks and gantries
    for(const pl of fl.plats||[]){const px0=Math.min(pl.x0,pl.x1)*CG,px1=Math.max(pl.x0,pl.x1)*CG,py0=Math.min(pl.y0,pl.y1)*CG,py1=Math.max(pl.y0,pl.y1)*CG,h=Math.max(.4,Math.min(storey-.6,pl.h||1.5)),fz=zb+(f===0?.15:0),PW=px1-px0,PD=py1-py0,mxp=(px0+px1)/2-cx,myp=(py0+py1)/2-cy,gc=IN?IN.trim:'#5d6168';
      put('box',mxp,myp,fz+h-.12,PW,PD,.12,gc,{kind:'slab',collide:true});
      for(const ax of[px0+.12,px1-.12])for(const ay of[py0+.12,py1-.12])put('box',ax-cx,ay-cy,fz,.16,.16,h-.12,'#4a4d52',{kind:'col',collide:true});
      for(let k=1;k<Math.floor(Math.max(PW,PD)/4);k++){const a=k*4;put('box',PW>=PD?px0+a-cx:mxp,PW>=PD?myp:py0+a-cy,fz,.14,.14,h-.12,'#4a4d52',{kind:'col',collide:true})}
      const rh=1.0,rt=.05;put('box',mxp,py0+rt/2-cy,fz+h,PW,rt,rh,'#7a7d82',{kind:'rail'});put('box',mxp,py1-rt/2-cy,fz+h,PW,rt,rh,'#7a7d82',{kind:'rail'});put('box',px0+rt/2-cx,myp,fz+h,rt,PD,rh,'#7a7d82',{kind:'rail'});put('box',px1-rt/2-cx,myp,fz+h,rt,PD,rh,'#7a7d82',{kind:'rail'})}
    // round tunnels
    const TB=(fl.tubes||[]).map(tb=>({tb,path:tubeSimplify(tubePath(tb.pts)),r:tb.r,ax:zb+(f===0?.15:0)+tb.r*.55})),dPath=(o,x,y)=>{let best=1e9;for(let i=0;i<o.path.length-1;i++){const p=o.path[i],q=o.path[i+1],sx=q[0]-p[0],sy=q[1]-p[1],l2=sx*sx+sy*sy,t=l2?Math.max(0,Math.min(1,((x-p[0])*sx+(y-p[1])*sy)/l2)):0;best=Math.min(best,Math.hypot(x-p[0]-sx*t,y-p[1]-sy*t))}return best};
    for(const me of TB){const tb=me.tb,path=me.path,r=tb.r,fz=zb+(f===0?.15:0),ax=fz+r*.55,N=14,col=IN?IN.wall:'#8a8a82',others=TB.filter(o=>o!==me);
      for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<.05)continue;const th=Math.atan2(dy,dx),mxp=(a[0]+b[0])/2-cx,myp=(a[1]+b[1])/2-cy,len=L*1.08;
        put('box',mxp,myp,fz-.2,len,r*1.7,.2,IN?IN.floor:'#6b665c',{yaw:th,kind:'slab',collide:true});
        // where another tunnel joins or crosses, the walls are cut in short strips and the ones inside its bore are left out; far-away stretches stay in long strips
        const NS=Math.ceil(L/.9),nearAt=g=>others.some(o=>dPath(o,a[0]+dx*g,a[1]+dy*g)<o.r+.7),flags=[];for(let g=0;g<NS;g++)flags.push(others.length>0&&nearAt((g+.5)/NS));
        const runs=[];for(let g=0;g<NS;){let h2=g+1;if(!flags[g])while(h2<NS&&!flags[h2])h2++;runs.push([g,h2,flags[g]]);g=h2}
        for(const[g0,g1,near]of runs){const u0=g0/NS,u1=g1/NS,sa=[a[0]+dx*u0,a[1]+dy*u0],sb=[a[0]+dx*u1,a[1]+dy*u1],smx=(sa[0]+sb[0])/2,smy=(sa[1]+sb[1])/2,slen=L*(u1-u0)*(runs.length>1?1.04:1.08),smxp=smx-cx,smyp=smy-cy;
        for(let k=0;k<N;k++){const ph=(k+.5)/N*Math.PI*2,sn=Math.sin(ph),cs=Math.cos(ph);if(sn<-.57)continue;const ch=2*Math.PI*(r+.12)/N*1.06,rr=r+.125,cc=[0,-sn,cs],pc=[0,rr*cs,rr*sn],c0=[pc[0]-cc[0]*ch/2,pc[1]-cc[1]*ch/2,pc[2]-cc[2]*ch/2],ct=Math.cos(th),st2=Math.sin(th);
          if(near){const wx=smx-rr*cs*st2,wy=smy+rr*cs*ct,wz=ax+rr*sn;if(others.some(o=>Math.hypot(dPath(o,wx,wy),wz-o.ax)<o.r-.02))continue}
          pieces.push({shape:'box',x:smxp+(c0[0]*ct-c0[1]*st2),y:smyp+(c0[0]*st2+c0[1]*ct),z:ax+c0[2],len:slen,depth:.25,height:ch,yaw:th,pitch:0,roll:0,rot:[1,0,0,0,cs,-sn,0,sn,cs],colour:col,collide:true,kind:'wall',mat:IN?'solid':undefined})}}
        if(IN&&i%2===1)put('box',mxp,myp,ax+r-.12,.6,.25,.06,IN.light,{kind:'light',yaw:th})}}
    // furnishings and lights from the theme
    if(IN)for(const r of fl.rooms){const q=customRect(r),X0=q.x0*CG,Y0=q.y0*CG,X1=q.x1*CG,Y1=q.y1*CG,W=X1-X0,D=Y1-Y0,mx=(X0+X1)/2-cx,my=(Y0+Y1)/2-cy,zc=zb+storey-.2,seed=(q.x0*31+q.y0*17+f*7)%5;
      const nl=Math.max(1,Math.round(W*D/22)),lx=Math.max(1,Math.round(Math.sqrt(nl*W/D))),ly=Math.max(1,Math.round(nl/lx));
      for(let i=0;i<lx;i++)for(let k=0;k<ly;k++)put('box',X0+(i+.5)*W/lx-cx,Y0+(k+.5)*D/ly-cy,zc-.05,Math.min(1.2,W/lx*.4),Math.min(.5,D/ly*.3),.06,IN.light,{kind:'light'});
      // a room with a staircase through it keeps its floor clear: no furniture or props on the flights or in the well
      if([...(fl.stairs||[]),...(f>0?plan.floors[f-1].stairs||[]:[])].some(s=>{if(s.kind!=='S'&&s.kind!=='U')return false;const g=stairGeom(s.kind,storey),T=stairXf(s),c0=T(g.foot[0],g.foot[1]),c1=T(g.foot[2],g.foot[3]);return Math.min(c0[0],c1[0])<X1-.2&&Math.max(c0[0],c1[0])>X0+.2&&Math.min(c0[1],c1[1])<Y1-.2&&Math.max(c0[1],c1[1])>Y0+.2}))continue;
      if(r[4])roomType(r[4],X0,Y0,X1,Y1,W,D,zb+(f===0?.15:0),cx,cy,put,storey,plan.theme);
       {const zf=zb+(f===0?.15:0),lg0=W>=D;
         // ceiling panel grid and floor grating bars from the theme
         if(IN.grid){const sp=IN.grid[0];for(let u=sp;u<W-.3;u+=sp)put('box',X0+u-cx,my,zb+storey-.27,.07,D-.1,.06,IN.grid[1],{kind:'trim'});for(let v=sp;v<D-.3;v+=sp)put('box',mx,Y0+v-cy,zb+storey-.27,W-.1,.07,.06,IN.grid[1],{kind:'trim'})}
         if(IN.stripe&&Math.min(W,D)<=3.4&&Math.min(W,D)>=1.4){const Ls=Math.max(W,D);for(let u=IN.stripe[0];u<Ls-.4;u+=IN.stripe[0])put('box',lg0?X0+u-cx:mx,lg0?my:Y0+u-cy,zf,lg0?IN.stripe[2]:Math.min(W,D)-.7,lg0?Math.min(W,D)-.7:IN.stripe[2],.03,IN.stripe[1],{kind:'trim'})}}
       if(plan.theme==='ship'&&Math.min(W,D)>=1.6){const L3=Math.max(W,D),lg=W>=D,off=Math.min(Math.min(W,D)/2-.45,1.1),z3=zb+storey-.3,zf=zb+(f===0?.15:0);
         for(const sd of(Math.min(W,D)>=3.4?[-1,1]:[0]))put('box',lg?mx:mx+sd*off,lg?my+sd*off:my,z3,lg?L3-1.2:.16,lg?.16:L3-1.2,.05,IN.light,{kind:'light'});
         // structural ribs: heavy chamfered arch frames
         const nr=Math.floor((L3-.6)/3.2);for(let k=0;k<nr;k++){const a3=(k+1)*L3/(nr+1),px=lg?X0+a3-cx:mx,py=lg?my:Y0+a3-cy,hw=Math.min(W,D)/2-.08;
           for(const sd of[-1,1]){const rx=lg?px:px+sd*hw,ry=lg?py+sd*hw:py;if(fl.ops.some(o=>DOORT.includes(o.t)&&Math.hypot(o.x*CG-cx-rx,o.y*CG-cy-ry)<(OPW[o.t]||1)/2+.5))continue;put('box',rx,ry,zf,lg?.4:.34,lg?.34:.4,storey-.55,IN.trim,{kind:'col',collide:true})}
           put('box',px,py,zb+storey-.55,lg?.4:Math.min(W,D)-.1,lg?Math.min(W,D)-.1:.4,.3,IN.trim,{kind:'trim'});
           for(const sd of[-1,1])put('box',lg?px:px+sd*(hw-.25),lg?py+sd*(hw-.25):py,zb+storey-.85,lg?.4:.34,lg?.34:.4,.32,IN.trim,{kind:'trim'})}}
       {const lg=W>=D,L=lg?W:D,Sd=Math.min(W,D),zf=zb+(f===0?.15:0),th=plan.theme,at=(u,v)=>lg?[X0+u-cx,Y0+v-cy]:[X0+v-cx,Y0+u-cy],bx=(u,v,z,l,d,h,c,o)=>{const p=at(u,v);if(o&&o.kind==='col'&&o.collide&&fl.ops.some(q=>DOORT.includes(q.t)&&Math.hypot(q.x*CG-cx-p[0],q.y*CG-cy-p[1])<(OPW[q.t]||1)/2+.8))return;put('box',p[0],p[1],z,lg?l:d,lg?d:l,h,c,o||{kind:'furniture'})},cl=(u,v,z,dia,h,c,o)=>{const p=at(u,v);put('cyl',p[0],p[1],z,dia,dia,h,c,o||{kind:'furniture'})};
         if(Sd>=1.8&&L>=3){
         if(th==='sewer'){ // channel of water between raised brick walkways, arched ribs, rusty pipes and valves
           for(const sd of[-1,1])bx(L/2,Sd/2+sd*(Math.min(.7,Sd/2-.5)+.12),zf,L-.2,.24,.32,'#5d6358',{kind:'slab',collide:true});
           for(let u=2.4;u<L-.6;u+=3){for(const sd of[-1,1])bx(u,Sd/2+sd*(Sd/2-.2),zf,.3,.3,storey-1.1,'#5a3a30',{kind:'col',collide:true});bx(u,Sd/2,zb+storey-1.05,.3,Sd-.1,.2,'#5a3a30',{kind:'trim'})}
           bx(L/2,Sd/2-Sd/2+.35,zb+storey-.5,L-.4,.16,.16,'#7a5a3b',{kind:'pipe'});bx(L/2,Sd-.35,zb+storey-.65,L-.4,.1,.1,'#4d7a4a',{kind:'pipe'});
           if(L>5){cl(L*.35,.4,zf+1,.5,.08,'#a8431f',{kind:'furniture'});bx(L*.35,.28,zf+.9,.1,.1,.4,'#7a5a3b',{kind:'pipe'})}}
         else if(th==='bunker'){ // steel I-beams, cable tray, caged lamps, sandbags
           for(let u=1.2;u<L-.3;u+=2.4)bx(u,Sd/2,zb+storey-.55,.22,Sd-.1,.3,'#3a3a36',{kind:'beam'});
           bx(L/2,.5,zb+storey-.7,L-.6,.4,.1,'#6a6c66',{kind:'pipe'});
           for(let u=2;u<L-1;u+=3.5){bx(u,Sd/2,zb+storey-.65,.3,.3,.18,'#d9d2a0',{kind:'light'})}
           if(Sd>2.4){for(let k=0;k<3;k++)bx(.6+k*.7,Sd-.4,zf,.65,.5,.35,'#8a7b57',{kind:'furniture'});bx(1,Sd-.4,zf+.35,.65,.5,.35,'#8a7b57',{kind:'furniture'})}}
         else if(th==='hospital'){ // green guide line, handrails, curtain rails, ceiling light panels
           if(Sd<=3.4)bx(L/2,Sd/2,zf,L-.6,.12,.02,'#2f8f72',{kind:'decal'});
           for(const sd of[0,1])bx(L/2,sd?Sd-.12:.12,zf+.9,L-.4,.05,.06,'#8aa89c',{kind:'trim'});
           if(Sd>3)for(let u=1.2;u<L-.8;u+=2.2){bx(u,1.4,zb+storey-.4,.05,1.4,.25,'#9cc9d8',{kind:'furniture'})}}
         else if(th==='prison'){ // painted floor line, caged ceiling lamps, overhead pipes
           if(Sd<=3.6)bx(L/2,Sd/2,zf,L-.6,.14,.02,'#d9b323',{kind:'decal'});
           for(let u=1.5;u<L-.8;u+=3){bx(u,Sd/2,zb+storey-.4,.5,.4,.14,'#e9e2c4',{kind:'light'});for(const o of[-.28,.28])bx(u+o,Sd/2,zb+storey-.4,.03,.4,.16,'#2e3033',{kind:'bars'})}
           bx(L/2,.4,zb+storey-.55,L-.5,.14,.14,'#6a6d70',{kind:'pipe'})}
         else if(th==='subway'){ // tiled vault ribs, sign light boxes, track with sleepers beside the platform
           for(let u=3;u<L-.5;u+=4)bx(u,Sd/2,zb+storey-.8,.45,Sd-.1,.4,'#3a3d42',{kind:'trim'});
           for(let u=3;u<L-1;u+=6)bx(u,.35,zb+2.6,1.4,.12,.5,'#2c6cc0',{kind:'light'});
           if(Sd>=4&&L>=6){for(let u=.5;u<L-.4;u+=.7)bx(u,Sd-1.1,zf,.2,1.7,.08,'#4a4036',{kind:'trim'});for(const o of[-.7,.7])bx(L/2,Sd-1.1+o,zf+.08,L-.6,.08,.1,'#8a8d92',{kind:'trim'})}}
         else if(th==='dungeon'){ // torches, stone arches, sarcophagi, hanging chains
           for(let u=1.5;u<L-.5;u+=3){for(const sd of[0,1]){bx(u,sd?Sd-.2:.2,zf+1.7,.1,.1,.5,'#3d3932',{kind:'trim'});bx(u,sd?Sd-.2:.2,zf+2.2,.18,.18,.18,'#ffb04a',{kind:'light'})}}
           for(let u=3;u<L-.5;u+=3.6){for(const sd of[-1,1])bx(u,Sd/2+sd*(Sd/2-.3),zf,.5,.5,storey-.9,'#6a645a',{kind:'col',collide:true});bx(u,Sd/2,zb+storey-.9,.5,Sd-.1,.4,'#6a645a',{kind:'trim'})}
           if(Sd>=3&&L>=4){bx(L/2,Sd/2,zf,2,.9,.6,'#8a8478',{kind:'furniture',collide:true});bx(L/2,Sd/2,zf+.6,2.1,1,.12,'#9a9488',{kind:'furniture'})}
           for(const u of[L*.3,L*.7])bx(u,Sd/2,zb+storey-1.3,.04,.04,1.1,'#2c2a25',{kind:'bars'})}
         else if(th==='cave'){ // timber mine props and beams, rails with sleepers, lanterns, stalactites
           for(let u=2;u<L-.5;u+=3){for(const sd of[-1,1])bx(u,Sd/2+sd*(Sd/2-.35),zf,.25,.25,storey-.5,'#6b4a2a',{kind:'col',collide:true});bx(u,Sd/2,zb+storey-.55,.3,Sd-.2,.25,'#6b4a2a',{kind:'beam'});bx(u+.1,Sd/2,zb+storey-1.1,.14,.14,.3,'#ffbf6a',{kind:'light'})}
           for(let u=.5;u<L-.4;u+=.8)bx(u,Sd/2,zf,.18,1,.06,'#4a3320',{kind:'trim'});for(const o of[-.35,.35])bx(L/2,Sd/2+o,zf+.06,L-.5,.05,.07,'#8a8d92',{kind:'trim'});
           for(let k=0;k<3;k++){const p=at(.8+((k*53)%100)/100*(L-1.6),.8+((k*29)%100)/100*(Sd-1.6));put('pyr',p[0],p[1],zb+storey-.2-(.5+k%2*.4),.4,.4,.6+k%2*.4,'#554b43',{kind:'trim',pitch:Math.PI})}}
         else if(th==='office'){ // cubicle partitions, plant, reception counter
           if(Sd>=3.4&&L>=5){for(let k=0;k<Math.min(3,Math.floor(L/2.6));k++){const u=1.4+k*2.6;bx(u,Sd/2-.9,zf,1.8,.06,1.3,'#7a8a96',{kind:'furniture'});bx(u-.9,Sd/2-.45,zf,.06,.9,1.3,'#7a8a96',{kind:'furniture'})}}
           cl(.45,Sd-.45,zf,.5,.4,'#6a4a2a');cl(.45,Sd-.45,zf+.4,.7,.9,'#3f7a4a')}}
       }
       const long=W>=D,inset=.25,pz=zb+storey-.45;
      if(plan.theme==='ship'||plan.theme==='sewer'||plan.theme==='bunker'){const L=long?W-.6:D-.6;if(L>2)put('box',long?mx:X0+inset+.1-cx,long?Y0+inset+.1-cy:my,pz,long?L:.14,long?.14:L,.14,IN.pipe,{kind:'pipe'});if(L>2&&plan.theme==='sewer')put('box',long?mx:X1-inset-.1-cx,long?Y1-inset-.1-cy:my,pz-.2,long?L:.2,long?.2:L,.2,IN.pipe,{kind:'pipe'})}
      if(plan.theme==='sewer'&&Math.min(W,D)>=1.8){const L=long?W:D;put('box',mx,my,zb+(f===0?.15:0),long?L-.1:Math.min(1.4,D*.5),long?Math.min(1.4,D*.5):L-.1,.04,IN.water,{kind:'water'})}
      if(plan.theme==='ship'&&W>3&&D>3){for(let k=0;k<Math.min(4,Math.floor((long?W:D)/1.6));k++){const a=(k+.5)*1.6+.3,px=long?X0+a-cx:X0+.35-cx,py=long?Y1-.35-cy:Y0+a-cy;put('box',px,py,zb+(f===0?.15:0),long?1.2:.6,long?.6:1.2,1.0,'#2b3340',{kind:'console'});put('box',px,py,zb+(f===0?.15:0)+1.0,long?1.0:.05,long?.05:1.0,.4,'#6fd2ff',{kind:'screen'})}}
      if(plan.theme==='office'&&W>3&&D>3&&W*D>=14){const n=Math.min(4,Math.floor(W*D/14));for(let k=0;k<n;k++)put('box',X0+1.2+(k%2)*Math.min(3,W/2-1)-cx,Y0+1+Math.floor(k/2)*1.8-cy,zb+(f===0?.15:0),1.6,.8,.75,IN.trim,{kind:'furniture'})}
      if(plan.theme==='bunker'&&W>3&&D>3){for(let k=0;k<2+seed%3;k++)put('box',X1-.7-(k%2)*.8-cx,Y1-.6-cy,zb+(f===0?.15:0)+(k>1?.5:0),.7,.6,.5,'#6a5a3a',{kind:'furniture'})}
      if(plan.theme==='hospital'&&W>3&&D>3){const n=Math.min(5,Math.floor(long?W/2.4:D/2.4));for(let k=0;k<n;k++){const a=(k+.5)*(long?W:D)/n,px=long?X0+a-cx:X0+.6-cx,py=long?Y1-.7-cy:Y0+a-cy;put('box',px,py,zb+(f===0?.15:0)+.2,long?.9:2,long?2:.9,.35,'#e8f0f4',{kind:'furniture'});put('box',px,py,zb+(f===0?.15:0)+.55,long?.9:.5,long?.5:.9,.1,IN.trim,{kind:'furniture'})}}
      if(plan.theme==='prison'&&W*D<26&&W>1.8&&D>1.8){const z0=zb+(f===0?.15:0);put('box',X0+.55-cx,Y0+1.1-cy,z0+.3,.9,2,.1,'#6a6d70',{kind:'furniture'});put('box',X0+.55-cx,Y0+1.1-cy,z0+1.1,.9,2,.1,'#6a6d70',{kind:'furniture'});put('box',X1-.4-cx,Y1-.4-cy,z0,.5,.5,.5,'#c9ccce',{kind:'furniture'})}
      if(plan.theme==='subway'&&W>6&&D>3){const z0=zb+(f===0?.15:0);const ex=long?X0+.3-cx:mx,ey=long?my:Y0+.3-cy;put('box',long?mx:X0+.15-cx,long?Y1-.3-cy:my,z0,long?W-.6:.3,long?.3:D-.6,.02,IN.trim,{kind:'furniture'});
        for(let k=0;k<Math.floor((long?W:D)/4);k++){const a=(k+.5)*4+.5,px=long?X0+a-cx:mx,py=long?my:Y0+a-cy;if(fl.ops.some(o=>DOORT.includes(o.t)&&Math.hypot(o.x*CG-cx-px,o.y*CG-cy-py)<(OPW[o.t]||1)/2+.9))continue;put('box',px,py,z0,.5,.5,storey-.4,IN.wall==='#c9c6ba'?'#9a978c':IN.wall,{kind:'col',collide:true});if(k%2===0)put('box',long?px+1.5:px,long?py+1.2:py+1.5,z0,1.6,.5,.5,IN.trim,{kind:'furniture'})}}
      if(plan.theme==='cave'&&W>3&&D>3){for(let k=0;k<3+seed;k++){const px=X0+.6+((k*37)%100)/100*(W-1.2)-cx,py=Y0+.6+((k*61)%100)/100*(D-1.2)-cy,h=.5+((k*23)%10)/10*1.4;put('pyr',px,py,zb+(f===0?.15:0),.5+h*.3,.5+h*.3,h,IN.wall,{kind:'rock'})}}
      if(plan.theme==='dungeon'&&W>3&&D>3){for(const[sx,sy]of[[X0+.5,Y0+.5],[X1-.5,Y0+.5],[X0+.5,Y1-.5],[X1-.5,Y1-.5]]){if(fl.ops.some(o=>DOORT.includes(o.t)&&Math.hypot(o.x*CG-sx,o.y*CG-sy)<(OPW[o.t]||1)/2+.8))continue;put('box',sx-cx,sy-cy,zb+(f===0?.15:0),.4,.4,storey-.2,IN.trim,{kind:'col',collide:true})}}}
  });
  // a ceiling over the top floor of an interior level
  if(IN&&nf&&plan.ceiling){for(const r of plan.floors[nf-1].rooms){const q=customRect(r);put('box',(q.x0+q.x1)*CG/2-cx,(q.y0+q.y1)*CG/2-cy,nf*storey-.2,(q.x1-q.x0)*CG,(q.y1-q.y0)*CG,.2,IN.ceil,{kind:'slab',collide:true})}}
  // ceiling variety: lowered corridors, beams, pipes and stepped vaults
  if(IN&&nf&&plan.ceiling&&plan.ceilT&&plan.ceilT!=='flat'){const zt2=nf*storey,ct=plan.ceilT;for(const r of plan.floors[nf-1].rooms){const q=customRect(r),X0=q.x0*CG,Y0=q.y0*CG,W=(q.x1-q.x0)*CG,D=(q.y1-q.y0)*CG,mx=X0+W/2-cx,my=Y0+D/2-cy,long=W>=D;
    if(ct==='lowered'&&Math.min(W,D)<3.2)put('box',mx,my,zt2-.7,W,D,.5,IN.ceil,{kind:'slab',collide:true});
    else if(ct==='beams'){const n=Math.floor((long?W:D)/2.5);for(let k=0;k<n;k++){const a=(k+.5)*(long?W:D)/n;put('box',long?X0+a-cx:mx,long?my:Y0+a-cy,zt2-.45,long?.25:W,long?D:.25,.25,IN.trim,{kind:'beam'})}}
    else if(ct==='pipes'){for(const o of[-.3,0,.3]){put('box',long?mx:mx+o*Math.min(W,2)-0,long?my+o*Math.min(D,2):my,zt2-.55-Math.abs(o)*.3,long?W-.3:.14,long?.14:D-.3,.14,IN.pipe,{kind:'pipe'})}}
    else if(ct==='vault'&&Math.min(W,D)>=3){for(let s2=0;s2<3;s2++){const k=1-s2*.28;put('box',mx,my,zt2+s2*.35,long?W:W*k,long?D*k:D,.35,IN.ceil,{kind:'slab',collide:true})}}}}
  // roof over the top floor
  const top=plan.floors[nf-1],zt=nf*storey,roof=IN?'none':plan.roof||'flat';
  if(top.rooms.length){let rx0=1e9,ry0=1e9,rx1=-1e9,ry1=-1e9;for(const r of top.rooms){const q=customRect(r);rx0=Math.min(rx0,q.x0*CG);ry0=Math.min(ry0,q.y0*CG);rx1=Math.max(rx1,q.x1*CG);ry1=Math.max(ry1,q.y1*CG)}
    const L=rx1-rx0,D=ry1-ry0,ox=(rx0+rx1)/2-cx,oy=(ry0+ry1)/2-cy,rc=plan.roofColour||S.roofs[0],oh=plan.overhang??(S.overhang||.4);
    if(roof==='gable'||roof==='hip'){const along=L>=D,span=along?D:L,rise=Math.min(plan.pitch||S.pitch?8:5,span*(plan.pitch||S.pitch||.4));put(roof==='hip'?(Math.abs(L-D)<1.5?'pyr':'hip'):'gable',ox,oy,zt,(along?L:D)+oh*2,span+oh*2,rise,rc,{collide:true,yaw:along?0:Math.PI/2})}
    else if(roof==='mono')put('mono',ox,oy,zt,L+oh*2,D+oh*2,Math.min(1.6,D*.18),rc,{collide:true,yaw:Math.PI});
    else if(roof==='flat'){for(const r of top.rooms){const q=customRect(r);put('box',(q.x0+q.x1)*CG/2-cx,(q.y0+q.y1)*CG/2-cy,zt,(q.x1-q.x0)*CG+.2,(q.y1-q.y0)*CG+.2,.25,rc,{collide:true,kind:'roof'})}
      const pa=S.parapet||.5;for(const w of top.walls)if(wallIsExt(top,w)){const hor=w[1]===w[3];put('box',(w[0]+w[2])*CG/2-cx,(w[1]+w[3])*CG/2-cy,zt+.25,hor?(w[2]-w[0])*CG+.3:.24,hor?.24:(w[3]-w[1])*CG+.3,pa,S.trim)}}}
  // gameplay markers, plus the lists the exporters use: rooms, doors, lights and markers
  const MKC={spawn:['#2fb34a','PlayerStart'],enemy:['#d9372b','EnemySpawn'],cover:['#d9a82b','Cover'],objective:['#2a6df4','Objective'],patrol:['#b04ad9','PatrolPoint'],exit:['#f2f2f2','Exit']},markers=[],rooms=[],doors=[];
  plan.floors.forEach((fl,f)=>{const zf=f*storey+(f===0?.15:0);
    for(const m of fl.marks||[]){const c=MKC[m.k];if(!c)continue;const x=m.x*CG-cx,y=m.y*CG-cy,yaw=(m.dir||0)*Math.PI/2,sh=m.k==='cover'?1.1:1.7;
      pieces.push({shape:'cyl',x,y,z:zf,len:.5,depth:.5,height:sh,yaw:0,colour:c[0],collide:false,kind:'marker'});
      if(m.k!=='cover')pieces.push({shape:'box',x:x-Math.sin(yaw)*.45,y:y+Math.cos(yaw)*.45,z:zf+sh*.8,len:.2,depth:.2,height:.2,yaw,colour:c[0],collide:false,kind:'marker'});
      markers.push({name:c[1]+'_'+(markers.length+1),kind:m.k,floor:f+1,x:+x.toFixed(2),y:+y.toFixed(2),z:+zf.toFixed(2),yaw:(m.dir||0)*90})}
    fl.rooms.forEach((r,i)=>{const q=customRect(r);rooms.push({id:'Room_F'+(f+1)+'_'+(i+1),type:r[4]||'',floor:f+1,x0:+(q.x0*CG-cx).toFixed(2),y0:+(q.y0*CG-cy).toFixed(2),x1:+(q.x1*CG-cx).toFixed(2),y1:+(q.y1*CG-cy).toFixed(2),z0:+(f*storey).toFixed(2),z1:+((f+1)*storey).toFixed(2)})});
    for(const o of fl.ops)doors.push({mode:o.m||'',type:o.t,floor:f+1,x:+(o.x*CG-cx).toFixed(2),y:+(o.y*CG-cy).toFixed(2),width:OPW[o.t]||1})});
  const destr=pieces.filter(q=>q.destr).map(q=>({x:+q.x.toFixed(2),y:+q.y.toFixed(2),z:+q.z.toFixed(2),len:+q.len.toFixed(2),depth:+q.depth.toFixed(2),height:+q.height.toFixed(2),yaw:+(q.yaw||0).toFixed(3)})),stairsL=[];
  plan.floors.forEach((fl,f)=>{for(const s of fl.stairs||[])stairsL.push({kind:s.kind,floor:f+1,x:+(s.x*CG-cx).toFixed(2),y:+(s.y*CG-cy).toFixed(2)})});
  const lights=pieces.filter(q=>q.kind==='light').map(q=>({x:+q.x.toFixed(2),y:+q.y.toFixed(2),z:+q.z.toFixed(2),colour:q.colour}));
  return{pieces,storey,info:{style:plan.style,shape:'custom',floors:nf,width:+(x1-x0).toFixed(1),depth:+(y1-y0).toFixed(1),height:+(zt+(roof==='gable'||roof==='hip'?3:.5)).toFixed(1),volumes:1,pieces:pieces.length,colour:IN?IN.wall:S.walls[0],interior:!!IN,markers,rooms,doors,lights,destr,stairsL,storey,ox:cx,oy:cy,x0,y0,theme:plan.theme||''}}}
/* ----- poly counts and rubble piles ----- */
const _fc=new Map();
function triCount(pieces){let polys=0,tris=0;for(const p of pieces){if(p.hide)continue;const s=p.mesh;let c=s&&s._fc||(!s&&_fc.get(p.shape));if(!c){const so=pieceSolid(p);c={polys:so.f.length,tris:so.f.reduce((n,f)=>n+Math.max(1,f.length-2),0)};if(s)Object.defineProperty(s,'_fc',{value:c,enumerable:false,configurable:true});else _fc.set(p.shape,c)}polys+=c.polys;tris+=c.tris}return{polys,tris}}
// a low-poly heap of broken masonry in the solid's frame (x, up, depth), about 45 triangles; fits any footprint
function pileMesh(seed){let s=seed*7919+104729;const r=()=>((s=(s*9301+49297)%233280)/233280);
  const rings=[[10,.5,0],[8,.36,.42],[6,.2,.78]],v=[],f=[],rows=[],ang=[];
  rings.forEach(([n,rad,h],ri)=>{const row=[],an=[];for(let i=0;i<n;i++){const a=(i+r()*.4)/n*2*Math.PI,rr=rad*(.9+r()*.2);row.push(v.length);an.push(i/n);v.push([Math.cos(a)*rr,ri===0?0:Math.min(.96,h*(.88+r()*.24)),Math.sin(a)*rr])}rows.push(row)});
  const apex=v.length;v.push([(r()-.5)*.1,1,(r()-.5)*.1]);
  const join=(A,B)=>{const n=A.length,m=B.length;let pa=0,pb=0;while(pa<n||pb<m){if(pb>=m||(pa<n&&(pa+1)/n<=(pb+1)/m)){f.push([A[pa],A[(pa+1)%n],B[pb%m]]);pa++}else{f.push([A[pa%n],B[(pb+1)%m],B[pb]]);pb++}}};
  join(rows[0],rows[1]);join(rows[1],rows[2]);const top=rows[2];for(let i=0;i<top.length;i++)f.push([top[i],top[(i+1)%top.length],apex]);
  f.push(rows[0].slice().reverse());
  // face every polygon outwards
  let c=[0,0,0];for(const q of v){c[0]+=q[0]/v.length;c[1]+=q[1]/v.length;c[2]+=q[2]/v.length}
  const out=f.map(fc=>{let nn=[0,0,0],fcn=[0,0,0];for(let i=0;i<fc.length;i++){const a=v[fc[i]],b=v[fc[(i+1)%fc.length]];nn[0]+=(a[1]-b[1])*(a[2]+b[2]);nn[1]+=(a[2]-b[2])*(a[0]+b[0]);nn[2]+=(a[0]-b[0])*(a[1]+b[1]);fcn[0]+=a[0]/fc.length;fcn[1]+=a[1]/fc.length;fcn[2]+=a[2]/fc.length}
    return nn[0]*(fcn[0]-c[0])+nn[1]*(fcn[1]-c[1])+nn[2]*(fcn[2]-c[2])<0?fc.slice().reverse():fc});
  let vol=0;for(const fc of out)for(let k=1;k<fc.length-1;k++){const a=v[fc[0]],b=v[fc[k]],d=v[fc[k+1]];vol+=a[0]*(b[1]*d[2]-b[2]*d[1])+a[1]*(b[2]*d[0]-b[0]*d[2])+a[2]*(b[0]*d[1]-b[1]*d[0])}
  return{v,f:out,vol:Math.abs(vol)/6}}
const PILES=[1,2,3,4].map(pileMesh);
const _mx=(a,b,t)=>{const A=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)),B=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16));return'#'+A.map((x,i)=>Math.round(x*(1-t)+B[i]*t).toString(16).padStart(2,'0')).join('')};
// swap every piece flagged .deb for a few rubble heaps: one heap per cluster of debris, sized by the volume it replaces
function makePiles(pieces,amt,join){amt=amt||1;const deb=[],keep=[];pieces.forEach(p=>(p.deb&&!p.hide?deb:keep).push(p));
  const cs=join||2.6,cell=p=>Math.floor(p.x/cs)+','+Math.floor(p.y/cs),grid=new Map();deb.forEach((p,i)=>{const k=cell(p);(grid.get(k)||grid.set(k,[]).get(k)).push(i)});
  const par=deb.map((_,i)=>i),find=i=>par[i]===i?i:(par[i]=find(par[i]));
  for(const [k,l] of grid){const [cx,cy]=k.split(',').map(Number);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const o=grid.get((cx+dx)+','+(cy+dy));if(!o)continue;for(const i of l)for(const j of o){const a=deb[i],b=deb[j];if(Math.hypot(a.x-b.x,a.y-b.y)<cs*.9&&Math.abs(a.z-b.z)<Math.max(2.2,cs*.85))par[find(i)]=find(j)}}}
  const cl=new Map();deb.forEach((p,i)=>{const r=find(i);(cl.get(r)||cl.set(r,[]).get(r)).push(p)});
  const out=keep.slice();let n=0;
  for(const ps of cl.values()){if(ps.length<3){out.push(...ps.map(p=>{const q={...p};delete q.deb;return q}));continue}
    let V=0,mx=0,my=0,W=0;const bot=[],col={};
    for(const p of ps){const v=p.len*p.depth*p.height*(p.mesh?.5:p.shape==='box'?1:.5);V+=v;const w=Math.max(.05,v);mx+=p.x*w;my+=p.y*w;W+=w;bot.push(p.z);col[p.colour]=(col[p.colour]||0)+v}
    mx/=W;my/=W;let cxx=0,cyy=0,cxy=0;for(const p of ps){const w=Math.max(.05,p.len*p.depth*p.height),dx=p.x-mx,dy=p.y-my;cxx+=w*dx*dx;cyy+=w*dy*dy;cxy+=w*dx*dy}cxx/=W;cyy/=W;cxy/=W;
    const th=.5*Math.atan2(2*cxy,cxx-cyy),t=(cxx+cyy)/2,d=Math.sqrt(((cxx-cyy)/2)**2+cxy*cxy),l1=Math.sqrt(Math.max(.01,t+d)),l2=Math.sqrt(Math.max(.01,t-d));
    let L=Math.min(7,2*l1*1.6+.9),D=Math.min(6,2*l2*1.6+.8);bot.sort((a,b)=>a-b);const z0=Math.max(0,bot[Math.floor(bot.length*.15)]);
    const mesh=PILES[n%PILES.length],need=V*1.4*amt;let h=need/(mesh.vol*L*D);const hmax=Math.min(2.4,.24*(L+D)+.4);
    if(h>hmax){const s=Math.sqrt(h/hmax);L*=s;D*=s;h=hmax}h=Math.max(.3,h);
    const dom=Object.entries(col).sort((a,b)=>b[1]-a[1])[0][0],base=/^#[0-9a-f]{6}$/i.test(dom)?dom:'#8d8b85';
    out.push({shape:'box',mesh,x:mx,y:my,z:z0,len:L,depth:D,height:h,yaw:th,pitch:0,roll:0,colour:_mx(base,'#7a756c',.62),collide:true,kind:'rubble'});
    if(L>3.2)for(let k=0;k<(L>5?2:1);k++){const a=(n*2.4+k*3.1),m2=PILES[(n+k+1)%PILES.length],s=.45+.12*k;
      out.push({shape:'box',mesh:m2,x:mx+Math.cos(th)*L*.3*Math.cos(a)-Math.sin(th)*D*.3*Math.sin(a),y:my+Math.sin(th)*L*.3*Math.cos(a)+Math.cos(th)*D*.3*Math.sin(a),z:z0,len:L*s,depth:D*s,height:h*s*.8,yaw:th+k+1,pitch:0,roll:0,colour:_mx(base,'#7b766d',.45),collide:false,kind:'rubble'})}
    // what sticks out of the heap: slabs, bricks, wooden boards, rebar, and small bits round the edge
    {let s=n*7717+31;const r=()=>((s=(s*9301+49297)%233280)/233280),ca=Math.cos(th),sa=Math.sin(th),area=L*D;
      const on=(rad)=>{const a=r()*6.283,q=Math.sqrt(r())*rad,u=Math.cos(a)*q,v=Math.sin(a)*q,hh=h*Math.pow(Math.max(0,1-q*q*4),.75)*.82;
        return{x:mx+(u*L)*ca-(v*D)*sa,y:my+(u*L)*sa+(v*D)*ca,z:z0+hh,u,v}};
      const Z=1.6,add=(shape,pt,len,dep,hei,col,o={})=>out.push({shape,x:pt.x,y:pt.y,z:pt.z+(o.dz||0),len:len*Z,depth:dep*Z,height:hei*Z,yaw:r()*6.283,pitch:o.pitch||0,roll:o.roll||0,colour:col,collide:false,kind:o.kind||'rubble'});
      const conc=['#a9a59c','#8d8982','#b4b0a6','#76726b'],brick=['#9b5a47','#b0674f','#8a4e3f','#a55f4b'],wood=['#8b6a45','#a88858','#74583a'],rb=['#5b4a42','#6a4a35'];
      const pick=a=>a[Math.floor(r()*a.length)];
      for(let k=0,nk=Math.min(9,2+Math.round(area/5));k<nk;k++){const pt=on(.8);add('box',pt,.7+r()*1.1,.5+r()*.9,.12+r()*.2,pick(conc),{pitch:(r()-.5)*.9,roll:(r()-.5)*.9,dz:-.08})}
      for(let k=0,nk=Math.min(14,4+Math.round(area/2.5));k<nk;k++){const pt=on(.95);add('box',pt,.22+r()*.14,.11+r()*.05,.07+r()*.04,pick(brick),{pitch:(r()-.5)*1.2,roll:(r()-.5)*1.2,dz:-.03})}
      for(let k=0,nk=Math.min(10,3+Math.round(area/4));k<nk;k++){const pt=on(.7);add('box',pt,1.1+r()*1.6,.14+r()*.06,.035+r()*.02,pick(wood),{pitch:.25+r()*.8,roll:(r()-.5)*.5,dz:-.1,kind:'rubble'})}
      for(let k=0,nk=Math.min(5,1+Math.round(area/8));k<nk;k++){const pt=on(.6);add('box',pt,.035,.035,.9+r()*1.2,pick(rb),{pitch:(r()-.5)*1.4,roll:(r()-.5)*1.4,dz:-.15,kind:'rebar'})}
      for(let k=0,nk=Math.min(16,5+Math.round(area/2));k<nk;k++){const a=r()*6.283,q=1.0+r()*.35,pt={x:mx+Math.cos(a)*q*L*.5*ca-Math.sin(a)*q*D*.5*sa,y:my+Math.cos(a)*q*L*.5*sa+Math.sin(a)*q*D*.5*ca,z:z0};add('box',pt,.1+r()*.16,.08+r()*.1,.05+r()*.07,r()<.6?pick(brick):pick(conc),{pitch:r()*.6,roll:r()*.6})}}
    n++}
  return out}
function toParts(pieces){
  return pieces.map(p=>({kind:p.kind,faces:pieceSolid(p).f,colour:p.colour,collide:!!(p.collide||p.ecol)&&!smallDebris(p),points:pieceVerts(p).map(q=>[q[0]*100,q[1]*100,q[2]*100]),...(p.deb?{grp:'Debris'}:{})}));
}

/* ----- optimise for export: take out every face that is hidden inside another solid piece -----
   Pieces overlap a lot (wall corners, walls through slabs, furniture on floors). Each face is clipped against the other convex solids and the part
   inside them is dropped; faces lying in the same plane keep only one copy, and faces pressed against each other are both removed.
   Collision hulls are not touched: they come back as hull-only parts that fbx() writes as UCX meshes but does not render. */
const NO_OCCLUDE=['glass','decal','light','marker','bars','door','ladder','water','beam','pipe'];
function cullHidden(parts){
  const E=.03,n=parts.length;
  const plane=(pts,f)=>{let nx=0,ny=0,nz=0;for(let a=0;a<f.length;a++){const u=pts[f[a]],v=pts[f[(a+1)%f.length]];nx+=(u[1]-v[1])*(u[2]+v[2]);ny+=(u[2]-v[2])*(u[0]+v[0]);nz+=(u[0]-v[0])*(u[1]+v[1])}
    const l=Math.hypot(nx,ny,nz);return l<1e-9?null:[nx/l,ny/l,nz/l]};
  const info=parts.map(p=>{
    const pts=p.points,mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9],c=[0,0,0];
    for(const q of pts)for(let k=0;k<3;k++){if(q[k]<mn[k])mn[k]=q[k];if(q[k]>mx[k])mx[k]=q[k];c[k]+=q[k]/pts.length}
    const planes=[];let convex=true;
    for(const f of p.faces){const N=plane(pts,f);if(!N){planes.push(null);continue}
      let d=N[0]*pts[f[0]][0]+N[1]*pts[f[0]][1]+N[2]*pts[f[0]][2];
      if(N[0]*c[0]+N[1]*c[1]+N[2]*c[2]-d>0){N[0]=-N[0];N[1]=-N[1];N[2]=-N[2];d=-d}
      for(const q of pts)if(N[0]*q[0]+N[1]*q[1]+N[2]*q[2]-d>E){convex=false;break}
      planes.push({N,d})}
    return{mn,mx,planes,occ:convex&&!NO_OCCLUDE.includes(p.kind)&&p.faces.length>3}});
  const near=parts.map(()=>[]);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){if(i===j||!info[j].occ)continue;const a=info[i],b=info[j];
    if(a.mn[0]<=b.mx[0]+E&&a.mx[0]>=b.mn[0]-E&&a.mn[1]<=b.mx[1]+E&&a.mx[1]>=b.mn[1]-E&&a.mn[2]<=b.mx[2]+E&&a.mx[2]>=b.mn[2]-E)near[i].push(j)}
  const split=(poly,N,d)=>{const s=poly.map(q=>N[0]*q[0]+N[1]*q[1]+N[2]*q[2]-d),front=[],back=[];
    for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length],sa=s[k],sb=s[(k+1)%poly.length];
      if(sa>=-E)front.push(a);if(sa<=E)back.push(a);
      if((sa>E&&sb<-E)||(sa<-E&&sb>E)){const t=sa/(sa-sb),m=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];front.push(m);back.push(m)}}
    return[front,back]};
  const area=poly=>{let x=0,y=0,z=0;for(let k=0;k<poly.length;k++){const u=poly[k],v=poly[(k+1)%poly.length];x+=(u[1]-v[1])*(u[2]+v[2]);y+=(u[2]-v[2])*(u[0]+v[0]);z+=(u[0]-v[0])*(u[1]+v[1])}return Math.hypot(x,y,z)/2};
  const outside=(poly,own,i,j)=>{   // the parts of poly that are not inside solid j
    const out=[];let inside=poly;
    for(const pl of info[j].planes){if(!pl||!inside)continue;
      const s=inside.map(q=>pl.N[0]*q[0]+pl.N[1]*q[1]+pl.N[2]*q[2]-pl.d);
      const lo=Math.min(...s),hi=Math.max(...s);
      if(lo>=-E){   // all in front of or on this plane
        if(hi<=E){const same=own[0]*pl.N[0]+own[1]*pl.N[1]+own[2]*pl.N[2]>0;if(same&&i<j){out.push(inside);inside=null}else continue}   // on the plane: same way keeps the lower index, facing each other drops both
        else{out.push(inside);inside=null}
      }else if(hi<=E)continue;
      else{const[fr,bk]=split(inside,pl.N,pl.d);if(fr.length>2)out.push(fr);inside=bk.length>2?bk:null}
    }
    return out.length>1?[poly]:out};   // a face that would break into several pieces is kept whole: fewer triangles matter more than a hidden strip
  let floorZ=1e9;for(const p of parts)for(const v of p.points)if(v[2]<floorZ)floorZ=v[2];
  const render=[],hulls=[];let before=0,after=0;
  const tri=f=>Math.max(1,f.length-2);
  parts.forEach((p,i)=>{
    if(p.collide!==false)hulls.push({...p,hullOnly:true});
    const pts=[],faces=[];
    p.faces.forEach((f,fi)=>{before+=tri(f);const pn=info[i].planes[fi],own=pn&&pn.N;
      if(own&&own[2]<-.99&&f.every(k=>p.points[k][2]<=floorZ+.5))return;   // the underside of the ground floor is never seen
      let polys=[f.map(k=>p.points[k])];
      if(own)for(const j of near[i]){if(!polys.length)break;const next=[];for(const q of polys)for(const r of outside(q,own,i,j))next.push(r);polys=next}
      for(const q of polys){if(q.length<3||area(q)<.05)continue;const base=pts.length;for(const v of q)pts.push(v);faces.push(q.map((_,k)=>base+k));after+=tri(q)}});
    if(faces.length)render.push({points:pts,faces,colour:p.colour,grp:groupPart(p),collide:false})});
  const merged=mergeFlat(render);let afterM=0;for(const p of merged)for(const f of p.faces)afterM+=Math.max(1,f.length-2);
  const all=merged.concat(hulls);all.stats={before,after:afterM};
  return all}
// joins neighbouring flat quads of one colour that lie in the same plane into bigger quads (walls made of many boxes become single sheets)
function mergeFlat(parts){
  const q=v=>Math.round(v*10),pk=p=>q(p[0])+','+q(p[1])+','+q(p[2]),key=(a,b)=>pk(a)+'|'+pk(b);
  const norm=f=>{let x=0,y=0,z=0;for(let k=0;k<f.length;k++){const u=f[k],v=f[(k+1)%f.length];x+=(u[1]-v[1])*(u[2]+v[2]);y+=(u[2]-v[2])*(u[0]+v[0]);z+=(u[0]-v[0])*(u[1]+v[1])}const l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l]};
  const clean=m=>{let out=m.slice(),again=true;while(again&&out.length>3){again=false;for(let i=0;i<out.length;i++){const a=out[(i+out.length-1)%out.length],b=out[i],c=out[(i+1)%out.length],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-b[0],c[1]-b[1],c[2]-b[2]],cr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    if(Math.hypot(...cr)<=1e-3*(Math.hypot(...u)*Math.hypot(...v)||1)){out.splice(i,1);again=true;break}}}return out};
  const groups=new Map(),others=[];
  for(const p of parts)for(const f of p.faces){const poly=f.map(k=>p.points[k]);
    if(poly.length!==4){others.push({colour:p.colour,poly,grp:p.grp});continue}
    const n=norm(poly),d=n[0]*poly[0][0]+n[1]*poly[0][1]+n[2]*poly[0][2],key=`${p.colour}|${p.grp||''}|${n.map(v=>Math.round(v*500)).join(',')}|${Math.round(d*5)}`;
    if(!groups.has(key))groups.set(key,{colour:p.colour,grp:p.grp,list:[]});groups.get(key).list.push(poly)}
  const byColour=new Map(),push=(colour,poly,grp)=>{const bk=colour+'|'+(grp||'');if(!byColour.has(bk))byColour.set(bk,{points:[],faces:[],colour,grp,collide:false,ix:new Map()});const t=byColour.get(bk);t.faces.push(poly.map(v=>{const k=pk(v);let i=t.ix.get(k);if(i===undefined){i=t.points.length;t.points.push(v);t.ix.set(k,i)}return i}))};
  for(const g of groups.values()){let list=g.list,go=list.length>1;
    while(go){go=false;const edge=new Map();list.forEach((f,i)=>{for(let k=0;k<4;k++)edge.set(key2(f[k],f[(k+1)%4]),[i,k])});
      outer:for(let a=0;a<list.length;a++){const A=list[a];for(let k=0;k<4;k++){const hit=edge.get(key2(A[(k+1)%4],A[k]));if(!hit||hit[0]===a)continue;const B=list[hit[0]],j=hit[1];
        const aa=[A[k],A[(k+1)%4],A[(k+2)%4],A[(k+3)%4]],bb=[B[j],B[(j+1)%4],B[(j+2)%4],B[(j+3)%4]],m=clean([aa[1],aa[2],aa[3],aa[0],bb[2],bb[3]]);
        if(m.length!==4)continue;list[a]=m;list.splice(hit[0],1);go=true;break outer}}}
    for(const poly of list)push(g.colour,poly,g.grp)}
  function key2(a,b){return key(a,b)}
  for(const o of others)push(o.colour,o.poly,o.grp);
  return[...byColour.values()].map(({ix,...rest})=>rest)}

const OPTSTAT={b:0,a:0};
function exportParts(pieces,on){const base=toParts(pieces);if(!(on&&base.length>1))return base;const r=cullHidden(base);OPTSTAT.b+=r.stats.before;OPTSTAT.a+=r.stats.after;return r}


/* ----- modular kit: the building's own parts, one mesh each, so you can assemble variants in the engine ----- */
function makeKit(P,seed){
  const S=resolve(P.style,P),w=S.win,H=S.storey,t=.3,bay=Math.round(w.gap*10)/10,out=[],L=P.style.replace(/^./,c=>c.toUpperCase());
  const item=(name,fn,info={})=>{const pieces=[],put=(shape,x,y,z,len,depth,height,colour,o={})=>pieces.push({shape,x,y,z,len,depth,height,yaw:o.yaw||0,colour,collide:o.collide===true,kind:o.kind||''});fn(put);
    out.push({name:`KIT_${L}_${name}`,pieces,info:{style:P.style,shape:'kit',floors:1,width:info.w||bay,depth:info.d||t,height:info.h||H,volumes:1,pieces:pieces.length,colour:S.walls[0]}})};
  const wall=S.walls[0],roof=S.roofs[0],gl=S.glass,fr=S.trim;
  const frame=(put,x,z)=>{const o=w.w/2+.05;if(!P.noGlass)put('box',x,.13,z-.06,w.w+.2,.12,w.h+.12,fr);else{put('box',x,.13,z-.06,w.w+.2,.12,.08,fr);put('box',x,.13,z+w.h-.02,w.w+.2,.12,.08,fr);put('box',x-o,.13,z-.06,.1,.12,w.h+.12,fr);put('box',x+o,.13,z-.06,.1,.12,w.h+.12,fr);}put('box',x,.1,z,w.w,.14,w.h,gl,{kind:'glass'});put('box',x,.2,z-.12,w.w+.4,.3,.1,fr)};
  // a wall panel, front face on +y, with an optional opening
  const panel=(put,op)=>{const x0=-bay/2,x1=bay/2;
    if(!op){put('box',0,0,0,bay,t,H,wall,{collide:true});return}
    const a=-op.w/2,b=op.w/2;put('box',(x0+a)/2,0,0,a-x0,t,H,wall,{collide:true});put('box',(b+x1)/2,0,0,x1-b,t,H,wall,{collide:true});
    if(op.z0>.02)put('box',0,0,0,op.w,t,op.z0,wall,{collide:true});put('box',0,0,op.z1,op.w,t,H-op.z1,wall,{collide:true})};
  item('Wall_Plain',put=>panel(put,null));
  item('Wall_Window',put=>{panel(put,{w:w.w,z0:w.sill,z1:w.sill+w.h});frame(put,0,w.sill)});
  item('Wall_Door',put=>{panel(put,{w:S.door[0],z0:0,z1:S.door[1]});put('box',0,0,0,S.door[0],.2,S.door[1],'#3a2c20');put('box',0,.15,S.door[1],S.door[0]+.5,.3,.18,fr)});
  item('Wall_WindowBalcony',put=>{panel(put,{w:w.w,z0:w.sill,z1:w.sill+w.h});frame(put,0,w.sill);const bw=w.w+.9,bd=1.15;put('box',0,bd/2+.15,0,bw,bd,.16,fr);put('box',0,bd+.15,.14,bw,.06,1,'#55585d');for(const s of[-1,1])put('box',s*(bw/2-.03),bd/2+.15,.14,.06,bd,1,'#55585d')},{h:H+1});
  item('Wall_CornerOuter',put=>{put('box',0,0,0,bay,t,H,wall,{collide:true});put('box',-bay/2+t/2,-bay/2+t/2,0,t,bay-t,H,wall,{collide:true})},{w:bay,d:bay});
  item('Plinth',put=>put('box',0,0,0,bay,t+.14,.55,fr));
  item('Cornice',put=>put('box',0,0,0,bay,t+.5,.4,fr));
  item('Floor_Slab',put=>put('box',0,0,0,bay,bay,.2,'#8f8a7d',{collide:true}),{w:bay,d:bay,h:.2});
  item('Wall_Interior',put=>put('box',0,0,0,bay,.15,H,'#c9c3b2',{collide:true}),{d:.15});
  item('Stair_Flight',put=>{const n=Math.ceil(H/.19),run=.28;for(let k=0;k<n;k++)put('box',(k+.5)*run-n*run/2,0,0,run,1.1,(k+1)*H/n,'#8f8a7d',{collide:true})},{w:Math.ceil(H/.19)*.28,d:1.1});
  item('Door_Steps',put=>{for(let k=0;k<3;k++)put('box',0,.25+k*.3,0,S.door[0]+.8,.32,.4-k*.13,'#a8a69f',{collide:true})},{w:S.door[0]+.8,d:1,h:.4});
  const sty=S.roof;
  if(sty==='flat'){item('Roof_Slab',put=>{put('box',0,0,0,bay,bay,.25,S.roofs[0],{collide:true})},{w:bay,d:bay,h:.25});item('Parapet',put=>put('box',0,0,0,bay,.22,S.parapet||.6,fr),{h:S.parapet||.6})}
  else{const run=8,rise=Math.min(5.5,run*.36),sh=sty==='mono'?'mono':'gable';
    item('Roof_Section',put=>put(sh,0,0,0,bay,run,rise,roof,{collide:true,yaw:0}),{w:bay,d:run,h:rise});
    item('Roof_Hip_Corner',put=>put('pyr',0,0,0,run,run,rise,roof,{collide:true}),{w:run,d:run,h:rise});
    item('Roof_Gable_End',put=>put('gable',0,0,0,run,bay,rise,roof,{collide:true,yaw:Math.PI/2}),{w:bay,d:run,h:rise})}
  if(S.chimney)item('Chimney',put=>put('box',0,0,0,.8,.8,3,'#7d5043'),{w:.8,d:.8,h:3});
  // one assembled example so the parts have something to be compared with
  const ex=makeBuilding({...P,count:1},seed);out.push({...ex,name:`KIT_${L}_Assembled_Example`});
  return out;
}

/* ----- a street: the pack's buildings in two rows facing a road ----- */
function layoutStreet(items,seed,roadW=9){
  const r=rngm(seed*7+3),rows=[[],[]],cursor=[0,0],out=[],place=[],pad=2.5;
  items.forEach((it,i)=>{rows[i%2].push(it)});
  const maxD=Math.max(...items.map(it=>it.info.depth),8);
  rows.forEach((row,ri)=>{for(const it of row){const wd=it.info.width,gap=1.5+r()*3.5,x=cursor[ri]+wd/2,
      yoff=roadW/2+pad+it.info.depth/2,Y=ri===0?-yoff:yoff,rot=ri===0?0:Math.PI,cs=Math.cos(rot),sn=Math.sin(rot);cursor[ri]+=wd+gap;
    place.push({it,x,y:Y,rot,ri});
    for(const p of it.pieces){const px=p.x*cs-p.y*sn,py=p.x*sn+p.y*cs;out.push({...p,x:x+px,y:Y+py,yaw:p.yaw+rot})}}});
  // centre the street on the origin and lay the road and pavements
  const len=Math.max(cursor[0],cursor[1])+4,mid=len/2-2;for(const p of out)p.x-=mid;for(const q of place)q.x-=mid;
  const add=(shape,x,y,z,l,dp,h,c,o={})=>out.push({shape,x,y,z,len:l,depth:dp,height:h,yaw:0,colour:c,collide:o.collide!==false,kind:'street'});
  add('box',0,0,-.15,len+6,roadW,.15,'#3b3d40');
  for(const s of[-1,1]){add('box',0,s*(roadW/2+pad/2),-.15,len+6,pad,.3,'#a7a69f');add('box',0,s*(roadW/2+.1),-.15,len+6,.2,.4,'#8f8e87')}
  for(let x=-len/2;x<len/2;x+=6)add('box',x,0,0,2.5,.2,.01,'#d9d6c8',{collide:false});
  const info={style:'street',shape:'street',floors:0,width:+(len+6).toFixed(1),depth:+(roadW+2*(pad+maxD)).toFixed(1),height:+Math.max(...items.map(it=>it.info.height)).toFixed(1),volumes:items.length,pieces:out.length,colour:'#3b3d40'};
  return{pieces:out,info,place:place.map(q=>({name:q.it.name,x:q.x,y:q.y,rot:Math.round(q.rot*180/Math.PI)}))};
}

/* ----- compiled export: a few key meshes instead of hundreds of pieces -----
   Render faces are grouped by what they are (shell, floors, roof, glass, details, props), each group one mesh with a material per colour.
   Collision boxes that touch and line up are merged into bigger boxes, and each hull is named after the mesh it belongs to. */
const MESH_GROUPS=[['Shell',['wall','col']],['Floors',['slab','stair','hatch','street']],['Roof',['roof']],['Glass',['glass']],['Details',['trim','rail','beam','pipe','bars','door','ladder','decal','']]];
const groupOf=k=>{for(const [n,l] of MESH_GROUPS)if(l.includes(k||''))return n;return 'Props'};
// most structural pieces carry no kind, so the box that holds them decides: tall = shell, flat and wide = floor, the rest = details
function groupPart(p){if(p.grp)return p.grp;if(p.kind)return groupOf(p.kind);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const q of p.points)for(let i=0;i<3;i++){if(q[i]<lo[i])lo[i]=q[i];if(q[i]>hi[i])hi[i]=q[i]}
  const dx=hi[0]-lo[0],dy=hi[1]-lo[1],dz=hi[2]-lo[2];if(dz<=45&&Math.max(dx,dy)>=120)return 'Floors';if(dz>=140&&Math.min(dx,dy)<=100&&Math.max(dx,dy)>=60)return 'Shell';if(dz>=140&&Math.min(dx,dy)>100)return 'Shell';return 'Details'}
function mergeBoxes(parts){
  const box=[],other=[];
  for(const p of parts){const P=p.points;let ok=P.length===8;let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
    if(ok){for(const q of P)for(let i=0;i<3;i++){if(q[i]<lo[i])lo[i]=q[i];if(q[i]>hi[i])hi[i]=q[i]}
      for(const q of P)for(let i=0;i<3;i++)if(Math.abs(q[i]-lo[i])>.6&&Math.abs(q[i]-hi[i])>.6)ok=false}
    if(ok)box.push({p,lo,hi,g:groupPart(p)});else other.push(p)}
  // each straight stair flight becomes one sloped slab: smooth to walk up in the engine and one hull instead of a dozen
  const ramps=[];{const st=box.filter(x=>x.p.kind==='stair'),used=new Set();
    for(const a of[0,1]){const o=1-a,M=new Map();for(const x of st){if(used.has(x))continue;const k=Math.round(x.lo[o]/2)+'|'+Math.round(x.hi[o]/2);let l=M.get(k);if(!l)M.set(k,l=[]);l.push(x)}
      for(const l of M.values()){l.sort((m,n)=>m.lo[a]-n.lo[a]);let ch=[];
        const flush=()=>{if(ch.length>=3){const n=ch.length,t0=ch[0].hi[2],t1=ch[n-1].hi[2],r=(t1-t0)/(n-1),A0=ch[0].lo[a],A1=ch[n-1].hi[a];
            const top0=r>0?t0-r:t0,top1=r>0?t1:t1+r,lo=[0,0,0],hi=[0,0,0];lo[o]=Math.min(...ch.map(c=>c.lo[o]));hi[o]=Math.max(...ch.map(c=>c.hi[o]));lo[a]=A0;hi[a]=A1;
            const P=ch[0].p.points,pl=[0,1,2].map(i=>Math.min(...P.map(q=>q[i]))),q=P.map(pt=>{const out=[0,0,0],sA=Math.abs(pt[a]-pl[a])<.6?0:1,sO=Math.abs(pt[o]-pl[o])<.6?0:1,up=Math.abs(pt[2]-pl[2])>=.6,tz=sA?top1:top0;
              out[a]=sA?A1:A0;out[o]=sO?hi[o]:lo[o];out[2]=up?tz:tz-45;return out});
            ramps.push({kind:'stair',faces:ch[0].p.faces,colour:ch[0].p.colour,collide:true,points:q,group:ch[0].g,hullOnly:true});for(const c of ch)used.add(c)}ch=[]};
        // link each step to the one right after it along the run (steps of other floors stack at the same place, so match by height too)
        const nxt=new Map(),hasPrev=new Set();for(const x of l)for(const y of l){if(y===x||hasPrev.has(y)||nxt.has(x))continue;const dz=y.hi[2]-x.hi[2];if(Math.abs(y.lo[a]-x.hi[a])<=2&&Math.abs(dz)>=8&&Math.abs(dz)<=30){nxt.set(x,y);hasPrev.add(y)}}
        for(const x of l){if(hasPrev.has(x))continue;ch=[x];let c=x;while(nxt.has(c)){const y=nxt.get(c),dz=y.hi[2]-c.hi[2],d0=ch.length>1?ch[1].hi[2]-ch[0].hi[2]:dz;if(Math.abs(dz-d0)>3){flush();ch=[y]}else ch.push(y);c=y}flush()}}}
    for(let i=box.length-1;i>=0;i--)if(used.has(box[i]))box.splice(i,1)}
  const R=v=>Math.round(v/1.5);
  for(let pass=0;pass<3;pass++){let changed=false;
    for(let a=0;a<3;a++){const b=(a+1)%3,c=(a+2)%3,M=new Map();
      for(const x of box){const k=x.g+'|'+R(x.lo[b])+'|'+R(x.hi[b])+'|'+R(x.lo[c])+'|'+R(x.hi[c]);let l=M.get(k);if(!l)M.set(k,l=[]);l.push(x)}
      const out=[];
      for(const l of M.values()){l.sort((m,n)=>m.lo[a]-n.lo[a]);let cur=null;
        for(const x of l){if(cur&&x.lo[a]<=cur.hi[a]+1){if(x.hi[a]>cur.hi[a])cur.hi[a]=x.hi[a];cur.n=(cur.n||1)+1;changed=true}else{cur=x;out.push(x)}}}
      box.length=0;for(const q of out)box.push(q)}
    if(!changed)break}
  const res=box.map(x=>{const q=x.p.points.map(pt=>pt.map((v,i)=>Math.abs(v-x.p.points.reduce((m,t)=>Math.min(m,t[i]),1e9))<.6?x.lo[i]:x.hi[i]));return{kind:x.p.kind,faces:x.p.faces,colour:x.p.colour,collide:true,points:q,group:x.g,hullOnly:true}});
  for(const p of other)res.push({...p,group:groupPart(p),hullOnly:true});
  for(const r of ramps)res.push(r);
  return res}
/* ----- fewer materials: colours close to each other become one, the most-used colour of the group wins -----
   Every colour is a material in the engine and every material on a mesh is a draw call. Damage shading, brick courses and
   weathering make dozens of near-identical colours; merging them leaves a handful, and one map for the whole pack means every
   building in it reuses the same materials. Glass keeps its own colours. tol: largest colour distance merged (0-255 scale);
   cap: at most this many colours (0 = no limit), merging the least used into their nearest. */
const MATMODES={three:[40,3],all:[0,0],close:[12,0],few:[22,16],fewest:[34,8]};
function paletteMap(lists,mode){const M=MATMODES[mode]||MATMODES.close,tol=M[0],cap=M[1],map=new Map();if(!tol&&!cap)return null;
  const hex=c=>typeof c==='string'&&/^#[0-9a-fA-F]{6}$/.test(c),v3=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),dist=(a,b)=>{const r=(a[0]+b[0])/2,dr=a[0]-b[0],dg=a[1]-b[1],db=a[2]-b[2];return Math.sqrt((2+r/256)*dr*dr+4*dg*dg+(2+(255-r)/256)*db*db)/3};
  for(const glass of[false,true]){const use=new Map();
    for(const ps of lists)for(const q of ps){if(q.hide||!hex(q.colour)||(q.kind==='glass')!==glass)continue;const a=q.len*q.depth+q.len*q.height+q.depth*q.height||.01;use.set(q.colour,(use.get(q.colour)||0)+a)}
    const reps=[],own=new Map();
    for(const [c,a] of [...use.entries()].sort((x,y)=>y[1]-x[1])){const v=v3(c);let best=null,bd=1e9;for(const r of reps){const d=dist(v,r.v);if(d<bd){bd=d;best=r}}
      if(best&&bd<=tol){own.set(c,best);best.a+=a}else{const r={c,v,a};reps.push(r);own.set(c,r)}}
    // over the cap: the least-used colour joins its nearest neighbour, again and again
    const lim=cap===3?(glass?1:2):glass?Math.max(2,Math.round(cap/4)):cap;   // 3 in all: two for the building, one for glass
    while(lim&&reps.length>lim){reps.sort((x,y)=>x.a-y.a);const r=reps.shift();let best=reps[0],bd=1e9;for(const o of reps){const d=dist(r.v,o.v);if(d<bd){bd=d;best=o}}best.a+=r.a;r.to=best}
    for(const [c,r] of own){let x=r;while(x.to)x=x.to;map.set((glass?'g':'')+c,x.c)}}
  return map}
// the pieces with merged colours (the originals are not changed)
function palApply(pieces,map){if(!map)return pieces;return pieces.map(q=>{const c=map.get((q.kind==='glass'?'g':'')+q.colour);return c&&c!==q.colour?{...q,colour:c}:q})}
// loose debris: bricks, shards and bars need no collision of their own in the engine. DEBCOL is the smallest loose piece (m³)
// that keeps one: by default only big lumps you could stand on or hide behind
const DEBCOLS={big:.12,all:.04,none:1e9};let DEBCOL=DEBCOLS.big;
const smallDebris=p=>{if(p.kind==='rubble'&&!p.mesh||p.kind==='rebar'||p.kind==='stud')return true;if(!(p.deb||p.mesh))return false;return p.len*p.depth*p.height<(p.deb?DEBCOL:.04)};
// what gets collision in the engine: no markers or lights, and furniture only when it is big enough to stand on or hide behind
const colBig=p=>{if(p.kind!=='furniture'&&p.kind!=='prop')return true;const P=p.points;let v=1;for(let i=0;i<3;i++){let a=1e9,b=-1e9;for(const q of P){if(q[i]<a)a=q[i];if(q[i]>b)b=q[i]}v*=(b-a)/100}return v>=.25};
const colKeep=p=>p.collide!==false&&p.kind!=='marker'&&p.kind!=='light'&&colBig(p);
/* ----- game export: one mesh to look at and one light mesh for collision -----
   The collision mesh is made of the same solids the building is made of (walls with their real door and window gaps, floors,
   roofs, a ramp per stair flight, big rubble and furniture), boxes that line up merged into bigger ones. Unreal uses it as the
   building's Complex Collision Mesh with "Use Complex Collision As Simple", so movement and traces follow the true shape
   (no convex hulls that fill in gaps) without ever touching the detailed render triangles. */
function collisionParts(pieces){return mergeBoxes(toParts(pieces).filter(colKeep)).map(h=>({points:h.points,faces:h.faces,colour:'#ff00ff',collide:false,kind:h.kind}))}
/* ----- collision check: rays across the building, compared on the visible pieces and on the collision mesh -----
   ghost: the collision is hit more than 10 cm before anything visible (you would be caught on nothing);
   hole: a wall, floor, roof or column is hit but the collision is not (you would walk or shoot through it).
   Stairs are left out of the ghost count: their collision is a smooth ramp over the step edges on purpose. */
function collisionCheck(pieces){
  const vis=toParts(pieces.filter(p=>!p.hide&&!p.swap)).filter(p=>p.kind!=='marker'&&p.kind!=='light');
  const col=collisionParts(pieces.filter(p=>!p.hide&&!p.swap));
  const tris=list=>{const T=[];for(const p of list)for(const f of p.faces)for(let k=1;k+1<f.length;k++)T.push([p.points[f[0]],p.points[f[k]],p.points[f[k+1]],p.kind||'']);return T};
  const TV=tris(vis),TC=tris(col);
  let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const t of TV)for(let i=0;i<3;i++)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],t[i][k]);hi[k]=Math.max(hi[k],t[i][k])}
  const hit=(T,o,d)=>{let best=1e9,kind='';for(const t of T){const[a,b,c]=t,e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],p=[d[1]*e2[2]-d[2]*e2[1],d[2]*e2[0]-d[0]*e2[2],d[0]*e2[1]-d[1]*e2[0]],det=e1[0]*p[0]+e1[1]*p[1]+e1[2]*p[2];if(Math.abs(det)<1e-9)continue;const inv=1/det,s=[o[0]-a[0],o[1]-a[1],o[2]-a[2]],u=(s[0]*p[0]+s[1]*p[1]+s[2]*p[2])*inv;if(u<-1e-6||u>1+1e-6)continue;const q=[s[1]*e1[2]-s[2]*e1[1],s[2]*e1[0]-s[0]*e1[2],s[0]*e1[1]-s[1]*e1[0]],v=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])*inv;if(v<-1e-6||u+v>1+1e-6)continue;const t2=(e2[0]*q[0]+e2[1]*q[1]+e2[2]*q[2])*inv;if(t2>0&&t2<best){best=t2;kind=t[3]}}return[best,kind]};
  let rays=0,ghost=0,hole=0;const gEx=[],hEx=[];const step=50;   // cm between rays
  const STRUCT=['wall','slab','roof','col'];
  for(const ax of[0,1])for(const dir of[1,-1])for(let z=lo[2]+30;z<hi[2];z+=step)for(let w=lo[1-ax]+10;w<hi[1-ax];w+=step){
    const o=[0,0,z];o[ax]=dir>0?lo[ax]-100:hi[ax]+100;o[1-ax]=w;const d=[0,0,0];d[ax]=dir;
    const[tv,kv]=hit(TV,o,d),[tc,kc]=hit(TC,o,d);rays++;
    if(tc<1e9&&tc<tv-10&&kc!=='stair'){ghost++;if(gEx.length<6)gEx.push({o:o.map(Math.round),tc:Math.round(tc),tv:tv<1e9?Math.round(tv):null,kc,kv})}
    if(tv<1e9&&STRUCT.includes(kv)&&!(tc<=tv+15)){hole++;if(hEx.length<6)hEx.push({o:o.map(Math.round),tv:Math.round(tv),tc:tc<1e9?Math.round(tc):null,kv})}}
  return{rays,ghost,hole,visTris:TV.length,colTris:TC.length,gEx,hEx}}
function compileExport(pieces,on){
  const base=toParts(pieces),render=(on&&base.length>1?cullHidden(base):base).filter(p=>!p.hullOnly&&p.kind!=='marker'&&p.kind!=='light');
  const by={};for(const p of render)(by[groupPart(p)]||(by[groupPart(p)]=[])).push(p);
  const order=[...MESH_GROUPS.map(g=>g[0]),'Props','Debris'],groups=order.filter(n=>by[n]&&by[n].length).map(n=>({label:n,parts:by[n]}));
  const hulls=mergeBoxes(base.filter(colKeep));
  const names=new Set(groups.map(g=>g.label));for(const h of hulls)if(!names.has(h.group))h.group=groups[0]?groups[0].label:'Shell';
  compileExport.stat={meshes:groups.length,hullsBefore:base.filter(p=>p.collide!==false).length,hullsAfter:hulls.length};
  return{parts:render,opts:{groups,hulls}}}
