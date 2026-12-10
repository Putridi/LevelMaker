/* --- cities: a grid of streets over a drawn area, with blocks of buildings between them --- */
// The streets and buildings are ordinary features carrying the city's id. The block plan itself is
// worked out from the city's settings alone, so it comes out the same every time.
const CITY_LIMIT=30000;
let gridCache=new Map();
// blocks the user fine-tuned can be made a park, a square or a built-up block, and moved to another district
// suburbs: the outer ring of a city, built with small detached houses instead of the preset's outskirts
const SUBURB={european:{house:5,cottage:4,shed:.5},oldtown:{cottage:5,house:3,shed:1},italian:{casa:4,villa:3,cottage:2},american:{house:6,cottage:2,shed:.5},modern:{house:5,cottage:3},soviet:{izba:3,izbalog:3,izbaboard:4,banya:.7,shed:1.5},mideast:{flat:2,mudhouse:4,cottage:2},industrial:{cottage:3,house:2,shed:2}};
const suburbMix=k=>SUBURB[k]||{house:5,cottage:3};
const districtOf=(c,t)=>c.suburb>0&&t>=1-c.suburb?3:t<c.core?0:t<(c.core+1.15)/2?1:2;
function tweakBlocks(c,blocks){if(!c.tweaks)return;for(const b of blocks){const tw=c.tweaks[b.i+','+b.j];if(!tw)continue;if(tw.kind)b.kind=tw.kind;if(tw.district!==undefined&&tw.district!=='')b.district=+tw.district}}
function cityGrid(c){
  const m=mapM(),key=[m,c.pts.join(';'),c.preset,c.blockW,c.blockD,c.street,c.avenue,c.every,c.jitter,c.align,c.turn,c.core,c.suburb||0,c.parks,c.squares,c.landmark,c.seed,Object.entries(c.tweaks||{}).map(([k,v])=>k+':'+(v.kind||'')+(v.district??'')).join(',')].join('|');
  const hit=gridCache.get(c.id);if(hit&&hit.key===key)return hit;
  const P=c.pts.map(q=>[q[0]*m,q[1]*m]),r=rng(c.seed*613+101),cx=P.reduce((n,p)=>n+p[0],0)/P.length,cy=P.reduce((n,p)=>n+p[1],0)/P.length;
  let angle=c.turn/57.2958;
  if(c.align){let long=0;P.forEach((a,i)=>{const b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>long){long=l;angle+=0;c._edge=Math.atan2(b[1]-a[1],b[0]-a[0])}});angle+=c._edge;delete c._edge}
  const co=Math.cos(angle),si=Math.sin(angle),world=(a,b)=>[cx+a*co-b*si,cy+a*si+b*co];
  const A=P.map(p=>(p[0]-cx)*co+(p[1]-cy)*si),B=P.map(p=>-(p[0]-cx)*si+(p[1]-cy)*co);
  // street positions across one direction, every few of them an avenue
  const lines=(lo,hi,block)=>{const pos=[lo],wide=[],kind=k=>c.every>0&&k%c.every===Math.floor(c.every/2)?c.avenue:c.street;
    wide.push(kind(0));for(let k=1;pos[k-1]<hi-block*.55&&k<90;k++){wide.push(kind(k));pos.push(pos[k-1]+block*(1+(r()-.5)*(.1+c.jitter*.5))+(wide[k-1]+wide[k])/2)}
    const shift=(lo+hi)/2-(pos[0]+pos[pos.length-1])/2;return{pos:pos.map(v=>v+shift),wide}};
  const X=lines(Math.min(...A),Math.max(...A),c.blockW),Y=lines(Math.min(...B),Math.max(...B),c.blockD),wobble=c.jitter*Math.min(c.blockW,c.blockD)*.75;
  const nodes=X.pos.map(a=>Y.pos.map(b=>world(a+(r()-.5)*wobble,b+(r()-.5)*wobble)));
  const blocks=[],at=new Map();
  for(let i=0;i+1<X.pos.length;i++)for(let j=0;j+1<Y.pos.length;j++){
    const Q=[nodes[i][j],nodes[i+1][j],nodes[i+1][j+1],nodes[i][j+1]],mid=[Q.reduce((n,p)=>n+p[0],0)/4,Q.reduce((n,p)=>n+p[1],0)/4];
    if(!inPoly(mid,P)||Q.some(p=>p[0]<4||p[1]<4||p[0]>m-4||p[1]>m-4))continue;
    const b={i,j,Q,mid,wide:[Y.wide[j],X.wide[i+1],Y.wide[j+1],X.wide[i]],dist:Math.hypot(mid[0]-cx,mid[1]-cy),draw:r(),seed:r()*1e9|0};blocks.push(b);at.set(i+','+j,b)}
  const R=Math.max(1,...blocks.map(b=>b.dist)),spec=CITIES[c.preset];
  for(const b of blocks){const t=b.dist/R;b.district=districtOf(c,t);b.kind=b.draw<c.parks?'park':b.draw<c.parks+c.squares?'square':'built'}
  const inner=blocks.slice().sort((a,b)=>a.dist-b.dist);
  if(c.squares>0&&inner.length>3)inner[0].kind='square';
  if(c.landmark){let k=1;for(const type of spec.landmarks){const b=inner[Math.min(inner.length-1,k)];if(b&&b.kind!=='square'){b.kind='landmark';b.type=type}k+=2}}
  tweakBlocks(c,blocks);
  // streets run along every side of a block that is built
  const streets=[],run=(count,length,node,beside,wide)=>{for(let l=0;l<count;l++){let line=[];const flush=()=>{if(line.length>1)streets.push({pts:line,width:wide[l]});line=[]};
    for(let k=0;k+1<length;k++){if(beside(l,k)){const a=node(l,k),b=node(l,k+1);if(!line.length)line.push(a);for(const t of[.12,.5,.88,1])line.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}else flush()}flush()}};
  run(Y.pos.length,X.pos.length,(j,i)=>nodes[i][j],(j,i)=>at.has(i+','+j)||at.has(i+','+(j-1)),Y.wide);
  run(X.pos.length,Y.pos.length,(i,j)=>nodes[i][j],(i,j)=>at.has(i+','+j)||at.has((i-1)+','+j),X.wide);
  const out={key,P,blocks,streets,centre:[cx,cy]};gridCache.set(c.id,out);return out;
}
// a block pulled in from the middle of each street around it, and a further distance if asked
function blockInner(b,extra){
  const Q=b.Q,side=k=>{const a=Q[k],c=Q[(k+1)%4],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1,n=[-(c[1]-a[1])/l,(c[0]-a[0])/l],s=((b.mid[0]-a[0])*n[0]+(b.mid[1]-a[1])*n[1])<0?-1:1,off=b.wide[k]/2+extra;
    return{p:[a[0]+n[0]*s*off,a[1]+n[1]*s*off],d:[(c[0]-a[0])/l,(c[1]-a[1])/l],n:[n[0]*s,n[1]*s]}},S=[0,1,2,3].map(side),out=[];
  for(let k=0;k<4;k++){const u=S[(k+3)%4],v=S[k],det=u.d[0]*v.d[1]-u.d[1]*v.d[0];if(Math.abs(det)<.05)return null;
    const t=((v.p[0]-u.p[0])*v.d[1]-(v.p[1]-u.p[1])*v.d[0])/det;out.push([u.p[0]+u.d[0]*t,u.p[1]+u.d[1]*t])}
  if(!convex(out)||out.some((p,k)=>{const q=out[(k+1)%4];return(q[0]-p[0])*S[k].d[0]+(q[1]-p[1])*S[k].d[1]<7}))return null;
  return{Q:out,sides:S};
}
// a car park the city's Soviet layout asked for: a real car park (bays, cars, lamps) that goes when the city is laid again
function makeLot(c,block,L){if(typeof DET==='undefined'||!DET.addLot)return;const m=mapM(),a=DET.addLot(L.Q.map(q=>[q[0]/m,q[1]/m]),{parked:c.lotFill??.7,seed:block.seed%97+1});
  if(a){a.cityLot=c.id;const b=features.buildings[features.buildings.length-1];if(b&&b.lot===a.id)b.cityLot=c.id}}
