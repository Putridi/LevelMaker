# Run after patch_history.py: the Damage brush. Brush across buildings on the map and the ones under the
# brush become damaged versions (b.ruin, 0.35 = broken walls .. 1 = flat rubble); stronger in the middle of
# the brush, with some variety between buildings. Shift (or the Repair tick) brushes the damage away.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function damageAt(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep('<button data-t="fdetail">Street details</button>', '<button data-t="fdetail">Street details</button><button data-t="fdamage">Damage brush</button>')
rep("const FEATURE_TOOLS=['fsel',", "const FEATURE_TOOLS=['fdamage','fsel',")
rep("function ringTool(){return tool==='fvillage'&&opt.village.place==='circle'}",
    "function ringTool(){return tool==='fdamage'||tool==='fvillage'&&opt.village.place==='circle'}")
rep("Object.assign(hints,{fsel:'", "Object.assign(hints,{fdamage:'Brush across buildings to damage them: stronger in the middle of the brush. Shift-drag repairs. The Radius slider ([ and ]) sets the brush size.',fsel:'")
# the brush itself
rep("function featureDown(p,e){", """const damageOpt=()=>opt.damage??={strength:.6,variety:.5,repair:false};
// damages (or repairs) the buildings within the brush at u, v; returns how many changed
function damageAt(u,v,repair){
  const o=damageOpt(),m=mapM(),R=radiusM();let n=0;
  for(const b of features.buildings){const t=BUILD[b.type];if(!t||t.flat||t.soft||t.site==='slab'||t.site==='runway'||t.military==='pad')continue;
    const d=Math.hypot(b.u-u,b.v-v)*m;if(d>R+Math.min(b.w,b.d)/2)continue;
    const fall=1-Math.min(1,d/Math.max(1,R))**2,seed=Math.abs(Math.sin(b.u*12.9898+b.v*78.233)*43758.5453)%1,hit=clamp(o.strength*fall*(1+(seed*2-1)*o.variety*.6));
    const now=b.ruin||0;
    if(repair){const next=now-hit;const v2=next<.3?0:+next.toFixed(2);if(v2!==now){b.ruin=v2;n++}}
    else if(hit>.1){const want=+clamp(.35+.65*hit).toFixed(2);if(want>now){b.ruin=want;n++}}}
  return n}
function featureDown(p,e){""")
rep("  if(tool==='fsite'){change(()=>{sel=null;placeSite(u,v)});return}",
    "  if(tool==='fdamage'){pushUndo();editing=true;drag={dmg:true,repair:e.shiftKey||damageOpt().repair,last:[u,v],n:damageAt(u,v,e.shiftKey||damageOpt().repair)};featVersion++;schedule();return}\n"
    "  if(tool==='fsite'){change(()=>{sel=null;placeSite(u,v)});return}")
rep("function featureDrag(p){\n", "function featureDrag(p){\n  if(drag&&drag.dmg){if(p){const u=p[0]/(N-1),v=p[1]/(N-1);if(Math.hypot(u-drag.last[0],v-drag.last[1])*mapM()>radiusM()*.2){drag.n+=damageAt(u,v,drag.repair);drag.last=[u,v];featVersion++;schedule()}}return}\n")
rep("function featureUp(){", "function featureUp(){if(drag&&drag.dmg){const d=drag;drag=null;if(!d.n)undoStack.pop();const was=shownNow();refresh(was);$('fnote').textContent=d.n?`${d.n} building${d.n>1?'s':''} ${d.repair?'repaired':'damaged'}. Undo puts them back.`:'No buildings under the brush.';showFields();return}")
# settings
rep("  else if(tool==='fsel')rows.push(el('p',{textContent:'Nothing selected.'}));",
    "  else if(tool==='fdamage'){const o=damageOpt(),n=features.buildings.filter(b=>b.ruin>0).length;\n"
    "    rows.push(head('Damage brush'),range('Strength',.05,1,.05,o,'strength'),range('Variety between buildings',0,1,.05,o,'variety'),tick('Repair instead (or hold Shift)',o,'repair'),\n"
    "      el('p',{textContent:`Brush across buildings: the middle of the brush hits hardest. Light damage breaks walls and roofs, full strength leaves rubble. Radius slider ([ and ]) sets the size. ${n} building${n===1?' is':'s are'} damaged now.`}),\n"
    "      el('div',{className:'row'},button('Repair every building',()=>change(()=>{for(const b of features.buildings)if(b.ruin)b.ruin=0}))))}\n"
    "  else if(tool==='fsel')rows.push(el('p',{textContent:'Nothing selected.'}));")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('damage brush added')
