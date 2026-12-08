# Run after patch_collision.py: speed-ups for big maps (many roads, walls and buildings). Each change keeps
# the same results; only how they are found changes.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'ROADGRID' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


# 1. Road junctions: every point of a road used to be compared with every point of every earlier road
#    (grows with the square of the road length on the map; about 5 s per edit with 90 roads). A grid of the
#    earlier roads' points finds the same nearest point from the cells within reach.
rep("""  done.push(...basePins());
  for(const p of features.paths){""",
"""  done.push(...basePins());
  // ROADGRID: the points of the roads done so far, in 16 m cells, so a junction search only looks nearby
  const GC=16,grid=new Map(),gk=(x,y)=>Math.floor(x/GC)*65536+Math.floor(y/GC);let maxHalf=0;
  const index=o=>{if(!o.path.shape)return;const oi=gridIx++;if(o.half>maxHalf)maxHalf=o.half;o.S.forEach((q,j)=>{const k=gk(q[0],q[1]);let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(oi,j)});gridObj.push(o)};
  let gridIx=0;const gridObj=[];for(const o of done)index(o);
  for(const p of features.paths){""")
rep("""    S.forEach((q,i)=>{let best=1e9,h=0;for(const o of done){if(!o.path.shape)continue;const reach=o.half+half+1;for(let j=0;j<o.S.length;j++){const d=Math.hypot(o.S[j][0]-q[0],o.S[j][1]-q[1]);if(d<reach&&d<best){best=d;h=o.prof[j]}}}
      if(best<1e9)pins.push([i,h-prof[i]])});""",
"""    {const R=maxHalf+half+1,cr=Math.ceil(R/GC);
    S.forEach((q,i)=>{let best=1e9,h=0,bo=1e9,bj=0;const cx=Math.floor(q[0]/GC),cy=Math.floor(q[1]/GC);
      for(let ax=cx-cr;ax<=cx+cr;ax++)for(let ay=cy-cr;ay<=cy+cr;ay++){const l=grid.get(ax*65536+ay);if(!l)continue;
        for(let t=0;t<l.length;t+=2){const oi=l[t],j=l[t+1],o=gridObj[oi],d=Math.hypot(o.S[j][0]-q[0],o.S[j][1]-q[1]);
          // the same pick as before: the nearest point within reach, the earliest road and point on a tie
          if(d<o.half+half+1&&(d<best||(d===best&&(oi<bo||(oi===bo&&j<bj))))){best=d;h=o.prof[j];bo=oi;bj=j}}}
      if(best<1e9)pins.push([i,h-prof[i]])})}""")
rep("""    done.push({path:p,S,half,ground,prof:prof.map(v=>Math.max(dry,v))});
  }
  return done.filter(r=>r.ground);""",
"""    done.push({path:p,S,half,ground,prof:prof.map(v=>Math.max(dry,v))});index(done[done.length-1]);
  }
  return done.filter(r=>r.ground);""")

# 2. The circle walk under almost every brush and spline: a square test before the square root, and rows
#    outside the circle skipped whole. Math.hypot is several times slower than a plain square root.
rep("""function each(cx,cy,r,fn){for(let y=Math.max(0,Math.floor(cy-r));y<=Math.min(N-1,Math.ceil(cy+r));y++)for(let x=Math.max(0,Math.floor(cx-r));x<=Math.min(N-1,Math.ceil(cx+r));x++){const d=Math.hypot(x-cx,y-cy)/r;if(d<1)fn(y*N+x,d,x,y)}}""",
"""function each(cx,cy,r,fn){if(!(r>0))return;const r2=r*r,x0=Math.max(0,Math.floor(cx-r)),x1=Math.min(N-1,Math.ceil(cx+r));
  for(let y=Math.max(0,Math.floor(cy-r)),y1=Math.min(N-1,Math.ceil(cy+r));y<=y1;y++){const dy=y-cy,dy2=dy*dy;if(dy2>=r2)continue;const row=y*N;
    for(let x=x0;x<=x1;x++){const dx=x-cx,q=dx*dx+dy2;if(q<r2)fn(row+x,Math.sqrt(q)/r,x,y)}}}""")

# 4. Rivers: each cell is reached by many overlapping segment circles. The wobble divides the distance by
#    0.75 to 1.25, so a cell that is already nearer than this segment could ever make it is passed over
#    before the wobble noise is read. Only cells that cannot change are skipped.
rep("""(i,_,x,y)=>{const X=x*cell,Y=y*cell,t=clamp(((X-a[0])*ex+(Y-a[1])*ey)/L),d=Math.hypot(X-a[0]-ex*t,Y-a[1]-ey*t)/(.75+.5*look(X/60,Y/60));""",
"""(i,_,x,y)=>{const X=x*cell,Y=y*cell,t=clamp(((X-a[0])*ex+(Y-a[1])*ey)/L),rx=X-a[0]-ex*t,ry=Y-a[1]-ey*t,lim=Math.min(half+bank+flood,nearD[i])*1.2501;if(rx*rx+ry*ry>=lim*lim)return;const d=Math.hypot(rx,ry)/(.75+.5*look(X/60,Y/60));""")

# 3. Math.hypot is several times slower than a square root in the browser and is called in nearly every
#    distance check. Two-number calls use a plain one; three-number and spread calls are left as they are.
def fast_hypot(src):
    out, i, n = [], 0, 0
    key = 'Math.hypot('
    while True:
        j = src.find(key, i)
        if j < 0:
            out.append(src[i:])
            break
        k, depth, commas, spread = j + len(key), 1, 0, False
        while depth:
            c = src[k]
            if c in '([{':
                depth += 1
            elif c in ')]}':
                depth -= 1
            elif c == ',' and depth == 1:
                commas += 1
            elif c == '.' and depth == 1 and src.startswith('...', k):
                spread = True
            k += 1
        out.append(src[i:j])
        if commas == 1 and not spread:
            out.append('hyp(')
            n += 1
        else:
            out.append(key)
        i = j + len(key)
    return ''.join(out), n


assert 'function hyp(' not in s
s, nhyp = fast_hypot(s)
assert nhyp > 150, nhyp
rep("""/* ---------- helpers ---------- */
""", """/* ---------- helpers ---------- */
function hyp(a,b){return Math.sqrt(a*a+b*b)}
""")

if crlf:
    s = s.replace('\n', '\r\n')
open(path, 'w', encoding='utf-8', newline='').write(s)
print('patch_perf: faster road junctions and circle walks')