function dropCity(c){
  if(features.details){const gone=new Set(features.details.filter(d=>d.cityLot===c.id).map(d=>d.id));if(gone.size){features.details=features.details.filter(d=>!gone.has(d.id));features.buildings=features.buildings.filter(b=>!gone.has(b.lot))}}
  for(const p of features.paths.filter(p=>p.city===c.id))removeRows(p.id);
  features.paths=features.paths.filter(p=>p.city!==c.id);features.buildings=features.buildings.filter(b=>b.city!==c.id);
}
function layCity(c){
  const m=mapM(),spec=CITIES[c.preset],g=cityGrid(c),water=+$('water').value*maxH()+.4;
  // whatever stood where the blocks are going makes way
  const covered=(u,v)=>g.blocks.some(b=>toQuad([u*m,v*m],b.Q)===0);
  features.buildings=features.buildings.filter(o=>o.base||o.city||!covered(o.u,o.v));
  for(const row of features.rows)removePlots(row,p=>covered((p.a[0]+p.c[0])/2,(p.a[1]+p.c[1])/2));
  const others=features.paths.filter(p=>p.city!==c.id&&!isDug(p)).map(p=>({line:spline(p.pts,2),half:p.width/2}));
  for(const s of g.streets){const p={...PATHS.road,kind:'road',width:s.width,shoulder:3,grade:14,smooth:20,surface:s.width<6?spec.surface:spec.surface==='Gravel'?'Gravel':'Asphalt',id:newId(),city:c.id,pts:s.pts.map(q=>q.map(v=>+clamp(v/m,.002,.998).toFixed(6)))};features.paths.push(p)}
  let added=0,full=false;
  const clear=b=>{const box=corners(b,.2),reach=Math.hypot(b.w,b.d)/2;if(overBase(box))return false;
    for(const q of box.concat([[b.u*m,b.v*m]]))if(heightAtM(...q)*maxH()<water-2*(c.flatten>0))return false;
    for(const s of others)for(const q of s.line){if(Math.abs(q[0]-b.u*m)>reach+s.half||Math.abs(q[1]-b.v*m)>reach+s.half)continue;const[lx,ly]=toLocal(b,...q);if(Math.hypot(Math.max(0,Math.abs(lx)-b.w/2),Math.max(0,Math.abs(ly)-b.d/2))<s.half+1)return false}
    return true};
  // a huge city is thinned evenly instead of being filled block by block until the limit runs out (which left the rest empty)
  let est=0;for(const block of g.blocks){if(block.kind==='park'||block.kind==='square'||block.kind==='landmark')continue;const q=block.Q;if(!q||q.length<3)continue;for(let k=0;k<q.length;k++)est+=Math.hypot(q[(k+1)%q.length][0]-q[k][0],q[(k+1)%q.length][1]-q[k][1])/14}
  const thin=est*c.fill>CITY_LIMIT*.9?CITY_LIMIT*.9/(est*c.fill):1;
  for(const block of g.blocks){
    if(block.kind==='park')continue;
    const inner=blockInner(block,c.pave);if(!inner)continue;
    const{Q,sides}=inner,r=rng(block.seed),placed=[],tw=(c.tweaks&&c.tweaks[block.i+','+block.j])||{},fill=tw.fill??c.fill*(block.district===3?(spec.micro?.8:.93):1),gap=(block.district===3?(spec.micro?22:Math.min(Math.max(spec.gap*2,4),5)):spec.gap)*(tw.gap??1);
    const span=k=>Math.hypot(Q[(k+1)%4][0]-Q[k][0],Q[(k+1)%4][1]-Q[k][1]),across=Math.min((span(0)+span(2))/2,(span(1)+span(3))/2);
    const put=(type,x,y,rot,w,d,h)=>{if(added>=CITY_LIMIT){full=true;return false}const t=BUILD[type],b={type,u:x/m,v:y/m,rot,w:+w.toFixed(1),d:+d.toFixed(1),h:+h.toFixed(1),roof:t.roof,blend:3,yard:'none',margin:0,yardH:1.8,gate:false,city:c.id};
      const box=corners(b,-.15);if(box.some(q=>toQuad(q,Q)>.8)||placed.some(o=>overlap(box,o))||!clear(b))return false;placed.push(corners(b,.1));features.buildings.push(b);added++;return true};
    const tall=(type,district)=>{const t=BUILD[type];if(!t.hv)return t.h;const h=lerp(...t.hv,r())*(tw.heights??c.heights)*[1.12,.95,.82,.7][district];return Math.max(3.2,Math.round(h/3.3)*3.3)};
    const facing=k=>Math.atan2(sides[k].n[0],-sides[k].n[1]);
    if(block.kind==='square'||block.kind==='landmark'){
      const type=block.kind==='landmark'?block.type:r()<.5?'fountain':'monument',t=BUILD[type],w=Math.min((t.w[0]+t.w[1])/2,span(0)-5),d=t.round?w:Math.min((t.d[0]+t.d[1])/2,(span(1)+span(3))/2-5);
      if(w>4&&d>4)put(type,block.mid[0],block.mid[1],facing(0),w,d,t.h);
      if(block.kind==='square'&&across>30)for(let k=0;k<8;k++){const a=k/8*6.283+.4,reach=across*.3;put('stall',block.mid[0]+Math.cos(a)*reach,block.mid[1]+Math.sin(a)*reach,a+1.57,3.6,2.8,2.5)}
      continue}
    const mix=Object.entries(block.district===3?suburbMix(c.preset):spec.districts[block.district]),total=mix.reduce((n,e)=>n+e[1],0),pick=libMix(tw.lib!==undefined?{...c,lib:tw.lib}:c,r,()=>{let k=r()*total;for(const[t,w]of mix)if((k-=w)<=0)return t;return mix[0][0]});
    // a garage cooperative: back-to-back rows of lock-ups round a lane, as on the edges of Soviet estates
    let coop=false;
    if(block.district===3&&across>50&&(c.subGar??(spec.micro?.2:0))>0&&r()<(c.subGar??.2)){coop=true;const a=sides[0].d,n=sides[0].n,cx=block.mid[0],cy=block.mid[1];
      for(const[off,flip]of[[-12,0],[-6,1],[6,0],[12,1]]){const w=34,sh=0;
        put('garagerow',cx+a[0]*sh+n[0]*off,cy+a[1]*sh+n[1]*off,facing(0)+(flip?Math.PI:0),w,6,2.8)}}
    // suburb plots: rows of fenced plots, one house in the middle of each, with a gravel lane between the back rows
    if(block.district===3&&across>40){
      let kk=0;for(let k=1;k<Q.length;k++)if(span(k)>span(kk))kk=k;
      const A=Q[kk],B=Q[(kk+1)%Q.length],L=Math.hypot(B[0]-A[0],B[1]-A[1])||1;let ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L,vx=-uy,vy=ux;
      if(vx*(block.mid[0]-A[0])+vy*(block.mid[1]-A[1])<0){vx=-vx;vy=-vy}
      const pu=Q.map(p=>(p[0]-A[0])*ux+(p[1]-A[1])*uy),pv=Q.map(p=>(p[0]-A[0])*vx+(p[1]-A[1])*vy),u0=Math.min(...pu),v0=Math.min(...pv),Wd=Math.max(...pu)-u0,Dp=Math.max(...pv)-v0;
      const fillRatio=areaOf(Q)/(Wd*Dp),lane=(c.subLane??true)&&Dp>=70&&Wd>=60&&fillRatio>.8,pd=lane?(Dp-6)/4:Dp/2;
      const P=(a,b)=>[A[0]+ux*(u0+a*Wd)+vx*(v0+b),A[1]+uy*(u0+a*Wd)+vy*(v0+b)];
      const rows=lane?[[0,pd,0],[pd,2*pd,1],[2*pd+6,3*pd+6,0],[3*pd+6,Dp,1]]:[[0,pd,0],[pd,Dp,1]];
      if(lane){const lb=2*pd+3;features.paths.push({...PATHS.road,kind:'road',width:5,shoulder:2,grade:14,smooth:20,surface:spec.micro?'Gravel':spec.surface,id:newId(),city:c.id,pts:[0,.5,1].map(a=>P(a,lb).map(v=>+clamp(v/m,.002,.998).toFixed(6)))})}
      const faceLow=Math.atan2(vx,-vy),cols=Math.max(1,Math.round(Wd/(c.subPlot??(spec.micro?28:26)))),cw=Wd/cols;
      for(const[b0,b1,hi]of rows)for(let ci=0;ci<cols;ci++){
        if(r()<(c.subEmpty??.06))continue;
        const type=pick(),t=BUILD[type];if(t.round||t.w[0]>cw-8)continue;
        const sz=c.subSize??(spec.micro?1.4:1),w=Math.min(lerp(...t.w,r())*sz,cw-10),d=Math.min(lerp(...t.d,r())*sz,b1-b0-8);if(w<5||d<5)continue;
        const[x,y]=P((ci+.5)/cols+(r()-.5)*.02,(b0+b1)/2);
        const rot=faceLow+(hi?Math.PI:0)+(r()-.5)*.08;
        if(put(type,x,y,rot,w,d,tall(type,3))){const bb=features.buildings[features.buildings.length-1],yardM=Math.max(3,Math.min((cw-w)/2,(b1-b0-d)/2)-1.5);bb.yard=c.subFence??'fence';bb.margin=+Math.max(2,yardM*(c.subYard??1)).toFixed(1);bb.yardH=c.subFenceH??1.4;bb.gate=true;
          // outbuildings stand at the back of the plot (a separate random stream, so the houses do not move)
          const orng=rng(block.seed*7+ci*131+Math.round(b0)),outs=spec.micro?['shed','banya','garage']:['shed','garage'];let nOut=0;
          while(nOut<(c.subOutMax??2)&&orng()<(c.subOut??.5)){nOut++;const ot=outs[orng()*outs.length|0],T=BUILD[ot],ow=lerp(...T.w,orng()),od=lerp(...T.d,orng());
            const back=hi?b0+3+od/2:b1-3-od/2,side=(orng()<.5?-1:1)*Math.max(0,cw/2-ow/2-2)*(.3+orng()*.7);
            const[ox,oy]=P((ci+.5)/cols,back);put(ot,ox+ux*side,oy+uy*side,rot,ow,od,T.h)}}}
      continue}
    // buildings stand round the edge of the block, doors to the street
    for(const k of[0,2,1,3]){const s=sides[k],from=Q[k],len=span(k);let at=0,fails=0;
      while(at<len-4.5&&fails<40){
        const type=pick(),t=BUILD[type],most=Math.max(5,across/2-.4);
        let w=lerp(...t.w,r()),d=Math.min(lerp(...t.d,r()),most);w=Math.min(w,len-at);
        if(t.round)w=d=Math.min(w,d);
        if(w<Math.min(t.w[0]*.6,6)||d<Math.min(t.d[0]*.55,6)){fails++;at+=1.5;continue}
        if(r()>fill*thin){at+=w+gap;continue}
        const x=from[0]+s.d[0]*(at+w/2)+s.n[0]*d/2,y=from[1]+s.d[1]*(at+w/2)+s.n[1]*d/2;
        // suburbs: each house sits back a different distance and a little turned, with the odd empty plot
        const sub=block.district===3,back=sub?r()*(spec.micro?16:7):0,yaw=sub?(r()-.5)*(spec.micro?.55:.3):0;
        if(sub&&r()<.1){at+=w+gap;continue}
        if(put(type,x+s.n[0]*back,y+s.n[1]*back,facing(k)+yaw,w,d,tall(type,block.district)))at+=w+(t.apart?Math.max(4,gap*1.5):gap*(.5+r()));else{at+=2;fails++}
      }
    }
    // deep suburb blocks get a second row of houses behind the first, so big blocks do not stay empty
    if(block.district===3&&across>60)for(let rowOff=20;rowOff<across/2-8;rowOff+=spec.micro?36:18)for(const k of block.poly?[...Q.keys()]:[0,2,1,3]){const s=sides[k],from=Q[k],len=span(k);let at=8,fails=0;
      while(at<len-14&&fails<20){const type=pick(),t=BUILD[type];const w=Math.min(lerp(...t.w,r()),len-at-8),d=lerp(...t.d,r());
        if(w<5||d<5){fails++;at+=2;continue}
        if(r()<(spec.micro?.5:.25)){at+=w+gap;continue}
        const off=rowOff+r()*6,x=from[0]+s.d[0]*(at+w/2)+s.n[0]*(off+d/2),y=from[1]+s.d[1]*(at+w/2)+s.n[1]*(off+d/2);
        if(put(type,x,y,facing(k)+(r()-.5)*.35,w,d,tall(type,3)))at+=w+gap*(.7+r());else{at+=3;fails++}}}
    // big blocks get something in the middle
    if(across>70&&block.district<2){const type=pick(),t=BUILD[type];put(type,block.mid[0],block.mid[1],facing(0),Math.min(t.w[0],across*.3),Math.min(t.d[0],across*.3),tall(type,block.district))}
  }
  if(c.join)joinCity(c);
  $('fnote').textContent=`City laid out: ${g.blocks.length} blocks, ${added.toLocaleString()} buildings.`+(thin<1?` The area is very large, so buildings were thinned to ${Math.round(thin*100)}% everywhere to stay under ${CITY_LIMIT.toLocaleString()}. Split it into two cities for full density.`:'')+(full?` Stopped at ${CITY_LIMIT.toLocaleString()}: draw a smaller area or make a second city.`:'')+(g.blocks.length?'':' The area is too small for this block size.');
}
// one road from the edge of the city to the nearest road outside it
function joinCity(c){
  const m=mapM(),g=cityGrid(c),outside=features.paths.filter(p=>!p.city&&!p.base&&!p.forest&&!isDug(p));
  if(!outside.length)return;
  let best=null;
  const ends=g.streets.flatMap(s=>[s.pts[0],s.pts[s.pts.length-1]]);
  for(const p of outside)for(const q of spline(p.pts,6)){if(inPoly(q,g.P))continue;for(const e of ends){const d=Math.hypot(q[0]-e[0],q[1]-e[1]);if(!best||d<best.d)best={d,from:e,to:q}}}
  if(best&&best.d>6&&best.d<600)features.paths.push({...PATHS.road,kind:'road',width:7,id:newId(),city:c.id,pts:[best.from,best.to].map(q=>q.map(v=>+clamp(v/m,.002,.998).toFixed(6)))});
}
function addCity(pts,settings){const c={...settings,id:newId(),pts};features.cities.push(c);cityTreeTypes(c);strip();layCity(c);return c}
function relayoutCity(c){strip();dropCity(c);cityTreeTypes(c);layCity(c)}
// cities stand on gently sloping ground: the area is eased towards one even plane
function shapeCities(){
  const cell=cellM(),mh=maxH(),dry=+$('water').value*mh+.8;
  for(const c of features.cities){
    if(!(c.flatten>0))continue;
    const g=cityGrid(c);if(!g.blocks.length)continue;
    const P=g.P,[cx,cy]=g.centre,pts=g.blocks.flatMap(b=>[b.mid,...b.Q]),h=pts.map(p=>heightAtM(...p)*mh),mean=h.reduce((a,b)=>a+b,0)/h.length;
    let xx=0,xy=0,yy=0,xh=0,yh=0;pts.forEach((p,i)=>{const x=p[0]-cx,y=p[1]-cy,z=h[i]-mean;xx+=x*x;xy+=x*y;yy+=y*y;xh+=x*z;yh+=y*z});
    const det=xx*yy-xy*xy||1;let sx=(xh*yy-yh*xy)/det,sy=(yh*xx-xh*xy)/det;const steep=Math.hypot(sx,sy);if(steep>.045){sx*=.045/steep;sy*=.045/steep}
    let flat=(x,y)=>mean+sx*(x-cx)+sy*(y-cy),reachCap=110;
    // a big city on hilly ground cannot lie on one plane: that cuts cliffs hundreds of metres high round its edge. It follows the land instead,
    // smoothed over a few hundred metres so streets stay gentle.
    {const bx0=Math.min(...pts.map(p=>p[0])),bx1=Math.max(...pts.map(p=>p[0])),by0=Math.min(...pts.map(p=>p[1])),by1=Math.max(...pts.map(p=>p[1]));
      if(Math.max(bx1-bx0,by1-by0)>1200){const S=Math.max(200,Math.min(400,(bx1-bx0+by1-by0)/40)),gx0=bx0-S,gy0=by0-S,nx=Math.ceil((bx1-bx0+2*S)/S)+1,ny=Math.ceil((by1-by0+2*S)/S)+1,G=new Float32Array(nx*ny);
        for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let t=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)t+=heightAtM(Math.max(0,gx0+i*S+a*S/2),Math.max(0,gy0+j*S+b*S/2))*mh;G[j*nx+i]=t/25}
        reachCap=260;flat=(x,y)=>{const u=clamp((x-gx0)/S,0,nx-1.001),v=clamp((y-gy0)/S,0,ny-1.001),i=u|0,j=v|0,fu=u-i,fv=v-j;return lerp(lerp(G[j*nx+i],G[j*nx+i+1],fu),lerp(G[(j+1)*nx+i],G[(j+1)*nx+i+1],fu),fv)}}}
    const lo=Math.min(...pts.map(p=>flat(p[0],p[1]))),lift=Math.max(0,dry-lo),plane=(x,y)=>flat(x,y)+lift;
    let off=0;pts.forEach((p,i)=>off=Math.max(off,Math.abs(h[i]-plane(...p))));
    const reach=clamp(off*1.6+c.blend,Math.max(c.blend,cell*3),reachCap),quads=g.blocks.map(b=>b.Q),spill=Math.max(c.street,c.avenue)/2+4;
    const all=quads.flat(),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),x0=Math.max(0,Math.floor((Math.min(...xs)-reach-spill)/cell)),x1=Math.min(N-1,Math.ceil((Math.max(...xs)+reach+spill)/cell)),y0=Math.max(0,Math.floor((Math.min(...ys)-reach-spill)/cell)),y1=Math.min(N-1,Math.ceil((Math.max(...ys)+reach+spill)/cell));
    // distance to the nearest block, looked up through a coarse grid
    const B=Math.max(40,reach+spill),bins=new Map(),cellOf=(x,y)=>Math.floor(x/B)*100003+Math.floor(y/B);
    for(const Q of quads){const k=cellOf((Q[0][0]+Q[2][0])/2,(Q[0][1]+Q[2][1])/2);(bins.get(k)||bins.set(k,[]).get(k)).push(Q)}
    for(let gy=y0;gy<=y1;gy++)for(let gx=x0;gx<=x1;gx++){const x=gx*cell,y=gy*cell;let d=1e9;
      const bx=Math.floor(x/B),by=Math.floor(y/B);
      for(let i=bx-2;i<=bx+2&&d>0;i++)for(let j=by-2;j<=by+2&&d>0;j++){const list=bins.get(i*100003+j);if(list)for(const Q of list){const e=toQuad([x,y],Q);if(e<d)d=e;if(!d)break}}
      d=Math.max(0,d-spill);if(d>=reach)continue;
      const k=gy*N+gx,w=c.flatten*(1-sstep(0,reach,d));H[k]=clamp(lerp(H[k],plane(x,y)/mh,w))}
  }
}
// pavement and park grass
function cityGround(){
  for(const c of features.cities){const paved=surfaceIndex(c.ground),grass=surfaceIndex('Orchard grass');
    for(const b of cityGrid(c).blocks){const inner=blockInner(b,0);if(!inner)continue;const surface=b.kind==='park'||b.district===3?grass:paved;
      eachInside(inner.Q,i=>{built[i]=1;if(soft[i]||surfW[i]<.6){surfW[i]=.93;surfM[i]=surface;soft[i]=1}})}}
}
function cityTreeTypes(c){if(c.parks>0||c.trees){treeType(CITIES[c.preset].tree);treeType('bush')}}
// park planting and rows of street trees
function cityTrees(out){
  const m=mapM(),water=+$('water').value*maxH()+.3,has=k=>foliage.types.find(t=>t.name===TREES[k][0]),start=out.length;
  for(const c of features.cities){const tree=has(CITIES[c.preset].tree),bush=has('bush'),r=rng(c.seed*71+13);
    const add=(x,y,t,size)=>{const chance=r(),turn=r()*360|0;if(!t||out.length-start>=14000||x<1||y<1||x>m-1||y>m-1)return;const i=cellAt(x,y);if(occ[i]||onRoad(i)||heightAtM(x,y)*maxH()<water)return;out.push([+(x/m).toFixed(6),+(y/m).toFixed(6),t.id,+(size*(.8+chance*.4)).toFixed(2),turn])};
    for(const b of cityGrid(c).blocks){
      const tw=(c.tweaks&&c.tweaks[b.i+','+b.j])||{},tf=tw.trees??1;
      if(b.kind==='park'){const inner=blockInner(b,2);if(!inner)continue;const xs=inner.Q.map(p=>p[0]),ys=inner.Q.map(p=>p[1]);
        const stp=8/Math.max(.5,Math.min(2,tf));
        for(let y=Math.min(...ys);y<Math.max(...ys);y+=stp)for(let x=Math.min(...xs);x<Math.max(...xs);x+=stp){const p=[x+r()*6,y+r()*6];if(tf<1&&r()>tf)continue;if(toQuad(p,inner.Q)===0)add(...p,r()<.7?tree:bush,r()<.5?.75:1)}}
      else if(b.district===3&&b.kind==='built'&&tf*(c.subTrees??1)>0){const inner=blockInner(b,2);if(inner){const xs=inner.Q.map(p=>p[0]),ys=inner.Q.map(p=>p[1]);
        for(let y=Math.min(...ys);y<Math.max(...ys);y+=9/Math.min(2,tf*(c.subTrees??1)))for(let x=Math.min(...xs);x<Math.max(...xs);x+=9/Math.min(2,tf*(c.subTrees??1))){const p=[x+r()*7,y+r()*7];if(r()<(CITIES[c.preset].micro?.07:.6)&&toQuad(p,inner.Q)===0)add(...p,r()<.7?tree:bush,r()<.5?.7:.95)}}
        if(c.trees&&(c.streetTrees??1)*tf>0&&c.pave>=1.5){const line=blockInner(b,Math.min(1.1,c.pave/2)),step=13/((c.streetTrees??1)*Math.max(.15,tf));if(line)for(let k=0;k<4;k++){const a=line.Q[k],e=line.Q[(k+1)%4],len=Math.hypot(e[0]-a[0],e[1]-a[1]);for(let s=6;s<len-5;s+=step)add(lerp(a[0],e[0],s/len),lerp(a[1],e[1],s/len),tree,.55)}}}
      else if(c.trees&&(c.streetTrees??1)*tf>0&&c.pave>=1.5){const line=blockInner(b,Math.min(1.1,c.pave/2)),step=13/((c.streetTrees??1)*Math.max(.15,tf));if(!line)continue;
        for(let k=0;k<4;k++){const a=line.Q[k],e=line.Q[(k+1)%4],len=Math.hypot(e[0]-a[0],e[1]-a[1]);for(let s=6;s<len-5;s+=step)add(lerp(a[0],e[0],s/len),lerp(a[1],e[1],s/len),tree,.55)}}
    }
  }
}
const SOV_LAYOUTS=[['mixed','Mixed (varies by block)'],['rows','Parallel rows of slabs'],['slant','Slanted rows'],['ends','Ends on to the street'],['towers','Towers in parkland'],['courtyard','Round a courtyard']];
// which block of a city is under a map point (metres), as the key its tweaks are stored under
function cityBlockAt(c,X,Y){const b=cityGrid(c).blocks.find(b=>toQuad([X,Y],b.Q)===0);return b?b.i+','+b.j:null}
// Fine-tune a block: the block clicked in the selected city gets its own layout, rotation, spacing, height and greenery
function blockPanel(o,kit){
  const{range,choose,button,head,apply}=kit,para=t=>el('p',{textContent:t});
  const micro=!!CITIES[o.preset].micro;
  const key=sel&&sel.block;
  if(!key)return[head('Fine-tune a block'),para('Click a block of this city (the area between streets) to give it its own look: what it is, height, density, trees'+(micro?', rotation and car parks':'')+'.')];
  const T=()=>(o.tweaks||(o.tweaks={}))[key]||(o.tweaks[key]={}),G=k=>o.tweaks&&o.tweaks[key]&&o.tweaks[key][k];
  const prox={get layout(){return G('layout')||''},set layout(v){T().layout=v},get turn(){return G('turn')||0},set turn(v){T().turn=v},get mix(){return G('mix')??o.turnMix??0},set mix(v){T().mix=v},
    get rowGap(){return G('rowGap')||o.rowGap||0},set rowGap(v){T().rowGap=v},get heights(){return G('heights')??o.heights??1},set heights(v){T().heights=v},get lots(){return G('lots')??o.lots??.6},set lots(v){T().lots=v},get gardens(){return G('gardens')??o.gardens??.5},set gardens(v){T().gardens=v},get paths(){return G('paths')??o.pathDensity??1},set paths(v){T().paths=v},get greenery(){return G('greenery')??o.greenery??1},set greenery(v){T().greenery=v}};
  const gen={get kind(){return G('kind')||''},set kind(v){T().kind=v||undefined},get district(){return G('district')??''},set district(v){T().district=v===''?undefined:+v},get fill(){return G('fill')??o.fill},set fill(v){T().fill=v},get gap(){return G('gap')??1},set gap(v){T().gap=v},get trees(){return G('trees')??1},set trees(v){T().trees=v},get lib(){return G('lib')??o.lib??0},set lib(v){T().lib=v}};
  const common=[choose('This block is',[['','As the city planned it'],['built','Built-up'],['park','A park'],['square','A square']],gen.kind,v=>gen.kind=v),choose('District',[['','As the city planned it'],['0','Downtown'],['1','Middle'],['2','Outskirts'],['3','Suburb (small houses)']],String(gen.district),v=>gen.district=v)];
  // saved and built-in tunings that can be put on any block of any city
  const BLOCK_PRESETS={'Dense downtown':{district:0,fill:1,heights:1.5,gap:.6,trees:.5},'Quiet outskirts':{district:2,fill:.5,heights:.7,gap:1.6,trees:1.5},'Park':{kind:'park',trees:1.4},'Open square':{kind:'square'},
    ...(micro?{'Green courtyards':{greenery:1.6,gardens:1.5,paths:1.2,lots:.4},'Car parks and garages':{lots:1.7,gardens:.3,paths:.8},'Tall slabs in rows':{layout:'rows',heights:1.6,mix:0,turn:0}}:{})};
  const presetRow=window.Studio&&Studio.presets?[Studio.presets('block',{label:'Block',builtIn:BLOCK_PRESETS,get:()=>({...((o.tweaks&&o.tweaks[key])||{})}),set:d=>apply(()=>{(o.tweaks||(o.tweaks={}))[key]=JSON.parse(JSON.stringify(d))})})]:[];
  const start=[head('Fine-tune this block'),...presetRow,para('Only the highlighted block changes. The rest follow the city settings above.'),...common];
  if(!micro)return[...start,range('Building height',.4,2.5,.05,prox,'heights','×'),range('Built-up',0,1,.05,gen,'fill'),range('Building spacing',.3,3,.05,gen,'gap','×'),range('Trees',0,2,.05,gen,'trees','×'),range('Library buildings mixed in',0,1,.05,gen,'lib'),
    el('div',{className:'row'},button('Same as the rest of the city',()=>apply(()=>{if(o.tweaks)delete o.tweaks[key]})))];
  return[...start,choose('Block layout',[['','Same as the city'],...SOV_LAYOUTS],prox.layout,v=>prox.layout=v),
    range('Turn the rows',-90,90,5,prox,'turn','°'),range('Mix of directions',0,1,.05,prox,'mix'),range('Row spacing (0 = automatic)',0,90,2,prox,'rowGap',' m'),range('Building height',.4,2.5,.05,prox,'heights','×'),range('Greenery',.2,2,.05,prox,'greenery','×'),range('Car parks',0,2,.05,prox,'lots'),range('Gardens',0,2,.05,prox,'gardens'),range('Footpaths',0,1.6,.05,prox,'paths'),
    el('div',{className:'row'},button('Same as the rest of the city',()=>apply(()=>{if(o.tweaks)delete o.tweaks[key]})))]}
