# Run after patch_bridges.py: Unreal-style viewport (src/viewport.js). Layouts Top / Front / 3D / Split,
# a full screen viewport, view modes (lit, unlit, wireframe, clay, collision, complexity) and a Show menu.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'const VP=(()=>{' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep('const v3={yaw:.6,pitch:.75,zoom:1,x:.5,z:.5};\n', 'const v3={yaw:.6,pitch:.75,zoom:1,x:.5,z:.5};\n' + open('src/viewport.js', encoding='utf-8').read().replace('\r\n', '\n'))
# the nav buttons: Top / Front / 3D / Split (the viewport module moves them into its bar)
rep('<nav><button data-v="split" class="on">Split</button><button data-v="2d">Top view</button><button data-v="3d">3D view</button>',
    '<nav><button data-v="split" class="on">Split</button><button data-v="2d">Top view</button><button data-v="front">Front</button><button data-v="3d">3D view</button>')
rep("""document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-v]').forEach(o=>o.classList.toggle('on',o===b));$('v2').style.display=b.dataset.v==='3d'?'none':'';$('v3').style.display=b.dataset.v==='2d'?'none':'';schedule()});""",
    "VP.init();")

# every 3D shader: a flat (orthographic) view, the view's height, and the view mode
rep('q.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*q.xz;', 'q.y-=vp.y;q.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*q.xz;', 4)
rep('float d=2.-q.z;gl_Position=vec4(q.x*2.6*zoom/max(aspect,1.),q.y*2.6*zoom*min(aspect,1.),(d-2.)*d*.5,d);',
    'float d=mix(2.-q.z,2.,vp.x);gl_Position=vec4(q.x*2.6*zoom/max(aspect,1.),q.y*2.6*zoom*min(aspect,1.),-q.z*.5*d,d);', 4)
# ground
rep('in vec2 p;uniform sampler2D hm;uniform float yaw,pitch,zoom,vs,wl,aspect,n;uniform vec2 pan;out vec2 uv;',
    'in vec2 p;uniform sampler2D hm;uniform float yaw,pitch,zoom,vs,wl,aspect,n;uniform vec2 pan;uniform vec4 vp;out vec2 uv;')
rep('in vec2 uv;uniform sampler2D col;uniform vec2 brush;uniform float br,soft,n,grid;out vec4 o;\nvoid main(){',
    'in vec2 uv;uniform sampler2D col;uniform vec2 brush;uniform float br,soft,n,grid;uniform vec4 vp;out vec4 o;\nvoid main(){\n'
    'if(vp.z==2.){vec2 g=uv*vp.w,f=abs(fract(g-.5)-.5)/fwidth(g);float e=g.x-g.y,k=abs(fract(e+.5)-.5)/fwidth(e),l=min(min(f.x,f.y),k);if(l>.8)discard;o=vec4(mix(vec3(.62,.82,.95),vec3(.3,.4,.48),l),1);return;}\n')
# plants, pieces and meshes: colour by mode, triangle edges for the wireframe
TONE = ('uniform vec2 pan;uniform vec4 vp;uniform sampler2D heat;out vec3 c;out vec3 bc;\n'
        'vec3 shadeOf(vec3 base,float sh,vec2 at){if(vp.z==1.)return base;if(vp.z==3.)return vec3(.78)*sh;if(vp.z==5.)return texture(heat,at).rgb*(.6+.4*sh);if(vp.z==2.)return base;return base*sh;}\n'
        'void main(){int k3=gl_VertexID%3;bc=vec3(k3==0,k3==1,k3==2);')
rep('uniform vec2 pan;out vec3 c;\nvoid main(){', TONE, 3)
rep('c=vert.w<0.?vec3(.38,.28,.19)*-vert.w:tint.rgb*vert.w;}',
    'c=shadeOf(vert.w<0.?vec3(.38,.28,.19):tint.rgb,abs(vert.w),inst.xy);if(vp.z==4.){c=vec3(.33,.76,.68)*abs(vert.w);if(inst.z<2.5)gl_Position=vec4(9,9,9,1);}}')
rep('c=tint.rgb*vert.w;}', 'c=shadeOf(tint.rgb,vert.w,place.xy/mapm);}')
rep('c=tone.rgb*tone.w;}', 'c=shadeOf(tone.rgb,tone.w,vert.xy/mapm);}')
rep('precision mediump float;in vec3 c;out vec4 o;void main(){o=vec4(c,1);}',
    'precision mediump float;in vec3 c;in vec3 bc;uniform highp vec4 vp;out vec4 o;void main(){if(vp.z==2.){float e=min(min(bc.x,bc.y),bc.z),w=fwidth(e);if(e>w*1.3)discard;}o=vec4(c,1);}', 3)
# set the uniforms after each program's pan
rep('gl.uniform2f(U.pan,v3.x,v3.z);', 'gl.uniform2f(U.pan,v3.x,v3.z);VP.uniforms(pr);', 4)
rep('gl.uniform2f(MU.pan,v3.x,v3.z);', 'gl.uniform2f(MU.pan,v3.x,v3.z);VP.uniforms(mp);')
# a dark background behind the wireframe
rep('gl.clearColor(.08,.09,.11,1);', "gl.clearColor(...(VP.state.mode==='wire'?[.05,.06,.07]:[.08,.09,.11]),1);")
# pieces: hidden kinds, colours by mode, rebuilt when the mode changes
rep("const stamp=[featVersion,m,N,maxH(),tool,", "const stamp=[VP.key(),featVersion,m,N,maxH(),tool,")
rep("for(const p of all){const out=by.get(p.shape);if(!out)continue;let q=tints.get(p.colour);if(!q)tints.set(p.colour,q=rgb(p.colour));",
    "for(const p of all){const out=by.get(p.shape);if(!out||VP.hide(p))continue;const col=VP.colourOf(p);let q=tints.get(col);if(!q)tints.set(col,q=rgb(col));")
