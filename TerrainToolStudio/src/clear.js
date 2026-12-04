/* --- woodland makes way for farmland, villages, cities and bases --- */
// A test for ground that has been taken: fields, city blocks, bases, and a margin round every
// building and plot. gap is how far back the trees stand from buildings, in metres.
function openGround(gap){
  const m=mapM(),areas=features.fields.map(fieldOutline).concat(features.cities.flatMap(c=>cityGrid(c).blocks.map(b=>b.Q))).map(P=>{const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);return{P,box:[Math.min(...xs)-4,Math.min(...ys)-4,Math.max(...xs)+4,Math.max(...ys)+4]}});
  const B=48,bins=new Map(),file=(x0,y0,x1,y1,test)=>{for(let i=Math.floor(x0/B);i<=Math.floor(x1/B);i++)for(let j=Math.floor(y0/B);j<=Math.floor(y1/B);j++){const k=i*100003+j;(bins.get(k)||bins.set(k,[]).get(k)).push(test)}};
  const put=(x,y,r,test)=>file(x-r,y-r,x+r,y+r,test);
  for(const a of areas)file(...a.box,(x,y)=>x>=a.box[0]&&y>=a.box[1]&&x<=a.box[2]&&y<=a.box[3]&&(inPoly([x,y],a.P)||edgeDist(x,y,a.P)<4));
  for(const b of features.buildings){const around=gap+(b.yard&&b.yard!=='none'?b.margin:0),r=Math.hypot(b.w,b.d)/2+around;
    put(b.u*m,b.v*m,r,(x,y)=>{const[lx,ly]=toLocal(b,x,y);return Math.hypot(Math.max(0,Math.abs(lx)-b.w/2),Math.max(0,Math.abs(ly)-b.d/2))<=around})}
  for(const row of features.rows)for(const p of row.plots){const Q=quadOf(p),xs=Q.map(q=>q[0]),ys=Q.map(q=>q[1]),edge=Math.min(gap,6);file(Math.min(...xs)-edge,Math.min(...ys)-edge,Math.max(...xs)+edge,Math.max(...ys)+edge,(x,y)=>toQuad([x,y],Q)<=edge)}
  for(const b of features.bases){const around=Math.max(4,gap*.8);put(b.u*m,b.v*m,Math.hypot(b.w,b.d)/2+around,(x,y)=>{const[lx,ly]=toLocal(b,x,y);return Math.hypot(Math.max(0,Math.abs(lx)-b.w/2),Math.max(0,Math.abs(ly)-b.d/2))<=around})}
  return(x,y)=>{const list=bins.get(Math.floor(x/B)*100003+Math.floor(y/B));return!!list&&list.some(t=>t(x,y))};
}
// cuts forest tracks off where they would run across ground that has been taken
function trimTracks(taken,which){
  const m=mapM(),out=[];
  for(const p of features.paths){
    if(!which(p)){out.push(p);continue}
    const S=spline(p.pts,6),runs=[[]];let cut=false;
    for(const q of S){if(taken(...q)){cut=true;if(runs[runs.length-1].length)runs.push([])}else runs[runs.length-1].push(q)}
    if(!cut){out.push(p);continue}
    runs.filter(r=>r.length>3).forEach((r,k)=>{const pts=r.filter((_,i)=>i%4===0||i===r.length-1).map(q=>q.map(v=>+clamp(v/m,.002,.998).toFixed(6)));out.push({...p,id:k?newId():p.id,pts})});
  }
  features.paths=out;
}
const standing=()=>new Set([...features.fields,...features.cities,...features.bases,...features.buildings]);
// after something new has been put down: hand-placed plants under it go, and forest tracks stop at it
function makeWay(had){
  const m=mapM(),fresh=list=>list.filter(o=>!had.has(o));
  const polys=fresh(features.fields).map(fieldOutline).concat(fresh(features.cities).flatMap(c=>cityGrid(c).blocks.map(b=>b.Q))),pads=fresh(features.bases),houses=fresh(features.buildings);
  if(!polys.length&&!pads.length&&!houses.length)return;
  const inArea=(x,y)=>polys.some(P=>inPoly([x,y],P))||pads.some(b=>{const[lx,ly]=toLocal(b,x,y);return Math.abs(lx)<b.w/2+4&&Math.abs(ly)<b.d/2+4});
  if(features.forests.length&&(polys.length||pads.length))trimTracks(inArea,p=>p.forest);
  if(!$('fclear').checked||!foliage.plants.length)return;
  const B=32,bins=new Map();
  for(const b of houses){const r=Math.hypot(b.w,b.d)/2+5;for(let i=Math.floor((b.u*m-r)/B);i<=Math.floor((b.u*m+r)/B);i++)for(let j=Math.floor((b.v*m-r)/B);j<=Math.floor((b.v*m+r)/B);j++){const k=i*100003+j;(bins.get(k)||bins.set(k,[]).get(k)).push(b)}}
  const before=foliage.plants,kept=before.filter(p=>{const x=p[0]*m,y=p[1]*m;if(inArea(x,y))return false;const list=bins.get(Math.floor(x/B)*100003+Math.floor(y/B));
    return!list||!list.some(b=>{const[lx,ly]=toLocal(b,x,y);return Math.abs(lx)<b.w/2+4&&Math.abs(ly)<b.d/2+4})});
  if(kept.length===before.length)return;
  const entry=undoStack[undoStack.length-1];if(entry&&!entry.pl)entry.pl=before.slice();
  foliage.plants=kept;plantsChanged(true);
}

