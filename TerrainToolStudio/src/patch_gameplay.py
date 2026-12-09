# Run after patch_infra.py: the gameplay layer on top of the spawns, objectives and balance check.
#  - Each marker's zone can be a circle or a turned box (zone, zw, zd; Q / E turns it).
#  - Objectives get a capture order; the line of play joins them in order on the map.
#  - Team main bases (main1, main2): areas the other team must not spawn in or need to cross.
#  - Gameplay checks in the Team balance panel, and gameplay.json beside markers.csv in every export.
import json
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function gameplayJSON(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep("  objective:{label:'Objective',colour:'#e8b923',letter:'★',radius:40},",
    "  main1:{label:'Team 1 main base',colour:'#3d7dd8',letter:'M',radius:90},main2:{label:'Team 2 main base',colour:'#d8483d',letter:'M',radius:90},\n"
    "  objective:{label:'Objective',colour:'#e8b923',letter:'★',radius:40},")
# the selected marker: zone shape, size and capture order
rep("nameBox(o),range('Zone radius',0,200,5,o,'radius',' m'),",
    "nameBox(o),choose('Zone shape',[['circle','Circle'],['box','Box (Q / E turns it)']],o.zone||'circle',v=>{o.zone=v;if(v==='box'){o.zw=o.zw||Math.max(10,o.radius*1.6);o.zd=o.zd||Math.max(10,o.radius*1.2)}}),\n"
    "      ...(o.zone==='box'?[range('Zone width',4,400,2,o,'zw',' m'),range('Zone depth',4,400,2,o,'zd',' m')]:[range('Zone radius',0,200,5,o,'radius',' m')]),\n"
    "      ...(o.kind==='objective'?[range('Capture order (0 = any)',0,20,1,(o.order??=0,o),'order'),para(objectiveHint())]:[]),")
# drawing: box zones and the line of play
rep("    if(k.radius>0){c.beginPath();c.arc(x,y,k.radius*perMetre,0,7);c.fillStyle=t.colour+'26';c.fill();c.lineWidth=1.5*px;c.strokeStyle=t.colour;c.stroke()}",
    "    if(k.zone==='box'){c.save();c.translate(x,y);c.rotate(k.rot||0);const w=k.zw*perMetre,d=k.zd*perMetre;c.fillStyle=t.colour+'26';c.fillRect(-w/2,-d/2,w,d);c.lineWidth=1.5*px;c.strokeStyle=t.colour;c.strokeRect(-w/2,-d/2,w,d);c.restore()}\n"
    "    else if(k.radius>0){c.beginPath();c.arc(x,y,k.radius*perMetre,0,7);c.fillStyle=t.colour+'26';c.fill();c.lineWidth=1.5*px;c.strokeStyle=t.colour;c.stroke()}\n"
    "    if(/^main/.test(k.kind)&&k.zone!=='box'&&k.radius>0){c.save();c.setLineDash([6*px,4*px]);c.beginPath();c.arc(x,y,k.radius*perMetre,0,7);c.lineWidth=2.5*px;c.strokeStyle=t.colour;c.stroke();c.restore()}")
rep("function paintMarks(c,at,px,perMetre){\n",
    "function paintMarks(c,at,px,perMetre){\n"
    "  {const L=playLine();if(L.length>1){c.save();c.setLineDash([12*px,6*px]);c.beginPath();L.forEach((k,i)=>c[i?'lineTo':'moveTo'](...at([k.u*mapM(),k.v*mapM()])));c.lineWidth=5*px;c.strokeStyle='#000a';c.stroke();c.lineWidth=2.5*px;c.strokeStyle='#e8b923';c.stroke();c.restore();\n"
    "    c.font=`bold ${10*px}px sans-serif`;c.textAlign='center';c.textBaseline='middle';L.forEach(k=>{const[x,y]=at([k.u*mapM(),k.v*mapM()]);c.fillStyle='#111';c.fillRect(x+10*px,y-20*px,16*px,14*px);c.fillStyle='#e8b923';c.fillText(String(k.order),x+18*px,y-13*px)})}}\n")
rep("    if(k.radius>0)for(let i=0;i<32;i++){const a=i/32*6.2832;post(x+Math.cos(a)*k.radius,y+Math.sin(a)*k.radius,size*.9,size*.6,t.colour)}}",
    "    if(k.zone==='box'){const c=Math.cos(k.rot||0),s2=Math.sin(k.rot||0);for(let i=0;i<40;i++){const t2=i/40*4,e=Math.floor(t2),f=t2-e,cx=[[-1,-1],[1,-1],[1,1],[-1,1]],a=cx[e],b=cx[(e+1)%4],lx=lerp(a[0],b[0],f)*k.zw/2,ly=lerp(a[1],b[1],f)*k.zd/2;post(x+lx*c-ly*s2,y+lx*s2+ly*c,size*.9,size*.6,t.colour)}}\n"
    "    else if(k.radius>0)for(let i=0;i<32;i++){const a=i/32*6.2832;post(x+Math.cos(a)*k.radius,y+Math.sin(a)*k.radius,size*.9,size*.6,t.colour)}}")
# exports
rep("const markerFiles=dir=>hasMarkers()?[[dir+'markers.csv',markerCSV()],[dir+'paste_Markers.t3d.txt',markerT3D()]]:[];",
    "const markerFiles=dir=>hasMarkers()?[[dir+'markers.csv',markerCSV()],[dir+'paste_Markers.t3d.txt',markerT3D()],[dir+'gameplay.json',gameplayJSON()],[dir+'gameplay_setup.py',GAMEPLAY_SCRIPT]]:[];\n"
    "// the Unreal script that reads gameplay.json (src/gameplay_setup.py)\n"
    "const GAMEPLAY_SCRIPT=" + json.dumps(open('src/gameplay_setup.py', encoding='utf-8').read().replace('\r\n', '\n')).replace('</', '<\\/') + ";\n"
    r"""// objectives with a capture order, in that order
const playLine=()=>features.markers.filter(k=>k.kind==='objective'&&k.order>0).sort((a,b)=>a.order-b.order);
function objectiveHint(){const L=playLine();return L.length?'Line of play: '+L.map(k=>k.order+'. '+k.name).join(' → '):'Give objectives a capture order to draw the line of play between them.'}
// does a marker's zone cover a point (metres)?
function inMarkZone(k,x,y){const m=mapM(),dx=x-k.u*m,dy=y-k.v*m;if(k.zone==='box'){const c=Math.cos(-(k.rot||0)),s2=Math.sin(-(k.rot||0)),lx=dx*c-dy*s2,ly=dx*s2+dy*c;return Math.abs(lx)<=k.zw/2&&Math.abs(ly)<=k.zd/2}return Math.hypot(dx,dy)<=k.radius}
const zoneReach=k=>k.zone==='box'?Math.hypot(k.zw,k.zd)/2:k.radius;
// things that make a map play badly, as plain sentences
function gameplayChecks(){const out=[],m=mapM(),mh=maxH(),water=+$('water').value*mh,M=features.markers,goals=M.filter(k=>k.kind==='objective');
  for(let i=0;i<goals.length;i++)for(let j=i+1;j<goals.length;j++){const a=goals[i],b=goals[j];if(zoneReach(a)>0&&zoneReach(b)>0&&Math.hypot((a.u-b.u)*m,(a.v-b.v)*m)<zoneReach(a)+zoneReach(b))out.push(`${a.name} and ${b.name} overlap: players could hold both at once.`)}
  for(const g of goals)if(heightAtM(g.u*m,g.v*m)*mh<water)out.push(`${g.name} is under water.`);
  for(const n of[1,2]){const enemy=M.filter(k=>k.kind==='main'+(3-n));for(const sp of M.filter(k=>k.kind==='spawn'+n))for(const e of enemy)if(inMarkZone(e,sp.u*m,sp.v*m))out.push(`${sp.name} is inside the Team ${3-n} main base.`);
    for(const g of goals)for(const e of M.filter(k=>k.kind==='main'+n))if(inMarkZone(e,g.u*m,g.v*m))out.push(`${g.name} is inside the Team ${n} main base.`)}
  const ordered=goals.filter(k=>k.order>0),seen=new Set();if(ordered.length&&ordered.length<goals.length)out.push(`${goals.length-ordered.length} objective${goals.length-ordered.length===1?' has':'s have'} no capture order while others do.`);
  for(const k of ordered){if(seen.has(k.order))out.push(`Two objectives share capture order ${k.order}.`);seen.add(k.order)}
  if(features.areas.length){const A=features.areas[0].pts;for(const k of M)if(!inPoly([k.u,k.v],A))out.push(`${k.name} is outside the play area.`)}
  return out}
// everything a game needs to set the match up, in Unreal centimetres from the middle of the map
function gameplayJSON(){const m=mapM(),mh=maxH(),cm=v=>+((v-m/2)*100).toFixed(1),z=k=>+(heightAtM(k.u*m,k.v*m)*mh*100).toFixed(1),deg=r=>+((r||0)*57.29578).toFixed(1);
  const zone=k=>k.zone==='box'?{shape:'box',size_cm:[+(k.zw*100).toFixed(1),+(k.zd*100).toFixed(1)],yaw_deg:deg(k.rot)}:{shape:'circle',radius_cm:+(k.radius*100).toFixed(1)};
  const pt=k=>({name:k.name,x_cm:cm(k.u*m),y_cm:cm(k.v*m),z_cm:z(k),yaw_deg:deg(k.rot),zone:zone(k)});
  const B=(()=>{try{return balance().rows.map(r=>({objective:r.goal.name,team1_s:r.one?Math.round(r.one.time):null,team2_s:r.two?Math.round(r.two.time):null,fair:r.even}))}catch(e){return[]}})();
  return JSON.stringify({map_size_m:m,origin:'middle of the map',teams:[1,2].map(n=>({team:n,spawns:features.markers.filter(k=>k.kind==='spawn'+n).map(pt),main_bases:features.markers.filter(k=>k.kind==='main'+n).map(pt)})),
    vehicles:features.markers.filter(k=>k.kind==='vehicle').map(pt),objectives:features.markers.filter(k=>k.kind==='objective').map(k=>({...pt(k),order:k.order||0})),
    play_area:features.areas.map(a=>a.pts.map(q=>[cm(q[0]*m),cm(q[1]*m)])),balance:B,checks:gameplayChecks()},null,1)+'\n'}""")
# the level READ ME says how to set up the match
rep("""as actors, and adds plants and rocks as foliage.\n""",
    """as actors, and adds plants and rocks as foliage.

GAMEPLAY (if you placed spawns, objectives or a play area): run gameplay_setup.py the same way.
It places Player Starts, trigger volumes for main bases and objectives (sized like the zones you
drew, tagged with team and capture order), vehicle points and play area corners, all under
TerrainTool/Gameplay, and lists any gameplay problems the terrain tool found.
""")
# checks in the Team balance panel
rep("  rows.push(para('Click an objective on the map to show only its routes. Drag spawns and objectives to try other places.'),",
    "  {const C=gameplayChecks();rows.push(head('Gameplay checks'));if(!C.length)rows.push(para('No problems found: zones do not overlap, no spawn sits in an enemy main base, and the capture order is complete.'));else for(const t of C){const p=para(t);p.style.color='#ffb05c';rows.push(p)}}\n"
    "  rows.push(para('Click an objective on the map to show only its routes. Drag spawns and objectives to try other places.'),")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('gameplay: zones, capture order, main bases, checks, gameplay.json')