# long flat slabs (runways, aprons, car parks) are drawn as a grid of tiles: one huge triangle gets its depth
# wrong in this projection and sinks under the ground; the exports keep the single piece
rep("if(!q)tints.set(col,q=rgb(col));out.push(p.x,p.y,p.z0,p.z1,p.len,p.height,p.depth,p.yaw,q[0]/255,q[1]/255,q[2]/255,p.lift||0)}",
    "if(!q)tints.set(col,q=rgb(col));if(p.shape==='box'&&(p.len>48||p.depth>48)){const nx=Math.ceil(p.len/40),ny=Math.ceil(p.depth/40),L=p.len/nx,D=p.depth/ny,c=Math.cos(p.yaw),s=Math.sin(p.yaw),dz=p.z1-p.z0;"
    "for(let i=0;i<nx;i++){const u=((i+.5)/nx-.5)*p.len,z0=p.z0+dz*i/nx,z1=p.z0+dz*(i+1)/nx;for(let j=0;j<ny;j++){const v=((j+.5)/ny-.5)*p.depth;"
    "out.push(p.x+u*c-v*s,p.y+u*s+v*c,z0,z1,L+.02,p.height,D+.02,p.yaw,q[0]/255,q[1]/255,q[2]/255,p.lift||0)}}}"
    "else out.push(p.x,p.y,p.z0,p.z1,p.len,p.height,p.depth,p.yaw,q[0]/255,q[1]/255,q[2]/255,p.lift||0)}")
rep("for(const p of all){if(p.shape!=='mesh')continue;const q=rgb(p.colour);", "for(const p of all){if(p.shape!=='mesh'||VP.hide(p))continue;const q=rgb(VP.colourOf(p));")
# the ground colour by mode (top view and 3D alike)
rep('    d[i*4]=r;d[i*4+1]=g;d[i*4+2]=b;d[i*4+3]=255;\n  }\n  bctx.putImageData(img,0,0,x0,y0,x1-x0+1,y1-y0+1);',
    "    if(VP.state.mode!=='lit'&&mode!=='gray')[r,g,b]=VP.ground(r,g,b,sh,x,y,h<wl);\n    d[i*4]=r;d[i*4+1]=g;d[i*4+2]=b;d[i*4+3]=255;\n  }\n  bctx.putImageData(img,0,0,x0,y0,x1-x0+1,y1-y0+1);")
# the top view's pieces
rep("  for(const p of pieces()){\n    if(p.det===1&&(p.len+p.depth)*s<.9)continue;",
    "  for(const p0 of pieces()){\n    const p=VP.paint(p0);if(!p)continue;\n    if(p.det===1&&(p.len+p.depth)*s<.9)continue;")
# picking in the flat view: rays run straight
rep("const at=d=>{const X=ndcx*d*Math.max(aspect,1)/(2.6*v3.zoom),Y=ndcy*d/(2.6*v3.zoom*Math.min(aspect,1)),Z=2-d;\n    const y=Y*cp+Z*sp,z1=-Y*sp+Z*cp;return[cy*X+sy*z1+v3.x,y,-sy*X+cy*z1+v3.z]};",
    "const at=d=>{const w=v3.ortho?2:d,X=ndcx*w*Math.max(aspect,1)/(2.6*v3.zoom),Y=ndcy*w/(2.6*v3.zoom*Math.min(aspect,1)),Z=2-d;\n    const y=Y*cp+Z*sp,z1=-Y*sp+Z*cp;return[cy*X+sy*z1+v3.x,y+v3.oy,-sy*X+cy*z1+v3.z]};")
# dragging in the flat view pans sideways and up and down; it never turns the camera
rep("bindView(glc,pick,(dx,dy,pan)=>{\n  if(pan){",
    "bindView(glc,pick,(dx,dy,pan)=>{\n  if(v3.ortho){const k=4/(glc.clientHeight*2.6*v3.zoom*Math.min(1,glc.clientWidth/glc.clientHeight)),c=Math.cos(v3.yaw),s=Math.sin(v3.yaw);v3.x=clamp(v3.x-dx*k*c);v3.z=clamp(v3.z+dx*k*s);v3.oy+=dy*k;return}\n  if(pan){")
rep("if(k==='f'&&$('v3').style.display!=='none'&&glc.clientWidth&&!e.repeat){v3.x=.5;v3.z=.5;v3.zoom=1;schedule();return}",
    "if(k==='f'&&$('v3').style.display!=='none'&&glc.clientWidth&&!e.repeat){v3.x=.5;v3.z=.5;v3.zoom=v3.ortho?1.6:1;v3.oy=v3.ortho?surfaceY(getH((N-1)/2,(N-1)/2)):0;schedule();return}")
rep("$('resetView').onclick=()=>{Object.assign(v2,{x:.5,y:.5,z:1});Object.assign(v3,{yaw:.6,pitch:.75,zoom:1,x:.5,z:.5});schedule()};",
    "$('resetView').onclick=()=>{Object.assign(v2,{x:.5,y:.5,z:1});if(v3.ortho)VP.layout('3d');Object.assign(v3,{yaw:.6,pitch:.75,zoom:1,x:.5,z:.5,oy:0});schedule()};")

if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('viewport: layouts, full screen, view modes')
