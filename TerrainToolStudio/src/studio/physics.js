/* ===== collapse physics for the Building Maker =====
   Destruction the way Red Faction does it: a building is hundreds of parts, each with a weight and a strength.
   The parts are grouped into storeys. A storey fails when its remaining strength is less than the weight of everything
   above it, and then it and everything above turn into free rigid bodies that fall, hit things and break them in turn.
   Parts that lose their connection to the ground fall as well (the Teardown rule). */
const PHYS=(()=>{
const GRAV=9.81,V3=(x,y,z)=>[x,y,z];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]);
const mv=(R,v)=>[R[0]*v[0]+R[1]*v[1]+R[2]*v[2],R[3]*v[0]+R[4]*v[1]+R[5]*v[2],R[6]*v[0]+R[7]*v[1]+R[8]*v[2]];
const mtv=(R,v)=>[R[0]*v[0]+R[3]*v[1]+R[6]*v[2],R[1]*v[0]+R[4]*v[1]+R[7]*v[2],R[2]*v[0]+R[5]*v[1]+R[8]*v[2]];
const mm=(A,B)=>{const o=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];return o};
function q2R(q){const[w,x,y,z]=q;return[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]}
function R2q(R){const t=R[0]+R[4]+R[8];let w,x,y,z;
  if(t>0){const s=Math.sqrt(t+1)*2;w=s/4;x=(R[7]-R[5])/s;y=(R[2]-R[6])/s;z=(R[3]-R[1])/s}
  else if(R[0]>R[4]&&R[0]>R[8]){const s=Math.sqrt(1+R[0]-R[4]-R[8])*2;w=(R[7]-R[5])/s;x=s/4;y=(R[1]+R[3])/s;z=(R[2]+R[6])/s}
  else if(R[4]>R[8]){const s=Math.sqrt(1+R[4]-R[0]-R[8])*2;w=(R[2]-R[6])/s;x=(R[1]+R[3])/s;y=s/4;z=(R[5]+R[7])/s}
  else{const s=Math.sqrt(1+R[8]-R[0]-R[4])*2;w=(R[3]-R[1])/s;x=(R[2]+R[6])/s;y=(R[5]+R[7])/s;z=s/4}
  const l=Math.hypot(w,x,y,z)||1;return[w/l,x/l,y/l,z/l]}
function eulerR(yaw,pitch,roll){const c=Math.cos(yaw||0),n=Math.sin(yaw||0),cp=Math.cos(pitch||0),sp=Math.sin(pitch||0),cr=Math.cos(roll||0),sr=Math.sin(roll||0);
  const f=(lx,ly,lz)=>{const x1=lx*cp+lz*sp,z1=-lx*sp+lz*cp,y2=ly*cr-z1*sr,z2=ly*sr+z1*cr;return[x1*c-y2*n,x1*n+y2*c,z2]};
  const a=f(1,0,0),b=f(0,1,0),d=f(0,0,1);return[a[0],b[0],d[0],a[1],b[1],d[1],a[2],b[2],d[2]]}
function pieceR(p){if(p.rot){const R=p.rot,c=Math.cos(p.yaw||0),n=Math.sin(p.yaw||0);return[c*R[0]-n*R[3],c*R[1]-n*R[4],c*R[2]-n*R[5],n*R[0]+c*R[3],n*R[1]+c*R[4],n*R[2]+c*R[5],R[6],R[7],R[8]]}return eulerR(p.yaw,p.pitch,p.roll)}
const DENS={wall:1900,slab:2400,roof:520,col:2500,rubble:2200,rebar:7800,glass:2500,tool:2400,def:1500};
const BREAK={wall:1.6,slab:2.2,col:3.6,roof:1.4,def:.9,rubble:3,tool:1e9};              // impact speed (m/s) a part survives
const CAPF={col:14,wall:7,slab:3.2,roof:2,def:.8};                                         // strength per kg it can hold up
// grip of each material against another (the geometric mean of the two): rubble and broken masonry bind, steel and glass slide
const MU={wall:.74,slab:.7,col:.7,roof:.52,rubble:.85,rebar:.38,glass:.4,tool:.55,def:.6},muOf=b=>b.mu||(b.mu=b.brick?.8:MU[b.kind]||.65);
const GROUND={mu:.8,id:-1,static:true,im:0,iw:[0,0,0,0,0,0,0,0,0],pos:[0,0,0],v:[0,0,0],w:[0,0,0],shape:'ground',asleep:false};

// geometry helpers shared by the roof builder and the fracture code
const clipPoly=(faces,n,d)=>{const out=[],cut=[],E=1e-7;
  for(const f of faces){const res=[];for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length],da=dot(n,a)-d,db=dot(n,b)-d;
    if(da<=E)res.push(a);if(Math.abs(da)<=E)cut.push(a);
    else if((da<-E&&db>E)||(da>E&&db<-E)){const t=da/(da-db),p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];res.push(p);cut.push(p)}}
    if(res.length>=3)out.push(res)}
  const u=[];for(const p of cut)if(!u.some(q=>Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1])+Math.abs(q[2]-p[2])<1e-6))u.push(p);
  if(u.length>=3&&out.length){const c=u.reduce((s,p)=>[s[0]+p[0]/u.length,s[1]+p[1]/u.length,s[2]+p[2]/u.length],[0,0,0]);
    const e1=Math.abs(n[0])<.8?cross(n,[1,0,0]):cross(n,[0,1,0]),l1=len(e1),ex=mul(e1,1/l1),ey=cross(n,ex);
    u.sort((p,q)=>Math.atan2(dot(sub(p,c),ey),dot(sub(p,c),ex))-Math.atan2(dot(sub(q,c),ey),dot(sub(q,c),ex)));out.push(u)}
  return out};
const orient=faces=>{let c=[0,0,0],n=0;for(const f of faces)for(const p of f){c=add(c,p);n++}c=mul(c,1/n);
  return faces.map(f=>{let nn=[0,0,0],fc=[0,0,0];for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length];nn[0]+=(a[1]-b[1])*(a[2]+b[2]);nn[1]+=(a[2]-b[2])*(a[0]+b[0]);nn[2]+=(a[0]-b[0])*(a[1]+b[1]);fc=add(fc,a)}
    fc=mul(fc,1/f.length);return dot(nn,sub(fc,c))<0?f.slice().reverse():f})};
const volOf=faces=>{let v=0;for(const f of faces)for(let k=1;k<f.length-1;k++)v+=dot(f[0],cross(f[k],f[k+1]));return Math.abs(v)/6};

// convex hull of a piece's own solid, in the body frame (x, y, up from the centre), for anything that is not a plain box
const hullOf=p=>{const sol=p.mesh||(p.shape==='box'||p.shape==='ball'?null:solidM(p.shape));if(!sol)return null;
  const hv=new Map(),hs=.97,H=p.height;
  for(const v of sol.v){const q=[v[0]*p.len*hs,v[2]*p.depth*hs,(v[1]-.5)*H*hs];hv.set(q.map(t=>Math.round(t*1e3)).join(),q)}
  const ns=[];for(const f of sol.f){if(f.length<3)continue;const a=sol.v[f[0]],b=sol.v[f[1]],c=sol.v[f[2]],
    u=[(b[0]-a[0])*p.len,(b[2]-a[2])*p.depth,(b[1]-a[1])*H],w=[(c[0]-a[0])*p.len,(c[2]-a[2])*p.depth,(c[1]-a[1])*H],n=cross(u,w),l=len(n);if(l<1e-9)continue;
    const q=mul(n,1/l);if(!ns.some(m=>Math.abs(dot(m,q))>.985))ns.push(q)}
  return hv.size>=4&&hv.size<=48?{v:[...hv.values()],n:ns.slice(0,14)}:null};
// a convex cell (faces in x, up, depth) as a piece of its own: size, offset of its box and a unit mesh
function cellPiece(f){let a=[1e9,1e9,1e9],z=[-1e9,-1e9,-1e9];for(const q of f)for(const pt of q)for(let i=0;i<3;i++){a[i]=Math.min(a[i],pt[i]);z[i]=Math.max(z[i],pt[i])}
  const L=Math.max(.03,z[0]-a[0]),Hh=Math.max(.03,z[1]-a[1]),D=Math.max(.03,z[2]-a[2]),cx=(a[0]+z[0])/2,cz=(a[2]+z[2])/2,map=new Map(),vv=[],ff=[];
  for(const q of f){const ids=[];for(const pt of q){const key=Math.round(pt[0]*1e4)+','+Math.round(pt[1]*1e4)+','+Math.round(pt[2]*1e4);let id=map.get(key);if(id===undefined){id=vv.length;map.set(key,id);vv.push([(pt[0]-cx)/L,(pt[1]-a[1])/Hh,(pt[2]-cz)/D])}if(ids[ids.length-1]!==id)ids.push(id)}
    if(ids.length>1&&ids[0]===ids[ids.length-1])ids.pop();if(new Set(ids).size>=3)ff.push(ids)}
  return{L,Hh,D,cx,cz,a1:a[1],mesh:{v:vv,f:ff}}}
// a roof is a shell, not a solid block: every slope of the solid becomes a thin slab (rafters, battens, tiles), cut into panels on a plan grid
// so a slope can sag, break along a line and slide, and the gable ends are thin plates
const ROOF_SHAPES=['gable','hip','pyr','mono'],ROOF_KG=480;
function roofShell(p,R,cellSz){const sol=solidM(p.shape);if(!sol)return null;const Hp=p.height;
  const full=orient(sol.f.map(f=>f.map(k=>{const v=sol.v[k];return[v[0]*p.len,v[1]*Hp,v[2]*p.depth]})));
  let c=[0,0,0],cn=0;for(const f of full)for(const q of f){c=add(c,q);cn++}c=mul(c,1/cn);
  const nx=Math.max(1,Math.round(p.len/cellSz)),nz=Math.max(1,Math.round(p.depth/cellSz)),out=[],base=[p.x,p.y,p.z];let sid=0;
  full.forEach(f=>{let nn=[0,0,0],fc=[0,0,0];for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length];nn[0]+=(a[1]-b[1])*(a[2]+b[2]);nn[1]+=(a[2]-b[2])*(a[0]+b[0]);nn[2]+=(a[0]-b[0])*(a[1]+b[1]);fc=add(fc,a)}
    fc=mul(fc,1/f.length);const l=len(nn);if(l<1e-9)return;let n=mul(nn,1/l);if(dot(n,sub(fc,c))<0)n=mul(n,-1);
    if(n[1]<-.85)return;                                   // the underside: the ceiling below takes that part
    const steep=Math.abs(n[1])<.3,T=steep?.2:.24,slab=clipPoly(full,mul(n,-1),-(dot(n,fc)-T));if(slab.length<4)return;
    const s=sid++;
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){let g=slab;
      const x0=-p.len/2+i*p.len/nx,x1=x0+p.len/nx,z0=-p.depth/2+j*p.depth/nz,z1=z0+p.depth/nz;
      if(i<nx-1)g=clipPoly(g,[1,0,0],x1);if(i>0&&g.length)g=clipPoly(g,[-1,0,0],-x0);       // only the cuts between cells: a plane on the solid's own face would double that face
      if(j<nz-1&&g.length)g=clipPoly(g,[0,0,1],z1);if(j>0&&g.length)g=clipPoly(g,[0,0,-1],-z0);
      if(!g.length||g.length<4)continue;const og=orient(g),vo=volOf(og);if(vo<.012)continue;
      const cp=cellPiece(og),w=mv(R,[cp.cx,cp.cz,cp.a1]);
      out.push({...p,shape:'box',mesh:cp.mesh,len:cp.L,depth:cp.D,height:cp.Hh,x:base[0]+w[0],y:base[1]+w[1],z:base[2]+w[2],rot:R.slice(),yaw:0,pitch:0,roll:0,
        kind:'roof',collide:p.collide!==false,shell:true,rf:{s,n:[n[0],n[1],n[2]],m:Math.max(6,vo*ROOF_KG*(steep?3:1))}})}});
  return out}

