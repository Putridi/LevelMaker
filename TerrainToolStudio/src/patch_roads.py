# Run after patch_water.py: kerbs along roads and city streets, flared junction mouths, and roundabouts.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function kerbPieces(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


NEW = r'''/* --- kerbs, junction mouths and roundabouts --- */
var placeRound=false;
// low kerb blocks along both edges of roads that ask for them, left out where another road crosses
function kerbPieces(out){
  const roads=features.paths.filter(p=>!isDug(p)&&p.kerb&&p.width>=3);if(!roads.length)return;
  const m=mapM(),B=16,key=(x,y)=>Math.floor(x/B)*100003+Math.floor(y/B),grid=new Map();
  for(const p of features.paths){if(isDug(p))continue;for(const q of spline(p.pts,4)){const k=key(q[0],q[1]);(grid.get(k)||grid.set(k,[]).get(k)).push({x:q[0],y:q[1],half:p.width/2,p})}}
  const crossed=(x,y,self)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of grid.get(key(x+i*B,y+j*B))||[])if(q.p!==self&&Math.hypot(q.x-x,q.y-y)<q.half+.4)return true;return false};
  for(const p of roads){
    const S=spline(p.pts,2),off=p.width/2+.12,name=`Road${features.paths.indexOf(p)}_Kerb`;
    for(const side of[-1,1])for(let k=0;k<S.length-1;k+=2){
      const a=S[k],b=S[Math.min(S.length-1,k+2)],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.3)continue;
      const nx=-(b[1]-a[1])/len*off*side,ny=(b[0]-a[0])/len*off*side,A=[a[0]+nx,a[1]+ny],C=[b[0]+nx,b[1]+ny],x=(A[0]+C[0])/2,y=(A[1]+C[1])/2;
      if(x<0||y<0||x>m||y>m||crossed(x,y,p))continue;
      out.push({shape:'box',name,x,y,z0:heightAtM(...A),z1:heightAtM(...C),len:len+.05,depth:.24,height:.35,lift:-.15,yaw:Math.atan2(b[1]-a[1],b[0]-a[0]),colour:'#a7a69f'});
    }
  }
}
// where a road ends on another one, its surface opens out a little so the corner is not a sharp notch
function flareJunctions(roads){
  const cell=cellM();
  for(const r of roads){const p=r.path;if(!p.shape||!p.surface||!r.S||r.S.length<2||p.round)continue;
    for(const e of[r.S[0],r.S[r.S.length-1]]){
      let hit=false;for(const o of roads){if(o===r||!o.path.shape||!o.S)continue;for(const q of o.S)if(Math.hypot(q[0]-e[0],q[1]-e[1])<o.half+r.half+1){hit=true;break}if(hit)break}
      if(!hit)continue;
      const R=r.half*1.5+2,surface=surfaceIndex(p.surface);
      each(e[0]/cell,e[1]/cell,R/cell+1,(i,_,x,y)=>{const d=Math.hypot(x*cell-e[0],y*cell-e[1]);if(d>=R)return;const w=1-sstep(R-cell*1.2,R,d);if(w>0&&w>=surfW[i]){surfW[i]=w;surfM[i]=surface;soft[i]=0}});
    }}
}
// the grass in the middle of a roundabout
function paintIslands(){
  const cell=cellM(),m=mapM();
  for(const p of features.paths){if(!p.round)continue;
    const c=[p.round.u*m,p.round.v*m],R=p.round.r-p.width/2-.4;if(R<1.5)continue;const grass=surfaceIndex('Orchard grass');
    each(c[0]/cell,c[1]/cell,R/cell+1,(i,_,x,y)=>{const d=Math.hypot(x*cell-c[0],y*cell-c[1]);if(d>=R)return;surfW[i]=1;surfM[i]=grass;soft[i]=0;occ[i]=1});
  }
}
// click the map to put a ring road with a grass island there; roads drawn up to it join in
function roundaboutAt(u,v){
  const r=opt.round||(opt.round={radius:14}),m=mapM(),R=r.radius,pts=[];
  for(let i=0;i<=24;i++){const a=i/24*6.2832;pts.push([+clamp((u*m+Math.cos(a)*R)/m,.002,.998).toFixed(6),+clamp((v*m+Math.sin(a)*R)/m,.002,.998).toFixed(6)])}
  pts[24]=pts[0].slice();
  change(()=>{const p={...opt.road,kind:'road',pts,id:newId(),kerb:true,round:{u,v,r:R},smooth:Math.max(opt.road.smooth,60)};strip();features.paths.push(p);relayout(p);sel={type:'paths',o:p}});
  $('fnote').textContent='Roundabout placed. Draw roads up to it to join them in.';
}

/* --- military bases --- */'''
rep('/* --- military bases --- */', NEW)
rep("bridgePieces(out);trenchPieces(out);fieldPieces(out);", "bridgePieces(out);trenchPieces(out);fieldPieces(out);kerbPieces(out);")
rep("for(const r of roads)shapeRoad(r);", "for(const r of roads)shapeRoad(r);\n    flareJunctions(roads);paintIslands();")
rep("tick('Shape the terrain',p,'shape')];", "tick('Shape the terrain',p,'shape'),tick('Kerbs along both edges',p,'kerb')];")
rep("kind:'road',width:s.width,", "kind:'road',kerb:!!c.kerb,width:s.width,")
rep("tick('Line up with the longest edge',c,'align'),", "tick('Kerbs along streets',c,'kerb'),tick('Line up with the longest edge',c,'align'),")
rep("...pathFields(opt[opt.roadKind]),head('Houses along new roads')",
    "...pathFields(opt[opt.roadKind]),head('Roundabout'),range('Radius',8,40,1,(opt.round??={radius:14}),'radius',' m'),el('div',{className:'row'},button('Place a roundabout',()=>{placeRound=true;$('hint').textContent='Click the map where the roundabout should go.'})),head('Houses along new roads')")
rep("function featureDown(p,e){\n  editing=false;lastView=e.target;\n  const u=p[0]/(N-1),v=p[1]/(N-1),m=mapM();",
    "function featureDown(p,e){\n  editing=false;lastView=e.target;\n  const u=p[0]/(N-1),v=p[1]/(N-1),m=mapM();\n  if(tool==='froad'&&placeRound){placeRound=false;roundaboutAt(u,v);return}")
rep("function setTool(t){", "function setTool(t){placeRound=false;")

open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('ok', len(s))
