/* --- picking several things at once, and snapping / lining them up (Select / move tool) --- */
// Shift-click adds or takes away one thing; dragging on empty ground in the top view draws a box and picks
// everything whose middle is inside it (Shift adds to what is picked). Ctrl+A picks every building and wall.
// Several picked things are sel={type:'group',o:proxy}: the proxy sits at their middle, so the gizmo moves
// and turns it, and MS.apply() carries every member along. Dragging any member drags them all.
// Snapping: a building dragged near a road lines up with the road's edge, and near another building it
// turns to match and slides against it. Hold Alt while dragging for no snapping.
const MS=(()=>{
  const KINDS=['buildings','walls','markers','bases','bridges','details'];
  const st={snap:true};try{Object.assign(st,JSON.parse(localStorage.getItem('studioSnap')||'{}'))}catch(e){}
  const save=()=>{try{localStorage.setItem('studioSnap',JSON.stringify(st))}catch(e){}};
  let items=[],proxy=null,start=null,box=null,ev=null;
  addEventListener('pointermove',e=>ev=e,true);addEventListener('pointerdown',e=>ev=e,true);
  const active=()=>!!(sel&&sel.type==='group'&&sel.o===proxy&&list().length>1);
  const alive=it=>(features[it.type]||[]).includes(it.o);
  const list=()=>{items=items.filter(alive);return items};
  const mid=o=>{if(!o.pts)return[o.u,o.v];const P=o.closed?o.pts.slice(0,-1):o.pts;let u=0,v=0;for(const q of P){u+=q[0];v+=q[1]}return[u/P.length,v/P.length]};
    // whole things only (not one point of a line), of the kinds that can move together
  const whole=h=>h&&KINDS.includes(h.type)&&!(h.type==='walls'&&h.o.base)&&!(h.type==='details'&&h.o.owner)?{type:h.type,o:h.o}:null;
  function set(next){
    const seen=new Set();items=next.filter(it=>it&&alive(it)&&!seen.has(it.o)&&seen.add(it.o));
    if(!items.length)sel=null;
    else if(items.length===1)sel={type:items[0].type,o:items[0].o};
    else{let u=0,v=0;for(const it of items){const c=mid(it.o);u+=c[0];v+=c[1]}proxy={u:u/items.length,v:v/items.length,rot:0};sel={type:'group',o:proxy}}
    featVersion++;showFields();schedule()}
  const current=()=>active()?list().slice():sel&&whole(sel)&&sel.point===undefined?[whole(sel)]:[];
  // remembers where everything was when a move starts
  function grab(){start={c:[proxy.u,proxy.v,proxy.rot],all:list().map(it=>({it,u:it.o.u,v:it.o.v,rot:it.o.rot,yaw:it.o.yaw,pts:it.o.pts&&it.o.pts.map(q=>q.slice())}))}}
  function apply(){
    if(!start)return;const[cu,cv,cr]=start.c,du=proxy.u-cu,dv=proxy.v-cv,da=proxy.rot-cr,co=Math.cos(da),si=Math.sin(da);
    const tf=(u,v)=>{const x=u-cu,y=v-cv;return[clamp(cu+du+x*co-y*si),clamp(cv+dv+x*si+y*co)]};
    for(const s of start.all){const o=s.it.o;if(s.pts)o.pts=s.pts.map(q=>tf(q[0],q[1]));else{[o.u,o.v]=tf(s.u,s.v);if(s.rot!==undefined)o.rot=s.rot+da;else if(s.yaw!==undefined)o.yaw=s.yaw+da}}
    featVersion++}
  // after a move: buildings leave their plots, bases lay out their walls again
  function settle(all){for(const it of all){if(it.type==='buildings')handMoved(it.o);else if(it.type==='bases'){it.o.face=false;relayoutBase(it.o)}}}
  function done(){if(start){settle(start.all.map(s=>s.it));start=null}}

  /* ---- snapping ---- */
  // the nearest road edge: where to stand the building and which way it faces
  function roadSnap(b,reach){
    const m=mapM(),X=b.u*m,Y=b.v*m,gap=Math.max(1,+(opt.house&&opt.house.margin)||2);let best=null;
    for(const s of streetList())for(let j=0;j<s.line.length-1;j++){const a=s.line[j],c=s.line[j+1],tx=c[0]-a[0],ty=c[1]-a[1],L=Math.hypot(tx,ty)||1;
      const t=Math.max(0,Math.min(1,((X-a[0])*tx+(Y-a[1])*ty)/(L*L))),qx=a[0]+tx*t,qy=a[1]+ty*t,side=(tx*(Y-a[1])-ty*(X-a[0]))>0?1:-1;
      const nx=-ty/L*side,ny=tx/L*side,want=s.half+gap+b.d/2,d=Math.hypot(X-qx,Y-qy);
      if(Math.abs(d-want)<reach&&(!best||Math.abs(d-want)<best.err))best={err:Math.abs(d-want),u:(qx+nx*want)/m,v:(qy+ny*want)/m,rot:Math.atan2(-ty*side,-tx*side)}}
    return best}
  // another building close by: turn to match it and slide so the walls touch
  function buildingSnap(b,reach){
    const m=mapM();let best=null;
    for(const o of features.buildings){if(o===b||items.some(it=>it.o===o))continue;const D=Math.hypot(o.u-b.u,o.v-b.v)*m;if(D>(o.w+o.d+b.w+b.d)/2+reach)continue;
      // the turn of b that is closest to o's, in quarter turns
      const q=Math.round((b.rot-o.rot)/(Math.PI/2)),rot=o.rot+q*Math.PI/2,swap=Math.abs(q)%2===1,bw=swap?b.d:b.w,bd=swap?b.w:b.d;
      if(Math.abs(Math.atan2(Math.sin(b.rot-rot),Math.cos(b.rot-rot)))>.26)continue;
      const[lx,ly]=toLocal(o,b.u*m,b.v*m),sx=o.w/2+bw/2,sy=o.d/2+bd/2;
      for(const[ax,want]of[[0,Math.sign(lx||1)*sx],[1,Math.sign(ly||1)*sy]]){const now=ax?ly:lx,other=ax?lx:ly,room=ax?sx:sy;
        if(Math.abs(Math.abs(now)-Math.abs(want))>reach||Math.abs(other)>room)continue;const err=Math.abs(now-want);
        // line up the fronts as well when they are nearly level
        let o2=other;const edge=ax?(o.w-bw)/2:(o.d-bd)/2;for(const e2 of[edge,-edge,0])if(Math.abs(other-e2)<reach*.6)o2=e2;
        const L=ax?[o2,want]:[want,o2],c=Math.cos(o.rot),s=Math.sin(o.rot);
        if(!best||err<best.err)best={err,u:o.u+(L[0]*c-L[1]*s)/m,v:o.v+(L[0]*s+L[1]*c)/m,rot}}}
    return best}
  // called while a single building is dragged; Alt stops it
  function snapB(b){
    if(!st.snap||ev&&ev.altKey||!b||b.w===undefined)return null;
    const reach=Math.max(1.5,reachM()*.6),s=buildingSnap(b,reach)||roadSnap(b,reach*1.6);
    if(s){b.u=clamp(s.u);b.v=clamp(s.v);b.rot=s.rot;featVersion++}return s}

  /* ---- lining up ---- */
  // the main direction of the picked things, and where each sits along it
  function axis(all){const C=all.map(it=>mid(it.o)),n=C.length;let mu=0,mv=0;for(const c of C){mu+=c[0]/n;mv+=c[1]/n}
    let a=0,b=0,c=0;for(const p of C){const x=p[0]-mu,y=p[1]-mv;a+=x*x;b+=x*y;c+=y*y}
    const ang=.5*Math.atan2(2*b,a-c),dx=Math.cos(ang),dy=Math.sin(ang);return{C,mu,mv,dx,dy,ang,t:C.map(p=>(p[0]-mu)*dx+(p[1]-mv)*dy)}}
  const moveTo=(o,u,v)=>{const c=mid(o),du=u-c[0],dv=v-c[1];if(o.pts)o.pts=o.pts.map(q=>[clamp(q[0]+du),clamp(q[1]+dv)]);else{o.u=clamp(u);o.v=clamp(v)}};
  function lineUp(){const all=current();if(all.length<2)return;change(()=>{const A=axis(all);all.forEach((it,i)=>moveTo(it.o,A.mu+A.dx*A.t[i],A.mv+A.dy*A.t[i]));settle(all);set(all)})}
  function spaceOut(){const all=current();if(all.length<3)return;change(()=>{const A=axis(all),order=all.map((it,i)=>i).sort((i,j)=>A.t[i]-A.t[j]),lo=A.t[order[0]],hi=A.t[order[order.length-1]];
    order.forEach((i,k)=>{const t=lo+(hi-lo)*k/(order.length-1),c=A.C[i],off=(c[0]-A.mu)*-A.dy+(c[1]-A.mv)*A.dx;moveTo(all[i].o,A.mu+A.dx*t-A.dy*off,A.mv+A.dy*t+A.dx*off)});settle(all);set(all)})}
  function faceSame(){const all=current().filter(it=>it.o.rot!==undefined);if(all.length<2)return;change(()=>{const r=all[0].o.rot;for(const it of all)it.o.rot=r;settle(all);set(current())})}
  // a terrace: buildings side by side along the line, walls touching
  function closeGaps(){const all=current().filter(it=>it.type==='buildings');if(all.length<2)return;change(()=>{const A=axis(all),m=mapM(),order=all.map((it,i)=>i).sort((i,j)=>A.t[i]-A.t[j]);
    let t=A.t[order[0]]*m-all[order[0]].o.w/2;for(const i of order){const b=all[i].o;b.rot=A.ang;t+=b.w/2;moveTo(b,A.mu+A.dx*t/m,A.mv+A.dy*t/m);t+=b.w/2}settle(all);set(current())})}
  function toRoad(){const all=current().filter(it=>it.type==='buildings');if(!all.length)return;let n=0;change(()=>{for(const it of all){const s=roadSnap(it.o,1e4);if(s){it.o.u=clamp(s.u);it.o.v=clamp(s.v);it.o.rot=s.rot;n++}}settle(all);set(current())});
    $('fnote').textContent=n?`${n} building${n>1?'s':''} moved to the nearest road's edge.`:'No road found.'}

  /* ---- the Select tool's pointer and keys ---- */
  // true when the click was used here
  function down(u,v,e){
    if(tool!=='fsel')return false;const h=hitTest(u,v),w=whole(h);
    if(e.shiftKey&&w){const now=current(),at=now.findIndex(it=>it.o===w.o);if(at>=0)now.splice(at,1);else now.push(w);set(now);return true}
    if(active()&&w&&items.some(it=>it.o===w.o)){editing=true;drag={group:true,u,v,moved:false};return true}
    if(!h&&e.target===map){if(!e.shiftKey&&sel){sel=null;showFields()}editing=true;drag={box:true,a:[u,v],b:[u,v],add:e.shiftKey?current():[]};box=drag;schedule();return true}
    return false}
  function move(p){
    if(!drag||!p)return false;const u=p[0]/(N-1),v=p[1]/(N-1);
    if(drag.box){drag.b=[u,v];schedule();return true}
    if(drag.group){const du=u-drag.u,dv=v-drag.v;if(!drag.moved){if(Math.hypot(du,dv)*mapM()<1)return true;pushUndo();drag.moved=true;grab()}
      proxy.u=start.c[0]+du;proxy.v=start.c[1]+dv;apply();schedule();return true}
    return false}
  function up(){
    if(!drag)return false;
    if(drag.box){const d=drag;drag=null;box=null;const lo=[Math.min(d.a[0],d.b[0]),Math.min(d.a[1],d.b[1])],hi=[Math.max(d.a[0],d.b[0]),Math.max(d.a[1],d.b[1])];
      if((hi[0]-lo[0])*mapM()<1&&(hi[1]-lo[1])*mapM()<1){set(d.add);return true}
      const pick=d.add.slice(),inBox=c=>c[0]>=lo[0]&&c[0]<=hi[0]&&c[1]>=lo[1]&&c[1]<=hi[1];
      for(const type of KINDS)for(const o of features[type]){const w=whole({type,o});if(w&&inBox(mid(o))&&!(type==='markers'&&!opt.mark.show))pick.push(w)}
      set(pick);$('fnote').textContent=pick.length?`${pick.length} picked. Drag any of them, or use the gizmo, to move them together.`:'Nothing inside the box.';return true}
    if(drag.group){const moved=drag.moved;drag=null;if(moved){const was=shownNow();done();refresh(was);clearUnder()}set(list());return true}
    return false}
  function key(e,k){
    if(tool!=='fsel')return false;
    if((e.ctrlKey||e.metaKey)&&k==='a'){e.preventDefault();set(['buildings','walls'].flatMap(type=>features[type].map(o=>whole({type,o}))));return true}
    if(!active())return false;
    if(k==='delete'||k==='backspace'){e.preventDefault();remove();return true}
    if(k==='escape'){set([]);return true}
    if((e.ctrlKey||e.metaKey)&&k==='d'){e.preventDefault();duplicate();return true}
    return false}
  function remove(){const all=list().slice();change(()=>{for(const it of all){if(it.type==='bases'){strip();dropBase(it.o)}features[it.type]=features[it.type].filter(o=>o!==it.o)}items=[];sel=null})}
  function duplicate(){const all=list().filter(it=>it.type!=='bases'),m=mapM();let span=0;for(const it of all)if(it.o.w)span=Math.max(span,it.o.w);change(()=>{const off=(span+4)/m,made=[];
    for(const it of all){const c=JSON.parse(JSON.stringify(it.o));delete c.row;delete c.plot;delete c.id;if(c.pts)c.pts=c.pts.map(q=>[clamp(q[0]+off),q[1]]);else c.u=clamp(c.u+off);
      features[it.type].push(c);made.push({type:it.type,o:c})}set(made)})}
  function turn(deg){if(!active())return rotateSelected(deg);change(()=>{grab();proxy.rot+=deg/57.2958;apply();done();set(list())})}

  /* ---- drawing and the settings panel ---- */
  function paint(c,at,px){
    const m=mapM(),ring=P=>{c.beginPath();P.forEach((q,k)=>c[k?'lineTo':'moveTo'](...at(q)));c.closePath()};
    if(active())for(const it of list()){const o=it.o;c.strokeStyle='#ffdd55';c.lineWidth=2.5*px;
      if(it.type==='buildings'||it.type==='bases'){ring(corners(o,.8));c.stroke()}
      else if(it.type==='markers'){const[x,y]=at([o.u*m,o.v*m]);c.beginPath();c.arc(x,y,13*px,0,7);c.stroke()}
      else{c.beginPath();o.pts.forEach((q,k)=>c[k?'lineTo':'moveTo'](...at([q[0]*m,q[1]*m])));if(it.type==='details')c.closePath();c.stroke()}}}
  function paintBox(c){if(!box)return;const a=toScreen([box.a[0]*(N-1),box.a[1]*(N-1)]),b=toScreen([box.b[0]*(N-1),box.b[1]*(N-1)]);
    c.fillStyle='#2a6df422';c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);c.setLineDash([6,4]);c.strokeStyle='#7fb0ff';c.lineWidth=1.5*devicePixelRatio;c.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);c.setLineDash([])}
  // the panel for several picked things; for one building it adds the snapping tools to the usual fields
  function fields(rows,el,button){
    const all=list(),count={};for(const it of all)count[it.type]=(count[it.type]||0)+1;
    const said=Object.entries(count).map(([t,n])=>`${n} ${TNAME[t]||t}${n>1&&!/s$/.test(TNAME[t]||t)?'s':''}`).join(', ');
    rows.push(el('h3',{textContent:`${all.length} picked`}),el('p',{textContent:said+'. Drag any of them, or use the gizmo (W move, E turn), to move them together. Shift-click adds or takes one away.'}));
    rows.push(el('div',{className:'row'},button('Turn 90°',()=>turn(90)),button('Turn −90°',()=>turn(-90)),button('Copy  (Ctrl+D)',duplicate)));
    rows.push(el('h3',{textContent:'Line up'}));
    rows.push(el('div',{className:'row'},button('Put in a line',lineUp),button('Space out evenly',spaceOut)));
    rows.push(el('div',{className:'row'},button('Face the same way',faceSame),button('Side by side, no gaps',closeGaps)));
    rows.push(el('div',{className:'row'},button('Move to the road edge',toRoad)));
    rows.push(snapTick(el));
    rows.push(el('div',{className:'row'},button('Delete all  (Del)',remove),button('Pick nothing  (Esc)',()=>set([]))))}
  function snapTick(el){const i=el('input',{type:'checkbox',checked:st.snap});i.onchange=()=>{st.snap=i.checked;save()};
    return el('label',{title:'A building dragged near a road lines up with its edge; near another building it turns to match and slides against it. Hold Alt while dragging to place it freely.'},el('span',{textContent:'Snap to roads and buildings (Alt = off)'}),i)}
  function buildingTools(rows,el,button){rows.push(el('div',{className:'row'},button('Move to the road edge',toRoad)),snapTick(el))}
  return{active,set,current,grab,apply,done,down,move,up,key,paint,paintBox,fields,buildingTools,snapB,turn,remove,duplicate,state:st,
    get items(){return list()},whole};
})();