// the street-details area that belongs to a city (made on demand), or the defaults a new city will get
function parkingOf(c){const area=()=>c.id&&features.details.find(d=>d.owner===c.id);
  return{get parked(){return(area()||opt.detail).parked??.45},set parked(v){let a=area();if(!a&&c.id&&c.details!==false)a=DET.add(c.pts,opt.detail,{theme:'auto',owner:c.id});(a||opt.detail).parked=v;if(!c.id)opt.detail.parked=v}}}
function cityPanel(kit,live,rows){
  const{range,choose,tick,button,head,apply,names}=kit,o=sel&&sel.o,para=t=>el('p',{textContent:t});
  const fields=c=>[choose('City type',names(CITIES),c.preset,v=>Object.assign(c,cityType(v))),
    head('Streets'),range('Block width',24,200,2,c,'blockW',' m'),range('Block depth',20,180,2,c,'blockD',' m'),range('Street width',3,20,.5,c,'street',' m'),range('Avenue width',6,40,1,c,'avenue',' m'),range('Avenue every',0,8,1,c,'every',' streets'),range('Crooked streets',0,.6,.02,c,'jitter'),tick('Line up with the longest edge',c,'align'),range('Turn the grid',-90,90,1,c,'turn','°'),range('Pavement',0,12,.5,c,'pave',' m'),
    head('Buildings'),range('Downtown size',0,1,.05,c,'core'),range('Suburbs (small houses)',0,.6,.02,c,'suburb'),head((c.subPlot??=CITIES[c.preset].micro?28:26,c.subSize??=CITIES[c.preset].micro?1.4:1,c.subEmpty??=.06,c.subOut??=.5,c.subOutMax??=2,c.subFence??='fence',c.subFenceH??=1.4,c.subYard??=1,c.subTrees??=1,c.subGar??=CITIES[c.preset].micro?.2:0,c.subLane??=true,'Suburb plots')),range('Plot width',16,60,2,c,'subPlot',' m'),range('House size',.6,1.5,.05,c,'subSize','×'),range('Empty plots',0,.5,.02,c,'subEmpty'),range('Outbuildings (share of plots)',0,1,.05,c,'subOut'),range('Most outbuildings per plot',1,4,1,c,'subOutMax'),choose('Plot boundary',[['fence','Fences'],['wall','Walls'],['hedge','Hedges'],['none','None']],c.subFence??'fence',v=>c.subFence=v),range('Boundary height',.6,2.4,.1,c,'subFenceH',' m'),range('Yard size',.4,1.5,.05,c,'subYard','×'),range('Garden trees',0,2,.1,c,'subTrees','×'),range('Garage clusters (share of blocks)',0,.6,.02,c,'subGar'),tick('Lane through deep blocks',c,'subLane'),range('Building height',.4,2,.05,c,'heights','×'),range('Built-up',.3,1,.05,c,'fill'),range('Parks',0,.6,.01,c,'parks'),range('Squares',0,.4,.01,c,'squares'),tick('Landmarks',c,'landmark'),tick('Street trees',c,'trees'),...libFields(range,choose,c),
    ...(CITIES[c.preset].micro?(c.layout??='mixed',c.rowGap??=0,c.greenery??=1,c.turnMix??=0,c.lots??=.6,c.lotSize??=1,c.lotFill??=.7,c.gardens??=.5,c.gardenSize??=1,c.pathDensity??=1,[head('Soviet microdistrict'),choose('Block layout',SOV_LAYOUTS,c.layout,v=>c.layout=v),range('Row spacing (0 = automatic)',0,90,2,c,'rowGap',' m'),range('Mix of directions',0,1,.05,c,'turnMix'),range('Layout seed',0,99,1,c,'seed'),head('Car parks, gardens and paths'),range('Car parks',0,2,.05,c,'lots'),range('Car park size',.5,2.5,.05,c,'lotSize','×'),range('Cars in car parks',0,1,.05,c,'lotFill'),range('Gardens',0,2,.05,c,'gardens'),range('Garden size',.5,2.5,.05,c,'gardenSize','×'),range('Footpaths between buildings',0,1.6,.05,c,'pathDensity'),range('Greenery',.2,2,.05,c,'greenery','×')]):[]),
    // cars parked along the kerbs are the city's street details (its "parked" setting), so this slider drives those
    ...((c.streetTrees??=1),[head('Street life'),range('Roadside parking',0,1,.05,parkingOf(c),'parked'),range('Street tree density',0,2.5,.1,c,'streetTrees','×')]),
    head('Ground'),range('Level the ground',0,1,.05,c,'flatten'),range('Blend into the land',0,80,5,c,'blend',' m'),choose('Pavement surface',['Pavement','Dirt','Gravel','Sand','Mud'].map(n=>[n,n]),c.ground,v=>c.ground=v),tick('Join to a road outside',c,'join'),range('Layout seed',0,99,1,c,'seed')];
  if(live){if(sel.type!=='cities')return false;rows.push(head('Selected city'),...fields(o),para('Changing a city builds it again. Drag its corners to reshape it.'),el('div',{className:'row'},button('New random layout',()=>apply(()=>o.seed=(o.seed+1)%100))));return true}
  if(tool!=='fcity')return false;
  rows.push(head('New city'),...fields(opt.city),para('Draw round the area, then right-click. A few hundred metres across is a good start.'),el('div',{className:'row'},button('Build city',finishDraft)));return true;
}
