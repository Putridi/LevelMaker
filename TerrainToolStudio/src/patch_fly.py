# Run after patch_perf.py: a fly camera for the 3D view (src/fly.js), written into the orbit camera's own numbers so every tool,
# the picking and the gizmo keep working while flying.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'const FLY=(()=>{' not in s, 'already applied'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


# the camera object, after the input handlers and the gizmo exist (it needs VP, getH, surfaceY, schedule)
rep("c.onpointerdown=e=>{e.preventDefault();c.setPointerCapture(e.pointerId);", "c.onpointerdown=e=>{e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch(x){}")
# with the pointer locked (fly mode, right mouse held) the mouse reports movementX/Y instead of a position
rep("c.onpointermove=e=>{if(nav){nav.moved=nav.moved||hyp(e.clientX-nav.x0,e.clientY-nav.y0)>5;if(nav.moved){drag(e.clientX-nav.x,e.clientY-nav.y,nav.pan);nav.x=e.clientX;nav.y=e.clientY;schedule()}}",
    "c.onpointermove=e=>{if(nav){const L=document.pointerLockElement===c&&!!(e.movementX||e.movementY),mx=L?e.movementX:e.clientX-nav.x,my=L?e.movementY:e.clientY-nav.y;if(L){nav.lx=(nav.lx||0)+mx;nav.ly=(nav.ly||0)+my}nav.moved=nav.moved||(L?hyp(nav.lx,nav.ly):hyp(e.clientX-nav.x0,e.clientY-nav.y0))>5;if(nav.moved){drag(mx,my,nav.pan);if(!L){nav.x=e.clientX;nav.y=e.clientY}schedule()}}")
rep('\nfunction labels(){', '\n' + open('src/fly.js', encoding='utf-8').read().replace('\r\n', '\n') + '\nfunction labels(){')
# the sky, drawn after the clear and before the ground while flying
rep("gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);", "gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(typeof FLY!=='undefined'&&FLY.on())FLY.sky();gl.useProgram(pr);")
# distance fog and the light's colour: every 3D shader gets the view depth and grades its colour (only in the Lit mode, only while flying)
rep("float d=mix(2.-q.z,2.,vp.x);", "float d=mix(2.-q.z,2.,vp.x);fd=d;", 4)
rep("uniform vec4 vp;out vec2 uv;", "uniform vec4 vp;out vec2 uv;out float fd;")
rep("uniform sampler2D heat;out vec3 c;out vec3 bc;", "uniform sampler2D heat;uniform vec4 terr;out vec3 c;out vec3 bc;out float fd;out vec3 wp;", 3)
OBJLIGHT = (
    "uniform sampler2D hm,ob;uniform vec4 sunu,terr;uniform float obk,rcv;in vec3 wp;"
    "float hT(vec2 u){return texture(hm,(u*(terr.w-1.)+.5)/terr.w).r;}"
    # a point on a building, wall or tree: march toward the sun through the terrain and the shadow map; the object's own footprint shades its far side
    "float objLight(vec3 w){if(rcv<.5||sunu.w<.5||vp.z!=0.||sunu.y<=.02)return 1.;float sh=1.;"
    "for(int i=0;i<32;i++){float t=terr.y*1.5*pow(1.2,float(i));vec2 q=w.xy+sunu.xz*t/terr.z;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;"
    "float rh=w.z+.3+sunu.y*t;vec2 o=texture(ob,q).rg;float gh=hT(q)*terr.x,over=gh-rh;if(obk>.5&&o.r>3.&&rh>gh+o.g)over=max(over,gh+o.r-3.-rh);sh=min(sh,1.-clamp(over/(t*.05+1.)+.1,0.,1.));}"
    "return .42+.58*sh;}"
)
RELIGHT = (
    "uniform sampler2D hm,ob;uniform float wl,obk;uniform vec4 sunu,terr;"
    "float hAt(vec2 u){return texture(hm,(u*(n-1.)+.5)/n).r;}"
    # the colour texture holds colour * a fixed slope shade: take that out and light the ground from the sun instead, with shadows from the hills
    "vec3 relight(vec3 c,vec2 u){if(sunu.w<.5||vp.z!=0.)return c;float h=hAt(u);if(h<wl)return c;float e=1./(n-1.);"
    "vec2 g=vec2(hAt(u+vec2(e,0.))-hAt(u-vec2(e,0.)),hAt(u+vec2(0.,e))-hAt(u-vec2(0.,e)))*terr.x/(2.*terr.y);"
    "float old=clamp(.82+(g.x+g.y)*.75/sqrt(1.+dot(g,g)),.38,1.3);vec3 nn=normalize(vec3(-g.x,1.,-g.y));float dif=max(dot(nn,sunu.xyz),0.),sh=1.;"
    "if(sunu.y>.02&&dif>0.){float h0=h*terr.x+.6;for(int i=0;i<32;i++){float t=terr.y*1.5*pow(1.2,float(i));vec2 q=u+sunu.xz*t/(terr.y*(n-1.));"
    "if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;float rh=h0+sunu.y*t;vec2 o=texture(ob,q).rg;float gh=hAt(q)*terr.x,over=gh-rh;if(obk>.5&&o.r>0.&&rh>gh+o.g)over=max(over,gh+o.r-rh);sh=min(sh,1.-clamp(over/(t*.05+1.)+.1,0.,1.));}}"
    "return c/old*(.30+.62*min(dif*1.5,1.)*sh);}"
)
GRADE = "in float fd;uniform highp vec4 fogc,tone;vec3 grade(vec3 c){if(tone.w<.5||vp.z!=0.)return c;c*=tone.rgb;return mix(c,fogc.rgb,1.-exp(-fd*fogc.w));}"
rep("uniform float br,soft,n,grid;uniform vec4 vp;out vec4 o;\nvoid main(){", "uniform float br,soft,n,grid;uniform vec4 vp;out vec4 o;\n" + GRADE + RELIGHT + "\nvoid main(){")
rep("vec3 c=texture(col,(uv*(n-1.)+.5)/n).rgb;", "vec3 c=relight(texture(col,(uv*(n-1.)+.5)/n).rgb,uv);")
rep("c=mix(c,vec3(1),1.-smoothstep(w,w*1.8,d));}\no=vec4(c,1);}", "c=mix(c,vec3(1),1.-smoothstep(w,w*1.8,d));}\no=vec4(grade(c),1);}")
rep("precision mediump float;in vec3 c;in vec3 bc;uniform highp vec4 vp;out vec4 o;void main(){if(vp.z==2.){float e=min(min(bc.x,bc.y),bc.z),w=fwidth(e);if(e>w*1.3)discard;}o=vec4(c,1);}",
    "precision highp float;in vec3 c;in vec3 bc;uniform highp vec4 vp;out vec4 o;" + GRADE + OBJLIGHT + "void main(){if(vp.z==2.){float e=min(min(bc.x,bc.y),bc.z),w=fwidth(e);if(e>w*1.3)discard;}o=vec4(grade(c*objLight(wp)),1);}", 3)
