/* ---------- Unreal Engine 4 export ---------- */
const UE_SIZES={505:[63,'1x1','8 x 8'],1009:[63,'2x2','8 x 8'],2017:[63,'2x2','16 x 16'],4033:[63,'2x2','32 x 32'],8129:[127,'2x2','32 x 32']};
// any other size Unreal accepts: resolution = quads x sections x components + 1 (up to 32 x 32 components)
function ueLayout(R){if(UE_SIZES[R])return UE_SIZES[R];for(const q of[255,127,63,31,15,7])for(const s of[2,1]){const c=(R-1)/(q*s);if(Number.isInteger(c)&&c>=1&&c<=32)return[q,s+'x'+s,c+' x '+c]}return null}
// Unreal edition: make the map as big as the heightmap that is being loaded (1 m per point)
function fitToImage(w,h){const m=Math.max(w,h)-1;if(!(m>=64))return;if(![...$('mapSize').options].some(o=>+o.value===m))$('mapSize').add(new Option(`${m+1} × ${m+1} (${(m/1000).toFixed(3)} km, from the heightmap)`,m));$('mapSize').value=m;$('res').value='map';$('mapSize').dispatchEvent(new Event('input'));$('mapSize').dispatchEvent(new Event('change'))}
const trim=v=>+v.toFixed(6);
function ueSettings(){
  const R=exportSize(),m=mapM(),[quads,sections,components]=ueLayout(R)||[63,'2x2','?? (not a size Unreal accepts: pick the next one up in Landscape size)'];
  return{R,quads,sections,components,scaleXY:trim(m*100/(R-1)),scaleZ:trim(maxH()*100/512),loc:[-m*50,-m*50,maxH()*50]};
}
function settingsText(){
  const s=ueSettings(),layers=usedMaterials().map(i=>layerName(i));
  return`UNREAL ENGINE 4 LANDSCAPE IMPORT SETTINGS
Terrain: ${$('pname').value} (${mapM()} x ${mapM()} m, heights 0 to ${maxH()} m)

Landscape mode > Manage > New > Import from File
  Heightmap file          heightmap_${s.R}.png  (or heightmap_${s.R}.r16)
  Overall resolution      ${s.R} x ${s.R}
  Section size            ${s.quads}x${s.quads} quads
  Sections per component  ${s.sections} sections
  Number of components    ${s.components}
  Location                X ${s.loc[0]}   Y ${s.loc[1]}   Z ${s.loc[2]}
  Scale                   X ${s.scaleXY}   Y ${s.scaleXY}   Z ${s.scaleZ}

Layer weight maps (folder "layers", 8-bit grey, same size as the heightmap):
${layers.map(n=>`  ${n.padEnd(20)} layers/${n}.png`).join('\n')}
Your landscape material needs a weight-blended layer for each one you want.

HEIGHTS: the Scale Z above gives the TRUE heights, 0 to ${maxH()} m. The Studio's 3D view can exaggerate heights (the 3D height boost slider in Landscape mode); that is a view setting only.
Set the boost to 1 to see the terrain as it will look in Unreal. Buildings, plants and markers sit at true heights, so they only line up with the landscape when it is imported with exactly this Location and Scale.

AFTER IMPORT: click the Landscape actor and open Details > Transform. Location must read exactly X ${s.loc[0]}  Y ${s.loc[1]}  Z ${s.loc[2]}.
Unreal can move the actor by half the map size when it imports; if it differs, type these values in. The blockout paste and plants rely on them.
`;
}
function showSettings(){
  const s=ueSettings();
  $('ueInfo').textContent=`Resolution ${s.R} · ${s.quads}x${s.quads} quads, ${s.sections} sections, ${s.components} components · Scale X/Y ${s.scaleXY}, Z ${s.scaleZ} · Location ${s.loc.join(', ')}`+(s.R>4033?` · Very large: ${(s.R*s.R/1e6).toFixed(0)} million points. Unreal needs a lot of memory for this; 4033 uses a quarter of it, and you can scale the landscape up in Unreal (Scale X/Y) to keep the same world size.`:'');
}
const usedMaterials=()=>[...new Set([paint.base,...paint.rules.filter(r=>r.on).map(r=>r.mat),...featureMats()])];
function layerName(i){
  const clean=k=>paint.materials[k].name.replace(/[^A-Za-z0-9]+/g,' ').trim().split(' ').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join('')||'Layer';
  const name=clean(i);return paint.materials.findIndex((m,k)=>clean(k).toLowerCase()===name.toLowerCase())<i?name+i:name;
}
function gray8Png(R,pixels){
  const raw=new Uint8Array((R+1)*R);for(let y=0;y<R;y++)raw.set(pixels.subarray(y*R,(y+1)*R),y*(R+1)+1);
  return pack(R,8,raw);
}
async function pack(R,bits,raw){
  const packed=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const head=new Uint8Array(13),h=new DataView(head.buffer);h.setUint32(0,R);h.setUint32(4,R);head[8]=bits;
  return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',packed),chunk('IEND',new Uint8Array(0))],{type:'image/png'});
}
function r16(R){
  const out=new DataView(new ArrayBuffer(R*R*2));
  for(let y=0;y<R;y++)for(let x=0;x<R;x++)out.setUint16((y*R+x)*2,Math.round(65535*clamp(getH(x*(N-1)/(R-1),y*(N-1)/(R-1)))),true);
  return new Blob([out.buffer]);
}
// one 8-bit weight map per texture in use; at every point the maps add up to exactly 255
function weightMaps(R){
  const used=usedMaterials(),L=used.length,grid=new Float32Array(N*N*L),W=new Float32Array(paint.materials.length);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){weightsAt(x,y,H[y*N+x],slopeAt(x,y)[2],W);for(let l=0;l<L;l++)grid[(y*N+x)*L+l]=W[used[l]]}
  // Roads and Buildings come from the real road and building footprints, whatever their ground texture is; FoliageRemover is
  // roads and buildings with a margin and stands alone (it is not one of the blended weights)
  const maps=used.map(()=>new Uint8Array(R*R)),roads=new Uint8Array(R*R),bld=new Uint8Array(R*R),away=new Uint8Array(R*R),v=new Float64Array(L),n=new Int32Array(L);
  const cut=(a,sx,sy)=>{const X=Math.min(N-1,Math.round(sx)),Y=Math.min(N-1,Math.round(sy));return a[Y*N+X]},near=(sx,sy)=>{const X=Math.min(N-1,Math.round(sx)),Y=Math.min(N-1,Math.round(sy));for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=X+dx,y=Y+dy;if(x>=0&&y>=0&&x<N&&y<N&&(bldM[y*N+x]||rdM[y*N+x]))return 255}return 0};
  for(let y=0;y<R;y++)for(let x=0;x<R;x++){
    const sx=x*(N-1)/(R-1),sy=y*(N-1)/(R-1),X=Math.min(N-2,sx|0),Y=Math.min(N-2,sy|0),fx=sx-X,fy=sy-Y,i=(Y*N+X)*L;let total=0;
    for(let l=0;l<L;l++){v[l]=lerp(lerp(grid[i+l],grid[i+L+l],fx),lerp(grid[i+N*L+l],grid[i+N*L+L+l],fx),fy);total+=v[l]}
    let sum=0;for(let l=0;l<L;l++){v[l]*=255/total;n[l]=Math.floor(v[l]);sum+=n[l]}
    while(sum<255){let best=0;for(let l=1;l<L;l++)if(v[l]-n[l]>v[best]-n[best])best=l;n[best]++;sum++}
    const o=y*R+x,b=cut(bldM,sx,sy)?255:0,r=b?0:cut(rdM,sx,sy)?255:0;
    for(let l=0;l<L;l++)maps[l][o]=b||r?0:n[l];
    bld[o]=b;roads[o]=r;away[o]=near(sx,sy);
  }
  const out=used.map((m,l)=>[layerName(m),maps[l],false,paint.materials[m].color]);
  if(bldM.some(Boolean))out.push(['Buildings',bld]);
  if(rdM.some(Boolean))out.push(['Roads',roads]);
  if(bldM.some(Boolean)||rdM.some(Boolean))out.push(['FoliageRemover',away,true]);
  return out;
}
function albedoBlob(){
  const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),o=g.createImageData(N,N),W=new Float32Array(paint.materials.length);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){weightsAt(x,y,H[y*N+x],slopeAt(x,y)[2],W);const q=materialColour(W,x,y),k=(y*N+x)*4;o.data[k]=q[0];o.data[k+1]=q[1];o.data[k+2]=q[2];o.data[k+3]=255}
  g.putImageData(o,0,0);return new Promise(ok=>c.toBlob(ok));
}

