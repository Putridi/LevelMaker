# Run after patch_gizmo.py: more village and plot options, and buildings moved by hand stay put.
#  - back garden size as a smallest / largest range, outbuildings chance and how many per plot
#    (road plots, villages on plots, and detached villages, which also get a yard size range)
#  - a building moved, turned or scaled by hand is no longer part of its road's plots, so it
#    stays where you put it when the road is moved and its plots are laid out again
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'gardenOf(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


# ---- road plots: garden range and several outbuildings ----
rep("function defaultPlots(){return{side:'both',style:'europe',wall:'style',height:1.7,pave:1.5,front:3,variety:.6,big:.3,out:.6,garage:.4,",
    "function defaultPlots(){return{side:'both',style:'europe',wall:'style',height:1.7,pave:1.5,front:3,variety:.6,big:.3,out:.6,outMax:1,gmin:3,gmax:26,garage:.4,")
# back garden depth: roads made before this keep the old sizes (no gmin), so their layouts do not change
rep("const back=big?10+r()*(6+16*cfg.variety):3+r()*(2+7*cfg.variety),",
    "const back=cfg.gmin!=null?gardenOf(cfg,big,r()):big?10+r()*(6+16*cfg.variety):3+r()*(2+7*cfg.variety),")
rep("function lay(path){",
    "// back garden depth from the smallest / largest range; big gardens take the top part of it\n"
    "function gardenOf(c,big,t){const lo=Math.min(c.gmin,c.gmax),hi=Math.max(c.gmin,c.gmax),mid=lo+(hi-lo)*.35;return big?lerp(mid,hi,t):lerp(lo,mid,t)}\n"
    "function lay(path){")
rep("""      if(wantsOut&&!tight){const outs=style.out||['shed','cottage'],ob=outs[r()<.75?0:1],ow=+(3+r()*(big?3.5:1.5)).toFixed(1),od=BUILD[ob].round?ow:+(2.8+r()*(big?2.5:1)).toFixed(1);
        const o=make(ob,gs*-1*Math.max(0,W/2-ow/2-1.2),depth-od/2-1,ow,od,ob==='shed'?2.4:Math.min(3,BUILD[ob].h),BUILD[ob].roof);
        if(inside(o)&&!own.some(b=>overlap(corners(o,.6),corners(b,.4))))own.push(o)}""",
    """      if(wantsOut&&!tight){const outs=style.out||['shed','cottage'],many=Math.max(1,Math.round(cfg.outMax||1)),count=many>1?1+Math.floor(r()*many):1;let room=W/2-1.2;
        // outbuildings stand in a row along the back of the plot, starting in one corner
        for(let q=0;q<count&&room>1.5;q++){const ob=outs[r()<.75?0:1],ow=+(3+r()*(big?3.5:1.5)).toFixed(1),od=BUILD[ob].round?ow:+(2.8+r()*(big?2.5:1)).toFixed(1);
          const o=make(ob,gs*-1*(q?room-ow/2:Math.max(0,room-ow/2)),depth-od/2-1,ow,od,ob==='shed'?2.4:Math.min(3,BUILD[ob].h),BUILD[ob].roof);room-=ow+1.2;
          if(inside(o)&&!own.some(b=>overlap(corners(o,.6),corners(b,.4))))own.push(o)}}""")
rep("range('Big gardens',0,1,.05,c,'big'),\n    range('Outbuildings',0,1,.05,c,'out'),",
    "range('Big gardens',0,1,.05,c,'big'),range('Back garden, smallest',1,60,1,gardens(c),'gmin',' m'),range('Back garden, largest',1,80,1,c,'gmax',' m'),\n"
    "    range('Outbuildings (share of plots)',0,1,.05,c,'out'),range('Most outbuildings per plot',1,4,1,c,'outMax'),")
rep("  const plotFields=c=>[",
    "  const gardens=c=>{if(c.gmin==null)c.gmin=3;if(c.gmax==null)c.gmax=26;if(c.outMax==null)c.outMax=1;return c};\n  const plotFields=c=>[")

# ---- villages: the same settings, passed to the plots they lay out ----
vext = ",...villageGarden(v)"
rep("for(const p of near){p.houses={...opt.plots,...(style.plots||{}),side:'both',style:v.style,wall:v.walls,",
    "for(const p of near){p.houses={...opt.plots,...(style.plots||{})" + vext + ",side:'both',style:v.style,wall:v.walls,")
rep("const houses=first=>({...opt.plots,...(style.plots||{}),side:'both',",
    "const houses=first=>({...opt.plots,...(style.plots||{})" + vext + ",side:'both',")
rep("function gardenOf(c,big,t)",
    "// a village's own garden and outbuilding settings; villages made before them follow the style\n"
    "function villageGarden(v){const o={};if(v.gmin!=null){o.gmin=v.gmin;o.gmax=v.gmax}if(v.out!=null)o.out=v.out;if(v.outMax!=null)o.outMax=v.outMax;return o}\n"
    "function gardenOf(c,big,t)")
