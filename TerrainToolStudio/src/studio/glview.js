/* ----- GPU viewport: WebGL2 (Direct3D 11 through ANGLE on Windows) draws the building view; the software renderer stays as the fallback ----- */
const GLR={live:new Set(),ok:null,cv:null,gl:null,P:null,sky:null,gid:0,fb:null,fbW:0,fbH:0,disabled:false};
function glInit(){
  if(GLR.ok!==null)return GLR.ok;GLR.ok=false;
  try{
    const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true,alpha:true,powerPreference:'high-performance'});
    if(!gl||!gl.getExtension('EXT_color_buffer_float'))return false;
    const VS=`#version 300 es
in vec3 aP;in vec4 aC;in float aId;
uniform int uMode;uniform vec4 uOrb;uniform vec3 uOS;uniform vec2 uSz;uniform float uDR,uBias;
uniform vec3 uFp,uFr,uFu,uFf;uniform vec3 uFP;
out vec4 vC;out vec3 vW;flat out float vId;out float vD;
void main(){vC=aC;vW=aP;vId=aId;
 if(uMode==0){float xr=aP.x*uOrb.x+aP.y*uOrb.y,yr=-aP.x*uOrb.y+aP.y*uOrb.x;
  float Y=-(aP.z*uOrb.z+yr*uOrb.w),D=yr*uOrb.z-aP.z*uOrb.w;float sx=uOS.x+xr*uOS.z,sy=uOS.y+Y*uOS.z;
  vD=D;gl_Position=vec4(sx/uSz.x*2.-1.,1.-sy/uSz.y*2.,clamp((D+uBias)/uDR,-1.,1.)*.999,1.);}
 else{vec3 d=aP-uFp;float xc=dot(d,uFr),yc=dot(d,uFu),zc=dot(d,uFf);float n=uFP.y,f=uFP.z;
  vD=-1./max(zc,1e-4);gl_Position=vec4(xc*uFP.x*2./uSz.x,yc*uFP.x*2./uSz.y,zc*(f+n)/(f-n)-2.*f*n/(f-n),zc);}
}`;
    const FHEAD=`#version 300 es
precision highp float;precision highp int;
in vec4 vC;in vec3 vW;flat in float vId;in float vD;uniform float uCull;`;
    const FS0=FHEAD+`uniform int uNL;uniform vec3 uL[64];uniform int uMode;uniform vec4 uOrb;uniform vec3 uFp;uniform int uVM;
layout(location=0)out vec4 o;
void main(){if(uCull>.5&&!gl_FrontFacing)discard;vec3 c=vC.rgb;
 if(vId>-.5&&uVM==0){// finish: warm sun and cool shade, and dirt that gathers at the foot of walls
  vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));vec3 tc=uMode==0?vec3(uOrb.y*uOrb.z,-uOrb.x*uOrb.z,uOrb.w):uFp-vW;if(dot(n,tc)<0.)n=-n;
  float lit=max(0.,dot(n,normalize(vec3(-.45,-.6,.75))));c*=mix(vec3(.9,.95,1.08),vec3(1.07,1.03,.93),smoothstep(.15,.7,lit));
  float wall=1.-abs(n.z);c*=mix(1.,mix(.55,1.,smoothstep(0.,1.6,vW.z)),wall);}
 if(vId<-1.5){o=vC;return;}
 for(int i=0;i<64;i++){if(i>=uNL||uVM!=0)break;vec3 d=vW-uL[i];float d2=dot(d,d);
  for(int k=0;k<3;k++){float rr=k==0?2.8:(k==1?1.9:1.);float q=d2/(rr*rr);if(q<=1.){float a=q>.82?.105:.07;c=mix(c,vec3(1.,.886,.588),a);}}}
 o=vec4(c,1.);}`;
    const FS1=FHEAD+`layout(location=0)out vec4 o;layout(location=1)out vec4 z;
void main(){if(uCull>.5&&!gl_FrontFacing)discard;int i=int(vId+1.5);if(vId<-.5)i=0;
 o=vec4(float(i&255),float((i>>8)&255),float((i>>16)&255),255.)/255.;z=vec4(vD,0.,0.,1.);}`;
    const SV=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,.9999,1.);}`;
    const SF=`#version 300 es
