# Run after patch_scenarios.py: remember the terrain, then show where it has been raised or lowered since.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'function cmpImage(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


NEW = r'''/* --- compare with an earlier terrain --- */
var cmp=null,cmpShow=false;
// red where the ground is higher than when it was remembered, blue where it is lower
function cmpImage(){
  const mh=maxH(),cv=cmp.cv||(cmp.cv=document.createElement('canvas'));cv.width=cv.height=N;
  const g=cv.getContext('2d'),im=g.createImageData(N,N),d=im.data;let top=0;
  for(let i=0;i<N*N;i++){const x=(H[i]-cmp.h[i])*mh,a=Math.abs(x);if(a<.25)continue;const o=i*4;
    if(x>0){d[o]=235;d[o+1]=70;d[o+2]=50}else{d[o]=50;d[o+1]=120;d[o+2]=240}d[o+3]=Math.round(40+Math.min(1,a/6)*190);if(a>top)top=a}
  g.putImageData(im,0,0);cmp.top=top;cmp.stale=false;
}
const touchBeforeCompare=touch;
touch=function(){if(cmp)cmp.stale=true;return touchBeforeCompare()};
function showCompare(on){
  if(on&&(!cmp||cmp.h.length!==H.length)){cmp=null;cmpShow=false;$('cmpShow').classList.remove('on');status('Press "Remember this terrain" first.');return}
  cmpShow=on;$('cmpShow').classList.toggle('on',on);
  if(on){cmpImage();status(`Red is higher than when you remembered it, blue is lower. The biggest change is ${cmp.top.toFixed(1)} m.`)}else status('');
  schedule();
}
$('cmpSet').onclick=()=>{cmp={h:H.slice(),when:new Date()};status(`Remembered the terrain at ${cmp.when.toLocaleTimeString()}.`);if(cmpShow)showCompare(true)};
$('cmpShow').onclick=()=>showCompare(!cmpShow);
$('cmpForget').onclick=()=>{cmp=null;showCompare(false)};

/* --- military bases --- */'''
rep('/* --- military bases --- */', NEW)
rep('<div class="row"><button data-g="roughen">Add detail</button></div>\n</details>',
    '<div class="row"><button data-g="roughen">Add detail</button></div>\n'
    '<div class="row"><button id="cmpSet">Remember this terrain</button><button id="cmpShow">Show changes</button></div>\n'
    '<div class="row"><button id="cmpForget">Forget it</button></div>\n'
    '<p>Remember the terrain, change it, then Show changes colours the top view: red where the ground is now higher, blue where lower.</p>\n</details>')
rep("c.drawImage(base,ox,oy,s,s);\n  drawPlants(c,ox,oy,s);",
    "c.drawImage(base,ox,oy,s,s);\n  if(cmp&&cmpShow&&cmp.h.length===H.length){if(cmp.stale)cmpImage();c.drawImage(cmp.cv,ox,oy,s,s)}\n  drawPlants(c,ox,oy,s);")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('ok', len(s))