# detached villages: yard size range and sheds beside the houses, from a stream of their own so the
# houses themselves come out where they did before
rep("  const add=b=>{if(features.buildings.length>=3000||!inside([b.u*m,b.v*m])||!fits(b,streets,v.maxSlope))return false;features.buildings.push(b);added++;return true};",
    "  const r2=rng(v.seed*104729+Math.round(cu*1e4)*7+Math.round(cv*1e4)),yardMax=v.marginMax!=null?Math.max(v.margin,v.marginMax):v.margin;\n"
    "  const add=b=>{if(yardMax>v.margin&&!style.tight)b.margin=+lerp(v.margin,yardMax,r2()).toFixed(1);if(features.buildings.length>=3000||!inside([b.u*m,b.v*m])||!fits(b,streets,v.maxSlope))return false;features.buildings.push(b);added++;\n"
    "    if(v.out>0&&!style.tight&&r2()<v.out){const outs=style.out||['shed'],many=Math.max(1,Math.round(v.outMax||1)),count=1+Math.floor(r2()*many);\n"
    "      for(let q=0;q<count;q++){const t=outs[r2()<.8?0:outs.length-1],side=q%2?1:-1,g=b.yard!=='none'?b.margin:2,w=+(2.6+r2()*1.8).toFixed(1),d=+(2.4+r2()*1.2).toFixed(1);\n"
    "        const at=toWorld(b,side*Math.max(0,b.w/2-w/2-.5)+(q>1?-side*(w+1):0),-(b.d/2+Math.max(1.2,Math.min(g-.6,d/2+1.5))+d/2-1));\n"
    "        const o={type:t,u:at[0]/m,v:at[1]/m,rot:b.rot,w,d:BUILD[t].round?w:d,h:t==='shed'?2.4:Math.min(3,BUILD[t].h),roof:BUILD[t].roof,blend:2,yard:'none',margin:1,yardH:1,gate:false,shed:true};\n"
    "        if(!inside(at)||features.buildings.some(x=>x!==b&&Math.hypot((x.u-o.u)*m,(x.v-o.v)*m)<Math.hypot(x.w,x.d)/2+4&&overlap(corners(o,.3),corners(x,.3))))continue;\n"
    "        if(streets.some(s2=>s2.line.some(p2=>Math.hypot(p2[0]-at[0],p2[1]-at[1])<s2.half+Math.hypot(w,d)/2)))continue;features.buildings.push(o);added++}}\n"
    "    return true};")
rep("range('Yard size',1,15,.5,v,'margin',' m'),",
    "range('Yard size, smallest',1,15,.5,v,'margin',' m'),range('Yard size, largest',1,25,.5,vg(v),'marginMax',' m'),range('Back garden, smallest',1,60,1,v,'gmin',' m'),range('Back garden, largest',1,80,1,v,'gmax',' m'),\n"
    "    range('Outbuildings (share of houses)',0,1,.05,v,'out'),range('Most outbuildings per house',1,4,1,v,'outMax'),")
# fill in the new village settings from the style when the panel opens or the style changes
rep("  else if(tool==='fvillage'){const v=opt.village;",
    "  else if(tool==='fvillage'){const v=opt.village;vg(v);")
rep("choose('Village style',names(STYLES),v.style,x=>{v.style=x;v.yardH=STYLES[x].wallHeight||1.6;v.walls='style'}),",
    "choose('Village style',names(STYLES),v.style,x=>{v.style=x;v.yardH=STYLES[x].wallHeight||1.6;v.walls='style';v.out=null;vg(v)}),")
rep("  const gardens=c=>{",
    "  const vg=v=>{if(v.marginMax==null)v.marginMax=v.margin;if(v.gmin==null){v.gmin=3;v.gmax=26}if(v.out==null)v.out=((STYLES[v.style]||{}).plots||{}).out??.3;if(v.outMax==null)v.outMax=1;return v};\n  const gardens=c=>{")

# ---- buildings moved by hand stay put when their road is moved ----
# handMoved(b) takes a building out of its plot row: the road no longer owns it
rep("function removeRows(road){",
    "function handMoved(b){if(b&&b.row){delete b.row;delete b.plot;b.hand=true}}\n"
    "function removeRows(road){")

rep("if(streets.some(s=>roadHits(Q,s)))return false;",
    "if(streets.some(s=>roadHits(Q,s)))return false;\n  if(features.buildings.some(b=>b.hand&&overlap(corners(b,.5),Q)))return false;")
rep("const moved=drag&&drag.moved;drag=null;if(moved){const was=shownNow();if(sel&&sel.type==='paths')",
    "const moved=drag&&drag.moved;drag=null;if(moved){const was=shownNow();if(sel&&sel.type==='buildings')handMoved(sel.o);else if(sel&&sel.type==='paths')")
rep("const rotateSelected=deg=>{if(sel&&!sel.o.pts&&sel.type!=='rows'){const o=sel.o,base=sel.type==='bases';change(()=>{o.rot+=deg/57.2958;",
    "const rotateSelected=deg=>{if(sel&&!sel.o.pts&&sel.type!=='rows'){const o=sel.o,base=sel.type==='bases';change(()=>{o.rot+=deg/57.2958;if(sel.type==='buildings')handMoved(o);")

