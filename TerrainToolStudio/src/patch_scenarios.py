# Run after patch_roads.py: one-click preset maps (terrain, towns, fields, woods, rivers and roads together).
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function buildScenario(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


NEW = r'''/* --- preset maps --- */
// towns are [village style, radius in metres]; woods are [kind, how many]
const SCENARIOS={
  bocage:{label:'Normandy bocage',type:'farm',amp:.35,scale:4,colors:'temperate',water:.1,river:1,lake:0,towns:[['europe',70],['europe',55],['town',45]],fields:'europe_hedged',woods:[['mixed',2],['broadleaf',2]]},
  afghan:{label:'Afghan valley',type:'valley',amp:.6,scale:4,colors:'desert',water:.08,river:1,lake:0,towns:[['valley',90],['valley',70]],fields:'valley',woods:[['scrub',2]]},
  italian:{label:'Italian hill country',type:'hills',amp:.4,scale:4,colors:'temperate',water:.08,river:0,lake:0,towns:[['italy',75],['italy',55]],fields:'italy_terraces',woods:[['olive',2],['pine',1]]},
  eastern:{label:'Eastern European plain',type:'plains',amp:.5,scale:3,colors:'temperate',water:.08,river:1,lake:1,towns:[['sovietrural',70],['soviet',80]],fields:'soviet',woods:[['birch',3]]},
  desert:{label:'Desert town',type:'desert',amp:.4,scale:5,colors:'desert',water:.05,river:0,lake:0,towns:[['desert',90],['desert',60]],fields:'harvest',woods:[['scrub',2]]},
  coast:{label:'Beach landing coast',type:'coast',amp:.5,scale:4,colors:'temperate',water:.12,river:0,lake:0,towns:[['europe',65]],fields:'europe_open',woods:[['pine',2]]}
};
// lays out a whole map from the current seed: the landscape, then towns on the flattest dry ground, farmland round them, woods, a river or lake, and roads between the towns
function buildScenario(key){
  const S=SCENARIOS[key];if(!S)return;
  const seed=+$('seed').value|0,r=rng(seed*31+7),m=mapM(),mh=maxH();
  $('preset').value=S.type;$('amp').value=S.amp;$('scale').value=S.scale;$('colors').value=S.colors;$('water').value=S.water;labels();
  pushUndo();strip();features=emptyFeatures();foliage.plants=[];plantsChanged(true);sel=null;draft=null;
  generate();
  const floor=+$('water').value*mh+3,high=(u,v)=>heightAtM(u*m,v*m)*mh,dry=(u,v)=>high(u,v)>floor,d=50,
    slope=(u,v)=>{const X=u*m,Y=v*m;return Math.hypot(heightAtM(X+d,Y)-heightAtM(X-d,Y),heightAtM(X,Y+d)-heightAtM(X,Y-d))*mh/(2*d)},taken=[];
  // the flattest dry spot out of a few hundred tries, kept away from the places already used
  const spot=gap=>{let best=null;for(let k=0;k<300;k++){const u=.14+r()*.72,v=.14+r()*.72;if(!dry(u,v)||taken.some(t=>Math.hypot(t[0]-u,t[1]-v)*m<gap))continue;const q=slope(u,v);if(!best||q<best.q)best={u,v,q}}if(best)taken.push([best.u,best.v]);return best};
  const blob=(p,rad,n=8)=>Array.from({length:n},(_,i)=>{const a=i/n*6.2832+r()*.4,k=rad*(.75+r()*.5);return[+clamp(p.u+Math.cos(a)*k/m,.02,.98).toFixed(6),+clamp(p.v+Math.sin(a)*k/m,.02,.98).toFixed(6)]});
  const made={towns:0,woods:0},centres=[];
  S.towns.forEach(([style,radius],k)=>{
    const p=spot(m*.2);if(!p)return;
    addField(blob(p,radius*3.4),{...fieldType(S.fields),seed:seed%97+k});
    opt.village={...opt.village,style,seed:seed%89+k};village(p.u,p.v,radius);centres.push(p);made.towns++});
  for(const[kind,n]of S.woods)for(let k=0;k<n;k++){const p=spot(m*.1);if(p){addForest(blob(p,130+r()*110,7),{...defaultForest(),...forestType(kind),seed:seed%53+k});made.woods++}}
  const line=(kindName,pts,extra)=>{const p={...opt[kindName],...extra,kind:kindName,pts,id:newId()};features.paths.push(p);return p};
  if(S.river){let a=null,b=null;for(let k=0;k<300;k++){const u=.05+r()*.9,v=.05+r()*.9;if(!a||high(u,v)>a.h)a={u,v,h:high(u,v)};if(!b||high(u,v)<b.h)b={u,v,h:high(u,v)}}
    const mid=[(a.u+b.u)/2+(b.v-a.v)*.12,(a.v+b.v)/2-(b.u-a.u)*.12].map(v=>+clamp(v,.03,.97).toFixed(6));
    line('river',[[a.u,a.v],mid,[b.u,b.v]].map(q=>q.map(v=>+v.toFixed(6))),{width:22,meander:.45,flood:24})}
  if(S.lake){const p=spot(m*.18);if(p)line('lake',[[+(p.u-.04).toFixed(6),p.v],[+(p.u+.04).toFixed(6),+(p.v+.01).toFixed(6)]],{width:120})}
  for(let k=0;k<centres.length-1;k++){const a=centres[k],b=centres[k+1],p=line('road',[[a.u,a.v],[(a.u+b.u)/2+(b.v-a.v)*.05,(a.v+b.v)/2-(b.u-a.u)*.05],[b.u,b.v]].map(q=>q.map(v=>+clamp(v,.01,.99).toFixed(6))),{});relayout(p)}
  // a bridge wherever one of the roads crosses the river; its ends are moved to the banks
  let spans=0;
  for(const rd of features.paths.filter(q=>q.kind==='road'))for(const rv of features.paths.filter(q=>q.kind==='river')){
    const A=spline(rd.pts,4),B=riverLine(rv,4);let own=0;
    for(let i=0;i<A.length-1&&own<3;i++)for(let j=0;j<B.length-1;j++){
      const ex=A[i+1][0]-A[i][0],ey=A[i+1][1]-A[i][1],fx=B[j+1][0]-B[j][0],fy=B[j+1][1]-B[j][1],den=ex*fy-ey*fx;if(Math.abs(den)<1e-9)continue;
      const tt=((B[j][0]-A[i][0])*fy-(B[j][1]-A[i][1])*fx)/den,uu=((B[j][0]-A[i][0])*ey-(B[j][1]-A[i][1])*ex)/den;
      if(tt<0||tt>1||uu<0||uu>1)continue;
      const X=[A[i][0]+ex*tt,A[i][1]+ey*tt],l=Math.hypot(ex,ey)||1,dx=ex/l*10,dy=ey/l*10;
      addBridge([[X[0]-dx,X[1]-dy],[X[0]+dx,X[1]+dy]].map(q=>[+clamp(q[0]/m,.005,.995).toFixed(6),+clamp(q[1]/m,.005,.995).toFixed(6)]));spans++;own++;i+=6;break}}
  refresh();
  $('fnote').textContent=`${S.label}: ${made.towns} town${made.towns===1?'':'s'}, ${made.woods} wood${made.woods===1?'':'s'}${S.river?', a river'+(spans?` with ${spans} bridge${spans===1?'':'s'}`:''):''}${S.lake?', a lake':''}. Change the seed and press the button again for a different map; Undo reverses it.`;
}

$('scenario').innerHTML=Object.entries(SCENARIOS).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join('');
$('scenGo').onclick=()=>{if((hasFeatures()||unsaved)&&!confirm('Replace the whole map with a preset? Undo reverses it.'))return;busy(()=>buildScenario($('scenario').value))};

/* --- military bases --- */'''
rep('/* --- military bases --- */', NEW)

rep('<div class="row"><button class="main" id="gen">Generate</button><button id="rand">Random seed</button></div>\n</details>',
    '<div class="row"><button class="main" id="gen">Generate</button><button id="rand">Random seed</button></div>\n'
    '<label><span>Preset map</span><select id="scenario"></select></label>\n'
    '<div class="row"><button id="scenGo">Build preset map</button></div>\n'
    '<p>Builds a whole map from the seed above: landscape, towns, farmland, woods and roads. Undo reverses it.</p>\n</details>')

open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('ok', len(s))
