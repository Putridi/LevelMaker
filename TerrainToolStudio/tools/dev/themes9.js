const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:800}}),er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../desktop/app')+'/maker.html');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('studioTour','1');localStorage.setItem('studioGL','0')});await p.reload();await p.waitForTimeout(1200);
const only=process.argv[2];
await p.evaluate((o)=>{window.__ov=null;window.__cs=o},process.argv[3]||null);const res=await p.evaluate((only)=>{
 const out=[];
 for(const th of Object.keys(THEMES)){if(only&&th!==only)continue;
  const plan=cusExample(th);const bld=makeCustom(plan);const pcs=bld.pieces;for(const q of pcs)if(q.dm)q.open=1;
  const fake={pieces:pcs};walkBuild(fake);
  const pb=pieceBounds(plan,0),cx=(pb[0]+pb[2])/2*CG,cy=(pb[1]+pb[3])/2*CG,storey=bld.storey;
  // start: centre of first room on floor 0
  const r0=plan.floors[0].rooms[0],R=customRect;
  const H=1.8;const bb=[pb[0]*CG-cx-.5,pb[1]*CG-cy-.5,pb[2]*CG-cx+.5,pb[3]*CG-cy+.5];const rc=r=>{const a=R(r);return[(a.x0+a.x1)/2*CG-cx,(a.y0+a.y1)/2*CG-cy]};
  const sp=rc(r0);const vals=[];
  for(const cs of[.3,.22,.12]){const key=(x,y,z)=>Math.round(x/cs)+','+Math.round(y/cs)+','+Math.round(z/.06);
   const seen=new Map(),q=[];let sx=sp[0],sy=sp[1];{const a0=R(r0);let found=false;for(let ox=0;ox<=(a0.x1-a0.x0)*CG/2&&!found;ox+=.4)for(let oy=0;oy<=(a0.y1-a0.y0)*CG/2&&!found;oy+=.4)for(const sg of[[1,1],[-1,1],[1,-1],[-1,-1]]){const x=sp[0]+sg[0]*ox,y=sp[1]+sg[1]*oy,g=walkGround(x,y,.2),pr=walkPush(x,y,g+.02,1.8);if(!pr[2]&&g<.5){sx=x;sy=y;found=true;break}}}
   const st={x:sx,y:sy,z:walkGround(sx,sy,.2)+.02};seen.set(key(st.x,st.y,st.z),st);q.push(st);let n=0;
   const dirs=[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]];
   while(q.length&&n<600000){const c=q.pop();n++;for(const d of dirs){const nx=c.x+d[0]*cs,ny=c.y+d[1]*cs;if(nx<bb[0]||nx>bb[2]||ny<bb[1]||ny>bb[3])continue;const r=walkPush(nx,ny,c.z,H);if(Math.hypot(r[0]-nx,r[1]-ny)>.02)continue;const g=walkGround(nx,ny,c.z);if(g<c.z-.6)continue;if(walkPush(nx,ny,g+.02,H)[2])continue;const k=key(nx,ny,g);if(seen.has(k))continue;const s={x:nx,y:ny,z:g+.02};seen.set(k,s);q.push(s)}}
   for(const v of seen.values())vals.push(v)}
  const info=[];plan.floors.forEach((fl,f)=>{let tot=0,hit=0;const miss=[];fl.rooms.forEach((r,i)=>{tot++;const c=rc(r),zf=f*storey;const q2=R(r),x0=q2.x0*CG-cx+.5,x1=q2.x1*CG-cx-.5,y0=q2.y0*CG-cy+.5,y1=q2.y1*CG-cy-.5;const ok=vals.some(s=>s.x>x0&&s.x<x1&&s.y>y0&&s.y<y1&&Math.abs(s.z-zf-(f?0:.15))<.6);if(ok)hit++;else miss.push(i+':'+(r[4]||''))});info.push({f,tot,hit,miss})});
  out.push({th,floors:plan.floors.length,rooms:plan.floors.map(f=>f.rooms.length),stairs:plan.floors.map(f=>f.stairs.length),info,reach:vals.length})}
 return out},only);
for(const r of res)console.log(r.th,JSON.stringify(r.info.map(i=>i.f+':'+i.hit+'/'+i.tot+(i.miss.length?' miss['+i.miss.join(',')+']':''))),'stairs',r.stairs.join('/'));
console.log(er.slice(0,3));await b.close()})()
