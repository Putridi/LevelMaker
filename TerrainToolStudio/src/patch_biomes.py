# Run after patch_compare.py: biome presets that recolour the whole map and re-plan where each texture goes.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function applyBiome(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


NEW = r'''/* --- biome presets --- */
// mats recolours the standard texture layers, extra adds new ones, rules(w) lists [name, layer, options] with w the water level
const BIOMES={
  temperate:{label:'Temperate (green, default)',pal:'temperate'},
  desert:{label:'Desert',pal:'desert',base:'Dune sand',
    mats:{Grass:'#a39a5c','Dry grass':'#b9a468',Dirt:'#a8794e',Mud:'#7d5e41',Sand:'#dcc48e',Rock:'#8e7b66',Gravel:'#b3a283','Forest floor':'#8a7f52',Snow:'#eadfc8'},
    extra:{'Dune sand':'#d9c18a','Red soil':'#b4764a'},
    rules:w=>[['Sand drifts','Sand',{cover:.5,patch:150}],['Scrub patches','Dry grass',{cover:.18,patch:90}],['Red soil patches','Red soil',{cover:.25,patch:110,sMax:25}],['Gravel flats','Gravel',{hMin:.4,hBlend:.15,cover:.5}],['Dry riverbed','Dirt',{hMax:w+.03,hBlend:.02,sMax:12,ragged:2}],['Cliff rock','Rock',{sMin:30}]]},
  mesa:{label:'Mesa / badlands',pal:'mesa',base:'Red earth',
    mats:{Grass:'#9a8a52','Dry grass':'#b49a5a',Dirt:'#a85a3a',Mud:'#6e4430',Sand:'#d8b888',Rock:'#8a5a46',Gravel:'#a88a70','Forest floor':'#6a5a38',Snow:'#e8d8c0'},
    extra:{'Red earth':'#b0603c','Red rock':'#a5502f','Ochre band':'#d29a55','Cream band':'#dcc9a0','Dark band':'#6e3a2b'},
    rules:w=>[['Sand washes','Sand',{hMax:w+.05,sMax:15,cover:.6,patch:70,ragged:2}],['Cream strata','Cream band',{hMin:.26,hMax:.33,hBlend:.012,sMin:16,ragged:3}],['Ochre strata','Ochre band',{hMin:.38,hMax:.46,hBlend:.012,sMin:16,ragged:3}],['Dark strata','Dark band',{hMin:.52,hMax:.58,hBlend:.012,sMin:16,ragged:3}],['Cream strata high','Cream band',{hMin:.64,hMax:.7,hBlend:.012,sMin:16,ragged:3}],['Mesa top scrub','Dry grass',{hMin:.74,sMax:14,cover:.55,patch:80}],['Red cliffs','Red rock',{sMin:38}]]},
  swamp:{label:'Swamp / marsh',pal:'swamp',base:'Moss',
    mats:{Grass:'#4d6034','Dry grass':'#7a7a45',Dirt:'#4b3f2c',Mud:'#3b3322',Sand:'#8c8461',Rock:'#5d5f55',Gravel:'#6b6a5a','Forest floor':'#2f3a22',Snow:'#d8dccf'},
    extra:{Moss:'#566b34',Peat:'#33291d',Algae:'#5c7a2e'},
    rules:w=>[['Hummocks','Dry grass',{cover:.25,patch:60,sMax:10}],['Peat patches','Peat',{cover:.35,patch:80}],['Reed beds','Forest floor',{cover:.3,patch:130,hMin:w+.02,hMax:.5}],['Algae pools','Algae',{cover:.22,patch:50,sMax:6,hMax:.35}],['Mud flats','Mud',{hMax:w+.04,hBlend:.02,sMax:20,ragged:1.5}],['Rock','Rock',{sMin:36}]]},
  jungle:{label:'Jungle / tropical',pal:'jungle',base:'Jungle floor',
    mats:{Grass:'#356b2a','Dry grass':'#6f8a3a',Dirt:'#7a4a32',Mud:'#4a3526',Sand:'#b8a574',Rock:'#66705c',Gravel:'#7d7a66','Forest floor':'#1f3a1a',Snow:'#d5ddd0'},
    extra:{'Jungle floor':'#26401d','Leaf litter':'#4a3a22','Red clay':'#92502f','Moss rock':'#56684a'},
    rules:w=>[['Lush grass','Grass',{cover:.5,patch:100,sMax:30}],['Leaf litter','Leaf litter',{cover:.4,patch:60,sMax:35}],['Red clay','Red clay',{cover:.15,patch:70,sMax:20}],['Dense floor','Forest floor',{cover:.6,patch:200,hMin:w+.03}],['Muddy banks','Mud',{hMax:w+.03,hBlend:.02,sMax:20,ragged:1}],['Mossy rock','Moss rock',{sMin:28}],['Cliff rock','Rock',{sMin:45}]]},
  savanna:{label:'Savanna / steppe',pal:'savanna',base:'Golden grass',
    mats:{Grass:'#8c9a46','Dry grass':'#c4aa5a',Dirt:'#9a6a40',Mud:'#6a4e34',Sand:'#d2ba82',Rock:'#8a7a66',Gravel:'#a89a78','Forest floor':'#6a6a38',Snow:'#e8e0cc'},
    extra:{'Golden grass':'#cdb561','Red soil':'#a5663c'},
    rules:w=>[['Green patches','Grass',{cover:.3,patch:160}],['Dry grass','Dry grass',{cover:.4,patch:120}],['Red soil','Red soil',{cover:.2,patch:80,sMax:25}],['Dust tracks','Sand',{cover:.1,patch:40,sMax:10}],['Mud shore','Mud',{hMax:w+.015,hBlend:.01,sMax:25,ragged:1}],['Rocky outcrops','Rock',{sMin:30}]]},
  arctic:{label:'Arctic / snow',pal:'winter',base:'Snow',
    mats:{Grass:'#7d8a70','Dry grass':'#9a9a80',Dirt:'#6a6458',Mud:'#4a463e',Sand:'#b8b4a6',Rock:'#78787a',Gravel:'#8e8f8c','Forest floor':'#4a5342',Snow:'#f2f5f8'},
    extra:{'Frozen ground':'#8c8f84',Ice:'#b9d3de'},
    rules:w=>[['Frozen ground','Frozen ground',{cover:.3,patch:90}],['Tundra moss','Grass',{cover:.2,patch:70,hMax:.5,sMax:20}],['Gravel','Gravel',{cover:.15,patch:60}],['Ice shore','Ice',{hMax:w+.02,hBlend:.015,sMax:12}],['Cliff rock','Rock',{sMin:34}]]},
  mediterranean:{label:'Mediterranean hills',pal:'mediterranean',base:'Dry grass',
    mats:{Grass:'#7a8a4a','Dry grass':'#b0a468',Dirt:'#a8744a',Mud:'#6a4e36',Sand:'#d8c898',Rock:'#b6ae9c',Gravel:'#c2b9a0','Forest floor':'#4f5c33',Snow:'#e6e2d8'},
    extra:{'Terracotta soil':'#b5683e',Limestone:'#cfc7b4','Olive grove floor':'#8a8a4e'},
    rules:w=>[['Green meadows','Grass',{cover:.4,patch:120}],['Terracotta soil','Terracotta soil',{cover:.25,patch:90,sMax:25}],['Olive grove floor','Olive grove floor',{cover:.3,patch:140,hMin:w+.04,hMax:.55}],['Gravel','Gravel',{hMin:.5,hBlend:.1,cover:.6}],['Shore pebbles','Gravel',{hMax:w+.015,sMax:25}],['Limestone outcrops','Limestone',{sMin:26}],['Cliff','Rock',{sMin:42}]]},
  volcanic:{label:'Volcanic / ash',pal:'volcanic',base:'Black ash',
    mats:{Grass:'#4a5a36','Dry grass':'#6a6a42',Dirt:'#4a3a32',Mud:'#2e2824',Sand:'#3a3836',Rock:'#4a484a',Gravel:'#5a5654','Forest floor':'#33402a',Snow:'#d0d0d0'},
    extra:{'Black ash':'#2a2a2c',Basalt:'#3f3e42',Sulphur:'#c9b53a','Red scoria':'#7a3a2a'},
    rules:w=>[['Ash drifts','Dirt',{cover:.35,patch:100}],['Scoria','Red scoria',{cover:.2,patch:70,sMax:30}],['Hardy grass','Grass',{cover:.15,patch:120,hMax:.4,sMax:15}],['Gravel','Gravel',{hMin:.55,hBlend:.1,cover:.5}],['Sulphur vents','Sulphur',{cover:.04,patch:30,hMin:.5,sMax:20}],['Basalt','Basalt',{sMin:28}]]},
  autumn:{label:'Autumn woodland',pal:'autumn',base:'Grass',
    mats:{Grass:'#7a8a3a','Dry grass':'#b0903e',Dirt:'#7a5236',Mud:'#4f3b28',Sand:'#c4ae7a',Rock:'#76705f',Gravel:'#908a78','Forest floor':'#6a4a2a',Snow:'#eef1f5'},
    extra:{'Fallen leaves':'#b4742a'},
    rules:w=>[['Dry grass patches','Dry grass',{cover:.4,patch:140}],['Leaf carpets','Fallen leaves',{cover:.4,patch:90,hMin:w+.03,hMax:.6}],['Forest floor','Forest floor',{cover:.35,patch:200,sMax:25,hMin:w+.05,hMax:.55}],['Dirt patches','Dirt',{cover:.18,patch:45}],['Shore sand','Sand',{hMax:w+.018,hBlend:.012,sMax:25,ragged:1}],['Cliff rock','Rock',{sMin:34}],['Mountain snow','Snow',{hMin:.6,hBlend:.08,sMax:55,ragged:12}]]}
};
Object.assign(PAL,{mesa:[[196,120,84],[176,96,64],[150,74,52],[120,60,46],[220,190,150]],swamp:[[82,84,52],[74,92,50],[70,84,48],[60,70,44],[120,124,96]],jungle:[[120,110,70],[40,92,42],[34,78,36],[44,68,40],[110,120,100]],
  savanna:[[200,176,110],[170,160,80],[150,140,74],[130,110,72],[200,190,160]],mediterranean:[[200,185,140],[130,140,80],[150,140,86],[170,140,100],[225,220,205]],volcanic:[[60,58,56],[48,46,46],[70,64,60],[90,76,66],[170,165,160]],autumn:[[170,150,100],[150,110,56],[130,92,52],[110,84,56],[225,225,228]]});
let biomeBackup=null;
// recolours every texture layer for the climate and re-plans which layer lands where; the height colours follow
function applyBiome(key){
  const mine=key.startsWith('my:')?MY[+key.slice(3)]:null,B=mine?{pal:mine.pal}:BIOMES[key];if(!B)return;
  biomeBackup=JSON.stringify(paint);const w=+$('water').value,seed=paint.seed;
  if(mine)paint=JSON.parse(JSON.stringify(mine.paint));
  else if(!B.rules)paint=defaultPaint();
  else{const mats=defaultMats();for(const m of mats)if(B.mats[m.name])m.color=B.mats[m.name];
    for(const[n,c]of Object.entries(B.extra||{}))mats.push({name:n,color:c,image:null,tile:20});
    const ix=n=>mats.findIndex(m=>m.name===n);
    paint={materials:mats,base:ix(B.base),seed,rules:B.rules(w).map(([n,m,o])=>rule(n,ix(m),o))}}
  paint.seed=seed;$('colors').value=B.pal;solo=null;prepareMaterials();buildPanel();buildFoliage();refresh();
}
// your own presets: the current layers, colours and rules, kept in this program and exportable as a file
let MY=[];try{MY=JSON.parse(localStorage.getItem('studioBiomes')||'[]')}catch(e){}
const keepMy=()=>{try{localStorage.setItem('studioBiomes',JSON.stringify(MY))}catch(e){$('fnote').textContent='Could not store the preset (storage is full).'}};
function fillBiomes(pick){
  $('biome').innerHTML=Object.entries(BIOMES).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join('')+(MY.length?'<optgroup label="My presets">'+MY.map((m,i)=>`<option value="my:${i}">${m.name.replace(/</g,'&lt;')}</option>`).join('')+'</optgroup>':'');
  if(pick)$('biome').value=pick;
}
fillBiomes();
const myNow=name=>({name,pal:$('colors').value,paint:JSON.parse(JSON.stringify(paint))});
const mySel=()=>$('biome').value.startsWith('my:')?+$('biome').value.slice(3):-1;
$('biomeName').oninput=()=>{};
$('biomeSave').onclick=()=>{const name=$('biomeName').value.trim();if(!name){$('fnote').textContent='Type a name for the preset first.';return}
  const at=MY.findIndex(m=>m.name===name);if(at>=0&&!confirm(`Replace your preset "${name}" with the current layers?`))return;
  if(at>=0)MY[at]=myNow(name);else MY.push(myNow(name));keepMy();fillBiomes('my:'+(at>=0?at:MY.length-1));$('fnote').textContent=`Saved "${name}". It is in the Biome preset list under My presets.`};
$('biomeUpdate').onclick=()=>{const i=mySel();if(i<0){$('fnote').textContent='Pick one of your own presets in the list first.';return}
  const name=$('biomeName').value.trim()||MY[i].name;MY[i]=myNow(name);keepMy();fillBiomes('my:'+i);$('fnote').textContent=`Updated "${name}" with the current layers.`};
$('biomeDelete').onclick=()=>{const i=mySel();if(i<0){$('fnote').textContent='Pick one of your own presets in the list first.';return}
  if(!confirm(`Delete your preset "${MY[i].name}"?`))return;MY.splice(i,1);keepMy();fillBiomes();$('fnote').textContent='Preset deleted.'};
$('biome').addEventListener('change',()=>{const i=mySel();if(i>=0)$('biomeName').value=MY[i].name});
$('biomeExport').onclick=()=>{if(!MY.length){$('fnote').textContent='You have no presets of your own yet.';return}download(new Blob([JSON.stringify({app:'terrain-biomes',presets:MY})],{type:'application/json'}),'my-biome-presets.json')};
$('biomeImport').onclick=()=>$('biomeFile').click();
$('biomeFile').onchange=async()=>{const f=$('biomeFile').files[0];$('biomeFile').value='';if(!f)return;
  try{const j=JSON.parse(await f.text());if(j.app!=='terrain-biomes'||!Array.isArray(j.presets))throw 0;let n=0;
    for(const p of j.presets){if(!p||!p.name||!p.paint||!Array.isArray(p.paint.materials)||!Array.isArray(p.paint.rules))continue;const at=MY.findIndex(m=>m.name===p.name);if(at>=0)MY[at]=p;else MY.push(p);n++}
    keepMy();fillBiomes();$('fnote').textContent=`Imported ${n} preset${n===1?'':'s'}.`}catch(e){$('fnote').textContent='That file is not a biome preset file.'}};
$('biomeGo').onclick=()=>{if(paint.materials.some(m=>m.image)&&!confirm('A biome replaces the texture layers, including pictures you added. The Undo biome button brings them back. Continue?'))return;const k=$('biome').value;applyBiome(k);$('fnote').textContent=(k.startsWith('my:')?MY[+k.slice(3)].name:BIOMES[k].label)+' colours applied. Press Undo biome to go back.'};
$('biomeUndo').onclick=()=>{if(!biomeBackup)return;paint=JSON.parse(biomeBackup);biomeBackup=null;solo=null;prepareMaterials();buildPanel();buildFoliage();refresh()};
// the preset maps come with their own climate
const SCENARIO_BIOME={bocage:'temperate',afghan:'desert',italian:'mediterranean',eastern:'temperate',desert:'desert',coast:'temperate'};
{const build=buildScenario;buildScenario=function(key){build(key);const b=SCENARIO_BIOME[key];if(b)applyBiome(b)}}

/* --- military bases --- */'''
rep('/* --- military bases --- */', NEW)

