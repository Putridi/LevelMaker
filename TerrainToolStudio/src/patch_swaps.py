# Run after patch_pluginhooks.py: one mesh for things that differ only in colour, in the Unreal level.
# Shipping containers become one container mesh stacked per level; street details (cars, vans, bins, awnings) of the
# same shape share one mesh; buildings with a mesh of their own share it when their shape is exactly the same; walls,
# rocks and other blocks have one mesh per kind instead of one per colour.
# A part whose colour changes from copy to copy gets a material slot named M_TT_rrggbb_S<k> (its default colour);
# the library item lists them ('swap', and 'slots' = their index in the FBX), and each row gets a 10th value: the
# colour (rrggbb) of every slot for that copy. build_level.py sets those per actor (an instance of M_TT_Master per
# colour) and makes a foliage type per colouring; the paste files set OverrideMaterials.
import json
import re

path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function swapSlots(' not in s, 'already applied'


def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (s.count(old), old[:90])
    s = s.replace(old, new)


# ---- the slots: which parts change colour, and which change together ----
rep("function unrealLevel(meshes){\n", r"""// One mesh for copies that differ only in colour. ways: the colour of each part, one list per look; the first is the
// mesh's own. A part whose colour changes between looks gets a material slot M_TT_rrggbb_S<k> (its own colour), and
// parts that always change together share one. paint(look) gives the colour of each slot (rrggbb) for a copy's row.
function swapSlots(parts,ways){
  const one=ways[0],key=new Map(),of=parts.map((p,i)=>{if(ways.every(c=>c[i]===one[i]))return -1;const v=ways.map(c=>c[i]).join();if(!key.has(v))key.set(v,{k:key.size,i});return key.get(v).k});
  const first=[...key.values()].map(q=>q.i),hex=c=>String(c).slice(1,7).toLowerCase(),names=first.map((i,k)=>`M_TT_${hex(one[i])}_S${k}`);
  return{names,parts:parts.map((p,i)=>of[i]<0?p:{...p,slot:names[of[i]]}),paint:c=>first.map(i=>hex(c[i]))};
}
function unrealLevel(meshes){
""")
rep("  const add=(name,make,row)=>{if(!library.has(name))library.set(name,{name,...make()});(place[name]||(place[name]=[])).push(row.map(n))};\n",
    r"""  const add=(name,make,row)=>{if(!library.has(name))library.set(name,{name,...make()});(place[name]||(place[name]=[])).push(row.map(v=>Array.isArray(v)?v:n(v)))};
  // copies of one mesh, each [row, colour of each part]: the mesh is imported once and every copy sets the colour of its
  // slots (a 10th value in its row). With more than `most` slots it adds nothing and says so.
  const addAll=(name,make,list,most=8)=>{if(!list.length)return true;const item=make(),own=item.parts.map(p=>p.colour),seen=new Map([[own.join(),own]]);
    for(const[,c]of list)if(c.length===own.length&&!seen.has(c.join()))seen.set(c.join(),c);
    const ways=[...seen.values()];if(ways.length<2){for(const[row]of list)add(name,()=>item,row);return true}
    const S=swapSlots(item.parts,ways);if(S.names.length>most)return false;
    const order=[...new Set(S.parts.filter(p=>!p.hullOnly).map(p=>p.slot||'atlas'))],it={...item,parts:S.parts,swap:S.names,slots:S.names.map(q=>order.indexOf(q))};
    for(const[row,c]of list)add(name,()=>it,[...row,S.paint(c.length===own.length?c:own)]);return true};
""")

# ---- buildings that need a mesh of their own (patch_levelfit.py): ones of exactly the same shape share it ----
rep("shapeOf(g.parts).some((v,k)=>Math.abs(base[k]*sc[k]-v)>Math.max(50,.12*v)))){add(g.name,()=>({kind:'building',group:'Buildings',size:[b.w*100,b.d*100,b.h*100],parts:g.parts}),[g.x,g.y,g.z,0,g.yaw,0,1,1,1]);continue}",
    "shapeOf(g.parts).some((v,k)=>Math.abs(base[k]*sc[k]-v)>Math.max(50,.12*v)))){const key=g.parts.map(q=>q.faces.length+':'+q.points.map(v=>v.map(c=>c.toFixed(1)).join()).join(' ')).join(';');let S=same.get(key);if(!S)same.set(key,S=[]);S.push({g,b});continue}")
rep("  // street details: one shared mesh for each kind, placed by the script\n",
    r"""  for(const list of same.values()){const{g,b}=list[0],own=x=>()=>({kind:'building',group:'Buildings',size:[x.b.w*100,x.b.d*100,x.b.h*100],parts:x.g.parts});
    if(!addAll(g.name,own({g,b}),list.map(x=>[[x.g.x,x.g.y,x.g.z,0,x.g.yaw,0,1,1,1],x.g.parts.map(q=>q.colour)])))for(const x of list)add(x.g.name,own(x),[x.g.x,x.g.y,x.g.z,0,x.g.yaw,0,1,1,1])}
  // street details: one shared mesh for each kind, placed by the script
""")

# ---- shipping containers: one container, stacked, each level its own colour ----
rep("  for(const[type,list]of types){list.sort((a,c)=>a.b.w*a.b.d-c.b.w*c.b.d);",
    r"""  // shipping containers: one container mesh placed once for every level of every stack, each with its own colour
  // (damaged stacks keep a mesh of their own below)
  const boxes=[],same=new Map();
  for(const[type,list]of types){if(!BUILD[type]||BUILD[type].site!=='container')continue;const hurt=list.filter(x=>x.b.ruin>0);boxes.push(...list.filter(x=>!(x.b.ruin>0)));if(hurt.length)types.set(type,hurt);else types.delete(type)}
  if(boxes.length){
    const low=q=>Math.min(...q.points.map(v=>v[2])),levels=g=>{const L=[];for(const q of g.parts){const i=Math.max(0,Math.round(low(q)/260));(L[i]||(L[i]=[])).push(q)}return[...L]};
    const{g:g0,b:b0}=boxes[0],unit=levels(g0)[0]||[],u0=unit.length?Math.min(...unit.map(low)):0,list=[];
    for(const{g,b}of boxes){const L=levels(g);
      if(!unit.length||L.some(l=>!l||l.length!==unit.length)){add(g.name,()=>({kind:'building',group:'Buildings',size:[b.w*100,b.d*100,b.h*100],parts:g.parts}),[g.x,g.y,g.z,0,g.yaw,0,1,1,1]);continue}
      for(const l of L)list.push([[g.x,g.y,g.z+Math.min(...l.map(low))-u0,0,g.yaw,0,b.w/b0.w,b.d/b0.d,1],l.map(q=>q.colour)])}
    addAll('SM_TT_Container',()=>({kind:'building',group:'Buildings',size:[b0.w*100,b0.d*100,Math.max(1,...unit.flatMap(q=>q.points.map(v=>v[2]-u0)))],parts:unit}),list,Infinity)}
  for(const[type,list]of types){list.sort((a,c)=>a.b.w*a.b.d-c.b.w*c.b.d);""")

# ---- street details: copies of the same shape share a mesh (details.js) ----
rep("  DET.unreal(add);\n", "  DET.unreal(add,addAll);\n")

# ---- walls, rocks and other blocks: one mesh for each kind, whatever its colour ----
rep("""  const colours=new Map();
  for(const p of pieces()){""", """  // walls, rocks and other blocks: one mesh for each kind; every copy sets its own colour (rocks keep one colour for
  // stony ground and one for earth, so there are only two foliage types of them)
  const kinds=new Map();
  for(const p of pieces()){""")
rep("""    // walls and rocks have one mesh each; other things keep a mesh for each of their colours
    const tone=rock?(/^#8|^#a39|^#7c7|^#989/.test(p.colour)?'Stone':'Earth'):wall?'':p.colour;
    const key=label+'|'+tone;let name=colours.get(key);
    if(!name){let k=1;const stem='SM_TT_'+label+(rock?'_'+tone:'');name=stem;while([...colours.values()].includes(name))name=stem+'_'+(++k);colours.set(key,name)}
""", """    let K=kinds.get(label);if(!K)kinds.set(label,K={make:null,n:1,tones:{},list:[]});
    const tone=rock?(/^#8|^#a39|^#7c7|^#989/.test(p.colour)?'Stone':'Earth'):'',colour=rock?(K.tones[tone]||(K.tones[tone]=p.colour)):p.colour;
""")
rep("""    if(p.seg)add(name,()=>({kind:'block',group:'Walls',size:[250,16,120],parts:[unitPart('box',p.colour,2.5,.08,.14,0,.54),unitPart('box',p.colour,2.5,.08,.14,0,.98),unitPart('box',p.colour,.16,.16,1.2,-1.17)]}),[x,y,z,pitch,q.yaw*deg,0,long/2.5,1,q.height/1.2]);
    else add(name,()=>({kind:rock?'rock':'block',group:rock?'Rocks':wall?'Walls':'Structures',size:[100,100,100],parts:[unitPart(p.shape,p.colour,1,1,1)]}),[x,y,z,pitch,p.yaw*deg,0,long,p.depth,p.height]);
  }
""", """    if(!K.make){if(p.seg){K.n=3;K.make=()=>({kind:'block',group:'Walls',size:[250,16,120],parts:[unitPart('box',colour,2.5,.08,.14,0,.54),unitPart('box',colour,2.5,.08,.14,0,.98),unitPart('box',colour,.16,.16,1.2,-1.17)]})}
      else K.make=()=>({kind:rock?'rock':'block',group:rock?'Rocks':wall?'Walls':'Structures',size:[100,100,100],parts:[unitPart(p.shape,colour,1,1,1)]})}
    K.list.push([p.seg?[x,y,z,pitch,q.yaw*deg,0,long/2.5,1,q.height/1.2]:[x,y,z,pitch,p.yaw*deg,0,long,p.depth,p.height],Array(K.n).fill(colour)]);
  }
  for(const[label,K]of kinds){let name='SM_TT_'+label,k=1;while(library.has(name))name='SM_TT_'+label+'_'+(++k);addAll(name,K.make,K.list,Infinity)}
""")

# ---- the FBX writer: a part with a slot gets that material of its own beside the atlas ----
rep("  const objects=[],links=[];let id=1000;const AT=FBX_ATLAS;\n",
    "  const objects=[],links=[];let id=1000;const AT=FBX_ATLAS,KEY=p=>p.slot||(AT?'atlas':p.colour);   // the material of a part: its colour slot, else the atlas or its flat colour\n")
rep("        if(colours)mats.push(AT?0:colours.indexOf(p.colour))}}", "        if(colours)mats.push(colours.indexOf(KEY(p)))}}")
rep("  const matIds=new Map(),addMat=(cs,model)=>{if(AT)cs=cs.length?['atlas']:[];for(const c of cs){",
    "  const matIds=new Map(),addMat=(cs,model)=>{for(const c of cs){")
rep("""    if(m===undefined){const q=rgb(c).map(v=>(v/255).toFixed(4));m=id++;matIds.set(c,m);
    objects.push(` Material: ${m}, "Material::M_TT_${c.slice(1)}", "" {""",
    """    if(m===undefined){const slot=c.startsWith('M_TT_'),q=rgb(slot?'#'+c.slice(5,11):c).map(v=>(v/255).toFixed(4));m=id++;matIds.set(c,m);
    objects.push(` Material: ${m}, "Material::${slot?c:'M_TT_'+c.slice(1)}", "" {""")
rep("    for(const g of opts.groups){const cs=[...new Set(g.parts.map(p=>p.colour))];addMat(cs,mesh(`${name}_${g.label}`,g.parts,cs))}",
    "    for(const g of opts.groups){const cs=[...new Set(g.parts.map(KEY))];addMat(cs,mesh(`${name}_${g.label}`,g.parts,cs))}")
rep("addMat([p.colour],mesh(nm,[p],[p.colour]));", "addMat([KEY(p)],mesh(nm,[p],[KEY(p)]));")
rep("  else{const shown=parts.filter(p=>!p.hullOnly),colours=[...new Set(shown.map(p=>p.colour))],model=mesh(name,shown,colours);addMat(colours,model);",
    "  else{const shown=parts.filter(p=>!p.hullOnly),colours=[...new Set(shown.map(KEY))],model=mesh(name,shown,colours);addMat(colours,model);")

# ---- paste files: each copy's colours as OverrideMaterials, from materials in Colours/SM_TT_Colours.fbx ----
rep("    const actors=list.slice(at,at+most).map(([item,[x,y,z,pitch,yaw,roll,sx,sy,sz]],i)=>{",
    "    const tint=(item,paint)=>item.swap&&paint?item.swap.map((q,k)=>paint[k]&&paint[k]!==q.slice(5,11)&&item.slots[k]>=0?`\\n            OverrideMaterials(${item.slots[k]})=Material'\"${folder}/M_TT_${paint[k]}.M_TT_${paint[k]}\"'`:'').join(''):'';\n"
    "    const actors=list.slice(at,at+most).map(([item,[x,y,z,pitch,yaw,roll,sx,sy,sz,paint]],i)=>{")
rep("            RelativeScale3D=(X=${f(sx)},Y=${f(sy)},Z=${f(sz)})\n         End Object\n         StaticMeshComponent=StaticMeshComponent0",
    "            RelativeScale3D=(X=${f(sx)},Y=${f(sy)},Z=${f(sz)})${tint(item,paint)}\n         End Object\n         StaticMeshComponent=StaticMeshComponent0")
rep("  if(files.some(f=>typeof f[1]==='string'&&f[1].includes('T_TT_Atlas.png')))files.push([`${dir}/Meshes/T_TT_Atlas.png`,atlasPNGBytes()]);\n",
    r"""  if(files.some(f=>typeof f[1]==='string'&&f[1].includes('T_TT_Atlas.png')))files.push([`${dir}/Meshes/T_TT_Atlas.png`,atlasPNGBytes()]);
  // the colours that copies set for themselves, as materials M_TT_rrggbb for the paste files (build_level.py makes its own instances);
  // outside Meshes, so the script and the plugin do not import it as a mesh
  const tints=[...new Set(level.library.flatMap(i=>i.swap?level.place[i.name].flatMap(r=>(r[9]||[]).filter((h,k)=>h!==i.swap[k].slice(5,11))):[]))].sort();
  if(tints.length){const was2=FBX_ATLAS;FBX_ATLAS=null;try{files.push([`${dir}/Colours/SM_TT_Colours.fbx`,fbx('SM_TT_Colours',tints.map((h,k)=>({...unitPart('box','#'+h,.1,.1,.1,k*.2),collide:false})))])}finally{FBX_ATLAS=was2}}
""")
rep("""3. Import every file in "Meshes" into it. Leave Import Uniform Scale at 1. Save All.
""", """3. Import every file in "Meshes" into it. Leave Import Uniform Scale at 1. Save All.${tints.length?`
   Also import Colours/SM_TT_Colours.fbx into the same folder: its materials are the colours that
   copies of one mesh (stacked containers, cars, walls) set for themselves in the paste files.`:''}
""")
rep("""The script imports one mesh for each kind of thing into ${folder}, places buildings and walls
as actors, and adds plants and rocks as foliage.
""", """The script imports one mesh for each kind of thing into ${folder}, places buildings and walls
as actors, and adds plants and rocks as foliage. Things that differ only in colour share one mesh
(one container mesh stacked for every container, one mesh per car shape, one per kind of wall):
each copy sets the colour of its material slots (M_TT_rrggbb_S0, S1...) to an instance of
M_TT_Master, so swapping or editing that one mesh changes every copy.
""")

# ---- build_level.py: colour each copy ----
m = re.search(r'const UNREAL_SCRIPT=("(?:[^"\\]|\\.)*");', s)
py = json.loads(m.group(1))
assert 'colour_slots' not in py


def prep(old, new, count=1):
    global py
    assert py.count(old) == count, (py.count(old), old[:80])
    py = py.replace(old, new)


prep("    x, y, z, pitch, yaw, roll, sx, sy, sz = row\n", "    x, y, z, pitch, yaw, roll, sx, sy, sz = row[:9]\n")
prep("def clear_actors():\n", r"""# ---- colour slots: copies of one mesh that differ only in colour ----
# A library item with 'swap' has material slots named M_TT_rrggbb_S<k> (rrggbb is the slot's own colour). The 10th
# value of each of its rows gives the colour of every slot for that copy; each colour is an instance of M_TT_Master.
_INSTANCES = {}
SLOTLESS = set()


def colour_instance(h):
    if h in _INSTANCES:
        return _INSTANCES[h]
    lib = unreal.EditorAssetLibrary
    path = MATERIALS + '/MI_TT_' + h
    inst = lib.load_asset(path) if lib.does_asset_exist(path) else None
    mel = getattr(unreal, 'MaterialEditingLibrary', None)
    if inst is None and mel is not None:
        master_path = MATERIALS + '/M_TT_Master'
        if not lib.does_asset_exist(master_path):
            colour_meshes([], MATERIALS)
        master = lib.load_asset(master_path) if lib.does_asset_exist(master_path) else None
        if master is not None:
            inst = unreal.AssetToolsHelpers.get_asset_tools().create_asset('MI_TT_' + h, MATERIALS, unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
            mel.set_material_instance_parent(inst, master)
            mel.set_material_instance_vector_parameter_value(inst, 'Colour', _tt_linear(h))
            lib.save_loaded_asset(inst)
    _INSTANCES[h] = inst
    return inst


def colour_slots(item, mesh):
    # (slot index, the slot's own colour) for each colour slot of the item, found by its name in the imported mesh
    names = item.get('swap') or []
    if not names or item['name'] in swaps or item.get('ref'):
        return []
    have = [str(s.get_editor_property('material_slot_name')) for s in mesh.get_editor_property('static_materials')]
    out = []
    for k, name in enumerate(names):
        i = have.index(name) if name in have else next((j for j, h in enumerate(have) if h.lower().endswith('_s%d' % k) and _tt_hex(h) == _tt_hex(name)), -1)
        out.append((i, _tt_hex(name)))
    if any(i < 0 for i, own in out):
        SLOTLESS.add(item['name'])
    return out


def paint(actor, slots, colours):
    # gives one placed copy its own colours; True when it changed any
    comp = actor.get_component_by_class(unreal.StaticMeshComponent) if slots and colours else None
    done = False
    for (i, own), h in zip(slots, colours or []):
        if comp is None or i < 0 or not h or h == own:
            continue
        inst = colour_instance(h)
        if inst is not None:
            comp.set_material(i, inst)
            done = True
    return done


def clear_actors():
""")
prep("""def add_foliage(item, mesh, rows):
    try:
        kind = foliage_type(item['name'], mesh)
        world = levels.get_editor_world()
        painter = unreal.InstancedFoliageActor
        if kind is None:
            return False
        try:
            painter.remove_all_instances(world, kind)
        except Exception:
            pass
        transforms = []
        for row in rows:
            location, rotation, scale = fitted(item, mesh, row)
            transforms.append(unreal.Transform(location=location, rotation=rotation, scale=scale))
        painter.add_instances(world, kind, transforms)
        return True
""", """def add_foliage(item, mesh, rows):
    try:
        world = levels.get_editor_world()
        painter = unreal.InstancedFoliageActor
        # copies with their own colours: a foliage type for each colouring, with those colours as its override materials
        slots = colour_slots(item, mesh)
        looks = {}
        for row in rows:
            key = tuple(row[9]) if slots and len(row) > 9 else ()
            looks.setdefault(key, []).append(row)
        kinds = []
        for key, group in looks.items():
            own = all(h == o or i < 0 for (i, o), h in zip(slots, key))
            name = item['name'] if own else item['name'] + '_' + '_'.join(key)
            kind = foliage_type(name, mesh)
            if kind is None:
                return False
            if not own:
                mats = [mesh.get_material(j) for j in range(len(mesh.get_editor_property('static_materials')))]
                for (i, o), h in zip(slots, key):
                    if i >= 0 and h != o and colour_instance(h) is not None:
                        mats[i] = colour_instance(h)
                kind.set_editor_property('override_materials', mats)
                unreal.EditorAssetLibrary.save_asset(FOLDER + '/Foliage/FT_' + name)
            kinds.append((kind, group))
        for kind, group in kinds:
            try:
                painter.remove_all_instances(world, kind)
            except Exception:
                pass
            transforms = []
            for row in group:
                location, rotation, scale = fitted(item, mesh, row)
                transforms.append(unreal.Transform(location=location, rotation=rotation, scale=scale))
            painter.add_instances(world, kind, transforms)
        return True
""")
prep("    spawned = instanced = skipped = 0\n", "    spawned = instanced = skipped = coloured = 0\n")
prep("""            for number, row in enumerate(rows):
                if spawned >= MOST_ACTORS:""", """            slots = colour_slots(item, mesh)
            for number, row in enumerate(rows):
                if spawned >= MOST_ACTORS:""")
prep("""                actor.set_folder_path('TerrainTool/' + item['group'])
                spawned += 1
""", """                actor.set_folder_path('TerrainTool/' + item['group'])
                if slots and len(row) > 9 and paint(actor, slots, row[9]):
                    coloured += 1
                spawned += 1
""")
prep("    unreal.log('Terrain tool finished.", """    if coloured:
        message += 'Copies given their own colours (one shared mesh, its colour slots set per copy): %d\\n' % coloured
    if SLOTLESS:
        message += '%d meshes in the project have no colour slots yet, so their copies keep one colour: %s. They came from an older export; set REIMPORT_BLOCKS = True at the top of build_level.py (or use Import and place in the plugin) and run it again.\\n' % (len(SLOTLESS), ', '.join(sorted(SLOTLESS)[:5]))
    unreal.log('Terrain tool finished.""")

m = re.search(r'const UNREAL_SCRIPT=("(?:[^"\\]|\\.)*");', s)
s = s[:m.start(1)] + json.dumps(py) + s[m.end(1):]
if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('swaps: one mesh for copies that differ only in colour, with per-copy colour slots')