# the world position (map fraction x and y, height in metres) of every object vertex, for the fragment shader's march
rep("*disp/mapm;\nq.y-=vp.y;", "*disp/mapm;wp=vec3(q.x+pan.x,q.z+pan.y,h*terr.x+vert.y*inst.z*disp);\nq.y-=vp.y;")
rep("(place.y+l.x*s+l.y*k)/mapm-pan.y);\nq.y-=vp.y;", "(place.y+l.x*s+l.y*k)/mapm-pan.y);wp=vec3(q.x+pan.x,q.z+pan.y,ground*terr.x+vert.y*size.y+tint.w);\nq.y-=vp.y;")
rep("vert.y/mapm-pan.y);\nq.y-=vp.y;", "vert.y/mapm-pan.y);wp=vec3(q.x+pan.x,q.z+pan.y,vert.z*terr.x+vert.w);\nq.y-=vp.y;")
# picking close to the eye: start nearer and take bigger steps the further the ray goes
rep("  for(let d=.05;d<4;d+=step)if(under(at(d))){let a=d-step,b=d;",
    "  const fl=typeof FLY!=='undefined'&&FLY.on();\n  for(let d=fl?.0003:.05,inc=step;d<4;d+=inc){inc=fl?Math.max(.0002,d*.012):step;if(under(at(d))){let a=Math.max(fl?.0003:.05,d-inc),b=d;")
rep("const q=at(b);return[q[0]*(N-1),q[2]*(N-1)]}\n  return null;", "const q=at(b);return[q[0]*(N-1),q[2]*(N-1)]}}\n  return null;")
# the gizmo's projection: objects can be much nearer the eye than in the orbit view
rep("if(d<.05)return null;\n    return[(x1*2.6*v3.zoom", "if(d<(typeof FLY!=='undefined'&&FLY.on()?.00015:.05))return null;\n    return[(x1*2.6*v3.zoom")
rep("const px=Math.max(1e-3,(hyp(one[0]-O[0]", "if(!one||!two)return null;const px=Math.max(1e-3,(hyp(one[0]-O[0]")
# the 3D view's mouse: right drag looks, wheel changes speed or moves forward, the old orbit keys step aside
rep("bindView(glc,pick,(dx,dy,pan)=>{\n  if(v3.ortho)", "bindView(glc,pick,(dx,dy,pan)=>{\n  if(typeof FLY!=='undefined'&&FLY.on()){FLY.look(dx,dy,pan);return}\n  if(v3.ortho)")
rep("(f,e)=>{const p0=e&&pick(e);v3.zoom=clamp(v3.zoom*f,.4,40);", "(f,e)=>{if(typeof FLY!=='undefined'&&FLY.on()){FLY.wheel(f);return}const p0=e&&pick(e);v3.zoom=clamp(v3.zoom*f,.4,40);")
rep("if(rmb&&Object.keys(held).length){", "if(rmb&&Object.keys(held).length&&!(typeof FLY!=='undefined'&&FLY.on())){")
if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('fly camera for the 3D view')