precision highp float;uniform float uH,uHz;out vec4 o;
void main(){float y=uH-gl_FragCoord.y;float t=clamp(y/max(1.,uHz),0.,1.);vec3 c=y<uHz?vec3(28.+30.*t,38.+34.*t,52.+40.*t):vec3(40.,46.,52.);o=vec4(floor(c)/255.,1.);}`;
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
    const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'aP');gl.bindAttribLocation(p,1,'aC');gl.bindAttribLocation(p,2,'aId');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
      const u={};for(const n of['uVM','uMode','uOrb','uOS','uSz','uDR','uBias','uFp','uFr','uFu','uFf','uFP','uCull','uNL','uL','uH','uHz'])u[n]=gl.getUniformLocation(p,n);return{p,u}};
    GLR.P=[prog(VS,FS0),prog(VS,FS1)];GLR.sky=prog(SV,SF);GLR.cv=cv;GLR.gl=gl;GLR.ok=true;
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();GLR.ok=false;GLR.disabled=true;try{show()}catch(x){}});
  }catch(e){console.warn('GPU view unavailable, using the software renderer',e);GLR.ok=false}
  return GLR.ok}
function glWanted(item,view){
  if(GLR.disabled||localStorage.getItem('studioGL')==='0')return false;
  if(PHY.on||tool==='paint'||(showTrail&&item.key&&trail[item.key]))return false;
  if(!glInit())return false;
  if(!PHY.on&&item.P&&item.P.interior&&$('cLight').checked&&$('cLightRow').style.display!=='none'){if(!item.lights)item.lights=item.pieces.filter(q=>q.kind==='light');if(item.lights.length>64)return false}
  return true}
// triangles and colours for the whole scene, rebuilt only when it changes
function glGeo(item,pj,fg,fly){
  const gl=GLR.gl;if(!item.proj._gid)item.proj._gid=++GLR.gid;
  const polys=pj.polys,gk=[item.proj._gid,polys.length,fg?fg.x+','+fg.y:'',GROUND.polys?GROUND.key:'',fly?1:0,pj.hasGround?1:0].join('|');
  let G=item._gl;
  if(!G||G.gk!==gk){
    if(G){for(const v of[G.B,G.E].concat(G.L?[G.L.v]:[])){gl.deleteVertexArray(v.vao);gl.deleteBuffer(v.b1);gl.deleteBuffer(v.b2);gl.deleteBuffer(v.b3)}GLR.live.delete(G)}
    let nt=0;const off=new Int32Array(polys.length);for(let i=0;i<polys.length;i++){off[i]=nt*3;nt+=Math.max(0,polys[i].pts.length-2)}
    const P=new Float32Array(nt*9),I=new Float32Array(nt*3);
    for(let i=0;i<polys.length;i++){const pl=polys[i],pp=pl.pts;let v=off[i];for(let k=1;k<pp.length-1;k++)for(const q of[pp[0],pp[k],pp[k+1]]){P[v*3]=q[0];P[v*3+1]=q[1];P[v*3+2]=q[2];I[v]=pl.pi;v++}}
    // ground and shadows
    let bb=item.bx||(item.bx=(()=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const pl of item.proj.polys)for(const p of pl.pts){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}return[a,b,c,d]})());
    const gx=(bb[0]+bb[1])/2,gy=(bb[2]+bb[3])/2,gr=Math.max(bb[1]-bb[0],bb[3]-bb[2])*.62+(fly?60:3),gz=fly?-.02:-.02;
    const ext=[];let ground=0;
    if(!pj.hasGround){const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[gx+a*gr,gy+b*gr,gz]);for(const k of[1,2])ext.push(c[0],c[k],c[k+1]);ground=6;
      for(const sh of pj.shadow){if(sh.length<3)continue;for(let k=1;k<sh.length-1;k++)ext.push([sh[0][0],sh[0][1],0],[sh[k][0],sh[k][1],0],[sh[k+1][0],sh[k+1][1],0])}}
    const E=new Float32Array(ext.length*3),EI=new Float32Array(ext.length).fill(-1);ext.forEach((q,i)=>{E[i*3]=q[0];E[i*3+1]=q[1];E[i*3+2]=q[2]});
    const mk=(pos,ids,col)=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);
      const b1=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b1);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
      const b2=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b2);gl.bufferData(gl.ARRAY_BUFFER,col,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,0,0);
      const b3=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b3);gl.bufferData(gl.ARRAY_BUFFER,ids,gl.STATIC_DRAW);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.FLOAT,false,0,0);
      return{vao,b1,b2,b3}};
    const ec=new Uint8Array(ext.length*4);for(let i=0;i<ext.length;i++){const sh=i<ground;const c=sh?[58,64,56]:[40,45,38];ec[i*4]=c[0];ec[i*4+1]=c[1];ec[i*4+2]=c[2];ec[i*4+3]=255}
    const col=new Uint8Array(nt*12);
    G=item._gl={gk,off,nt,ground,next:ext.length,B:mk(P,I,col),E:mk(E,EI,ec),colKey:null,col,item};
    GLR.live.add(G);
    // buildings that were regenerated or removed no longer need their GPU buffers
    for(const o of GLR.live)if(o!==G&&!items.includes(o.item)){for(const v of[o.B,o.E].concat(o.L?[o.L.v]:[])){gl.deleteVertexArray(v.vao);gl.deleteBuffer(v.b1);gl.deleteBuffer(v.b2);gl.deleteBuffer(v.b3)}GLR.live.delete(o)}
  }
  // colours: shaded per face, tinted when selected
  const sel=item.sel,ss=sel&&sel.size?(sel.size<300?[...sel].join(','):sel.size+':'+[...sel].reduce((a,b)=>a+b,0)):'',ck=[ss,item.litStamp||0,item.litFn?1:0,item.ver||0,typeof VMODE==='string'?VMODE:''].join('|');
  if(G.colKey!==ck){const col=G.col,LF=item.litFn;
    for(let i=0;i<polys.length;i++){const pl=polys[i],n=Math.max(0,pl.pts.length-2);if(!n)continue;let c=typeof vmCol==='function'?vmCol(pl,item,LF?LF(pl):1):shadeHex(pl.colour,pl.shade*(LF?LF(pl):1));if(sel&&sel.has(pl.pi))c=c.map((v,j)=>(v*.5+[255,150,40][j]*.5)|0);
      for(let v=G.off[i];v<G.off[i]+n*3;v++){col[v*4]=c[0];col[v*4+1]=c[1];col[v*4+2]=c[2];col[v*4+3]=255}}
    gl.bindBuffer(gl.ARRAY_BUFFER,G.B.b2);gl.bufferSubData(gl.ARRAY_BUFFER,0,col);G.colKey=ck}
  return G}
// every face's outline as lines, for the Wireframe view mode (kept with the geometry)
function glLines(G,pj){if(G.L)return G.L;const gl=GLR.gl,pos=[];for(const pl of pj.polys){if(pl.pi<0)continue;const pp=pl.pts;for(let k=0;k<pp.length;k++){const a=pp[k],b=pp[(k+1)%pp.length];pos.push(a[0],a[1],a[2],b[0],b[1],b[2])}}
  const n=pos.length/3,P=new Float32Array(pos),I=new Float32Array(n).fill(-2),C=new Uint8Array(n*4);for(let i=0;i<n;i++){C[i*4]=120;C[i*4+1]=205;C[i*4+2]=255;C[i*4+3]=255}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);const mkb=(d,loc,size,type,norm)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,type,norm,0,0);return b};
  const v={vao,b1:mkb(P,0,3,gl.FLOAT,false),b2:mkb(C,1,4,gl.UNSIGNED_BYTE,true),b3:mkb(I,2,1,gl.FLOAT,false)};G.L={v,n};return G.L}
function glFrame(item,pj,view,W,H,fg){
  const gl=GLR.gl,cv=GLR.cv,fly=!!view.fly,G=glGeo(item,pj,fg,fly);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  const U={sz:[W,H]};let C;
  if(!fly){
    const cy=Math.cos(view.yaw),sy=Math.sin(view.yaw),cp=Math.cos(view.pitch),sp=Math.sin(view.pitch),polys=pj.polys,sel=item.sel;
    let lx=1e9,ly=1e9,hx=-1e9,hy=-1e9;
    for(const pl of polys){if(pl.pi<0)continue;const pp=pl.pts;if(pp.length<3)continue;const pr=[];for(let k=0;k<Math.min(3,pp.length);k++){const p=pp[k],xr=p[0]*cy+p[1]*sy,yr=-p[0]*sy+p[1]*cy;pr.push([xr,-(p[2]*cp+yr*sp)])}
      if((pr[1][0]-pr[0][0])*(pr[2][1]-pr[0][1])-(pr[1][1]-pr[0][1])*(pr[2][0]-pr[0][0])<=0)continue;
      for(const p of pp){const xr=p[0]*cy+p[1]*sy,yr=-p[0]*sy+p[1]*cy,Y=-(p[2]*cp+yr*sp);if(xr<lx)lx=xr;if(Y<ly)ly=Y;if(xr>hx)hx=xr;if(Y>hy)hy=Y}}
    let lo=[lx,ly],hi=[hx,hy];const tr=([x,y,z])=>{const xr=x*cy+y*sy,yr=-x*sy+y*cy;return[xr,-(z*cp+yr*sp)]};
    if(item.wb){lo=[1e9,1e9];hi=[-1e9,-1e9];const w=item.wb;for(const x of[w[0],w[3]])for(const y of[w[1],w[4]])for(const z of[w[2],w[5]]){const q=tr([x,y,z]);lo=[Math.min(lo[0],q[0]),Math.min(lo[1],q[1])];hi=[Math.max(hi[0],q[0]),Math.max(hi[1],q[1])]}}
    const size=Math.max(hi[0]-lo[0],hi[1]-lo[1])||1,sc=Math.min(W,H)*.8/size*view.zoom*(item.info&&item.info.shape==='kit'&&W>500?1.7:1),
      ox=W/2-(lo[0]+hi[0])/2*sc+(view.pan?view.pan[0]*W:0),oy=H/2-(lo[1]+hi[1])/2*sc+H*.03+(view.pan?view.pan[1]*H:0);
    U.mode=0;U.orb=[cy,sy,cp,sp];U.os=[ox,oy,sc];U.dr=Math.max(500,size*6);
    C={w:W,h:H,W,H,ox,oy,sc,cy,sy,cp,sp,SS:1,k:1,gl:true}
  }else{
    const F=view.fly,fov=F.fov||1.2,Fl=(H/2)/Math.tan(fov/2),cyw=Math.cos(F.yaw),syw=Math.sin(F.yaw),cpt=Math.cos(F.pitch),spt=Math.sin(F.pitch),f=[cpt*cyw,cpt*syw,spt],r=[syw,-cyw,0],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
    U.mode=1;U.fp=[F.x,F.y,F.z];U.fr=r;U.fu=u;U.ff=f;U.fP=[Fl,.06,2500];
    C={w:W,h:H,W,H,ox:0,oy:0,sc:1,cy:1,sy:0,cp:1,sp:0,SS:1,k:1,fly:true,gl:true,
      hz:H/2+Math.tan(F.pitch)*Fl,cam:{p:[F.x,F.y,F.z],f,r,u,Fl,hw:W/2,hh:H/2}}
  }
  const lights=!PHY.on&&item.P&&item.P.interior&&$('cLight').checked&&$('cLightRow').style.display!=='none'&&item.lights?item.lights:[];
  const setU=(pr,pass)=>{const u=pr.u;gl.uniform1i(u.uMode,U.mode);gl.uniform2f(u.uSz,W,H);
    if(U.mode===0){gl.uniform4fv(u.uOrb,U.orb);gl.uniform3fv(u.uOS,U.os);gl.uniform1f(u.uDR,U.dr)}
    else{gl.uniform3fv(u.uFp,U.fp);gl.uniform3fv(u.uFr,U.fr);gl.uniform3fv(u.uFu,U.fu);gl.uniform3fv(u.uFf,U.ff);gl.uniform3fv(u.uFP,U.fP)}
    if(pass===0){gl.uniform1i(u.uVM,typeof VMODE==='string'&&VMODE!=='lit'?1:0);gl.uniform1i(u.uNL,lights.length);if(lights.length){const a=new Float32Array(192);lights.forEach((q,i)=>{a[i*3]=q.x;a[i*3+1]=q.y;a[i*3+2]=q.z});gl.uniform3fv(u.uL,a)}}};
  const scene=pass=>{const pr=GLR.P[pass];gl.useProgram(pr.p);setU(pr,pass);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);
    // ground and shadows (not culled)
    gl.disable(gl.CULL_FACE);gl.uniform1f(pr.u.uCull,0);gl.bindVertexArray(G.E.vao);
    if(G.ground){gl.uniform1f(pr.u.uBias,U.mode===0?50:0);gl.drawArrays(gl.TRIANGLES,0,G.ground)}
    if(G.next>G.ground){gl.uniform1f(pr.u.uBias,0);if(U.mode===1){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-2)}gl.drawArrays(gl.TRIANGLES,G.ground,G.next-G.ground);gl.disable(gl.POLYGON_OFFSET_FILL)}
    const wire=pass===0&&typeof VMODE==='string'&&VMODE==='wire';if(wire){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1)}
    gl.uniform1f(pr.u.uCull,1);gl.uniform1f(pr.u.uBias,0);gl.bindVertexArray(G.B.vao);if(G.nt)gl.drawArrays(gl.TRIANGLES,0,G.nt*3);
    if(wire){gl.disable(gl.POLYGON_OFFSET_FILL);const L=glLines(G,pj);if(L.n){gl.uniform1f(pr.u.uCull,0);gl.depthFunc(gl.LEQUAL);gl.bindVertexArray(L.v.vao);gl.drawArrays(gl.LINES,0,L.n);gl.depthFunc(gl.LESS)}}};
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.depthMask(true);
  if(fly){gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.useProgram(GLR.sky.p);gl.uniform1f(GLR.sky.u.uH,H);gl.uniform1f(GLR.sky.u.uHz,C.hz);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3)}
  else{gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
  gl.frontFace(gl.CW);gl.cullFace(gl.BACK);
  scene(0);
  // picking buffers: drawn on demand, one pixel read at a time
  let idDone=false;
  const idPass=()=>{if(idDone&&GLR.idOwner===C)return;
    if(!GLR.fb||GLR.fbW!==W||GLR.fbH!==H){if(GLR.fb){gl.deleteFramebuffer(GLR.fb);GLR.tex.forEach(t=>gl.deleteTexture(t));gl.deleteRenderbuffer(GLR.rb)}
      const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);const t0=gl.createTexture(),t1=gl.createTexture(),rb=gl.createRenderbuffer();
      gl.bindTexture(gl.TEXTURE_2D,t0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t0,0);
      gl.bindTexture(gl.TEXTURE_2D,t1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,W,H,0,gl.RGBA,gl.FLOAT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,t1,0);
      gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
      GLR.fb=fb;GLR.tex=[t0,t1];GLR.rb=rb;GLR.fbW=W;GLR.fbH=H}
    gl.bindFramebuffer(gl.FRAMEBUFFER,GLR.fb);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.viewport(0,0,W,H);gl.depthMask(true);
    gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);gl.clearBufferfv(gl.COLOR,1,[1e9,0,0,0]);gl.clearBufferfv(gl.DEPTH,0,[1]);
    scene(1);GLR.idOwner=C;idDone=true;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H)};
  const px=(k,which)=>{const x=k%W,y=(k/W)|0;if(x<0||y<0||x>=W||y>=H)return which?1e9:-1;idPass();gl.bindFramebuffer(gl.FRAMEBUFFER,GLR.fb);
    let r;if(which===0){gl.readBuffer(gl.COLOR_ATTACHMENT0);const b=new Uint8Array(4);gl.readPixels(x,H-1-y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);r=(b[0]|(b[1]<<8)|(b[2]<<16))-1}
    else{gl.readBuffer(gl.COLOR_ATTACHMENT1);const b=new Float32Array(4);gl.readPixels(x,H-1-y,1,1,gl.RGBA,gl.FLOAT,b);r=b[0]}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);return r};
  const lazy=which=>new Proxy({},{get:(t,k)=>typeof k==='string'&&/^\d+$/.test(k)?px(+k,which):undefined});
  C.ib=lazy(0);C.zb=lazy(1);
  return C}
