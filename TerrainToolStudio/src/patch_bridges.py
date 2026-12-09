# Run after patch_details.py: every bridge becomes one mesh that follows its curve (src/meshpiece.js),
# with piers and abutments joined to the deck, instead of a chain of boxes that opens up at bends.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'const MESHP=(()=>{' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


# the old boxes stay as the bridge's box version (paste file, line of sight, street-details grid)
rep('function bridgePieces(out){\n  const mh=maxH();\n  features.bridges.forEach((b,n)=>{\n    if(!b.ends)bridgeEnds(b);',
    open('src/meshpiece.js', encoding='utf-8').read().replace('\r\n', '\n') +
    'function bridgePieces(out){\n  features.bridges.forEach((b,n)=>{if(!b.ends)bridgeEnds(b);const parts=[];bridgeBoxes(b,n,parts);const p=MESHP.bridge(b,n,parts);if(p)out.push(p);else for(const q of parts)out.push(q)});\n}\n'
    'function bridgeBoxes(b,n,out){\n  const mh=maxH();\n  {')
rep("""      out.push({shape:'box',name,x:at[0],y:at[1],yaw,len:2,depth:b.width+.4,z0:base/mh,z1:base/mh,height:under-base,lift:0,colour:style.colour})});
  });
}""", """      out.push({shape:'box',name,x:at[0],y:at[1],yaw,len:2,depth:b.width+.4,z0:base/mh,z1:base/mh,height:under-base,lift:0,colour:style.colour})});
  }
}""")

# 3D view: mesh pieces get their own small program, drawn after the instanced shapes
rep("""  const U={};for(const k of['yaw','pitch','zoom','vs','wl','aspect','mapm','pan'])U[k]=gl.getUniformLocation(pr,k);
  let built='',solidStamp='',solids=[];""", """  const U={};for(const k of['yaw','pitch','zoom','vs','wl','aspect','mapm','pan'])U[k]=gl.getUniformLocation(pr,k);
  const mp=gl.createProgram();
  gl.attachShader(mp,compile(gl.VERTEX_SHADER,`#version 300 es
precision highp float;
layout(location=0) in vec4 vert;layout(location=1) in vec4 tone;
uniform float yaw,pitch,zoom,vs,wl,aspect,mapm;uniform vec2 pan;out vec3 c;
void main(){vec3 q=vec3(vert.x/mapm-pan.x,(vert.z-.2)*vs+vert.w/mapm,vert.y/mapm-pan.y);
q.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*q.xz;
q.yz=vec2(q.y*cos(pitch)-q.z*sin(pitch),q.y*sin(pitch)+q.z*cos(pitch));
float d=2.-q.z;gl_Position=vec4(q.x*2.6*zoom/max(aspect,1.),q.y*2.6*zoom*min(aspect,1.),(d-2.)*d*.5,d);c=tone.rgb*tone.w;}`));
  gl.attachShader(mp,compile(gl.FRAGMENT_SHADER,`#version 300 es
precision mediump float;in vec3 c;out vec4 o;void main(){o=vec4(c,1);}`));
  gl.linkProgram(mp);if(!gl.getProgramParameter(mp,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(mp));
  const MU={};for(const k of['yaw','pitch','zoom','vs','wl','aspect','mapm','pan'])MU[k]=gl.getUniformLocation(mp,k);
  const mvao=gl.createVertexArray(),mvb=gl.createBuffer();gl.bindVertexArray(mvao);gl.bindBuffer(gl.ARRAY_BUFFER,mvb);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);gl.bindVertexArray(null);
  let meshN=0;
  const fillMeshes=all=>{const out=[];for(const p of all){if(p.shape!=='mesh')continue;const q=rgb(p.colour);MESHP.tris(p,(x,y,a,o,s)=>out.push(x,y,a,o,q[0]/255,q[1]/255,q[2]/255,s))}
    meshN=out.length/8;gl.bindBuffer(gl.ARRAY_BUFFER,mvb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW)};
  const drawMeshes=()=>{if(!meshN)return;gl.useProgram(mp);gl.uniform1f(MU.yaw,v3.yaw);gl.uniform1f(MU.pitch,v3.pitch);gl.uniform1f(MU.zoom,v3.zoom);gl.uniform1f(MU.vs,vscale());gl.uniform1f(MU.wl,+$('water').value);
    gl.uniform1f(MU.aspect,glc.width/glc.height);gl.uniform1f(MU.mapm,mapM());gl.uniform2f(MU.pan,v3.x,v3.z);gl.bindVertexArray(mvao);gl.drawArrays(gl.TRIANGLES,0,meshN)};
  let built='',solidStamp='',solids=[];""")
rep("""gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW)}}
    if(!batches.some(b=>b.count))return;""", """gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW)}
      fillMeshes(all)}
    if(!batches.some(b=>b.count)&&!meshN)return;""")
rep("""    for(const b of batches)if(b.count){gl.bindVertexArray(b.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,b.verts,b.count)}
    gl.bindVertexArray(null);
  };
}

/* --- exports --- */""", """    for(const b of batches)if(b.count){gl.bindVertexArray(b.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,b.verts,b.count)}
    drawMeshes();
    gl.bindVertexArray(null);
  };
}

/* --- exports --- */""")

