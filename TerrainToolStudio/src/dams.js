/* --- dams: drawn across a valley like a wall line, then dragged down to set how tall they stand ---
   A dam is a wall of kind 'dam' with a style (w.style), its height above the lowest ground under it (w.depth)
   and an upstream side (worked out from the ground, w.flip turns it round). Only the dam is built: the water
   is left to the engine, and the panel gives the height the water would stand at (the spillway level). */
const DAM_STYLES={
  auto:{label:'Match the area around it'},
  gravity:{label:'Concrete gravity dam (spillway in the middle)',max:120,board:1.5},
  arch:{label:'Concrete arch dam (curves upstream)',max:180,board:1.5},
  earth:{label:'Earth embankment with a rock face and spillway',max:60,board:2},
  stone:{label:'Old stone dam with buttresses and a weir',max:35,board:1},
  timber:{label:'Timber mill dam with a sluice gate',max:4,board:.4},
  gabion:{label:'Gabion steps (rock in wire cages)',max:8,board:.5}};
// which dam each area theme gets when the style is left on "Match the area"
const THEME_DAM={soviet:'gravity',industrial:'gravity',europe:'arch',usa:'earth',usarural:'earth',village:'earth',oldtown:'stone',italy:'stone',sovietrural:'timber',mideast:'gabion',africa:'gabion',military:'gabion'};
const isDam=w=>w&&w.kind==='dam'&&w.style!==undefined;
function damStyle(w){
  if(w.style&&w.style!=='auto'&&DAM_STYLES[w.style])return w.style;
  let th='';try{const m=mapM(),c=w.pts.reduce((s,q)=>[s[0]+q[0]/w.pts.length,s[1]+q[1]/w.pts.length],[0,0]),r=500/m;
    th=DET.themeOf({pts:[[c[0]-r,c[1]-r],[c[0]+r,c[1]-r],[c[0]+r,c[1]+r],[c[0]-r,c[1]+r]]})}catch(e){}
  return THEME_DAM[th]||'earth'}
const damMax=w=>{const S=DAM_STYLES[damStyle(w)];return S.max+S.board};
const DAMCACHE=new Map();
// everything about one dam: its line in metres, the valley floor, the crest and spillway heights, which side is upstream
function damPlan(w){
  const style=damStyle(w),key=[featVersion,mapM(),maxH(),N,JSON.stringify(w.pts),w.depth,w.flip,style].join('|');
  const old=DAMCACHE.get(w);if(old&&old.key===key)return old;
  const m=mapM(),mh=maxH(),S=DAM_STYLES[style],tallest=S.max+S.board,depth=clamp(w.depth||8,1,tallest);
  let line=spline(w.pts,style==='timber'||style==='gabion'?3:5);
  const g=q=>heightAtM(clamp(q[0],0,m),clamp(q[1],0,m))*mh;
  // the lowest ground along the line is the bottom of the valley
  let lo=1e9,at=0;line.forEach((q,i)=>{const h=g(q);if(h<lo){lo=h;at=i}});
  const i0=Math.max(0,at-1),i1=Math.min(line.length-1,at+1),tx=line[i1][0]-line[i0][0],ty=line[i1][1]-line[i0][1],tl=Math.hypot(tx,ty)||1,nx=-ty/tl,ny=tx/tl;
  // upstream is the side where the valley floor is higher, unless turned round
  const probe=s=>[20,45,80].reduce((t,d)=>t+g([line[at][0]+nx*d*s,line[at][1]+ny*d*s]),0);
  let side=probe(1)>=probe(-1)?1:-1;if(w.flip)side=-side;
  const crest=lo+depth,water=Math.max(lo+.3,crest-S.board),warn=[];
  // an arch dam bows upstream across the part of the valley it closes
  if(style==='arch'&&line.length>2){let i0=line.findIndex(q=>g(q)<crest),i1=line.length-1;while(i1>0&&g(line[i1])>=crest)i1--;
    i0=Math.max(0,i0-1);i1=Math.min(line.length-1,i1+1);
    const A=line[i0],B=line[i1],cx=B[0]-A[0],cy=B[1]-A[1],chord=Math.hypot(cx,cy);
    if(chord>4){const bow=chord*.12,n=Math.max(8,Math.ceil(chord/5)),px=-cy/chord*side,py=cx/chord*side,arc=[];
      for(let k=0;k<=n;k++){const t=k/n,b=4*t*(1-t)*bow;arc.push([A[0]+cx*t+px*b,A[1]+cy*t+py*b])}
      line=line.slice(0,i0).concat(arc,line.slice(i1+1))}}
  const ends=[g(line[0]),g(line[line.length-1])];
  if(Math.min(...ends)<water)warn.push(`One end of the dam is ${(water-Math.min(...ends)).toFixed(1)} m below its spillway level: water would run round it. Draw the dam further up the valley sides, or make it lower.`);
  if((w.depth||8)>tallest)warn.push(`${S.label.split(' (')[0]} dams are at most ${tallest} m tall here; pick another style for a taller dam.`);
  const plan={key,style,line,lo,water,crest,depth,side,warn};
  DAMCACHE.set(w,plan);return plan}