function create(pieces,opts){
  const o={cell:1.8,storey:3,sf:2.2,maxBodies:1400,frac:.5,studs:false,brick:true,rebar:true,maxRebar:420,vscale:1,fine:false,...opts};
  let pcs=JSON.parse(JSON.stringify(pieces));
  const sim={hit:{},pcs,bodies:[],t:0,moved:new Set(),fx:[],log:[],pend:[],pendulums:[],dust:[],o,tint:false};
  const bodies=sim.bodies;let nid=0;
  const vol=p=>p.shape==='ball'?Math.PI/6*p.len*p.depth*p.height:p.len*p.depth*p.height*(p.shape==='box'||p.shape==='cyl'?1:.5);
  const role=p=>{const k=p.kind;if(k==='wall'||k==='slab'||k==='roof'||k==='col')return'struct';if(k==='rubble'||k==='rebar')return'loose';if(p.collide&&p.shape==='box'&&vol(p)>.6&&p.kind!=='person')return'struct';return'detail'};
  // 1. cut the big boxes into cells that can break off on their own
  const DETAIL_CUT=['trim','rail','beam',''];
  const np=[],roles=[];
  for(const p of pcs){const r=role(p);
    if(r==='struct'&&p.shape==='box'&&!p.mesh){const R=pieceR(p),nx=p.len>o.cell*1.35?Math.round(p.len/o.cell):1,ny=p.depth>o.cell*1.35?Math.round(p.depth/o.cell):1,nz=p.height>o.cell*1.35?Math.round(p.height/o.cell):1;
      for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(let k=0;k<nz;k++){const lx=-p.len/2+(i+.5)*p.len/nx,ly=-p.depth/2+(j+.5)*p.depth/ny,lz=k*p.height/nz,w=mv(R,[lx,ly,lz]);
        np.push({...p,len:p.len/nx,depth:p.depth/ny,height:p.height/nz,x:p.x+w[0],y:p.y+w[1],z:p.z+w[2],rot:R.slice(),yaw:0,pitch:0,roll:0});roles.push('struct')}}
    else if(r==='detail'&&p.shape==='box'&&!p.mesh&&DETAIL_CUT.includes(p.kind)&&Math.max(p.len,p.depth,p.height)>o.cell*1.35){
      // ledges, cornices, balcony rails and beams are cut into short lengths too, so they break up instead of staying one long bar
      const R=pieceR(p),cap=(a,b)=>Math.min(a,b),nx=cap(p.len>o.cell*1.35?Math.round(p.len/o.cell):1,12),ny=cap(p.depth>o.cell*1.35?Math.round(p.depth/o.cell):1,12),nz=cap(p.height>o.cell*1.35?Math.round(p.height/o.cell):1,12);
      for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(let k=0;k<nz;k++){const lx=-p.len/2+(i+.5)*p.len/nx,ly=-p.depth/2+(j+.5)*p.depth/ny,lz=k*p.height/nz,w=mv(R,[lx,ly,lz]);
        np.push({...p,len:p.len/nx,depth:p.depth/ny,height:p.height/nz,x:p.x+w[0],y:p.y+w[1],z:p.z+w[2],rot:R.slice(),yaw:0,pitch:0,roll:0});roles.push('detail')}}
    else if(r==='struct'&&!p.mesh&&p.kind==='roof'&&ROOF_SHAPES.includes(p.shape)&&Math.max(p.len,p.depth)>=3&&o.roofShell!==false){
      const sh=roofShell(p,pieceR(p),o.roofCell||2.2);
      if(sh&&sh.length)for(const q of sh){np.push(q);roles.push('struct')}else{np.push(p);roles.push(r)}}
    else{np.push(p);roles.push(r)}}
  pcs=sim.pcs=np;
  const rawColour=pcs.map(p=>p.colour);sim.rawColour=rawColour;
  const kindOf=p=>p.kind==='wall'||p.kind==='slab'||p.kind==='roof'||p.kind==='col'?p.kind:p.kind==='rubble'||p.kind==='rebar'?p.kind:'def';
  // 2. one body per structural or loose piece; the frame of the body is the frame of its main piece
  const mk=(pi,extra)=>{const p=pcs[pi],R=pieceR(p),H=p.height,pos=add([p.x,p.y,p.z],mv(R,[0,0,H/2])),kd=extra&&extra.kind||kindOf(p);
    const b={id:nid++,shape:p.shape==='ball'?'ball':'box',h:[p.len/2,p.depth/2,H/2],r:p.len/2,pos,q:R2q(R),R,v:[0,0,0],w:[0,0,0],static:true,asleep:false,sleep:0,kind:kd,dens:(extra&&extra.dens)||DENS[kd]||DENS.def,
      nb:[],kids:[{pi,Rr:[1,0,0,0,1,0,0,0,1],cr:[0,0,-H/2]}],mp:pi,tool:!!(extra&&extra.tool),imp:0,tier:0,comp:0,decor:false};
    if(p.rf){b.rf=p.rf;b.fixedMass=p.rf.m;const w=mv(R,[p.rf.n[0],p.rf.n[2],p.rf.n[1]]),hl=Math.hypot(w[0],w[1]);b.rfu=hl>.15&&p.rf.n[1]>.3?[-w[0]/hl,-w[1]/hl]:null}
    if(p.shape!=='box'||p.mesh)b.hull=hullOf(p);
    b.wall=!extra&&!p.mesh&&p.shape==='box'&&(p.kind==='wall'||p.kind==='')&&p.height>=.5&&Math.min(p.len,p.depth)<=.75&&Math.max(p.len,p.depth)>=.5&&p.len*p.depth*p.height>.2;
    refit(b);bodies.push(b);byPiece[pi]=b;return b};
  const byPiece=sim.byPiece=[];
  function refit(b){const V=b.shape==='ball'?Math.PI*4/3*b.r**3:8*b.h[0]*b.h[1]*b.h[2];b.m=Math.max(5,b.dens*V*(b.kids.length>1?1.1:1));
    if(b.fixedMass)b.m=b.fixedMass;
    if(b.shape==='ball')b.ib=[1/(.4*b.m*b.r*b.r),1/(.4*b.m*b.r*b.r),1/(.4*b.m*b.r*b.r)];
    else{const[x,y,z]=[2*b.h[0],2*b.h[1],2*b.h[2]];b.ib=[12/(b.m*(y*y+z*z)),12/(b.m*(x*x+z*z)),12/(b.m*(x*x+y*y))]}
    b.small=b.m<150&&b.kind!=='tool';b.im=1/b.m;b.brk=Math.min(b.m,4000)*(BREAK[b.kind]||BREAK.def);b.hpMax=b.brk*2.6;if(b.dmg===undefined)b.dmg=0;
    b.cap=b.m*(CAPF[b.kind]||CAPF.def)*(b.kind==='rubble'||b.kind==='rebar'?0:1);setW(b)}
  function setW(b){const R=b.R,d=b.ib;if(b.sub){const M=b.ibM;b.axs=[[R[0],R[3],R[6]],[R[1],R[4],R[7]],[R[2],R[5],R[8]]];b.iw=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++){let t=0;for(let k=0;k<3;k++)for(let l=0;l<3;l++)t+=R[i*3+k]*M[k*3+l]*R[j*3+l];b.iw[i*3+j]=t}
    b.rad=b.rad0;b.sv=b.sub.map(q=>{const Rc=mm(R,q.Rr);return{shape:'box',R:Rc,axs:[[Rc[0],Rc[3],Rc[6]],[Rc[1],Rc[4],Rc[7]],[Rc[2],Rc[5],Rc[8]]],pos:add(b.pos,mv(R,q.cr)),h:q.h,rad:q.rad,hull:q.hull}});
    const g=new Map();b.sv.forEach((q,i)=>{const R=q.R,h=q.h,e=[0,1,2].map(k=>Math.abs(R[k*3])*h[0]+Math.abs(R[k*3+1])*h[1]+Math.abs(R[k*3+2])*h[2]);q.bb=[q.pos[0]-e[0],q.pos[1]-e[1],q.pos[2]-e[2],q.pos[0]+e[0],q.pos[1]+e[1],q.pos[2]+e[2]];
      for(let x=Math.floor(q.bb[0]/2);x<=Math.floor(q.bb[3]/2);x++)for(let y=Math.floor(q.bb[1]/2);y<=Math.floor(q.bb[4]/2);y++)for(let z=Math.floor(q.bb[2]/2);z<=Math.floor(q.bb[5]/2);z++){const k=(x+512)*1048576+(y+512)*1024+(z+512);let l=g.get(k);if(!l)g.set(k,l=[]);l.push(i)}});b.sg=g;return}
  b.rad=b.shape==='ball'?b.r:Math.hypot(b.h[0],b.h[1],b.h[2]);b.axs=[[R[0],R[3],R[6]],[R[1],R[4],R[7]],[R[2],R[5],R[8]]];b.iw=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)b.iw[i*3+j]=R[i*3]*d[0]*R[j*3]+R[i*3+1]*d[1]*R[j*3+1]+R[i*3+2]*d[2]*R[j*3+2]}
  function aabb(b){if(b.sv){const o=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const q of b.sv){for(let i=0;i<3;i++){if(q.bb[i]<o[i])o[i]=q.bb[i];if(q.bb[i+3]>o[i+3])o[i+3]=q.bb[i+3]}}return o}
  if(b.shape==='ball'){const r=b.r;return[b.pos[0]-r,b.pos[1]-r,b.pos[2]-r,b.pos[0]+r,b.pos[1]+r,b.pos[2]+r]}
    const R=b.R,h=b.h,P=b.pos,h0=h[0],h1=h[1],h2=h[2],e0=Math.abs(R[0])*h0+Math.abs(R[1])*h1+Math.abs(R[2])*h2,e1=Math.abs(R[3])*h0+Math.abs(R[4])*h1+Math.abs(R[5])*h2,e2=Math.abs(R[6])*h0+Math.abs(R[7])*h1+Math.abs(R[8])*h2;return[P[0]-e0,P[1]-e1,P[2]-e2,P[0]+e0,P[1]+e1,P[2]+e2]}
  pcs.forEach((p,i)=>{if(roles[i]==='struct'||roles[i]==='loose')mk(i)});
  const mains=bodies.filter(b=>!b.tool);
  // 3. everything else (frames, trim, glass, stairs, balconies) rides on the nearest structural part
  const CS=3,BIGC=24,key=(x,y,z)=>(x+512)*1048576+(y+512)*1024+(z+512);
  const grid=new Map(),cells=(a,f)=>{for(let x=Math.floor(a[0]/CS);x<=Math.floor(a[3]/CS);x++)for(let y=Math.floor(a[1]/CS);y<=Math.floor(a[4]/CS);y++)for(let z=Math.floor(a[2]/CS);z<=Math.floor(a[5]/CS);z++)f(key(x,y,z))};
  for(const b of mains){b.bb=aabb(b);if(b.kind==='rubble'||b.kind==='rebar')continue;cells(b.bb,k=>{let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(b)})}
  const gap=(bb,p)=>Math.hypot(Math.max(bb[0]-p[0],0,p[0]-bb[3]),Math.max(bb[1]-p[1],0,p[1]-bb[4]),Math.max(bb[2]-p[2],0,p[2]-bb[5]));
  pcs.forEach((p,i)=>{if(roles[i]!=='detail')return;const c=[p.x,p.y,p.z+p.height/2];let best=null,bd=p.z>.3?3:1.0;   // raised details (parapet caps, roof ornaments) ride on the nearest part even if it is a step away, so they never hang in the air
    const k0=[Math.floor(c[0]/CS),Math.floor(c[1]/CS),Math.floor(c[2]/CS)];
    for(let x=k0[0]-1;x<=k0[0]+1;x++)for(let y=k0[1]-1;y<=k0[1]+1;y++)for(let z=k0[2]-1;z<=k0[2]+1;z++){const l=grid.get(key(x,y,z));if(!l)continue;for(const b of l){const d=gap(b.bb,c);if(d<bd||(d===bd&&best&&b.m>best.m)){bd=d;best=b}}}
    if(best){const Rp=pieceR(p),Rr=mm([best.R[0],best.R[3],best.R[6],best.R[1],best.R[4],best.R[7],best.R[2],best.R[5],best.R[8]],Rp),cr=mtv(best.R,sub([p.x,p.y,p.z],best.pos));best.kids.push({pi:i,Rr,cr});byPiece[i]=best}
    else{const b=mk(i,{kind:'def'});b.decor=true;b.bb=aabb(b);cells(b.bb,k=>{let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(b)})}});
  for(const b of bodies)refit(b);
  // loose rubble starts free; the building starts welded in place
  for(const b of bodies)if(b.kind==='rubble'||b.kind==='rebar'){b.static=false;b.asleep=true}   // loose rubble lies where it is until something disturbs it
  for(const b of bodies)b.bb=aabb(b);
  // 4. welds between touching parts
  const struct=bodies.filter(b=>b.static),sg=new Map();
  for(const b of struct)cells(b.bb,k=>{let l=sg.get(k);if(!l)sg.set(k,l=[]);l.push(b)});
  const seen=new Set();
  for(const [k,l] of sg)for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],c=l[j],pk=a.id<c.id?a.id*100000+c.id:c.id*100000+a.id;if(seen.has(pk))continue;seen.add(pk);
    const ox=Math.min(a.bb[3],c.bb[3])-Math.max(a.bb[0],c.bb[0]),oy=Math.min(a.bb[4],c.bb[4])-Math.max(a.bb[1],c.bb[1]),oz=Math.min(a.bb[5],c.bb[5])-Math.max(a.bb[2],c.bb[2]);
    if(ox<-.07||oy<-.07||oz<-.07)continue;const big=(ox>.1)+(oy>.1)+(oz>.1);if(big<2)continue;a.nb.push(c);c.nb.push(a)}
  // 5. storeys and the stress calculation
  const stor=o.storey;
  for(const b of struct)b.tier=Math.max(0,Math.floor((b.bb[2]+.2)/stor));
  const comps=()=>{let c=0;for(const b of struct)b.comp=-1;const list=[];
    for(const b of struct){if(!b.static||b.comp>=0)continue;const q=[b],mem=[];b.comp=c;while(q.length){const x=q.pop();mem.push(x);for(const n of x.nb)if(n.static&&n.comp<0){n.comp=c;q.push(n)}}list.push(mem);c++}return list};
  const stressOf=(mem)=>{const T=new Map();for(const b of mem){let t=T.get(b.tier);if(!t)T.set(b.tier,t={tier:b.tier,mass:0,cap:0,n:0});t.mass+=b.m;t.cap+=b.carry===false?0:b.cap;t.n++}
    const ts=[...T.values()].sort((a,b)=>a.tier-b.tier);let above=0;for(let i=ts.length-1;i>=0;i--){ts[i].load=above+ts[i].mass*.5;above+=ts[i].mass}
    for(const t of ts)t.ratio=t.load>0?t.cap*sim.capScale/t.load:Infinity;return ts};
  // does a part actually stand on something? Parts that no longer have support under them carry nothing.
  const ovl=(a,b)=>Math.min(a.bb[3],b.bb[3])-Math.max(a.bb[0],b.bb[0])>.1&&Math.min(a.bb[4],b.bb[4])-Math.max(a.bb[1],b.bb[1])>.1;   // overlap in plan
  const holds=(n,b,tol)=>n.static&&n.carry!==false&&ovl(n,b)&&n.bb[5]<=b.bb[2]+tol&&n.bb[5]>=b.bb[2]-tol&&n.bb[2]<b.bb[2]-.3;      // n really stands under b
  const updateCarry=()=>{const hor=struct.filter(b=>b.static&&(b.kind==='slab'||b.kind==='roof')),sup=new Map(),qq=[];
    const direct=b=>b.bb[2]<.3||b.nb.some(n=>(n.kind==='wall'||n.kind==='col')&&!n.rf&&holds(n,b,.45))||(b.rf&&b.nb.some(n=>n.kind==='slab'&&holds(n,b,.45)));
    for(const b of hor)if(!b.rf&&direct(b)){sup.set(b,0);qq.push(b)}
    while(qq.length){const x=qq.shift(),d=sup.get(x);if(d>=2)continue;for(const n of x.nb)if(n.static&&(n.kind==='slab'||n.kind==='roof')&&!n.rf&&!sup.has(n)){sup.set(n,d+1);qq.push(n)}}
    {// a roof is carried by the walls under its eaves: panels hold on up the slope (and over the ridge) for three panels, but only one panel sideways
      const rs=hor.filter(b=>b.rf),cost=new Map(),pq=[];for(const b of rs)if(direct(b)){cost.set(b,0);pq.push(b)}
      const along=(a,c)=>{const dx=c.pos[0]-a.pos[0],dy=c.pos[1]-a.pos[1];for(const q of[a,c])if(q.rfu&&Math.abs(dx*q.rfu[0]+dy*q.rfu[1])>=Math.abs(dx*q.rfu[1]-dy*q.rfu[0]))return true;return !a.rfu&&!c.rfu};
      while(pq.length){const x=pq.shift(),cx=cost.get(x);for(const n of x.nb){if(!n.static||!n.rf||n.kind!=='roof')continue;const nc=cx+(along(x,n)?1:2);if(nc<=3&&(!cost.has(n)||cost.get(n)>nc)){cost.set(n,nc);pq.push(n)}}}
      for(const [b,c] of cost)sup.set(b,c)}
    for(const b of hor)if(b.gf&&!sup.has(b)){sup.set(b,0);qq.push(b)}
    while(qq.length){const x=qq.shift(),d=sup.get(x);if(d>=2)continue;for(const n of x.nb)if(n.static&&(n.kind==='slab'||n.kind==='roof')&&!sup.has(n)){sup.set(n,d+1);qq.push(n)}}
    for(const b of struct){if(!b.static)continue;if(b.gf||b.fine){b.carry=true;continue}if(b.kind==='slab'||b.kind==='roof')b.carry=sup.has(b);
      else b.carry=b.bb[2]<.3||b.nb.some(n=>holds(n,b,.35))}
    // a wall piece with nothing under it (a lintel over a door, wall above a gap) hangs from the pieces beside it, for two pieces at most
    {const dep=new Map(),hq=[];for(const b of struct){b.held=false;if(b.static&&b.carry!==false&&(b.kind==='wall'||b.kind==='col')&&!b.rf){dep.set(b,0);hq.push(b)}}
     while(hq.length){const x=hq.shift(),d=dep.get(x);if(d>=2)continue;for(const n of x.nb){if(!n.static||dep.has(n)||!(n.kind==='wall'||n.kind==='col')||n.rf)continue;if(n.bb[2]>=x.bb[5]-.1||n.bb[5]<=x.bb[2]+.1)continue;dep.set(n,d+1);hq.push(n)}}
     for(const b of struct)if(b.static&&b.carry===false&&dep.has(b))b.held=true}
    return{hor,sup}};
  updateCarry();
  {// anything that is already unsupported when the physics starts (a building you cut in half, say) stays up until it is damaged
    const rt=struct.filter(b=>b.bb[2]<.2),seen0=new Set(rt),q0=[...rt];while(q0.length){const x=q0.pop();for(const n of x.nb)if(!seen0.has(n)){seen0.add(n);q0.push(n)}}
    for(const b of struct)if(!seen0.has(b)){b.gf=true;b.gfr=true}
    const r=updateCarry();for(const b of r.hor)if(!r.sup.has(b))b.gf=true;for(const b of struct)if(b.static&&b.carry===false&&!b.held)b.gf=true;updateCarry()
    // what an unwelded part leaned on at the start: once that is gone it falls too (a parapet cap, a roof detail)
    for(const b of struct)b.nb0=b.nb.length;
    for(const b of struct)if(!b.nb.length)b.touch0=struct.some(a=>a!==b&&Math.min(a.bb[3],b.bb[3])-Math.max(a.bb[0],b.bb[0])>-.25&&Math.min(a.bb[4],b.bb[4])-Math.max(a.bb[1],b.bb[1])>-.25&&Math.min(a.bb[5],b.bb[5])-Math.max(a.bb[2],b.bb[2])>-.25)}
  // a part of the building that sticks out too far past anything holding it up breaks off where the reach is longest
  const REACH=2.6;
  const overhangs=()=>{const st=struct.filter(b=>b.static&&!b.tool&&!b.gf&&!b.oh&&!b.decor&&!b.rf&&b.bb[2]>=.5),base=struct.filter(b=>b.static&&!b.decor),F=new Set();
    for(const b of st){let best=1e9;const x0=b.bb[0],y0=b.bb[1],x1=b.bb[3],y1=b.bb[4],zb=b.bb[2]+.6;
      for(const a of base){if(a===b||a.bb[5]>zb||a.bb[5]<b.bb[2]-1.2||a.carry===false)continue;const dx=Math.max(a.bb[0]-x1,x0-a.bb[3],0),dy=Math.max(a.bb[1]-y1,y0-a.bb[4],0),g=dx*dx+dy*dy;if(g<best){best=g;if(g<=REACH*REACH)break}}
      if(best>REACH*REACH)F.add(b)}
    // spread only to what sits ON a failing part and has nothing else under it (never sideways along a roof or floor)
    const q=[...F];while(q.length){const x=q.pop();for(const n of x.nb){if(!n.static||n.gf||F.has(n)||n.bb[2]<x.bb[5]-.3||n.bb[2]<x.bb[2]+.1)continue;
      if(n.nb.some(m=>m.static&&!F.has(m)&&m.bb[5]<=n.bb[2]+.3&&m.bb[2]<n.bb[2]-.05))continue;F.add(n);q.push(n)}}
    return[...F]};
  for(const b of overhangs())b.oh=true;
  sim.capScale=1;
  {let min=Infinity;for(const mem of comps()){for(const t of stressOf(mem))if(t.load>0&&t.ratio<min)min=t.ratio}
   sim.baseMin=min;sim.capScale=min<Infinity&&min>0?o.sf/min:1}
  sim.setSF=v=>{if(sim.baseMin<Infinity&&sim.baseMin>0)sim.capScale=v/sim.baseMin;sim.dirty=true};
  sim.stress=()=>{const out=[];for(const mem of comps()){const ts=stressOf(mem);out.push({n:mem.length,tiers:ts});
      if(sim.tint)for(const t of ts)for(const b of mem)if(b.tier===t.tier)tintBody(b,t.ratio)}return out};
  const tintBody=(b,r)=>{const col=r>3?'#4caf50':r>2?'#9ccc3b':r>1.4?'#ffc107':r>1?'#ff7a1a':'#e53935';for(const k of b.kids)pcs[k.pi].colour=col;for(const k of b.kids)sim.moved.add(k.pi)};
  sim.setTint=on=>{sim.tint=on;if(!on){pcs.forEach((p,i)=>{if(rawColour[i]!==undefined)p.colour=rawColour[i];sim.moved.add(i)})}else sim.stress()};
  // 6. losing parts: weld removal, falling when cut off, and storey failure
  const hexMix=(a,t)=>{const c=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16));return'#'+c.map(v=>Math.round(v*(1-t)+28*t).toString(16).padStart(2,'0')).join('')};
  const mix2=(a,c,t)=>{const A=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)),C=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));return'#'+A.map((v,i)=>Math.round(v*(1-t)+C[i]*t).toString(16).padStart(2,'0')).join('')};
  // walls are layered: plaster first, then brick (hits add up), then the stud frame if there is one
  const LAYER={plaster:.12,brick:.88,stud:.35};
  const dmgIn=(b,a)=>{if(!b.wall){b.dmg+=a;return}
    const P=b.hpMax*LAYER.plaster,K=b.hpMax*LAYER.brick;if(a>b.hpMax*.015)b.hits=(b.hits||0)+1;const mult=1+Math.min(3,Math.max(0,(b.hits||1)-1)*.4);
    const eff=b.dmg<P?a:b.dmg<P+K?a*.55*mult*(o.studs?.8:1):a*.7*mult;
    b.dmg=o.studs&&!b.frame&&b.dmg+eff>=b.hpMax&&a<b.hpMax*1.2?b.hpMax:b.dmg+eff};
  const frameUp=b=>{b.frame=true;const mp=pcs[b.mp];if(!mp)return;const long=b.h[0]>=b.h[1],L=(long?b.h[0]:b.h[1])*2,H=b.h[2]*2,T=(long?b.h[1]:b.h[0])*2,n=Math.max(2,Math.floor(L/.4)+1),step=L/(n-1),I=[1,0,0,0,1,0,0,0,1],hold=[];
    mp.hide=true;sim.moved.add(b.mp);
    for(let i=0;i<n;i++){const off=-L/2+i*step,pc={shape:'box',x:0,y:0,z:0,len:long?.05:Math.min(.1,T*.8),depth:long?Math.min(.1,T*.8):.05,height:Math.max(.2,H-.12),yaw:0,pitch:0,roll:0,colour:'#b58a58',collide:false,kind:'stud'};
      pcs.push(pc);rawColour.push(pc.colour);const pi=pcs.length-1;b.kids.push({pi,Rr:I,cr:long?[off,0,-H/2+.06]:[0,off,-H/2+.06]});byPiece[pi]=b;sim.moved.add(pi)}
    const hp=b.hpMax,bk=b.brk;b.fixedMass=Math.max(8,b.m*.15);refit(b);b.hpMax=hp;b.brk=bk;b.cap*=.35;sim.dirty=true;sync(b)};
  // brick walls: once the plaster is gone the part is rebuilt from courses of bricks (running bond) so it breaks and crumbles along them
  const BRICKS=['#9b5a47','#a8644e','#8a4e3f','#b0705a','#94583f'];
  const weldOK=(a,c)=>{const ox=Math.min(a.bb[3],c.bb[3])-Math.max(a.bb[0],c.bb[0]),oy=Math.min(a.bb[4],c.bb[4])-Math.max(a.bb[1],c.bb[1]),oz=Math.min(a.bb[5],c.bb[5])-Math.max(a.bb[2],c.bb[2]);
    return !(ox<-.07||oy<-.07||oz<-.07)&&((ox>.1)+(oy>.1)+(oz>.1))>=2};
  const brickify0=b=>{if(b.brick||b.frame||b.gone||!b.static||!b.wall)return[];const mp=pcs[b.mp];if(!mp||mp.hide)return[];
    const long=b.h[0]>=b.h[1],L=(long?b.h[0]:b.h[1])*2,T=(long?b.h[1]:b.h[0])*2,H=b.h[2]*2,coarse=!o.fine&&bodies.length>o.maxBodies*.55,nc=Math.max(2,Math.round(H/(o.fine?.15:coarse?.9:.4))),cH=H/nc,I=[1,0,0,0,1,0,0,0,1],plaster=rawColour[b.mp];
    const segs=[];for(let r=0;r<nc;r++){let x=-L/2,first=true;while(x<L/2-.02){let w=o.fine?.22+Math.random()*.18:coarse?.9+Math.random()*.4:.55+Math.random()*.3;if(first&&r%2)w*=.5;first=false;if(x+w>L/2-(o.fine?.08:.15))w=L/2-x;segs.push([x+w/2,w,r]);x+=w}}
    const oldKids=b.kids,oldNb=b.nb.slice(),made=[],oldMp={...mp};
    segs.forEach(([cx,w,r],i)=>{const loc=long?[cx,0,-H/2+(r+.5)*cH]:[0,cx,-H/2+(r+.5)*cH];
      const solidMat=oldMp.mat==='solid'&&plaster&&plaster[0]==='#',bk=solidMat?mix2(plaster,Math.random()<.5?'#000000':'#ffffff',.06+Math.random()*.14):BRICKS[Math.floor(Math.random()*BRICKS.length)],col=solidMat?bk:o.fine&&plaster&&plaster[0]==='#'?plaster:Math.random()<.3&&plaster&&plaster[0]==='#'?plaster:bk,pc={...oldMp,len:long?w:T,depth:long?T:w,height:cH,colour:col,rot:b.R.slice(),yaw:0,pitch:0,roll:0};
      let pi;if(i===0){pi=b.mp;Object.assign(mp,pc)}else{pcs.push(pc);rawColour.push(col);pi=pcs.length-1}rawColour[pi]=col;
      const nb={...b,id:nid++,h:[(long?w:T)/2,(long?T:w)/2,cH/2],kids:[{pi,Rr:I,cr:[0,0,-cH/2]}],nb:[],v:[0,0,0],w:[0,0,0],q:b.q.slice(),R:b.R.slice(),pos:add(b.pos,mv(b.R,loc)),static:true,asleep:false,sleep:0,dmg:0,hits:0,shd:0,wall:false,brick:true,gf:false,pend:false,inC:null,fq:false,mp:pi,cl:loc,fixedMass:undefined,stp:0};
      refit(nb);if(o.fine){nb.hpMax=1500;nb.brk=Math.max(nb.brk,300);nb.fine=true;nb.bk=bk;nb.pl=plaster}else{nb.hpMax*=5;nb.brk*=2}nb.bb=aabb(nb);bodies.push(nb);struct.push(nb);putS(nb);byPiece[pi]=nb;made.push(nb);sim.moved.add(pi)});
    for(const k of oldKids){if(k.pi===b.mp)continue;let best=made[0],bd=1e9;for(const m of made){const d=len(sub(k.cr,m.cl));if(d<bd){bd=d;best=m}}best.kids.push({pi:k.pi,Rr:k.Rr,cr:sub(k.cr,best.cl)});byPiece[k.pi]=best}
    for(let i=0;i<made.length;i++)for(let j=i+1;j<made.length;j++)if(weldOK(made[i],made[j])){made[i].nb.push(made[j]);made[j].nb.push(made[i])}
    for(const n of oldNb){const i=n.nb.indexOf(b);if(i>=0)n.nb.splice(i,1);for(const m of made)if(weldOK(m,n)){m.nb.push(n);n.nb.push(m)}}
    b.nb=[];b.gone=true;b.static=false;sim.dirty=false;for(const m of made)sync(m);return made};
  sim.setBrick=v=>{o.brick=v};
  // a wall part that lets go falls as a crumble of bricks, not as one big slab
  // torn plaster: a wall that breaks leaves sheets of its plaster hanging from the wall above
  const flaps=(b,nbs)=>{if((sim.rebarN||0)>o.maxRebar||Math.random()<.5)return;const raw=rawColour[b.mp];if(!raw||raw[0]!=='#'||raw.length!==7)return;
    const up=nbs.find(n=>n.static&&(n.wall||n.kind==='slab')&&!n.tool&&n.bb[2]>=b.bb[5]-.4&&Math.min(n.bb[3],b.bb[3])-Math.max(n.bb[0],b.bb[0])>-.05&&Math.min(n.bb[4],b.bb[4])-Math.max(n.bb[1],b.bb[1])>-.05);if(!up)return;
    const tx=b.bb[3]-b.bb[0]<b.bb[4]-b.bb[1],k=1+(Math.random()<.5?1:0);
    for(let i=0;i<k;i++){const sg=Math.random()<.5?1:-1,L=.3+Math.random()*.5,wp=[b.pos[0]+(tx?0:(Math.random()-.5)*(b.bb[3]-b.bb[0])*.8),b.pos[1]+(tx?(Math.random()-.5)*(b.bb[4]-b.bb[1])*.8:0),up.bb[2]],zd=[tx?sg*.3:0,tx?0:sg*.3,-1];
      rod(up,wp,zd,L,mix2(raw,'#ffffff',.08+Math.random()*.12),.02,.35+Math.random()*.4)}
    sync(up)};
  const brickify=b=>{const nb0=b.nb.slice(),out=brickify0(b);if(out.length)flaps(b,nb0);return out};
  const crumble=b=>{if(!(b.wall&&o.brick&&!o.studs&&b.static&&bodies.length+(bodies.length>o.maxBodies*.55?12:30)<o.maxBodies))return[];return brickify(b)};
  const wallBreak=b=>{if(!b.wall||!o.studs)return b.dmg>=b.hpMax;if(!b.frame&&b.dmg>=b.hpMax)frameUp(b);return !!b.frame&&b.dmg>=b.hpMax*(1+LAYER.stud)};
  sim.setStuds=v=>{o.studs=v};sim.toolLife=5;sim.setLife=v=>{sim.toolLife=v};
  const shade=b=>{if(sim.tint||b.tool)return;
    if(b.fine){const t=Math.min(1,b.dmg/b.hpMax*3),c=b.dmg>0?mix2(b.bk,'#4b3d37',Math.min(.5,b.dmg/b.hpMax)):b.pl;if(c&&b.shd!==c){b.shd=c;pcs[b.mp].colour=c;sim.moved.add(b.mp)}return}
    if(b.wall){const P=b.hpMax*LAYER.plaster,K=b.hpMax*LAYER.brick,fp=Math.min(1,b.dmg/P),fb=Math.max(0,Math.min(1,(b.dmg-P)/K)),f=fp*.5+fb*.5;if(Math.abs(f-(b.shd||0))<.03)return;b.shd=f;
      const raw=rawColour[b.mp];if(raw&&raw[0]==='#'&&raw.length===7&&!b.frame){pcs[b.mp].colour=mix2(mix2(raw,'#94604c',fp*.9),'#4b3d37',fb*.55);sim.moved.add(b.mp)}return}
const f=Math.min(.55,b.dmg/b.hpMax*.55);if(Math.abs(f-(b.shd||0))<.04)return;b.shd=f;for(const k of b.kids){const raw=rawColour[k.pi];if(raw&&raw[0]==='#'&&raw.length===7){pcs[k.pi].colour=hexMix(raw,f);sim.moved.add(k.pi)}}};
  // concrete that breaks shows its reinforcement: rusty bars stick out of both sides of the broken face, some tied together
  const concrete=x=>!x.brick&&!x.frame&&!x.tool&&(x.kind==='slab'||x.kind==='col'||(x.wall&&x.kind!=='rubble'));
  const timber=x=>!x.brick&&!x.frame&&!x.tool&&x.kind==='roof'&&!x.decor;
  const rod=(body,wp,zd,length,col,th,wd)=>{const l=len(zd),z=[zd[0]/l,zd[1]/l,zd[2]/l],a=Math.abs(z[2])<.9?[0,0,1]:[1,0,0],u0=cross(a,z),ul=len(u0),u=[u0[0]/ul,u0[1]/ul,u0[2]/ul],y=cross(z,u),Rw=[u[0],y[0],z[0],u[1],y[1],z[1],u[2],y[2],z[2]],B=body.R,Bt=[B[0],B[3],B[6],B[1],B[4],B[7],B[2],B[5],B[8]];
    const pc={shape:'box',x:0,y:0,z:0,len:wd||th||.035,depth:th||.035,height:length,yaw:0,pitch:0,roll:0,colour:col,collide:false,kind:'rebar',rot:Rw.slice()};
    pcs.push(pc);rawColour.push(col);const pi=pcs.length-1;body.kids.push({pi,Rr:mm(Bt,Rw),cr:mtv(B,sub(wp,body.pos))});byPiece[pi]=body;sim.moved.add(pi);sim.rebarN=(sim.rebarN||0)+1};
  const addRebar=b=>{if(!o.rebar||(sim.rebarN||0)>o.maxRebar||!(concrete(b)||timber(b)))return;const tm=timber(b),TH=tm?.075:0;
    const faces=[];for(const n of b.nb){if(!n.static||!(tm?timber(n):concrete(n)))continue;
      const ov=[0,1,2].map(i=>Math.min(b.bb[i+3],n.bb[i+3])-Math.max(b.bb[i],n.bb[i])),a=ov.indexOf(Math.min(...ov)),p=[0,1,2].filter(i=>i!==a);if(ov[p[0]]<.12||ov[p[1]]<.12)continue;
      faces.push({n,a,p,area:ov[p[0]]*ov[p[1]],lo:[Math.max(b.bb[p[0]],n.bb[p[0]]),Math.max(b.bb[p[1]],n.bb[p[1]])],hi:[Math.min(b.bb[p[0]+3],n.bb[p[0]+3]),Math.min(b.bb[p[1]+3],n.bb[p[1]+3])],sg:n.pos[a]>b.pos[a]?1:-1,pl:(n.pos[a]>b.pos[a]?(b.bb[a+3]+n.bb[a])/2:(b.bb[a]+n.bb[a+3])/2)})}
    faces.sort((x,y)=>y.area-x.area);const RUST=tm?['#9a7448','#8a6a47','#a88458','#7a5c3a']:['#6e4a37','#5f4636','#7a5238','#4f4038'];
    for(const f of faces.slice(0,3)){const ax=[0,0,0];ax[f.a]=f.sg;const toB=ax.map(v=>-v),toN=ax,w0=f.hi[0]-f.lo[0],w1=f.hi[1]-f.lo[1],n0=Math.max(1,Math.floor(w0/.3)),n1=Math.max(1,Math.floor(w1/.3)),cand=[];
      for(let i=0;i<n0;i++)for(let j=0;j<n1;j++)cand.push([f.lo[0]+(i+.5+(Math.random()-.5)*.4)*w0/n0,f.lo[1]+(j+.5+(Math.random()-.5)*.4)*w1/n1]);
      cand.sort(()=>Math.random()-.5);const L=(.3+Math.random()*.55)*(tm?1.5:1);
      for(const c of cand.slice(0,8)){const wp=[0,0,0];wp[f.a]=f.pl;wp[f.p[0]]=c[0];wp[f.p[1]]=c[1];const col=RUST[Math.floor(Math.random()*RUST.length)];
        rod(f.n,wp,toB,L,col,TH);rod(b,wp,toN,L*.8,col,TH)}
      if(Math.random()<.5){const lg=w0>=w1?0:1,dir=[0,0,0];dir[f.p[lg]]=1;const span=(lg?w1:w0)*.85,mid=[0,0,0];mid[f.a]=f.pl-f.sg*L*.85;mid[f.p[0]]=(f.lo[0]+f.hi[0])/2;mid[f.p[1]]=(f.lo[1]+f.hi[1])/2;mid[f.p[lg]]-=span/2;rod(f.n,mid,dir,span,RUST[0],TH)}}
    sync(b);for(const f of faces.slice(0,3))sync(f.n)};
  sim.setRebar=v=>{o.rebar=v};
  const free=(b,v)=>{if(!b.static)return;if(!b.inC)sim.hitPt=b.pos.slice();b.pend=false;addRebar(b);b.static=false;b.asleep=false;b.sleep=0;b.rt=sim.t;for(const n of b.nb){const i=n.nb.indexOf(b);if(i>=0)n.nb.splice(i,1)}b.nb=[];if(v){b.v=v.slice()}wakeNear(b);sim.dirty=true;
    // a roof cut into shell panels comes down panel by panel and breaks where it lands; only an old one-piece roof splits as it goes
    if(b.kind==='roof'&&!b.rf&&!b.decor&&!b.sub&&b.m>300)frag(b,1,null)};
  const wakeNear=b=>{for(const c of bodies)if(c!==b&&c.asleep&&!c.static&&c.bb&&Math.abs(c.pos[0]-b.pos[0])<3&&Math.abs(c.pos[1]-b.pos[1])<3&&Math.abs(c.pos[2]-b.pos[2])<3){c.asleep=false;c.sleep=0}
    for(const c of bodies)if(c.sub&&c.asleep&&len(sub(c.pos,b.pos))<c.rad+3){c.asleep=false;c.sleep=0}};
  const settleStress=()=>{sim.dirty=false;
    // a part that hung on its neighbours from the start (an eave, a cut-off floor) stops being special once one of them has gone
    for(const b of struct)if(b.gf&&!b.gfr&&b.static&&b.nb.length<b.nb0)b.gf=false;
    // cut off from the ground?
    const roots=struct.filter(b=>b.static&&(b.bb[2]<.2||b.gfr));for(const b of struct)b.seen=false;const q=[];for(const b of roots){b.seen=true;q.push(b)}
    while(q.length){const x=q.pop();for(const n of x.nb)if(n.static&&!n.seen){n.seen=true;q.push(n)}}
    const fall=struct.filter(b=>b.static&&!b.seen&&!b.pend);const why=sim.why;if(why)for(const b of fall)why.set(b,'cut off');
    // storeys that can no longer carry what is above
    const {hor,sup}=updateCarry();const list=comps(),fail=[],crush=[];
    for(const mem of list){const ts=stressOf(mem);for(const t of ts){if(t.load>0&&t.ratio<1){for(const b of mem)if(b.static&&!b.pend){if(b.tier===t.tier)crush.push(b);else if(b.tier>t.tier)fail.push(b);if(why)why.set(b,'storey '+t.tier+' overloaded')}break}}}
    // floors and roofs need something under them: a wall or column below, or a neighbouring plate that does (cantilever of two parts)
    const hang=hor.filter(b=>!sup.has(b)&&!b.pend);for(const b of hang)fail.push(b);if(why)for(const b of hang)why.set(b,'floor unsupported');
    for(const b of overhangs())if(!b.pend){fail.push(b);if(why)why.set(b,'overhang')}
    // a wall or column whose support is gone and that nothing beside it holds up comes down
    for(const b of struct)if(b.static&&!b.pend&&!b.gone&&!b.tool&&!b.decor&&!b.gf&&b.carry===false&&!b.held&&(b.kind==='wall'||b.kind==='col')){fail.push(b);if(why)why.set(b,'wall without support')}
    // loose parts that were never welded to anything (chimneys, roof sections, balcony details) hang on whatever touches them
    for(const b of struct){if(!b.static||b.pend||b.nb.length||b.tool||b.gone)continue;
      // on the ground, or hanging there since the start and never hit: it stays (a blast elsewhere must not drop it)
      if(b.bb[2]<.3||(b.gf&&!b.touch0&&!(b.dmg>0)))continue;let ok=false;
      for(const a of struct){if(a===b||!a.static||a.pend||a.gone||(!a.nb.length&&a.bb[2]>=.3))continue;if(Math.min(a.bb[3],b.bb[3])-Math.max(a.bb[0],b.bb[0])>-.25&&Math.min(a.bb[4],b.bb[4])-Math.max(a.bb[1],b.bb[1])>-.25&&Math.min(a.bb[5],b.bb[5])-Math.max(a.bb[2],b.bb[2])>-.25){ok=true;break}}
      if(!ok){fail.push(b);if(why)why.set(b,'loose')}}
    const solid=[...new Set([...fall,...fail])],cr=[...new Set(crush)].filter(b=>!solid.includes(b));if(!solid.length&&!cr.length){if(sim.tint)sim.stress();return}
    const t0=sim.t+(fail.length||cr.length?.35+Math.random()*.25:.05);for(const b of solid)b.pend=true;for(const b of cr)b.pend=true;
    if(solid.length<=8)sim.pend.push({t:t0,solid});
    else{// a collapse spreads: it starts where the damage is, runs outwards across each floor, and the floors above follow a moment after the ones below
      const hp=sim.hitPt||solid.reduce((s,b)=>add(s,mul(b.pos,1/solid.length)),[0,0,0]),ds=solid.map(b=>Math.hypot(b.pos[0]-hp[0],b.pos[1]-hp[1])),dm=ds.reduce((m,v)=>v>m?v:m,1),t1=solid.reduce((m,b)=>Math.min(m,b.tier||0),Infinity),bins=new Map();
      solid.forEach((b,i)=>{const dl=((b.tier||0)-t1)*.2+ds[i]/dm*(o.spread==null?.9:o.spread)+Math.random()*.08,k=Math.min(8,Math.round(dl/.2));let l=bins.get(k);if(!l)bins.set(k,l=[]);l.push(b)});
      for(const [k,l] of bins)sim.pend.push({t:t0+k*.2,solid:l})}
    if(cr.length){const hp=sim.hitPt||cr.reduce((s,b)=>add(s,mul(b.pos,1/cr.length)),[0,0,0]);let dm=1;const ds=cr.map(b=>Math.hypot(b.pos[0]-hp[0],b.pos[1]-hp[1]));dm=ds.reduce((m,v)=>v>m?v:m,1);
      cr.forEach((b,i)=>sim.pend.push({t:t0+.1+ds[i]/dm*1.5+Math.random()*.25,bodies:[b]}))}
    sim.log.push(cr.length||fail.length?'A storey or floor is failing':'Parts cut off from the ground are falling')};
  sim.free=free;sim.supportInfo=()=>{const r=updateCarry();return{hor:r.hor.length,unsup:r.hor.filter(b=>!r.sup.has(b)),sup:r.sup}};
  // 6b. big parts of a failing building stay together: they come loose as rigid chunks (compound bodies) that lean, tip and slump,
  //     and only the members that take a hard hit break off
  const CHUNK_TOUGH=5,MCAP=30000,I3=[1,0,0,0,1,0,0,0,1];
  const inv3=m=>{const[a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,det=a*A+b*B+c*C||1e-9;return[A/det,(c*h-b*i)/det,(b*f-c*e)/det,B/det,(a*i-c*g)/det,(c*d-a*f)/det,C/det,(b*g-a*h)/det,(a*e-b*d)/det]};
  function buildComp(C){let M=0,dc=[0,0,0];for(const e of C.mem){M+=e.b.m;dc=add(dc,mul(e.cr,e.b.m))}dc=mul(dc,1/M);
    if(len(dc)>1e-9){const w=mv(C.R,dc);C.pos=add(C.pos,w);C.v=add(C.v,cross(C.w,w));for(const e of C.mem)e.cr=sub(e.cr,dc);for(const k of C.kids)k.cr=sub(k.cr,dc)}
    const T=new Array(9).fill(0);let rad=0;
    for(const e of C.mem){const m=e.b.m,h=e.b.h,R=e.R,x=2*h[0],y=2*h[1],z=2*h[2],d=[m/12*(y*y+z*z),m/12*(x*x+z*z),m/12*(x*x+y*y)];
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){let t=0;for(let k=0;k<3;k++)t+=R[i*3+k]*d[k]*R[j*3+k];T[i*3+j]+=t}
      const r=e.cr,r2=dot(r,r);for(let i=0;i<3;i++)for(let j=0;j<3;j++)T[i*3+j]+=m*((i===j?r2:0)-r[i]*r[j]);rad=Math.max(rad,len(r)+len(h))}
    const sc=Math.min(1,MCAP/M);C.m=M*sc;C.im=1/C.m;C.ibM=inv3(T.map(v=>v*sc));C.rad0=rad;C.rad=rad;
    C.sub=C.mem.map(e=>{const h=e.b.h.map(v=>Math.max(v*.55,v-.09));return{cr:e.cr,Rr:e.R,h,rad:len(h),hull:e.b.hull||null}});
    let hx=0,hy=0,hz=0;for(const e of C.mem){hx=Math.max(hx,Math.abs(e.cr[0])+e.b.h[0]);hy=Math.max(hy,Math.abs(e.cr[1])+e.b.h[1]);hz=Math.max(hz,Math.abs(e.cr[2])+e.b.h[2])}C.h=[hx,hy,hz];C.r=rad;
    setW(C);C.bb=aabb(C)}
  const chunkify=(list,grp)=>{const S=new Set(list),C={id:nid++,shape:'comp',kind:'chunk',dens:2000,static:false,asleep:false,sleep:0,tool:false,pos:list[0].pos.slice(),R:I3.slice(),q:[1,0,0,0],v:[0,0,0],w:[0,0,0],kids:[],nb:[],mem:[],imp:0,tier:0,comp:0,decor:false,grp,t0:sim.t,dmg:0,hpMax:1e12,brk:1e12,cap:0,small:false,wall:false,mp:list[0].mp,stp:0};
    C.weld=new Set();for(const m of list)for(const n of m.nb)if(!S.has(n))C.weld.add(n);
    for(const m of list){for(const n of m.nb){const i=n.nb.indexOf(m);if(i>=0)n.nb.splice(i,1)}m.nb=[];m.pend=false;
      const e={b:m,cr:sub(m.pos,C.pos),R:m.R.slice()};C.mem.push(e);m.inC=C;
      for(const k of m.kids){const wp=add(m.pos,mv(m.R,k.cr));C.kids.push({pi:k.pi,Rr:mm(m.R,k.Rr),cr:sub(wp,C.pos),own:e});byPiece[k.pi]=C}}
    let j=0;for(let i=0;i<bodies.length;i++)if(!S.has(bodies[i]))bodies[j++]=bodies[i];bodies.length=j;
    buildComp(C);bodies.push(C);sync(C);sim.dirty=true;sim.chunks=(sim.chunks||0)+1;return C};
  // 6c. a floor that loses its support on one side swings down from the side that still holds, hinged along the top of the wall
  //     there, as floors do in a real partial collapse. The hinge lets go once the floor hangs steeply, after a few seconds, when
  //     that wall goes, or when the weight on it is more than the reinforcement could hold (it tears off)
  sim.hinges=[];
  const hingeUp=X=>{if(!X||X.gone||X.static||sim.hinges.length>24)return null;
    const slabs=X.mem?X.mem.map(e=>e.b).filter(b=>b.kind==='slab'||b.kind==='roof'):X.kind==='slab'||X.kind==='roof'?[X]:[];if(!slabs.length)return null;
    const pts=[],sup=new Set();
    for(const a of X.weld?[...X.weld]:struct){if(!a.static||a.gone||a.pend||a.tool||a.decor||(a.kind!=='wall'&&a.kind!=='col'))continue;const ab=a.bb;
      for(const sl of slabs){const sb=sl.bb;if(Math.abs(ab[5]-sb[2])>.45)continue;const x0=Math.max(ab[0],sb[0]),x1=Math.min(ab[3],sb[3]),y0=Math.max(ab[1],sb[1]),y1=Math.min(ab[4],sb[4]);if(x1<x0-.15||y1<y0-.15)continue;
        const z=ab[5];if(x1-x0>=y1-y0){const y=(y0+y1)/2;pts.push([x0,y,z],[x1,y,z])}else{const x=(x0+x1)/2;pts.push([x,y0,z],[x,y1,z])}sup.add(a)}}
    if(pts.length<2)return null;let p1=pts[0],p2=pts[1],dm=-1;for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const d=Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1]);if(d>dm){dm=d;p1=pts[i];p2=pts[j]}}
    if(dm<1)return null;const ux=(p2[0]-p1[0])/dm,uy=(p2[1]-p1[1])/dm,off=p=>Math.abs((p[0]-p1[0])*uy-(p[1]-p1[1])*ux);
    // held along one line only (one wall, or walls in a row): the floor swings about it. Held on two sides: it drops level instead
    if(pts.some(p=>off(p)>.8)||off(X.pos)<.6)return null;
    return addHinge(X,p1,p2,[...sup])};
  const addHinge=(X,p1,p2,sup)=>{const H={X,wa:[p1.slice(),p2.slice()],la:[p1,p2].map(p=>mtv(X.R,sub(p,X.pos))),q0:X.q.slice(),sup:sup||[],t0:sim.t};sim.hinges.push(H);sim.nHinge=(sim.nHinge||0)+1;X.hinged=H;return H};
  sim.addHinge=addHinge;
  // members of a chunk come loose (hard impact, blast, or the user removing one)
  function shed(C,es,crush){const set=new Set(es),out=[];if(!es.length)return out;
    for(const e of es){const m=e.b;m.R=mm(C.R,e.R);m.q=R2q(m.R);m.pos=add(C.pos,mv(C.R,e.cr));m.inC=null;m.pend=false;const r=sub(m.pos,C.pos),v=add(C.v,cross(C.w,r));
      m.v=v;m.w=C.w.slice();m.static=true;m.asleep=false;m.sleep=0;setW(m);m.bb=aabb(m);for(const k of m.kids)byPiece[k.pi]=m;
      const parts=crush?crumble(m):[];
      if(parts.length){for(const x of parts){free(x,v.map(q=>q+(Math.random()-.5)*.8));x.w=C.w.slice();out.push(x)}}
      else{m.static=false;bodies.push(m);sync(m);out.push(m)}}
    C.kids=C.kids.filter(k=>!set.has(k.own));C.mem=C.mem.filter(e=>!set.has(e));
    if(!C.mem.length){C.gone=true;C.static=false;C.mem=[];C.sub=null;C.sv=null}else buildComp(C);
    C.asleep=false;C.sleep=0;sim.dirty=true;return out}
  sim.shed=shed;
  // a chunk that lands hard splits where it was hit hardest (in two, or four for a really big fall)
  function splitChunk(C,wts,quad){const pts=C.mem.map((e,i)=>({e,w:wts.get(i)||0,p:add(C.pos,mv(C.R,e.cr))}));let sw=0,c=[0,0];for(const q of pts){sw+=q.w;c[0]+=q.p[0]*q.w;c[1]+=q.p[1]*q.w}
    if(sw<=0)return false;c=[c[0]/sw,c[1]/sw];
    let lo=[1e9,1e9],hi=[-1e9,-1e9];for(const q of pts)for(let k=0;k<2;k++){lo[k]=Math.min(lo[k],q.p[k]);hi[k]=Math.max(hi[k],q.p[k])}
    const ax=hi[0]-lo[0]>=hi[1]-lo[1]?0:1,groups=new Map();
    for(const q of pts){const side=(q.p[ax]>c[ax]?1:0)+(quad&&q.p[1-ax]>(lo[1-ax]+hi[1-ax])/2?2:0);let g=groups.get(side);if(!g)groups.set(side,g=[]);g.push(q)}
    if(groups.size<2)return false;
    const fam=++nid,out=[];
    for(const g of groups.values()){const es=g.map(q=>q.e);
      for(const q of g){const m=q.e.b;m.R=mm(C.R,q.e.R);m.q=R2q(m.R);m.pos=q.p}
      if(es.length===1){const m=es[0].b,r=sub(m.pos,C.pos);m.v=add(C.v,cross(C.w,r));m.w=C.w.slice();m.static=true;const parts=crumble(m);
        if(parts.length)for(const x of parts)free(x,m.v.map(v=>v+(Math.random()-.5)*.8));else{m.static=false;m.asleep=false;m.inC=null;setW(m);m.bb=aabb(m);bodies.push(m);for(const k of m.kids)byPiece[k.pi]=m;sync(m)}continue}
      const N=chunkify(es.map(e=>e.b),C.grp||fam);N.fam=C.fam||fam;N.t0=sim.t;
      const r=sub(N.pos,C.pos),dir=[N.pos[0]-c[0],N.pos[1]-c[1],0],dl=len(dir)||1;
      N.v=add(add(C.v,cross(C.w,r)),mul(dir,.5/dl));N.w=C.w.slice();out.push(N)}
    C.kids=[];C.mem=[];C.gone=true;C.static=false;C.sub=null;C.sv=null;sim.splits=(sim.splits||0)+1;return true}
  sim.splitChunk=splitChunk;
  // which loose parts become which chunk: cut into 7 m columns, split where they are not joined
  const groupChunks=list=>{const by=new Map(),out=[];for(const b of list){const k=b.rf?'r'+Math.floor(b.pos[0]/4.6)+','+Math.floor(b.pos[1]/4.6):'all';let a=by.get(k);if(!a)by.set(k,a=[]);a.push(b)}
    for(const g of by.values()){const G=new Set(g),seen=new Set();for(const b of g){if(seen.has(b))continue;const comp=[],q=[b];seen.add(b);
      while(q.length){const x=q.pop();comp.push(x);for(const n of x.nb)if(G.has(n)&&!seen.has(n)){seen.add(n);q.push(n)}}
      if(comp.length>700){const bt=new Map();for(const x of comp){let a=bt.get(x.tier);if(!a)bt.set(x.tier,a=[]);a.push(x)}for(const a of bt.values())out.push(a)}else out.push(comp)}}
    return out};
  // 7. spawning tool objects
  const addPiece=p=>{pcs.push(p);rawColour.push(p.colour);return pcs.length-1};
  sim.addObject=(type,x,y,z,yaw,vel,spin)=>{const D={block:{l:3,d:3,h:3,c:'#8f8c84',dens:2400},container:{l:6,d:2.4,h:2.6,c:'#a8452f',mass:3600},car:{l:4.4,d:1.8,h:1.5,c:'#3b5f8f',mass:1500},boulder:{l:3.2,d:3.2,h:3.2,c:'#77736a',dens:2600,ball:1},beam:{l:9,d:.5,h:.5,c:'#6c7076',dens:7800},slab:{l:6,d:4,h:.5,c:'#a9a69e',dens:2400}}[type]||{l:2,d:2,h:2,c:'#888',dens:2400};
    const p={shape:D.ball?'ball':'box',x,y,z,len:D.l,depth:D.d,height:D.h,yaw:yaw||0,pitch:0,roll:0,colour:D.c,kind:'object',collide:false};const pi=addPiece(p),b=mk(pi,{kind:'tool',tool:true,dens:D.dens||1000});b.tool=true;b.keep=true;b.born=sim.t;b.kind='tool';
    if(D.mass)b.fixedMass=D.mass;refit(b);
    const kid=(dx,dy,dz,l,d,h,c)=>{const q={shape:'box',x:x+dx,y:y+dy,z:z+dz,len:l,depth:d,height:h,yaw:yaw||0,colour:c,kind:'object',collide:false},qi=addPiece(q),R=pieceR(q);b.kids.push({pi:qi,Rr:mm([b.R[0],b.R[3],b.R[6],b.R[1],b.R[4],b.R[7],b.R[2],b.R[5],b.R[8]],R),cr:mtv(b.R,sub([q.x,q.y,q.z],b.pos))});byPiece[qi]=b};
    const c=Math.cos(yaw||0),s=Math.sin(yaw||0),rot=(dx,dy)=>[dx*c-dy*s,dx*s+dy*c];
    if(type==='car'){const a=rot(-.2,0),w=[[1.4,.85],[1.4,-.85],[-1.4,.85],[-1.4,-.85]];kid(a[0],a[1],.85,2.2,1.6,.65,'#2e4466');for(const[wx,wy]of w){const r=rot(wx,wy);kid(r[0],r[1],0,.8,.3,.7,'#1d1d1f')}}
    if(type==='container'){for(const dd of[-3.02,3.02]){const r=rot(dd,0);kid(r[0],r[1],0,.08,2.2,2.5,'#7d3524')}}
    b.static=false;b.v=vel?vel.slice():[0,0,0];if(spin)b.w=spin.slice();b.bb=aabb(b);sim.dirty=false;sim.moved.add(pi);for(const k of b.kids)sim.moved.add(k.pi);return b};
  sim.addBall=(anchor,L,radius,start)=>{const p={shape:'ball',x:start[0],y:start[1],z:start[2]-radius,len:radius*2,depth:radius*2,height:radius*2,yaw:0,pitch:0,roll:0,colour:'#2f3338',kind:'tool',collide:false},pi=addPiece(p),b=mk(pi,{kind:'tool',tool:true,dens:7800});b.keep=false;b.born=sim.t;b.static=false;
    sim.pendulums.push({b,anchor,L,life:7});sim.moved.add(pi);return b};
  const fm=()=>.4+1.2*(1-o.frac);sim.setFrac=v=>{o.frac=v};
  // 8. tools on the building
  sim.smokeOn=false;sim.setSmoke=v=>{sim.smokeOn=!!v};
  // effects: flash, fire, smoke, dust and flying chips of material. The page draws them as soft particles (hidden behind walls,
  // seen against the sky); they never touch the parts, so they cost next to nothing in the physics
  // the effects draw from their own random numbers, so they never change how the parts themselves break and fall
  let fseed=9871;const frand=()=>(fseed=fseed*16807%2147483647)/2147483647;
  const rnd=(a,b)=>a+frand()*(b-a),room=n=>sim.dust.length+n<=sim.pmax;sim.pmax=340;   // most particles alive at once
  const pfx=q=>{if(sim.dust.length>=sim.pmax)return null;q.t=0;q.vx=q.vx||0;q.vy=q.vy||0;q.vz=q.vz||0;q.sd=frand()*97;sim.dust.push(q);return q};
  const rgbOf=b=>{const h=b&&rawColour[b.mp];if(typeof h!=='string'||h[0]!=='#'||h.length!==7)return[128,124,118];return[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]};
  // a ring of dust rolling out along the ground (a charge near the ground, a floor landing)
  const dustRing=(x,y,z,n,sp,r,col)=>{for(let i=0;i<n;i++){const a=i/n*6.283+frand()*.5,v=sp*rnd(.6,1.1);
    pfx({k:'dust',x:x+Math.cos(a)*r*.4,y:y+Math.sin(a)*r*.4,z:Math.max(.2,z),vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:rnd(.1,.6),drag:1.6,buoy:.12,r:r*.5,r1:r*rnd(1.3,1.9),life:rnd(2.4,4),c:col||[172,163,148],a:.5})}};
  // small bits of the material flung out: they fly, bounce once or twice and lie still until they fade
  const chips=(x,y,z,n,sp,cols,up)=>{n=Math.min(n,150-(sim.nChip||0));sim.nChip=(sim.nChip||0)+Math.max(0,n);for(let i=0;i<n;i++){const a=frand()*6.283,e=Math.min(1,rnd(-.15,1)*(up??1)),ce=Math.sqrt(1-e*e),v=sp*rnd(.35,1),c=cols&&cols.length?cols[(frand()*cols.length)|0]:[120,116,110],d=rnd(.55,.9);
    pfx({k:'chip',x,y,z,vx:Math.cos(a)*ce*v,vy:Math.sin(a)*ce*v,vz:e*v,g:1,drag:.15,r:rnd(.04,.11),life:rnd(2.5,4.5),c:[c[0]*d,c[1]*d,c[2]*d],a:1})}};
  // smoke and flames that go on rising after a big hit (only with Smoke and fire on)
  const plume=(x,y,z,k)=>{if(!sim.smokeOn)return;for(let i=0;i<k&&room(2);i++){const ox=rnd(-1.2,1.2),oy=rnd(-1.2,1.2);
    pfx({k:'smoke',x:x+ox,y:y+oy,z:Math.max(0,z),vz:rnd(.7,1.2),buoy:.1,drag:.4,wind:.5,r:rnd(1,1.8),r1:rnd(3.5,5.5),life:rnd(7,11),c:[58,56,54],c1:[112,108,102],a:.42});
    if(frand()<.45)pfx({k:'fire',x:x+ox*.6,y:y+oy*.6,z:Math.max(0,z)+.3,vz:.5,buoy:.3,drag:2,r:rnd(.5,.9),r1:rnd(.3,.5),life:rnd(2,4),c:[255,196,96],c1:[226,86,22],a:.75,flick:1})}};
  // a charge going off: a white flash, a fireball that boils out and up, dark smoke that rises out of it, dust rolling out
  // along the ground, sparks, and chips of the walls it hit
  const blastFx=(pt,power,R,cols)=>{const sc=Math.min(1.7,.3+power/75),fr=Math.max(.45,R*.3*sc),x=pt[0],y=pt[1],z=pt[2],long=sim.smokeOn;
    pfx({k:'flash',x,y,z,r:fr*.7,r1:fr*1.5,life:.14,c:[255,250,228],a:1});
    for(let i=0,n=Math.round(5+7*sc);i<n;i++){const a=frand()*6.283,e=rnd(-.2,1),ce=Math.sqrt(1-e*e),v=fr*rnd(2,4.5);
      pfx({k:'fire',x,y,z,vx:Math.cos(a)*ce*v,vy:Math.sin(a)*ce*v,vz:e*v,drag:6,buoy:2.5,r:fr*rnd(.3,.45),r1:fr*rnd(.7,1),life:rnd(.35,.8),c:[255,222,128],c1:[176,52,14],a:.92})}
    for(let i=0,n=Math.round(5+6*sc);i<n;i++){const a=frand()*6.283,v=fr*rnd(.3,1.2);
      pfx({k:'smoke',x:x+Math.cos(a)*fr*.3,y:y+Math.sin(a)*fr*.3,z:z+rnd(0,fr*.5),vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:rnd(1,2.6),drag:1.2,buoy:.35,wind:.6,r:fr*rnd(.35,.55),r1:fr*rnd(1.4,2.2)*(long?1.4:1),life:long?rnd(7,11):rnd(3,5),dl:rnd(.12,.35),c:[44,41,39],c1:[104,99,93],a:.7})}
    if(z<R*.7)dustRing(x,y,0,Math.round(6+6*sc),fr*2.6,fr*.9);
    chips(x,y,z,Math.round(16+26*sc),8+14*sc,cols,1);
    for(let i=0,n=Math.round(6+8*sc);i<n;i++){const a=frand()*6.283,e=rnd(0,1),ce=Math.sqrt(1-e*e),v=rnd(6,16)*sc;pfx({k:'spark',x,y,z,vx:Math.cos(a)*ce*v,vy:Math.sin(a)*ce*v,vz:e*v,g:.5,drag:1.4,r:rnd(.05,.09),life:rnd(.25,.6),c:[255,196,90],a:1})}};
  sim.blastFx=blastFx;
  const jets=(b,k=1)=>{const bb=b.bb,z=Math.max(.3,bb[2]+.25),n=Math.round(8*k);for(let i=0;i<n;i++){const sd=i%4,t=frand(),x=sd===0?bb[0]:sd===1?bb[3]:bb[0]+(bb[3]-bb[0])*t,y=sd===2?bb[1]:sd===3?bb[4]:bb[1]+(bb[4]-bb[1])*t,nx=sd===0?-1:sd===1?1:0,ny=sd===2?-1:sd===3?1:0,v=rnd(4,8);
    pfx({k:'dust',x,y,z,vx:nx*v+rnd(-1,1),vy:ny*v+rnd(-1,1),vz:rnd(-.2,.4),drag:1.8,buoy:.15,r:.5*k,r1:rnd(1.8,2.8)*k,life:rnd(2.2,3.4)*Math.sqrt(k),c:[184,178,168],a:.5})}};
  // does the line from the blast to a part pass through a solid part on the way? Each wall or floor in between takes most of the
  // push (the blast still wraps round a little), so a room behind a wall survives a charge on the far side of it; a wall the
  // blast has already broken lets it through
  // only a crossing through a part's thin side counts (through a wall or a floor, not along it), so a charge still breaks the wall it is on
  const segBox=(p0,p1,B)=>{if(!B.axs)return false;let t0=0,t1=1,ent=-1;for(let k=0;k<3;k++){const a=B.axs[k],o=(p0[0]-B.pos[0])*a[0]+(p0[1]-B.pos[1])*a[1]+(p0[2]-B.pos[2])*a[2],
      d=(p1[0]-p0[0])*a[0]+(p1[1]-p0[1])*a[1]+(p1[2]-p0[2])*a[2],h=B.h[k];if(Math.abs(d)<1e-9){if(o<-h||o>h)return false;continue}
      let u=(-h-o)/d,v=(h-o)/d;if(u>v){const w=u;u=v;v=w}if(u>t0){t0=u;ent=k}if(v<t1)t1=v;if(t0>t1)return false}
    return t1-t0>1e-3&&ent>=0&&B.h[ent]<=Math.min(B.h[0],B.h[1],B.h[2])+1e-6};
  const inside=(q,B)=>B.axs&&[0,1,2].every(k=>{const a=B.axs[k];return Math.abs((q[0]-B.pos[0])*a[0]+(q[1]-B.pos[1])*a[1]+(q[2]-B.pos[2])*a[2])<=B.h[k]+.15});
  const shielding=(pt,R)=>{const near=bodies.filter(B=>B.static&&!B.tool&&!B.decor&&!B.gone&&!B.sub&&B.axs&&(B.kind==='wall'||B.kind==='slab'||B.kind==='col'||B.kind==='roof')&&len(sub(B.pos,pt))<R+B.rad&&!inside(pt,B));
    return b=>{let f=1;for(const B of near){if(B===b||!B.static||B.gone||!segBox(pt,b.pos,B))continue;f*=B.kind==='roof'?.6:.3;if(f<=.15)return .15}return f}};
  sim.explode=(pt,power,R)=>{sim.hitPt=pt.slice();plume(pt[0],pt[1],pt[2],R>2.5?3:1);sim.fx.push({x:pt[0],y:pt[1],z:pt[2],r:R,t:0});let n=0;
    {const cols=[];for(const b of bodies){if(cols.length>=6)break;if(!b.gone&&!b.tool&&b.kids.length&&len(sub(b.pos,pt))<R*.7)cols.push(rgbOf(b))}blastFx(pt,power,R,cols)}
    const shield=shielding(pt,R);
    const blast=b=>{if(b.tool&&!b.keep)return;
      if(b.sub){const near=b.mem.filter(e=>len(sub(add(b.pos,mv(b.R,e.cr)),pt))<R*.9);if(near.length){n+=near.length;for(const x of shed(b,near,true))blast(x)}return}
      const d=len(sub(b.pos,pt))-Math.min(b.h[0],b.h[1],b.h[2])*.5;if(d>=R)return;const f=Math.max(0,1-Math.max(d,0)/R)*shield(b);
      const dir=(()=>{const v=sub(b.pos,pt),l=len(v)||1;return[v[0]/l,v[1]/l,v[2]/l+.25]})();
      // the blast tears a part loose when it is bigger than what the part can take
      const load=power*Math.pow(f,1.2)*220*Math.sqrt(900/Math.min(4000,Math.max(300,b.m)));const tough=b.brk*.9;
      if(b.static){dmgIn(b,load*2.9);shade(b);if(wallBreak(b)){const parts=crumble(b);for(const x of parts.length?parts:[b]){free(x);const J=Math.min(5*o.vscale,power*f*f*1800/Math.max(300,x.m))*(parts.length?.5+Math.random()*.7:1);x.v=mul(dir,J);x.w=[(Math.random()-.5)*J*.3,(Math.random()-.5)*J*.3,(Math.random()-.5)*J*.3]}if(!parts.length&&b.m>150&&load>tough*2.2*fm())frag(b,Math.min(4,1+Math.floor(load/tough/1.6)),pt);n++}
        else if(b.wall&&o.brick&&!o.studs&&b.dmg>=b.hpMax*LAYER.plaster&&bodies.length+40<o.maxBodies){for(const nb of brickify(b))blast(nb)}}
      else{const J=Math.min(7*o.vscale,power*f*f*1800/Math.max(300,b.m));b.v=add(b.v,mul(dir,J));b.asleep=false;b.sleep=0;n++}};
    // nearest first, so a wall the blast has already broken no longer shields what is behind it
    const order=bodies.slice().sort((x,y)=>len(sub(x.pos,pt))-len(sub(y.pos,pt)));for(const b of order)blast(b);
    sim.dirty=true;return n};
  // one click: the load-bearing walls on one side of the ground floor let go, and the storeys above follow
  sim.collapse=(dir)=>{const g=bodies.filter(b=>b.static&&!b.tool&&!b.decor&&b.bb[2]<.3&&(b.kind==='wall'||b.kind==='col'));if(!g.length)return 0;
    const a=dir===undefined?Math.random()*Math.PI*2:dir,d=[Math.cos(a),Math.sin(a)],pr=b=>b.pos[0]*d[0]+b.pos[1]*d[1],sorted=g.slice().sort((x,y)=>pr(y)-pr(x)),n=Math.max(2,Math.round(g.length*.55));
    sim.hitPt=sorted[0].pos.slice();plume(sorted[0].pos[0],sorted[0].pos[1],0,3);sim.log.push('Ground-floor walls give way');let k=0;for(const b of sorted.slice(0,n)){const w=b;const wb=crumble(w);for(const x of wb.length?wb:[w]){free(x,[d[0]*.3,d[1]*.3,0]);k++}}sim.dirty=true;return k};
  // an earthquake cracks everything and shakes loose the weakest parts
  sim.quake=(power)=>{const s=Math.max(.1,Math.min(1,power/100));let n=0;for(const b of bodies.slice()){if(!b.static||b.tool||b.decor)continue;dmgIn(b,b.hpMax*(.4+Math.random()*1.3)*s*(1+Math.min(1.2,b.pos[2]/9)*.6));shade(b);if(wallBreak(b)){const parts=crumble(b);for(const x of parts.length?parts:[b]){free(x,[(Math.random()-.5)*.8,(Math.random()-.5)*.8,0])}n++}}
    for(const b of bodies)if(!b.static&&!b.asleep===false&&!b.tool){b.asleep=false;b.sleep=0}{let cx=0,cy=0,m=0;for(const b of bodies)if(!b.gone&&!b.tool&&b.pos[2]<3){cx+=b.pos[0];cy+=b.pos[1];m++}if(m){cx/=m;cy/=m;dustRing(cx,cy,.3,10,2.2,3.2,[150,146,138])}}sim.dirty=true;return n};
  sim.knock=pi=>{let b=byPiece[pi];if(b&&b.sub){const e=b.mem.find(e=>e.b.kids.some(k=>k.pi===pi));if(!e)return false;b=shed(b,[e],false)[0]}if(b&&b.static&&!b.tool){free(b);sim.dirty=true;return true}return false};
  sim.remove=pi=>{let b=byPiece[pi];if(b&&b.sub){const e=b.mem.find(e=>e.b.kids.some(k=>k.pi===pi));if(!e)return false;b=shed(b,[e],false)[0]}if(!b||b.tool)return false;if(b.static)free(b);b.gone=true;for(const k of b.kids)pcs[k.pi].hide=true;for(const k of b.kids)sim.moved.add(k.pi);sim.dirty=true;return true};
  // fracture: shatter a part into irregular convex chunks (Voronoi cells, clustered round the hit)
  const fq=[];
  function frag(b,sev,pt){if(b.sub||b.tool||b.shape==='ball'||o.frac<.02||b.fq)return;b.fq=true;fq.push([b,sev,pt])}
  function fragNow(b,sev,pt){b.fq=false;if(b.gone||b.tool||bodies.length>=o.maxBodies*((b.kind==='slab'||b.kind==='roof')?1.25:1)||b.shape==='ball'||o.frac<.02)return;
    const pp=pcs[b.mp];if(pp.shape==='ball'||pp.kind==='person'||pp.hide)return;
    const sol=pp.mesh||solidM(pp.shape),Hp=pp.height,faces0=sol.f.map(f=>f.map(k=>{const v=sol.v[k];return[v[0]*pp.len,v[1]*Hp,v[2]*pp.depth]}));
    const V0=volOf(orient(faces0));if(V0<.12)return;
    const fr=o.frac,want=Math.round((2+fr*3)*(.7+.2*sev)+fr*fr*sev*2),N=Math.max(2,Math.min(want,14,Math.floor(V0/.05),Math.max(3,o.maxBodies-bodies.length)));if(N<2)return;
    let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(const f of faces0)for(const p of f)for(let i=0;i<3;i++){mn[i]=Math.min(mn[i],p[i]);mx[i]=Math.max(mx[i],p[i])}
    // where the hit was, in the solid's own frame (x, up, depth)
    const lp=pt?mtv(b.R,sub(pt,b.pos)):null,hit=lp?[lp[0],lp[2]+Hp/2,lp[1]]:[(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2];
    const hc=[0,1,2].map(i=>Math.max(mn[i],Math.min(mx[i],hit[i])));
    // timber splits along the grain: the seeds are spread across the board and hardly along it, so the cells come out as long splinters
    const ext=[0,1,2].map(a=>mx[a]-mn[a]),grain=timber(b)?ext.indexOf(Math.max(...ext)):-1;
    const seeds=[hc.slice()];for(let i=1;i<N;i++){const t=Math.pow(Math.random(),1.5-fr*.5),r=[0,1,2].map(a=>mn[a]+Math.random()*(mx[a]-mn[a]));seeds.push([0,1,2].map(a=>hc[a]+(r[a]-hc[a])*t*(a===grain?.12:1)))}
    const cells=[];
    for(let i=0;i<N;i++){let f=faces0;const si=seeds[i];
      for(let j=0;j<N&&f.length;j++){if(j===i)continue;const sj=seeds[j],nn=sub(sj,si),l=len(nn);if(l<1e-4){f=[];break}f=clipPoly(f,mul(nn,1/l),(dot(sj,sj)-dot(si,si))/2/l)}
      if(f.length<4)continue;f=orient(f);const vol=volOf(f);if(vol<.004)continue;cells.push({f,vol})}
    if(cells.length<2)return;
    const I=[1,0,0,0,1,0,0,0,1],oldKids=b.kids,oldPos=b.pos.slice(),oldH=b.h.slice(),V=sim.moved;
    const made=[];
    cells.forEach((c,ci)=>{let a=[1e9,1e9,1e9],z=[-1e9,-1e9,-1e9];for(const f of c.f)for(const p of f)for(let i=0;i<3;i++){a[i]=Math.min(a[i],p[i]);z[i]=Math.max(z[i],p[i])}
      const L=Math.max(.03,z[0]-a[0]),Hh=Math.max(.03,z[1]-a[1]),D=Math.max(.03,z[2]-a[2]),cx=(a[0]+z[0])/2,cz=(a[2]+z[2])/2;
      const mp2={...pp,len:L,height:Hh,depth:D,shape:'box',mesh:null,collide:c.vol<.02?false:pp.collide};
      const map=new Map(),vv=[],ff=[];
      for(const f of c.f){const ids=[];for(const p of f){const key=Math.round(p[0]*1e4)+','+Math.round(p[1]*1e4)+','+Math.round(p[2]*1e4);let id=map.get(key);if(id===undefined){id=vv.length;map.set(key,id);vv.push([(p[0]-cx)/L,(p[1]-a[1])/Hh,(p[2]-cz)/D])}if(ids[ids.length-1]!==id)ids.push(id)}
        if(ids.length>1&&ids[0]===ids[ids.length-1])ids.pop();if(new Set(ids).size>=3)ff.push(ids)}
      mp2.mesh={v:vv,f:ff};
      const loc=[cx,cz,a[1]+Hh/2-Hp/2];                      // body-local centre of this chunk (parent's body frame)
      let tb,npi;
      if(ci===0){tb=b;npi=b.mp;Object.assign(pp,mp2)}
      else{pcs.push(mp2);rawColour.push(mp2.colour);npi=pcs.length-1;
        tb={...b,id:nid++,kids:[],nb:[],v:b.v.slice(),w:b.w.slice(),q:b.q.slice(),R:b.R.slice(),static:false,asleep:false,sleep:0,imp:0,dmg:0,shd:0,mp:npi};bodies.push(tb)}
      const sh=.9;tb.h=[L/2*sh,D/2*sh,Hh/2*sh];
      {const cy=a[1]+Hh/2,hv=new Map(),hs=.96;for(const f of c.f)for(const p of f){const k=Math.round(p[0]*1e3)+','+Math.round(p[1]*1e3)+','+Math.round(p[2]*1e3);if(!hv.has(k))hv.set(k,[(p[0]-cx)*hs,(p[2]-cz)*hs,(p[1]-cy)*hs])}
        const ns=[];for(const f of c.f){if(f.length<3)continue;const u=sub(f[1],f[0]),w=sub(f[2],f[0]),n=cross(u,w),l=len(n);if(l<1e-9)continue;const q=[n[0]/l,n[2]/l,n[1]/l];if(!ns.some(m=>Math.abs(dot(m,q))>.985))ns.push(q)}
        tb.hull=hv.size>=4&&hv.size<=48?{v:[...hv.values()],n:ns.slice(0,14)}:null;}
      tb.fixedMass=Math.max(5,b.dens*c.vol);tb.pos=add(oldPos,mv(b.R,loc));tb.cl=loc;tb.kids=[{pi:npi,Rr:I,cr:[0,0,-Hh/2]}];tb.mp=npi;byPiece[npi]=tb;made.push(tb)});
    // details (window frames, balconies...) go with the nearest chunk
    for(const k of oldKids){if(k.pi===b.mp)continue;let best=made[0],bd=1e9;for(const m of made){const d=len(sub(k.cr,m.cl));if(d<bd){bd=d;best=m}}
      best.kids.push({pi:k.pi,Rr:k.Rr,cr:sub(k.cr,best.cl)});byPiece[k.pi]=best}
    // a hit (pt) throws the pieces away from it; a part that breaks on landing just falls apart where it is
    const sp=pt?.5+fr*1.4:.15+fr*.35;
    // a part that shatters throws out a puff of its own dust (pale for concrete and plaster, brown for timber)
    if(room(30)&&V0>.3){const tm=grain>=0,rr=Math.min(3.5,.8+Math.cbrt(V0)*.9),z=Math.max(0,oldPos[2]);pfx({k:'dust',x:oldPos[0],y:oldPos[1],z,r:rr*.5,r1:rr*1.2,life:rnd(1.4,2.2),buoy:.2,drag:1,c:tm?[120,98,72]:[178,172,162],a:.45});chips(oldPos[0],oldPos[1],z,Math.min(10,3+Math.round(V0*2)),2+sp*2,[rgbOf(b)],.8)}
    for(const m of made){const out=sub(m.pos,pt||oldPos),l=len(out)||1,up=pt?out[2]/l+.2:0;m.v=add(m.v,mul([out[0]/l,out[1]/l,up],sp*(.3+Math.random()*.7)));m.w=add(m.w,[(Math.random()-.5)*sp,(Math.random()-.5)*sp,(Math.random()-.5)*sp]);m.static=false;m.asleep=false;m.sleep=0;m.rt=sim.t;
      refit(m);m.bb=aabb(m);sync(m)}
    sim.dirty=true;return made}
  // 9. the physics step
  const wakes=(F,S)=>{if(!fast(F))return false;const v=F.v,sp=Math.abs(v[0])+Math.abs(v[1])+Math.abs(v[2])+len(F.w)*.5;return F.tool||F.m*sp>S.m*.35},OVL=new Map(),hash=new Map(),shash=new Map(),JPOOL=[],AP=[],fast=x=>!x.static&&!x.asleep&&(Math.abs(x.v[0])+Math.abs(x.v[1])+Math.abs(x.v[2])>.6||len(x.w)>1);let contacts=[];
  const putS=b=>{b.bb=aabb(b);cells(b.bb,k=>{let l=shash.get(k);if(!l)shash.set(k,l=[]);l.push(b)})};
  for(const b of bodies)if(b.static)putS(b);
  const imv=b=>b.static||b.asleep?0:b.im;
  function sync(b){const R=b.R;for(const k of b.kids){const p=pcs[k.pi],Rc=mm(R,k.Rr),o=add(b.pos,mv(R,k.cr));p.rot=Rc;p.x=o[0];p.y=o[1];p.z=o[2];p.yaw=0;p.pitch=0;p.roll=0;sim.moved.add(k.pi)}}
  const _C=new Float64Array(9),_AC=new Float64Array(9),_tA=new Float64Array(3);
  function boxBox(A,B){const a=A.axs,b=B.axs,ha=A.h,hb=B.h,t0=B.pos[0]-A.pos[0],t1=B.pos[1]-A.pos[1],t2=B.pos[2]-A.pos[2];
    const a0=a[0],a1=a[1],a2=a[2],b0=b[0],b1=b[1],b2=b[2],C=_C,AC=_AC,tA=_tA;
    C[0]=a0[0]*b0[0]+a0[1]*b0[1]+a0[2]*b0[2];C[1]=a0[0]*b1[0]+a0[1]*b1[1]+a0[2]*b1[2];C[2]=a0[0]*b2[0]+a0[1]*b2[1]+a0[2]*b2[2];
    C[3]=a1[0]*b0[0]+a1[1]*b0[1]+a1[2]*b0[2];C[4]=a1[0]*b1[0]+a1[1]*b1[1]+a1[2]*b1[2];C[5]=a1[0]*b2[0]+a1[1]*b2[1]+a1[2]*b2[2];
    C[6]=a2[0]*b0[0]+a2[1]*b0[1]+a2[2]*b0[2];C[7]=a2[0]*b1[0]+a2[1]*b1[1]+a2[2]*b1[2];C[8]=a2[0]*b2[0]+a2[1]*b2[1]+a2[2]*b2[2];
    const E=1e-6;for(let i=0;i<9;i++)AC[i]=(C[i]<0?-C[i]:C[i])+E;
    tA[0]=t0*a0[0]+t1*a0[1]+t2*a0[2];tA[1]=t0*a1[0]+t1*a1[1]+t2*a1[2];tA[2]=t0*a2[0]+t1*a2[1]+t2*a2[2];
    let best=1e9,bp=0,bt=0,bi=0,bj=0;
    for(let i=0;i<3;i++){const pen=ha[i]+hb[0]*AC[i*3]+hb[1]*AC[i*3+1]+hb[2]*AC[i*3+2]-Math.abs(tA[i]);if(pen<0)return null;if(pen<best){best=pen;bp=pen;bt=1;bi=i}}
    for(let j=0;j<3;j++){const pen=ha[0]*AC[j]+ha[1]*AC[3+j]+ha[2]*AC[6+j]+hb[j]-Math.abs(tA[0]*C[j]+tA[1]*C[3+j]+tA[2]*C[6+j]);if(pen<0)return null;if(pen<best){best=pen;bp=pen;bt=2;bi=j}}
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){const i1=(i+1)%3,i2=(i+2)%3,j1=(j+1)%3,j2=(j+2)%3,l=Math.sqrt(Math.max(0,1-C[i*3+j]*C[i*3+j]));if(l<1e-3)continue;
      const ra=ha[i1]*AC[i2*3+j]+ha[i2]*AC[i1*3+j],rb=hb[j1]*AC[i*3+j2]+hb[j2]*AC[i*3+j1],d=Math.abs(tA[i2]*C[i1*3+j]-tA[i1]*C[i2*3+j]),pen=(ra+rb-d)/l;
      if(pen<0)return null;const pe=pen*1.06+.01;if(pe<best){best=pe;bp=pen;bt=3;bi=i;bj=j}}
    let bn;
    if(bt===1){bn=a[bi];if(tA[bi]<0)bn=[-bn[0],-bn[1],-bn[2]]}
    else if(bt===2){bn=b[bi];if(t0*bn[0]+t1*bn[1]+t2*bn[2]<0)bn=[-bn[0],-bn[1],-bn[2]]}
    else{const c=cross(a[bi],b[bj]),l=len(c)||1;bn=[c[0]/l,c[1]/l,c[2]/l];if(t0*bn[0]+t1*bn[1]+t2*bn[2]<0)bn=[-bn[0],-bn[1],-bn[2]]}
    const out=[];
    if(bt===1||bt===2){const V=bt===1?B:A,vax=bt===1?b:a,R0=bt===1?A:B,rax=bt===1?a:b,k0=bi,m=bt===1?null:(b[bi][0]*t0+b[bi][1]*t1+b[bi][2]*t2>0?[-b[bi][0],-b[bi][1],-b[bi][2]]:b[bi]);
      const hv=V.h,hr=R0.h,px=V.pos[0],py=V.pos[1],pz=V.pos[2],rx=R0.pos[0],ry=R0.pos[1],rz=R0.pos[2],ka=k0===0?1:0,kb=k0===2?1:2;
      for(let q=0;q<8;q++){const sx=q&1?1:-1,sy=q&2?1:-1,sz=q&4?1:-1,ex=sx*hv[0],ey=sy*hv[1],ez=sz*hv[2],
          vx=px+vax[0][0]*ex+vax[1][0]*ey+vax[2][0]*ez,vy=py+vax[0][1]*ex+vax[1][1]*ey+vax[2][1]*ez,vz=pz+vax[0][2]*ex+vax[1][2]*ey+vax[2][2]*ez,
          dx=vx-rx,dy=vy-ry,dz=vz-rz,nn=bt===1?bn:m,dist=dx*nn[0]+dy*nn[1]+dz*nn[2],dep=hr[k0]-dist;if(dep<-.02)continue;
        const ua=rax[ka],ub=rax[kb];if(Math.abs(dx*ua[0]+dy*ua[1]+dz*ua[2])>hr[ka]+.03||Math.abs(dx*ub[0]+dy*ub[1]+dz*ub[2])>hr[kb]+.03)continue;
        out.push({p:[vx,vy,vz],n:bn,d:dep>0?dep:0})}}
    if(!out.length){const sa=add(A.pos,[0,1,2].reduce((s,i)=>add(s,mul(a[i],A.h[i]*Math.sign(dot(a[i],bn)||1))),[0,0,0])),sb=add(B.pos,[0,1,2].reduce((s,i)=>add(s,mul(b[i],-B.h[i]*Math.sign(dot(b[i],bn)||1))),[0,0,0]));out.push({p:mul(add(sa,sb),.5),n:bn,d:bp})}
    if(out.length>4){out.sort((x,y)=>y.d-x.d);out.length=4}return out}
  function ballBox(S,X){const l=mtv(X.R,sub(S.pos,X.pos)),c=[Math.max(-X.h[0],Math.min(X.h[0],l[0])),Math.max(-X.h[1],Math.min(X.h[1],l[1])),Math.max(-X.h[2],Math.min(X.h[2],l[2]))],df=sub(l,c),d=len(df);
    if(d>S.r)return null;let nl,dep,pl;
    if(d>1e-6){nl=mul(df,1/d);dep=S.r-d;pl=c}else{let k=0,m=1e9;for(let i=0;i<3;i++){const g=X.h[i]-Math.abs(l[i]);if(g<m){m=g;k=i}}nl=[0,0,0];nl[k]=l[k]<0?-1:1;dep=S.r+m;pl=l.slice();pl[k]=nl[k]*X.h[k]}
    return[{p:add(X.pos,mv(X.R,pl)),n:mv(X.R,nl),d:dep}]}   // normal from the box to the ball
  let _st=0;const _NS=[],nearSubs=(C,bb)=>{const r=_NS,st=++_st;r.length=0;for(let x=Math.floor(bb[0]/2);x<=Math.floor(bb[3]/2);x++)for(let y=Math.floor(bb[1]/2);y<=Math.floor(bb[4]/2);y++)for(let z=Math.floor(bb[2]/2);z<=Math.floor(bb[5]/2);z++){const l=C.sg.get((x+512)*1048576+(y+512)*1024+(z+512));if(l)for(const i of l){const sv=C.sv[i];if(sv.st===st)continue;sv.st=st;const q=sv.bb;if(q[0]<=bb[3]&&q[3]>=bb[0]&&q[1]<=bb[4]&&q[4]>=bb[1]&&q[2]<=bb[5]&&q[5]>=bb[2])r.push(i)}}return r};
  function narrow(A,B){if(A.sv||B.sv){const out=[],tst=(a,i,b,j)=>{const dx=a.pos[0]-b.pos[0],dy=a.pos[1]-b.pos[1],dz=a.pos[2]-b.pos[2],rr=a.rad+b.rad;if(dx*dx+dy*dy+dz*dz>rr*rr)return;const c=narrow1(a,b);if(c)for(const k of c){k.sa=A.sv?i:-1;k.sb=B.sv?j:-1;out.push(k)}};
    if(A.sv&&!B.sv){const bb=B.bb||aabb(B);for(const i of nearSubs(A,bb))tst(A.sv[i],i,B,-1)}
    else if(B.sv&&!A.sv){const bb=A.bb||aabb(A);for(const j of nearSubs(B,bb))tst(A,-1,B.sv[j],j)}
    else{const ab=A.bb||aabb(A);for(let j=0;j<B.sv.length;j++){const b=B.sv[j],q=b.bb;if(q[0]>ab[3]||q[3]<ab[0]||q[1]>ab[4]||q[4]<ab[1]||q[2]>ab[5]||q[5]<ab[2])continue;for(const i of nearSubs(A,q))tst(A.sv[i],i,b,j)}}
    if(!out.length)return null;if(out.length>14){out.sort((x,y)=>y.d-x.d);out.length=14}return out}
    return narrow1(A,B)}
  // convex-hull SAT (face normals of both + box axes); contacts are the deepest vertices of each shape
  function hullVerts(X){if(!X.hull){const o=[];for(let m=0;m<8;m++)o.push(add(X.pos,mv(X.R,[(m&1?1:-1)*X.h[0],(m&2?1:-1)*X.h[1],(m&4?1:-1)*X.h[2]])));return o}return X.hull.v.map(v=>add(X.pos,mv(X.R,v)))}
  function hullAxes(X){const o=[];if(!X.hull){for(let i=0;i<3;i++)o.push([X.R[i],X.R[3+i],X.R[6+i]])}else for(const n of X.hull.n)o.push(mv(X.R,n));return o}
  function hullTest(A,B){const va=hullVerts(A),vb=hullVerts(B),t=sub(B.pos,A.pos);let best=1e9,bn=null;
    for(const ax of hullAxes(A).concat(hullAxes(B))){let n=ax;if(dot(n,t)<0)n=[-n[0],-n[1],-n[2]];let ma=-1e9,mb=1e9;for(const v of va){const d=dot(n,v);if(d>ma)ma=d}for(const v of vb){const d=dot(n,v);if(d<mb)mb=d}
      const pen=ma-mb;if(pen<0)return null;if(pen<best){best=pen;bn=n}}
    const mb=Math.min(...vb.map(v=>dot(bn,v))),ma=Math.max(...va.map(v=>dot(bn,v))),out=[],tol=.03;
    for(const v of va){const d=dot(bn,v)-mb;if(d>-tol&&len(sub(v,B.pos))<=B.rad+.1)out.push({p:v,n:bn,d:Math.max(0,d)})}
    for(const v of vb){const d=ma-dot(bn,v);if(d>-tol&&len(sub(v,A.pos))<=A.rad+.1)out.push({p:v,n:bn,d:Math.max(0,d)})}
    if(!out.length)out.push({p:mul(add(A.pos,B.pos),.5),n:bn,d:best});
    out.sort((x,y)=>y.d-x.d);if(out.length>4)out.length=4;return out}
  function narrow1(A,B){if(A.shape==='ball'&&B.shape==='ball'){const d=sub(B.pos,A.pos),l=len(d);if(l>=A.r+B.r)return null;const n=l>1e-6?mul(d,1/l):[0,0,1];return[{p:add(A.pos,mul(n,A.r)),n,d:A.r+B.r-l}]}
    if((A.hull||B.hull)&&A.shape==='box'&&B.shape==='box')return hullTest(A,B);
    if(A.shape==='box'&&B.shape==='box')return boxBox(A,B);
    if(A.shape==='ball'){const c=ballBox(A,B);return c&&c.map(k=>({...k,n:mul(k.n,-1)}))}
    return ballBox(B,A)}
  function groundContacts(b){const out=[];if(b.sv){b.sv.forEach((q,i)=>{if(q.pos[2]-q.rad>.01)return;{const R=q.R,P=q.pos,h=q.h;if(q.hull){for(const v of q.hull.v){const w=add(P,mv(R,v));if(w[2]<.005)out.push({p:[w[0],w[1],0],n:[0,0,1],d:-w[2],sa:i})}return}for(let m=0;m<8;m++){const sx=m&1?1:-1,sy=m&2?1:-1,sz=m&4?1:-1,a=sx*h[0],b2=sy*h[1],c=sz*h[2],vz=P[2]+R[6]*a+R[7]*b2+R[8]*c;if(vz<.005)out.push({p:[P[0]+R[0]*a+R[1]*b2+R[2]*c,P[1]+R[3]*a+R[4]*b2+R[5]*c,0],n:[0,0,1],d:-vz,sa:i})}}});if(out.length>16){out.sort((x,y)=>y.d-x.d);out.length=16}return out}
    if(b.shape==='ball'){if(b.pos[2]<b.r)out.push({p:[b.pos[0],b.pos[1],0],n:[0,0,1],d:b.r-b.pos[2]});return out}
    if(b.hull){for(const v of b.hull.v){const w=add(b.pos,mv(b.R,v));if(w[2]<.005)out.push({p:[w[0],w[1],0],n:[0,0,1],d:-w[2]})}return out}
    {const R=b.R,P=b.pos,h=b.h;for(let m=0;m<8;m++){const a=(m&1?1:-1)*h[0],b2=(m&2?1:-1)*h[1],c=(m&4?1:-1)*h[2],vz=P[2]+R[6]*a+R[7]*b2+R[8]*c;if(vz<.005)out.push({p:[P[0]+R[0]*a+R[1]*b2+R[2]*c,P[1]+R[3]*a+R[4]*b2+R[5]*c,0],n:[0,0,1],d:-vz})}}return out}
  const brk=(b,imp)=>{if(b.tool||b.gone)return;
    if(b.static){}
    else{const br=(b.kind==='slab'||b.kind==='roof')&&b.m>600?.32:b.kind==='wall'&&b.m>250?.6:1;if(imp>b.brk*5*fm()*br&&b.m>120&&bodies.length<o.maxBodies*((b.kind==='slab'||b.kind==='roof')?1.25:1))frag(b,imp>b.brk*10*fm()*br?3:1,null)}};
  // a thin plate (window frame, wall slab, door) cannot stay balanced on its edge: tip it over before it may sleep
  const topple=b=>{if(b.sub||b.small||b.shape==='ball'||(b.nud||0)>=4||b.pos[2]>200)return false;const h=b.h,R=b.R;if(!R)return false;
    let i=0;if(h[1]<h[i])i=1;if(h[2]<h[i])i=2;const mx=Math.max(h[0],h[1],h[2]);if(h[i]>mx*.22||mx<.35)return false;
    const ax=R[i],ay=R[3+i],az=R[6+i],hh=Math.hypot(ax,ay);if(Math.abs(az)>.55||hh<.05)return false;
    const k=(az>=0?-1:1)*(1.1+Math.random()*.5)/hh;b.w=[b.w[0]-ay*k,b.w[1]+ax*k,b.w[2]];b.v[2]+=.25;b.asleep=false;b.sleep=0;b.nud=(b.nud||0)+1;return true};
  sim.step=function(dt){
    sim.t+=dt;const T0=performance.now();
    for(let n=0;n<4&&fq.length;n++){const e=fq.shift();fragNow(e[0],e[1],e[2])}
    const dyn=bodies.filter(b=>!b.static&&!b.gone);
    let na=0;for(const b of dyn)if(!b.asleep)na++;sim.nAwake=na;
    for(const b of dyn){if(b.asleep)continue;b.v[2]-=GRAV*dt;const dv=1-.08*dt,dw=1-.5*dt;b.v=mul(b.v,dv);b.w=mul(b.w,dw)}
    for(const l of hash.values()){l.length=0;AP.push(l)}hash.clear();const big=[];
    // a part that spans many cells (a fallen floor, a chunk of storey) stays out of the grid: walking its cells costs more than
    // checking its box against the list of everything else
    for(const b of dyn){const bb=b.bb=aabb(b);if((Math.floor(bb[3]/CS)-Math.floor(bb[0]/CS)+1)*(Math.floor(bb[4]/CS)-Math.floor(bb[1]/CS)+1)*(Math.floor(bb[5]/CS)-Math.floor(bb[2]/CS)+1)>BIGC){b.big=true;big.push(b);continue}
      b.big=false;cells(bb,k=>{let l=hash.get(k);if(!l)hash.set(k,l=AP.pop()||[]);l.push(b)})}
    // parts that were standing when the grid of standing parts was made and have since come loose are dropped from it now and then
    {let ns=0;for(const b of bodies)if(b.static&&!b.gone)ns++;if(ns<(sim.nSt||0)*.9&&sim.t-(sim.shT||0)>.5){sim.shT=sim.t;shash.clear();for(const b of bodies)if(b.static&&!b.gone)putS(b);sim.nSt=ns}else if(!sim.nSt)sim.nSt=ns}
    const T1=performance.now();contacts=[];let stamp=sim.stamp||0;
    // test hook: list every pair the broad phase looks at, to check it against looking at every pair
    const PV=sim.pairCheck?new Set():null,W0=PV?dyn.filter(b=>!b.asleep):null,S0=PV?bodies.filter(b=>!b.gone&&b.bb).map(b=>[b,b.static]):null;
    const pair=(A,B)=>{
      const bb=A.bb,bb2=B.bb;if(bb[0]>bb2[3]||bb2[0]>bb[3]||bb[1]>bb2[4]||bb2[1]>bb[4]||bb[2]>bb2[5]||bb2[2]>bb[5])return;
      if(PV)PV.add(A.id<B.id?A.id*4194304+B.id:B.id*4194304+A.id);
      if(A.asleep&&B.asleep)return;
      if(A.small&&B.small||sim.lv>=2&&A.m<500&&B.m<500&&!A.sub&&!B.sub&&!A.tool&&!B.tool)return;
      if(A.grp&&A.grp===B.grp&&sim.t-Math.max(A.t0,B.t0)<1.2)return;
      if(A.sq===B&&sim.t-A.sqT<2||B.sq===A&&sim.t-B.sqT<2)return;
      {const dx=A.pos[0]-B.pos[0],dy=A.pos[1]-B.pos[1],dz=A.pos[2]-B.pos[2],ra=A.rad,rb=B.rad;if(dx*dx+dy*dy+dz*dz>(ra+rb)*(ra+rb))return}
      const cs=narrow(A,B);if(!cs)return;
      if(B.static&&!B.tool&&!A.tool||B.static&&A.tool){const cl=dot(A.v,cs[0].n);let est=Math.max(0,cl-1.1)*A.m;if(est>0){const hk=A.id+'>'+B.id;if(sim.t-(sim.hit[hk]||-9)<.5)est=0;else sim.hit[hk]=sim.t}if(!B.tool&&est>0)dmgIn(B,est*.9);if(!B.tool&&est>0)shade(B);if(!B.tool&&!wallBreak(B)&&B.wall&&o.brick&&!o.studs&&B.dmg>=B.hpMax*LAYER.plaster&&bodies.length+40<o.maxBodies)brickify(B);else if(!B.tool&&wallBreak(B)){const parts=crumble(B);if(parts.length){for(const x of parts){free(x);x.v=add(x.v,mul(A.v,.3+Math.random()*.3))}}else free(B);if(B.m>120&&est>B.brk*6*fm()&&bodies.length<o.maxBodies)frag(B,est>B.brk*14?3:2,null)}}
      if(A.asleep&&wakes(B,A)){A.asleep=false;A.sleep=0}if(B.asleep&&wakes(A,B)){B.asleep=false;B.sleep=0}
      const wf=(A.weld&&A.weld.has(B))||(B.weld&&B.weld.has(A))||(A.fam&&A.fam===B.fam);
      // parts that already overlapped when they came loose (a wall through a floor, two roof slopes at the ridge) are not
      // shot apart: the overlap they start with is allowed and shrinks as they separate. An overlap made by moving into each
      // other this step (at most the closing speed times the step) is pushed out as usual.
      let dm=0;for(const c of cs)if(c.d>dm)dm=c.d;const pk=A.id<B.id?A.id*4194304+B.id:B.id*4194304+A.id;let ov=OVL.get(pk);
      if(!ov||sim.t-ov.t>.12){const n=cs[0].n,vn=Math.abs((B.v[0]-A.v[0])*n[0]+(B.v[1]-A.v[1])*n[1]+(B.v[2]-A.v[2])*n[2]);ov={al:dm>.03&&dm>vn*dt*1.6+.02?dm-.01:0,t:sim.t};OVL.set(pk,ov)}
      else{ov.al=Math.min(ov.al,Math.max(0,dm-.01));ov.t=sim.t}
      for(const c of cs){if(wf&&c.d>.3)continue;contacts.push({A,B,p:c.p,n:c.n,d:c.d,sa:c.sa,sb:c.sb,al:ov.al,pk})}}
    // who is awake is fixed for the whole loop: a part woken by an earlier pair is still found by the awake parts that touch it
    let statics=null;for(const b of dyn)b.aw=!b.asleep;
    for(const A of dyn){if(!A.aw)continue;stamp++;const bb=A.bb;
      if(!A.big){for(let cx=Math.floor(bb[0]/CS);cx<=Math.floor(bb[3]/CS);cx++)for(let cy=Math.floor(bb[1]/CS);cy<=Math.floor(bb[4]/CS);cy++)for(let cz=Math.floor(bb[2]/CS);cz<=Math.floor(bb[5]/CS);cz++){const k=key(cx,cy,cz);
        for(let pass=0;pass<2;pass++){const l=pass?shash.get(k):hash.get(k);if(!l)continue;
          for(let q=0;q<l.length;q++){const B=l[q];if(B===A||B.stp===stamp||B.gone)continue;if(pass&&!B.static)continue;B.stp=stamp;
            if(!B.static&&B.aw&&B.id<A.id)continue;pair(A,B)}}}}
      else{// a big part checks the standing parts and the resting ones itself; moving small parts find it in the big list
        if(!statics)statics=bodies.filter(b=>b.static&&!b.gone&&b.bb);
        for(const B of statics)if(B.static)pair(A,B);
        for(const B of dyn)if(!B.aw&&!B.big&&!B.gone)pair(A,B)}
      for(const B of big){if(B===A||B.gone||A.big&&B.aw&&B.id<A.id)continue;pair(A,B)}}
    if(PV){let miss=0,tot=0;const inSh=new Set();for(const l of shash.values())for(const b of l)inSh.add(b);
      for(const X of W0){if(X.gone)continue;const a=X.bb;for(const [Y,st] of S0){if(Y===X||Y.gone||st&&!inSh.has(Y)&&!X.big)continue;const c=Y.bb;if(a[0]>c[3]||c[0]>a[3]||a[1]>c[4]||c[1]>a[4]||a[2]>c[5]||c[2]>a[5])continue;tot++;if(!PV.has(X.id<Y.id?X.id*4194304+Y.id:Y.id*4194304+X.id))miss++}}
      sim.pairCheck={tot,miss,big:big.length}}
    if(sim.t-(sim.ovlT||0)>1){sim.ovlT=sim.t;for(const [k,v] of OVL)if(sim.t-v.t>.5)OVL.delete(k)}
    sim.stamp=stamp;
    for(const A of dyn){if(A.asleep)continue;if(A.bb[2]<.2||A.shape==='ball')for(const c of groundContacts(A))contacts.push({A:GROUND,B:A,p:c.p,n:c.n,d:c.d,sb:c.sa})}
    if(sim.hinges.length)sim.hinges=sim.hinges.filter(H=>{const X=H.X;if(X.gone||X.static||H.torn||sim.t-H.t0>4||H.sup.some(a=>!a.static||a.gone)){X.hinged=null;return false}
      const dq=Math.min(1,Math.abs(X.q[0]*H.q0[0]+X.q[1]*H.q0[1]+X.q[2]*H.q0[2]+X.q[3]*H.q0[3]));if(2*Math.acos(dq)>1.05){X.hinged=null;return false}
      X.asleep=false;X.sleep=0;for(let i=0;i<2;i++){const p=add(X.pos,mv(X.R,H.la[i]));contacts.push({A:GROUND,B:X,p,n:[0,0,1],d:0,jt:sub(p,H.wa[i]),H})}return true});
    // what is touching something this step (only those may fall asleep: a part in free fall never does)
    for(const c of contacts){if(c.A!==GROUND)c.A.tc=sim.t;c.B.tc=sim.t}
    // solve
    const T2=performance.now();
    const h=dt,fillDir=(c,k,dx,dy,dz,rax,ray,raz,rbx,rby,rbz)=>{const J=c.J,o=k*17,A=c.A,B=c.B,ia=c.ia,ib=c.ib2;J[o]=dx;J[o+1]=dy;J[o+2]=dz;
      const a0=ray*dz-raz*dy,a1=raz*dx-rax*dz,a2=rax*dy-ray*dx,b0=rby*dz-rbz*dy,b1=rbz*dx-rbx*dz,b2=rbx*dy-rby*dx;J[o+3]=a0;J[o+4]=a1;J[o+5]=a2;J[o+6]=b0;J[o+7]=b1;J[o+8]=b2;
      let kk=ia+ib;
      if(ia){const M=A.iw,w0=M[0]*a0+M[1]*a1+M[2]*a2,w1=M[3]*a0+M[4]*a1+M[5]*a2,w2=M[6]*a0+M[7]*a1+M[8]*a2;J[o+9]=w0;J[o+10]=w1;J[o+11]=w2;kk+=a0*w0+a1*w1+a2*w2}
      if(ib){const M=B.iw,w0=M[0]*b0+M[1]*b1+M[2]*b2,w1=M[3]*b0+M[4]*b1+M[5]*b2,w2=M[6]*b0+M[7]*b1+M[8]*b2;J[o+12]=w0;J[o+13]=w1;J[o+14]=w2;kk+=b0*w0+b1*w1+b2*w2}
      J[o+15]=kk||1;J[o+16]=0};
    let ci=0;for(const c of contacts){const A=c.A,B=c.B,p=c.p,n=c.n;c.ia=imv(A);c.ib2=imv(B);c.J=JPOOL[ci]||(JPOOL[ci]=new Float64Array(51));c.J.fill(0);ci++;
      const rax=p[0]-A.pos[0],ray=p[1]-A.pos[1],raz=p[2]-A.pos[2],rbx=p[0]-B.pos[0],rby=p[1]-B.pos[1],rbz=p[2]-B.pos[2];
      let t1x,t1y,t1z;if(Math.abs(n[0])<.9){t1x=0;t1y=n[2];t1z=-n[1]}else{t1x=-n[2];t1y=0;t1z=n[0]}const l1=Math.hypot(t1x,t1y,t1z)||1;t1x/=l1;t1y/=l1;t1z/=l1;
      const t2x=n[1]*t1z-n[2]*t1y,t2y=n[2]*t1x-n[0]*t1z,t2z=n[0]*t1y-n[1]*t1x;
      fillDir(c,0,n[0],n[1],n[2],rax,ray,raz,rbx,rby,rbz);fillDir(c,1,t1x,t1y,t1z,rax,ray,raz,rbx,rby,rbz);fillDir(c,2,t2x,t2y,t2z,rax,ray,raz,rbx,rby,rbz);
      const J=c.J,vn=(B.v[0]-A.v[0])*n[0]+(B.v[1]-A.v[1])*n[1]+(B.v[2]-A.v[2])*n[2]+B.w[0]*J[6]+B.w[1]*J[7]+B.w[2]*J[8]-A.w[0]*J[3]-A.w[1]*J[4]-A.w[2]*J[5];
      // only a small push-out goes into the velocity (more makes parts jump off each other and off the ground); the rest of a
      // deep overlap is taken out by moving the parts apart after the solve, which adds no speed. Masonry barely bounces.
      c.bias=Math.min(.5,.2*Math.max(0,c.d-(c.al||0)-.008)/h)+(vn<-3?Math.min(.5,-.05*vn):0);c.mu=Math.sqrt(muOf(A)*muOf(B));
      if(c.jt){const e=c.jt;c.bias=0;c.b3=[0,1,2].map(k=>{const o=k*17;return Math.max(-3,Math.min(3,-.3*(e[0]*J[o]+e[1]*J[o+1]+e[2]*J[o+2])/h))})}}
        const NIT=Math.max(2,(contacts.length>900?3:contacts.length>450?4:6)-(sim.lv||0));for(let it=0;it<NIT;it++)for(const c of contacts){const J=c.J,ia=c.ia,ib=c.ib2,av=c.A.v,aw=c.A.w,bv=c.B.v,bw=c.B.w;
      for(let k=0;k<3;k++){const o=k*17,dx=J[o],dy=J[o+1],dz=J[o+2];
        const vr=(bv[0]-av[0])*dx+(bv[1]-av[1])*dy+(bv[2]-av[2])*dz+bw[0]*J[o+6]+bw[1]*J[o+7]+bw[2]*J[o+8]-aw[0]*J[o+3]-aw[1]*J[o+4]-aw[2]*J[o+5];
        let l;if(c.jt){l=(-vr+c.b3[k])/J[o+15];J[o+16]+=l}
        else if(k===0){l=(-vr+c.bias)/J[15];const nl=Math.max(0,J[16]+l);l=nl-J[16];J[16]=nl}
        else{const mx=c.mu*J[16];l=-vr/J[o+15];const nt=Math.max(-mx,Math.min(mx,J[o+16]+l));l=nt-J[o+16];J[o+16]=nt}
        if(!l)continue;
        if(ia){const q=ia*l;av[0]-=q*dx;av[1]-=q*dy;av[2]-=q*dz;aw[0]-=J[o+9]*l;aw[1]-=J[o+10]*l;aw[2]-=J[o+11]*l}
        if(ib){const q=ib*l;bv[0]+=q*dx;bv[1]+=q*dy;bv[2]+=q*dz;bw[0]+=J[o+12]*l;bw[1]+=J[o+13]*l;bw[2]+=J[o+14]*l}}}
    for(const c of contacts){c.ln=c.J[16];if(c.jt){const J=c.J;c.ln=0;if(Math.hypot(J[16],J[33],J[50])>c.B.m*GRAV*h*2.5)c.H.torn=true}}
    const T3=performance.now();
    // impacts break things (static parts tear loose, loose chunks shatter)
    const impact=new Map();for(const c of contacts){for(const b of[c.A,c.B])if(b!==GROUND)impact.set(b,(impact.get(b)||0)+c.ln)}
    const touchedBy=new Map();for(const c of contacts){if(c.A!==GROUND&&c.B!==GROUND){touchedBy.set(c.A,c.B);touchedBy.set(c.B,c.A)}}
    {const sh=new Map();for(const c of contacts){if(c.A.sub&&c.sa>=0)(sh.get(c.A)||sh.set(c.A,new Map()).get(c.A)).set(c.sa,((sh.get(c.A).get(c.sa))||0)+c.ln);if(c.B.sub&&c.sb>=0)(sh.get(c.B)||sh.set(c.B,new Map()).get(c.B)).set(c.sb,((sh.get(c.B).get(c.sb))||0)+c.ln)}
     for(const [C,mp] of sh){if(sim.t-C.t0<.35)continue;let tot=0;for(const v of mp.values())tot+=v;if(C.mem.length>=8&&sim.t-C.t0>.8&&tot>C.m*9&&splitChunk(C,mp,tot>C.m*14&&C.mem.length>=24))continue;const bad=[];for(const [i,v] of mp){const e=C.mem[i];if(e&&v>e.b.m*4.5*CHUNK_TOUGH)bad.push([v/e.b.m,e])}if(bad.length>=3&&C.mem.length>=10&&sim.t-C.t0>.8&&splitChunk(C,mp,false))continue;if(bad.length){bad.sort((x,y)=>y[0]-x[0]);shed(C,bad.slice(0,3).map(x=>x[1]),true)}}}
    // crushing: a heavy part pressing down on a much lighter loose one (a storey settling on the rubble of the one below) breaks
    // it up, and bits that are already small are squeezed out sideways instead of propping the storey up
    {const crushed=new Set();for(const c of contacts){if(c.jt||c.A===GROUND)continue;let H=c.A,L=c.B;if(H.m<L.m){H=c.B;L=c.A}
        if(L.static||L.tool||L.gone||crushed.has(L)||H.m<3000||H.m<L.m*6||c.n[2]*(H===c.B?1:-1)<.55||c.ln<L.m*GRAV*h*4)continue;crushed.add(L);
        if(L.m>150||L.sv){if(!L.sv&&bodies.length<o.maxBodies)frag(L,2,null)}
        else{L.sq=H;L.sqT=sim.t;const a=Math.random()*6.283,sp=.8+Math.random()*1.2;L.v=[Math.cos(a)*sp,Math.sin(a)*sp,Math.random()*.6];L.asleep=false;L.sleep=0;
          if(room(20)&&frand()<.3)pfx({k:'dust',x:c.p[0],y:c.p[1],z:Math.max(.1,c.p[2]),vx:L.v[0],vy:L.v[1],r:.4,r1:rnd(1.2,2),life:rnd(1.4,2.2),buoy:.2,drag:1.5,c:[176,170,160],a:.45})}}
      sim.nCrush=(sim.nCrush||0)+crushed.size}
    for(const [b,imp] of impact){if(!b.static&&b.m>450&&imp>b.m*2.6&&room(30)&&sim.t-(b.dustT||-9)>.45){b.dustT=sim.t;if(b.m>1500)plume(b.pos[0],b.pos[1],Math.max(0,b.bb[2]),1);const rr=Math.min(5,1.5+b.m/6000),x=b.pos[0],y=b.pos[1],z=Math.max(0,b.bb[2]);pfx({k:'dust',x,y,z,r:rr*.45,r1:rr*1.25,life:rnd(1.8,2.8),buoy:.25,drag:1,c:[175,170,160],a:.45});if(z<.7&&room(12))dustRing(x,y,.3,5+Math.min(4,b.m/3000|0),1.5+Math.min(4,imp/b.m*.3),rr*.55);if(room(10))chips(x,y,z+.2,4+Math.min(8,b.m/1500|0),2.5+Math.min(5,imp/b.m*.4),[rgbOf(b)],.7);if(b.mem&&room(20))jets(b,1.6);else if((b.kind==='slab'||b.kind==='roof')&&z>1.2&&room(16))jets(b)}
      if(b.static){const o2=touchedBy.get(b);if(o2&&!o2.static&&o2.m>=b.m*.3)brk(b,imp*Math.min(1,o2.m/b.m*1.2+.2))}else if(imp>b.brk*5)brk(b,imp)}
    // split push-out: what the velocity bias does not cover is corrected in position, the lighter part moving more
    {const PP=new Map();for(const c of contacts){if(c.jt)continue;const pen=c.d-(c.al||0)-.01-c.bias*h;if(pen<=.003)continue;const k=c.pk||(c.A===GROUND?-c.B.id-1:0);const e=PP.get(k);
        if(!e||pen>e.pen)PP.set(k||PP.size+1e12,{c,pen})}
      const mvb=new Map(),acc=(b,v)=>{let a=mvb.get(b);if(!a)mvb.set(b,a=[0,0,0]);a[0]+=v[0];a[1]+=v[1];a[2]+=v[2]};
      for(const {c,pen} of PP.values()){const A=c.A,B=c.B,ia=A===GROUND||A.static||A.asleep||A.gone?0:A.im,ib=B.static||B.asleep||B.gone?0:B.im,s=ia+ib;if(!s)continue;const k=Math.min(.05,pen*.35)/s,n=c.n;
        if(ia)acc(A,[-n[0]*k*ia,-n[1]*k*ia,-n[2]*k*ia]);if(ib)acc(B,[n[0]*k*ib,n[1]*k*ib,n[2]*k*ib])}
      for(const [b,a] of mvb){const l=len(a);const f=l>.06?.06/l:1;b.pos=[b.pos[0]+a[0]*f,b.pos[1]+a[1]*f,b.pos[2]+a[2]*f]}}
    const T4=performance.now();
    // move
    for(const b of dyn){if(b.asleep||b.static||b.gone)continue;
      // rubble resting on something loses its energy quickly (it grinds and crumbles where it touches), so slow rocking and
      // sliding die away instead of keeping the pile awake
      if(!b.tool&&!b.hinged&&sim.t-(b.tc??-9)<.05){const v2=b.v[0]*b.v[0]+b.v[1]*b.v[1]+b.v[2]*b.v[2],w2=b.w[0]*b.w[0]+b.w[1]*b.w[1]+b.w[2]*b.w[2];
        if(v2<2.25&&w2<4){const kv=1-2.2*dt,kw=1-4.5*dt;b.v[0]*=kv;b.v[1]*=kv;if(b.v[2]>0)b.v[2]*=kv;b.w[0]*=kw;b.w[1]*=kw;b.w[2]*=kw}}
      b.pos=add(b.pos,mul(b.v,dt));const w=b.w,q=b.q,dq=[-.5*(w[0]*q[1]+w[1]*q[2]+w[2]*q[3]),.5*(w[0]*q[0]+w[1]*q[3]-w[2]*q[2]),.5*(w[1]*q[0]+w[2]*q[1]-w[0]*q[3]),.5*(w[2]*q[0]+w[0]*q[2]-w[1]*q[1])];
      const nq=[q[0]+dq[0]*dt,q[1]+dq[1]*dt,q[2]+dq[2]*dt,q[3]+dq[3]*dt],l=Math.hypot(...nq)||1;b.q=nq.map(x=>x/l);b.R=q2R(b.q);setW(b);
      if(!Number.isFinite(b.pos[0]+b.pos[1]+b.pos[2])){b.gone=true;for(const k of b.kids)pcs[k.pi].hide=true;continue}
      const sp=len(b.v)+len(b.w)*(b.sub?1:Math.max(b.h[0],b.h[1],b.h[2])*.5);if(sp<(b.small?(sim.nAwake>350?1.8:.9):b.sub?.35:.7)*(1+(sim.lv||0)*.7)&&b.pos[2]<200&&(b.tool||sim.t-(b.tc??-9)<.15)){b.sleep+=dt;if(b.sleep>(b.small?.1:.25)/(1+(sim.lv||0)*.5)&&!b.tool){if(!topple(b)){b.asleep=true;b.v=[0,0,0];b.w=[0,0,0]}}else if(b.sleep>2.5&&b.tool){b.asleep=true;b.v=[0,0,0];b.w=[0,0,0]}}else b.sleep=0;
      sync(b)}
    // floaters: a part that came to rest in mid-air (what held it up fell away) is woken so it drops
    if(sim.t-(sim.swT||0)>.45){sim.swT=sim.t;const cand=[];
      for(const b of bodies){if(b.gone||b.tool||b.sub&&false||b.kind==='rebar'||!b.bb||b.bb[2]<.45)continue;if(b.static||!b.asleep)continue;cand.push(b)}
      // a chunk's bounding box is loose (a whole upper block spans the hole under it), so chunks are judged by their member boxes
      const mboxes=c=>{if(c.mbT===sim.swT)return c.mb;const L=[],R=c.R;for(const e of c.mem){const M=mm(R,e.R),o=add(c.pos,mv(R,e.cr)),h=e.b.h,ex=Math.abs(M[0])*h[0]+Math.abs(M[1])*h[1]+Math.abs(M[2])*h[2],ey=Math.abs(M[3])*h[0]+Math.abs(M[4])*h[1]+Math.abs(M[5])*h[2],ez=Math.abs(M[6])*h[0]+Math.abs(M[7])*h[1]+Math.abs(M[8])*h[2];L.push([o[0]-ex,o[1]-ey,o[2]-ez,o[0]+ex,o[1]+ey,o[2]+ez])}c.mb=L;c.mbT=sim.swT;return L};
      const held=(q0,self)=>{const x0=q0[0]+.02,y0=q0[1]+.02,x1=q0[3]-.02,y1=q0[4]-.02,lo=q0[2]-.3;
        for(const c of bodies){if(c===self||c.gone||c.tool||!c.bb)continue;const q=c.bb;if(q[2]>q0[2]+.1||q[5]<lo||q[0]>x1||q[3]<x0||q[1]>y1||q[4]<y0)continue;
          if(!(c.sub&&c.mem&&c.mem.length&&!c.static))return true;
          for(const m of mboxes(c)){if(m[2]>q0[2]+.1||m[5]<lo||m[0]>x1||m[3]<x0||m[1]>y1||m[4]<y0)continue;return true}}
        return false};
      for(const b of cand){let sup;
        if(b.sub&&b.mem&&b.mem.length){const mb=mboxes(b);let low=1e9;for(const m of mb)if(m[2]<low)low=m[2];sup=low<.45;if(!sup)for(const m of mb){if(m[2]>low+.6)continue;if(held(m,b)){sup=true;break}}}
        else sup=held(b.bb,b);
        if(!sup){b.asleep=false;b.sleep=0}}
      // a big chunk that stands on only a small part of its underside, with its weight out beyond it (what held the other end has gone),
      // would tip and slide off. Chunks that sit still, awake or asleep, are checked: the centre of mass must be over what holds them up
      for(const C of bodies){if(C.gone||C.tool||C.static||!C.sub||!C.mem||C.mem.length<2||C.hinged||(C.tipN||0)>=5||sim.t-(C.tipT||-9)<1.2)continue;
        if(len(C.v)+len(C.w)>.5)continue;const mb=mboxes(C);let low=1e9;for(const m of mb)if(m[2]<low)low=m[2];if(low<.45)continue;
        let a0=1e9,b0=1e9,a1=-1e9,b1=-1e9,n=0;
        for(const m of mb){if(m[2]>low+1.2)continue;if(held(m,C)){n++;a0=Math.min(a0,m[0]);b0=Math.min(b0,m[1]);a1=Math.max(a1,m[3]);b1=Math.max(b1,m[4])}}
        if(!n)continue;const g=.35;
        if(C.pos[0]<a0-g||C.pos[0]>a1+g||C.pos[1]<b0-g||C.pos[1]>b1+g){C.tipN=(C.tipN||0)+1;C.tipT=sim.t;C.asleep=false;C.sleep=0;
          const dx=C.pos[0]-(a0+a1)/2,dy=C.pos[1]-(b0+b1)/2,l=Math.hypot(dx,dy)||1;C.v=[C.v[0]+dx/l*.9,C.v[1]+dy/l*.9,C.v[2]];wakeNear(C)}}}
    const T5=performance.now();const pf=sim.prof||(sim.prof={n:0,hash:0,narrow:0,solve:0,impact:0,move:0});pf.n++;pf.hash+=T1-T0;pf.narrow+=T2-T1;pf.solve+=T3-T2;pf.impact+=T4-T3;pf.move+=T5-T4;{const d=T5-T0;sim.ema=(sim.ema||d)*.92+d*.08;sim.lv=sim.ema>13?3:sim.ema>9?2:sim.ema>6?1:0;
      if(sim.lv>=2&&(pf.n%8===0)&&sim.nAwake>(sim.lv>=3?380:520)){const cand=dyn.filter(b=>!b.asleep&&!b.tool&&!b.sub&&!b.gone&&b.small&&sim.t-(b.tc??-9)<.15);cand.sort((x,y)=>(Math.abs(x.v[0])+Math.abs(x.v[1])+Math.abs(x.v[2]))-(Math.abs(y.v[0])+Math.abs(y.v[1])+Math.abs(y.v[2])));const ex=Math.min(cand.length,sim.nAwake-(sim.lv>=3?380:520));for(let i=0;i<ex;i++){const b=cand[i];b.asleep=true;b.v=[0,0,0];b.w=[0,0,0]}}}
    // tools (wrecking balls, dropped objects) vanish after a few seconds so they never end up in the export
    if(sim.toolLife>0)for(const b of bodies)if(b.tool&&!b.gone&&sim.t-b.born>sim.toolLife){b.gone=true;b.static=false;for(const k of b.kids){pcs[k.pi].hide=true;sim.moved.add(k.pi)}}
    for(const p of sim.pendulums){const b=p.b;p.life-=dt;if(p.life<=0||b.gone)continue;const d=sub(b.pos,p.anchor),l=len(d);if(l>p.L){const n=mul(d,1/l);b.pos=add(p.anchor,mul(n,p.L));const vn=dot(b.v,n);if(vn>0)b.v=sub(b.v,mul(n,vn))}b.asleep=false;b.sleep=0;sync(b)}
    sim.pendulums=sim.pendulums.filter(p=>p.life>0);
    for(const f of sim.fx)f.t+=dt;sim.fx=sim.fx.filter(f=>f.t<.5);
    if(sim.dust.length){const L=sim.dust;let j=0;for(let i=0;i<L.length;i++){const q=L[i];q.t+=dt;if(q.t>=q.life)continue;L[j++]=q;
      if(q.vx||q.vy||q.vz||q.g||q.buoy){const dr=q.drag?Math.exp(-q.drag*dt):1;q.vx=q.vx*dr+(q.wind||0)*(1-dr);q.vy*=dr;q.vz=q.vz*dr+((q.buoy||0)-(q.g||0)*GRAV)*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
        if(q.k==='chip'){if(q.z<q.r){q.z=q.r;if(q.vz<-1.2){q.vz=-q.vz*.3;q.vx*=.55;q.vy*=.55}else{q.vx=q.vy=q.vz=0;q.g=0;q.life=Math.min(q.life,q.t+1.2)}}}else if(q.z<.1){q.z=.1;if(q.vz<0)q.vz=0}}}
      L.length=j;let nc=0;for(const q of L)if(q.k==='chip')nc++;sim.nChip=nc}
    // delayed storey collapses
    if(sim.pend.length){const keep=[];for(const e of sim.pend){if(sim.t>=e.t){if(e.solid){const live=e.solid.filter(b=>b.static&&!b.gone);
        for(const b of struct){if(!b.static||b.gone||b.pend||b.nb.length||b.tool||live.includes(b))continue;
          const m=live.find(a=>Math.min(a.bb[3],b.bb[3])-Math.max(a.bb[0],b.bb[0])>-.25&&Math.min(a.bb[4],b.bb[4])-Math.max(a.bb[1],b.bb[1])>-.25&&Math.min(a.bb[5],b.bb[5])-Math.max(a.bb[2],b.bb[2])>-.25);
          if(m){b.nb.push(m);m.nb.push(b);live.push(b)}}const grp=++nid;for(const g of groupChunks(live)){if(g.length>1)hingeUp(chunkify(g,grp));else for(const b of g){const parts=crumble(b);for(const x of parts.length?parts:[b])free(x,[0,0,0]);if(!parts.length)hingeUp(b)}}}for(const b of e.bodies||[])if(b.static){const parts=crumble(b);for(const x of parts.length?parts:[b])free(x,[(Math.random()-.5)*.4,(Math.random()-.5)*.4,0]);if(!parts.length&&b.m>500&&!b.tool)frag(b,2,null)}}else keep.push(e)}sim.pend=keep}
    if(sim.dirty&&(!sim.lastStress||sim.t-sim.lastStress>.25)){sim.lastStress=sim.t;settleStress()}
    // anything newly loose needs a place in the broad phase next step; static ones left the shash
  };
  sim.awake=()=>bodies.filter(b=>!b.static&&!b.asleep&&!b.gone).length;
  sim.stats=()=>({bodies:bodies.filter(b=>!b.gone).length,awake:sim.awake(),mass:Math.round(bodies.filter(b=>!b.gone&&!b.tool).reduce((s,b)=>s+b.m,0)/1000)});
  sim.pieceBody=pi=>byPiece[pi];
  sim.freeze=(keep,opt)=>{const drop=new Set(),deb=new Set();for(const b of bodies){if(b.gone||b.tool||b.decor)continue;if(b.kind==='rubble'||b.kind==='rebar'||(!b.static&&(b.small||(b.m<((b.kind==='slab'||b.kind==='roof')?1500:4200)))))for(const k of b.kids)deb.add(k.pi)}
    for(const b of bodies)if(b.gone||(b.tool&&(!b.keep||!keep)))for(const k of b.kids)drop.add(k.pi);
    const out=[];pcs.forEach((p,i)=>{if(drop.has(i)||p.hide)return;const q={...p};if(rawColour[i]!==undefined)q.colour=rawColour[i];if(deb.has(i))q.deb=true;out.push(q)});return opt&&opt.piles?makePiles(out,opt.amt,opt.join):out};
  sim.settleStart=()=>{};
  if(o.fine)for(const b of bodies.slice())if(b.wall)brickify(b);
  return sim}
return{create,roofShell}
})();
