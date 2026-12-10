/* --- Soviet microdistricts: matching panel blocks set square round green courtyards --- */
Object.assign(BUILD,{
  apartment:{label:'Soviet 5-storey panel block',w:[48,64],d:[12,12],h:15,roof:'flat',colour:'#cfcabb',colours:['#cfcabb','#bfc3c2','#d8ccb0','#c9b7a8','#c2c8bb'],city:'sov',sov:'slab'},
  panel9:{label:'Soviet 9-storey panel block',w:[64,80],d:[13,13],h:27,roof:'flat',colour:'#d3d0c6',colours:['#d3d0c6','#c3c7c9','#ddd3bc','#cdc0b4','#c8cdc2'],city:'sov',sov:'slab'},
  highrise:{label:'Soviet tower block',w:[21,21],d:[19,19],h:42,roof:'flat',colour:'#cfccc2',colours:['#cfccc2','#c0c5c8','#d9cfb8','#cabdb2','#c5cbc0'],city:'sov',sov:'tower'},
  stalinka:{label:'Soviet boulevard block (Stalin era)',w:[48,64],d:[15,15],h:24,roof:'flat',colour:'#dcc89c',colours:['#dcc89c','#d3b98f','#e3d4ae','#cfae8a','#d9cfb6'],city:'sov',sov:'stalin'},
  school:{label:'Soviet school',w:[46,46],d:[22,22],h:10,roof:'flat',colour:'#d9c9a6',colours:['#d9c9a6'],city:'sov',sov:'school'},
  kindergarten:{label:'Soviet kindergarten',w:[28,28],d:[14,14],h:6.4,roof:'flat',colour:'#d7b99a',colours:['#d7b99a','#bfcbb4'],city:'sov',sov:'school'},
  playground:{label:'Courtyard playground',w:[18,18],d:[14,14],h:3,roof:'flat',colour:'#b5523f',city:'sov',sov:'play'},
  garages:{label:'Row of lock-up garages',w:[32,32],d:[6,6],h:2.8,roof:'flat',colour:'#9b948a',city:'sov',sov:'garages'},
  boiler:{label:'Boiler house and chimney',w:[22,22],d:[13,13],h:8,roof:'flat',colour:'#9c6652',city:'sov',sov:'boiler'}});