// pieces for every dam, in its style
function damPieces(out,w,name,n){
  const P=damPlan(w),mh=maxH(),m=mapM(),g=q=>heightAtM(clamp(q[0],0,m),clamp(q[1],0,m))*mh,style=P.style,L=P.line,Hd=P.crest-P.lo,tag={dam:n};
  const C={gravity:'#a9aba6',arch:'#b4b5ae',earth:'#6f7d4c',stone:'#978d7b',timber:'#7a5c3e',gabion:'#8d8573'}[style];
  const add=o=>out.push({shape:'box',name,colour:C,lift:0,...tag,...o});
  let total=0;const run=[0];for(let s=1;s<L.length;s++){total+=Math.hypot(L[s][0]-L[s-1][0],L[s][1]-L[s-1][1]);run.push(total)}
  // where the spillway or weir goes: the middle of the dam for concrete and stone, near one end for earth
  const spill=s=>{const d=(run[s]+run[s+1])/2;if(style==='gravity'||style==='stone'||style==='timber')return Math.abs(d-total/2)<Math.max(4,total*.07);return false};
  let lastLamp=-1e9,lastBut=-1e9,spillSeg=-1;
  for(let s=0;s<L.length-1;s++){
    const a=L[s],b=L[s+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.05)continue;
    const tx=(b[0]-a[0])/len,ty=(b[1]-a[1])/len,ux=-ty*P.side,uy=tx*P.side,dx=-ux,dy=-uy,yaw=Math.atan2(ty,tx),down=Math.atan2(dy,dx),up=Math.atan2(uy,ux);
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(x<0||y<0||x>m||y>m)continue;
    const low=Math.min(g(a),g(b));if(low>=P.crest-.2)continue;   // the dam runs into the hillside here
    const tall=P.crest-low,sp=spill(s),top=sp?P.water-.1:P.crest,base=(low-2)/mh,H=top-low+2,at=(off,along=0)=>[x+dx*off+tx*along,y+dy*off+ty*along];
    const piece=(o,off=0)=>{const[px,py]=at(off);add({x:px,y:py,z0:base,z1:base,yaw,len:len+.3,...o})};
    // a sloping face: a wedge whose high edge is against the dam at offset 'from' and that falls away to 'width' further out
    const face=(dir,from,width,height,colour)=>{if(width<.2)return;const c=dir>0?down:up,ox=dir>0?dx:ux,oy=dir>0?dy:uy;
      add({shape:'wedge',x:x+ox*(from+width/2),y:y+oy*(from+width/2),z0:base,z1:base,yaw:c,len:width,depth:len+.3,height,colour:colour||C})};
    const lift=v=>v-low+2;
    if(style==='gravity'||style==='arch'){
      const cw=style==='gravity'?Math.max(6,Hd*.08):Math.max(4,Hd*.035),slope=style==='gravity'?tall*.72:Math.max(0,tall*.2-cw*.3);
      piece({depth:cw,height:H});face(1,cw/2,slope,H-1.2,sp?'#8e908b':null);
      if(sp){// the spillway: water spills over a lowered crest under a road bridge
        spillSeg=s;piece({depth:cw,height:.7,lift:lift(P.crest)-.7,colour:'#8f918c'});
        for(const e of[-.45,.45]){const[px,py]=[x+tx*len*e,y+ty*len*e];add({x:px,y:py,z0:base,z1:base,yaw,len:.8,depth:cw,height:lift(P.crest)-.7})}}
      else piece({depth:cw-1,height:.2,lift:H,colour:'#3c3e40'});
      for(const e of[-1,1])piece({depth:.35,height:1.1,lift:sp?lift(P.crest):H},e*(cw/2-.18));
      if(run[s]-lastLamp>30&&!sp){lastLamp=run[s];const[px,py]=at(-(cw/2-.6));add({x:px,y:py,z0:base,z1:base,yaw,len:.2,depth:.2,height:5,lift:H,colour:'#4b4f53'})}
      if(style==='arch'&&s===Math.floor(L.length/2)){const[px,py]=at(-(cw/2+6));add({shape:'cyl',x:px,y:py,z0:base,z1:base,yaw,len:8,depth:8,height:H+.6,colour:'#9fa09a'})}}
    else if(style==='earth'){
      const cw=6;piece({depth:cw,height:H});face(-1,cw/2,tall*2.6,H-.3,'#7b766b');face(1,cw/2,tall*2.2,H-.3);piece({depth:4,height:.2,lift:H,colour:'#a39b88'})}
    else if(style==='stone'){
      const cw=Math.max(3,Hd*.1);piece({depth:cw,height:sp?lift(P.water):H});face(1,cw/2,tall*.45,(sp?lift(P.water):H)-.8);
      if(!sp)for(let t=0;t<len;t+=2.4){const[px,py]=[x+tx*(t-len/2+.5)+dx*(cw/2-.3),y+ty*(t-len/2+.5)+dy*(cw/2-.3)];add({x:px,y:py,z0:base,z1:base,yaw,len:1,depth:.6,height:.9,lift:H})}
      if(run[s]-lastBut>11&&tall>3){lastBut=run[s];add({shape:'wedge',x:x+dx*(cw/2+tall*.4),y:y+dy*(cw/2+tall*.4),z0:base,z1:base,yaw:down,len:tall*.8,depth:2.2,height:H-.5,colour:'#8a8170'})}}
    else if(style==='timber'){
      const cw=2.5+tall*.5,h=sp?lift(P.water)-.5:H;piece({depth:cw,height:h,colour:'#6b4f35'});face(-1,cw/2,tall*1.5,h-.2,'#5e4630');face(1,cw/2,tall*1.2,h-.4,'#857d6e');
      if(sp){for(const e of[-.42,.42])add({x:x+tx*len*e,y:y+ty*len*e,z0:base,z1:base,yaw,len:.35,depth:.35,height:H+1.8,colour:'#5a4532'});piece({depth:.25,height:1.5,lift:lift(P.water)-.4,colour:'#4a3a2a'},-cw/2-.2)}
      piece({depth:1.4,height:.12,lift:H,colour:'#8a6b4a'});piece({depth:.1,height:.1,lift:H+1.1,colour:'#5a4532'},.65)}
    else{// gabion: steps of wire baskets, the top one level with the crest
      const steps=Math.max(1,Math.ceil(tall));for(let k=0;k<steps;k++){const d=1.5+(steps-1-k)*1.1;piece({depth:d,height:1+(k?0:2),lift:k?k+2-(steps-tall):0,colour:k%2?'#857e6d':C},d/2-.75)}}
  }
  // earth dams get a concrete spillway chute down the side, near the end that is still part of the dam
  if(style==='earth'&&L.length>2){let s=-1;for(let i=1;i<L.length-1&&s<0;i++)if(g(L[i])<P.crest-.5&&g(L[i])>P.lo+Hd*.35)s=i;
    if(s>=0){const a=L[s],b=L[s+1],len=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[1]-a[1])/len*P.side,dy=-(b[0]-a[0])/len*P.side,run2=(P.crest-g(a))*2.4+12,end=[a[0]+dx*run2,a[1]+dy*run2],yaw=Math.atan2(dy,dx);
      const z0=(P.water-.4)/mh,z1=g(end)/mh,mx=(a[0]+end[0])/2,my=(a[1]+end[1])/2,nx=-dy,ny=dx;
      add({x:mx,y:my,z0,z1,yaw,len:run2,depth:5,height:.6,lift:-.3,colour:'#9fa09a',name:name+'_Spillway'});
      for(const e of[-1,1])add({x:mx+nx*e*2.6,y:my+ny*e*2.6,z0,z1,yaw,len:run2,depth:.4,height:1.6,lift:-.3,colour:'#9fa09a',name:name+'_Spillway'})}}
}
// the Dam tool's own settings and the selected dam's panel
const damOpt=()=>opt.dam??={style:'auto',depth:14};
function damFields(o,range,choose,button,head,tick,selected){
  const P=selected?damPlan(o):null,para=t=>el('p',{textContent:t}),st=selected?damStyle(o):null;
  const rows=[head(selected?'Selected dam':'New dam'),
    choose('Style',Object.entries(DAM_STYLES).map(([k,v])=>[k,k==='auto'&&st&&o.style==='auto'?`${v.label} (${DAM_STYLES[st].label.split(' (')[0]})`:v.label]),o.style||'auto',v=>{o.style=v}),
    range('Height above the valley floor',1,182,.5,o,'depth',' m')];
  if(selected){rows.push(el('div',{className:'row'},button('Turn round (upstream face)',()=>change(()=>{o.flip=!o.flip}))),
    para(`Top of the dam ${P.crest.toFixed(1)} m, ${Math.round(P.crest-P.lo)} m above the valley floor. Spillway level ${P.water.toFixed(1)} m: set your Unreal water to this height.`));
    for(const t of P.warn){const p=para(t);p.style.color='#ffb05c';rows.push(p)}}
  else rows.push(para('Click across the valley from one side to the other (or drag to paint the line), then right-click. Then move the mouse down to make the dam taller, up for lower, and click to set it. Esc keeps the height from the slider.'),el('div',{className:'row'},button('Finish line',finishDraft)));
  return rows}
// after the line is drawn: the mouse sets the height until the next click
let damSet=null,damY=0;
addEventListener('pointermove',e=>{damY=e.clientY;if(!damSet)return;const w=damSet.w,want=clamp(damSet.d0+(e.clientY-damSet.y0)*damSet.rate,1,damMax(w));
  if(Math.abs(want-w.depth)>.05){w.depth=+want.toFixed(1);featVersion++;schedule();$('hint').textContent=`Dam ${w.depth} m tall. Click to set it; Esc puts it back.`}},true);
function damStart(w){damSet={t0:performance.now(),w,y0:damY,d0:w.depth,rate:Math.max(.05,Math.min(.5,damMax(w)/400))};$('hint').textContent='Move the mouse down to make the dam taller, up for lower. Click to set it.'}
function damEnd(keep){const d=damSet;damSet=null;if(!d)return;if(!keep)d.w.depth=d.d0;damOpt().depth=d.w.depth;featVersion++;const was=shownNow();refresh(was);showFields();
  $('hint').textContent=keep?`Dam set: ${d.w.depth} m tall. Drag the height slider to change it.`:'Height left as it was.'}
