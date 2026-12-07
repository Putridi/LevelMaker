const {chromium}=require('playwright');
const style=process.argv[2]||'european', scen=process.argv[3]||'remove', tag=process.argv[4]||'a';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1300,height:760}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../../desktop/app')+'/maker.html');
await p.evaluate(()=>{localStorage.setItem('studioTour','1')});await p.reload();await p.waitForTimeout(800);
await p.evaluate(()=>{Math.random=(()=>{let s=12345;return()=>(s=s*16807%2147483647)/2147483647})()});
await p.selectOption('#style',style);
await p.evaluate(()=>{$('count').value=1;$('f0').value=2;$('f1').value=3;build()});await p.waitForTimeout(900);
await p.click('#phBtn');await p.waitForTimeout(500);
await p.evaluate((PITCH)=>{PHY.running=false;view.zoom=2.3;view.pitch=PITCH;show()},+(process.argv[6]||.5));
const adv=async(n)=>{await p.evaluate(n=>{const s=PHY.sim,it=PHY.item;for(let k=0;k<n;k++)s.step(1/70);const mv=s.moved;it.proj=project(it.pieces,it.pcache,mv);it.pcache=it.proj.cache;mv.clear();it.ver=(it.ver||0)+1;it.cache=null;show()},n);await p.waitForTimeout(250)};
const shot=async(name)=>p.screenshot({path:`${process.env.OUT||'./out'}/${tag}_${style}_${scen}_${name}.png`,clip:{x:330,y:130,width:760,height:470}});
await adv(80);
await shot('0');
const info=await p.evaluate((scen)=>{const s=PHY.sim;
 if(scen==='remove'){// knock out ground floor walls on one side
  const g=s.bodies.filter(b=>b.static&&!b.tool&&!b.decor&&b.bb[2]<.3&&(b.kind==='wall'||b.kind==='col'));
  let xs=g.map(b=>b.pos[0]);let mx=0;for(const x of xs)mx+=x;mx/=xs.length;
  let n=0;for(const b of g)if(b.pos[0]>mx){s.knock(b.mp);n++}return {n,total:g.length}}
 if(scen==='collapse'){return {n:s.collapse(0)}}
 if(scen==='weak'){s.setSF(1.05);const g=s.bodies.filter(b=>b.static&&!b.tool&&!b.decor&&b.bb[2]<.3&&(b.kind==='wall'||b.kind==='col'));let bx=[1e9,1e9,-1e9,-1e9];for(const b of g){bx[0]=Math.min(bx[0],b.pos[0]);bx[1]=Math.min(bx[1],b.pos[1]);bx[2]=Math.max(bx[2],b.pos[0]);bx[3]=Math.max(bx[3],b.pos[1])}return {n:s.explode([bx[2],(bx[1]+bx[3])/2,1],8,3)}}
 if(scen==='corner'){const g=s.bodies.filter(b=>b.static&&!b.tool&&!b.decor&&b.bb[2]<.3&&(b.kind==='wall'||b.kind==='col'));let bx=[1e9,1e9,-1e9,-1e9];for(const b of g){bx[0]=Math.min(bx[0],b.pos[0]);bx[1]=Math.min(bx[1],b.pos[1]);bx[2]=Math.max(bx[2],b.pos[0]);bx[3]=Math.max(bx[3],b.pos[1])}
  const c=[bx[2],bx[3],1];return {n:s.explode(c,25,5)}}
},scen);
console.log(JSON.stringify(info));
const times=(process.argv[5]||'.3,.6,1,1.5,2.2,3.2,5').split(',').map(Number);let t=0;
for(const T of times){const n=Math.round((T-t)*70);t=T;await adv(n);await shot(String(T))}
const st=await p.evaluate(()=>{const s=PHY.sim;const L=s.bodies.filter(b=>!b.gone);return {static:L.filter(b=>b.static).length,awake:L.filter(b=>!b.static&&!b.asleep).length,total:L.length,roofLoose:L.filter(b=>b.kind==='roof'&&!b.static).length,roofAll:L.filter(b=>b.kind==='roof').length}});
console.log(JSON.stringify(st));
await b.close()})()