const SOV_TRIM=['#8c5f50','#5f7f8c','#9c8450','#75694f','#6d8766'];
function sovKit(b,t,colour,put){
  const w=b.w,d=b.d,h=b.h,glass='#3f4d59',dark='#2f261e',concrete='#8b8983',roof='#5a5854';
  const tone=b.tone??Math.floor((b.u*3571+b.v*9181)*997)%5,trim=SOV_TRIM[((tone%5)+5)%5];
  const flatRoof=(bw,bd,z)=>{put(0,0,{len:bw+.2,depth:bd+.2,height:.22,lift:z,colour:roof});
    for(const s of[-1,1]){put(0,s*bd/2,{len:bw+.3,depth:.3,height:.5,lift:z});put(s*bw/2,0,{len:.3,depth:bd-.3,height:.5,lift:z})}};
  // a row of windows per floor, cut into separate windows by the wall between them
  const windows=(bw,bd,floors,fh,from,tall,pier,x=0)=>{
    for(let k=0;k<floors;k++)put(x,0,{len:bw-1.8,depth:bd+.1,height:tall,lift:from+k*fh,colour:glass});
    const n=Math.max(1,Math.round((bw-1.8)/3.2));for(let i=1;i<n;i++)put(x+(i/n-.5)*(bw-1.8),0,{len:pier,depth:bd+.18,height:floors*fh,lift:from-.2,colour})};
  if(t.sov==='slab'){
    const floors=Math.max(2,Math.round(h/3)),fh=h/floors,sections=Math.max(1,Math.round(w/16)),sw=w/sections;
    put(0,0,{len:w,depth:d,height:h});put(0,0,{len:w+.16,depth:d+.24,height:.9,colour:'#6f6c66'});
    windows(w,d,floors,fh,1,1.45,1.3);
    for(let s=0;s<sections;s++){const x=(s+.5)*sw-w/2;
      // stairwell and entrance
      put(x,d/2,{len:2.8,depth:.42,height:h,colour:trim});
      for(let k=1;k<floors;k++)put(x,d/2+.23,{len:.9,depth:.08,height:1,lift:k*fh+.5,colour:glass});
      put(x,d/2+.24,{len:1.3,depth:.1,height:2.2,colour:dark});put(x,d/2+1,{len:3.2,depth:1.7,height:.18,lift:2.5,colour:concrete});
      // two stacks of balconies on the other side
      for(const side of[-1,1])for(let k=1;k<floors;k++)put(x+side*sw*.27,-d/2-.55,{len:3.1,depth:1.1,height:1.05,lift:k*fh,colour:trim});
      put(x,0,{len:3.4,depth:4.4,height:1.9,lift:h,colour:concrete})}
    for(const s of[-1,1])put(s*w/2,0,{len:.16,depth:d*.3,height:h-1.4,lift:1.1,colour:trim});
    flatRoof(w,d,h)}
  else if(t.sov==='tower'){
    const floors=Math.max(4,Math.round(h/3)),fh=h/floors;
    put(0,0,{len:w,depth:d,height:h});put(0,0,{len:w+.8,depth:d+.8,height:3.2,colour:concrete});
    for(let k=1;k<floors;k++){put(0,0,{len:w-2.4,depth:d+.1,height:1.45,lift:k*fh+.8,colour:glass});put(0,0,{len:w+.1,depth:d-2.4,height:1.45,lift:k*fh+.8,colour:glass});
      for(const s of[-1,1])for(const f of[-1,1])put(s*(w/2-2.8),f*(d/2+.5),{len:3.4,depth:1,height:1.05,lift:k*fh,colour:trim})}
    for(const x of[-w*.14,w*.14])put(x,0,{len:1.2,depth:d+.18,height:h-3,lift:3,colour});
    put(0,0,{len:w+.18,depth:1.4,height:h-3,lift:3,colour});put(0,d/2,{len:2.6,depth:.5,height:h,colour:trim});
    put(0,d/2+1.6,{len:4.5,depth:2.4,height:.25,lift:3.2,colour:concrete});put(0,d/2+.4,{len:2,depth:.2,height:2.4,colour:dark});
    flatRoof(w,d,h);put(0,0,{len:w*.4,depth:d*.4,height:3,lift:h,colour:concrete});put(0,0,{len:.3,depth:.3,height:6,lift:h+3,colour:'#b9bcbd'})}
  else if(t.sov==='stalin'){
    const base=4.4,floors=Math.max(2,Math.round((h-base)/3.4)),fh=(h-base)/floors,stone='#a89a80',cream='#ece3cd';
    put(0,0,{len:w,depth:d,height:h});put(0,0,{len:w+.4,depth:d+.4,height:base,colour:stone});
    for(let x=-w/2+3;x<w/2-2;x+=4.2)put(x,0,{len:2.2,depth:d+.52,height:2.5,lift:.9,colour:glass});
    windows(w,d,floors,fh,base+.8,1.95,1.5);
    for(const z of[base,h-fh,h])put(0,0,{len:w+.9,depth:d+.9,height:z===h?.7:.35,lift:z,colour:cream});
    // a taller middle with an archway through it, and matching ends
    const mw=Math.min(14,w*.26),top=h+3.4;
    put(0,0,{len:mw,depth:d+1.2,height:top});for(let k=0;k<floors+1;k++)put(0,0,{len:mw-3,depth:d+1.3,height:1.9,lift:base+.8+k*fh,colour:glass});
    for(const x of[-mw/2+.5,-mw*.17,mw*.17,mw/2-.5])put(x,0,{len:.8,depth:d+1.7,height:top-base,lift:base,colour:cream});
    put(0,0,{len:5,depth:d+1.45,height:base+1.2,colour:dark});put(0,0,{len:mw+1,depth:d+2.2,height:.7,lift:top,colour:cream});
    put(0,0,{len:mw*.5,depth:d*.6,height:1.8,lift:top+.7});put(0,0,{shape:'cone',len:1.1,depth:1.1,height:4.5,lift:top+2.5,colour:'#b79a4e'});
    for(const s of[-1,1])put(s*(w/2-3),0,{len:6,depth:d+.7,height:h+1.5,colour});
    for(const s of[-1,1])put(s*(w/2-3),0,{len:6.5,depth:d+1.2,height:.5,lift:h+1.5,colour:cream});
    put(0,0,{len:w-1,depth:d-1,height:.3,lift:h+.7,colour:'#76584a'})}
  else if(t.sov==='school'){
    const floors=Math.max(2,Math.round(h/3.3)),fh=h/floors,ww=w*.24,mw=w-ww*2;
    put(0,-d*.14,{len:mw,depth:d*.5,height:h});
    for(let k=0;k<floors;k++)put(0,-d*.14,{len:mw+.1,depth:d*.5+.1,height:1.7,lift:k*fh+.9,colour:glass});
    for(const s of[-1,1]){const x=s*(w/2-ww/2);put(x,0,{len:ww,depth:d,height:h});windows(ww,d,floors,fh,.9,1.7,1,x);put(x,0,{len:ww+.4,depth:d+.4,height:.5,lift:h,colour:roof})}
    put(0,-d*.14,{len:mw,depth:d*.5+.4,height:.5,lift:h,colour:roof});
    put(0,d*.11+1.4,{len:7,depth:2.8,height:.3,lift:3.1,colour:concrete});for(const s of[-1,1])put(s*3,d*.11+2.5,{len:.35,depth:.35,height:3.1,colour:'#e8e2d4'});
    put(0,d*.11+.1,{len:3,depth:.16,height:2.4,colour:dark})}
  else if(t.sov==='play'){
    put(-w*.28,-d*.2,{len:4,depth:4,height:.35,colour:'#c9ae6e'});
    for(const s of[-1,1])put(w*.2+s*2.2,-d*.22,{len:.2,depth:.2,height:2.6,colour:'#4f7fa3'});put(w*.2,-d*.22,{len:4.6,depth:.2,height:.2,lift:2.5,colour:'#4f7fa3'});
    put(w*.2,-d*.22,{len:1,depth:.5,height:.12,lift:.8,colour:'#b5523f'});
    put(-w*.18,d*.22,{shape:'cyl',len:3,depth:3,height:.35,lift:.3,colour:'#b5523f'});
    for(const[x,y]of[[1.8,1.2],[1.8,3],[4,1.2],[4,3]])put(x,y,{len:.18,depth:.18,height:2.2,colour:'#d0a62f'});put(2.9,2.1,{len:2.6,depth:2.2,height:.15,lift:2.2,colour:'#d0a62f'});
    for(const s of[-1,1])put(s*(w/2-.4),0,{len:.6,depth:3,height:.5,colour:'#6d8766'})}
  else if(t.sov==='garages'){
    const n=Math.max(2,Math.round(w/3.4)),gw=w/n;put(0,0,{len:w,depth:d,height:h});put(0,.1,{len:w+.2,depth:d+.5,height:.18,lift:h,colour:roof});
    for(let i=0;i<n;i++)put((i+.5)*gw-w/2,d/2,{len:gw-.5,depth:.14,height:2.3,colour:['#6f7d6a','#8a5a48','#5f6f80','#77736b'][(i*7+tone)%4]})}
  else{
    put(0,0,{len:w,depth:d,height:h});for(let x=-w/2+2.5;x<w/2-2;x+=4)put(x,0,{len:1.8,depth:d+.1,height:h*.55,lift:1.8,colour:glass});
    flatRoof(w,d,h);const cx=w/2-2.6,cy=-d/2-2.6;put(cx,cy,{shape:'cyl',len:3,depth:3,height:34,colour:'#a2604a'});
    for(const z of[26,30,33.2])put(cx,cy,{shape:'cyl',len:3.15,depth:3.15,height:1,lift:z,colour:'#ded8cc'});put(-w*.2,0,{len:7,depth:6,height:3,lift:h,colour:concrete})}
}
// what stands in one block, whatever its shape: buildings follow some of its streets loosely, others are
// set in the middle in ranks, combs or loose groups, with lanes, winding paths and clumps of birch
function microPlan(c,block){
  if(block.district===3)return null;
  const inner=blockInner(block,c.pave);if(!inner)return null;
  // this block's own settings (the city panel's Fine-tune a block) win over the city's
  const tw=(c.tweaks&&c.tweaks[block.i+','+block.j])||{},lay=tw.layout||c.layout,gapSet=tw.rowGap||c.rowGap,green=tw.greenery??c.greenery??1,hgt=tw.heights??c.heights,mix=tw.mix??c.turnMix??0,
    lotsK=tw.lots??c.lots??.6,lotSz=c.lotSize??1,gardenK=tw.gardens??c.gardens??.5,gardenSz=c.gardenSize??1,pathK=tw.paths??c.pathDensity??1;
  const{Q,sides}=inner,m=mapM(),n=Q.length,len=k=>Math.hypot(Q[(k+1)%n][0]-Q[k][0],Q[(k+1)%n][1]-Q[k][1]);
  const byLength=[...Q.keys()].sort((x,y)=>len(y)-len(x)),main=sides[byLength[0]],a=main.d,b=main.n;
  const[ul,uh]=reachAlong(Q,a),[vl,vh]=reachAlong(Q,b),W=uh-ul,D=vh-vl,cu=(ul+uh)/2,cv=(vl+vh)/2,O=[a[0]*cu+b[0]*cv,a[1]*cu+b[1]*cv],hx=W/2,hy=D/2;
  const world=(u,v)=>[O[0]+a[0]*u+b[0]*v,O[1]+a[1]*u+b[1]*v],dir=(u,v)=>[a[0]*u+b[0]*v,a[1]*u+b[1]*v],local=p=>[(p[0]-O[0])*a[0]+(p[1]-O[1])*a[1],(p[0]-O[0])*b[0]+(p[1]-O[1])*b[1]];
  const r=rng(block.seed+41),tone=(block.seed>>>3)%5,items=[],paved=[],lawn=[],paths=[],trees=[],lots=[],parks=[],area=areaOf(Q),wild=()=>(r()-.5)*.1;
  const floors=(k,step=3,base=0)=>+(base+Math.max(2,Math.round(k*hgt))*step).toFixed(1);
  // a building at a world position whose front looks along f; refused if it leaves the block or crowds another
  const stand=(type,p,f,w,d,h,gap=7,margin=3)=>{
    const o={type,u:p[0]/m,v:p[1]/m,rot:Math.atan2(-f[0],f[1]),w,d,h:h??BUILD[type].h,tone,p};
    if(corners(o,margin).some(q=>toQuad(q,Q)>.05))return false;
    const room=corners(o,gap/2);if(items.some(q=>overlap(room,corners(q,gap/2))))return false;
    items.push(o);return true};
  const put=(type,u,v,face=[0,1],w,d,h,gap,margin)=>{const t=BUILD[type];return stand(type,world(u,v),dir(...face),w??t.w[0],d??t.d[0],h,gap,margin)};
  // the longest of the usual lengths that will go in at a spot
  const slab=(type,p,f,h,most=80,gap=9)=>{for(let k=Math.floor(most/16);k>=2;k--)if(stand(type,p,f,k*16,BUILD[type].d[0],h,gap))return k*16;return 0};
  const somewhere=(type,tries=40,gap=9,h)=>{for(let k=0;k<tries;k++){const t=wild()+(r()<.3?1.5708:0),s=r()<.5?1:-1;if(put(type,(r()-.5)*(W-20),(r()-.5)*(D-20),[Math.sin(t)*s,Math.cos(t)*s],undefined,undefined,h,gap))return true}return false};
  const walk=(p,bend,q,width=3.4)=>{let was=p;for(let i=1;i<=9;i++){const t=i/9,at=[0,1].map(k=>(1-t)*(1-t)*p[k]+2*t*(1-t)*bend[k]+t*t*q[k]);
    const du=at[0]-was[0],dv=at[1]-was[1],L=Math.hypot(du,dv)||1,nx=-dv/L*width/2,ny=du/L*width/2,ex=du/L*.8,ey=dv/L*.8;
    paved.push([world(was[0]-ex+nx,was[1]-ey+ny),world(at[0]+ex+nx,at[1]+ey+ny),world(at[0]+ex-nx,at[1]+ey-ny),world(was[0]-ex-nx,was[1]-ey-ny)]);paths.push([world(...was),world(...at),width]);was=at}};
  const lerpP=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],pathNear=(p,[s,e,w])=>{const dx=e[0]-s[0],dy=e[1]-s[1],t=clamp(((p[0]-s[0])*dx+(p[1]-s[1])*dy)/(dx*dx+dy*dy||1));return Math.hypot(p[0]-s[0]-dx*t,p[1]-s[1]-dy*t)<w/2+1};
  const doorstep=k=>{const f=.2+r()*.6;return local([lerp(Q[k][0],Q[(k+1)%n][0],f),lerp(Q[k][1],Q[(k+1)%n][1],f)])};
  const middle=()=>[(r()-.5)*W*.35,(r()-.5)*D*.35];
  // buildings along one real side of the block, so they follow the street however it runs
  const front=(type,k,set,h,outward,most=80)=>{const s=sides[k],L=len(k),d=BUILD[type].d[0],f=outward?[-s.n[0],-s.n[1]]:s.n;let at=3+r()*8,got=0;
    while(at<L-34){const back=set+d/2+r()*(outward?1.5:4),size=r()<.5?most:most-16;let w=Math.min(size,Math.floor((L-at-3)/16)*16),ok=0;
      for(;w>=32;w-=16){const x=at+w/2,p=[Q[k][0]+s.d[0]*x+s.n[0]*back,Q[k][1]+s.d[1]*x+s.n[1]*back],t=outward?0:wild()*.7,co=Math.cos(t),si=Math.sin(t);
        if(stand(type,p,[f[0]*co-f[1]*si,f[0]*si+f[1]*co],w,d,h,5,1.5)){ok=w;break}}
      if(ok){at+=ok+8+r()*14;got++}else at+=9}
    return got};
  const type=block.district===1?'panel9':'apartment',h=floors(block.district===1?9:5);
  if(block.kind==='square'||block.kind==='landmark'){
    const hall=block.kind==='landmark'&&block.type!=='monument'?block.type:null;
    if(hall){const t=BUILD[hall];if(!put(hall,0,hy*.38,[0,-1],Math.min(t.w[1]*1.35,W*.45),Math.min(t.d[1]*1.2,D*.32),t.h*1.25))somewhere(hall);put('fountain',0,-D*.14)}
    else{if(!put('monument',0,0,[0,-1],9,9,22))somewhere('monument');for(const s of[-1,1])put('fountain',s*Math.min(30,W*.2),0)}
    const formal=floors(5,3.4,4.4);for(const k of byLength.slice(1,3))front('stalinka',k,4,formal,false,48);
    for(const k of byLength.slice(0,3))walk(doorstep(k),middle(),[0,-4],4.5);
    for(let k=0;k<Math.min(260,area/60);k++){const p=world((r()-.5)*W,(r()-.5)*D);if(toQuad(p,Q)===0&&edgeDist(p[0],p[1],Q)<9&&!items.some(o=>{const[x,y]=toLocal(o,...p);return Math.abs(x)<o.w/2+3&&Math.abs(y)<o.d/2+3}))trees.push(p)}
    return{items,paved,lawn,trees,Q,square:true};
  }
  if(block.district===0){
    const sh=floors(6,3.4,4.4);
    for(const k of byLength)front('stalinka',k,2.5,sh,true,64);
    for(const k of byLength.slice(0,3))walk(doorstep(k),middle(),middle(),4);
    put('fountain',0,0);somewhere('playground');somewhere('playground');somewhere('apartment',25,10,floors(5));if(r()<.7)somewhere('kiosk',20,4);if(r()<.5)somewhere('shop',25,6);
  }else{
    let style=(block.seed>>>5)%6;if(style===5&&block.district!==2)style=0;
    // the city's Block layout choice (Mixed leaves it to the block)
    const chosen={rows:2,slant:2,ends:1,towers:3,courtyard:0}[lay];if(chosen!==undefined)style=chosen;
    // a service lane or two wandering in from the streets
    walk(doorstep(byLength[0]),middle(),doorstep(byLength[1+(r()*(n-1)|0)]),5);walk(doorstep(byLength[r()*n|0]),middle(),middle(),3);
    if(style===0){
      let used=0;for(const k of byLength)if(used<2||r()<.65){front(type,k,5+r()*9,h,false);used++}
      somewhere(block.district===1?'school':'kindergarten');if(area>16000){somewhere('highrise',30,12,floors(14));somewhere(type,30,14,h)}
    }else if(style===1){
      // blocks end on to the longest street, stepping in and out
      const d=BUILD[type].d[0],gap=30+r()*14,lean=(r()-.5)*.3,deep=[48,64,64];
      for(let u=-hx+d/2+6;u<hx-6;u+=gap+r()*8){const L=deep[r()*3|0];slab(type,world(u,-hy+8+L/2+r()*14),dir(Math.cos(lean),Math.sin(lean)),h,L,10)}
      for(const k of byLength.slice(1))if(r()<.7)front(type,k,6+r()*8,h,false,64);
      somewhere('kindergarten');somewhere('school')
    }else if(style===2){
      // loose ranks, square to the longest street or slanting across it, with gaps left for greens
      const t0=lay==='rows'?(r()-.5)*.05:lay==='slant'?(.35+r()*.4)*(r()<.5?-1:1):r()<.55?(r()-.5)*.14:(.35+r()*.4)*(r()<.5?-1:1),t=t0+(tw.turn||0)/57.2958,e=[Math.cos(t),Math.sin(t)],q=[-e[1],e[0]],apart=gapSet>0?gapSet:(type==='panel9'?46:36)+r()*10,span=Math.ceil(Math.hypot(W,D)/apart/2);
      // a share of the slabs (Mix of directions) stand square across the rest or at 45 degrees, as in a real estate
      const spin=g=>{if(!(mix>0)||!(r()<mix))return g;const a=[1.5708,.7854,-.7854][r()*3|0],co=Math.cos(a),si=Math.sin(a);return[g[0]*co-g[1]*si,g[0]*si+g[1]*co]};
      for(let row=-span;row<=span;row++){let x=-Math.hypot(hx,hy)+r()*40;while(x<Math.hypot(hx,hy)){const L=[48,64,80][r()*3|0],mid=x+L/2,u=e[0]*mid+q[0]*row*apart+(r()-.5)*5,v=e[1]*mid+q[1]*row*apart+(r()-.5)*7;
        const f=spin(q),got=r()<.8?slab(type,world(u,v),dir(f[0],f[1]),h,L,11):0;x+=(got||24)+12+r()*22}}
      somewhere('kindergarten');somewhere('highrise',30,12,floors(13))
    }else if(style===3){
      // towers standing in parkland
      const th=floors(13+(block.seed%4));front(type,byLength[0],8+r()*8,h,false);if(r()<.6)front(type,byLength[1],8+r()*10,h,false,64);
      for(let k=0,got=0;k<14&&got<Math.max(3,area/4200|0);k++)if(somewhere('highrise',8,20,th))got++;
      somewhere('school');somewhere('kindergarten')
    }else if(style===4){
      front(type,byLength[0],6+r()*10,h,false);
      for(let k=0,want=2+area/5000|0;k<want;k++)somewhere(type,30,13,h);
      somewhere('school');somewhere('highrise',30,14,floors(12))
    }else if(block.seed&1){
      // lock-up garages and a boiler house behind a line of flats
      front('apartment',byLength[0],5,floors(5),false,64);somewhere(r()<.6?'boilerhouse':'boiler');if(r()<.5)somewhere('substation',20,4);
      // a maze of lock-up garages: brick rows back to back, doors onto the lanes between them, gaps for the passages
      const rowD=6,lane=7,bay=3.2,pitch=rowD*2+lane+.4;
      for(let v=-hy+26;v+pitch<hy-4;v+=pitch)for(let u=-hx+8;u<hx-8;){const L=Math.min((6+(r()*9|0))*bay,Math.floor((hx-8-u)/bay)*bay);if(L<bay*3)break;
        const cu=u+L/2,hh=+(2.6+r()*.4).toFixed(1);
        if(r()<.93)put('garagerow',cu,v+rowD/2,[0,-1],L,rowD,hh,.3,1);if(r()<.93)put('garagerow',cu,v+rowD*1.5+.4,[0,1],L,rowD,hh,.3,1);u+=L+4+r()*5}
    }else{
      // a works yard
      front('factory',byLength[0],6,undefined,false,32)||somewhere('factory');for(let k=0;k<2+area/6000;k++)somewhere(k&1?'warehouse':'factory',30,10);somewhere('boiler');somewhere('garages')
    }
    // car parks off the streets and landscaped gardens between the blocks (their sizes and numbers are the city's sliders)
    if(style!==5){
      const wantLots=Math.round(lotsK*area/9000+(lotsK>0?r()*.7:0));
      for(let k=0,got=0;k<40&&got<wantLots;k++){const ks=byLength[r()*n|0],s=sides[ks],Ls=len(ks),w=Math.max(20,Math.round(34*lotSz*(.8+r()*.4))),d=Math.max(17,Math.round(18*lotSz*(.8+r()*.4)));if(Ls<w+16)continue;
        const x=8+w/2+r()*(Ls-16-w),set=2.5+d/2,p=[Q[ks][0]+s.d[0]*x+s.n[0]*set,Q[ks][1]+s.d[1]*x+s.n[1]*set];if(stand('_lot',p,s.n,w,d,.12,5,1.5))got++}
      const wantParks=Math.round(gardenK*area/14000+(gardenK>0?r()*.6:0));
      for(let k=0,got=0;k<40&&got<wantParks;k++){const w=(26+r()*24)*gardenSz,d=(20+r()*18)*gardenSz,t=r()<.5?wild()*2:1.5708+wild()*2;
        if(stand('_park',world((r()-.5)*Math.max(0,W-w-10),(r()-.5)*Math.max(0,D-d-10)),dir(Math.sin(t),Math.cos(t)),w,d,.1,6,2))got++}
    }
    if(style!==5){for(let k=0;k<1+area/9000;k++)somewhere('playground',25);if(r()<.35)somewhere('garages',25)}
    // the small things every estate has: kiosks, a transformer booth, a shop, sometimes a water tower or a boiler house
    if(r()<.6)somewhere('kiosk',20,4);if(r()<.45)somewhere('substation',20,4);if(r()<.35)somewhere('shop',25,6);
    if(r()<.2)somewhere('watertower',20,10);if(style!==5&&r()<.25)somewhere('boilerhouse',25,8)
  }
  // gardens: lawn, a ring path with its own entrances, and dense planting
  for(const o of items.filter(o=>o.type==='_park')){const R=corners(o,-3).map(local);parks.push(o);lawn.push(corners(o,0));
    for(let k=0;k<4;k++)walk(R[k],lerpP(R[k],R[(k+1)%4]),R[(k+1)%4],2.6);
    const step=4.4/Math.max(.4,green);for(let a2=-o.w/2+2;a2<o.w/2-1;a2+=step)for(let b2=-o.d/2+2;b2<o.d/2-1;b2+=step){const c0=Math.cos(o.rot),s0=Math.sin(o.rot),x=a2+(r()-.5)*2.2,y=b2+(r()-.5)*2.2,p=[o.p[0]+x*c0-y*s0,o.p[1]+x*s0+y*c0];
      if(r()<.85&&!paths.some(q=>pathNear(p,q))&&Math.abs(x)<o.w/2-1&&Math.abs(y)<o.d/2-1)trees.push(p)}}
  // footpaths: every entrance, car park and garden is linked to its neighbours and to the street
  if(pathK>0){
    const nodes=[],front=o=>[-Math.sin(o.rot),Math.cos(o.rot)];
    for(const o of items){if(o.type==='_park'){const R=corners(o,-3);for(let k=0;k<4;k++)nodes.push({p:lerpP(R[k],R[(k+1)%4]),kind:'park'});continue}
      const t=BUILD[o.type];if(o.type==='_lot'){const f=front(o);nodes.push({p:[o.p[0]+f[0]*(o.d/2+1.8),o.p[1]+f[1]*(o.d/2+1.8)],kind:'lot'});continue}
      if(!t||!['slab','tower','stalin','school','play'].includes(t.sov))continue;const f=front(o);nodes.push({p:[o.p[0]+f[0]*(o.d/2+2.4),o.p[1]+f[1]*(o.d/2+2.4)],kind:'door'})}
    for(let k=0;k<n;k++)for(const f of[.2,.5,.8]){const sd=sides[k],L=len(k);nodes.push({p:[Q[k][0]+sd.d[0]*L*f+sd.n[0]*1.6,Q[k][1]+sd.d[1]*L*f+sd.n[1]*1.6],kind:'street'})}
    const clear=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let d=2;d<L-1;d+=3){const t=d/L,p=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
      if(toQuad(p,Q)>.05||items.some(o=>{if(o.type==='_park')return false;const[x,y]=toLocal(o,...p);return Math.abs(x)<o.w/2+1.2&&Math.abs(y)<o.d/2+1.2}))return false}return true};
    const pairs=[];for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){if(nodes[i].kind==='street'&&nodes[j].kind==='street')continue;
      const L=Math.hypot(nodes[i].p[0]-nodes[j].p[0],nodes[i].p[1]-nodes[j].p[1]);if(L<90&&L>3)pairs.push([L,i,j])}
    pairs.sort((x,y)=>x[0]-y[0]);const root=nodes.map((_,i)=>i),find=i=>root[i]===i?i:(root[i]=find(root[i])),link=new Map();
    const draw=(i,j)=>{const a2=nodes[i].p,b2=nodes[j].p,L=Math.hypot(b2[0]-a2[0],b2[1]-a2[1]),mid=lerpP(a2,b2),nx=-(b2[1]-a2[1])/L,ny=(b2[0]-a2[0])/L,off=(r()-.5)*Math.min(3,L*.08);
      walk(local(a2),local([mid[0]+nx*off,mid[1]+ny*off]),local(b2),2.8)};
    for(const[L,i,j]of pairs){if(!clear(nodes[i].p,nodes[j].p)){continue}const x=find(i),y=find(j),used=link.get(i)||0;
      if(x!==y){root[x]=y;if(r()<Math.min(1,pathK)){draw(i,j);link.set(i,used+1);link.set(j,(link.get(j)||0)+1)}}
      else if(pathK>1&&L<48&&used<3&&r()<Math.min(1,(pathK-1)*1.1)){draw(i,j);link.set(i,used+1);link.set(j,(link.get(j)||0)+1)}}
  }
  // birches in loose clumps, keeping off walls and paths
  const clump=noiseMaker(block.seed%100000+5),near=(p,[s,e,w])=>{const dx=e[0]-s[0],dy=e[1]-s[1],t=clamp(((p[0]-s[0])*dx+(p[1]-s[1])*dy)/(dx*dx+dy*dy||1));return Math.hypot(p[0]-s[0]-dx*t,p[1]-s[1]-dy*t)<w/2+1.5};
  for(let v=-hy+3;v<hy-2;v+=5.5)for(let u=-hx+3;u<hx-2;u+=5.5){const p=world(u+(r()-.5)*4.5,v+(r()-.5)*4.5),chance=r();
    if(chance>(fbm(clump,p[0]/28,p[1]/28,.6,2)>.52?Math.min(.97,.8*green):Math.min(.6,.07*green))||toQuad(p,Q)>0||paths.some(s=>near(p,s))||items.some(o=>{const[x,y]=toLocal(o,...p);return Math.abs(x)<o.w/2+(o.type==='_park'?0:3)&&Math.abs(y)<o.d/2+(o.type==='_park'?0:3)}))continue;
    trees.push(p)}
  const lotList=items.filter(o=>o.type==='_lot').map(o=>({p:o.p,rot:o.rot,w:o.w,d:o.d,Q:corners(o,0)}));
  return{items:items.filter(o=>o.type[0]!=='_'),paved:paved.concat(lotList.map(l=>l.Q)),lawn,trees,Q,lots:lotList};
}
// a Soviet town drawn as a village: matching blocks standing well back from the road, some square to it,
// some end on and some at a slant, with playgrounds behind
function laySlabs(path,cfg){
  const m=mapM(),S=spline(path.pts,.5),style=STYLES[cfg.style],streets=streetList(),kind=cfg.wall==='style'||!cfg.wall?'none':cfg.wall;
  const seed=cfg.seed*7919+path.id.split('').reduce((n,c)=>n*31+c.charCodeAt(0)|0,0),r=rng(seed),tone=r()*5|0,series=r()<.35?'panel9':'apartment';
  let added=0,hall=cfg.first?style.first:null;
  // tuned parts of the town and the extras (car parks, footpaths, gardens), as for houses along a road
  const zones=cfg.zones||[],walks=[],Zk=(i,k)=>{const q=S[Math.max(0,Math.min(S.length-1,i))],z=zones.find(z=>Math.hypot(q[0]-z.x*m,q[1]-z.y*m)<z.r);return z&&z[k]!==undefined?z[k]:cfg[k]};
  const mk=pts=>{if(walks.length<500)walks.push({...PATHS.path,kind:'path',shape:false,width:1.6,id:newId(),vil:path.id,pts:pts.map(q=>[clamp(q[0]/m,.003,.997),clamp(q[1]/m,.003,.997)])})};
  if((cfg.gardens||0)>0||zones.some(z=>z.gardens>0)){treeType('fruit');treeType('bush')}
  for(const side of cfg.side==='both'?[1,-1]:cfg.side==='left'?[-1]:[1]){
    const row={id:newId(),road:path.id,plots:[]},r2=rng(cfg.seed*613+(side+3)*37+path.id.length*3);let lastDoor=null;
    const station=i=>{i=Math.max(0,Math.min(S.length-1,i));const a=S[Math.max(0,i-8)],b=S[Math.min(S.length-1,i+8)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l*side,(b[0]-a[0])/l*side],off=path.width/2+(cfg.pave||3);return[S[i][0]+n[0]*off,S[i][1]+n[1]*off,n]};
    // puts one building beside the road from sample i, turned by phi and at least back metres in; answers how much road it used
    const place=(type,i,w,d,h,back,phi=0)=>{
      if(Zk(i,'heights'))h=+(h*Zk(i,'heights')).toFixed(1);
      const along=w*Math.abs(Math.cos(phi))+d*Math.abs(Math.sin(phi)),deep=w*Math.abs(Math.sin(phi))+d*Math.abs(Math.cos(phi));
      let j=i+1;const A=station(i);while(j<S.length-1&&Math.hypot(station(j)[0]-A[0],station(j)[1]-A[1])<along)j++;
      const B=station(j),L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<along-1)return 0;
      const t=[(B[0]-A[0])/L,(B[1]-A[1])/L];let k=[-t[1],t[0]];if(k[0]*A[2][0]+k[1]*A[2][1]<0)k=[t[1],-t[0]];
      let bulge=0;for(let s=i;s<=j;s+=4){const q=station(s);bulge=Math.max(bulge,(q[0]-A[0])*k[0]+(q[1]-A[1])*k[1])}
      const C=[(A[0]+B[0])/2+k[0]*(back+bulge+deep/2),(A[1]+B[1])/2+k[1]*(back+bulge+deep/2)];
      const id=newId(),b={type,u:C[0]/m,v:C[1]/m,rot:Math.atan2(k[0],-k[1])+phi,w:+w.toFixed(1),d,h,roof:'flat',blend:cfg.blend,yard:'none',margin:3,yardH:cfg.height,gate:true,row:row.id,plot:id,tone};
      const Q=corners(b,3);if(!plotFree(Q,streets,cfg.maxSlope))return 0;
      const uv=q=>[q[0]/m,q[1]/m];
      row.plots.push({id,a:uv(Q[0]),b:uv(Q[1]),c:uv(Q[2]),d:uv(Q[3]),kind,height:cfg.height,gates:[[.45,.55]],open:false,...(Zk(i,'gardens')>0?{gd:Zk(i,'gardens')}:{})});
      if(!features.rows.includes(row))features.rows.push(row);
      features.buildings.push(b);added++;
      if((Zk(i,'paths')||0)>0&&r2()<Math.min(1,Zk(i,'paths'))){const e=[C[0]-k[0]*deep/2,C[1]-k[1]*deep/2],from=[(A[0]+B[0])/2,(A[1]+B[1])/2];mk([from,e]);if(lastDoor&&Math.hypot(lastDoor[0]-e[0],lastDoor[1]-e[1])<along+60)mk([lastDoor,e]);lastDoor=e}
      return j-i};
    const T=BUILD[series],longest=(i,back,phi,sizes=[T.w[1],T.w[0],32])=>{for(const w of sizes){const used=place(series,i,w,T.d[0],T.h,back,phi);if(used)return{used,w}}return null};
    let i=6,turn=r()*3|0;
    while(i<S.length-3&&features.buildings.length<3000){
      if(cfg.circle&&Math.hypot(S[i][0]-cfg.circle[0]*m,S[i][1]-cfg.circle[1]*m)>cfg.circle[2]){i+=4;continue}
      if((Zk(i,'lots')||0)>0&&typeof DET!=='undefined'&&DET.addLot&&r2()<Zk(i,'lots')*.12){
        const A=station(i),Wd=22+r2()*14,dp=12+r2()*6,b0=8+r2()*6;let j=i+1;while(j<S.length-1&&Math.hypot(station(j)[0]-A[0],station(j)[1]-A[1])<Wd)j++;
        const B=station(j),pt=(P,d)=>[P[0]+P[2][0]*d,P[1]+P[2][1]*d],Q=[pt(A,b0),pt(B,b0),pt(B,b0+dp),pt(A,b0+dp)],uv=q=>[q[0]/m,q[1]/m];
        if(j>i+3&&plotFree(Q,streets,cfg.maxSlope)){const a=DET.addLot(Q.map(uv),{parked:.6,seed:(path.id.length*7+i)%97+1});
          if(a){a.vil=path.id;const lb=features.buildings[features.buildings.length-1];if(lb&&lb.lot===a.id)lb.vil=path.id;
            row.plots.push({id:newId(),a:uv(Q[0]),b:uv(Q[1]),c:uv(Q[2]),d:uv(Q[3]),kind:'none',height:cfg.height,gates:[],open:true,lot:true});if(!features.rows.includes(row))features.rows.push(row);i=j+4;continue}}}
      if(hall&&side===1){const t=BUILD[hall],used=place(hall,i,30,17,t.h,14);if(used){hall=null;i+=used+36;continue}}
      const pick=turn++%3,back=10+r()*16;let used=0;
      if(pick===0){// along the road, with a second block slanting away behind
        const f=longest(i,back,(r()-.5)*.18);
        if(f){used=f.used;if(Zk(i,'density')>.6)longest(i+(r()*30|0),back+T.d[0]+30+r()*8,(r()<.5?-1:1)*(.35+r()*.3),[48,32])}
      }else if(pick===1){// two or three end on to the road
        for(let n=0;n<(Zk(i,'density')>.6?3:2);n++){const f=longest(i+used,10+r()*12+n%2*10,1.5708+(r()-.5)*.16,[48,32]);if(!f)break;used+=f.used+50}
        used=Math.max(0,used-50)
      }else{// a slanting pair with a playground behind
        const lean=(r()<.5?-1:1)*(.4+r()*.25),f=longest(i,12+r()*6,lean,[T.w[0],32]);
        if(f){used=f.used;const g=longest(i+used+16,16+r()*10,-lean,[48,32]);if(g)used+=g.used+16;
          const e=BUILD[turn%2?'kindergarten':'playground'];place(turn%2?'kindergarten':'playground',i+Math.round(used/2),e.w[0],e.d[0],e.h,62+r()*12,(r()-.5)*.9)}
      }
      if(!used){i+=8;continue}
      i+=used+Math.round((10+(1-Zk(i,'density'))*45+r()*8)/.5);
    }
  }
  if(walks.length)features.paths.push(...walks);
  return added;
}
