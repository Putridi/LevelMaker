const path=require('path');const {chromium}=require('playwright');
const APP='file://'+require('path').resolve(__dirname,'../../desktop/app')+'/maker.html';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:800}}),er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto(APP);await p.evaluate(()=>{localStorage.clear();localStorage.setItem('studioTour','1');localStorage.setItem('studioGL','0')});await p.reload();await p.waitForTimeout(1200);
const styles=await p.evaluate(()=>[...document.querySelectorAll('#style option')].map(o=>o.value));
const only=process.argv[2];
for(const st of styles){if(only&&st!==only)continue;
 const res=[];
 for(let seed=1;seed<=4;seed++){
 await p.evaluate(sd=>{Math.random=(()=>{let s=sd*7919;return()=>(s=s*16807%2147483647)/2147483647})()},seed);
 await p.selectOption('#style',st);
 const r=await p.evaluate((sd)=>{window.__DBG=[];$('interior').value='1';$('seed').value=sd;$('count').value=1;$('f0').value=2;$('f1').value=4;build();const it=items[selected];for(const q of it.pieces)if(q.dm)q.open=1;walkBuild(it);
  const sp=walkSpawn(it);
  // BFS over (x,y,z) cells
  const cs=.3,key=(x,y,z)=>Math.round(x/cs)+','+Math.round(y/cs)+','+Math.round(z/.06);
  const bx=it.pieces.reduce((a,q)=>[Math.min(a[0],q.x-q.len),Math.max(a[1],q.x+q.len),Math.min(a[2],q.y-q.depth),Math.max(a[3],q.y+q.depth)],[1e9,-1e9,1e9,-1e9]);const seen=new Map(),q=[];const starts=[[bx[0]-1.2,bx[2]-1.2],[bx[1]+1.2,bx[2]-1.2],[bx[0]-1.2,bx[3]+1.2],[bx[1]+1.2,bx[3]+1.2]].map(p=>({x:p[0],y:p[1],z:.02}));let maxz=0,n=0;const H=1.8;for(const s0 of starts){seen.set(key(s0.x,s0.y,s0.z),s0);q.push(s0)}
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]];
  while(q.length&&n<400000){const c=q.pop();n++;
   for(const d of dirs){const nx=c.x+d[0]*cs,ny=c.y+d[1]*cs;if(nx<bx[0]-2||nx>bx[1]+2||ny<bx[2]-2||ny>bx[3]+2)continue;const r=walkPush(nx,ny,c.z,H);if(Math.hypot(r[0]-nx,r[1]-ny)>.02)continue;
     const g=walkGround(nx,ny,c.z);if(g<c.z-1.2&&false)continue;if(g<c.z-.6)continue; // no big drops (they can't climb back)
     // headroom
     if(walkPush(nx,ny,g+.02,H)[2])continue;
     const k=key(nx,ny,g);if(seen.has(k))continue;const s={x:nx,y:ny,z:g+.02};seen.set(k,s);q.push(s);if(s.z>maxz)maxz=s.z}}
  const top=Math.max(...it.pieces.filter(p=>p.kind==='slab').map(p=>p.z+p.height)),floors=[...new Set(it.pieces.filter(p=>p.kind==='slab'&&p.z>.5).map(p=>+(p.z+p.height).toFixed(1)))].sort((a,b)=>a-b);
  const stairs=it.pieces.filter(p=>p.kind==='stair').length;
  return{dbg:window.__DBG[window.__DBG.length-1],maxz:+maxz.toFixed(2),floors,stairs,reach:seen.size,n,storey:it.storey,info:it.info&&it.info.floors}},seed);
 res.push(r)}
 console.log(st,res.filter(r=>r.maxz>=(r.floors[r.floors.length-1]||0)*(r.info-1)/r.info-.4).length+'/'+res.length,JSON.stringify(res.map(r=>({dbg:r.dbg,maxz:r.maxz,need:+((r.floors[r.floors.length-1]||0)*(r.info-1)/r.info).toFixed(1),stairs:r.stairs,nf:r.info,reach:r.reach}))))}
console.log(er.slice(0,3));await b.close()})()
