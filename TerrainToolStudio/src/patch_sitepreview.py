# Run after patch_tweaks.py: turning a placed site shows a live preview (dashed outline of where it will end up plus an
# arrow for the way it faces) while the slider moves, and the arrow stays on the map while one of its parts is selected.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'sitePreview' not in s, 'already applied'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


# each site part remembers the way its site faces (radians; 0 points along +x, to the right on the map)
rep("site:id,tone:(r()*1000)|0,...more}", "site:id,sa:rot,tone:(r()*1000)|0,...more}")
rep("b.rot=(b.rot||0)+rad}", "b.rot=(b.rot||0)+rad;b.sa=(b.sa||0)+rad}")
rep("function rotateSite(id,rad){", """let sitePreview=null;
const siteFacing=bs=>((bs.find(b=>b.sa!==undefined)||{sa:0}).sa||0);
// the selected site's heading arrow, and while the slider moves a dashed outline of where the parts will stand
function siteDraw(c,px,trace,at){
  const id=sitePreview?sitePreview.id:(sel&&sel.type==='buildings'&&sel.o&&sel.o.site);if(!id)return;
  const m=mapM(),bs=features.buildings.filter(b=>b.site===id);if(!bs.length)return;
  const rad=sitePreview?sitePreview.rad:0,cx=bs.reduce((a,b)=>a+b.u,0)/bs.length*m,cy=bs.reduce((a,b)=>a+b.v,0)/bs.length*m,co=Math.cos(rad),si=Math.sin(rad);
  const T=q=>[cx+(q[0]-cx)*co-(q[1]-cy)*si,cy+(q[0]-cx)*si+(q[1]-cy)*co],ang=siteFacing(bs)+rad;
  c.save();c.lineWidth=2*px;c.lineJoin='round';
  if(sitePreview){c.setLineDash([6*px,4*px]);c.strokeStyle='#ffdd55';c.fillStyle='#ffdd5522';for(const b of bs){trace(corners(b,0).map(T),true);c.fill();c.stroke()}
    for(const w of features.walls)if(w.site===id){trace(w.pts.map(q=>T([q[0]*m,q[1]*m])),false);c.stroke()}}
  const len=Math.max(25,Math.sqrt(Math.max(...bs.map(b=>(b.u*m-cx)**2+(b.v*m-cy)**2)))*.8),tip=[cx+Math.cos(ang)*len,cy+Math.sin(ang)*len],back=a=>[tip[0]-Math.cos(ang+a)*len*.22,tip[1]-Math.sin(ang+a)*len*.22];
  c.setLineDash([]);c.strokeStyle=sitePreview?'#ffdd55':'#66ccff';c.fillStyle=c.strokeStyle;c.lineWidth=3*px;
  trace([[cx,cy],tip],false);c.stroke();trace([tip,back(.45),back(-.45)],true);c.fill();
  c.beginPath();c.arc(...at([cx,cy]),5*px,0,7);c.fill();c.restore()}
function rotateSite(id,rad){""")
rep("const siteTurn=o.site?(()=>{const z={deg:0},r=range('Turn the whole site',-180,180,5,z,'deg','°');r.querySelector('input').onchange=e=>{const d=+e.target.value;e.target.value=0;if(d)rotateSite(o.site,d/57.2958)};return[head('This is part of a site'),r,",
    "const siteTurn=o.site?(()=>{const z={deg:0},r=range('Turn the whole site',-180,180,5,z,'deg','°'),inp=r.querySelector('input'),face=Math.round(((siteFacing(features.buildings.filter(b=>b.site===o.site))*57.2958)%360+360)%360);"
    "inp.dataset.own='1';inp.addEventListener('input',e=>{sitePreview={id:o.site,rad:+e.target.value/57.2958};schedule()});"
    "inp.onchange=e=>{const d=+e.target.value;e.target.value=0;sitePreview=null;if(d)rotateSite(o.site,d/57.2958);else schedule()};"
    "return[head('This is part of a site'),el('label',{},el('span',{textContent:'Move and turn handles work on the whole site'}),(()=>{const k=el('input',{type:'checkbox'});k.checked=GZ.state.site!==false;k.onchange=()=>{GZ.state.site=k.checked;GZ.save()};return k})()),el('p',{textContent:`The blue arrow on the map shows the way the site faces: now ${face}° (0° is to the right, turning clockwise). Drag the slider to preview the turn with a dashed outline; it is applied when you let go.`}),r,")
rep("button('Turn round',()=>rotateSite(o.site,Math.PI)))]})():[];","button('Turn round',()=>rotateSite(o.site,Math.PI))),...siteTuneFields(range,button,head,tick,o.site)]})():[];")
rep("    for(const f of features.cities){const picked=sel&&sel.o===f;c.setLineDash([10*px,5*px]);",
    "    siteDraw(c,px,trace,at);\n    for(const f of features.cities){const picked=sel&&sel.o===f;c.setLineDash([10*px,5*px]);")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('sitepreview: turn preview and facing arrow for sites')
