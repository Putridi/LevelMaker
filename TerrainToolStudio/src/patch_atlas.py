# Run after patch_gameplay.py: one material for a whole export. While FBX_ATLAS is set (the Building Maker sets it when
# "One material with a colour atlas" is chosen), fbx() gives every face UVs (channel 0) that point at its colour's square
# in a small palette texture, keeps the world-scale UVs as channel 1 for tiling textures and lightmaps, and links a single
# material M_TT_Atlas with the texture T_TT_Atlas.png (written next to the FBX files).
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'FBX_ATLAS' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep("function fbx(name,parts,extras,opts){\n  const objects=[],links=[];let id=1000;",
    "let FBX_ATLAS=null;\n"
    "// ONE fixed palette for every export from both tools: each colour is rounded to 16 steps of red, green and blue\n"
    "// (4096 colours, at most 8 of 255 off per channel) and has its own 16 px square in a 1024 px texture, so every\n"
    "// building, library item and terrain level shares the same T_TT_Atlas texture and one material\n"
    "const ATLAS_G=64,ATLAS_PX=16;\n"
    "function atlasRGB(c){let h=String(c||'').trim().replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=/^[0-9a-f]{6}/i.test(h)?parseInt(h.slice(0,6),16):0x808080;return[(n>>16)&255,(n>>8)&255,n&255]}\n"
    "function atlasNew(){const map=new Map(),q=c=>atlasRGB(c).map(v=>Math.round(v/17));return{map,G:ATLAS_G,file:'T_TT_Atlas.png',\n"
    "  index(c){const[r,g,b]=q(c);return r+g*16+b*256},quant(c){return'#'+q(c).map(v=>(v*17).toString(16).padStart(2,'0')).join('')},\n"
    "  cell(c){const i=this.index(c);if(!map.has(c))map.set(c,i);return[+((i%ATLAS_G+.5)/ATLAS_G).toFixed(6),+(1-(Math.floor(i/ATLAS_G)+.5)/ATLAS_G).toFixed(6)]}}}\n"
    "// the whole palette as a canvas (the same picture every time)\n"
    "function atlasCanvas(){const S=ATLAS_G*ATLAS_PX,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');\n"
    "  for(let i=0;i<4096;i++){g.fillStyle='rgb('+(i%16)*17+','+((i>>4)%16)*17+','+(i>>8)*17+')';g.fillRect((i%ATLAS_G)*ATLAS_PX,Math.floor(i/ATLAS_G)*ATLAS_PX,ATLAS_PX,ATLAS_PX)}return c}\n"
    "function atlasPNGBytes(){const d=atlasCanvas().toDataURL('image/png'),b=atob(d.slice(d.indexOf(',')+1)),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}\n"
    "function fbx(name,parts,extras,opts){\n  const objects=[],links=[];let id=1000;const AT=FBX_ATLAS;")
rep("const hull=/^UCX_/.test(label),points=[],pix=new Map(),index=[],normals=[],nix=new Map(),nidx=[],uvs=[],uix=new Map(),uidx=[],mats=[];",
    "const hull=/^UCX_/.test(label),points=[],pix=new Map(),index=[],normals=[],nix=new Map(),nidx=[],uvs=[],uix=new Map(),uidx=[],mats=[],uvs2=[],uix2=new Map(),uidx2=[];")
rep("if(!hull){const q=src[j];uidx.push(tab(uvs,uix,[+((flat||!side?q[0]:q[1])/100).toFixed(3),+((flat?q[1]:q[2])/100).toFixed(3)]))}});",
    "if(!hull){const q=src[j],wuv=[+((flat||!side?q[0]:q[1])/100).toFixed(3),+((flat?q[1]:q[2])/100).toFixed(3)];if(AT){uidx.push(tab(uvs,uix,AT.cell(p.colour)));uidx2.push(tab(uvs2,uix2,wuv))}else uidx.push(tab(uvs,uix,wuv))}});")
rep("        if(colours)mats.push(colours.indexOf(p.colour))}}",
    "        if(colours)mats.push(AT?0:colours.indexOf(p.colour))}}")
