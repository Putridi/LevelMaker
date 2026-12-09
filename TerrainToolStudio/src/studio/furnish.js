/* ----- Furnish: fills every room of a building with furniture that suits the room ----- */
// Works on any building's pieces (generated hollow buildings, custom plans, layouts): it finds the floors from the
// slabs, the rooms from the walls (sampled above door height, so doorways do not join rooms), and the doorways
// from openings that have a wall above them. Each piece goes against solid wall only (never across a doorway or,
// if taller than a sill, a window), keeps the space in front of every doorway and stair clear, and never overlaps
// another piece. Pieces are ordinary furniture pieces (auto:'furnish'), so they can be moved, turned or deleted
// afterwards, and Furnish again replaces only its own. Colours come from three shared colours so the export stays
// at three furniture materials. Your own furniture (MYFUR) is placed the same way as a box with the size you gave;
// the export lists it in Gameplay/<name>_props.csv and the Unreal script puts your mesh there instead.
const FURNISH=(()=>{
  const CELL=.2;
  // three shared colours: wood, fabric / dark, light (white goods, porcelain)
  const PAL={wood:'#7a5a3a',dark:'#4f5862',light:'#d6d2c6'};
  const TONE={bed:'dark',sofa:'dark',table:'wood',desk:'wood',bookcase:'wood',shelf:'wood',cabinet:'dark',counter:'wood',fridge:'light',cooker:'light',
    bath:'light',toilet:'light',sink:'light',crate:'wood',locker:'dark',copier:'light',bench:'wood',workbench:'wood',cot:'dark',safe:'dark',terminal:'dark',server:'dark',pallet:'wood'};
  // what each kind of room gets, most important first; 'mid' stands in the middle of the room, not against a wall
  const ROOMS={
    living:{label:'Living room',items:['sofa','bookcase','table:mid','cabinet']},
    bedroom:{label:'Bedroom',items:['bed','bookcase','desk','cabinet']},
    kitchen:{label:'Kitchen',items:['counter','fridge','cooker','table:mid']},
    bath:{label:'Bathroom',items:['bath','toilet','sink']},
    office:{label:'Office',items:['desk','desk','cabinet','desk','copier','cabinet']},
    store:{label:'Store room',items:['shelf','crate','shelf','crate']},
    hall:{label:'Hall',items:['bench']}};
  const SKIP=new Set(['glass','light','decal','marker','water','street','rubble','screen','furniture','rebar']);
  const WALLISH=p=>!SKIP.has(p.kind)&&p.kind!=='stair'&&p.kind!=='rail'&&p.kind!=='door'&&p.kind!=='hatch'&&p.kind!=='ladder';
  const myFur=()=>{try{return JSON.parse(localStorage.getItem('studioMyFurniture')||'[]')}catch(e){return[]}};
  const saveMy=L=>{try{localStorage.setItem('studioMyFurniture',JSON.stringify(L))}catch(e){}};
  const inside=(p,x,y,pad=0)=>{const c=Math.cos(-(p.yaw||0)),s=Math.sin(-(p.yaw||0)),dx=x-p.x,dy=y-p.y,lx=dx*c-dy*s,ly=dx*s+dy*c;
    if(p.shape==='cyl'){const r=Math.min(p.len,p.depth)/2+pad;return lx*lx+ly*ly<=r*r}return Math.abs(lx)<=p.len/2+pad&&Math.abs(ly)<=p.depth/2+pad};
  const spans=(p,z)=>z>=p.z-1e-3&&z<=p.z+p.height+1e-3;
  // marks the cells a piece covers at height z
  function raster(G,p){const r=Math.hypot(p.len,p.depth)/2+CELL,i0=Math.max(0,Math.floor((p.x-r-G.x0)/CELL)),i1=Math.min(G.nx-1,Math.ceil((p.x+r-G.x0)/CELL)),j0=Math.max(0,Math.floor((p.y-r-G.y0)/CELL)),j1=Math.min(G.ny-1,Math.ceil((p.y+r-G.y0)/CELL));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(!G.a[j*G.nx+i]&&inside(p,G.x0+(i+.5)*CELL,G.y0+(j+.5)*CELL,.02))G.a[j*G.nx+i]=1}
  function grid(B,list,z){const G={x0:B[0],y0:B[1],nx:Math.max(1,Math.ceil((B[2]-B[0])/CELL)),ny:Math.max(1,Math.ceil((B[3]-B[1])/CELL))};G.a=new Uint8Array(G.nx*G.ny);for(const p of list)if(spans(p,z))raster(G,p);return G}
  // floor levels: the tops of wide flat slabs and plinths (a level with another just above it is skipped later)
  function levels(P){const L=new Map();for(const p of P){if(p.height>.8||p.len<1.8||p.depth<1.8||SKIP.has(p.kind)||p.kind==='roof'||p.kind==='stair')continue;const z=Math.round((p.z+p.height)*20)/20;L.set(z,(L.get(z)||0)+p.len*p.depth)}
    return[...L.entries()].filter(([,a])=>a>4).map(([z])=>z).sort((a,b)=>a-b)}
  // rooms on every floor: [{z0,h,cells:Set,doorNear:Set,box,area}]
  function rooms(P){
    const solid=P.filter(p=>!p.hidden),B=[1e9,1e9,-1e9,-1e9];for(const p of solid){const r=Math.hypot(p.len,p.depth)/2;B[0]=Math.min(B[0],p.x-r);B[1]=Math.min(B[1],p.y-r);B[2]=Math.max(B[2],p.x+r);B[3]=Math.max(B[3],p.y+r)}
    B[0]-=CELL*2;B[1]-=CELL*2;B[2]+=CELL*2;B[3]+=CELL*2;const Z=levels(solid),out=[];
    // the ceiling over each floor: the underside of the lowest slab above head height; walls are sampled just under
    // it, where lintels close the doorways
    const flat=solid.filter(p=>p.height<=.8&&p.len>=1.8&&p.depth>=1.8&&!SKIP.has(p.kind)&&p.kind!=='stair');
    Z.forEach((z0,k)=>{let ceil=1e9;for(const p of flat)if(p.z>z0+1.6&&p.z<ceil)ceil=p.z;if(ceil>z0+6)ceil=z0+3;const h=ceil-z0,hi=ceil-.12;if(h<1.9||k+1<Z.length&&Z[k+1]-z0<1.6)return;
      const walls=solid.filter(WALLISH),Ghi=grid(B,walls,hi),Glo=grid(B,walls,z0+.45),Gocc=grid(B,solid.filter(p=>!SKIP.has(p.kind)||p.kind==='furniture'),z0+.4),N=Ghi.nx,seen=new Uint8Array(N*Ghi.ny);
      // a door: walled above (lintel) but open at knee height; the floor in front of it stays clear
      const doorCells=[];for(let c=0;c<N*Ghi.ny;c++)if(Ghi.a[c]&&!Glo.a[c])doorCells.push(c);
      for(const p of solid)if(p.kind==='door'&&spans(p,z0+1)){const i=Math.floor((p.x-B[0])/CELL),j=Math.floor((p.y-B[1])/CELL);if(i>=0&&j>=0&&i<N&&j<Ghi.ny)doorCells.push(j*N+i)}
      for(let s=0;s<N*Ghi.ny;s++){if(seen[s]||Ghi.a[s])continue;const cells=[s];seen[s]=1;let edge=false;
        for(let q=0;q<cells.length;q++){const c=cells[q],i=c%N,j=(c-i)/N;if(i===0||j===0||i===N-1||j===Ghi.ny-1)edge=true;
          for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=N||b>=Ghi.ny)continue;const n=b*N+a;if(!seen[n]&&!Ghi.a[n]){seen[n]=1;cells.push(n)}}}
        const area=cells.length*CELL*CELL;if(edge||area<2.4||area>900)continue;
        let bx=[1e9,1e9,-1e9,-1e9],cx=0,cy=0;for(const c of cells){const i=c%N,j=(c-i)/N;bx=[Math.min(bx[0],i),Math.min(bx[1],j),Math.max(bx[2],i),Math.max(bx[3],j)];cx+=i;cy+=j}
        cx=B[0]+(cx/cells.length+.5)*CELL;cy=B[1]+(cy/cells.length+.5)*CELL;
        // a room needs a ceiling over it (a walled roof terrace is not a room)
        if(!solid.some(p=>p.z>=z0+1.8&&p.z<=z0+h+.6&&(p.height<=.6||p.kind==='roof')&&inside(p,cx,cy)))continue;
        const set=new Set(cells),near=new Set();for(const d of doorCells){const i=d%N,j=(d-i)/N,R=Math.ceil(1.05/CELL);for(let b=j-R;b<=j+R;b++)for(let a=i-R;a<=i+R;a++){const n=b*N+a;if(a>=0&&b>=0&&a<N&&b<Ghi.ny&&set.has(n)&&Math.hypot(a-i,b-j)*CELL<=1.05)near.add(n)}}
        const w=(bx[2]-bx[0]+1)*CELL,d=(bx[3]-bx[1]+1)*CELL;
        const bb=[B[0]+bx[0]*CELL-1,B[1]+bx[1]*CELL-1,B[0]+(bx[2]+1)*CELL+1,B[1]+(bx[3]+1)*CELL+1],mine=walls.filter(p=>p.z<z0+h&&p.z+p.height>z0&&p.x+Math.hypot(p.len,p.depth)/2>bb[0]&&p.x-Math.hypot(p.len,p.depth)/2<bb[2]&&p.y+Math.hypot(p.len,p.depth)/2>bb[1]&&p.y-Math.hypot(p.len,p.depth)/2<bb[3]);
        out.push({z0,h,cells:set,near,occ:Gocc,walls:mine,G:Ghi,box:[B[0]+bx[0]*CELL,B[1]+bx[1]*CELL,B[0]+(bx[2]+1)*CELL,B[1]+(bx[3]+1)*CELL],w,d,area,floor:k})}});
    return out}
  // the kind of each room: by size, one kitchen and one bathroom per floor where there is room for them
  function types(R,style){const byFloor={};for(const r of R)(byFloor[r.floor]=byFloor[r.floor]||[]).push(r);
    const office=/office|soviet|industrial|warehouse|school|hospital|bunker|military/i.test(style||'');
    for(const list of Object.values(byFloor)){list.sort((a,b)=>b.area-a.area);let kit=false;
      // the smallest proper room on each floor (not a corridor) is the bathroom, if it is small enough
      const small=list.filter(r=>Math.min(r.w,r.d)>=1.7).at(-1);let bath=!(small&&list.length>2&&small.area<11);
      list.forEach((r,i)=>{const narrow=Math.min(r.w,r.d)<1.7;
        r.type=narrow?'hall':office?(r.area<5?'store':'office'):!bath&&r===small?(bath=true,'bath'):r.area<4?'store':i===0&&r.floor===0?'living':!kit&&r.area<16?(kit=true,'kitchen'):i===0?'living':'bedroom'})}
    return R}
  // tries to stand one piece in the room; returns the piece or null
  function place(r,spec,used,P){
    const N=r.G.nx,mid=/:mid$/.test(spec.key),z0=r.z0,ok=(x,y)=>{const i=Math.floor((x-r.G.x0)/CELL),j=Math.floor((y-r.G.y0)/CELL),c=j*N+i;return r.cells.has(c)&&!r.near.has(c)&&!r.occ.a[c]&&!used.has(c)};
    const fits=(x,y,l,d,yaw,pad)=>{const co=Math.cos(yaw),si=Math.sin(yaw);for(let a=-l/2-pad;a<=l/2+pad+1e-6;a+=CELL*.9)for(let b=-d/2-pad;b<=d/2+pad+1e-6;b+=CELL*.9)if(!ok(x+a*co-b*si,y+a*si+b*co))return false;return true};
    const wallAt=(x,y,z)=>r.walls.some(p=>spans(p,z)&&inside(p,x,y,.03));
    const L=spec.d[0],D=spec.d[1],H=Math.max(.3,spec.d[2]||1);let best=null;
    if(mid){const x=(r.box[0]+r.box[2])/2,y=(r.box[1]+r.box[3])/2;for(const yaw of[0,Math.PI/2])if(fits(x,y,L,D,yaw,.55)){best={x,y,yaw};break}}
    else{
      // against each side of the room, sliding along it; the back must be solid wall all the way up the piece
      const sides=[[0,-1],[0,1],[-1,0],[1,0]];
      for(const[sx,sy]of sides){const yaw=sx?Math.PI/2:0,along=sx?[r.box[1],r.box[3]]:[r.box[0],r.box[2]];
        for(let t=along[0]+L/2+.1;t<=along[1]-L/2-.1;t+=CELL){
          // stand it against that side of the room: the room's cells end at the wall face
          const x=sx?(sx<0?r.box[0]+D/2+.03:r.box[2]-D/2-.03):t,y=sx?t:(sy<0?r.box[1]+D/2+.03:r.box[3]-D/2-.03);
          const back=[x+sx*(D/2+.12),y+sy*(D/2+.12)],ax=sx?0:1,ay=sx?1:0;
          let solid=true;for(const u of[-L/2+.05,0,L/2-.05])for(const z of[z0+.3,z0+Math.min(H+.08,2)])if(!wallAt(back[0]+ax*u,back[1]+ay*u,z)){solid=false;break}
          if(!solid||!fits(x,y,sx?D:L,sx?L:D,0,.02))continue;
          // keep a strip clear in front of it, and prefer spots far from the doors
          if(!fits(x-sx*(D/2+.35),y-sy*(D/2+.35),sx?.3:L,sx?L:.3,0,0))continue;
          let far=1e9;for(const c of r.near){const i=c%N,j=(c-i)/N;far=Math.min(far,Math.hypot(r.G.x0+(i+.5)*CELL-x,r.G.y0+(j+.5)*CELL-y))}
          if(!best||far>best.far)best={x,y,yaw:sx?(sx>0?-Math.PI/2:Math.PI/2):(sy>0?Math.PI:0),far,flat:sx?1:0}}}}
    if(!best)return null;
    const len=L,dep=D;
    // mark the cells it takes, plus a little room round it
    const co=Math.cos(best.yaw),si=Math.sin(best.yaw);for(let a=-len/2-.2;a<=len/2+.2;a+=CELL*.8)for(let b=-dep/2-.2;b<=dep/2+.2;b+=CELL*.8){const x=best.x+a*co-b*si,y=best.y+a*si+b*co,i=Math.floor((x-r.G.x0)/CELL),j=Math.floor((y-r.G.y0)/CELL);used.add(j*N+i)}
    const piece={shape:spec.cyl?'cyl':'box',x:best.x,y:best.y,z:z0,len,depth:dep,height:H,yaw:best.yaw,colour:spec.colour,collide:false,kind:'furniture',auto:'furnish',fur:spec.name};
    if(spec.swap)piece.swap=spec.swap;return piece}
  // o: {shared:true (three colours), mine:true (use your own furniture), types:{room type -> false to leave empty}}
  function run(it,o={}){
    const P=it.pieces.filter(p=>p.auto!=='furnish'),R=types(rooms(P),it.P&&it.P.style||it.info&&it.info.style),made=[],mine=o.mine!==false?myFur():[];
    for(const r of R){if(o.types&&o.types[r.type]===false)continue;const want=(ROOMS[r.type]||ROOMS.bedroom).items.slice(),used=new Set();
      const extra=mine.filter(m=>(m.rooms||[]).includes(r.type));
      const specs=want.map(k=>{const key=k.replace(/:mid$/,''),F=FUR[key];if(!F)return null;return{key:k,name:key,d:F.d,cyl:F.cyl,colour:o.shared===false?F.c:PAL[TONE[key]||'wood']}}).filter(Boolean)
        .concat(extra.map(m=>({key:m.mid?'x:mid':'x',name:'my:'+m.name,d:[+m.w||1,+m.d||1,+m.h||1],colour:'#a9a9a9',swap:m.mesh||''})));
      let n=0;for(const sp of specs){if(r.area<6&&n>=3)break;const p=place(r,sp,used,P);if(p){made.push(p);n++}}
      r.count=n}
    it.pieces=P.concat(made);return{rooms:R.map(r=>({type:r.type,floor:r.floor,area:+r.area.toFixed(1),count:r.count||0,box:r.box,z0:r.z0,h:r.h})),placed:made.length}}
  return{run,rooms,types,ROOMS,PAL,myFur,saveMy};
})();