rep('<option value="winter">Winter</option></select></label>',
    '<option value="winter">Winter</option><option value="mesa">Mesa</option><option value="swamp">Swamp</option><option value="jungle">Jungle</option><option value="savanna">Savanna</option><option value="mediterranean">Mediterranean</option><option value="volcanic">Volcanic</option><option value="autumn">Autumn</option></select></label>')
rep('<div id="baseBox"></div>',
    '<label><span>Biome preset</span><select id="biome"></select></label>\n<div class="row"><button id="biomeGo">Apply biome colours</button><button id="biomeUndo">Undo biome</button></div>\n<p>A biome recolours every texture layer and re-plans where each one goes (strata on a mesa, mud and peat in a swamp, leaf litter in a jungle). You can still edit the layers and rules afterwards.</p>\n<label><span>My preset name</span><input type="text" id="biomeName" placeholder="e.g. Dusty plateau"></label>\n<div class="row"><button id="biomeSave">Save current as new</button><button id="biomeUpdate">Update selected</button></div>\n<div class="row"><button id="biomeDelete">Delete selected</button><button id="biomeExport">Export my presets</button><button id="biomeImport">Import</button></div>\n<p>Edit the base texture, layer colours and rules below until the map looks right, type a name, and save it. Your presets appear in the list above and are kept in this program; export them to share or back them up.</p>\n<input type="file" id="biomeFile" accept=".json,application/json" hidden>\n<div id="baseBox"></div>')

open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('ok', len(s))