/* foliage: positions match the landscape import settings above */
function plantRows(){
  const types=new Map(foliage.types.map(t=>[t.id,t])),m=mapM();
  return allPlants().filter(p=>types.has(p[2])).map(p=>({t:types.get(p[2]),x:(p[0]-.5)*m*100,y:(p[1]-.5)*m*100,z:getH(p[0]*(N-1),p[1]*(N-1))*maxH()*100,yaw:p[4],s:p[3]}));
}
const plantCSV=()=>'type,mesh,x_cm,y_cm,z_cm,yaw,scale\n'+plantRows().map(p=>[p.t.name.replace(/[,\r\n]/g,' '),p.t.erid.trim().replace(/[,\r\n"]/g,''),p.x.toFixed(1),p.y.toFixed(1),p.z.toFixed(1),p.yaw,p.s].join(',')).join('\n')+'\n';
// accepts "/Game/Trees/SM_Oak", "/Game/Trees/SM_Oak.SM_Oak" or a reference copied from the Content Browser
function meshPath(text){
  const found=text.match(/\/[A-Za-z0-9_\-\/]+(\.[A-Za-z0-9_\-]+)?/g);if(!found)return null;
  const path=found[found.length-1].replace(/^\/Script\/.*$/,'');if(!path)return null;
  return path.includes('.')?path:path+'.'+path.slice(path.lastIndexOf('/')+1);
}
// text that the UE4 editor turns into static mesh actors when pasted into a level
function plantMatFbx(){const cols=new Set();
  for(const p of plantRows()){if(meshPath(p.t.erid)||p.t.shape==='tuft')continue;cols.add(/^#[0-9a-fA-F]{6}$/.test(p.t.color||'')?p.t.color.toLowerCase():'#3f6f2a')}
  if(!cols.size)return null;cols.add('#5a4128');
  const parts=[...cols].map((c,i)=>({points:[[0,0,0],[10,0,0],[10,10,0],[0,10,0],[0,0,10],[10,0,10],[10,10,10],[0,10,10]].map(q=>[q[0]+i*20,q[1],q[2]]),faces:[[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],colour:c,collide:false}));
  return fbx('TerrainToolFoliage_Materials',parts)}
function plantT3D(){
  const rows=plantRows().map(p=>({...p,mesh:meshPath(p.t.erid)})).filter(p=>p.mesh);
  const actors=rows.map((p,i)=>`      Begin Actor Class=/Script/Engine.StaticMeshActor Name=ToolPlant_${i}
         Begin Object Class=/Script/Engine.StaticMeshComponent Name="StaticMeshComponent0"
         End Object
         Begin Object Name="StaticMeshComponent0"
            StaticMesh=StaticMesh'"${p.mesh}"'
            RelativeLocation=(X=${p.x.toFixed(1)},Y=${p.y.toFixed(1)},Z=${p.z.toFixed(1)})
            RelativeRotation=(Yaw=${p.yaw})
            RelativeScale3D=(X=${p.s},Y=${p.s},Z=${p.s})
         End Object
         StaticMeshComponent=StaticMeshComponent0
         RootComponent=StaticMeshComponent0
         ActorLabel="ToolPlant_${i}"
         FolderPath="TerrainToolFoliage"
      End Actor`);
  // plant types with no mesh path become simple block-outs from the engine's own shapes: trunk and crown for trees, a ball for bushes
  const MATDIR=contentFolder()+'/Foliage',TRUNK='#5a4128',ENG=n=>`/Engine/BasicShapes/${n}.${n}`,blk=(label,folder,mesh,x,y,z,yaw,sx,sy,sz,col)=>actors.push(`      Begin Actor Class=/Script/Engine.StaticMeshActor Name=ToolBlockPlant_${actors.length}
         Begin Object Class=/Script/Engine.StaticMeshComponent Name="StaticMeshComponent0"
         End Object
         Begin Object Name="StaticMeshComponent0"
            StaticMesh=StaticMesh'"${ENG(mesh)}"'${col?`\n            OverrideMaterials(0)=Material'"${MATDIR}/M_TT_${col.slice(1)}.M_TT_${col.slice(1)}"'`:''}
            RelativeLocation=(X=${x.toFixed(1)},Y=${y.toFixed(1)},Z=${z.toFixed(1)})
            RelativeRotation=(Yaw=${yaw})
            RelativeScale3D=(X=${sx.toFixed(3)},Y=${sy.toFixed(3)},Z=${sz.toFixed(3)})
         End Object
         StaticMeshComponent=StaticMeshComponent0
         RootComponent=StaticMeshComponent0
         ActorLabel="${label}"
         FolderPath="${folder}"
      End Actor`);
  for(const p of plantRows()){
    if(meshPath(p.t.erid)||p.t.shape==='tuft')continue;
    const H=p.t.height*p.s,W=p.t.width*p.s,nm=p.t.name.replace(/[^A-Za-z0-9]+/g,'_'),fo='TerrainToolFoliage/'+nm,z0=p.z,leaf=/^#[0-9a-fA-F]{6}$/.test(p.t.color||'')?p.t.color.toLowerCase():'#3f6f2a';
    if(p.t.shape==='bush'){blk(nm,fo,'Sphere',p.x,p.y,z0+H*50,p.yaw,W,W,H,leaf);continue}
    const pine=p.t.shape==='pine'||p.t.shape==='cypress'||p.t.shape==='poplar',th=H*(pine?.2:.4),tw=Math.max(.15,Math.min(.6,W*.07));
    blk(nm+'_trunk',fo,'Cylinder',p.x,p.y,z0+th*50,p.yaw,tw,tw,th,TRUNK);
    if(pine)blk(nm+'_crown',fo,'Cone',p.x,p.y,z0+(th+(H-th)/2)*100,p.yaw,W,W,H-th,leaf);
    else{const ch=H-th*.85;blk(nm+'_crown',fo,'Sphere',p.x,p.y,z0+(th*.85+ch/2)*100,p.yaw,W,W,ch,leaf)}
  }
  return{count:actors.length,text:`Begin Map\n   Begin Level\n${actors.join('\n')}\n   End Level\nBegin Surface\nEnd Surface\nEnd Map\n`};
}

/* block-out buildings and walls as scaled engine cubes; a pitched roof is two tilted slabs */
function blockT3D(){
  const m=mapM(),mh=maxH(),actors=[],deg=57.29578,f=v=>v.toFixed(2);
  const actor=(label,folder,x,y,z,yaw,pitch,roll,sx,sy,sz)=>{const id=`ToolBlock_${actors.length}`;actors.push(`      Begin Actor Class=/Script/Engine.StaticMeshActor Name=${id}
         Begin Object Class=/Script/Engine.StaticMeshComponent Name="StaticMeshComponent0"
         End Object
         Begin Object Name="StaticMeshComponent0"
            StaticMesh=StaticMesh'"/Engine/BasicShapes/Cube.Cube"'
            RelativeLocation=(X=${f((x-m/2)*100)},Y=${f((y-m/2)*100)},Z=${f(z*100)})
            RelativeRotation=(Pitch=${f(pitch)},Yaw=${f(yaw)},Roll=${f(roll)})
            RelativeScale3D=(X=${f(sx)},Y=${f(sy)},Z=${f(sz)})
         End Object
         StaticMeshComponent=StaticMeshComponent0
         RootComponent=StaticMeshComponent0
         ActorLabel="${label}"
         FolderPath="${folder}"
      End Actor`)};
  // a bridge mesh goes in as its box version
  for(const p of MESHP.boxes(pieces())){
    if(p.shape==='bank')continue;   // rock sections come with the building kit
    const folder='TerrainToolBlockout/'+p.name.split('_')[0].replace(/\d+$/,''),ground=(p.z0+p.z1)/2*mh,yaw=p.yaw*deg,rise=(p.z1-p.z0)*mh;
    // street details are small: every part of them goes in as a block
    if(p.shape==='box'||p.det)actor(p.name,folder,p.x,p.y,ground+(p.lift||0)+p.height/2,yaw,Math.atan2(rise,p.len)*deg,0,Math.hypot(p.len,rise),p.depth,p.height);
    else{const half=p.depth/2,slant=Math.hypot(half,p.height),tilt=Math.atan2(p.height,half)*deg;
      for(const side of[1,-1]){const off=side*half/2;actor(p.name+'_roof',folder,p.x-Math.sin(p.yaw)*off,p.y+Math.cos(p.yaw)*off,ground+(p.lift||0)+p.height/2,yaw,0,side*tilt,p.len,slant,.2)}}
  }
  return{count:actors.length,text:`Begin Map
   Begin Level
${actors.join('\n')}
   End Level
Begin Surface
End Surface
End Map
`};
}
$('fue').onclick=()=>{
  if(!pieces().length)return alert('There is nothing to export yet.');
  const out=blockT3D();
  if(out.count>5000&&!confirm(`${out.count} separate actors may make the editor very slow. Export anyway?`))return;
  textDownload(out.text,fileName()+'_blockout_paste.t3d.txt');
};

function uePaintPy(){const m=mapM();return`# Terrain tool: paints the landscape from albedo.png, no weight-map layers needed.
# Needs Edit > Plugins > "Python Editor Script Plugin" (restart the editor). Run with File (UE4) or Tools (UE5) > Execute Python Script.
# Keep this file next to albedo.png. It imports the picture, builds a material that stretches it over the landscape, and puts it on the landscape.
import os
import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
FOLDER = '${contentFolder()}/Paint'
SIZE_CM = ${m*100}
tools = unreal.AssetToolsHelpers.get_asset_tools()
mel = unreal.MaterialEditingLibrary
lib = unreal.EditorAssetLibrary

land = None
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem).get_all_level_actors() if hasattr(unreal, 'EditorActorSubsystem') else unreal.EditorLevelLibrary.get_all_level_actors()
for a in actors:
    if isinstance(a, unreal.LandscapeProxy):
        land = a
        break
if land is None:
    raise RuntimeError('No landscape in the open level. Import the landscape first, then run this again.')
origin, ext = land.get_actor_bounds(False)
minx = origin.x - ext.x
miny = origin.y - ext.y
size = ext.x * 2.0
if abs(size - SIZE_CM) > SIZE_CM * 0.05:
    unreal.log_warning('Landscape is %.0f cm wide but the export expects %.0f cm. Using the landscape.' % (size, SIZE_CM))
unreal.log('Landscape corner %.0f, %.0f  size %.0f cm' % (minx, miny, size))

task = unreal.AssetImportTask()
task.filename = os.path.join(HERE, 'albedo.png')
task.destination_path = FOLDER
task.destination_name = 'T_TT_Albedo'
task.automated = True
task.replace_existing = True
task.save = True
tools.import_asset_tasks([task])
tex = lib.load_asset(FOLDER + '/T_TT_Albedo')
if tex is None:
    raise RuntimeError('Could not import albedo.png from ' + HERE)
tex.set_editor_property('never_stream', True)
lib.save_loaded_asset(tex)

name = 'M_TT_LandscapePaint'
if lib.does_asset_exist(FOLDER + '/' + name):
    lib.delete_asset(FOLDER + '/' + name)
mat = tools.create_asset(name, FOLDER, unreal.Material, unreal.MaterialFactoryNew())

def node(cls, x, y):
    return mel.create_material_expression(mat, cls, x, y)

wp = node(unreal.MaterialExpressionWorldPosition, -1100, 0)
mask = node(unreal.MaterialExpressionComponentMask, -900, 0)
mask.set_editor_property('r', True)
mask.set_editor_property('g', True)
mask.set_editor_property('b', False)
mask.set_editor_property('a', False)
shift = node(unreal.MaterialExpressionConstant2Vector, -900, 160)
shift.set_editor_property('r', -minx)
shift.set_editor_property('g', -miny)
add = node(unreal.MaterialExpressionAdd, -700, 0)
scale = node(unreal.MaterialExpressionMultiply, -500, 0)
scale.set_editor_property('const_b', 1.0 / size)
sample = node(unreal.MaterialExpressionTextureSample, -250, 0)
sample.set_editor_property('texture', tex)
rough = node(unreal.MaterialExpressionConstant, -250, 300)
rough.set_editor_property('r', 0.95)

mel.connect_material_expressions(wp, '', mask, '')
mel.connect_material_expressions(mask, '', add, 'A')
mel.connect_material_expressions(shift, '', add, 'B')
mel.connect_material_expressions(add, '', scale, 'A')
mel.connect_material_expressions(scale, '', sample, 'UVs')
mel.connect_material_property(sample, 'RGB', unreal.MaterialProperty.MP_BASE_COLOR)
mel.connect_material_property(rough, '', unreal.MaterialProperty.MP_ROUGHNESS)
mel.recompile_material(mat)
lib.save_loaded_asset(mat)

land.set_editor_property('landscape_material', mat)
unreal.log('Done. The landscape now uses ' + FOLDER + '/' + name + '. Save the level.')
`}
function foliageKit(){const out=[];if(!allPlants().length||typeof treeMeshes!=='function')return out;
  const meshes=treeMeshes(),by=new Map();
  for(const a of treeActors()){if(!by.has(a.name)){const ty=foliage.types.find(t=>treeName(t)===a.name)||{};by.set(a.name,{name:a.name,label:a.group.replace(/^Trees\//,''),ref:a.ref||null,shape:ty.shape||'leaf',w:ty.width||6,h:ty.height||8,rows:[]})};by.get(a.name).rows.push([+a.x.toFixed(1),+a.y.toFixed(1),+a.z.toFixed(1),+a.yaw,+(+a.scale).toFixed(3)])}
  for(const m of meshes)if(by.has(m.name))out.push([`foliage_meshes/${m.name}.fbx`,fbx(m.name,m.parts)]);
  out.push(['foliage_instances.json',JSON.stringify({folder:contentFolder(),types:[...by.values()]})]);return out}
async function landscapePack(){
  const R=exportSize(),files=[['import_settings.txt',settingsText()],[`heightmap_${R}.png`,await png16(R,false)],...(R<=2017?[[`heightmap_${R}.r16`,r16(R)]]:[])];   // the raw copy doubles a huge pack; the PNG imports the same
  {const wm=weightMaps(R);for(const[name,pixels]of wm){files.push([`layers/${name}.png`,await gray8Png(R,pixels)]);files.push([`layers/${name}.r8`,new Blob([pixels])])}files.push(['layers/layers.json',JSON.stringify({size:R,layers:wm.filter(w=>!w[2]).map(w=>w[0]),colors:wm.filter(w=>!w[2]).map(w=>w[3]||''),independent:wm.filter(w=>w[2]).map(w=>w[0])})])}
  files.push(['albedo.png',await albedoBlob()]);files.push(['unreal_paint.py',uePaintPy()]);files.push(...foliageKit());files.push(['content_folder.txt',contentFolder()]);if(/^(ohd|squad)$/.test((window.STUDIO&&STUDIO.key)||'')||/harsh|doorstop|ohd|squad/i.test(document.title))files.push(['sdk.txt','This export was made in an SDK edition: its assets must be inside the mod folder.']);
  if(allPlants().length){files.push(['foliage.csv',plantCSV()]);const t=plantT3D();if(t.count)files.push(['foliage_paste.t3d.txt',t.text]);const mf=plantMatFbx();if(mf)files.push(['foliage_materials.fbx',mf])}
  if(hasFeatures()){files.push(['roads_buildings.csv',featureCSV()]);if(pieces().length)files.push(['blockout_paste.t3d.txt',blockT3D().text])}
  files.push(...markerFiles(''));
  return zip(files);
}
async function slow(work){
  $('busy').style.display='flex';await new Promise(o=>setTimeout(o,30));
  try{await work()}catch(e){console.error(e);alert('Export failed. Try a smaller export size.')}finally{$('busy').style.display='none'}
}
$('ueCopy').onclick=()=>textDownload(settingsText(),fileName()+'_import_settings.txt');
$('uePack').onclick=()=>slow(async()=>download(await landscapePack(),`${fileName()}_UE4_${exportSize()}.zip`));
$('ueHeight').onclick=()=>slow(async()=>download(await png16(exportSize(),false),`${fileName()}_heightmap_${exportSize()}.png`));
$('colorMap').onclick=()=>slow(async()=>download(await albedoBlob(),`${fileName()}_albedo_${N}.png`));
const textDownload=(text,name)=>download(new Blob([text],{type:'text/plain'}),name);
const noPlants=()=>{if(allPlants().length)return false;alert('There are no plants to export yet.');return true};
$('csv').onclick=()=>{if(!noPlants())textDownload(plantCSV(),fileName()+'_foliage.csv')};
$('t3d').onclick=()=>{
  if(noPlants())return;
  const out=plantT3D(),missing=inUse().filter(t=>!meshPath(t.erid)).map(t=>t.name);
  if(!out.count)return alert('There are no plants to export.');
  if((out.count>5000)&&!confirm((missing.length?`No mesh path, so drawn as simple block-outs: ${missing.join(', ')}.\n`:'')+(out.count>5000?`${out.count} separate actors may make the editor very slow.\n`:'')+'Export anyway?'))return;
  textDownload(out.text,fileName()+'_foliage_paste.t3d.txt');const mf=plantMatFbx();if(mf)setTimeout(()=>textDownload(mf,fileName()+'_foliage_materials.fbx'),500);
};
for(const id of['res','mapSize','maxH','pname'])$(id).addEventListener('input',showSettings);

