const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const st of (process.argv[2]||'european,afghan,american,soviet,japanese,middleeast').split(',')){
const p=await b.newPage({viewport:{width:1300,height:760}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../desktop/app')+'/maker.html');
await p.evaluate(()=>{localStorage.setItem('studioTour','1');localStorage.setItem('studioGL','0')});await p.reload();await p.waitForTimeout(700);
await p.evaluate(()=>{Math.random=(()=>{let s=12345;return()=>(s=s*16807%2147483647)/2147483647})()});
await p.selectOption('#style',st);await p.evaluate(()=>{$('count').value=1;$('f0').value=2;$('f1').value=3;build()});await p.waitForTimeout(500);
await p.click('#phBtn');await p.waitForTimeout(500);
const r=await p.evaluate(()=>{const s=PHY.sim,L=()=>s.bodies.filter(b=>!b.gone);const n0=L().length,roofs=L().filter(b=>b.kind==='roof').length,st0=L().filter(b=>b.static).length;
 for(let k=0;k<200;k++)s.step(1/70);const st1=L().filter(b=>b.static).length,aw=L().filter(b=>!b.static&&!b.asleep&&b.kind!=='rubble').length;
 const rm=L().filter(b=>b.kind==='roof').reduce((a,b)=>a+b.m,0);
 return{n0,roofs,st0,st1,aw,roofMassT:Math.round(rm/100)/10,hulls:L().filter(b=>b.hull).length}});
console.log(st,JSON.stringify(r));await p.close()}
await b.close()})()
