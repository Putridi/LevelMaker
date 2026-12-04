/* --- natural street plans: a few long roads cross the town at odd angles, and the land between them
   is cut again and again by side streets, so blocks differ in size and shape and streets meet in T-junctions --- */
const isNatural=c=>c.natural??!!CITIES[c.preset].micro;
function hullOf(P){
  const s=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const half=list=>{const h=[];for(const p of list){while(h.length>1&&cross(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}h.pop();return h};
  return half(s).concat(half(s.slice().reverse()));
}
const centreOf=V=>[V.reduce((n,p)=>n+p[0],0)/V.length,V.reduce((n,p)=>n+p[1],0)/V.length];
// how far a shape reaches along a direction
const reachAlong=(V,d)=>{const v=V.map(p=>p[0]*d[0]+p[1]*d[1]);return[Math.min(...v),Math.max(...v)]};
function narrowest(V){let best=1e9;V.forEach((a,i)=>{const b=V[(i+1)%V.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1)return;const s=reachAlong(V,[-(b[1]-a[1])/l,(b[0]-a[0])/l]);best=Math.min(best,s[1]-s[0])});return best}
// cuts a convex piece by the line through p along d; the new edges carry a street of the given width
function cutPiece(piece,p,d,width){
  const{V,E}=piece,side=V.map(v=>d[0]*(v[1]-p[1])-d[1]*(v[0]-p[0]));
  if(side.every(s=>s>=-.5)||side.every(s=>s<=.5))return null;
  const ends=[],parts=[1,-1].map(sign=>{const out={V:[],E:[]};
    V.forEach((a,i)=>{const j=(i+1)%V.length,b=V[j],s=side[i]*sign,t=side[j]*sign;
      if(s>=0){out.V.push(a);out.E.push(E[i])}
      if(s>=0&&t<0||s<0&&t>0){const k=side[i]/(side[i]-side[j]),x=[lerp(a[0],b[0],k),lerp(a[1],b[1],k)];out.V.push(x);out.E.push(s>=0?width:E[i]);if(sign>0)ends.push(x)}});
    return out});
  return parts.every(q=>q.V.length>2)&&ends.length>1?{parts,ends}:null;
}
function naturalGrid(c,key){
  const m=mapM(),P=c.pts.map(q=>[q[0]*m,q[1]*m]),r=rng(c.seed*977+5),H0=hullOf(P),[cx,cy]=centreOf(P),spec=CITIES[c.preset];
  const sway=(c.bend??.55)*30,p1=r()*6.28,p2=r()*6.28,warp=p=>[p[0]+sway*Math.sin(p[1]/118+p1),p[1]+sway*Math.sin(p[0]/131+p2)];
  let base=c.turn/57.2958;
  if(c.align){let long=0;P.forEach((a,i)=>{const b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>long){long=l;c._edge=Math.atan2(b[1]-a[1],b[0]-a[0])}});base+=c._edge;delete c._edge}
  const total=areaOf(H0),want=c.blockW*c.blockD,streets=[];
  let pieces=[{V:H0,E:H0.map(()=>0)}];
  const lay=(a,b,width)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/32));let run=[];
    const flush=()=>{if(run.length>1)streets.push({pts:run,width});run=[]};
    for(let i=0;i<=n;i++){const p=[lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n)];if(inPoly(p,P)||edgeDist(p[0],p[1],P)<14)run.push(warp(p));else flush()}flush()};
  // the long roads, none of them quite square to another
  const long=total>230000?3:total>70000?2:1,span=Math.sqrt(total);
  for(let k=0;k<long;k++){
    const t=base+(k===0?(r()-.5)*.35:k===1?1.15+r()*.55:.45+r()*.35),d=[Math.cos(t),Math.sin(t)],off=(r()-.5)*span*(k?.55:.28)+(k===2?span*.18:0);
    const p=[cx-d[1]*off,cy+d[0]*off],next=[],ends=[];
    for(const q of pieces){const cut=cutPiece(q,p,d,c.avenue);if(cut){next.push(...cut.parts);ends.push(...cut.ends)}else next.push(q)}
    pieces=next;
    if(ends.length){const s=ends.map(e=>(e[0]-p[0])*d[0]+(e[1]-p[1])*d[1]),lo=Math.min(...s),hi=Math.max(...s);lay([p[0]+d[0]*lo,p[1]+d[1]*lo],[p[0]+d[0]*hi,p[1]+d[1]*hi],c.avenue)}
  }
  // sometimes a large park or old cemetery is left whole
  let park=null;
  if(c.parks>0&&pieces.length>2){const fit=pieces.filter(q=>{const a=areaOf(q.V),o=centreOf(q.V);return a>want*.8&&a<want*3.2&&Math.hypot(o[0]-cx,o[1]-cy)>span*.22});if(fit.length)park=fit[r()*fit.length|0]}
  // side streets leave a longer side nearly at right angles
  const done=[],todo=pieces.slice();
  while(todo.length&&done.length<220){
    const q=todo.shift(),a=areaOf(q.V),o=centreOf(q.V),far=clamp(Math.hypot(o[0]-cx,o[1]-cy)/(span*.6)),target=want*(.55+r()*1.25)*(.8+far*.55);
    if(q===park||a<target*1.4){done.push(q);continue}
    let made=null;
    for(let k=0;k<14&&!made;k++){
      const edges=q.V.map((v,i)=>{const w=q.V[(i+1)%q.V.length];return{v,w,l:Math.hypot(w[0]-v[0],w[1]-v[1])}}).sort((x,y)=>y.l-x.l),e=edges[k<8?0:1],d=[(e.w[0]-e.v[0])/e.l,(e.w[1]-e.v[1])/e.l];
      const f=.3+r()*.4,p=[lerp(e.v[0],e.w[0],f),lerp(e.v[1],e.w[1],f)],t=Math.atan2(d[1],d[0])+1.5708+(r()-.5)*(.2+c.jitter+(k>3?.35:.15));
      const dir=[Math.cos(t),Math.sin(t)],width=a>want*4?Math.max(c.street,c.avenue*.55):c.street,cut=cutPiece(q,p,dir,width);
      if(cut&&cut.parts.every(s=>narrowest(s.V)>Math.min(c.blockD*.55,62)&&areaOf(s.V)>want*.22))made={cut,width};
    }
    if(!made){done.push(q);continue}
    todo.push(...made.cut.parts);lay(made.cut.ends[0],made.cut.ends[1],made.width);
  }
  const blocks=[];
  done.concat(todo).forEach(q=>{
    const Q=q.V.map(warp),mid=centreOf(Q);
    if(!inPoly(mid,P)||Q.some(p=>p[0]<4||p[1]<4||p[0]>m-4||p[1]>m-4))return;
    blocks.push({i:blocks.length,j:0,poly:true,Q,wide:q.E,mid,dist:Math.hypot(mid[0]-cx,mid[1]-cy),draw:r(),seed:r()*1e9|0,big:q===park,tiny:narrowest(Q)<38||areaOf(Q)<2200})});
  const R=Math.max(1,...blocks.map(b=>b.dist));
  for(const b of blocks){const t=b.dist/R;b.district=t<c.core?0:t<(c.core+1.15)/2?1:2;b.kind=b.big||b.tiny||b.draw<c.parks?'park':b.draw<c.parks+c.squares?'square':'built'}
  const inner=blocks.filter(b=>!b.big&&!b.tiny&&areaOf(b.Q)>want*.4).sort((a,b)=>a.dist-b.dist);
  if(c.squares>0&&inner.length>3)inner[0].kind='square';
  if(c.landmark){let k=1;for(const type of spec.landmarks){const b=inner[Math.min(inner.length-1,k)];if(b&&b.kind!=='square'){b.kind='landmark';b.type=type}k+=2}}
  return{key,P,blocks,streets,centre:[cx,cy]};
}
// a block of any number of sides, pulled in from the middle of each street around it
function polyInner(b,extra){
  const Q=b.Q;let S=Q.map((a,k)=>{const c=Q[(k+1)%Q.length],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1,d=[(c[0]-a[0])/l,(c[1]-a[1])/l];let n=[-d[1],d[0]];if((b.mid[0]-a[0])*n[0]+(b.mid[1]-a[1])*n[1]<0)n=[d[1],-d[0]];
    const off=b.wide[k]/2+extra;return{p:[a[0]+n[0]*off,a[1]+n[1]*off],d,n}});
  while(S.length>2){
    let bad=-1;const out=S.map((v,k)=>{const u=S[(k+S.length-1)%S.length],det=u.d[0]*v.d[1]-u.d[1]*v.d[0];if(Math.abs(det)<.04){bad=k;return null}
      const t=((v.p[0]-u.p[0])*v.d[1]-(v.p[1]-u.p[1])*v.d[0])/det;return[u.p[0]+u.d[0]*t,u.p[1]+u.d[1]*t]});
    if(bad<0){let short=7;out.forEach((p,k)=>{const q=out[(k+1)%out.length],l=(q[0]-p[0])*S[k].d[0]+(q[1]-p[1])*S[k].d[1];if(l<short){short=l;bad=k}})}
    if(bad<0)return convex(out)?{Q:out,sides:S}:null;
    S.splice(bad,1);
  }
  return null;
}
