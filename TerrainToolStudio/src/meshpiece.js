/* --- one-piece meshes: a bridge is a single mesh that follows its curve --- */
// Pieces are unit shapes scaled and turned, so a curved bridge made of them fans open on the outside of
// a bend. A mesh piece lists its own corners instead. Each corner keeps the level it hangs from (0..1,
// like a piece's z0) and a rise in metres above that level: the 3D view's height boost then lifts the
// deck and the ground under the piers alike, so piers always meet the deck.
// A mesh piece: {shape:'mesh', mv:[[east, south, level, rise]...], mf:[[corner indices]...],
// outline (its footprint for the top view), parts (plain boxes, for the paste file and line of sight)}.
const MESHP=(()=>{
  let BOX=null;const unit=()=>BOX||(BOX=solid('box'));
  // at(ux,uy,uz) gives the corner for a unit corner: ux, uz from -0.5 to 0.5 along and across, uy 0 or 1.
  // capStart / capEnd false leave out that end's face, where the next box carries on.
  function addBox(M,at,capStart=true,capEnd=true){
    const B=unit(),base=M.v.length;
    for(const q of B.v)M.v.push(at(q[0],q[1],q[2]));
    for(const f of B.f){const xs=f.map(k=>B.v[k][0]);if(!capStart&&xs.every(x=>x<0))continue;if(!capEnd&&xs.every(x=>x>0))continue;M.f.push(f.map(k=>k+base))}
  }
  // corners in metres as (east, up, south): the axes the unit solids use, so faces wind the same way
  const truePts=(p,mh=maxH())=>p.mv.map(([x,y,a,o])=>[x,a*mh+o,y]);
  function piece(name,colour,M,outline,parts){
    const mh=maxH();let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,h0=1e9,h1=-1e9;
    for(const[x,y,a,o]of M.v){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);const h=a*mh+o;h0=Math.min(h0,h);h1=Math.max(h1,h)}
    return{shape:'mesh',name,colour,mv:M.v,mf:M.f,outline,parts,x:(x0+x1)/2,y:(y0+y1)/2,len:x1-x0,depth:y1-y0,yaw:0,z0:h0/mh,z1:h0/mh,height:h1-h0,lift:0};
  }
  // triangles with their shade: fn(shade, a, b, c), corners as (east, up, south) in metres
  function trisTrue(p,fn){const v=truePts(p);v.forEach((q,i)=>q.i=i);DET.prism({v,f:p.mf},fn)}
  // the 3D view's corners: push(east, south, level, rise, shade)
  function tris(p,push){trisTrue(p,(s,...t)=>{for(const q of t){const c=p.mv[q.i];push(c[0],c[1],c[2],c[3],s)}})}
  // a mesh part for the Unreal exports, in centimetres from (ox, oy, oz) and turned by rot
  function part(p,ox,oy,oz,rot=0){const mh=maxH(),c=Math.cos(rot),s=Math.sin(rot);
    return{faces:p.mf,colour:p.colour,collide:true,points:p.mv.map(([x,y,a,o])=>{const dx=x-ox,dy=y-oy;return[(dx*c+dy*s)*100,(-dx*s+dy*c)*100,(a*mh+o-oz)*100]})}}
  // pieces that only know boxes get the box version
  const boxes=list=>list.flatMap(q=>q.shape==='mesh'?q.parts:[q]);

  function bridge(b,n,parts){
    const mh=maxH(),style=BRIDGES[b.style]||BRIDGES.stone,name=`Bridge${n}_${b.style}`,line=bridgeLine(b,2);
    // points closer than 5 cm would give the deck a kink
    const S=[],L=[];line.S.forEach((q,i)=>{if(!S.length||Math.hypot(q[0]-S[S.length-1][0],q[1]-S[S.length-1][1])>.05){S.push(q);L.push(line.L[i])}});
    const K=S.length,total=line.total;if(K<2)return null;
    const top=s=>{const t=s/total;return lerp(b.ends[0],b.ends[1],t)+b.arch*4*t*(1-t)};
    const across=(a,c)=>{const l=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return[-(c[1]-a[1])/l,(c[0]-a[0])/l]};
    // a mitred cross direction at each point, so the deck keeps its full width round bends
    const R=S.map((p,i)=>{const n1=across(S[Math.max(0,i-1)],S[Math.max(1,i)]),n2=across(S[Math.min(K-2,i)],S[Math.min(K-1,i+1)]);
      let mx=n1[0]+n2[0],my=n1[1]+n2[1];const l=Math.hypot(mx,my)||1;mx/=l;my/=l;const k=1/Math.max(.45,mx*n1[0]+my*n1[1]);
      return{x:p[0],y:p[1],nx:mx*k,ny:my*k,tx:my,ty:-mx,z:top(L[i])/mh}});
    const M={v:[],f:[]},hw=b.width/2;
    // a band along the whole bridge: o0..o1 across, u0..u1 metres above the deck top
    const band=(o0,o1,u0,u1)=>{for(let i=0;i<K-1;i++)addBox(M,(ux,uy,uz)=>{const r=R[ux<0?i:i+1],o=uz<0?o0:o1;return[r.x+r.nx*o,r.y+r.ny*o,r.z,uy?u1:u0]},i===0,i===K-2)};
    band(-hw,hw,-b.thick,0);
    if(b.rail==='solid'){band(hw-.35,hw,0,1);band(-hw,-hw+.35,0,1)}
    else if(b.rail==='rails'){band(hw-.23,hw-.13,1,1.12);band(-hw+.13,-hw+.23,1,1.12);
      for(let i=0,next=0;i<K;i++){if(L[i]<next&&i<K-1)continue;next=L[i]+2.5;const r=R[i];
        for(const o of[hw-.18,-hw+.18]){const cx=r.x+r.nx*o,cy=r.y+r.ny*o;addBox(M,(ux,uy,uz)=>[cx+(r.tx*ux-r.ty*uz)*.15,cy+(r.ty*ux+r.tx*uz)*.15,r.z,uy?1.1:0])}}}
    // piers from the river bed up to the underside of the deck
    if(b.piers){const gap=total/Math.max(1,Math.round(total/b.piers));
      for(let s=gap;s<total-1;s+=gap){let i=0;while(i<K-2&&L[i+1]<s)i++;
        const t=clamp((s-L[i])/((L[i+1]-L[i])||1)),cx=lerp(S[i][0],S[i+1][0],t),cy=lerp(S[i][1],S[i+1][1],t),dir=Math.atan2(S[i+1][1]-S[i][1],S[i+1][0]-S[i][0]);
        const ground=heightAtM(cx,cy)*mh,deck=top(s);if(deck-b.thick-ground<=1)continue;
        const c=Math.cos(dir),sn=Math.sin(dir),l=Math.min(2,b.width*.25),d=b.width*.85;
        addBox(M,(ux,uy,uz)=>{const x=cx+c*ux*l-sn*uz*d,y=cy+sn*ux*l+c*uz*d;return uy?[x,y,deck/mh,-b.thick]:[x,y,(ground-1)/mh,0]})}}
    // an abutment under each end
    [[0,1,0],[K-1,K-2,1]].forEach(([i,j,k])=>{const e=S[i],dir=Math.atan2(S[j][1]-e[1],S[j][0]-e[0]),c=Math.cos(dir),sn=Math.sin(dir),at=[e[0]+c,e[1]+sn];
      const ground=heightAtM(...at)*mh,base=Math.min(ground-1,b.ends[k]-b.thick-1),w=b.width+.4;
      addBox(M,(ux,uy,uz)=>{const x=at[0]+c*ux*2-sn*uz*w,y=at[1]+sn*ux*2+c*uz*w;return uy?[x,y,b.ends[k]/mh,-b.thick]:[x,y,base/mh,0]})});
    const outline=R.map(r=>[r.x-r.nx*hw,r.y-r.ny*hw]).concat(R.map(r=>[r.x+r.nx*hw,r.y+r.ny*hw]).reverse());
    return piece(name,style.colour,M,outline,parts);
  }
  return{addBox,piece,tris,trisTrue,part,boxes,bridge};
})();
