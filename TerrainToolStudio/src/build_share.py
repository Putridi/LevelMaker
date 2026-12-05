import re,os
s=open('er2-terrain-tool.html',encoding='utf-8').read()
def rep(old,new):
    global s
    assert s.count(old)>=1,old; s=s.replace(old,new,1)
def cut(start,end,new=''):
    global s
    a=s.index(start); b=s.index(end,a); s=s[:a]+new+s[b:]

# one export section instead of buttons spread around
cut('<div class="row"><button class="main" id="layerMap">','<input type="file" id="texFile"',
    '<p>Rules paint from top to bottom; lower rules cover higher ones. "Show area" highlights where a rule lands.</p>\n')
cut('<details open><summary>Heightmap export / import</summary>','</aside>','''<details open><summary>Export maps</summary>
<label><span>Heightmap pixels</span><select id="res"><option value="map" selected>1 per metre</option><option>512</option><option>1024</option><option>2048</option><option>4096</option></select></label>
<div class="row"><button class="main" id="exportGame">Heightmap for ER2 editor</button></div>
<div class="row"><button id="png16">16-bit PNG for ER2 (experimental)</button></div>
<div class="row"><button id="export">Standard heightmap PNG</button><button id="raw">16-bit RAW</button></div>
<div class="row"><button class="main" id="colorMap">Albedo colour map</button><button id="layerMap">Layer colour map</button></div>
<p id="legend"></p>
<p>Use the ER2 heightmap in the game's editor: enter its full path without quotes. The albedo map is a picture of your textures, for reference or other programs. The layer map gives each texture one flat colour.</p>
<h3>Load a heightmap</h3>
<label><span>It is rotated for ER2</span><input type="checkbox" id="orient"></label>
<div class="row"><button id="importImg">Load heightmap image…</button><input type="file" id="file" accept=".er2terrain,image/png,image/jpeg" hidden></div>
</details>
''')
rep("function exportPixels(R=exportSize()){","function exportPixels(R=exportSize(),rotate=false){")
rep("g=c.getContext('2d'),o=g.createImageData(R,R),flip=$('orient').checked;","g=c.getContext('2d'),o=g.createImageData(R,R),flip=rotate;")
cut("$('export').onclick=","function openImage(", '''const savePng=(canvas,name)=>canvas.toBlob(b=>b?download(b,name):alert('The browser could not create a PNG that large. Pick a smaller size.'));
const exportHeight=rotate=>busy(()=>savePng(exportPixels(exportSize(),rotate),`${fileName()}_${rotate?'ER2':'standard'}_height_${mapM()}m_${exportSize()}px_${maxH()}mhigh.png`));
$('export').onclick=()=>exportHeight(false);$('exportGame').onclick=()=>exportHeight(true);
// 16-bit little-endian, rows from north to south, one sample larger than the editing grid
$('raw').onclick=()=>busy(()=>{const R=N+1,out=new DataView(new ArrayBuffer(R*R*2));
  for(let y=0;y<R;y++)for(let x=0;x<R;x++)out.setUint16((y*R+x)*2,Math.round(65535*clamp(getH(x*(N-1)/(R-1),y*(N-1)/(R-1)))),true);
  download(new Blob([out.buffer]),`${fileName()}_height16_${R}x${R}_${mapM()}m_${maxH()}mhigh.raw`)});
''')
cut("$('colorMap').onclick=","// Layer colour map:", '''$('colorMap').onclick=()=>busy(()=>{
  const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),o=g.createImageData(N,N),W=new Float32Array(paint.materials.length);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){weightsAt(x,y,H[y*N+x],slopeAt(x,y)[2],W);const q=materialColour(W,x,y),k=(y*N+x)*4;o.data[k]=q[0];o.data[k+1]=q[1];o.data[k+2]=q[2];o.data[k+3]=255}
  g.putImageData(o,0,0);savePng(c,`${fileName()}_albedo_${mapM()}m_${N}px.png`)});
''')
cut("// one byte per grid point for every material","/* ---------- projects ---------- */") if False else None
cut("// one byte per grid point for every material","/* ---------- foliage ---------- */")
# foliage keeps only the in-game script export
rep('<div class="row"><button id="lua">Game script (Lua)</button><button id="csv">Unity list (CSV)</button></div>','<div class="row"><button id="lua">Game script (Lua)</button></div>')
cut("function foliageCSV(){","// a Lua script that spawns")
cut("$('csv').onclick=","$('lua').onclick=")
rep('<h1>ER2 Terrain Tool</h1>','<h1>ER2 Terrain Tool</h1>\n<p>Unofficial community tool. Not affiliated with Corvostudio.</p>')
rep("$('png16').onclick=()=>export16($('orient').checked);","$('png16').onclick=()=>export16(true);")
os.makedirs('src/editions/ER2-Terrain-Tool',exist_ok=True)
open('src/editions/ER2-Terrain-Tool/ER2 Terrain Tool.html','w',encoding='utf-8',newline='\n').write(s)
for bad in ["'csv'","paintFile","paintBlob","foliageCSV","Unity"]:
    print(bad,s.count(bad))
