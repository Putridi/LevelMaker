/* ===== Building Maker: procedural block-out buildings =====
   A building is a list of pieces {shape,x,y,z,len,depth,height,yaw,colour,collide}, in metres, centred on the
   footprint with the floor at z=0 and the door side at +y (the same convention as the map editor's buildings). */
const rngm=seed=>{let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}};
const pick=(r,list)=>list[Math.floor(r()*list.length)%list.length];
const between=(r,a,b)=>a+(b-a)*r();
const weighted=(r,table)=>{const e=Object.entries(table),t=e.reduce((n,x)=>n+x[1],0);let k=r()*t;for(const[name,w]of e)if((k-=w)<=0)return name;return e[0][0]};

// extra solids on top of the map editor's: hipped roof, pyramid, mono-pitch roof
function solidM(shape){
  const A=[-.5,0,-.5],B=[.5,0,-.5],C=[.5,0,.5],D=[-.5,0,.5];
  if(shape==='hip')return{v:[A,B,C,D,[-.22,1,0],[.22,1,0]],f:[[3,2,5,4],[1,0,4,5],[2,1,5],[0,3,4],[0,1,2,3]]};
  if(shape==='pyr')return{v:[A,B,C,D,[0,1,0]],f:[[3,2,4],[1,0,4],[2,1,4],[0,3,4],[0,1,2,3]]};
  if(shape==='mono')return{v:[A,B,C,D,[-.5,1,-.5],[.5,1,-.5]],f:[[3,2,5,4],[1,0,4,5],[2,1,5],[0,3,4],[0,1,2,3]]};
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
const SHAPES=['any','rect','L','U','T','court','stepped'];
const resolve=(style,P)=>{const S=STYLES[style];if(style==='american'&&P.downtown)return{...S,...S.tower,trim:S.trim,glass:S.glass,door:[1.8,2.6]};return S};

/* ----- one building ----- */
function makeBuilding(P,seed){
  const r=rngm(seed),S=resolve(P.style,P),pieces=[];
  const put=(shape,x,y,z,len,depth,height,colour,o={})=>{pieces.push({shape,x,y,z,len,depth,height,yaw:o.yaw||0,colour,collide:o.collide===true});};
  const lo=Math.min(P.floors[0],P.floors[1]),hi=Math.max(P.floors[0],P.floors[1]);
  const floors=lo+Math.floor(r()*(hi-lo+1)),storey=S.storey*between(r,.96,1.04);
  const W=between(r,Math.min(...P.width),Math.max(...P.width)),D=between(r,Math.min(...P.depth),Math.max(...P.depth));
  const wall=pick(r,S.walls),roofColour=pick(r,S.roofs);
  const stairKind=P.stairs==='auto'||!P.stairs?S.stairs:P.stairs;
  const shape=P.shape==='any'?weighted(r,S.shapes):P.shape;
  // volumes: {x,y,w,d,z0,floors}
  const vols=[];
  if(shape==='L'){const d1=D*.55,w2=W*.42,d2=D*.7;vols.push({x:0,y:0,w:W,d:d1,z0:0,floors},{x:-W/2+w2/2,y:-(d1/2+d2/2)+.02,w:w2,d:d2,z0:0,floors:Math.max(1,floors-(r()<.4?1:0))})}
  else if(shape==='U'){const d1=D*.45,aw=W*.28,ad=D*.65;vols.push({x:0,y:-D/2+d1/2,w:W,d:d1,z0:0,floors});for(const s of[-1,1])vols.push({x:s*(W/2-aw/2),y:-D/2+d1+ad/2-.02,w:aw,d:ad,z0:0,floors:Math.max(1,floors-(r()<.3?1:0))})}
  else if(shape==='T'){const d1=D*.5,sw=W*.34,sd=D*.6;vols.push({x:0,y:-D/2+d1/2,w:W,d:d1,z0:0,floors},{x:0,y:-D/2+d1+sd/2-.02,w:sw,d:sd,z0:0,floors:Math.max(1,floors-(r()<.5?1:0))})}
  else if(shape==='court'){const t=Math.min(W,D)*.3;vols.push({x:0,y:-(D/2-t/2),w:W,d:t,z0:0,floors},{x:0,y:D/2-t/2,w:W,d:t,z0:0,floors},{x:-(W/2-t/2),y:0,w:t,d:D-2*t+.04,z0:0,floors},{x:W/2-t/2,y:0,w:t,d:D-2*t+.04,z0:0,floors})}
  else if(shape==='stepped'&&floors>=3){const f1=Math.ceil(floors*.55),f2=Math.max(1,Math.ceil((floors-f1)*.65)),f3=floors-f1-f2;vols.push({x:0,y:0,w:W,d:D,z0:0,floors:f1},{x:0,y:-D*.06,w:W*.72,d:D*.7,z0:f1*storey,floors:f2});if(f3>0)vols.push({x:0,y:-D*.1,w:W*.45,d:D*.45,z0:(f1+f2)*storey,floors:f3})}
  else vols.push({x:0,y:0,w:W,d:D,z0:0,floors});
  // centre the whole footprint
  const minX=Math.min(...vols.map(v=>v.x-v.w/2)),maxX=Math.max(...vols.map(v=>v.x+v.w/2)),minY=Math.min(...vols.map(v=>v.y-v.d/2)),maxY=Math.max(...vols.map(v=>v.y+v.d/2));
  const cx=(minX+maxX)/2,cy=(minY+maxY)/2;for(const v of vols){v.x-=cx;v.y-=cy;v.top=v.z0+v.floors*storey}
  const inside=(x,y,z,self)=>vols.some(o=>o!==self&&Math.abs(x-o.x)<o.w/2&&Math.abs(y-o.y)<o.d/2&&z>o.z0&&z<o.top);
  const maxTop=Math.max(...vols.map(v=>v.top));

  // walls and plinth
  vols.forEach((v,i)=>{put('box',v.x,v.y,v.z0,v.w,v.d,v.top-v.z0,wall,{collide:true});
    if(v.z0===0&&P.detail>=2)put('box',v.x,v.y,0,v.w+.14,v.d+.14,.55,S.trim,{collide:false})});

  // roofs
  const style=P.roof==='auto'?S.roof:P.roof,oh=S.overhang||.4;
  for(const v of vols){
    const top=v.top,ridgeAlongX=v.w>=v.d,L=ridgeAlongX?v.w:v.d,Sd=ridgeAlongX?v.d:v.w,yaw=ridgeAlongX?0:Math.PI/2;
    if(style==='flat'){put('box',v.x,v.y,top,v.w+.2,v.d+.2,.25,roofColour,{collide:true});
      const pa=S.parapet||.6;for(const s of[-1,1]){put('box',v.x,v.y+s*(v.d/2),top+.25,v.w+.2,.22,pa,S.trim);put('box',v.x+s*(v.w/2),v.y,top+.25,.22,v.d-.1,pa,S.trim)}}
    else if(style==='gable'||style==='irimoya'&&false){const rise=Math.min(5.5,Sd*(P.style==='european'?.5:.36));put('gable',v.x,v.y,top,L+oh*2,Sd+oh*2,rise,roofColour,{collide:true,yaw})}
    else if(style==='hip'){const rise=Math.min(4.5,Sd*.3);put(Math.abs(L-Sd)<1.5?'pyr':'hip',v.x,v.y,top,L+oh*2,Sd+oh*2,rise,roofColour,{collide:true,yaw})}
    else if(style==='mono'){put('mono',v.x,v.y,top,v.w+oh*2,v.d+oh*2,Math.min(1.6,v.d*.18),roofColour,{collide:true,yaw:Math.PI})}
    else if(style==='irimoya'){put('hip',v.x,v.y,top+.2,L+oh*2,Sd+oh*2,Math.min(2.2,Sd*.25),roofColour,{collide:true,yaw});put('hip',v.x,v.y,top+.2+Math.min(2.2,Sd*.25)*.55,L*.5,Sd*.5,Math.min(1.6,Sd*.2),roofColour,{collide:false,yaw});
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
  const dw=S.door[0],dh=S.door[1];const formal=['italian','european','american','soviet'].includes(P.style);let doorX=formal?0:Math.round((r()-.5)*(front.w*.3));
  put('box',doorX,fy,.0,dw,.2,dh,'#3a2c20');
  if(P.detail>=2)put('box',doorX,fy,dh,dw+.5,.3,.18,S.trim);
  const porch=S.porch&&!P.downtown?S.porch:null;
  if(porch==='porch'){const pw=dw+2.8,pd=1.9;put('box',doorX,fy+pd/2,0,pw,pd,.3,'#9c9a93',{collide:true});put('box',doorX,fy+pd/2,2.6,pw+.4,pd+.2,.18,S.trim);
    for(const s of[-1,1])put('box',doorX+s*(pw/2-.2),fy+pd-.2,.3,.22,.22,2.3,S.trim);put('gable',doorX,fy+pd/2,2.78,pw+.5,pd+.5,.9,roofColour);
    for(let k=0;k<3;k++)put('box',doorX,fy+pd+.15+k*.3,0,dw+.6,.3,.38-k*.13,'#a8a69f',{collide:true})}
  else if(porch==='veranda'){put('box',front.x,fy+.7,0,front.w+.4,1.4,.55,'#8b6b4a',{collide:true});for(let k=-2;k<=2;k++)put('box',front.x+k*(front.w/4.4),fy+1.3,.55,.18,.18,storey-.7,S.trim);
    for(let k=0;k<2;k++)put('box',doorX,fy+1.55+k*.28,0,dw+1,.28,.3-k*.12,'#a8a69f',{collide:true})}
  else if(stairKind==='stoop'){for(let k=0;k<3;k++)put('box',doorX,fy+.2+k*.3,0,dw+.8,.32,.4-k*.13,'#a8a69f',{collide:true})}
  else for(let k=0;k<2;k++)put('box',doorX,fy+.25+k*.3,0,dw+.8,.32,.36-k*.17,'#8f8a7d',{collide:true});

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
      else{put('box',v.x+sidePick*(v.w/2),ly,storey,.2,1.1,2.1,'#3a2c20');put('box',wx,ly-.6,H-.15+.15,1.1,.06,.9,'#55585d')}}}
  if(stairKind==='fire'||P.downtown&&stairKind!=='none'&&P.stairs==='auto'){
    const v=vols[0],wx=v.x+v.w/2+.9;for(let k=0;k<Math.min(v.floors,6);k++){const z=k*storey;put('box',wx,v.y,z+storey-.1,1.6,2.2,.1,'#3d3f42',{collide:true});
      put('box',wx,v.y+1.05,z+storey,1.6,.06,1,'#3d3f42');put('box',wx+.75,v.y,z+storey,.06,2.2,1,'#3d3f42');
      if(k<v.floors-1)flight(wx-.3,v.y+1.1+(k%2?0:-2.2),0,k%2?-1:1,.8,storey,'#3d3f42',false,z+storey)}}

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
          if(v===front&&side===0&&f===0&&Math.abs(px-doorX)<dw/2+win.w/2+.4)continue;
          const gx=px+nx*.07,gy=py+ny*.07,bal=f>0&&side<2&&S.balcony!=='none'&&balCol.has(i);
          if(bal)balcony(px,py,nx,ny,z-win.sill,yaw,horiz);
          window_(gx,gy,z,yaw,nx,ny,f);
        }}
    }
  }
  function window_(x,y,z,yaw,nx,ny,f){
    const ww=win.w,wh=win.h,look=win.look,gl=S.glass,fr=S.trim;
    if(P.detail<2){put('box',x,y,z,ww,.14,wh,gl,{yaw});return}
    put('box',x,y,z-.06,ww+.2,.12,wh+.12,fr,{yaw});put('box',x+nx*.03,y+ny*.03,z,ww,.14,wh,gl,{yaw});
    put('box',x+nx*.12,y+ny*.12,z-.12,ww+.4,.3,.1,fr,{yaw});
    if(P.detail>=3){
      if(look==='shoji'||look==='wide'){const k=look==='shoji'?3:1;for(let m=1;m<=k;m++){const o=(m/(k+1)-.5)*ww;put('box',x+(yaw?0:o)+nx*.1,y+(yaw?o:0)+ny*.1,z,yaw?.14:.05,yaw?.05:.14,wh,fr,{yaw:0})}}
      if(S.shutters&&look!=='slit'){for(const s of[-1,1]){const o=s*(ww/2+ww*.27);put('box',x+(yaw?0:o)+nx*.06,y+(yaw?o:0)+ny*.06,z,yaw?.1:ww*.5,yaw?ww*.5:.1,wh,S.shutters,{yaw:0})}}
      if(look==='tall'||look==='arch')put('box',x+nx*.1,y+ny*.1,z+wh,ww+.5,.26,.2,fr,{yaw});
    }
  }
  function balcony(px,py,nx,ny,zFloor,yaw,horiz){
    const bw=win.w+.9,bd=S.balcony==='loggia'?1.4:1.15,cx=px+nx*(bd/2+.02),cy=py+ny*(bd/2+.02),h=S.balcony==='wood'?.9:1;
    put('box',cx,cy,zFloor-.02,bw,bd,.16,S.balcony==='wood'?'#7b5e3e':S.trim,{yaw:horiz?0:Math.PI/2});
    if(P.detail<2)return;
    const col=S.balcony==='iron'?'#55585d':S.balcony==='wood'?'#7b5e3e':S.trim;
    const frontEdge=[px+nx*(bd+.02),py+ny*(bd+.02)];
    put('box',frontEdge[0],frontEdge[1],zFloor+.14,horiz?bw:.06,horiz?.06:bw,h,col,{});
    for(const s of[-1,1]){const sx=cx+(horiz?s*(bw/2-.03):0),sy=cy+(horiz?0:s*(bw/2-.03));put('box',sx,sy,zFloor+.14,horiz?.06:bd,horiz?bd:.06,h,col,{})}
  }
  // regional character: the details that make each place read as itself (from reference on each region's houses)
  if(P.detail>=2){
    const K=P.style,dark=(c,k)=>{const q=rgb(c);return'#'+q.map(v=>Math.round(v*k).toString(16).padStart(2,'0')).join('')};
    const tops=vols.filter(v=>v.top>=maxTop-.01);
    if(K==='italian'||K==='european'){
      // string course between floors; Italian houses also get a deep eaves cornice and stone quoins at the corners
      for(const v of vols)for(let f=1;f<v.floors;f++)put('box',v.x,v.y,v.z0+f*storey-.12,v.w+.12,v.d+.12,.24,S.trim);
      if(K==='italian')for(const v of vols){put('box',v.x,v.y,v.top-.4,v.w+.5,v.d+.5,.4,S.trim);
        if(P.detail>=3)for(const sx of[-1,1])for(const sy of[-1,1])for(let k=0;k*.6<v.top-v.z0-.5;k++)put('box',v.x+sx*(v.w/2-(k%2?.3:.2)+.02),v.y+sy*(v.d/2-(k%2?.3:.2)+.02),v.z0+k*.6,k%2?.7:.5,k%2?.7:.5,.58,S.trim)}
      // pilasters framing the front door
      for(const s of[-1,1])put('box',doorX+s*(dw/2+.2),fy+.05,0,.3,.25,dh+.1,S.trim);
      // dormer windows in the steep roofs
      if(K==='european'&&style==='gable')for(const v of vols){if(v.w<v.d||v.top<storey*2)continue;const Sd=v.d,rise=Math.min(5.5,Sd*.5);if(rise<2.5)continue;
        const t=Sd*.2,zz=v.top+rise*(1-t/(Sd/2+oh))-.3;
        for(let k=0;k<(v.w>14?3:2);k++){const dx=((k+.5)/(v.w>14?3:2)-.5)*v.w*.7;
          put('box',v.x+dx,v.y+t,zz,1.5,1.1,1.5,wall);put('gable',v.x+dx,v.y+t+.3,zz+1.5,1.9,2.1,.8,roofColour,{yaw:Math.PI/2});put('box',v.x+dx,v.y+t+.56,zz+.35,.9,.1,.9,S.glass)}}}
    if(K==='soviet'){
      // sections: one entrance with a canopy and a tall stair-window strip per staircase, and a band between floors
      const v=vols[0],n=Math.max(1,Math.round(v.w/14));
      for(const vv of vols)for(let f=1;f<vv.floors;f++)put('box',vv.x,vv.y,vv.z0+f*storey-.1,vv.w+.08,vv.d+.08,.2,dark(wall,.82));
      for(let i=0;i<n;i++){const x=v.x+((i+.5)/n-.5)*v.w,yy=v.y+v.d/2,y2=v.y-v.d/2;
        put('box',x,yy+.07,.5,1.6,.12,2.2,'#3a2c20');put('box',x,yy+.9,2.55,3,1.8,.16,S.trim,{collide:true});for(const s of[-1,1])put('box',x+s*1.35,yy+1.7,0,.12,.12,2.55,S.trim);
        put('box',x,yy+.06,.9+storey*.5,1,.1,v.floors*storey-storey*.9,S.glass);put('box',x,y2-.06,.9+storey*.5,1,.1,v.floors*storey-storey*.9,S.glass)}}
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
    if(K==='japanese'){
      // dark timber base, posts holding up the deep eaves, and a small gabled genkan porch over the door
      for(const v of vols){if(v.z0)continue;put('box',v.x,v.y,0,v.w+.05,v.d+.05,.9,'#4a3a2a');
        for(const sx of[-1,1])for(const sy of[-1,1])put('box',v.x+sx*(v.w/2+.55),v.y+sy*(v.d/2+.55),0,.2,.2,storey-.1,S.trim)}
      put('gable',doorX,fy+.9,dh+.3,dw+1.6,1.8,.9,roofColour,{yaw:Math.PI/2*0});put('box',doorX,fy+.5,.0,dw+.9,.9,.12,'#8b6b4a')}
    if(K==='african'){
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
  const bb={x0:minX-cx,x1:maxX-cx,y0:minY-cy,y1:maxY-cy};
  return{pieces,info:{style:P.style,shape,floors:Math.max(...vols.map(v=>v.floors+v.z0/storey)),width:+(bb.x1-bb.x0).toFixed(1),depth:+(bb.y1-bb.y0).toFixed(1),height:+(maxTop+(style==='flat'?1:3)).toFixed(1),volumes:vols.length,pieces:pieces.length,colour:wall}};
}

/* ----- pieces to FBX parts (centimetres, door side +y) ----- */
function toParts(pieces){
  return pieces.map(p=>{const s=solidM(p.shape),c=Math.cos(p.yaw),n=Math.sin(p.yaw);
    return{faces:s.f,colour:p.colour,collide:p.collide,points:s.v.map(([x,y,z])=>{const lx=x*p.len,ly=z*p.depth;return[(p.x+lx*c-ly*n)*100,(p.y+lx*n+ly*c)*100,(p.z+y*p.height)*100]})}});
}