rep("${hull?'':layer('UV','ByPolygonVertex',`ReferenceInformationType: \"IndexToDirect\"\\n   ${list_('UV',uvs)}\\n   ${list_('UVIndex',uidx)}`)}\n",
    "${hull?'':layer('UV','ByPolygonVertex',`ReferenceInformationType: \"IndexToDirect\"\\n   ${list_('UV',uvs)}\\n   ${list_('UVIndex',uidx)}`)}\n"
    "${AT&&!hull?layer('UV','ByPolygonVertex',`ReferenceInformationType: \"IndexToDirect\"\\n   ${list_('UV',uvs2)}\\n   ${list_('UVIndex',uidx2)}`).replace('LayerElementUV: 0','LayerElementUV: 1').replace('Name: \"\"','Name: \"World\"'):''}\n")
rep("${['Normal',...(hull?[]:['UV']),...(colours?['Material']:[])].map(t=>`   LayerElement:  {\\n    Type: \"LayerElement${t}\"\\n    TypedIndex: 0\\n   }`).join('\\n')}\n  }\n",
    "${['Normal',...(hull?[]:['UV']),...(colours?['Material']:[])].map(t=>`   LayerElement:  {\\n    Type: \"LayerElement${t}\"\\n    TypedIndex: 0\\n   }`).join('\\n')}\n  }\n"
    "${AT&&!hull?'  Layer: 1 {\\n   Version: 100\\n   LayerElement:  {\\n    Type: \"LayerElementUV\"\\n    TypedIndex: 1\\n   }\\n  }\\n':''}")
rep("  const matIds=new Map(),addMat=(cs,model)=>{for(const c of cs){let m=matIds.get(c);if(m===undefined){",
    "  const matIds=new Map(),addMat=(cs,model)=>{if(AT)cs=cs.length?['atlas']:[];for(const c of cs){let m=matIds.get(c);if(m===undefined&&c==='atlas'){m=id++;matIds.set(c,m);const t=id++,v=id++,f=AT.file;\n"
    "    objects.push(` Material: ${m}, \"Material::M_TT_Atlas\", \"\" {\\n  Version: 102\\n  ShadingModel: \"lambert\"\\n  MultiLayer: 0\\n  Properties70:  {\\n   P: \"DiffuseColor\", \"Color\", \"\", \"A\",1,1,1\\n   P: \"DiffuseFactor\", \"Number\", \"\", \"A\",1\\n  }\\n }`,\n"
    "      ` Texture: ${t}, \"Texture::T_TT_Atlas\", \"\" {\\n  Type: \"TextureVideoClip\"\\n  Version: 202\\n  TextureName: \"Texture::T_TT_Atlas\"\\n  Media: \"Video::T_TT_Atlas\"\\n  FileName: \"${f}\"\\n  RelativeFilename: \"${f}\"\\n  ModelUVTranslation: 0,0\\n  ModelUVScaling: 1,1\\n  Texture_Alpha_Source: \"None\"\\n  Cropping: 0,0,0,0\\n }`,\n"
    "      ` Video: ${v}, \"Video::T_TT_Atlas\", \"Clip\" {\\n  Type: \"Clip\"\\n  Properties70:  {\\n   P: \"Path\", \"KString\", \"XRefUrl\", \"\", \"${f}\"\\n  }\\n  UseMipMap: 0\\n  Filename: \"${f}\"\\n  RelativeFilename: \"${f}\"\\n }`);\n"
    "    links.push(` C: \"OP\",${t},${m}, \"DiffuseColor\"`,` C: \"OO\",${v},${t}`)}\n"
    "    if(m===undefined){")
rep("const all=objects.join('\\n'),nM=(all.match(/^ Model: /gm)||[]).length,nMat=(all.match(/^ Material: /gm)||[]).length;",
    "const all=objects.join('\\n'),nM=(all.match(/^ Model: /gm)||[]).length,nMat=(all.match(/^ Material: /gm)||[]).length,nTex=(all.match(/^ Texture: /gm)||[]).length;")
rep(" Count: ${1+nM*2+nMat}\n", " Count: ${1+nM*2+nMat+nTex*2}\n")
rep(' ObjectType: "Material" {\n',
    '${nTex?` ObjectType: "Texture" {\\n  Count: ${nTex}\\n }\\n ObjectType: "Video" {\\n  Count: ${nTex}\\n }\\n`:\'\'} ObjectType: "Material" {\n')
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('atlas: one material with a palette texture')