# top view and the map picture: the bridge's outline as one shape
rep("""    if(p.shape==='cyl'||p.shape==='cone'||p.shape==='dome'){const[cx,cy]=at([p.x,p.y]);c.beginPath();c.arc(cx,cy,Math.max(1,p.len/2*s)""",
    """    if(p.shape==='mesh'){trace(p.outline,true);c.fillStyle=p.colour;c.fill();c.strokeStyle='#000a';c.lineWidth=1;c.stroke();continue}
    if(p.shape==='cyl'||p.shape==='cone'||p.shape==='dome'){const[cx,cy]=at([p.x,p.y]);c.beginPath();c.arc(cx,cy,Math.max(1,p.len/2*s)""")
rep("for(const p of pieces()){const co=Math.cos(p.yaw),si=Math.sin(p.yaw),box=",
    "for(const p of pieces()){if(p.shape==='mesh'){c.beginPath();p.outline.forEach((q,i)=>c[i?'lineTo':'moveTo'](...at(q)));c.closePath();c.fillStyle=p.colour;c.fill();c.lineWidth=.8*px;c.strokeStyle='#191714';c.stroke();continue}const co=Math.cos(p.yaw),si=Math.sin(p.yaw),box=")
# line of sight works on boxes
rep("  for(const p of pieces()){\n    if(p.shape==='bank'||p.part==='rail'", "  for(const p of MESHP.boxes(pieces())){\n    if(p.shape==='bank'||p.part==='rail'")

# OBJ block-out
rep("""    if(p.name!==name){name=p.name;faces.push('o '+name)}
    const mesh=prism(p.shape)""", """    if(p.name!==name){name=p.name;faces.push('o '+name)}
    if(p.shape==='mesh'){MESHP.trisTrue(p,(_,...t)=>{const ids=[];for(const[e,up,so]of t){verts.push(`v ${(-e).toFixed(3)} ${up.toFixed(3)} ${(m-so).toFixed(3)}`);ids.push(verts.length)}faces.push('f '+ids.join(' '))});continue}
    const mesh=prism(p.shape)""")
# Unreal meshes and the swappable level
rep("const parts=g.list.map(p=>{const shape=solid(p.shape),k=Math.cos(p.yaw),n=Math.sin(p.yaw);",
    "const parts=g.list.map(p=>{if(p.shape==='mesh')return MESHP.part(p,g.x,g.y,g.z,g.rot);const shape=solid(p.shape),k=Math.cos(p.yaw),n=Math.sin(p.yaw);")
rep("    if(p.name.startsWith('Building')||p.part==='rail'||p.det===1)continue;\n",
    "    if(p.name.startsWith('Building')||p.part==='rail'||p.det===1)continue;\n"
    "    // a bridge is one mesh of its own, placed once\n"
    "    if(p.shape==='mesh'){const z=p.z0*mh;add('SM_TT_'+word(p.name),()=>({kind:'block',group:'Bridges',size:[p.len*100,p.depth*100,p.height*100],parts:[MESHP.part(p,p.x,p.y,z)]}),[(p.x-m/2)*100,(p.y-m/2)*100,z*100,0,0,0,1,1,1]);continue}\n")
# Unity: the mesh goes in as its own triangles, both ways round so it shows whatever the winding
rep("pieces().map(p=>{const rise=(p.z1-p.z0)*mh;",
    "pieces().map(p=>{if(p.shape==='mesh'){const verts=[];MESHP.trisTrue(p,(_,a,b,c)=>{for(const q of[a,b,c,a,c,b])verts.push(n(q[0]),n(q[1]),n(m-q[2]))});return{name:p.name,roof:false,shape:'mesh',x:0,y:0,z:0,length:1,height:1,depth:1,yaw:0,pitch:0,colour:p.colour.slice(1),verts}}const rise=(p.z1-p.z0)*mh;")
rep(r'public float x, y, z, length, height, depth, yaw, pitch; public string colour; }',
    r'public float x, y, z, length, height, depth, yaw, pitch; public string colour; public float[] verts; }')
rep(r'                bool round = p.shape == \"cyl\"',
    r'                if (p.shape == \"mesh\" && p.verts != null && p.verts.Length >= 9)\n                {\n                    // one mesh in world positions, such as a whole bridge\n                    var shell = new GameObject(\"Mesh\");\n                    var built = new Mesh();\n                    built.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;\n                    var corners = new Vector3[p.verts.Length / 3];\n                    var order = new int[corners.Length];\n                    for (int k = 0; k < corners.Length; k++) { corners[k] = origin + new Vector3(p.verts[k * 3], p.verts[k * 3 + 1], p.verts[k * 3 + 2]); order[k] = k; }\n                    built.vertices = corners;\n                    built.triangles = order;\n                    built.RecalculateNormals();\n                    built.RecalculateBounds();\n                    shell.AddComponent<MeshFilter>().sharedMesh = built;\n                    var probe = GameObject.CreatePrimitive(PrimitiveType.Cube);\n                    Material shared;\n                    if (!materials.TryGetValue(p.colour, out shared)) materials[p.colour] = shared = MaterialFor(p.colour, probe.GetComponent<Renderer>().sharedMaterial);\n                    UnityEngine.Object.DestroyImmediate(probe);\n                    shell.AddComponent<MeshRenderer>().sharedMaterial = shared;\n                    shell.AddComponent<MeshCollider>().sharedMesh = built;\n                    shell.transform.SetParent(group, true);\n                    continue;\n                }\n                bool round = p.shape == \"cyl\"')

if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('bridges: one mesh each')