# ---- sites drawn as an area, like fields ----
rep("const isRegion=t=>t==='fwall'||", "const isRegion=t=>t==='fsite'&&opt.site&&opt.site.place==='area'||t==='fwall'||")
rep("const NEEDS={", "const NEEDS={fsite:3,")
rep("fsite:'Click the map to place a site: dock, quarry, timber yard, power plant, sewage works, hospital or radio mast. Pick which one on the left.'",
    "fsite:'Click the map to place a site, or set How to place it to Draw its area and click corners round it (right-click finishes). Pick which site on the left.'")
rep("||tool==='fvillage'&&opt.village.place==='line'){", "||tool==='fvillage'&&opt.village.place==='line'||tool==='fsite'&&opt.site.place==='area'){")
rep("    else if(d.tool==='ffield'){sel={type:'fields',o:addField(d.pts,opt.field)}}",
    "    else if(d.tool==='fsite'){placeSiteArea(d.pts);sel=null}\n    else if(d.tool==='ffield'){sel={type:'fields',o:addField(d.pts,opt.field)}}")

# ---- right-click anything on the map (2D or 3D) for a menu: delete it, duplicate, turn, remove a whole site ----
rep("\nfunction removeSelected(){", r"""
const TNAME={paths:'road',walls:'wall',buildings:'building',fields:'fields',forests:'wood',cities:'city',bases:'base',markers:'marker',bridges:'bridge',details:'street details',areas:'area',rows:'plot'};
function mapMenu(x,y,items){let m=document.getElementById('mapMenu');if(m)m.parentNode.removeChild(m);m=document.createElement('div');m.id='mapMenu';
  m.style.cssText='position:fixed;z-index:90;background:#1d242b;border:1px solid #3d4752;border-radius:6px;box-shadow:0 6px 20px #0009;padding:4px;min-width:190px;font:12px sans-serif;color:#dde';
  for(const it of items){if(!it){const h=document.createElement('div');h.style.cssText='height:1px;background:#3d4752;margin:3px 0';m.append(h);continue}
    const d=document.createElement('div');d.textContent=it[0];d.style.cssText='padding:6px 10px;border-radius:4px;cursor:pointer'+(it[2]?';color:#ff8a80':'');d.onmouseenter=()=>d.style.background='#2a6df4';d.onmouseleave=()=>d.style.background='';
    d.onclick=()=>{m.parentNode&&m.parentNode.removeChild(m);it[1]()};m.append(d)}
  document.body.append(m);m.style.left=Math.min(x,innerWidth-m.offsetWidth-6)+'px';m.style.top=Math.min(y,innerHeight-m.offsetHeight-6)+'px';
  setTimeout(()=>addEventListener('pointerdown',function f(e){if(!m.contains(e.target)){m.parentNode&&m.parentNode.removeChild(m);removeEventListener('pointerdown',f,true)}},true),0)}
// right-click without dragging: picks what is under the pointer and offers what can be done with it
function mapContext(e,p){if(!p||!FEATURE_TOOLS.includes(tool))return false;const h=hitTest(p[0]/(N-1),p[1]/(N-1));if(!h)return false;
  const whole={type:h.type,o:h.o};if(h.type==='rows')whole.plot=h.plot;sel=whole;showFields();schedule();
  const nm=TNAME[h.type]||'this',items=[];
  if(h.type==='buildings'){items.push(['Duplicate  (Ctrl+D)',()=>change(()=>{const b=JSON.parse(JSON.stringify(h.o));delete b.row;delete b.plot;b.u=clamp(b.u+(b.w+3)/mapM());features.buildings.push(b);sel={type:'buildings',o:b}})],
      ['Turn 90°',()=>rotateSelected(90)],['Turn 45°',()=>rotateSelected(45)]);
    if(h.o.lift)items.push(['Put it back on the ground  (End)',()=>change(()=>{h.o.lift=0})]);
    if(h.o.site)items.push(['Delete the whole site',()=>removeSite(h.o.site),true]);items.push(null)}
  if(h.point!==undefined&&h.o.pts&&h.o.pts.length>(REGIONS.includes(h.type)?3:2))items.push(['Delete this point',()=>{sel={type:h.type,o:h.o,point:h.point};removeSelected()}]);
  items.push([`Delete ${nm}  (Del)`,()=>{sel=whole;removeSelected()},true]);
  mapMenu(e.clientX,e.clientY,items);return true}
function removeSelected(){""")
rep("const click=nav.button===2&&!nav.moved;nav=null;if(click&&draft){endEdit();finishByClick()}else if(click&&placing()){",
    "const click=nav.button===2&&!nav.moved;nav=null;if(click&&draft){endEdit();finishByClick()}else if(click&&mapContext(e,toPoint(e))){}else if(click&&placing()){")

if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('options: gardens, outbuildings, hand-moved buildings')
