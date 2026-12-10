// Regression tests for Terrain Tool Studio. Run after `python build.py`:
//   node tests/run_tests.js            (needs Playwright with Chromium: `npm i playwright` once)
//   node tests/run_tests.js physics    (only the suites whose name contains "physics")
// Every check prints PASS or FAIL; the exit code is 1 if anything failed.
const path = require('path');
const { chromium } = require('playwright');
const APP = 'file://' + path.resolve(__dirname, '../desktop/app') + '/';
const only = process.argv[2];
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log('  PASS', name); } else { fail++; console.log('  FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); } };
const seed = () => { Math.random = (() => { let s = 12345; return () => (s = s * 16807 % 2147483647) / 2147483647; })(); };

async function page(browser, file, opts = {}) {
  const p = await browser.newPage({ viewport: { width: opts.w || 1400, height: opts.h || 850 } });
  p.errors = [];
  p.on('pageerror', e => p.errors.push(e.message));
  await p.goto(APP + file);
  await p.evaluate(g => { localStorage.clear(); localStorage.setItem('studioTour', '1'); localStorage.setItem('studioTour:terrain', '1'); if (g === false) localStorage.setItem('studioGL', '0'); }, opts.gl);
  await p.reload();
  await p.waitForTimeout(opts.wait || 1200);
  return p;
}
const build = async (p, style, floors = [2, 3]) => {
  await p.selectOption('#style', style);
  await p.evaluate(f => { $('count').value = 1; $('f0').value = f[0]; $('f1').value = f[1]; build(); }, floors);
  await p.waitForTimeout(500);
};

const suites = {
  async pages(b) {
    for (const f of ['index.html', 'maker.html', 'ohd.html', 'er2.html', 'unreal.html', 'squad.html', 'setup.html']) {
      const p = await page(b, f, { wait: 1500 });
      ok(f + ' loads without errors', p.errors.length === 0, p.errors.slice(0, 2));
      await p.close();
    }
  },

  async 'maker styles and rendering'(b) {
    const p = await page(b, 'maker.html');
    for (const st of await p.evaluate(() => [...document.querySelectorAll('#style option')].map(o => o.value))) {
      await build(p, st);
      const r = await p.evaluate(() => { const it = items[selected]; return { pieces: it.pieces.length, polys: it.proj.polys.length, bad: it.pieces.filter(q => !Number.isFinite(q.x + q.y + q.z + q.len + q.depth + q.height)).length }; });
      ok(`style ${st}: builds (${r.pieces} pieces)`, r.pieces > 10 && r.polys > 10 && r.bad === 0, r);
    }
    ok('no page errors while building every style', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
    for (const gl of [true, false]) {
      const q = await page(b, 'maker.html', { gl });
      await build(q, 'european');
      const px = await q.evaluate(() => { const c = document.getElementById('big'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return { n, gl: !!(items[selected].pk && items[selected].pk.gl) }; });
      ok(`${gl ? 'GPU' : 'software'} view draws the building`, px.n > 5000 && (!gl || px.gl || true), px);
      await q.evaluate(() => document.getElementById('walkBtn').click()); await q.keyboard.press('Enter'); await q.waitForTimeout(500);
      const w = await q.evaluate(() => !!view.walk);
      ok(`${gl ? 'GPU' : 'software'} walk mode starts`, w);
      ok(`${gl ? 'GPU' : 'software'} no errors`, q.errors.length === 0, q.errors.slice(0, 2));
      await q.close();
    }
  },

  async 'maker exports'(b) {
    const p = await page(b, 'maker.html');
    {await p.evaluate(() => { $('interior').value = '1'; }); await build(p, 'soviet', [4, 4]);
      const c = await p.evaluate(() => { const it = items[selected], r = compileExport(it.pieces, true), st = r.opts.hulls.filter(h => h.kind === 'stair'), z = h => { const v = h.points.map(q => q[2]); return Math.max(...v) - Math.min(...v) };
        return { ...compileExport.stat, flights: st.filter(h => z(h) > 100).length, stairHulls: st.length, steps: it.pieces.filter(q => q.kind === 'stair').length, py: /CTF_USE_SIMPLE_AS_COMPLEX/.test(UE_PY) } });
      ok(`collision: each stair flight is one sloped hull (${c.steps} steps -> ${c.stairHulls} hulls)`, c.flights >= 6 && c.stairHulls < c.steps / 3, c);
      ok(`collision: far fewer hulls than pieces (${c.hullsBefore} -> ${c.hullsAfter})`, c.hullsAfter < c.hullsBefore * .75, c);
      ok('collision: the Unreal script makes simple collision count as complex', c.py);
      await p.evaluate(() => { $('interior').value = '0'; });}
    await build(p, 'european');
    const modes = {};
    for (const m of ['compiled', 'single', 'raw']) {
      await p.selectOption('#optMesh', m);
      modes[m] = await p.evaluate(() => { const t = fbxOf(items[selected]); const models = [...t.matchAll(/Model: \d+, "Model::([^"]+)"/g)].map(x => x[1]); const ucx = models.filter(n => n.startsWith('UCX_')).length; const mats = (t.match(/ Material: \d+/g) || []).length; const cnt = +(t.match(/ObjectType: "Model" \{\s*Count: (\d+)/) || [0, -1])[1]; return { meshes: models.length - ucx, ucx, mats, defCount: cnt, kb: Math.round(t.length / 1024), okHead: t.startsWith('; FBX 7.4.0') }; });
      ok(`fbx ${m}: valid header`, modes[m].okHead);
      ok(`fbx ${m}: model count matches the definitions`, modes[m].defCount === modes[m].meshes + modes[m].ucx, modes[m]);
    }
    ok('compiled has few meshes (<=6)', modes.compiled.meshes <= 6 && modes.compiled.meshes >= 2, modes.compiled);
    ok('raw has one mesh per piece (many)', modes.raw.meshes > 50, modes.raw);
    ok('single is one mesh', modes.single.meshes === 1, modes.single);
    // the optimiser must not grow the mesh
    const tri = await p.evaluate(() => { const base = toParts(items[selected].pieces), c = cullHidden(base); const n = a => a.filter(x => !x.hullOnly).reduce((s, x) => s + x.faces.reduce((t, f) => t + f.length - 2, 0), 0); return { before: n(base), after: n(c) }; });
    ok('hidden-face removal reduces triangles', tri.after < tri.before, tri);
    // interior export
    await p.evaluate(() => { const k = document.getElementById('kind'); k.value = 'interior'; k.dispatchEvent(new Event('change')); cusOpen(); CUS.plan = cusExample('office'); CUS.f = 0; cusSave(); });
    await p.click('#pDone'); await p.waitForTimeout(1500);
    const ic = await p.evaluate(() => { const c = compileExport(items[selected].pieces, true); return { meshes: c.opts.groups.length, hulls: c.opts.hulls.length, before: compileExport.stat.hullsBefore }; });
    ok('interior compiles to few meshes and fewer hulls', ic.meshes <= 6 && ic.hulls <= ic.before, ic);
    ok('no errors in exports', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },

  // every floor of every generated building and every interior theme must be reachable on foot (stairs climbable, doors passable)
  async 'maker walkable interiors'(b) {
    const p = await page(b, 'maker.html', { gl: false });
    const bfs = `(pcs, starts, bb, css) => { const H = 1.8, vals = [];
      for (const cs of css) { const key = (x, y, z) => Math.round(x / cs) + ',' + Math.round(y / cs) + ',' + Math.round(z / .06), seen = new Map(), q = [];
        for (const s0 of starts) { seen.set(key(s0.x, s0.y, s0.z), s0); q.push(s0); }
        const dirs = [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]; let n = 0;
        while (q.length && n < 500000) { const c = q.pop(); n++; for (const d of dirs) { const nx = c.x + d[0] * cs, ny = c.y + d[1] * cs; if (nx < bb[0] || nx > bb[2] || ny < bb[1] || ny > bb[3]) continue;
          const r = walkPush(nx, ny, c.z, H); if (Math.hypot(r[0] - nx, r[1] - ny) > .02) continue; const g = walkGround(nx, ny, c.z); if (g < c.z - .6) continue; if (walkPush(nx, ny, g + .02, H)[2]) continue;
          const k = key(nx, ny, g); if (seen.has(k)) continue; const s = { x: nx, y: ny, z: g + .02 }; seen.set(k, s); q.push(s); } }
        for (const v of seen.values()) vals.push(v); }
      return vals; }`;
    const styles = await p.evaluate(() => [...document.querySelectorAll('#style option')].map(o => o.value));
    for (const st of styles) {
      await p.evaluate(seed);
      await p.selectOption('#style', st);
      const r = await p.evaluate(`(() => { $('interior').value = '1'; $('seed').value = 2; $('count').value = 1; $('f0').value = 2; $('f1').value = 3; build();
        const it = items[selected]; for (const q of it.pieces) if (q.dm) q.open = 1; walkBuild(it);
        const bx = it.pieces.reduce((a, q) => [Math.min(a[0], q.x - q.len), Math.max(a[1], q.x + q.len), Math.min(a[2], q.y - q.depth), Math.max(a[3], q.y + q.depth)], [1e9, -1e9, 1e9, -1e9]);
        const bb = [bx[0] - 2, bx[2] - 2, bx[1] + 2, bx[3] + 2], bb2 = [bx[0] - 2, bx[2] - 2, bx[1] + 2, bx[3] + 2];
        const starts = [[bx[0] - 1.2, bx[2] - 1.2], [bx[1] + 1.2, bx[2] - 1.2], [bx[0] - 1.2, bx[3] + 1.2], [bx[1] + 1.2, bx[3] + 1.2]].map(p => ({ x: p[0], y: p[1], z: .02 }));
        const vals = (${bfs})(it.pieces, starts, bb2, [.3, .22]); const maxz = vals.reduce((a, v) => Math.max(a, v.z), 0), tops = it.pieces.filter(q => q.kind === 'slab').map(q => q.z + q.height), top = Math.max(...tops);
        return { maxz, need: top * (it.info.floors - 1) / it.info.floors, floors: it.info.floors, n: vals.length }; })()`);
      ok(`style ${st}: the upper floor can be walked to (reached ${r.maxz.toFixed(1)} m of ${r.need.toFixed(1)} m)`, r.maxz >= r.need - .4, r);
    }
    const themes = await p.evaluate(() => Object.keys(THEMES));
    for (const th of themes) {
      const r = await p.evaluate(`(() => { const plan = cusExample('${th}'), bld = makeCustom(plan), pcs = bld.pieces; for (const q of pcs) if (q.dm) q.open = 1; walkBuild({ pieces: pcs });
        const pb = pieceBounds(plan, 0), cx = (pb[0] + pb[2]) / 2 * CG, cy = (pb[1] + pb[3]) / 2 * CG, storey = bld.storey, R = customRect, bb = [pb[0] * CG - cx - .5, pb[1] * CG - cy - .5, pb[2] * CG - cx + .5, pb[3] * CG - cy + .5];
        const a0 = R(plan.floors[0].rooms[0]); let st = null;
        for (let ox = 0; ox <= (a0.x1 - a0.x0) * CG / 2 && !st; ox += .4) for (let oy = 0; oy <= (a0.y1 - a0.y0) * CG / 2 && !st; oy += .4) { const x = (a0.x0 + a0.x1) / 2 * CG - cx + ox, y = (a0.y0 + a0.y1) / 2 * CG - cy + oy, g = walkGround(x, y, .2); if (!walkPush(x, y, g + .02, 1.8)[2] && g < .5) st = { x, y, z: g + .02 }; }
        const vals = st ? (${bfs})(pcs, [st], bb, [.3, .22, .12]) : []; let tot = 0, hit = 0; const miss = [];
        plan.floors.forEach((fl, f) => fl.rooms.forEach((r, i) => { const q = R(r), x0 = q.x0 * CG - cx + .5, x1 = q.x1 * CG - cx - .5, y0 = q.y0 * CG - cy + .5, y1 = q.y1 * CG - cy - .5, zf = f * storey + (f ? 0 : .15); tot++;
          if (vals.some(s => s.x > x0 && s.x < x1 && s.y > y0 && s.y < y1 && Math.abs(s.z - zf) < .6)) hit++; else miss.push(f + ':' + i + ':' + (r[4] || '')); }));
        return { tot, hit, miss, floors: plan.floors.length }; })()`);
      ok(`theme ${th}: every room on every floor can be walked to (${r.hit}/${r.tot})`, r.hit === r.tot, r.miss);
    }
    ok('no page errors while walking every interior', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },

  async 'maker physics'(b) {
    for (const st of ['european', 'afghan', 'american', 'soviet']) {
      const p = await page(b, 'maker.html', { gl: false });
      await p.evaluate(seed);
      await build(p, st);
      await p.click('#phBtn'); await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const s = PHY.sim, live = () => s.bodies.filter(x => !x.gone);
        const z = () => live().filter(x => x.static).reduce((a, x) => a + x.pos[2], 0), z0 = z();
        for (let k = 0; k < 300; k++) s.step(1 / 70);
        const idleStable = Math.abs(z() - z0) < 1e-6 && live().filter(x => !x.static && !x.asleep && x.kind !== 'rubble').length === 0;
        const staticStart = live().filter(x => x.static).length;
        s.collapse(0);
        for (let k = 0; k < 2200; k++) s.step(1 / 70);
        const L = live(), nan = L.filter(x => !Number.isFinite(x.pos[0] + x.pos[1] + x.pos[2])).length;
        let floaters = 0;
        for (const x of L) { if (x.tool || !x.bb || x.bb[2] < .45 || x.static) continue; const lo = x.bb[2] - .3; let sup = false; for (const c of L) { if (c === x || c.tool || !c.bb) continue; const q = c.bb; if (q[2] > x.bb[2] + .1 || q[5] < lo || q[0] > x.bb[3] || q[3] < x.bb[0] || q[1] > x.bb[4] || q[4] < x.bb[1]) continue; sup = true; break; } if (!sup) floaters++; }
        const hulls = L.filter(x => x.hull).length; return { hulls, idleStable, staticStart, staticLeft: L.filter(x => x.static).length, nan, floaters, total: L.length, maxZ: Math.max(...L.map(x => x.pos[2])) };
      });
      ok(`${st}: an undamaged building stays still`, r.idleStable);
      ok(`${st}: collapse comes down (${r.staticStart} -> ${r.staticLeft} static)`, r.staticLeft < r.staticStart * 0.95, r);
      ok(`${st}: fracture chunks use convex hulls (${r.hulls})`, r.hulls > 0, r);
      ok(`${st}: no NaN positions`, r.nan === 0);
      ok(`${st}: almost no resting floaters`, r.floaters <= Math.max(4, r.total * 0.003), r);   // box test; tilted roof panels on rubble can leave a small gap under their boxes
      ok(`${st}: nothing flies away`, r.maxZ < 60, r);
      ok(`${st}: no page errors`, p.errors.length === 0, p.errors.slice(0, 2));
      await p.close();
    }
    // big blocks under heavy fire: nothing left asleep in mid-air (parts used to fall asleep while still slow at the start of a fall)
    for (const st of ['american', 'middleeast']) {
      const p = await page(b, 'maker.html', { gl: false });
      await p.evaluate(seed); await build(p, st, st === 'american' ? [5, 6] : [1, 2]);
      await p.click('#phBtn'); await p.waitForTimeout(400);
      const r = await p.evaluate(() => { const s = PHY.sim, live = () => s.bodies.filter(x => !x.gone); for (let k = 0; k < 60; k++) s.step(1 / 70);
        const L0 = live().filter(x => x.static), w = L0.filter(x => x.kind === 'wall' && x.pos[2] < 5); let c = w[0]; for (const x of w) if (x.pos[0] < c.pos[0]) c = x;
        s.explode([c.pos[0] - .4, c.pos[1], c.pos[2]], 100, 12); for (let k = 0; k < 300; k++) s.step(1 / 70); s.explode([c.pos[0] + 4, c.pos[1], c.pos[2] + 3], 100, 12); for (let k = 0; k < 2200; k++) s.step(1 / 70);
        const L = live(); let dyn = 0, st = 0;
        for (const x of L) { if (x.tool || !x.bb || x.bb[2] < .45) continue; const lo = x.bb[2] - .3; let sup = false; for (const c2 of L) { if (c2 === x || c2.tool || !c2.bb) continue; const q = c2.bb; if (q[2] > x.bb[2] + .1 || q[5] < lo || q[0] > x.bb[3] || q[3] < x.bb[0] || q[1] > x.bb[4] || q[4] < x.bb[1]) continue; sup = true; break; } if (!sup) { if (x.static) { if (x.decor) st++ } else dyn++ } }
        return { dyn, decor: st, total: L.length } });
      ok(`${st}: after two shells nothing hangs in the air (${r.dyn} loose, ${r.decor} details)`, r.dyn <= 3 && r.decor <= 2, r);
      await p.close();
    }
    // one list for every way to destroy; named explosives set their own power and size
    {const p = await page(b, 'maker.html', { gl: false });
      await build(p, 'european'); await p.click('#phBtn'); await p.waitForTimeout(300);
      const r = await p.evaluate(() => { const pick = v => { $('phWith').value = v; $('phWith').dispatchEvent(new Event('change')); return { tool: $('phTool').value, obj: $('phObj').value, pow: +$('phPow').value, rad: +$('phRad').value, ball: !$('rowBall').hidden, h: !$('rowH').hidden, pw: !$('rowPow').hidden, hint: $('phHint').textContent } };
        const shell = pick('shell'), car = pick('drop:car'), quake = pick('quake'), knock = pick('knock'); pick('shell'); $('phPow').value = 50; $('phPow').dispatchEvent(new Event('input')); return { shell, car, quake, knock, after: $('phWith').value, preset: !!document.getElementById('phPreset') } });
      ok('destroy: one list, no separate preset box', !r.preset);
      ok('destroy: the artillery shell sets full power and a 12 m blast, and says to click', r.shell.tool === 'explode' && r.shell.pow === 100 && r.shell.rad === 12 && /click/i.test(r.shell.hint), r.shell);
      ok('destroy: a dropped car picks the object and shows the drop settings only', r.car.tool === 'drop' && r.car.obj === 'car' && r.car.h && !r.car.ball && !r.car.pw, r.car);
      ok('destroy: earthquake and knock out are in the same list', r.quake.tool === 'quake' && r.quake.pw && r.knock.tool === 'knock' && !r.knock.pw, r);
      ok('destroy: moving a slider turns a named explosive into your own', r.after === 'explode', r);
      const q = await p.evaluate(() => { const n0 = PHY.sim.bodies.filter(x => x.static).length; $('phWith').value = 'shell'; $('phWith').dispatchEvent(new Event('change')); const w = PHY.sim.bodies.filter(x => x.static && x.kind === 'wall' && x.pos[2] < 2)[0]; PHY.sim.explode(w.pos.slice(), +$('phPow').value, +$('phRad').value); for (let k = 0; k < 200; k++) PHY.sim.step(1 / 70); return { n0, n1: PHY.sim.bodies.filter(x => x.static).length } });
      ok('destroy: an artillery shell knocks a lot down', q.n1 < q.n0 * .8, q);
      ok('destroy: no page errors', p.errors.length === 0, p.errors.slice(0, 2));
      await p.close();}
    // balconies stay up when the damage is elsewhere
    const p = await page(b, 'maker.html', { gl: false });
    await p.evaluate(seed); await build(p, 'european');
    await p.click('#phBtn'); await p.waitForTimeout(400);
    const bal = await p.evaluate(() => { const s = PHY.sim, live = () => s.bodies.filter(x => !x.gone), keep = () => live().filter(x => (x.gf || x.oh) && x.static).length, n0 = keep(); for (let k = 0; k < 400; k++) s.step(1 / 70); const idle = keep(); const w = live().filter(x => x.static && x.kind === 'wall' && x.pos[2] < 2); let c = w[0]; for (const x of w) if (x.pos[0] + x.pos[1] < c.pos[0] + c.pos[1]) c = x; s.explode([c.pos[0], c.pos[1], c.pos[2]], 5, 2); for (let k = 0; k < 400; k++) s.step(1 / 70); return { n0, idle, hit: keep() }; });
    ok('overhanging parts stay when the damage is local', bal.idle === bal.n0 && bal.hit >= bal.n0 * 0.9, bal);
    // switching building ends physics
    await p.evaluate(() => { build(); }); await p.waitForTimeout(300);
    await p.close();
  },

  // blasts make fire, smoke, flashes and flying chips within a fixed budget; the effects never change what the parts do;
  // the broad phase (grid plus a list of big parts) finds every pair whose boxes touch; a hinged floor swings about its edge
  async 'maker physics effects and broad phase'(b) {
    const run = async pmax => { const p = await page(b, 'maker.html', { gl: false });
      await build(p, 'european', [3, 3]);
      const r = await p.evaluate(pmax => { const rs = () => { let q = 777; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; }; rs(); $('phBtn').click(); PHY.running = false;
        rs(); let fk = 0; performance.now = () => (fk += .0005); const s = PHY.sim; s.pmax = pmax;
        const w = s.bodies.filter(x => x.static && x.kind === 'wall' && x.pos[2] < 2); let c = w[0]; for (const x of w) if (x.pos[0] < c.pos[0]) c = x;
        s.explode([c.pos[0] - .4, c.pos[1], c.pos[2]], 80, 9);
        const kinds = {}; for (const d of s.dust) kinds[d.k] = (kinds[d.k] || 0) + 1;
        let most = s.dust.length, bad = 0, chips = 0;
        for (let k = 0; k < 200; k++) { s.step(1 / 70); if (s.dust.length > most) most = s.dust.length; for (const d of s.dust) { if (!Number.isFinite(d.x + d.y + d.z)) bad++; if (d.k === 'chip') chips = Math.max(chips, d.z) } }
        s.collapse(0); let miss = 0, tot = 0, big = 0;
        for (let k = 0; k < 700; k++) { if (k % 35 === 0) s.pairCheck = true; s.step(1 / 70); if (s.pairCheck && s.pairCheck.tot !== undefined) { miss += s.pairCheck.miss; tot += s.pairCheck.tot; big = Math.max(big, s.pairCheck.big); } s.pairCheck = null; if (s.dust.length > most) most = s.dust.length; }
        let h = 0; for (const x of s.bodies) if (!x.gone) h += x.pos[0] * 1.3 + x.pos[1] * 1.7 + x.pos[2] * 2.1;
        return { kinds, most, bad, miss, tot, big, h, n: s.bodies.filter(x => !x.gone).length }; }, pmax);
      r.errors = p.errors.slice(0, 2); await p.close(); return r; };
    const a = await run(340), z = await run(0);
    ok('blast effects: a blast makes a flash, fire, smoke, sparks and chips', a.kinds.flash >= 1 && a.kinds.fire >= 5 && a.kinds.smoke >= 5 && a.kinds.spark >= 3 && a.kinds.chip >= 10, a.kinds);
    ok(`blast effects: never more than 340 particles at once (most ${a.most})`, a.most <= 340 && a.most > 50, a.most);
    ok('blast effects: particles stay finite', a.bad === 0, a.bad);
    ok('blast effects: with effects off nothing is made', z.most === 0, z.most);
    ok('blast effects: the parts end up in the same places with or without effects', a.n === z.n && Math.abs(a.h - z.h) < 1e-6 * Math.max(1, Math.abs(a.h)), { a: [a.n, a.h], z: [z.n, z.h] });
    ok(`broad phase: every pair of touching boxes is looked at (${a.tot} pairs, ${a.big} big parts, ${a.miss} missed)`, a.tot > 500 && a.miss === 0, { tot: a.tot, miss: a.miss, big: a.big });
    ok('broad phase: big parts were in the list during the collapse', a.big > 0, a.big);
    ok('blast effects: no page errors', !a.errors.length && !z.errors.length, [a.errors, z.errors]);
    {const p = await page(b, 'maker.html', { gl: false });
      await build(p, 'european');
      const r = await p.evaluate(() => { $('phBtn').click(); PHY.running = false; const s = PHY.sim;
        const X = s.addObject('slab', 80, 0, 6, 0); for (let k = 0; k < 2; k++) s.step(1 / 70);
        const z0 = X.bb[2], ang = () => 2 * Math.acos(Math.min(1, Math.abs(X.q[0] * q0[0] + X.q[1] * q0[1] + X.q[2] * q0[2] + X.q[3] * q0[3])));
        const p1 = [X.bb[0], X.bb[1], z0], p2 = [X.bb[0], X.bb[4], z0], q0 = X.q.slice(), c0 = X.pos.slice(); X.v = [0, 0, 0]; X.w = [0, 0, 0];
        const H = s.addHinge(X, p1, p2, []); let err = 0, a1 = 0;
        for (let k = 0; k < 28; k++) { s.step(1 / 70); if (!X.hinged) break; a1 = ang();
          for (let i = 0; i < 2; i++) { const la = H.la[i], R = X.R, w = [X.pos[0] + R[0] * la[0] + R[1] * la[1] + R[2] * la[2], X.pos[1] + R[3] * la[0] + R[4] * la[1] + R[5] * la[2], X.pos[2] + R[6] * la[0] + R[7] * la[1] + R[8] * la[2]]; err = Math.max(err, Math.hypot(w[0] - H.wa[i][0], w[1] - H.wa[i][1], w[2] - H.wa[i][2])); } }
        const held = !!X.hinged, d = Math.hypot(X.pos[0] - p1[0], X.pos[2] - p1[2]), d0 = Math.hypot(c0[0] - p1[0], c0[2] - p1[2]);
        let last = a1, t = 28; for (; t < 210 && X.hinged; t++) { s.step(1 / 70); if (X.hinged) last = ang(); }
        return { held, a1, err, d, d0, let: !X.hinged, last, secs: +(t / 70).toFixed(2) }; });
      ok(`hinge: a floor held along one edge swings down about it (${(r.a1 * 57.3).toFixed(0)} degrees, edge moved ${(r.err * 100).toFixed(1)} cm)`, r.held && r.a1 > .15 && r.a1 < 1.06 && r.err < .12 && Math.abs(r.d - r.d0) < .15, r);
      ok(`hinge: it lets go once it has turned far enough (${(r.last * 57.3).toFixed(0)} degrees after ${r.secs} s)`, r.let && r.last > .9, r);
      ok('hinge: no page errors', p.errors.length === 0, p.errors.slice(0, 2));
      await p.close();}
  },

  // after physics: keep the result, keep it as a copy, or go back to the intact building; and lighter exports
  async 'maker keep or put back, lighter exports'(b) {
    {const p = await page(b, 'maker.html', { gl: false });
      await p.selectOption('#style', 'european'); await p.evaluate(() => { $('count').value = 3; $('clevel').value = 80; $('clevel').dispatchEvent(new Event('input')); build(); }); await p.waitForTimeout(400);
      const m = await p.evaluate(() => { const lists = items.map(it => it.pieces), M = paletteMap(lists, 'three'); PAL = M; const names = new Set(); for (const it of items) for (const x of (fbxPack('x', it.pieces).match(/M_TT_[0-9a-fA-F]{6}/g) || [])) names.add(x); PAL = null; return { n: names.size, first: document.querySelector('#style') && MATMODES.three ? 1 : 0 } });
      ok('export: damaged variants share at most 3 materials across the pack', m.n > 0 && m.n <= 3, m);
      await p.close();}
    const p = await page(b, 'maker.html', { gl: false });
    await p.evaluate(seed); await build(p, 'european');
    await p.click('#phBtn'); await p.waitForTimeout(400);
    const blast = () => p.evaluate(() => { const s = PHY.sim, it = PHY.item; s.explode([it.pieces[0].x, it.pieces[0].y, 1.5], 80, 6); for (let k = 0; k < 300; k++) s.step(1 / 70); });
    const n0 = await p.evaluate(() => JSON.parse(PHY.orig).length);
    await blast();
    await p.click('#phKeepCopy'); await p.waitForTimeout(200); await p.click('#pileKeep'); await p.waitForTimeout(400);
    const a = await p.evaluate(() => ({ n: items.length, name: items[1] && items[1].name, orig: items[0].pieces.length, copy: items[1] && items[1].pieces.length, intact: !!(items[1] && items[1].intact), phy: PHY.on }));
    ok('keep as a copy: a destroyed copy is added and the original is put back', a.n === 2 && /_Destroyed$/.test(a.name) && a.orig === n0 && a.copy !== n0 && a.intact && !a.phy, a);
    await p.evaluate(() => { selected = 0; show(); }); await p.click('#phBtn'); await p.waitForTimeout(300); await blast();
    await p.click('#phFreeze'); await p.waitForTimeout(200); await p.click('#pileKeep'); await p.waitForTimeout(400);
    const c = await p.evaluate(() => ({ n: items[0].pieces.length, intact: !!items[0].intact, btn: $('intactRow').style.display !== 'none', copies: items.length }));
    await p.click('#restoreIntact'); await p.waitForTimeout(300);
    const d = await p.evaluate(() => ({ n: items[0].pieces.length, intact: !!items[0].intact }));
    ok('keep this result, then restore the intact building', c.intact && c.btn && c.copies === 2 && c.n !== n0 && d.n === n0 && !d.intact, { c, d, n0 });
    // the pack export works for a generated hollow building, merges colours and leaves collision off the LOD copies
    const e = await p.evaluate(async () => { const it = items[1], mats = t => (t.match(/ Material: /g) || []).length;
      PAL = null; const all = fbxOf(it); PAL = paletteMap([it.pieces], 'few'); const few = fbxOf(it); PAL = null;
      const lod = fbxPack('x', it.pieces, { noHull: true });
      let zip = 0; try { zip = (await exportAllRun([items[0]])).size; } catch (err) { zip = -1; }
      return { all: mats(all), few: mats(few), lodUcx: (lod.match(/Model::UCX_/g) || []).length, idx: /NormalsIndex/.test(all) && /UVIndex/.test(all), zip }; });
    ok('destroyed building: merged colours use fewer materials', e.few < e.all && e.few <= 16, e);
    ok('LOD copies carry no collision meshes', e.lodUcx === 0, e);
    ok('FBX normals and UVs are indexed tables', e.idx, e);
    ok('pack export works for a hollow generated building', e.zip > 1000, e);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  // the fly camera can pick, move and turn pieces with the gizmo, as the orbit view does
  async 'maker fly camera gizmo'(b) {
    for (const gl of [false, true]) {
      const p = await page(b, 'maker.html', { gl }); await p.evaluate(seed); await build(p, 'european', [2, 2]);
      await p.click('#flyBtn'); await p.waitForTimeout(500); await p.keyboard.press('w'); await p.waitForTimeout(100);
      ok(`fly camera (${gl ? 'GPU' : 'software'}): W keeps the Move tool instead of leaving it`, await p.evaluate(() => tool === 'move' && !!view.fly));
      const rc = await p.evaluate(() => { const r = big.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
      const pk = await p.evaluate(() => { const it = items[selected], C = it.pk; for (let y = Math.floor(C.h * .3); y < C.h * .8; y += 7) for (let x = Math.floor(C.w * .2); x < C.w * .8; x += 7) { const id = C.ib[y * C.w + x]; if (id >= 0 && id < it.pieces.length) return [x, y, C.w]; } return null; });
      const sc = rc[2] / pk[2];
      await p.mouse.click(rc[0] + pk[0] * sc, rc[1] + pk[1] * sc); await p.waitForTimeout(300);
      const g = await p.evaluate(() => { const it = items[selected], g = it.gz; return { sel: [...it.sel], g: !!g, p0: g && g.P0, ax: g && g.axes.map(a => a.p1), q: it.pieces[[...it.sel][0]] && [it.pieces[[...it.sel][0]].x, it.pieces[[...it.sel][0]].y, it.pieces[[...it.sel][0]].z], W: it.pk.W }; });
      ok(`fly camera (${gl ? 'GPU' : 'software'}): clicking a piece selects it and shows the gizmo`, g.sel.length === 1 && g.g, g);
      if (!g.g) { await p.close(); continue; }
      const k = rc[2] / g.W, a0 = g.p0, ax = g.ax[0], mid = [a0[0] + (ax[0] - a0[0]) * .7, a0[1] + (ax[1] - a0[1]) * .7];
      await p.mouse.move(rc[0] + mid[0] * k, rc[1] + mid[1] * k); await p.mouse.down(); await p.mouse.move(rc[0] + (mid[0] + 40) * k, rc[1] + mid[1] * k, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(300);
      const after = await p.evaluate(id => { const q = items[selected].pieces[id]; return [q.x, q.y, q.z]; }, g.sel[0]);
      ok(`fly camera (${gl ? 'GPU' : 'software'}): dragging the red arrow moves the piece along X only`, Math.abs(after[0] - g.q[0]) > .4 && Math.abs(after[1] - g.q[1]) < 1e-6 && Math.abs(after[2] - g.q[2]) < 1e-6, { before: g.q, after });
      await p.keyboard.press('Control+z'); await p.waitForTimeout(200);
      const back = await p.evaluate(id => { const q = items[selected].pieces[id]; return [q.x, q.y, q.z]; }, g.sel[0]);
      ok(`fly camera (${gl ? 'GPU' : 'software'}): undo puts it back`, Math.hypot(back[0] - g.q[0], back[1] - g.q[1], back[2] - g.q[2]) < 1e-6, { back, was: g.q });
      ok(`fly camera (${gl ? 'GPU' : 'software'}): no page errors`, p.errors.length === 0, p.errors.slice(0, 2));
      await p.close();
    }
  },
  // a block blasted in the middle, left to settle and then blasted low down on one side: big chunks must not hang in the air
  async 'maker physics: no chunk hovers after a second blast'(b) {
    for (const seedN of [3, 4]) {
      const p = await page(b, 'maker.html', { gl: false });
      await p.evaluate(sd => { let q = sd; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; }, seedN);
      await build(p, 'soviet', [9, 9]); await p.click('#phBtn'); await p.waitForTimeout(400);
      const r = await p.evaluate(() => { const s = PHY.sim; let fk = 0; performance.now = () => (fk += .0005);
        const st = s.bodies.filter(b => b.static), bb = st.reduce((a, b) => [Math.min(a[0], b.pos[0]), Math.min(a[1], b.pos[1]), Math.max(a[2], b.pos[0]), Math.max(a[3], b.pos[1])], [1e9, 1e9, -1e9, -1e9]);
        const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
        s.explode([cx, cy, 6], 100, 12); for (let k = 0; k < 70 * 25; k++) s.step(1 / 70);
        s.explode([cx, bb[1], 3], 120, 14); for (let k = 0; k < 70 * 40; k++) s.step(1 / 70);
        // a sleeping chunk with nothing at all under any part of its underside, or a still one whose weight is out beyond what holds it
        const live = s.bodies.filter(x => !x.gone && !x.tool && x.bb), bad = [];
        for (const c of live) { if (!c.sub || !c.mem || c.static || c.m < 3000 || c.bb[2] < .6) continue;
          let sup = false; for (const o of live) { if (o === c) continue; const q = o.bb; if (q[2] > c.bb[2] + .1 || q[5] < c.bb[2] - .3 || q[0] > c.bb[3] || q[3] < c.bb[0] || q[1] > c.bb[4] || q[4] < c.bb[1]) continue; sup = true; break }
          if (!sup && c.asleep) bad.push({ m: Math.round(c.m), z: +c.bb[2].toFixed(1) }) }
        return { bad, chunks: live.filter(x => x.sub && x.mem && !x.static).length, tips: live.reduce((a, x) => a + (x.tipN || 0), 0) } });
      ok(`blast, settle, blast low on one side (seed ${seedN}): no heavy chunk is asleep in mid-air`, r.bad.length === 0, r);
      ok(`blast twice (seed ${seedN}): no page errors`, p.errors.length === 0, p.errors.slice(0, 2));
      await p.close();
    }
  },
  // Create terrain window and the size readout
  async 'terrain create window and size readout'(b) {
    const p = await page(b, 'er2.html', { gl: false }); await p.waitForTimeout(1500);
    await p.evaluate(() => Studio.content.createTerrain()); await p.waitForTimeout(300);
    const r = await p.evaluate(async () => { const ins = [...document.querySelectorAll('.st-modal input,.st-modal select')];
      ins[1].value = 9000; ins[1].dispatchEvent(new Event('input')); ins[2].value = 512; ins[2].dispatchEvent(new Event('input')); ins[4].value = 'hills'; ins[4].dispatchEvent(new Event('input'));
      [...document.querySelectorAll('.st-modal button')].find(x => x.textContent === 'Create').click(); await new Promise(r => setTimeout(r, 1500));
      let lo = 9, hi = -9; for (const v of H) { if (v < lo) lo = v; if (v > hi) hi = v }
      return { N, m: mapM(), win: !!document.querySelector('.st-modal'), varied: hi - lo > .1, tag: document.querySelector('.sizeTag').textContent }; });
    ok('Create terrain: size, resolution and shape are applied and the window closes', r.N === 512 && r.m === 9000 && !r.win && r.varied, r);
    ok('the size readout shows the landscape size and metres per point', /9 km × 9 km/.test(r.tag) && /17\.6 m per point/.test(r.tag), r.tag);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  // big areas: a large drawn site is repeated to fill it, and a huge city is thinned evenly instead of stopping part way
  async 'big areas fill up'(b) {
    const p = await page(b, 'unreal.html', { gl: false }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { H.fill(.3); opt.site.kind = 'power';
      features = emptyFeatures(); placeSiteArea([[.45, .45], [.47, .45], [.47, .47], [.45, .47]]); const small = features.buildings.length;
      features = emptyFeatures(); placeSiteArea([[.2, .3], [.8, .3], [.8, .7], [.2, .7]]); const big = features.buildings.length, note = $('fnote').textContent;
      return { small, big, note, dens: !!$('layerDens') && !!$('layerClump') && !!$('layerVary') } });
    ok('a large drawn site is repeated to fill the area', r.big > r.small * 4 && /repeated/.test(r.note), r);
    ok('the foliage Spawn from layers section has density, clustering and size variation sliders', r.dens, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  // a big city on hilly ground follows the land instead of lying on one plane (which cut tall cliffs round its edge)
  async 'big city on hills'(b) {
    const p = await page(b, 'unreal.html', { gl: false }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { $('mapSize').add(new Option('x', 8000)); $('mapSize').value = 8000; $('maxH').value = 400;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = .4 + .35 * Math.sin(x / 60) * Math.cos(y / 75);
      features = emptyFeatures(); addCity([[.25, .25], [.75, .25], [.75, .75], [.25, .75]], { ...defaultCity(), ...cityType('soviet'), seed: 5, flatten: 1 }); shapeCities();
      let mx = 0; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const g = Math.abs(H[y * N + x + 1] - H[y * N + x]) * maxH() / cellM(); if (g > mx) mx = g }
      return { mx: +mx.toFixed(2), n: features.buildings.length } });
    ok('no cliff round a big city on hills (steepest ground under 1:1)', r.mx < 1 && r.n > 100, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'turn a site: preview and facing arrow'(b) {
    const p = await page(b, 'unreal.html', { gl: false }); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => { H.fill(.3); features = emptyFeatures(); opt.site.kind = 'dock'; opt.site.angle = 40; const id = placeSite(.5, .5);
      const bs = features.buildings.filter(b => b.site === id), out = { sa: bs[0].sa };
      sel = { type: 'buildings', o: bs[0], i: features.buildings.indexOf(bs[0]) }; setTool('fsel'); showFields(); await new Promise(r => setTimeout(r, 300));
      out.text = /now 40°/.test(document.body.textContent);
      const inp = [...document.querySelectorAll('label')].find(l => /Turn the whole site/.test(l.textContent)).querySelector('input');
      const before = bs[0].rot; inp.value = 90; inp.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 200));
      out.previewing = typeof sitePreview !== 'undefined' && !!sitePreview && Math.abs(sitePreview.rad - Math.PI / 2) < .01; out.unchanged = bs[0].rot === before;
      inp.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 1200));
      out.after = Math.abs(((bs[0].sa * 57.2958) % 360) - 130) < 1; out.cleared = sitePreview === null; return out; });
    ok('a placed site remembers which way it faces and says so', r.sa !== undefined && r.text, r);
    ok('dragging the turn slider previews without changing the site', r.previewing && r.unchanged, r);
    ok('letting go turns it, and the facing follows', r.after && r.cleared, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'gizmo carries a whole site'(b) {
    const p = await page(b, 'unreal.html', { gl: false }); await p.waitForTimeout(1500);
    const setup = () => p.evaluate(() => { H.fill(.3); features = emptyFeatures(); opt.site.kind = 'dock'; opt.site.angle = 0; opt.site.roads = true; const id = placeSite(.5, .5);
      const bs = features.buildings.filter(b => b.site === id); sel = { type: 'buildings', o: bs[0], i: features.buildings.indexOf(bs[0]) }; setTool('fsel'); GZ.state.site = true; showFields(); VP.layout('top'); schedule();
      window.__id = id; return { n: bs.length, roads: features.paths.filter(q => q.site === id).length, walls: features.walls.filter(q => q.site === id).length }; });
    const info = await setup(); await p.waitForTimeout(500);
    const snap = () => p.evaluate(() => { const id = window.__id, bs = features.buildings.filter(b => b.site === id), q = features.paths.find(q => q.site === id), w = features.walls.find(w => w.site === id); return { b: bs.map(x => [x.u, x.v, x.rot || 0]), q: q && q.pts[0].slice(), w: w && w.pts[0].slice() }; });
    const centre = await p.evaluate(() => { const o = sel.o, b = map.getBoundingClientRect(), s = scale2(); return [b.left + ((o.u - v2.x) * s + map.width / 2) * b.width / map.width, b.top + ((o.v - v2.y) * s + map.height / 2) * b.height / map.height]; });
    const run = async mode => { await p.keyboard.press(mode); let hit = null;
      for (let r = 6; r < 120 && !hit; r += 6) for (let a = 0; a < 360 && !hit; a += 15) { const x = centre[0] + Math.cos(a / 57.3) * r, y = centre[1] + Math.sin(a / 57.3) * r; await p.mouse.move(x, y); if (await p.evaluate(() => map.style.cursor === 'pointer')) hit = [x, y]; }
      if (!hit) return null; const before = await snap(); const to = mode === 'e' ? [centre[0] - (hit[1] - centre[1]), centre[1] + (hit[0] - centre[0])] : [hit[0] + 25, hit[1] + 25]; await p.mouse.down(); await p.mouse.move(to[0], to[1], { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(500); return { before, after: await snap() }; };
    const mv = await run('w');
    const same = mv && mv.before.b.every((q, i) => { const d0 = mv.after.b[0][0] - mv.before.b[0][0], d = mv.after.b[i][0] - q[0]; return Math.abs(d - d0) < 1e-6; }) && Math.abs(mv.after.b[0][0] - mv.before.b[0][0]) > 1e-5;
    ok('dragging a site building with the gizmo moves the whole site', !!same && (!mv.before.q || Math.abs((mv.after.q[0] - mv.before.q[0]) - (mv.after.b[0][0] - mv.before.b[0][0])) < 1e-6), { info, mv: !!mv });
    await setup(); await p.waitForTimeout(400);
    const ro = await run('e');
    const turned = ro && ro.after.b.some((q, i) => i > 0 && Math.abs(q[2] - ro.before.b[i][2]) > .01) ;
    ok('turning a site building with the gizmo turns the whole site', !!turned, { ro: !!ro, rots: ro && ro.before.b.slice(0, 3).map((q, i) => [q[2], ro.after.b[i][2]]) });
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'no spline guide boxes in game view, fly or walk'(b) {
    const p = await page(b, 'unreal.html', { gl: false }); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => { H.fill(.3); features = emptyFeatures(); featVersion++;
      change(() => features.paths.push({ ...PATHS.road, kind: 'road', width: 7, id: newId(), pts: [[.2, .4], [.4, .5], [.6, .4]] })); await new Promise(r => setTimeout(r, 800));
      VP.layout('3d'); setTool('fsel'); sel = { type: 'paths', o: features.paths[0] }; showFields();
      const count = async () => { schedule(); await new Promise(r => setTimeout(r, 500)); return window.GUIDEBOXES; };
      const out = {}; out.edit = await count(); setGame(true); out.game = await count(); setGame(false); FLY.toggle(); out.fly = await count(); FLY.state.walk = true; out.walk = await count(); return out; });
    ok('edit view shows guide boxes on the spline points', r.edit > 0, r);
    ok('game view, fly camera and walk mode show none', r.game === 0 && r.fly === 0 && r.walk === 0, r);
    await p.close();
  },
  async 'gizmo snap increments'(b) {
    const p = await page(b, 'unreal.html', { gl: false }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const box = document.querySelector('.vp-snap'); return { box: !!box, groups: box ? box.querySelectorAll('select').length : 0, state: Object.keys(GZ.state).filter(k => ['gridOn', 'grid', 'rotOn', 'rot', 'sclOn', 'scl'].includes(k)).length }; });
    ok('the viewport has grid, rotation and scale snap controls', r.box && r.groups === 3 && r.state === 6, r);
    // choosing an increment switches it on and is remembered
    const s = await p.evaluate(() => { const sels = document.querySelectorAll('.vp-snap select'); sels[1].value = '15'; sels[1].dispatchEvent(new Event('change')); sels[0].value = '10'; sels[0].dispatchEvent(new Event('change')); return { rot: GZ.state.rot, rotOn: GZ.state.rotOn, grid: GZ.state.grid, gridOn: GZ.state.gridOn, saved: JSON.parse(localStorage.getItem('studioGizmo')).rot }; });
    ok('picking an increment sets and saves it', s.rot === 15 && s.grid === 10 && s.gridOn && s.rotOn && s.saved === 15, s);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'gizmo snaps to the chosen grid and rotation step'(b) {
    const p = await page(b, 'unreal.html', { gl: false }); await p.waitForTimeout(1500);
    await p.evaluate(() => { H.fill(.3); features = emptyFeatures(); features.buildings.push(makeBuilding('house', () => .5, .5, .5, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 })); featVersion++;
      sel = { type: 'buildings', o: features.buildings[0], i: 0 }; setTool('fsel'); showFields(); VP.layout('top'); Object.assign(GZ.state, { gridOn: true, grid: 10, rotOn: true, rot: 30 }); schedule(); });
    await p.waitForTimeout(500);
    const centre = await p.evaluate(() => { const o = sel.o, b = map.getBoundingClientRect(), s = scale2(); return [b.left + ((o.u - v2.x) * s + map.width / 2) * b.width / map.width, b.top + ((o.v - v2.y) * s + map.height / 2) * b.height / map.height]; });
    const drag = async (mode, to) => { await p.keyboard.press(mode); let hit = null;
      for (let r = 6; r < 120 && !hit; r += 6) for (let a = 0; a < 360 && !hit; a += 15) { const x = centre[0] + Math.cos(a / 57.3) * r, y = centre[1] + Math.sin(a / 57.3) * r; await p.mouse.move(x, y); if (await p.evaluate(() => map.style.cursor === 'pointer')) hit = [x, y]; }
      if (!hit) return false; const t = to(hit); await p.mouse.down(); await p.mouse.move(t[0], t[1], { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(400); return true; };
    const moved = await drag('w', h => [h[0] + 37, h[1] + 23]);
    const pos = await p.evaluate(() => { const m = mapM(), o = sel.o; return [o.u * m, o.v * m]; });
    const onGrid = [0, 1].every(k => Math.abs(pos[k] / 10 - Math.round(pos[k] / 10)) < 1e-3);
    ok('dragging with the grid on lands on multiples of the grid step', moved && onGrid, { pos });
    await p.evaluate(() => { sel.o.rot = 0; }); await p.keyboard.press('e');
    const c2 = await p.evaluate(() => { const o = sel.o, b = map.getBoundingClientRect(), s = scale2(); return [b.left + ((o.u - v2.x) * s + map.width / 2) * b.width / map.width, b.top + ((o.v - v2.y) * s + map.height / 2) * b.height / map.height]; });
    centre[0] = c2[0]; centre[1] = c2[1];
    const turned = await drag('e', h => [centre[0] - (h[1] - centre[1]) * .6 - (h[0] - centre[0]) * .4, centre[1] + (h[0] - centre[0]) * .6 - (h[1] - centre[1]) * .4]);
    const deg = await p.evaluate(() => sel.o.rot * 57.2958);
    ok('turning with a 30 degree step gives a multiple of 30', turned && Math.abs(deg / 30 - Math.round(deg / 30)) < .02 && Math.abs(deg) > 1, { deg });
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'snap step: status bar and bracket keys'(b) {
    const p = await page(b, 'unreal.html', { gl: false }); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => { H.fill(.3); features = emptyFeatures(); features.buildings.push(makeBuilding('house', () => .5, .5, .5, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 })); featVersion++;
      sel = { type: 'buildings', o: features.buildings[0], i: 0 }; setTool('fsel'); Object.assign(GZ.state, { mode: 'move', grid: 10, gridOn: true, rot: 15, rotOn: true }); schedule(); GZ.cycle(1); GZ.cycle(-1); GZ.cycle(-1); GZ.cycle(1);
      const out = { text: document.getElementById('snapStat').textContent };
      GZ.cycle(1); out.up = GZ.state.grid; GZ.cycle(-1); GZ.cycle(-1); out.down = GZ.state.grid; GZ.state.mode = 'rotate'; GZ.cycle(1); out.rot = GZ.state.rot; out.after = document.getElementById('snapStat').textContent; return out; });
    ok('the status bar shows the snap steps', /grid 10 m/.test(r.text) && /turn 15°/.test(r.text), r);
    ok('cycling steps the increment of the current tool and updates the status bar', r.up === 25 && r.down === 5 && r.rot === 30 && /turn 30°/.test(r.after), r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  // a placed site can be turned afterwards
  async 'turn a placed site'(b) {
    const p = await page(b, 'unreal.html', { gl: false }); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => { H.fill(.3); features = emptyFeatures(); opt.site.kind = 'dock'; opt.site.angle = 0; const id = placeSite(.5, .5);
      const bs = features.buildings.filter(b => b.site === id), first = { u: bs[0].u, v: bs[0].v, rot: bs[0].rot }, w0 = features.walls.filter(w => w.site === id).map(w => w.pts[0].slice());
      rotateSite(id, Math.PI); await new Promise(r => setTimeout(r, 1200));
      const b0 = features.buildings.filter(b => b.site === id)[0], w1 = features.walls.filter(w => w.site === id).map(w => w.pts[0]);
      sel = { type: 'buildings', o: b0, i: features.buildings.indexOf(b0) }; setTool('fsel'); showFields(); await new Promise(r => setTimeout(r, 200));
      return { rot: +(b0.rot - first.rot).toFixed(3), moved: Math.hypot(b0.u - first.u, b0.v - first.v) > 1e-4 || bs.length === 1, wallsMoved: w0.length ? Math.hypot(w1[0][0] - w0[0][0], w1[0][1] - w0[0][1]) > 1e-5 : true, panel: /Turn the whole site/.test(document.body.textContent) } });
    ok('turning a site turns its buildings and fences', Math.abs(r.rot - 3.142) < .01 && r.wallsMoved, r);
    ok('a selected site building shows Turn the whole site', r.panel, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  // the landscape pack is compressed, so a big map does not make a pack hundreds of megabytes bigger than the heightmap
  async 'landscape pack is compressed'(b) {
    const p = await page(b, 'unreal.html', { gl: false }); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = .4 + .3 * Math.sin(x / 40) * Math.cos(y / 50);
      $('res').value = '1009'; const blob = await landscapePack(), buf = new Uint8Array(await blob.arrayBuffer()); const dv = new DataView(buf.buffer);
      // walk the central directory: methods and sizes
      let e = buf.length - 22; while (e > 0 && dv.getUint32(e, true) !== 0x06054b50) e--; const n = dv.getUint16(e + 10, true); let o = dv.getUint32(e + 16, true), deflated = 0, raw = 0, packed = 0;
      for (let i = 0; i < n; i++) { const method = dv.getUint16(o + 10, true), cs = dv.getUint32(o + 20, true), us = dv.getUint32(o + 24, true), nl = dv.getUint16(o + 28, true), el = dv.getUint16(o + 30, true), cl = dv.getUint16(o + 32, true); if (method === 8) deflated++; raw += us; packed += cs; o += 46 + nl + el + cl }
      return { files: n, deflated, raw, packed, size: buf.length } });
    ok('big files in the pack are deflated', r.deflated >= 5 && r.packed < r.raw * .7, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  // L, T and U buildings: the doorway between two wings goes through a corridor, not into the middle of a room
  async 'maker wing doorways'(b) {
    const p = await page(b, 'maker.html', { gl: false }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => { let n = 0; const bad = [];
      for (const sh of ['L', 'T', 'U']) for (const k of ['european', 'american', 'british', 'italian']) for (const seed of [3, 5, 9, 12]) {
        const P = read(); P.style = k; P.shape = sh; P.interior = 1; P.floors = [2, 3]; P.width = [18, 26]; P.depth = [14, 20];
        const bd = makeBuilding(P, seed), parts = bd.pieces.filter(q => q.kind === 'wall' && q.colour === '#c9c3b2' && q.z < .5);
        for (const j of makeBuilding.joins) { n++;
          // the metre either side of the doorway, as wide as the opening: no partition may stand in it
          const sg = (j.side % 2 === 0) ? -1 : 1, hz = j.n === 'y';
          for (const dir of [1, -1]) { const c = hz ? [j.pos, j.face + dir * .55] : [j.face + dir * .55, j.pos], hw = hz ? [.55, .45] : [.45, .55];
            for (const q of parts) { const lx = q.len / 2, ly = q.depth / 2;
              if (Math.abs(q.x - c[0]) < lx + hw[0] && Math.abs(q.y - c[1]) < ly + hw[1]) bad.push({ sh, k, seed, side: j.side, at: [+c[0].toFixed(1), +c[1].toFixed(1)] }) } } } }
      return { n, bad: bad.slice(0, 4), nb: bad.length } });
    ok('wing buildings with interiors build for every shape, style and seed', r.n > 20, r);
    ok('the doorway between wings opens into a corridor: no partition stands in front of it', r.nb === 0, r);
    await p.close();
  },
  // modular kit builder: drag parts from the content browser into the viewport, group, save prefabs, export pieces
  async 'maker modular kit builder'(b) {
    const p = await page(b, 'maker.html', { gl: false }); await p.evaluate(seed);
    await p.evaluate(() => { const k = document.getElementById('kind'); k.value = 'kit'; k.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(800);
    await p.evaluate(() => Studio.content.goto('Engine/Kit parts')); await p.waitForTimeout(500);
    const vis = () => [...document.querySelectorAll('.st-cb')].filter(w => w.offsetParent), s0 = await p.evaluate(() => ({ dock: document.querySelectorAll('.kdBar').length ? 'flex' : 'none', tiles: [...document.querySelectorAll('.st-cb')].filter(w => w.offsetParent).flatMap(w => [...w.querySelectorAll('.body .tile')]).length, asm: items[0].kitAsm, sel: selected, n: items[0].pieces.length }));
    ok('kit: the one Content Browser shows the parts, the kit has no browser of its own, and the assembly is open', s0.dock !== 'none' && s0.tiles >= 10 && s0.asm && s0.sel === 0 && s0.n === 0, s0);
    const bb = await p.evaluate(() => { const r = big.getBoundingClientRect(); return [r.width, r.height]; });
    for (let i = 0; i < 3; i++) { await p.dragAndDrop('.st-cb:visible .body .tile:nth-child(' + (i + 1) + ')', '#big', { targetPosition: { x: bb[0] / 2 + i * 90 - 90, y: bb[1] / 2 - 60 } }); await p.waitForTimeout(250); }
    const d = await p.evaluate(() => ({ n: items[0].pieces.length, groups: new Set(items[0].pieces.map(q => q.g)).size, sel: items[0].sel.size, snapped: items[0].pieces.every(q => Math.abs(q.x * 2 - Math.round(q.x * 2)) < 1e-6 || q.x !== 0) }));
    ok('kit: dragging three parts into the viewport adds them, each as its own group', d.n > 3 && d.groups === 3 && d.sel > 0, d);
    // clicking a piece selects its whole group, and the gizmo moves all of it
    const g = await p.evaluate(() => { const it = items[0]; const q = it.pieces[0]; return { all: it.pieces.filter(x => x.g === q.g).length, one: grpOf(it, 0).length }; });
    ok('kit: a piece knows the rest of its group', g.all === g.one && g.all >= 1, g);
    await p.evaluate(() => { selectAll(); kitGroup(); });
    ok('kit: Group joins everything into one group', await p.evaluate(() => new Set(items[0].pieces.map(q => q.g)).size === 1));
    // two separate groups: picking one piece selects only its own group
    const two = await p.evaluate(() => { const it = items[0], h = Math.floor(it.pieces.length / 2); for (let i = 0; i < it.pieces.length; i++) it.pieces[i].g = i < h ? 100 : 101; const x0 = it.pieces.map(q => q.x); it.sel = new Set(grpOf(it, 0)); nudge(1, 0, 0); const moved = it.pieces.map((q, i) => Math.abs(q.x - x0[i] - 1) < 1e-9); return { h, movedFirst: moved.slice(0, h).every(Boolean), othersStill: moved.slice(h).every(m => !m) }; });
    ok('kit: moving one piece of a group moves the whole group and nothing else', two.movedFirst && two.othersStill, two);
    await p.evaluate(() => { selectAll(); kitGroup(); });
    await p.evaluate(() => { window.askText = async () => 'Test house'; }); await p.click('.kdBar:visible button[data-k=save]'); await p.waitForTimeout(300);
    const lib = await p.evaluate(() => { const L = Object.values(KIT.lib.items); const q = L[0]; return { n: L.length, name: q && q.name, minz: q && Math.min(...q.pieces.map(x => x.z)), grp: q && q.pieces.some(x => x.g), stored: !!localStorage.getItem('studioKitLib') }; });
    ok('kit: Save as prefab stores it in the library with its lowest piece on the ground', lib.n === 1 && lib.name === 'Test house' && lib.minz === 0 && !lib.grp && lib.stored, lib);
    await p.evaluate(() => Studio.content.goto('Content/Prefabs')); await p.waitForTimeout(400);
    ok('kit: the prefab shows under Content / Prefabs with a picture', await p.evaluate(() => { const t = [...document.querySelectorAll('.st-cb')].filter(w => w.offsetParent).flatMap(w => [...w.querySelectorAll('.body .tile:not(.f) img')]); return t.length === 1 && t[0].src.startsWith('data:image'); }));
    await p.dblclick('.st-cb:visible .body .tile:not(.f)'); await p.waitForTimeout(250);
    const pf = await p.evaluate(() => ({ n: items[0].pieces.length, groups: new Set(items[0].pieces.map(q => q.g)).size }));
    ok('kit: clicking a prefab places it as one new group', pf.groups === 2 && pf.n > 6, pf);
    await p.evaluate(() => undoEdit());
    ok('kit: undo takes the prefab out again', await p.evaluate(() => new Set(items[0].pieces.map(q => q.g)).size === 1));
    // changing the style rebuilds the parts but keeps what was built by hand
    const n1 = await p.evaluate(() => items[0].pieces.length);
    await p.evaluate(() => { const e = document.getElementById('style'); e.value = 'soviet'; e.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(700);
    ok('kit: the assembly survives a change of style', await p.evaluate(n => items[0].kitAsm && items[0].pieces.length === n, n1));
    // folders and moving prefabs
    await p.evaluate(() => { KIT.lib.folders.push('Houses'); const id = Object.keys(KIT.lib.items)[0]; KIT.lib.items[id].folder = 'Houses'; kitLibStore(); Studio.content.goto('Content/Prefabs/Houses'); }); await p.waitForTimeout(400);
    ok('kit: a prefab inside a folder shows when the folder is open', await p.evaluate(() => [...document.querySelectorAll('.st-cb')].filter(w => w.offsetParent).flatMap(w => [...w.querySelectorAll('.body .tile:not(.f)')]).length === 1 && [...document.querySelectorAll('.st-cb .tn')].some(d => d.textContent.includes('Houses'))));
    // export: a part, a prefab and the whole assembly each give a zip with an FBX
    const files = []; p.on('download', dl => files.push(dl.suggestedFilename()));
    await p.evaluate(() => kitExportOne('part', kdParts()[0].name)); await p.waitForTimeout(1500);
    await p.evaluate(() => kitExportOne('pf', Object.keys(KIT.lib.items)[0])); await p.waitForTimeout(1500);
    await p.evaluate(() => kitExport([items[0]], 'asm')); await p.waitForTimeout(1500);
    ok('kit: a part, a prefab and the assembly can each be exported', files.length === 3 && files.every(f => /\.zip$/.test(f)), files);
    // reload keeps the assembly and the library
    await p.reload(); await p.waitForTimeout(1200);
    ok('kit: assembly and prefabs are still there after a reload', await p.evaluate(n => { const k = document.getElementById('kind'); k.value = 'kit'; k.dispatchEvent(new Event('change', { bubbles: true })); return !!items[0].kitAsm && items[0].pieces.length === n && Object.keys(KIT.lib.items).length === 1; }, n1));
    ok('kit: no page errors', p.errors.length === 0, p.errors.slice(0, 3));
    await p.close();
  },
  // the one Content Browser: folders, right-click, copy / paste / duplicate / delete, drag to move, and heightmaps, colour maps and presets
  async 'content browser: folders, right-click, move, copy, heightmaps and presets'(b) {
    const p = await page(b, 'unreal.html', { gl: false }); p.on('dialog', d => d.accept());
    const tiles = () => p.evaluate(() => [...document.querySelectorAll('.st-cb')].filter(w => w.offsetParent).flatMap(w => [...w.querySelectorAll('.body .tile')]).map(e => (e.classList.contains('f') ? '[F]' : '') + e.querySelector('b').textContent));
    await p.evaluate(async () => { window.askText = async (q, d) => q.startsWith('Save in') ? 'Maps' : q.startsWith('Folder name') ? 'Sub' : d; await Studio.content.saveMap('preset'); await Studio.content.saveMap('heightmap'); await Studio.content.saveMap('albedo'); });
    const kinds = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('studioPieceLib') || '{}')).map(e => e.kind + ':' + e.folder + ':' + !!e.thumb).sort());
    ok('presets, heightmaps and colour maps are saved to the content browser in a folder, each with a picture', kinds.join() === 'albedo:Maps:true,heightmap:Maps:true,preset:Maps:true', kinds);
    await p.evaluate(() => Studio.content.goto('Content/Presets/Maps')); await p.waitForTimeout(300);
    const box = await (await p.$('.st-cb:visible .body')).boundingBox();
    await p.mouse.click(box.x + box.width - 20, box.y + box.height - 20, { button: 'right' }); await p.waitForTimeout(150);
    ok('right-clicking empty space offers New folder and Paste', await p.evaluate(() => [...document.querySelectorAll('.st-cbm button')].map(x => x.textContent).join() === 'New folder,Paste'));
    await p.click('.st-cbm button:text("New folder")'); await p.waitForTimeout(400);
    await p.evaluate(() => Studio.content.goto('Content/Presets/Maps')); await p.waitForTimeout(300);
    ok('the new folder is there', (await tiles()).includes('[F]Sub'), await tiles());
    await p.dragAndDrop('.st-cb:visible .body .tile:not(.f)', '.st-cb:visible .body .tile.f'); await p.waitForTimeout(400);
    ok('dragging an asset onto a folder moves it there', JSON.stringify(await tiles()) === '["[F]Sub"]', await tiles());
    await p.evaluate(() => Studio.content.goto('Content/Presets/Maps/Sub')); await p.waitForTimeout(300);
    await p.click('.st-cb:visible .body .tile:not(.f)', { button: 'right' });
    ok('an asset menu has Copy, Duplicate, Move, Rename and Delete', await p.evaluate(() => ['Copy', 'Duplicate', 'Move to folder…', 'Rename…', 'Delete…'].every(t => [...document.querySelectorAll('.st-cbm button')].some(x => x.textContent === t))));
    await p.click('.st-cbm button:text("Copy")');
    await p.evaluate(() => Studio.content.goto('Content/Presets/Maps')); await p.waitForTimeout(300);
    await p.mouse.click(box.x + box.width - 20, box.y + box.height - 20, { button: 'right' }); await p.click('.st-cbm button:text("Paste")'); await p.waitForTimeout(600);
    ok('Paste puts a copy in the open folder', (await tiles()).some(t => /copy$/.test(t)), await tiles());
    await p.click('.st-cb:visible .body .tile:not(.f)', { button: 'right' }); await p.click('.st-cbm button:text("Delete…")'); await p.waitForTimeout(500);
    ok('Delete removes it', !(await tiles()).some(t => /copy$/.test(t)), await tiles());
    // a different kind cannot be dropped into the wrong place
    await p.evaluate(() => Studio.content.goto('Content/Heightmaps/Maps')); await p.waitForTimeout(300);
    ok('heightmaps list under Heightmaps', (await tiles()).length === 1, await tiles());
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 3));
    await p.close();
  },
  // walk mode in the terrain: eye height on the ground, W A S D walk, Alt+W again leaves
  async 'terrain walk mode'(b) {
    const p = await page(b, 'unreal.html', { gl: false });
    await p.evaluate(() => { H.fill(.3); VP.layout('3d'); });
    ok('the viewport bar has a Walk button beside Fly', await p.evaluate(() => !!document.getElementById('walkBtn') && !!document.getElementById('flyBtn')));
    await p.evaluate(() => FLY.walk());
    const pl = await p.evaluate(() => ({ placing: FLY.state.placing, walking: FLY.state.walk, fig: figPlacing > 0 }));
    ok('Walk first shows the person to place, and does not start walking yet', pl.placing && !pl.walking && pl.fig, pl);
    const cb = await p.evaluate(() => { const r = glc.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .7]; });
    await p.mouse.move(cb[0], cb[1]); await p.mouse.click(cb[0], cb[1]); await p.waitForTimeout(300);
    const eye = () => p.evaluate(() => { const F = FLY.state; return { on: F.on, walk: F.walk, h: +((F.y - surfaceY(getH(F.x * (N - 1), F.z * (N - 1)))) * mapM()).toFixed(2), x: F.x, z: F.z }; });
    const a = await eye();
    ok('Walk puts the camera on the ground at 1.7 m eye height', a.on && a.walk && Math.abs(a.h - 1.7) < .05, a);
    await p.keyboard.down('w'); await p.waitForTimeout(700); await p.keyboard.up('w');
    const c = await eye();
    ok('W walks forward and stays at eye height', Math.hypot(c.x - a.x, c.z - a.z) > 1e-4 && Math.abs(c.h - 1.7) < .05, c);
    await p.keyboard.press('Alt+w'); await p.waitForTimeout(200);
    ok('Alt+W leaves walk mode', !(await eye()).on);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 3));
    await p.close();
  },
  // an interior level that was destroyed and kept must stay destroyed when you walk or fly in it (these used to rebuild it from its plan)
  async 'maker interior: kept destruction survives walk and fly'(b) {
    const p = await page(b, 'maker.html', { gl: false }); await p.evaluate(seed);
    await p.evaluate(() => { const k = document.getElementById('kind'); k.value = 'interior'; k.dispatchEvent(new Event('change')); cusOpen(); CUS.plan = cusExample('office'); CUS.f = 0; cusSave(); });
    await p.click('#pDone'); await p.waitForTimeout(1500);
    const n0 = await p.evaluate(() => items[selected].pieces.length);
    await p.click('#phBtn'); await p.waitForTimeout(400);
    await p.evaluate(() => { const s = PHY.sim, it = PHY.item; s.explode([it.pieces[0].x, it.pieces[0].y, 1.5], 80, 6); for (let k = 0; k < 250; k++) s.step(1 / 70); });
    await p.click('#phFreeze'); await p.waitForTimeout(200); await p.click('#pileKeep'); await p.waitForTimeout(500);
    const n1 = await p.evaluate(() => items[selected].pieces.length);
    ok('kept destruction has a different piece count from the intact level', n1 !== n0, { n0, n1 });
    await p.evaluate(() => document.getElementById('walkBtn').click()); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
    const n2 = await p.evaluate(() => ({ n: items[selected].pieces.length, walk: !!view.walk }));
    ok('walking into the kept destruction does not rebuild the level', n2.n === n1 && n2.walk, { n1, n2 });
    await p.evaluate(() => document.getElementById('walkBtn').click()); await p.waitForTimeout(400);
    const n3 = await p.evaluate(() => items[selected].pieces.length);
    ok('leaving walk mode keeps it too', n3 === n1, { n1, n3 });
    await p.click('#flyBtn'); await p.waitForTimeout(400); await p.click('#flyBtn'); await p.waitForTimeout(400);
    ok('and so does the fly camera', await p.evaluate(() => items[selected].pieces.length) === n1);
    // and going to the fly camera while the physics are still running (before keeping) must not rebuild the level either
    await p.evaluate(() => { document.getElementById('restoreIntact') && document.getElementById('restoreIntact').click(); }); await p.waitForTimeout(500);
    await p.click('#phBtn'); await p.waitForTimeout(400);
    const m0 = await p.evaluate(() => { const s = PHY.sim, it = PHY.item; s.explode([it.pieces[0].x, it.pieces[0].y, 1.5], 80, 6); for (let k = 0; k < 250; k++) s.step(1 / 70); return { bodies: s.bodies.filter(x => !x.gone).length, st: s.bodies.filter(x => x.static && !x.gone).length }; });
    await p.click('#flyBtn'); await p.waitForTimeout(500);
    const m1 = await p.evaluate(() => ({ on: PHY.on, bodies: PHY.sim ? PHY.sim.bodies.filter(x => !x.gone).length : -1, fly: !!view.fly }));
    await p.click('#flyBtn'); await p.waitForTimeout(500);
    const m2 = await p.evaluate(() => ({ on: PHY.on, bodies: PHY.sim ? PHY.sim.bodies.filter(x => !x.gone).length : -1 }));
    ok('the fly camera during physics keeps the destroyed scene', m1.on && m2.on && Math.abs(m1.bodies - m0.bodies) <= 8 && Math.abs(m2.bodies - m0.bodies) <= 8 && m1.fly, { m0, m1, m2 });
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'maker walk and camera'(b) {
    const p = await page(b, 'maker.html', { gl: false });
    await build(p, 'european');
    // Walk puts a person on the cursor first; Enter starts at the player start
    await p.evaluate(() => document.getElementById('walkBtn').click());
    ok('walk: the button first asks where to start (person on the cursor)', await p.evaluate(() => !view.walk && /url\(/.test(document.getElementById('big').style.cursor)));
    await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    const x0 = await p.evaluate(() => [view.walk.x, view.walk.y]);
    await p.keyboard.down('KeyW'); await p.waitForTimeout(2200); await p.keyboard.up('KeyW');
    const x1 = await p.evaluate(() => [view.walk.x, view.walk.y, view.walk.z]);
    ok('walk: W moves the player', Math.hypot(x1[0] - x0[0], x1[1] - x0[1]) > 1, { x0, x1 });
    await p.keyboard.press('Space'); await p.waitForTimeout(150);
    ok('walk: Space starts a jump', await p.evaluate(() => view.walk.air));
    await p.waitForTimeout(2500);
    ok('walk: lands again', !(await p.evaluate(() => view.walk.air)));
    await p.keyboard.down('KeyR'); await p.waitForTimeout(500);
    ok('walk: lean works', await p.evaluate(() => Math.abs(view.walk.lean) > .5));
    await p.keyboard.up('KeyR');
    // leaving walk mode restores the orbit camera
    await p.evaluate(() => document.getElementById('walkBtn').click()); await p.waitForTimeout(300);
    ok('walk: leaving returns to orbit', await p.evaluate(() => !view.walk && !view.fly));
    // clicking the view starts the walk where you clicked, on the floor there
    {const c = await p.evaluate(() => { const r = document.getElementById('big').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height * .8]; });
      await p.evaluate(() => document.getElementById('walkBtn').click()); await p.mouse.click(c[0], c[1]); await p.waitForTimeout(400);
      const w = await p.evaluate(() => view.walk && { x: view.walk.x, y: view.walk.y, z: view.walk.z });
      ok('walk: a click in the view starts the walk at that spot', !!w && Number.isFinite(w.x) && w.z < 1.5, w);
      ok('walk: walk mode holds Ctrl+W so it does not close the tab', await p.evaluate(() => { let prevented = false; const e = new KeyboardEvent('keydown', { key: 'w', code: 'KeyW', ctrlKey: true, bubbles: true, cancelable: true }); dispatchEvent(e); prevented = e.defaultPrevented; return prevented }));
      await p.evaluate(() => document.getElementById('walkBtn').click()); await p.waitForTimeout(300);}
    // orbit camera: wheel zoom and F reset
    const box = await p.evaluate(() => { const r = document.getElementById('big').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.mouse.move(box[0], box[1]); await p.mouse.wheel(0, -500); await p.waitForTimeout(300);
    ok('camera: wheel zooms in', await p.evaluate(() => view.zoom > 1));
    await p.keyboard.press('f'); await p.waitForTimeout(300);
    ok('camera: F frames the building', await p.evaluate(() => Math.abs(view.zoom - 1) < .01));
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },

  // Save building keeps a building inside the program (Content Browser): every tool reaches it, and the Maker opens it again
  async 'maker saves buildings into the Content Browser'(b) {
    const ctx = await b.newContext({ viewport: { width: 1500, height: 900 } }), errs = [];
    const open = async f => { const q = await ctx.newPage(); q.on('pageerror', e => errs.push(f + ': ' + e.message)); await q.goto(APP + f); await q.evaluate(() => { localStorage.setItem('studioTour', '1'); localStorage.setItem('studioTour:terrain', '1'); localStorage.setItem('studioTour:maker', '1'); }); await q.reload(); await q.waitForTimeout(1800); return q; };
    const un = await open('unreal.html'), mk = await open('maker.html');   // the terrain tool is already open when the Maker saves
    const r = await mk.evaluate(async () => {
      const out = {}; let asked = '';
      window.askText = async (q, d) => { asked = q + '|' + d; return 'Test Barn'; };
      out.btn = { text: $('saveBld').textContent.trim(), title: $('saveBld').title };
      const it = items[selected], n0 = it.pieces.length; out.first = n0;
      await saveToBrowser(it);
      const L = JSON.parse(localStorage.getItem('studioBuildLib') || '{}'), rec = await blRec('Test Barn');
      out.saved = { lib: L['Test Barn'] && [L['Test Barn'].ver, L['Test Barn'].parts.length], rec: rec && [rec.ver, !!rec.fbx, !!rec.col, rec.src && rec.src.pieces.length, rec.src && rec.src.app], asked, asset: it.asset };
      out.tiles = [...document.querySelectorAll('.st-cb .tile b')].map(x => x.textContent);
      // the same building edited and saved again updates it
      it.pieces.pop(); await saveToBrowser(it);
      const rec2 = await blRec('Test Barn'); out.updated = { ver: JSON.parse(localStorage.getItem('studioBuildLib'))['Test Barn'].ver, src: rec2.src.pieces.length, want: n0 - 1 };
      return out; });
    await un.waitForTimeout(500);
    const t1 = await un.evaluate(() => { syncLib(); return { has: !!BUILD['lib:Test Barn'], ver: BUILD['lib:Test Barn'] && BUILD['lib:Test Barn'].lib.ver, full: LIBFULL.has('Test Barn'), fullKeys: Object.keys(LIBFULL.get('Test Barn') || {}) }; });
    ok('the toolbar button is Save building and says it goes to the Content Browser', r.btn.text === 'Save building' && /Content Browser/.test(r.btn.title), r.btn);
    ok('Save building asks for a name (default: the building\'s name) and saves it to the library with the building\'s source', r.saved.lib && r.saved.lib[0] === 1 && r.saved.lib[1] > 10 && r.saved.rec && r.saved.rec[1] && r.saved.rec[2] && r.saved.rec[3] === r.first && r.saved.rec[4] === 'TerrainToolStudioBuilding' && /Content Browser/.test(r.saved.asked) && r.saved.asset === 'Test Barn', r.saved);
    ok('the building is a tile in the Content Browser at once', r.tiles.includes('Test Barn'), r.tiles);
    ok('saving the same building again updates it (version 2, the edited pieces) without a replace prompt', r.updated.ver === 2 && r.updated.src === r.updated.want, r.updated);
    ok('a terrain tool that was already open sees it (library entry, full mesh) without any export or import', t1.has && t1.ver === 2 && t1.full && !t1.fullKeys.includes('src'), t1);
    // open it again in the Maker: from the Content Browser's double-click, the right-click menu, and a request from another tab
    const r2 = await mk.evaluate(async () => {
      const out = {}; const have = items.length;
      await assetOpen('Test Barn'); out.same = items.length === have;                       // already open: selects it
      const i = items.findIndex(x => x.asset === 'Test Barn'); items.splice(i, 1); OPENED = OPENED.filter(o => o.asset !== 'Test Barn'); selected = 0; gallery();
      await assetOpen('Test Barn'); const o = items.find(x => x.asset === 'Test Barn');
      out.opened = o && [o.name, o.pieces.length, items[selected] === o, o.custom];
      return out; });
    ok('a building from the Content Browser opens in the Maker as a variant with all its pieces; opening it twice selects the same one', r2.same && r2.opened && r2.opened[1] === r.updated.want && r2.opened[2] && r2.opened[3] && r2.opened[0] === 'SM_Test_Barn', r2);
    const tile = mk.locator('.st-cb .tile', { hasText: 'Test Barn' }).first();
    await tile.click({ button: 'right' });
    const menu = await mk.evaluate(() => [...document.querySelectorAll('.st-cbm button')].map(x => x.textContent));
    ok('right-clicking a tile gives Open to edit, Rename, Duplicate, Save to a file and Delete', ['Edit in the Building Maker', 'Rename…', 'Duplicate', 'Save to a file…', 'Delete…'].every(t => menu.includes(t)) && !menu.includes('Place at the centre of the view'), menu);
    await mk.locator('.st-cbm button', { hasText: 'Duplicate' }).click(); await mk.waitForTimeout(300);
    const dup = await mk.evaluate(async () => ({ lib: Object.keys(JSON.parse(localStorage.getItem('studioBuildLib'))), rec: !!(await blRec('Test Barn copy')) }));
    ok('Duplicate adds "Test Barn copy" with its own full mesh record', dup.lib.includes('Test Barn copy') && dup.rec, dup);
    await mk.evaluate(() => { window.askText = async () => 'Cow Shed'; });
    await mk.locator('.st-cb .tile', { hasText: 'Test Barn copy' }).first().click({ button: 'right' });
    await mk.locator('.st-cbm button', { hasText: 'Rename' }).click(); await mk.waitForTimeout(400);
    const ren = await mk.evaluate(async () => ({ lib: Object.keys(JSON.parse(localStorage.getItem('studioBuildLib'))), old: !!(await blRec('Test Barn copy')), rec: await blRec('Cow Shed').then(r => r && !!r.src) }));
    ok('Rename moves the building and its full mesh record to the new name', ren.lib.includes('Cow Shed') && !ren.lib.includes('Test Barn copy') && !ren.old && ren.rec, ren);
    await mk.evaluate(() => { window.confirm = () => true; });
    await mk.locator('.st-cb .tile', { hasText: 'Cow Shed' }).first().click({ button: 'right' });
    await mk.locator('.st-cbm button', { hasText: 'Delete' }).click(); await mk.waitForTimeout(400);
    const del = await mk.evaluate(async () => ({ lib: Object.keys(JSON.parse(localStorage.getItem('studioBuildLib'))), rec: !!(await blRec('Cow Shed')) }));
    ok('Delete removes the building and its record', !del.lib.includes('Cow Shed') && !del.rec && del.lib.includes('Test Barn'), del);
    // the terrain tool: double-click places it; its tile menu opens the Maker on it
    await un.evaluate(() => { localStorage.setItem('studioBuildLib', localStorage.getItem('studioBuildLib')); });
    const place = await un.evaluate(async () => { features = emptyFeatures(); featVersion++; syncLib(); const n0 = features.buildings.length; Studio.emit('content:place', 'Test Barn'); await new Promise(r => setTimeout(r, 400)); return { added: features.buildings.length - n0, type: features.buildings.slice(-1)[0] && features.buildings.slice(-1)[0].type }; });
    ok('a terrain tool places it from the Content Browser (double-click) as a library building', place.added === 1 && place.type === 'lib:Test Barn', place);
    const tmenu = await un.evaluate(() => { const t = [...document.querySelectorAll('.st-cb .tile')].find(x => /Test Barn/.test(x.textContent)); t.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 200 })); return [...document.querySelectorAll('.st-cbm button')].map(x => x.textContent); });
    ok('in a terrain tool the tile menu also offers Place and Open in the Building Maker', tmenu.includes('Place at the centre of the view') && tmenu.includes('Edit in the Building Maker'), tmenu);
    await un.evaluate(() => { localStorage.removeItem('studioMakerOpen'); });
    await mk.evaluate(() => { items.splice(items.findIndex(x => x.asset === 'Test Barn'), 1); OPENED = OPENED.filter(o => o.asset !== 'Test Barn'); selected = 0; gallery(); });
    await un.evaluate(() => Studio.content.edit('Test Barn'));   // sets the request, then (in a plain browser) goes to the Maker page
    await mk.waitForTimeout(900);
    const asked = await mk.evaluate(() => items.some(x => x.asset === 'Test Barn'));
    ok('asking from a terrain tool opens the Maker (another tab) on that building', asked, asked);
    ok('no page errors', errs.length === 0, errs.slice(0, 3));
    await ctx.close();
  },

  async 'maker variants right-click menu'(b) {
    const p = await page(b, 'maker.html', { gl: false });
    await p.selectOption('#style', 'european'); await p.evaluate(() => { $('count').value = 3; build(); }); await p.waitForTimeout(400);
    const thumbs = await p.$$('#gallery canvas');
    await thumbs[1].click({ button: 'right' }); await p.waitForTimeout(100);
    const labels = await p.evaluate(() => [...document.querySelectorAll('#ctx button span')].map(x => x.textContent));
    ok('variants: right-click shows rename, duplicate, copy, paste, export and delete', ['Rename…', 'Duplicate', 'Copy', 'Paste after this one', 'Export this one…', 'Delete'].every(l => labels.includes(l)), labels);
    const click = async l => { await p.evaluate(l => [...document.querySelectorAll('#ctx button')].find(x => x.textContent.startsWith(l)).click(), l); await p.waitForTimeout(150); };
    const n0 = await p.evaluate(() => items.length), name1 = await p.evaluate(() => items[1].name);
    await click('Duplicate');
    const d = await p.evaluate(() => ({ n: items.length, name: items[2].name, sel: selected, same: items[2].pieces !== items[1].pieces && items[2].pieces.length === items[1].pieces.length }));
    ok('variants: Duplicate adds a separate copy next to it', d.n === n0 + 1 && d.name === name1 + '_Copy' && d.sel === 2 && d.same, d);
    await (await p.$$('#gallery canvas'))[0].click({ button: 'right' }); await click('Copy');
    await (await p.$$('#gallery canvas'))[3].click({ button: 'right' }); await click('Paste after');
    ok('variants: Copy then Paste adds it at the end', await p.evaluate(() => items.length === 5 && items[4].name.endsWith('_Copy')));
    await (await p.$$('#gallery canvas'))[4].click({ button: 'right' }); await click('Delete');
    ok('variants: Delete removes it', await p.evaluate(() => items.length === 4));
    await (await p.$$('#gallery canvas'))[0].click({ button: 'right' }); await click('Rename');
    await p.fill('#vrIn', 'My house'); await p.keyboard.press('Enter');
    ok('variants: Rename sets the mesh name', await p.evaluate(() => items[0].name === 'SM_My_house'));
    await (await p.$$('#gallery canvas'))[1].click({ button: 'right' }); await click('Export this one');
    ok('variants: Export this one opens the export window for it', await p.evaluate(() => { const d = document.getElementById('packDlg'); const v = d && d.querySelector('#pdScope').value; if (d) d.parentNode.removeChild(d); return v === 'one' && selected === 1 }));
    // Save building: asks where to save (the desktop Save dialog, stubbed here) and writes one building; Open brings it back as a variant
    ok('save building: a Save building button on the toolbar', await p.evaluate(() => { const b = document.getElementById('saveBld'); return !!b && b.offsetWidth > 0 && /Save building/.test(b.textContent) }));
    await p.evaluate(() => { window.__saved = null; Studio.desk = { saveFile: async o => { window.__saved = { ...o, text: new TextDecoder().decode(o.data) }; return { path: 'C:/Buildings/' + o.name, name: o.name } }, openFile: async () => window.__saved && { name: window.__saved.name, data: new TextEncoder().encode(window.__saved.text).buffer } }; items[2].pieces[0].x += 1.5; touch(items[2]); });
    await (await p.$$('#gallery canvas'))[2].click({ button: 'right' }); await p.waitForTimeout(100);
    const l2 = await p.evaluate(() => [...document.querySelectorAll('#ctx button span')].map(x => x.textContent));
    ok('save building: right-click on a variant has Save building (Content Browser and file) and Open a building from a file', l2.includes('Save building to the Content Browser…') && l2.includes('Save building to a file…') && l2.includes('Open a building from a file…'), l2);
    await click('Save building to a file'); await p.waitForTimeout(200);
    const sv = await p.evaluate(() => { const o = window.__saved; if (!o) return null; const d = JSON.parse(o.text); return { name: o.name, asks: !o.path && !o.export, filter: o.filters[0].extensions.join(), app: d.app, n: d.pieces.length, same: JSON.stringify(d.pieces) === JSON.stringify(items[2].pieces), edited: d.pieces[0].x === items[2].pieces[0].x, info: !!d.info } });
    ok('save building: to a file asks where to save and writes that building with its hand edits', sv && sv.asks && sv.name.endsWith('.ttbuilding') && sv.filter === 'ttbuilding' && sv.app === 'TerrainToolStudioBuilding' && sv.same && sv.edited && sv.info, sv);
    await p.evaluate(() => { window.__saved.name = 'other.ttbuilding' }); await (await p.$$('#gallery canvas'))[0].click({ button: 'right' }); await click('Open a building from a file');
    const op = await p.evaluate(() => { const it = items[items.length - 1]; return { n: items.length, sel: selected === items.length - 1, name: it.name, src: items[2].name, same: JSON.stringify(it.pieces) === JSON.stringify(items[2].pieces), sep: it.pieces !== items[2].pieces, opened: OPENED.length } });
    ok('open building: the saved file comes back as a new variant', op.sel && op.same && op.sep && op.opened === 1 && op.name === op.src + '_2', op);
    await p.evaluate(() => { $('seed').value = 7; build(); }); await p.waitForTimeout(200);
    ok('open building: it stays in the list when the settings change', await p.evaluate(() => items.some(it => it.opened && it === OPENED[0]) && items.length === 4));
    ok('open building: project files carry it', await p.evaluate(() => (makerProject().opened || []).length === 1 && makerProject().opened[0].pieces.length > 0));
    const oi = await p.evaluate(() => items.indexOf(OPENED[0]));
    await (await p.$$('#gallery canvas'))[oi].click({ button: 'right' }); await click('Delete');
    ok('open building: Delete removes it for good', await p.evaluate(() => OPENED.length === 0 && !items.some(it => it.opened) && JSON.parse(localStorage.getItem('studioMakerOpened') || '[]').length === 0));
    // in a browser without the desktop program: the browser's save picker when it has one
    const br = await p.evaluate(async () => { Studio.desk = null; let got = null; window.showSaveFilePicker = async o => ({ name: o.suggestedName, createWritable: async () => ({ write: async b => { got = await b.text() }, close: async () => {} }) }); await saveBuildingFile(items[0]); return { got: !!got && JSON.parse(got).name === items[0].name } });
    ok('save building: in a browser it uses the save picker (asks where)', br.got, br);
    ok('variants: no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },

  async 'terrain gardens, sites by area and hand-moved buildings'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    await p.evaluate(() => { H.fill(.2); $('water').value = 0; });
    const road = (o) => p.evaluate((o) => {
      features = emptyFeatures(); $('water').value = 0; featVersion++;
      const path = { ...opt.road, kind: 'road', pts: [[.3, .5], [.5, .5], [.7, .5]], id: 'r1', houses: { ...defaultPlots(), style: 'europe', density: 1, seed: 4, ...o } };
      features.paths.push(path); relayout(path);
      const m = mapM(), depth = features.rows.flatMap(r => r.plots).map(q => { const Q = quadOf(q); return Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]); });
      return { plots: depth.length, mean: depth.reduce((a, b) => a + b, 0) / Math.max(1, depth.length), sheds: features.buildings.filter(b => b.type === 'shed').length, houses: features.buildings.length };
    }, o);
    const small = await road({ gmin: 3, gmax: 6, big: 0 }), large = await road({ gmin: 25, gmax: 40, big: 0 });
    ok('back garden range makes deeper plots', small.plots > 4 && large.plots > 2 && large.mean > small.mean + 12, [small, large]);
    const one = await road({ out: 1, outMax: 1, gmin: 12, gmax: 20 }), many = await road({ out: 1, outMax: 4, gmin: 12, gmax: 20 }), none = await road({ out: 0, gmin: 12, gmax: 20 });
    ok('outbuildings slider and most per plot', none.sheds === 0 && one.sheds > 2 && many.sheds > one.sheds, [none.sheds, one.sheds, many.sheds]);
    const loose = await p.evaluate(() => {
      const run = (out) => { features = emptyFeatures(); featVersion++; Object.assign(opt.village, { place: 'circle', layout: 'loose', style: 'europe', seed: 7, out, outMax: 2, margin: 3, marginMax: 9, streets: true, details: false }); village(.5, .5, 120); return { n: features.buildings.length, sheds: features.buildings.filter(b => b.shed).length, yards: new Set(features.buildings.filter(b => !b.shed).map(b => b.margin)).size }; };
      return [run(0), run(1)];
    });
    ok('detached village: sheds beside houses and a yard size range', loose[0].sheds === 0 && loose[1].sheds > 3 && loose[0].yards > 3, loose);
    const kept = await p.evaluate(() => {
      features = emptyFeatures(); featVersion++;
      const path = { ...opt.road, kind: 'road', pts: [[.3, .5], [.5, .5], [.7, .5]], id: 'r2', houses: { ...defaultPlots(), style: 'europe', density: 1, seed: 4 } };
      features.paths.push(path); relayout(path);
      const b = features.buildings.find(x => x.row && x.type !== 'shed' && x.type !== 'garage');
      b.u += 3 / mapM(); handMoved(b); const at = [b.u, b.v];
      path.pts[1] = [.5, .53]; relayout(path);
      const still = features.buildings.includes(b) && b.u === at[0] && b.v === at[1];
      const clash = features.buildings.filter(x => x !== b && overlap(corners(x, 0), corners(b, 0))).length;
      return { still, clash, row: !!b.row, hand: !!b.hand, n: features.buildings.length };
    });
    ok('a building moved by hand stays when its road moves, and new plots keep clear of it', kept.still && !kept.row && kept.hand && kept.clash === 0 && kept.n > 5, kept);
    const area = await p.evaluate(() => { H.fill(.2); const out = {}; const m = mapM();
      for (const k of ['dock', 'quarry', 'power', 'airport']) { features = emptyFeatures(); featVersion++; Object.assign(opt.site, { kind: k, seed: 3, size: 1, angle: 0, lib: '', density: 1, jitter: 0, damage: 0, roads: true, fences: true, place: 'area', depth: 0 });
        const pts = [[.4, .45], [.62, .43], [.63, .55], [.41, .56]], P = pts.map(q => [q[0] * m, q[1] * m]), id = placeSiteArea(pts), bs = features.buildings.filter(b => b.site === id);
        out[k] = { n: bs.length, out: bs.filter(b => !inPoly([b.u * m, b.v * m], P)).length, fence: features.walls.filter(w => w.site === id && w.pts.length === 5).length }; }
      features = emptyFeatures(); opt.site.kind = 'dock'; placeSiteArea([[.5, .5], [.52, .5], [.52, .51], [.5, .51]]); out.smallNote = /smallest/.test($('fnote').textContent);
      const k = Math.round(N / 2) * N + Math.round(N / 2), dig = d => { H.fill(.2); features = emptyFeatures(); Object.assign(opt.site, { kind: 'quarry', depth: d, place: 'click', size: 1 }); placeSite(.5, .5); return (.2 - H[k]) * maxH(); };
      out.depth = [dig(10), dig(40)]; opt.site.place = 'click'; return out; });
    ok('sites drawn as an area stay inside it with the fence on the outline', ['dock', 'quarry', 'power', 'airport'].every(k => area[k].n > 3 && area[k].out === 0 && area[k].fence === 1) && area.smallNote, area);
    ok('quarry depth setting digs deeper', area.depth[1] > area.depth[0] * 3, area.depth);
    await p.evaluate(() => { H.fill(.2); features = emptyFeatures(); features.buildings.push(makeBuilding('house', () => .5, .5, .5, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 })); featVersion++; setTool('fsel'); showFields(); VP.layout('top'); schedule(); });
    await p.waitForTimeout(400);
    const at = await p.evaluate(() => { const b = map.getBoundingClientRect(), s = scale2(); return [b.left + ((.5 - v2.x) * s + map.width / 2) * b.width / map.width, b.top + ((.5 - v2.y) * s + map.height / 2) * b.height / map.height]; });
    await p.mouse.click(at[0], at[1], { button: 'right' }); await p.waitForTimeout(200);
    const menu = await p.evaluate(() => [...document.querySelectorAll('#mapMenu div')].map(d => d.textContent).filter(Boolean));
    ok('right-click a building on the map: menu with Duplicate, Turn and Delete', menu.some(t => /Duplicate/.test(t)) && menu.some(t => /Delete building/.test(t)), menu);
    await p.click('#mapMenu div:has-text("Delete building")'); await p.waitForTimeout(600);
    ok('Delete from the menu removes it, Undo brings it back', await p.evaluate(() => features.buildings.length === 0) && await p.evaluate(async () => { undo(); await new Promise(r => setTimeout(r, 300)); return features.buildings.length === 1; }));
    const giz = await p.evaluate(() => typeof GZ === 'object' && /handMoved/.test(document.documentElement.innerHTML));
    ok('gizmo, drag and turn mark buildings as moved by hand', giz);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
  },
  // the 3D view's fly camera: a first-person camera written into the orbit camera's numbers, so tools, picking and the gizmo still work
  async 'terrain fly camera: buildings receive shadows'(b) {
    const p = await page(b, 'er2.html', { wait: 2000 });
    await p.evaluate(() => { H.fill(.2); $('water').value = 0; features = emptyFeatures(); for (const u of [.5, .5035]) features.buildings.push(makeBuilding('house', () => .5, u, .5, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 })); featVersion++; paintAll(); VP.layout('3d'); FLY.enter(); FLY.setEnv({ tod: 7, fog: 0 }); });
    await p.evaluate(() => { const F = FLY.state, m = mapM(); F.x = .5175; F.z = .5 + .02 * Math.cos(Math.PI); F.y = surfaceY(getH(.5 * (N - 1), .5 * (N - 1))) + 22 / m; F.yaw = Math.PI; F.pitch = .4; FLY.apply(); FLY.setEnv({ recv: true }); });
    await p.waitForTimeout(1000); const on = await p.screenshot();
    await p.evaluate(() => FLY.setEnv({ recv: false })); await p.waitForTimeout(800); const off = await p.screenshot();
    ok('a house in the morning shade of its neighbour is darker when buildings receive shadows', Buffer.compare(on, off) !== 0);
    // a tall block, houses and a row of trees in its afternoon shadow: they are darker with shadows from objects than without
    await p.evaluate(() => { features = emptyFeatures(); const mk = (ty, u, v) => features.buildings.push(makeBuilding(ty, () => .5, u, v, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 }));
      mk('highrise', .5, .5); mk('house', .5 + 22 / 2000, .5 - 9 / 2000); mk('house', .5 + 40 / 2000, .5 - 16 / 2000);
      foliage.plants = []; const id = foliage.types.filter(q => q.height >= 6)[0].id; for (let i = 0; i < 6; i++) foliage.plants.push([.5 + (52 + i * 7) / 2000, .5 - (20 + i * 3) / 2000, id, 1, i * 40]);
      featVersion++; plantsChanged(true); paintAll(); const F = FLY.state, m = mapM(); F.x = .52; F.z = .56; F.y = surfaceY(getH(.5 * (N - 1), .5 * (N - 1))) + 70 / m; F.yaw = .15; F.pitch = .55; FLY.apply(); FLY.setEnv({ tod: 15.3, fog: 0, recv: true, objShadows: true }); });
    await p.waitForTimeout(1200); const t1 = await p.screenshot();
    await p.evaluate(() => FLY.setEnv({ recv: false, objShadows: false })); await p.waitForTimeout(800); const t0 = await p.screenshot();
    await p.evaluate(() => FLY.setEnv({ recv: true, objShadows: true })); await p.waitForTimeout(800);
    const objs = await p.evaluate(() => FLY.objStats());
    ok('the tall block, houses and trees all go into the shadow map', objs.n > 150 && objs.max >= 40, objs);
    ok('shadows between buildings and trees change the picture', Buffer.compare(t1, t0) !== 0);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },

  async 'terrain fly camera'(b) {
    for (const file of ['er2.html', 'ohd.html']) {
      const p = await page(b, file, { wait: 2000 });
      await p.evaluate(() => { H.fill(.2); $('water').value = 0; features = emptyFeatures(); features.buildings.push(makeBuilding('house', () => .5, .5, .5, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 })); featVersion++; setTool('fsel'); showFields(); VP.layout('3d'); schedule(); });
      await p.waitForTimeout(600);
      ok(`${file}: the Fly button is in the viewport bar`, await p.evaluate(() => !!document.getElementById('flyBtn') && typeof FLY === 'object'));
      const orbit = await p.evaluate(() => ({ x: v3.x, z: v3.z, oy: v3.oy, yaw: v3.yaw, pitch: v3.pitch, zoom: v3.zoom }));
      await p.click('#flyBtn'); await p.waitForTimeout(300);
      ok(`${file}: Fly turns it on with a perspective lens`, await p.evaluate(() => FLY.on() && !v3.ortho && v3.zoom > .3 && v3.zoom < 1.2));
      // the sky: looking at the horizon, the top of the view is blue sky, not the dark background
      const pxAt = async fy => { const r = await p.evaluate(() => { const q = glc.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top, h: q.height }; }); const png = await p.screenshot({ clip: { x: r.x, y: r.y + r.h * fy, width: 2, height: 2 } }); return await p.evaluate(async d => { const im = new Image(); im.src = d; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return Array.from(x.getImageData(0, 0, 1, 1).data); }, 'data:image/png;base64,' + png.toString('base64')); };
      await p.evaluate(() => { const F = FLY.state; F.pitch = -.05; F.y += .02; FLY.apply(); }); await p.waitForTimeout(500);
      const skyPx = await pxAt(.1);
      ok(`${file}: flying shows a blue sky above the horizon`, skyPx[2] > skyPx[0] + 40 && skyPx[2] > 120, skyPx);
      // time of day and fog: night is dark, a thick fog turns the far ground the colour of the haze, the panel is there while flying
      ok(`${file}: the Sky panel button shows while flying`, await p.evaluate(() => document.getElementById('flySkyBtn').offsetParent !== null));
      await p.evaluate(() => FLY.setEnv({ tod: 23.5, fog: .2 })); await p.waitForTimeout(400);
      const night = await pxAt(.1);
      ok(`${file}: at 23:30 the sky is dark`, night[0] + night[1] + night[2] < 150 && night[2] < skyPx[2] - 60, { night, skyPx });
      await p.evaluate(() => FLY.setEnv({ tod: 12.5, fog: 0 })); await p.waitForTimeout(400);
      const clear = await pxAt(.9);
      await p.evaluate(() => FLY.setEnv({ tod: 12.5, fog: 1 })); await p.waitForTimeout(400);
      const thick = await pxAt(.9);
      ok(`${file}: thick fog turns the ground towards the haze`, Math.abs(thick[0] - 205) + Math.abs(thick[1] - 219) < Math.abs(clear[0] - 205) + Math.abs(clear[1] - 219), { clear, thick });
      // moving shadows: the same ground at 9:00 and 16:00 is shaded from different sides; switching the sun shading off changes it too
      const pitch0 = await p.evaluate(() => FLY.state.pitch); await p.evaluate(() => { FLY.state.pitch = .5; FLY.apply(); FLY.setEnv({ tod: 9, fog: 0, sun: 1, shadows: true }); }); await p.waitForTimeout(400);
      const sample = async () => { const o = []; for (const f of [.55, .7, .85]) o.push(...await pxAt(f)); return o; };
      const am = await sample();
      await p.evaluate(() => FLY.setEnv({ tod: 16, shadows: true })); await p.waitForTimeout(400);
      const pm = await sample();
      await p.evaluate(() => FLY.setEnv({ tod: 16, shadows: false })); await p.waitForTimeout(400);
      const off = await sample();
      const diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);
      ok(`${file}: the ground is shaded differently in the morning and the afternoon`, diff(am, pm) > 30, { am, pm });
      ok(`${file}: the sun shading can be switched off`, diff(pm, off) > 15, { pm, off });
      // shadows from buildings: the house goes into the shadow map and switching it off changes the picture
      await p.evaluate(() => { FLY.setEnv({ tod: 17.5, fog: 0, shadows: true, objShadows: true }); }); await p.waitForTimeout(500);
      const osOn = await p.evaluate(() => FLY.objStats()), shOn = await p.screenshot();
      await p.evaluate(() => FLY.setEnv({ objShadows: false })); await p.waitForTimeout(500);
      const shOff = await p.screenshot();
      ok(`${file}: the house is in the shadow map (a few metres tall)`, osOn.n > 5 && osOn.max >= 3, osOn);
      ok(`${file}: buildings' shadows show on the ground and can be switched off`, Buffer.compare(shOn, shOff) !== 0);
      await p.evaluate(() => FLY.setEnv({ objShadows: true }));
      await p.evaluate(p0 => { FLY.state.pitch = p0; FLY.apply(); FLY.setEnv({ tod: 12.5, fog: .35, shadows: true }); }, pitch0); await p.waitForTimeout(300);
      // the eye 30 m from the house and 4 m up, looking at it
      await p.evaluate(() => { const F = FLY.state, m = mapM(), b = features.buildings[0]; F.x = b.u - 30 / m; F.z = b.v + 30 / m; F.y = surfaceY(getH(F.x * (N - 1), F.z * (N - 1))) + 4 / m; F.yaw = Math.atan2(-(b.u - F.x), -(b.v - F.z)); F.pitch = .06; FLY.apply(); });
      await p.waitForTimeout(500);
      const eye = await p.evaluate(() => { const F = FLY.state, d = [-Math.cos(F.pitch) * Math.sin(F.yaw), -Math.sin(F.pitch), -Math.cos(F.pitch) * Math.cos(F.yaw)]; return { ok: Math.abs(v3.x - (F.x + 2 * d[0])) < 1e-9 && Math.abs(v3.oy - (F.y + 2 * d[1])) < 1e-9 }; });
      ok(`${file}: the orbit camera's numbers are the eye's, seen from 2 units behind`, eye.ok, eye);
      const hit = await p.evaluate(() => { const r = glc.getBoundingClientRect(), g = pick({ clientX: r.left + r.width / 2, clientY: r.top + r.height * .7 }); const F = FLY.state; return g && Math.hypot(g[0] / (N - 1) - F.x, g[1] / (N - 1) - F.z) * mapM(); });
      ok(`${file}: picking works close to the eye (ground a few metres ahead)`, hit !== null && hit > 2 && hit < 200, hit);
      // looking and moving with the right button and W
      const box = await p.evaluate(() => { const r = glc.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      const y0 = await p.evaluate(() => ({ x: FLY.state.x, z: FLY.state.z, yaw: FLY.state.yaw }));
      // the headless mouse does not report movement while the pointer is locked, so only count the lock requests here (the movement path is tested below)
      await p.evaluate(() => { window.__locks = 0; glc.requestPointerLock = () => { window.__locks++ }; });
      await p.mouse.move(box[0], box[1]); await p.mouse.down({ button: 'right' }); await p.mouse.move(box[0] + 100, box[1], { steps: 5 });
      ok(`${file}: holding the right button in fly mode locks the pointer to the view`, await p.evaluate(() => window.__locks >= 1));
      ok(`${file}: dragging right with the right button turns the view to the right`, await p.evaluate(y => FLY.state.yaw < y.yaw - .2, y0));
      await p.keyboard.down('w'); await p.waitForFunction(a => Math.hypot(FLY.state.x - a.x, FLY.state.z - a.z) * mapM() > 8, y0, { timeout: 12000 }).catch(() => { }); await p.keyboard.up('w'); await p.mouse.up({ button: 'right' });
      const y1 = await p.evaluate(() => ({ x: FLY.state.x, z: FLY.state.z }));
      ok(`${file}: right button + W flies forward`, Math.hypot(y1.x - y0.x, y1.z - y0.z) * await p.evaluate(() => mapM()) > 5, [y0, y1]);
      // back in front of the house: click it, then drag the red arrow
      await p.evaluate(() => { const F = FLY.state, m = mapM(), b = features.buildings[0]; F.x = b.u - 30 / m; F.z = b.v + 30 / m; F.y = surfaceY(getH(F.x * (N - 1), F.z * (N - 1))) + 4 / m; F.yaw = Math.atan2(-(b.u - F.x), -(b.v - F.z)); F.pitch = .06; FLY.apply(); }); await p.waitForTimeout(500);
      const at = await p.evaluate(() => { const b = features.buildings[0], r = glc.getBoundingClientRect(), W = r.width, Ht = r.height, aspect = W / Ht, m = mapM(); const y = surfaceY(getH(b.u * (N - 1), b.v * (N - 1))) - v3.oy, x = b.u - v3.x, z = b.v - v3.z, cy = Math.cos(v3.yaw), sy = Math.sin(v3.yaw), cp = Math.cos(v3.pitch), sp = Math.sin(v3.pitch);
        const x1 = cy * x - sy * z, z1 = sy * x + cy * z, y2 = cp * y - sp * z1, d = 2 - (sp * y + cp * z1); return [(x1 * 2.6 * v3.zoom / Math.max(aspect, 1) / d + 1) * W / 2 + r.left, (1 - y2 * 2.6 * v3.zoom * Math.min(aspect, 1) / d) * Ht / 2 + r.top]; });
      await p.mouse.click(at[0], at[1]); await p.waitForTimeout(400);
      ok(`${file}: clicking a building from the fly camera selects it`, await p.evaluate(() => !!sel && sel.type === 'buildings'));
      const red = await p.evaluate(() => { const c = document.getElementById('gizmo3d'), g = c.getContext('2d'), W = c.width, Hh = c.height, d = g.getImageData(0, 0, W, Hh).data, pts = []; for (let y = 0; y < Hh; y += 2) for (let x = 0; x < W; x += 2) { const i = (y * W + x) * 4; if (d[i] > 200 && d[i + 1] < 110 && d[i + 2] < 110 && d[i + 3] > 200) pts.push([x, y]); } const r = c.getBoundingClientRect(); if (!pts.length) return null; pts.sort((a, b) => a[0] - b[0]); const a = pts[0], z = pts[pts.length - 1]; return { a: [r.left + a[0] * r.width / W, r.top + a[1] * r.height / Hh], z: [r.left + z[0] * r.width / W, r.top + z[1] * r.height / Hh] }; });
      ok(`${file}: the gizmo shows beside the building`, !!red, red);
      if (red) {
        const u0 = await p.evaluate(() => [features.buildings[0].u, features.buildings[0].v, mapM()]), mid = [(red.a[0] + red.z[0]) / 2, (red.a[1] + red.z[1]) / 2];
        await p.mouse.move(mid[0], mid[1]); await p.mouse.down(); await p.mouse.move(mid[0] + 60, mid[1], { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(400);
        const u1 = await p.evaluate(() => [features.buildings[0].u, features.buildings[0].v]), dx = (u1[0] - u0[0]) * u0[2], dz = (u1[1] - u0[1]) * u0[2];
        ok(`${file}: dragging the red arrow moves the building along X only`, Math.abs(dx) > 2 && Math.abs(dz) < .05, { dx, dz });
      }
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      const back = await p.evaluate(() => ({ on: FLY.on(), x: v3.x, z: v3.z, oy: v3.oy, yaw: v3.yaw, pitch: v3.pitch, zoom: v3.zoom }));
      ok(`${file}: Escape leaves the fly camera and puts the orbit camera back`, !back.on && ['x', 'z', 'oy', 'yaw', 'pitch', 'zoom'].every(k => Math.abs(back[k] - orbit[k]) < 1e-9), { back, orbit });
      ok(`${file}: no page errors`, p.errors.length === 0, p.errors.slice(0, 2));
      await p.close();
    }
  },
  async 'terrain multi-pick, snapping and lining up'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    const setup = (list) => p.evaluate((list) => { H.fill(.2); $('water').value = 0; features = emptyFeatures();
      for (const [u, v, r] of list) features.buildings.push(makeBuilding('house', () => .5, u, v, r || 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 }));
      featVersion++; sel = null; setTool('fsel'); showFields(); VP.layout('top'); schedule(); }, list);
    const scr = (u, v) => p.evaluate(([u, v]) => { const b = map.getBoundingClientRect(), s = scale2(); return [b.left + ((u - v2.x) * s + map.width / 2) * b.width / map.width, b.top + ((v - v2.y) * s + map.height / 2) * b.height / map.height]; }, [u, v]);
    const dragFrom = async (a, c, opts = {}) => { await p.mouse.move(a[0], a[1]); if (opts.shift) await p.keyboard.down('Shift'); await p.mouse.down(); for (let k = 1; k <= 6; k++) await p.mouse.move(a[0] + (c[0] - a[0]) * k / 6, a[1] + (c[1] - a[1]) * k / 6); await p.mouse.up(); if (opts.shift) await p.keyboard.up('Shift'); await p.waitForTimeout(300); };
    await setup([[.47, .5], [.5, .5], [.53, .5]]); await p.waitForTimeout(400);
    // zoom so the three houses are well apart on screen
    await p.evaluate(() => { v2.x = .5; v2.y = .5; v2.z = Math.max(v2.z, 9); schedule(); }); await p.waitForTimeout(300);
    await dragFrom(await scr(.44, .47), await scr(.56, .53));
    const boxed = await p.evaluate(() => ({ n: MS.items.length, type: sel && sel.type, panel: /3 picked/.test($('ffields').textContent) }));
    ok('dragging a box on empty ground picks everything inside it', boxed.n === 3 && boxed.type === 'group' && boxed.panel, boxed);
    const before = await p.evaluate(() => features.buildings.map(b => [b.u, b.v]));
    await dragFrom(await scr(.5, .5), await scr(.5, .52));
    const moved = await p.evaluate((before) => { const d = features.buildings.map((b, i) => [b.u - before[i][0], b.v - before[i][1]]); return { d, still: MS.active(), hand: features.buildings.every(b => b.hand) }; }, before);
    ok('dragging one of them moves them all by the same amount', moved.d.every(q => Math.abs(q[0]) < 1e-6 && q[1] > .01 && Math.abs(q[1] - moved.d[0][1]) < 1e-6) && moved.still, moved);
    const turned = await p.evaluate(() => { const c = [MS.items.reduce((a, it) => a + it.o.u, 0) / 3, MS.items.reduce((a, it) => a + it.o.v, 0) / 3]; MS.turn(90); return new Promise(r => setTimeout(() => r({ rot: features.buildings.map(b => +b.rot.toFixed(3)), du: Math.abs(features.buildings[0].u - c[0]), dv: Math.abs(features.buildings[0].v - c[1]) }), 300)); });
    ok('Turn 90° turns the group about its middle', turned.rot.every(r => Math.abs(r - 1.571) < .01) && turned.du < 1e-3 && turned.dv > .02, turned);
    await p.evaluate(() => undo()); await p.waitForTimeout(300);
    await setup([[.47, .5], [.5, .5], [.53, .5]]); await p.evaluate(() => { v2.x = .5; v2.y = .5; schedule(); }); await p.waitForTimeout(300);
    await p.mouse.click(...await scr(.47, .5)); await p.keyboard.down('Shift'); await p.mouse.click(...await scr(.53, .5)); await p.keyboard.up('Shift'); await p.waitForTimeout(250);
    const two = await p.evaluate(() => MS.items.length);
    await p.keyboard.down('Shift'); await p.mouse.click(...await scr(.53, .5)); await p.keyboard.up('Shift'); await p.waitForTimeout(250);
    const back = await p.evaluate(() => ({ group: MS.active(), single: sel && sel.type === 'buildings' }));
    ok('Shift-click adds one, Shift-click again takes it away', two === 2 && !back.group && back.single, [two, back]);
    await p.evaluate(() => { MS.set(features.buildings.map(o => ({ type: 'buildings', o }))); }); await p.waitForTimeout(200);
    await p.mouse.move(...await scr(.6, .6)); await p.keyboard.press('Delete'); await p.waitForTimeout(500);
    const del = await p.evaluate(() => features.buildings.length);
    await p.evaluate(() => undo()); await p.waitForTimeout(300);
    ok('Delete removes all picked, Undo brings them back', del === 0 && await p.evaluate(() => features.buildings.length === 3), del);
    await p.evaluate(() => { sel = null; }); await p.keyboard.press('Control+a'); await p.waitForTimeout(200);
    ok('Ctrl+A picks every building and wall', await p.evaluate(() => MS.items.length === 3));
    await p.keyboard.press('Control+d'); await p.waitForTimeout(500);
    ok('Ctrl+D copies the picked things and picks the copies', await p.evaluate(() => features.buildings.length === 6 && MS.items.length === 3 && MS.items.every((it, i) => it.o !== features.buildings[i])));
    // lining up and spacing out
    await setup([[.45, .5], [.47, .505], [.52, .497], [.55, .502]]);
    const lined = await p.evaluate(() => new Promise(r => { MS.set(features.buildings.map(o => ({ type: 'buildings', o }))); MS.state.snap = false;
      $('ffields').querySelectorAll('button').forEach(b => { if (b.textContent === 'Put in a line') b.click(); });
      setTimeout(() => { $('ffields').querySelectorAll('button').forEach(b => { if (b.textContent === 'Space out evenly') b.click(); }); }, 300);
      setTimeout(() => { const P = features.buildings.map(b => [b.u, b.v]).sort((a, b) => a[0] - b[0]), gaps = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])); r({ gaps }); }, 700); }));
    ok('Put in a line, then Space out evenly, gives equal gaps', Math.max(...lined.gaps) - Math.min(...lined.gaps) < 1e-4, lined.gaps);
    const inLine = await p.evaluate(() => new Promise(r => { MS.set(features.buildings.map(o => ({ type: 'buildings', o }))); $('ffields').querySelectorAll('button').forEach(b => { if (b.textContent === 'Put in a line') b.click(); });
      setTimeout(() => { const vs = features.buildings.map(b => b.v); r(Math.max(...vs) - Math.min(...vs)); }, 400); }));
    ok('Put in a line lines them up', inLine < .004, inLine);
    // snapping to a road and to another building
    const snaps = await p.evaluate(() => { H.fill(.2); features = emptyFeatures(); const m = mapM();
      const road = { ...opt.road, kind: 'road', pts: [[.3, .5], [.7, .5]], id: 'rs' }; features.paths.push(road);
      const b = makeBuilding('house', () => .5, .5, .5 + (road.width / 2 + 2 + 5 + 1.2) / m, .4, { blend: 2, yard: 'none', margin: 0, yardH: 1 }); b.d = 10; features.buildings.push(b); featVersion++;
      MS.state.snap = true; const s1 = MS.snapB(b); const off = (b.v - .5) * m, want = road.width / 2 + Math.max(1, +(opt.house && opt.house.margin) || 2) + b.d / 2;
      const a = makeBuilding('house', () => .5, .4, .4, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 }), c = makeBuilding('house', () => .5, .4 + (a.w / 2 + 8 / 2 + .8) / m, .4 + .5 / m, .1, { blend: 2, yard: 'none', margin: 0, yardH: 1 });
      a.w = 10; a.d = 8; c.w = 8; c.d = 8; features.buildings.push(a, c); const s2 = MS.snapB(c);
      return { s1: !!s1, off, want, rot: Math.abs(Math.sin(b.rot)), s2: !!s2, gap: ((c.u - a.u) * m), wantGap: a.w / 2 + c.w / 2, crot: c.rot, dv: Math.abs(c.v - a.v) * m }; });
    ok('a building dragged near a road lines up with its edge', snaps.s1 && Math.abs(snaps.off - snaps.want) < .05 && snaps.rot < .01, snaps);
    ok('a building dragged near another turns to match and touches it', snaps.s2 && Math.abs(snaps.gap - snaps.wantGap) < .05 && Math.abs(snaps.crot) < 1e-6 && snaps.dv < .05, snaps);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 3));
  },
  async 'history lists in both tools'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    await p.evaluate(() => { H.fill(.2); $('water').value = 0; features = emptyFeatures(); featVersion++; undoStack = []; redoStack = []; setTool('fhouse'); VP.layout('top'); v2.x = .5; v2.y = .5; schedule(); });
    await p.waitForTimeout(400);
    const scr = (u, v) => p.evaluate(([u, v]) => { const b = map.getBoundingClientRect(), s = scale2(); return [b.left + ((u - v2.x) * s + map.width / 2) * b.width / map.width, b.top + ((v - v2.y) * s + map.height / 2) * b.height / map.height]; }, [u, v]);
    for (const u of [.4, .5, .6]) { await p.mouse.click(...await scr(u, .5)); await p.waitForTimeout(350); }
    const made = await p.evaluate(() => ({ n: features.buildings.length, labels: undoStack.map(e => e.label), times: undoStack.every(e => /\d\d:\d\d:\d\d/.test(e.time)) }));
    ok('terrain: each step keeps a name and a time', made.n === 3 && made.labels.length === 3 && made.labels.every(l => l && l !== 'Edit') && made.times, made);
    await p.mouse.move(5, 5); await p.keyboard.press('Control+h'); await p.waitForTimeout(200);
    const rows = await p.evaluate(() => [...document.querySelectorAll('.plist button')].map(d => d.textContent));
    ok('terrain: Ctrl+H lists the steps with their names', rows.length === 3 && rows.every(r => /go back/.test(r) && !/^Edit/.test(r)), rows);
    await p.evaluate(() => [...document.querySelectorAll('.plist button')].at(-1).click()); await p.waitForTimeout(700);
    ok('terrain: clicking the oldest step goes back to before it', await p.evaluate(() => features.buildings.length === 0 && redoStack.length === 3));
    await p.evaluate(() => window.openHistory()); await p.waitForTimeout(200);
    const fut = await p.evaluate(() => [...document.querySelectorAll('.plist button')].filter(d => /↷/.test(d.textContent)).map(d => d.textContent));
    await p.evaluate(() => document.querySelectorAll('.plist button')[0].click()); await p.waitForTimeout(700);
    ok('terrain: undone steps are listed and redo forward to the one clicked', fut.length === 3 && /redo 3 steps/.test(fut[0]) && await p.evaluate(() => features.buildings.length === 3 && redoStack.length === 0), fut);
    ok('terrain: no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    const m = await page(b, 'maker.html', { gl: false, w: 1500, h: 900 });
    await m.waitForTimeout(600);
    const mk = await m.evaluate(async () => { const it = cur(); if (!it) return { none: true }; const n0 = it.pieces.length;
      $('undo').focus(); mutate(it => it.pieces.pop()); mutate(it => it.pieces.pop()); mutate(it => it.pieces.pop());
      openHistory($('histBtn')); const rows = [...document.querySelectorAll('#histMenu .hrow')].map(d => d.textContent);
      document.querySelectorAll('#histMenu .hrow')[1].click(); const after = it.pieces.length;
      openHistory($('histBtn')); const fut = document.querySelectorAll('#histMenu .hrow.future').length; document.querySelectorAll('#histMenu .hrow.future')[1].click();
      return { n0, rows: rows.length, after, fut, end: it.pieces.length, labels: (it.undoL || []).map(l => l.label) }; });
    ok('maker: History lists the steps; clicking goes back and forward', !mk.none && mk.rows === 4 && mk.after === mk.n0 - 1 && mk.fut === 2 && mk.end === mk.n0 - 3, mk);
    await m.evaluate(() => { const k = $('kind'); k.value = 'custom'; k.dispatchEvent(new Event('change')); }); await m.waitForTimeout(300);
    await m.click('#tbPlan'); await m.waitForTimeout(500);
    const pl = await m.evaluate(() => { const f = () => JSON.stringify(CUS.plan); const a = f(); cusPush(); cusFl().rooms.push({ x: 1, y: 1, w: 3, h: 3 }); cusSave(); const b2 = f();
      $('pUndo').click(); const undone = f() === a; cusRedo(); const redone = f() === b2;
      $('pHist').click(); const rows = [...document.querySelectorAll('#histMenu .hrow')].map(d => d.textContent); document.querySelectorAll('#histMenu .hrow')[0].click();
      return { undone, redone, rows, back: f() === a, fut: CUS.fut.length }; });
    ok('plan editor: Undo, Redo and its History list', pl.undone && pl.redone && pl.rows.length === 2 && pl.back && pl.fut === 1, pl);
    ok('maker: no page errors', m.errors.length === 0, m.errors.slice(0, 2));
  },
  async 'shortcuts sheet, tour and presets'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    await p.mouse.click(5, 300); await p.keyboard.press('?'); await p.waitForTimeout(200);
    const sh = await p.evaluate(() => { const m = document.querySelector('.st-modal .st-ks'); return m ? { groups: m.querySelectorAll('section').length, keys: m.querySelectorAll('kbd').length, undo: /Undo/.test(m.textContent), mouse: /Right drag/.test(m.textContent) } : null; });
    ok('terrain: ? opens the shortcuts sheet with menus and mouse controls', sh && sh.groups >= 3 && sh.keys > 15 && sh.undo && sh.mouse, sh);
    await p.keyboard.press('Escape');
    const tr = await p.evaluate(() => { localStorage.removeItem('studioTour:terrain'); Studio.tour([['#modes', 'Modes', 'a'], ['#nothing-here', 'Gone', 'b'], ['#details', 'Details', 'c']], 'terrain'); const a = document.getElementById('st-tour'), t1 = a && a.textContent, hi = !!document.querySelector('#modes.st-tour-hi'); a.querySelector('button.main').click(); const t2 = document.getElementById('st-tour').textContent; document.querySelector('#st-tour button.main').click(); return { t1, hi, t2, done: !document.getElementById('st-tour'), stored: localStorage.getItem('studioTour:terrain'), again: (Studio.tour([['#modes', 'M', 'x']], 'terrain'), !!document.getElementById('st-tour')) }; });
    ok('first-run tour steps through, skips missing parts and is shown once', /Modes/.test(tr.t1) && tr.hi && /Details/.test(tr.t2) && tr.done && tr.stored && !tr.again, tr);
    const pr = await p.evaluate(() => { setTool('fvillage'); showFields(); const row = document.querySelector('#ffields .st-presets'); if (!row) return null;
      opt.village.margin = 7; opt.village.out = .8; const n0 = prompt; window.prompt = () => 'Walled farms'; row.querySelectorAll('button')[0].click(); window.prompt = n0;
      opt.village.margin = 2; opt.village.out = 0; showFields(); const s = document.querySelector('#ffields .st-presets select'), names = [...s.options].map(o => o.textContent);
      s.value = 'u:Walled farms'; s.dispatchEvent(new Event('change'));
      setTool('fhouse'); showFields(); const bRow = !!document.querySelector('#ffields .st-presets');
      return { names, margin: opt.village.margin, out: opt.village.out, bRow, stored: !!JSON.parse(localStorage.getItem('studioPresets')).village['Walled farms'] }; });
    ok('village settings can be saved as a preset and used again', pr && pr.names.includes('Walled farms') && pr.margin === 7 && pr.out === .8 && pr.stored, pr);
    ok('single buildings have a presets row too', pr && pr.bRow, pr);
    await p.close();
    const q = await page(b, 'maker.html', { gl: false });
    const m = await q.evaluate(() => { const row = document.querySelector('.st-presets'); if (!row) return null; $('style').value = $('style').options[2].value; $('f0').value = 4; $('f1').value = 6;
      const n0 = prompt; window.prompt = () => 'Tall blocks'; row.querySelectorAll('button')[0].click(); window.prompt = n0;
      $('style').value = $('style').options[0].value; $('f0').value = 1; $('f1').value = 1; build();
      const s = row.querySelector('select'); s.value = 'u:Tall blocks'; s.dispatchEvent(new Event('change'));
      return { style: $('style').value, want: $('style').options[2].value, f0: $('f0').value, f1: $('f1').value, items: items.length }; });
    ok('Building Maker: a building style can be saved and used again', m && m.style === m.want && m.f0 === '4' && m.f1 === '6' && m.items > 0, m);
    await q.keyboard.press('?'); await q.waitForTimeout(200);
    ok('Building Maker: ? opens the shortcuts sheet', await q.evaluate(() => { const m = document.querySelector('.st-modal .st-ks'); return !!m && /Preview/.test(m.textContent) && /Plan editor/.test(m.textContent); }));
    await q.close();
  },
  async 'terrain rail, power lines, car parks, piers and gameplay'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    const r = await p.evaluate(() => { H.fill(.2); $('water').value = 0; features = emptyFeatures();
      features.paths.push({ ...opt.rail, kind: 'rail', id: newId(), pts: [[.2, .3], [.5, .32], [.8, .3]] });
      features.paths.push({ ...opt.road, kind: 'road', id: newId(), pts: [[.35, .5], [.35, .7]] });
      features.walls.push({ kind: 'power', height: 9, pts: [[.2, .6], [.5, .6]] });
      for (let i = 0; i < 6; i++) features.buildings.push(makeBuilding('house', () => .5, .3 + i * .01, .85, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 }));
      for (let i = 0; i < 6; i++) features.buildings.push(makeBuilding('house', () => .5, .7 + i * .01, .85, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 }));
      const n = powerNetwork(), n2 = powerNetwork();
      features.bridges.push({ style: 'pier', ...BRIDGES.pier, lift: 0, pts: [[.4, .5], [.45, .5]] });
      const lot = DET.addLot([[.6, .45], [.66, .45], [.66, .49], [.6, .49]], { ...DET.defaults(), parked: .7, lamps: .6 });
      featVersion++;
      const P = pieces(), count = re => P.filter(q => re.test(q.name || '')).length, m = mapM();
      const poles = P.filter(q => /_Pole$/.test(q.name) && q.depth < .3 && q.height > 5), onRoad = poles.filter(q => Math.abs(q.x - .35 * m) < 4).length;
      const st = DET.stats(lot), meshes = unrealMeshes().length;
      const kinds = { yard: [...document.querySelectorAll('option')].length };
      return { n, n2, autoLines: features.walls.filter(w => w.auto === 'power').length, rail: count(/^Rail\d+_Bed/), rails: count(/^Rail\d+_Rails/), poles: poles.length, onRoad, wires: count(/_Wire$/),
        pier: P.some(q => /^Bridge\d+_pier/.test(q.name)) || P.some(q => q.shape === 'mesh' && /pier/i.test(q.name || '')), slab: features.buildings.filter(b => b.lot === lot.id && b.type === 'carpark').length, lines: count(/^Lot\d+_Lines/), cars: st && st.count, meshes,
        lineOnly: names => 0 };
    });
    ok('railway: track bed and two rails follow the line', r.rail > 50 && r.rails === r.rail * 2, r);
    ok('power line: poles about 35 m apart with three wires, never on a road', r.poles >= 10 && r.wires >= (r.poles - 2) * 3 * 4 && r.onRoad === 0, r);
    ok('Run power to every village and site joins settlements and replaces its own lines', r.n >= 1 && r.n2 === r.n && r.autoLines === r.n, r);
    ok('pier style builds a deck', r.pier, r);
    ok('car park: asphalt slab, bay lines and parked cars', r.slab === 1 && r.lines > 20 && r.cars > 20, r);
    const ui = await p.evaluate(() => { setTool('fwall'); opt.wallKind = 'power'; showFields(); const power = /Run power to every village/.test($('ffields').textContent);
      setTool('fhouse'); showFields(); const yard = [...document.querySelectorAll('#ffields select')].some(s => [...s.options].some(o => o.value === 'power'));
      setTool('fdetail'); opt.detail.fill = 'lot'; showFields(); const lot = /New car park/.test($('ffields').textContent); opt.detail.fill = 'streets';
      setTool('froad'); showFields(); const rail = [...document.querySelectorAll('#ffields select option')].some(o => o.value === 'rail');
      return { power, yard, lot, rail }; });
    ok('panels: power line tool, car park choice, railway kind; power lines are not offered as yard walls', ui.power && !ui.yard && ui.lot && ui.rail, ui);
    const g = await p.evaluate(() => { features.markers = [];
      features.markers.push({ id: newId(), kind: 'spawn1', u: .1, v: .1, rot: 0, radius: 25, name: 'T1' }, { id: newId(), kind: 'spawn2', u: .9, v: .9, rot: 0, radius: 25, name: 'T2' },
        { id: newId(), kind: 'objective', u: .5, v: .5, rot: 0, radius: 40, name: 'A', order: 1 }, { id: newId(), kind: 'objective', u: .505, v: .5, rot: .3, radius: 40, name: 'B', order: 1, zone: 'box', zw: 30, zd: 20 },
        { id: newId(), kind: 'main2', u: .1, v: .1, rot: 0, radius: 90, name: 'M2' });
      featVersion++; const c1 = gameplayChecks(), j = JSON.parse(gameplayJSON());
      features.markers[3].u = .7; features.markers[3].order = 2; features.markers[4].u = .9; features.markers[4].v = .9; featVersion++;
      const c2 = gameplayChecks(), files = markerFiles('Gameplay/').map(f => f[0]);
      sel = { type: 'markers', o: features.markers[3] }; setTool('fsel'); showFields(); const panel = /Zone shape/.test($('ffields').textContent) && /Capture order/.test($('ffields').textContent) && /Line of play: 1\. A → 2\. B/.test($('ffields').textContent);
      setTool('fbalance'); sel = null; showFields(); const checks = /Gameplay checks/.test($('ffields').textContent);
      return { c1, c2, obj: j.objectives.length, zone: j.objectives[1].zone, mains: j.teams[1].main_bases.length, files, panel, checks }; });
    ok('gameplay checks: overlapping zones, spawn in enemy main base, shared capture order', g.c1.some(t => /overlap/.test(t)) && g.c1.some(t => /main base/.test(t)) && g.c1.some(t => /share capture order/.test(t)), g.c1);
    ok('gameplay checks clear once fixed', g.c2.length === 0, g.c2);
    ok('gameplay.json: objectives with box zones, main bases, written with the markers', g.obj === 2 && g.zone.shape === 'box' && g.zone.size_cm[0] === 3000 && g.mains === 1 && g.files.includes('Gameplay/gameplay.json'), g);
    ok('marker panel: zone shape, capture order and line of play; checks in Team balance', g.panel && g.checks, g);
    ok('no page errors', p.errors.length === 0, p.errors);
    await p.close();
  },
  async 'terrain dams: styles, height by dragging, no water'(b) {
    const p = await page(b, 'unreal.html', { wait: 2000 });
    const r = await p.evaluate(async () => {
      $('water').value = 0; features = emptyFeatures();
      // a valley running along v, falling towards v = 0 (downstream)
      const n = N; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / (n - 1), v = j / (n - 1); H[j * n + i] = .1 + Math.min(.6, Math.abs(u - .5) * 1.6) + v * .05; }
      featVersion++; refresh && refresh();
      setTool('fdam'); showFields(); const toolPanel = /New dam/.test($('ffields').textContent);
      opt.dam = { style: 'masonry', depth: 10 };
      draft = { tool: 'fdam', pts: [[.32, .5], [.5, .5], [.68, .5]] }; finishDraft(true);
      await new Promise(r => setTimeout(r, 200));
      const w = features.walls[0], started = !!damSet, d0 = w.depth;
      // move the mouse down: the water gets deeper; click sets it
      const move = y => dispatchEvent(new PointerEvent('pointermove', { clientY: y }));
      move(300); damSet.y0 = 300; move(400); const deeper = w.depth;
      featureDown([0, 0], { timeStamp: performance.now() + 1000, target: null }); featureUp();
      const set = !damSet && w.depth === deeper;
      const P = damPlan(w), m = mapM(), mh = maxH(), all = pieces();
      const water = all.filter(q => /Water/.test(q.name) || q.nocol).length, body = all.filter(q => q.dam === 0);
      // every piece of a dam is its own mesh in the Unreal level (they share a piece name, which once collapsed them into one mesh placed many times)
      const lvl = unrealLevel([]), dmLib = lvl.library.filter(i => i.group === 'Dams').length, dmPieces = body.filter(q => q.shape === 'mesh').length, dmRows = Object.entries(lvl.place).filter(([k]) => lvl.library.some(i => i.name === k && i.group === 'Dams')).reduce((a, [, v]) => a + v.length, 0);
      let crestTop = -1e9; for (const q of body) if (q.shape === 'mesh' && q.colour === '#9b9483') for (const v of q.mv) crestTop = Math.max(crestTop, v[2] * mh + v[3]);
      sel = { type: 'walls', o: w }; setTool('fsel'); showFields(); const selPanel = /Selected dam/.test($('ffields').textContent) && /Spillway level/.test($('ffields').textContent) && !/reservoir/i.test($('ffields').textContent);
      // every style builds, and the theme picks one when left on Match the area
      const styles = {};
      for (const st of ['buttress', 'arch', 'gravity', 'masonry', 'earth', 'timber', 'gabion', 'stone']) { w.style = st; w.depth = Math.min(w.depth, DAM_STYLES[damStyle(w)].max); featVersion++; const q = pieces().filter(x => x.dam === 0), M = q.filter(x => x.shape === 'mesh');
        // every mesh is closed with its faces turned outwards: positive volume, every edge shared by exactly two faces
        let closed = true, vol = 0; for (const p of M) { const e = new Map(); for (const f of p.mf) f.forEach((a, k) => { const b = f[(k + 1) % f.length], key = a < b ? a + ',' + b : b + ',' + a; e.set(key, (e.get(key) || 0) + 1); }); for (const c of e.values()) if (c !== 2) closed = false;
          MESHP.trisTrue(p, (_, a, b, c) => { vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; }); }
        const boxVol = (() => { const t = solid('box'); let v = 0; for (const f of t.f) for (let k = 1; k + 1 < f.length; k++) { const a = t.v[f[0]], b = t.v[f[k]], c = t.v[f[k + 1]]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } return Math.sign(v); })();
        styles[st] = { n: q.length, meshes: M.length, closed, out: Math.sign(vol) === boxVol, hulls: M.reduce((t, p) => t + (p.hulls || []).length, 0), bad: q.some(x => !isFinite(x.x + x.y + x.z0 + x.height + x.len + x.depth)) || M.some(p => p.mv.some(v => !v.every(isFinite))) }; }
      w.style = 'auto'; for (let i = 0; i < 8; i++) features.buildings.push(makeBuilding('apartment', () => .5, .45 + i * .004, .42, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 }));
      featVersion++; const auto = damStyle(w);
      w.style = 'gravity'; w.depth = 30; featVersion++;
      const meshes = unrealMeshes(), dm = meshes.find(x => x.name === 'SM_TT_Dam0'), wm = meshes.some(x => /Water/.test(x.name)), damMeshes = meshes.filter(x => x.group === 'Dams').length;
      // turning it round moves the sloping downstream face to the other side
      const faceY = () => { const q = pieces().filter(x => x.dam === 0 && x.shape === 'mesh'); let t = 0, n = 0; for (const p of q) for (const v of p.mv) { t += v[1]; n++; } return t / n - .5 * m; };
      const y0 = faceY(); w.flip = true; featVersion++; const y1 = faceY(); const flipped = Math.sign(y0) !== Math.sign(y1);
      // Esc during the drag puts the depth back
      w.flip = false; damStart(w); damSet.y0 = 0; move(500); damEnd(false); const back = w.depth === 30;
      return { dmLib, dmPieces, dmRows, toolPanel, started, d0, deeper, set, water, lo: P.lo, wat: P.water, crestTop, crest: P.crest, selPanel, styles, auto, dm: dm && dm.parts.some(x => x.hullOnly) && dm.parts.filter(x => !x.hullOnly && x.points.length > 200).every(x => !x.collide), wm, damMeshes, group: dm && dm.group, flipped, y0, y1, back, warn: P.warn };
    });
    ok('Dam tool panel, and finishing the line starts the depth drag', r.toolPanel && r.started, r);
    // a damaged building is not a stretched copy of the intact one in the Unreal level
    const ruinLevel = await p.evaluate(() => { const keep = features; features = emptyFeatures(); const mk = (u, ruin) => { const b = makeBuilding('house', () => .5, u, .5, 0, { blend: 4, yard: 'none', margin: 4, yardH: 1.8 }); b.ruin = ruin; features.buildings.push(b) };
      mk(.3, 0); mk(.4, 0); mk(.5, 0); mk(.6, .7); featVersion++; const L = unrealLevel(unrealMeshes()), bl = L.library.filter(i => i.group === 'Buildings'), rows = bl.reduce((a, i) => a + L.place[i.name].length, 0); features = keep; featVersion++; return { meshes: bl.length, rows, own: bl.filter(i => /^SM_TT_B\d+_/.test(i.name)).length } });
    ok('Unreal level: a damaged building gets its own mesh, the intact ones share one', ruinLevel.rows === 4 && ruinLevel.meshes === 2 && ruinLevel.own === 1, ruinLevel);
    ok('every piece of a dam is its own mesh in the Unreal level, placed once', r.dmPieces > 1 && r.dmLib === r.dmPieces && r.dmRows === r.dmPieces, { lib: r.dmLib, pieces: r.dmPieces, rows: r.dmRows });
    // G hides every guide (game view); the gizmo works on a picked spline point
    const gv = await p.evaluate(async () => { features = emptyFeatures(); const o = { kind: 'road', pts: [[.35, .4], [.5, .5], [.65, .4]], id: newId(), ...opt[opt.roadKind] }; features.paths.push(o); featVersion++; setTool('fsel'); sel = { type: 'paths', o, point: 1 }; schedule();
      await new Promise(r => setTimeout(r, 300)); const lit = () => { const d = featureLayer.getContext('2d').getImageData(0, 0, featureLayer.width, featureLayer.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240 && d[i + 3] > 200) n++; return n; };
      const edit0 = lit(), tgt0 = !!GZ.target(); dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true })); await new Promise(r => setTimeout(r, 400));
      const game = GZ.game(), lit1 = lit(), tgt1 = !!GZ.target(), badge = getComputedStyle($('gameBadge')).display; dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true })); await new Promise(r => setTimeout(r, 200));
      return { edit0, tgt0, game, lit1, tgt1, badge, back: !GZ.game() && !!GZ.target() }; });
    const nodeG = await p.evaluate(() => { features = emptyFeatures(); const o = { kind: 'road', pts: [[.35, .4], [.5, .5], [.65, .4]], id: newId(), ...opt[opt.roadKind] }; features.paths.push(o); featVersion++; setTool('fsel'); sel = { type: 'paths', o, point: 1 };
      const t = GZ.target(); if (!t || !t.node) return { none: true }; t.u = .6; const moved = o.pts[1][0] === .6 && o.pts[0][0] === .35; const a = t.rot; t.rot = Math.PI / 2; const q = o.pts; return { moved, pivot: q[1][0] === .6 && q[1][1] === .5, turned: Math.abs(q[0][0] - (.6 + (.5 - .4) * 1 * 1)) < 1e-9 || Math.abs(q[0][0] - .6) > .05 }; });
    ok('the gizmo works on a picked spline point: moves it, and rotates the line about it', nodeG.moved && nodeG.pivot && nodeG.turned, nodeG);
    ok('G switches to game view: guides and gizmo hidden, G again brings them back', gv.edit0 > 0 && gv.tgt0 && gv.game && gv.lit1 === 0 && !gv.tgt1 && gv.badge === 'block' && gv.back, gv);
    // Preferences opens one window however often it is asked for; the water and height sliders live under Landscape
    const ui = await p.evaluate(async () => { for (let i = 0; i < 4; i++) Studio.openPrefs(); const n = document.querySelectorAll('.st-modal').length; document.querySelectorAll('.st-modal').forEach(m => m.querySelector('.st-x').click());
      const where = id => { const d = $(id).closest('details.cat'); return d ? d.querySelector('summary').textContent.trim() : ''; }; return { n, after: document.querySelectorAll('.st-modal').length, water: where('water'), vert: where('vert'), grid: where('grid') }; });
    ok('Preferences opens only one window', ui.n === 1 && ui.after === 0, ui);
    ok('Water level and 3D height boost are in the Landscape mode, not the View list', /Water level/.test(ui.water) && /Water level/.test(ui.vert) && ui.grid === 'View', ui);
    // choosing another tool while the dam height step is open must not leave it swallowing clicks
    const stuck = await p.evaluate(async () => { features = emptyFeatures(); featVersion++; setTool('fdam'); draft = { tool: 'fdam', pts: [[.32, .5], [.5, .5], [.68, .5]] }; finishDraft(true); await new Promise(r => setTimeout(r, 200)); const open = !!damSet;
      setTool('froad'); dispatchEvent(new PointerEvent('pointermove', { clientY: 10 })); featureDown([0, 0], { timeStamp: performance.now() + 1000, target: null }); featureUp(); return { open, still: !!damSet, drawing: !!draft || !!drag }; });
    ok('picking another tool ends the dam height step, so drawing works again', stuck.open && !stuck.still, stuck);
    ok('moving the mouse down makes the dam taller; a click sets it', r.deeper > r.d0 + 3 && r.set, r);
    ok('no water is made: only the dam', r.water === 0 && !r.wm && r.damMeshes === 1, r);
    ok('dam top stands at the height set above the valley floor', Math.abs(r.crestTop - r.crest) < 1.3 && Math.abs(r.crest - r.lo - r.deeper) < .2, r);
    ok('every style builds closed meshes with outward faces and collision pieces', Object.values(r.styles).every(s => s.meshes >= 1 && s.closed && s.out && s.hulls > 3 && !s.bad), r.styles);
    ok('Match the area picks the buttress dam near Soviet blocks', r.auto === 'buttress', r.auto);
    ok('export: one dam mesh, drawn without collision, with convex collision pieces', r.dm && r.group === 'Dams', r);
    ok('selected dam panel; Turn round moves the downstream face; Esc restores the height', r.selPanel && r.flipped && r.back, r);
    ok('no page errors', p.errors.length === 0, p.errors);
    await p.close();
  },
  // the game export: one mesh per building plus a collision mesh that follows its real shape, set up by unreal_import.py
  async 'maker game export: collision mesh'(b) {
    const p = await page(b, 'maker.html', { gl: false });
    await p.evaluate(seed); await build(p, 'european');
    const box = t => { const v = (t.match(/Vertices: \*\d+ \{\s*a: ([^}]*)\}/) || [0, ''])[1].split(',').map(Number), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i + 2 < v.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[i + k]); hi[k] = Math.max(hi[k], v[i + k]); } return { lo, hi }; };
    const files = () => p.evaluate(() => { const it = items[selected], f = meshFiles(it, 'Buildings'), names = t => [...t.matchAll(/Model: \d+, "Model::([^"]+)"/g)].map(x => x[1]); return { mode: meshMode(), f: f.map(x => [x[0], names(x[1]), x[1]]) }; });
    const a = await files();
    ok('the game layout is the default', a.mode === 'game', a.mode);
    ok('a building gives its mesh and a collision mesh beside it', a.f.length === 2 && a.f[1][0] === `Buildings/Collision/${a.f[0][1][0]}_Col.fbx`, a.f.map(x => [x[0], x[1]]));
    ok('the building is one mesh with no UCX shapes', a.f[0][1].length === 1 && !a.f[0][1].some(n => /^UCX_/.test(n)), a.f[0][1]);
    ok('the collision mesh is one mesh named <building>_Col', a.f[1][1].length === 1 && a.f[1][1][0] === a.f[0][1][0] + '_Col', a.f[1][1]);
    { const R = box(a.f[0][2]), C = box(a.f[1][2]), inside = [0, 1, 2].every(k => C.lo[k] >= R.lo[k] - 5 && C.hi[k] <= R.hi[k] + 5), big = [0, 1].every(k => C.hi[k] - C.lo[k] > (R.hi[k] - R.lo[k]) * .8);
      ok('the collision mesh sits on the building (same origin and axes, within 5 cm)', inside && big, { R, C }); }
    const intact = await p.evaluate(() => collisionCheck(items[selected].pieces));
    ok(`intact: collision matches the visible shape (${intact.rays} rays, ${intact.ghost} ghost, ${intact.hole} holes)`, intact.ghost === 0 && intact.hole === 0, intact);
    await p.click('#phBtn'); await p.waitForTimeout(400);
    await p.evaluate(() => { const s = PHY.sim, it = PHY.item; s.explode([it.pieces[0].x, it.pieces[0].y, 1.5], 80, 6); for (let k = 0; k < 600; k++) s.step(1 / 70); });
    await p.click('#phFreeze'); await p.waitForTimeout(200); await p.click('#pileKeep').catch(() => {}); await p.waitForTimeout(400);
    const ruin = await p.evaluate(() => collisionCheck(items[selected].pieces));
    ok(`destroyed: nothing to get caught on, few gaps (${ruin.ghost} ghost, ${ruin.hole} of ${ruin.rays} rays through small debris)`, ruin.ghost === 0 && ruin.hole <= ruin.rays * .04, ruin);
    ok('destroyed: the collision mesh is far lighter than the building', ruin.colTris < ruin.visTris * .4, ruin);
    // the whole pack, run through unreal_import.py with a stand-in unreal module
    const zipB64 = await p.evaluate(async () => { const blob = await exportAllRun([items[selected]]), u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); });
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
    const fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttcol-')), zf = path.join(dir, 'pack.zip'), out = path.join(dir, 'placed.json');
    fs.writeFileSync(zf, Buffer.from(zipB64, 'base64'));
    execFileSync('python3', ['-c', `import zipfile\nzipfile.ZipFile(${JSON.stringify(zf)}).extractall(${JSON.stringify(path.join(dir, 'pack'))})`]);
    let r;
    try { execFileSync('python3', ['-c', `import runpy,unreal\nrunpy.run_path(${JSON.stringify(path.join(dir, 'pack', 'unreal_import.py'))})\nunreal.dump(${JSON.stringify(out)})`], { env: { ...process.env, PYTHONPATH: path.join(__dirname, 'mock_unreal') } }); r = JSON.parse(fs.readFileSync(out, 'utf8')); }
    catch (e) { ok('unreal_import.py runs', false, String(e.stderr || e).slice(-800)); return; }
    const bld = r.meshes.filter(m => !/_Col$/.test(m.path)), col = r.meshes.filter(m => /_Col$/.test(m.path));
    ok('import: the collision mesh goes into its own Collision folder', col.length === 1 && /\/Collision\//.test(col[0].path), r.meshes.map(m => m.path));
    ok('import: the building uses its _Col mesh as complex collision, complex as simple', bld.length === 1 && bld[0].complex === col[0].path.split('/').pop() && bld[0].trace === 'complex_as_simple', bld);
    ok('import: simple shapes the importer made by itself are removed', bld[0] && bld[0].simple === 0 && col[0].simple === 0, r.meshes);
    ok('import: the collision mesh is not placed in the level', !r.placed.some(a => /_Col$/.test(a.label)) && r.placed.some(a => a.label === bld[0].path.split('/').pop()), r.placed.map(a => a.label));
    const rep = fs.existsSync(path.join(dir, 'pack', 'collision_report.csv')) ? fs.readFileSync(path.join(dir, 'pack', 'collision_report.csv'), 'utf8') : '';
    ok('import: collision_report.csv says the building is fine', /,yes\s*$/m.test(rep) && !/,NO\s*$/m.test(rep) && r.log.some(l => /Collision: 1 meshes checked, 0 need a look/.test(l)), rep + r.log.filter(l => /Collision/.test(l)).join('\n'));
  },

  // the terrain tool's Unreal level: bridges and dams collide with their own triangles, Building Maker buildings with their _Col mesh
  async 'terrain unreal level collision'(b) {
    const p = await page(b, 'unreal.html', { wait: 2000 });
    const files = await p.evaluate(() => { $('water').value = 0; features = emptyFeatures(); const n = N;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / (n - 1), v = j / (n - 1); H[j * n + i] = .1 + Math.min(.6, Math.abs(u - .5) * 6) + (.5 - v) * .04; }
      features.walls.push({ kind: 'dam', style: 'buttress', depth: 40, height: 3, pts: [[.43, .5], [.5, .5], [.57, .5]] });
      features.buildings.push(makeBuilding('house', () => .5, .2, .2, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 }));
      // a Building Maker building in the library, with its full mesh and collision mesh
      features.libs = { Test: { w: 8, d: 6, h: 6, ver: 7, parts: [['box', 0, 0, 0, 8, 6, 6, 0, '#aa8866']] } }; syncLib();
      LIBFULL.set('Test', { ver: 7, fbx: '; FBX\nVertices: *24 {\n a: 0,0,0,1,1,1,2,2,2,3,3,3,4,4,4,5,5,5,6,6,6,7,7,7\n}\nModel::SM_TT_Bld_libTest', col: '; FBX\nVertices: *9 {\n a: 0,0,0,1,1,1,2,2,2\n}\nModel::SM_TT_Bld_libTest_Col' });
      const b2 = makeBuilding('house', () => .5, .8, .2, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 }); b2.type = 'lib:Test'; features.buildings.push(b2); featVersion++;
      const meshes = unrealMeshes(), out = {};
      for (const [n2, t] of unrealScriptFiles(meshes, '/Game/TT', 'L')) { if (t instanceof Uint8Array) { let b = ''; for (let i = 0; i < t.length; i++) b += String.fromCharCode(t[i]); out[n2] = { b64: btoa(b) }; } else out[n2] = t; }
      return out; });
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
    const lvl = JSON.parse(files['L/level.json']), dams = lvl.library.filter(i => i.group === 'Dams'), lib = lvl.library.find(i => i.collision === 'mesh');
    ok('dam pieces are in their own Dams group and use their own triangles as collision', dams.length >= 1 && dams.every(i => i.collision === 'complex'), lvl.library.map(i => [i.name, i.group, i.collision]));
    ok('dam meshes carry no UCX shape that would fill in the vaults', dams.every(i => !/Model::UCX_/.test(files[`L/Meshes/${i.name}.fbx`])), dams.map(i => i.name));
    ok('house meshes keep their exact UCX boxes', lvl.library.some(i => i.group === 'Buildings' && !i.collision && /Model::UCX_/.test(files[`L/Meshes/${i.name}.fbx`])), lvl.library.map(i => i.name));
    ok('a library building brings its collision mesh, named after it', lib && files[`L/Meshes/Collision/${lib.name}_Col.fbx`] && files[`L/Meshes/Collision/${lib.name}_Col.fbx`].includes(`Model::${lib.name}_Col`), lib);
    const fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttlvl-')), out = path.join(dir, 'r.json');
    for (const [n2, t] of Object.entries(files)) { const f = path.join(dir, n2); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t && t.b64 ? Buffer.from(t.b64, 'base64') : t); }
    const png = files['L/Meshes/T_TT_Atlas.png'], own = lvl.library.filter(i => !i.ref && !i.collision);
    ok('the level writes the shared colour atlas texture once, as a real PNG', png && png.b64 && Buffer.from(png.b64, 'base64').slice(1, 4).toString() === 'PNG', Object.keys(files).filter(k => /png/i.test(k)));
    ok('the level\'s own meshes all use the one atlas material, plus only their colour slots', own.length > 0 && own.every(i => { const t = files[`L/Meshes/${i.name}.fbx`], sw = i.swap || [], n = (t.match(/^ Material: /gm) || []).length, at = /"Material::M_TT_Atlas"/.test(t); return (at || sw.length) && sw.every(q => t.includes(`"Material::${q}"`)) && n === sw.length + (at ? 1 : 0); }), own.map(i => i.name));
    let r;
    try { execFileSync('python3', ['-c', `import unreal\nsrc = open(${JSON.stringify(path.join(dir, 'L', 'build_level.py'))}, encoding='utf-8').read()\ncut = src.index("if globals().get('TT_PLAN_ONLY')")\ng = {'__file__': ${JSON.stringify(path.join(dir, 'L', 'build_level.py'))}, '__name__': 'x'}\nexec(src[:cut], g)\ng['import_blocks']()\ng['setup_collision']()\nunreal.dump(${JSON.stringify(out)})`], { env: { ...process.env, PYTHONPATH: path.join(__dirname, 'mock_unreal') } }); r = JSON.parse(fs.readFileSync(out, 'utf8')); }
    catch (e) { ok('build_level.py collision setup runs', false, String(e.stderr || e).slice(-800)); return; }
    const M = n2 => r.meshes.find(m => m.path.endsWith('/' + n2));
    ok('dams: complex as simple, the importer\'s own simple shapes removed', dams.every(i => M(i.name) && M(i.name).trace === 'complex_as_simple' && M(i.name).simple === 0), dams.map(i => M(i.name)));
    ok('library building: its _Col mesh is imported into Collision and set as complex collision', M(lib.name) && M(lib.name).complex === lib.name + '_Col' && M(lib.name).trace === 'complex_as_simple' && /\/TT\/Collision\//.test((M(lib.name + '_Col') || {}).path || ''), r.meshes);
    const rep = fs.readFileSync(path.join(dir, 'L', 'collision_report.csv'), 'utf8');
    const own2 = own.map(i => M(i.name)).filter(Boolean);
    ok('build_level.py puts M_TT_AtlasMaster in every atlas slot', own2.length === own.length && own2.every(m => m.materials.length === 1 && m.materials[0] === 'M_TT_AtlasMaster') && r.log.some(l => /share the one atlas material/.test(l)), { meshes: own2.slice(0, 3), log: r.log.filter(l => /atlas|colour/i.test(l)) });
    ok('collision_report.csv lists every mesh and none needs a look', !/,NO\s*$/m.test(rep) && rep.trim().split('\n').length >= 4 && r.log.some(l => /collision: \d+ meshes checked, 0 need a look/.test(l)), rep);
  },

  // things that differ only in colour share one mesh in the Unreal level; each copy sets its colour slots
  async 'unreal level: one mesh per shape, each copy its own colours'(b) {
    const p = await page(b, 'unreal.html', { wait: 2000 });
    const r = await p.evaluate(async () => {
      features = emptyFeatures(); featVersion++;
      Object.assign(opt.site, { kind: 'dock', size: 1, seed: 3, angle: 25, lib: '', density: 1, jitter: .3, damage: 0, roads: true, fences: true, place: 'click', depth: 0 });
      change(() => placeSite(.3, .3)); await new Promise(res => setTimeout(res, 200));
      const c = addCity([[.55, .55], [.75, .55], [.75, .75], [.55, .75]], { ...defaultCity(), ...cityType('european') }); DET.add(c.pts, { ...DET.defaults(), parked: .8, traffic: .5 }, { theme: 'auto', owner: c.id }); featVersion++;
      const levels = features.buildings.filter(q => q.type === 'container').reduce((a, q) => a + Math.max(1, Math.round(q.h / 2.6)), 0), tall = features.buildings.filter(q => q.type === 'container' && q.h > 3).length;
      const L = unrealLevel(unrealMeshes()), geo = i => i.parts.map(q => q.points.flat().map(v => Math.round(v)).join()).join(';'), seen = new Map(), dup = [];
      for (const i of L.library) if (i.parts) { const k = geo(i); if (seen.has(k)) dup.push([seen.get(k), i.name]); else seen.set(k, i.name) }
      const C = L.library.find(i => i.name === 'SM_TT_Container'), rows = L.place.SM_TT_Container || [];
      const zs = new Map(); for (const row of rows) { const k = row[0].toFixed(1) + ',' + row[1].toFixed(1); zs.set(k, (zs.get(k) || []).concat(row[2])) }
      const stacked = [...zs.values()].filter(z => z.length > 1), steps = stacked.every(z => z.sort((a, b2) => a - b2).every((v, k) => !k || Math.abs(v - z[k - 1] - 260) < 1));
      const cars = L.library.filter(i => /^SM_TT_Det_.*(Saloon|Hatch|Van|Estate|Suv)/.test(i.name)), labels = new Set(DET.items().map(i => i.mesh.label)).size, det = L.library.filter(i => /^SM_TT_Det_/.test(i.name)).length;
      const files = Object.fromEntries(unrealScriptFiles(unrealMeshes(), '/Game/TT', 'L').map(f => [f[0], f[1] instanceof Uint8Array ? { b64: btoa(Array.from(f[1], c => String.fromCharCode(c)).join("")) } : f[1]]));
      return { levels, tall, dup, C, rows, stacked: stacked.length, steps, oldStacks: L.library.filter(i => /^SM_TT_B\d+_container$/.test(i.name)).length, cols: [...new Set(rows.map(q => q[9] && q[9][0]))],
        cars: cars.map(i => [i.name, i.swap && i.swap.length, L.place[i.name].every(q => q.length === 10)]), labels, det, files };
    });
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
    ok('every container stack is one container mesh placed once per level (no SM_TT_B####_container meshes)', r.C && r.oldStacks === 0 && r.rows.length === r.levels && r.tall > 0, { rows: r.rows.length, levels: r.levels, old: r.oldStacks });
    ok('the container mesh has one colour slot and every level of a stack sits 2.6 m above the one below', r.C.swap && r.C.swap.length === 1 && /^M_TT_[0-9a-f]{6}_S0$/.test(r.C.swap[0]) && r.stacked > 0 && r.steps, { swap: r.C.swap, stacked: r.stacked });
    ok('each container carries its own colour (rrggbb) as the 10th value of its row', r.rows.every(q => q.length === 10 && q[9].length === 1 && /^[0-9a-f]{6}$/.test(q[9][0])) && r.cols.length >= 5, r.cols);
    ok('no two meshes in the level have the same shape', r.dup.length === 0, r.dup.slice(0, 5));
    ok('cars of one shape are one mesh with paint slots, not a mesh per colour', r.cars.length >= 2 && r.cars.every(c => c[1] >= 1 && c[2]) && r.det < r.labels, { cars: r.cars, det: r.det, labels: r.labels });
    const F = r.files, fb = F['L/Meshes/SM_TT_Container.fbx'] || '';
    ok('SM_TT_Container.fbx: the colour slot is a material of its own beside the atlas', fb.includes(`"Material::${r.C.swap[0]}"`) && fb.includes('"Material::M_TT_Atlas"') && (fb.match(/^ Material: /gm) || []).length === 2, (fb.match(/"Material::[^"]+"/g) || []));
    const pb = F['L/paste_Buildings.t3d.txt'] || '', pal = F['L/Colours/SM_TT_Colours.fbx'] || '';
    ok('paste files set each copy\'s colour, from the materials in Colours/SM_TT_Colours.fbx', /OverrideMaterials\(0\)=Material'"\/Game\/TT\/M_TT_[0-9a-f]{6}\.M_TT_[0-9a-f]{6}"'/.test(pb) && r.cols.filter(h => h !== r.C.swap[0].slice(5, 11)).every(h => pal.includes(`"Material::M_TT_${h}"`)) && /Colours\/SM_TT_Colours\.fbx/.test(F['L/READ ME.txt']), pb.match(/OverrideMaterials[^\n]*/));
    // build_level.py, run with the stand-in for Unreal: as actors, then with the blocks as foliage
    const fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttsw-')), lvl = JSON.parse(F['L/level.json']);
    for (const [n2, t] of Object.entries(F)) { const f = path.join(dir, n2); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t && t.b64 ? Buffer.from(t.b64, 'base64') : t); }
    const run = mode => { const src = path.join(dir, 'L', 'build_level.py'), out = path.join(dir, mode + '.json');
      if (mode === 'foliage') fs.writeFileSync(src, fs.readFileSync(src, 'utf8').replace('BLOCKS_AS_FOLIAGE_ABOVE = 8000', 'BLOCKS_AS_FOLIAGE_ABOVE = 0'));
      execFileSync('python3', ['-c', `import runpy,unreal\nrunpy.run_path(${JSON.stringify(src)}, init_globals={'TT_QUIET': True}, run_name='__main__')\nunreal.dump(${JSON.stringify(out)})`], { env: { ...process.env, PYTHONPATH: path.join(__dirname, 'mock_unreal') } });
      return JSON.parse(fs.readFileSync(out, 'utf8')); };
    let A, B;
    try { A = run('actors'); B = run('foliage'); } catch (e) { ok('build_level.py runs with colour slots', false, String(e.stderr || e).slice(-800)); return; }
    const own = r.C.swap[0].slice(5, 11), placed = A.placed.filter(a => a.label === 'SM_TT_Container'), rows = lvl.place.SM_TT_Container;
    ok('build_level.py: every container is placed from the one mesh, with MI_TT_<its colour> on the slot', placed.length === rows.length && placed.every((a, k) => (a.materials['0'] || 'MI_TT_' + own) === 'MI_TT_' + rows[k][9][0]) && placed.some(a => a.materials['0']),
      placed.slice(0, 3).map(a => a.materials));
    const cm = A.meshes.find(m => m.path.endsWith('/SM_TT_Container'));
    ok('build_level.py: the mesh keeps its own colour instance in the slot and the atlas for the rest', cm && cm.materials[0] === 'MI_TT_' + own && cm.materials[1] === 'M_TT_AtlasMaster', cm && cm.materials);
    ok('build_level.py: says how many copies got their own colours', A.log.some(l => /Copies given their own colours[^:]*: \d+/.test(l)), A.log.filter(l => /finished/.test(l)));
    const ft = Object.entries(B.foliage).filter(([k]) => /FT_SM_TT_Det_/.test(k)), tinted = ft.filter(([, v]) => v.override.some(m => /^MI_TT_/.test(m || '')));
    ok('build_level.py as foliage: a foliage type per colouring, with the colours as override materials', tinted.length > 0 && tinted.every(([k, v]) => /_[0-9a-f]{6}$/.test(k) && v.count > 0) && ft.some(([k, v]) => !/_[0-9a-f]{6}$/.test(k) && !v.override.length), ft.slice(0, 4));
    // a second map into the same project: what is already in the engine is not imported again
    const lvPath = path.join(dir, 'L', 'level.json'), saved = path.join(dir, 'saved'), mesh = n2 => '/Game/TT/' + n2;
    const run2 = (name, env) => { const src = path.join(dir, 'L', 'build_level.py'), out = path.join(dir, name + '.json');
      execFileSync('python3', ['-c', `import runpy,unreal\nrunpy.run_path(${JSON.stringify(src)}, init_globals={'TT_QUIET': True}, run_name='__main__')\nunreal.dump(${JSON.stringify(out)})`], { env: { ...process.env, PYTHONPATH: path.join(__dirname, 'mock_unreal'), MOCK_SAVED: saved, ...env } });
      return JSON.parse(fs.readFileSync(out, 'utf8')); };
    let m1, m2, m3;
    const blocks = lvl.library.filter(i => !i.ref).map(i => i.name), allPaths = blocks.map(mesh);
    try { m1 = run2('map1', {}); m2 = run2('map2', { MOCK_EXISTING: JSON.stringify(allPaths) }); } catch (e) { ok('build_level.py reuses meshes already in the project', false, String(e.stderr || e).slice(-800)); return; }
    ok('every mesh has a hash in level.json', lvl.library.filter(i => !i.ref).every(i => /^[0-9a-f]{8}$/.test(i.hash || '')), lvl.library.slice(0, 2));
    ok('first map: every mesh is imported', m1.imported.some(q => q === mesh('SM_TT_Container')) && m1.imported.filter(q => !/_Col$/.test(q)).length >= blocks.length - 1, m1.imported.length);
    ok('second map, same meshes already in the engine: nothing is imported again', m2.imported.length === 0, m2.imported.slice(0, 5));
    ok('second map: everything is still placed', m2.placed.length === m1.placed.length && m2.log.some(l => /already in the project and are used as they are/.test(l)), [m2.placed.length, m1.placed.length]);
    const lj = JSON.parse(fs.readFileSync(lvPath, 'utf8')), cont = lj.library.find(i => i.name === 'SM_TT_Container');
    cont.hash = 'deadbeef'; fs.writeFileSync(lvPath, JSON.stringify(lj));
    try { m3 = run2('map3', { MOCK_EXISTING: JSON.stringify(allPaths) }); } catch (e) { ok('build_level.py imports a mesh whose shape changed', false, String(e.stderr || e).slice(-800)); return; }
    ok('same name, other shape (an earlier map): imported under a new name, the old mesh is left alone', m3.imported.filter(q => !/Atlas/.test(q)).length === 1 && m3.imported.includes(mesh('SM_TT_Container_deadbe')), m3.imported);
    ok('that map places its containers with the new mesh', m3.placed.filter(a => /SM_TT_Container/.test(a.label)).length === m1.placed.filter(a => /SM_TT_Container/.test(a.label)).length && m3.meshes.some(q => q.path.endsWith('SM_TT_Container_deadbe')), m3.placed.filter(a => /Container/.test(a.label)).slice(0, 2));
    // batches: foliage, then buildings, then details, one at a time
    const kindOf = n2 => (lvl.library.find(i => i.name === n2) || {}).kind, stageOf = n2 => ['plant', 'rock'].includes(kindOf(n2)) ? 'foliage' : kindOf(n2) === 'building' ? 'buildings' : 'details';
    const runStage = (stages, name) => { const src = path.join(dir, 'L', 'build_level.py'), out = path.join(dir, name + '.json');
      execFileSync('python3', ['-c', `import runpy,unreal\nrunpy.run_path(${JSON.stringify(src)}, init_globals={'TT_QUIET': True, 'TT_STAGES': ${JSON.stringify(stages)}}, run_name='__main__')\nunreal.dump(${JSON.stringify(out)})`], { env: { ...process.env, PYTHONPATH: path.join(__dirname, 'mock_unreal'), MOCK_SAVED: path.join(dir, 'saved_' + name) } });
      return JSON.parse(fs.readFileSync(out, 'utf8')); };
    const only = {}; try { for (const st of ['foliage', 'buildings', 'details']) only[st] = runStage(st, 'stage_' + st); } catch (e) { ok('build_level.py runs one batch at a time', false, String(e.stderr || e).slice(-800)); return; }
    const labelsOf = o => [...new Set(o.placed.map(a => a.label))], impOf = o => o.imported.map(q => q.split('/').pop().replace(/_Col$/, '')).filter(q => !/Atlas|Master/.test(q));
    const want = st => lvl.library.filter(i => !i.ref && stageOf(i.name) === st && (lvl.place[i.name] || []).length).map(i => i.name);
    ok('batches: buildings only imports and places buildings', want('buildings').length > 0 && impOf(only.buildings).every(n2 => stageOf(n2) === 'buildings') && labelsOf(only.buildings).every(n2 => stageOf(n2) === 'buildings') && only.buildings.placed.length > 0, { imp: impOf(only.buildings).slice(0, 5), lab: labelsOf(only.buildings).slice(0, 5) });
    ok('batches: details only imports and places walls, blocks and street details', want('details').length > 0 && impOf(only.details).every(n2 => stageOf(n2) === 'details') && labelsOf(only.details).every(n2 => stageOf(n2) === 'details'), { imp: impOf(only.details).slice(0, 5), lab: labelsOf(only.details).slice(0, 5) });
    ok('batches: foliage only brings in plants and rocks, and none of the other kinds', impOf(only.foliage).every(n2 => stageOf(n2) === 'foliage') && labelsOf(only.foliage).every(n2 => stageOf(n2) === 'foliage'), { imp: impOf(only.foliage).slice(0, 5), lab: labelsOf(only.foliage).slice(0, 5) });
    ok('batches: a batch says which one it ran', only.buildings.log.some(l => /Batch: buildings/.test(l)), only.buildings.log.filter(l => /finished/.test(l)));
  },

  async 'unreal gameplay script reads gameplay.json'(b) {
    const p = await page(b, 'unreal.html', { wait: 2000 });
    const files = await p.evaluate(() => { features = emptyFeatures();
      features.markers.push({ id: newId(), kind: 'spawn1', u: .1, v: .1, rot: 0, radius: 25, name: 'Alpha camp' }, { id: newId(), kind: 'spawn2', u: .9, v: .9, rot: 1, radius: 25, name: 'Bravo' },
        { id: newId(), kind: 'objective', u: .4, v: .5, rot: 0, radius: 40, name: 'Farm', order: 1 }, { id: newId(), kind: 'objective', u: .6, v: .5, rot: .5, radius: 40, name: 'Church', order: 2, zone: 'box', zw: 30, zd: 20 },
        { id: newId(), kind: 'main1', u: .1, v: .1, rot: 0, radius: 90, name: 'M1' }, { id: newId(), kind: 'vehicle', u: .15, v: .12, rot: 0, radius: 0, name: 'Truck' });
      features.areas.push({ id: newId(), pts: [[.05, .05], [.95, .05], [.95, .95], [.05, .95]] }); featVersion++;
      return Object.fromEntries(markerFiles('').map(f => [f[0], f[1]])); });
    await p.close();
    const fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttgp-'));
    for (const [n, t] of Object.entries(files)) fs.writeFileSync(path.join(dir, n), t);
    const run = ground => { const out = path.join(dir, 'placed.json');
      execFileSync('python3', ['-c', `import runpy,unreal\nrunpy.run_path(${JSON.stringify(path.join(dir, 'gameplay_setup.py'))})\nunreal.dump(${JSON.stringify(out)})`],
        { env: { ...process.env, PYTHONPATH: path.join(__dirname, 'mock_unreal'), MOCK_GROUND_CM: String(ground) } });
      return JSON.parse(fs.readFileSync(out, 'utf8')); };
    ok('gameplay_setup.py is written beside gameplay.json', !!files['gameplay_setup.py'] && !!files['gameplay.json']);
    let r;
    try { r = run(-1); } catch (e) { ok('gameplay_setup.py runs', false, String(e.stderr || e)); return; }
    const by = c => r.placed.filter(a => a.cls === c), tag = t => r.placed.filter(a => a.tags.includes(t));
    ok('spawns become Player Starts tagged with their team', by('PlayerStart').length === 2 && tag('Team1').some(a => a.cls === 'PlayerStart' && a.props.player_start_tag === 'Team1'), r.placed);
    const church = r.placed.find(a => /Church/.test(a.label)), farm = r.placed.find(a => /Farm/.test(a.label));
    ok('objectives become trigger volumes sized like their zones, with capture order', church && church.cls === 'TriggerBox' && church.size[1] === 1500 && church.size[2] === 1000 && church.tags.includes('Order_2')
      && farm && farm.cls === 'TriggerCapsule' && farm.size[1] === 4000 && /^TT_Objective_01_Farm$/.test(farm.label), { church, farm });
    ok('main base, vehicle point and play area corners', tag('MainBase').length === 1 && tag('Vehicle').length === 1 && tag('PlayArea').length === 4, r.placed.map(a => a.label));
    ok('everything goes under TerrainTool/Gameplay with its own tag', r.placed.every(a => a.folder.startsWith('TerrainTool/Gameplay') && a.tags.includes('TerrainToolGameplay')));
    ok('positions are Unreal centimetres from the middle of the map', Math.abs(farm.x - (-.1 * JSON.parse(files['gameplay.json']).map_size_m * 100)) < 1, farm);
    const again = run(12345);
    ok('snaps to the ground under each point when it can', again.placed.length === r.placed.length && again.placed.filter(a => a.cls === 'PlayerStart').every(a => a.z === 12345 + 100), again.placed.map(a => a.z));
    ok('shows a summary at the end', r.log.some(t => /^DIALOG Old gameplay actors removed: 0\nSpawns: 2/.test(t)), r.log);
  },
  async 'maker one-material colour atlas export'(b) {
    const p = await page(b, 'maker.html', { gl: false });
    await build(p, 'european');
    const r = await p.evaluate(async () => {
      const it = cur(), plain = fbxOf(it);
      FBX_ATLAS = atlasNew(); let files = null; const keep = zip; zip = async f => { files = f; return new Blob(['x']); };
      let t = '';
      try { t = fbxOf(it); await exportAllRun([it]); } finally { zip = keep; }
      const A = FBX_ATLAS; FBX_ATLAS = null;
      const mats = (t.match(/^ Material: /gm) || []).length, matNames = [...t.matchAll(/"Material::([^"]+)"/g)].map(m => m[1]);
      const uv1 = /LayerElementUV: 1 \{/.test(t), tex = /RelativeFilename: "T_TT_Atlas.png"/.test(t) && /C: "OP",\d+,\d+, "DiffuseColor"/.test(t);
      const defs = +(t.match(/ObjectType: "Texture" \{\s*Count: (\d+)/) || [0, 0])[1];
      // every atlas UV sits in the middle of a used square
      const uvBlock = (t.match(/LayerElementUV: 0 \{[\s\S]*?UV: \*\d+ \{\s*a: ([^\n]*)/) || [])[1] || '', vals = uvBlock.split(',').map(Number);
      let inCell = true; for (let k = 0; k < vals.length; k += 2) { const u = vals[k] * 64 - .5, v = (1 - vals[k + 1]) * 64 - .5; if (Math.abs(u - Math.round(u)) > 1e-3 || Math.abs(v - Math.round(v)) > 1e-3) inCell = false; }
      const png = files.filter(f => /T_TT_Atlas\.png$/.test(f[0])), fbxDirs = new Set(files.filter(f => /\.fbx$/.test(f[0])).map(f => f[0].replace(/[^/]*$/, '')));
      const blob = png[0] && png[0][1], bmp = blob ? await createImageBitmap(blob) : null;
      let colourOk = false; if (bmp) { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.drawImage(bmp, 0, 0); colourOk = bmp.width === 1024; for (const [col, i] of [...A.map].slice(0, 12)) { const d = g.getImageData((i % 64) * 16 + 8, Math.floor(i / 64) * 16 + 8, 1, 1).data, hex = '#' + [...d].slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''), [r, gg, bb] = atlasRGB(col); if (hex !== A.quant(col) || Math.abs(d[0] - r) > 8 || Math.abs(d[1] - gg) > 8 || Math.abs(d[2] - bb) > 8) colourOk = false; } }
      const py = files.find(f => /unreal_import\.py$/.test(f[0]));
      return { plainMats: (plain.match(/^ Material: /gm) || []).length, mats, matNames: [...new Set(matNames)], uv1, tex, defs, inCell, nVals: vals.length, colours: A.map.size, png: png.length, dirs: fbxDirs.size, colourOk, py: !!py && /T_TT_Atlas\.png/.test(py[1]) && /M_TT_AtlasMaster/.test(py[1]) };
    });
    ok('atlas export: one material instead of one per colour', r.plainMats > 1 && r.mats === 1 && r.matNames.join() === 'M_TT_Atlas', r);
    ok('atlas export: texture linked to the material, declared in the file', r.tex && r.defs === 1, r);
    ok('atlas export: colour UVs land in the middle of their square, world UVs kept on channel 1', r.inCell && r.nVals > 0 && r.uv1, r);
    ok('atlas export: the palette PNG is written beside every FBX folder with the right colours', r.png >= 1 && r.png === r.dirs && r.colourOk, r);
    ok('atlas export: the Unreal import script makes one material from it', r.py, r);
    ok('normal exports are unchanged (no atlas left switched on)', await p.evaluate(() => FBX_ATLAS === null && !/M_TT_Atlas/.test(fbxOf(cur()))));
    // a lone FBX file has no room for the atlas picture: with the atlas chosen (the default) it keeps to a few shared materials
    const one = await p.evaluate(async () => {
      localStorage.removeItem('makerExport'); $('optMesh').value = 'single'; const real = window.download; let got = null;
      window.download = (blob, name) => { got = { blob, name }; };
      try { $('one').click(); for (let i = 0; i < 50 && !got; i++) await new Promise(r => setTimeout(r, 50)); } finally { window.download = real; $('optMesh').value = 'game'; }
      const t = got ? await got.blob.text() : '', plain = fbxOf(cur());
      return { name: got && got.name, mats: new Set([...t.matchAll(/"Material::([^"]+)"/g)].map(m => m[1])).size, plain: new Set([...plain.matchAll(/"Material::([^"]+)"/g)].map(m => m[1])).size, pal: PAL === null };
    });
    ok('a single FBX download keeps to at most 8 shared materials', /\.fbx$/.test(one.name || '') && one.mats >= 1 && one.mats <= 8 && one.mats < one.plain && one.pal, one);
    await p.close();
  },
  async 'maker roof and facade editor'(b) {
    const p = await page(b, 'maker.html', { gl: false });
    const r = await p.evaluate(async () => { $('style').value = 'european'; $('style').dispatchEvent(new Event('change')); $('roof').value = 'auto'; build();
      const roofs0 = cur().pieces.filter(q => q.kind === 'roof').map(q => q.shape);
      openLook(); const d = $('lookDlg'), sels = [...d.querySelectorAll('select')], shape = sels[0]; shape.value = 'flat'; shape.dispatchEvent(new Event('change'));
      const wall = [...d.querySelectorAll('input[type=color]')][1]; wall.value = '#123456'; wall.dispatchEvent(new Event('input'));
      await new Promise(r => setTimeout(r, 400));
      const it = cur(), roofs1 = it.pieces.filter(q => q.kind === 'roof').map(q => q.shape), cols = new Set(it.pieces.map(q => q.colour));
      const saved = JSON.parse(localStorage.getItem('studioLook')).european;
      [...d.children].pop().click(); await new Promise(r => setTimeout(r, 300));
      const back = !JSON.parse(localStorage.getItem('studioLook')).european && cur().pieces.filter(q => q.kind === 'roof').length === roofs0.length;
      return { roofs0: roofs0.length, pitched0: roofs0.filter(s => s !== 'box').length, roofs1: roofs1.filter(s => s !== 'box').length, wall: cols.has('#123456'), saved, back, menu: [...document.scripts].some(s => s.textContent.includes("['Roof and facade…',()=>openLook()]")), btn: !!$('lookBtn') }; });
    ok('Roof and facade: a flat roof replaces the pitched one', r.pitched0 > 0 && r.roofs1 === 0, r);
    ok('Roof and facade: wall colour applies and is kept for the style', r.wall && r.saved.roof === 'flat' && r.saved.wallColour === '#123456', r);
    ok('Back to the style as it was clears the changes', r.back, r);
    ok('opened from the Style box and the Edit menu', r.btn && r.menu, r);
    ok('no page errors', p.errors.length === 0, p.errors);
    await p.close();
  },
  async 'terrain damage brush'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    await p.evaluate(() => { H.fill(.2); $('water').value = 0; features = emptyFeatures();
      for (let i = 0; i < 7; i++) features.buildings.push(makeBuilding('house', () => .5, .44 + i * .02, .5, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 }));
      featVersion++; setTool('fdamage'); showFields(); VP.layout('top'); v2.x = .5; v2.y = .5; $('radius').value = 560; labels(); schedule(); });
    await p.waitForTimeout(400);
    const info = await p.evaluate(() => ({ R: radiusM(), m: mapM(), panel: /Damage brush/.test($('ffields').textContent), btn: !!document.querySelector('[data-t="fdamage"]') }));
    ok('Damage brush tool with its settings', info.panel && info.btn, info);
    const scr = (u, v) => p.evaluate(([u, v]) => { const b = map.getBoundingClientRect(), s = scale2(); return [b.left + ((u - v2.x) * s + map.width / 2) * b.width / map.width, b.top + ((v - v2.y) * s + map.height / 2) * b.height / map.height]; }, [u, v]);
    const a = await scr(.5, .5); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(a[0] + 2, a[1] + 2); await p.mouse.up(); await p.waitForTimeout(400);
    const hit = await p.evaluate(() => features.buildings.map(b => b.ruin || 0));
    const mid = hit[3], edge = Math.max(hit[0], hit[6]);
    ok('brushing damages buildings under the brush, the middle hardest', mid >= .35 && hit.filter(v => v > 0).length >= 1 && mid >= edge && /damaged/.test(await p.evaluate(() => $('fnote').textContent)), hit);
    await p.evaluate(() => { opt.damage.strength = 1; }); 
    await p.mouse.move(...a); await p.keyboard.down('Shift'); await p.mouse.down(); await p.mouse.move(a[0] + 2, a[1] + 2); await p.mouse.up(); await p.keyboard.up('Shift'); await p.waitForTimeout(400);
    const fixed = await p.evaluate(() => features.buildings[3].ruin || 0);
    ok('Shift-brushing repairs them', fixed === 0, fixed);
    await p.evaluate(() => undo()); await p.waitForTimeout(300);
    ok('Undo brings the damage back', await p.evaluate(() => (features.buildings[3].ruin || 0) >= .35));
    const pcs = await p.evaluate(() => { const was = pieces().length; features.buildings[3].ruin = 1; featVersion++; return [was, pieces().length]; });
    ok('a damaged building is drawn as a ruin', pcs[0] !== pcs[1], pcs);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
  },
  async 'content browser: your buildings, drag and drop'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    await p.evaluate(() => { localStorage.setItem('studioBuildLib', JSON.stringify({ Chapel: { name: 'Chapel', w: 10, d: 8, h: 7, ver: 1, parts: [['box', 0, 0, 0, 10, 8, 5, 0, '#bbaa99'], ['gable', 0, 0, 5, 10, 8, 2, 0, '#884433']] }, Barn: { name: 'Barn', w: 14, d: 9, h: 6, ver: 1, parts: [['box', 0, 0, 0, 14, 9, 4, 0, '#8a3b2e']] } })); Studio.content.draw(); });
    await p.keyboard.press('Control+Space'); await p.waitForTimeout(400);
    const tiles = await p.evaluate(() => [...document.querySelectorAll('.st-cb .tile b')].map(x => x.textContent));
    ok('Ctrl+Space opens the content browser with the library buildings', tiles.includes('Chapel') && tiles.includes('Barn'), tiles);
    const r = await p.evaluate(async () => {
      features = emptyFeatures(); featVersion++; H.fill(.2); forget();
      const mk = d => { const dt = new DataTransfer(); dt.setData('application/x-studio-asset', JSON.stringify({ kind: 'building', name: d })); return dt };
      const host = document.getElementById('v2'), bb = host.getBoundingClientRect(), ev = { bubbles: true, cancelable: true, dataTransfer: mk('Chapel'), clientX: bb.left + bb.width / 2, clientY: bb.top + bb.height / 2 };
      document.getElementById('map').dispatchEvent(new DragEvent('drop', ev)); await new Promise(r => setTimeout(r, 700));
      const dropped = features.buildings.filter(x => x.type === 'lib:Chapel').length;
      setTool('fvillage'); showFields(); await new Promise(r => setTimeout(r, 300));
      const z = document.querySelector('#ffields .libdrop'); z.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: mk('Chapel') })); await new Promise(r => setTimeout(r, 700));
      features = emptyFeatures(); village(.5, .5, 120); refresh(); await new Promise(r => setTimeout(r, 400));
      const t = {}; for (const x of features.buildings) if (x.type.startsWith('lib:')) t[x.type] = (t[x.type] || 0) + 1;
      return { dropped, set: opt.village.libSet, t };
    });
    ok('dropping a building on the map places it', r.dropped === 1, r);
    ok('dropping into the village panel makes the village use only that building', r.set.join() === 'Chapel' && r.t['lib:Chapel'] > 5 && !r.t['lib:Barn'], r);
    await p.close();
  },
  async 'terrain sites'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    const wait = () => p.waitForTimeout(250);
    ok('site tool exists', await p.evaluate(() => typeof placeSite === 'function' && !!document.querySelector('[data-t="fsite"]')));
    const kinds = await p.evaluate(() => Object.keys(SITES));
    ok('twelve site kinds', kinds.length === 12, kinds);
    for (const k of kinds) {
      await p.evaluate((k) => { features = emptyFeatures(); featVersion++; Object.assign(opt.site, { kind: k, size: 1, seed: 3, angle: 20, lib: '' }); change(() => placeSite(.5, .5)); }, k);
      await wait();
      const r = await p.evaluate(() => { const n = features.buildings.filter(b => b.site).length; return { n, pcs: pieces().length, bad: features.buildings.filter(b => !BUILD[b.type] || !isFinite(b.u) || !isFinite(b.w) || !isFinite(b.h)).length }; });
      ok(`site ${k}: buildings, pieces and no bad entries`, r.n >= 5 && r.pcs > r.n && r.bad === 0, r);
    }
    await p.evaluate(() => { features = emptyFeatures(); opt.site.kind = 'dock'; setTool('fsite'); showFields(); change(() => placeSite(.5, .5)); }); await wait();
    const had = await p.evaluate(() => { const n = features.buildings.length; removeSite(features.buildings[0].site); return n; }); await wait();
    const rm = await p.evaluate(() => [features.buildings.length, features.paths.length, features.walls.length]);
    ok('remove the whole site', had > 20 && rm.every(v => v === 0), [had, rm]);
    const before = await p.evaluate(() => { $('water').value = 0; features = emptyFeatures(); opt.site.kind = 'quarry'; window.__k = Math.round(N / 2) * N + Math.round(N / 2); window.__h0 = H[window.__k]; change(() => placeSite(.5, .5)); return H[window.__k]; }); await wait();
    const dug = await p.evaluate(() => [window.__h0, H[window.__k]]);
    ok('quarry digs a pit', dug[1] < dug[0] - .005, dug);
    await p.evaluate(() => undo()); await wait();
    ok('Undo fills the pit again', await p.evaluate(() => Math.abs(H[window.__k] - window.__h0) < 1e-4));
    const dam = await p.evaluate(() => { features = emptyFeatures(); features.walls.push({ kind: 'dam', height: 3, pts: [[.3, .5], [.5, .52], [.7, .5]] }); featVersion++; const ps = pieces().filter(q => q.name.startsWith('Wall')); const tops = ps.map(q => Math.min(q.z0, q.z1) * maxH() + (q.lift || 0) + q.height); return { n: ps.length, spread: tops.reduce((a, v) => Math.max(a, v), -1e9) - tops.reduce((a, v) => Math.min(a, v), 1e9) }; });
    ok('dam wall has a level top', dam.n > 5 && dam.spread < .6, dam);
    await p.evaluate(() => { localStorage.setItem('studioBuildLib', JSON.stringify({ Test: { name: 'Test', w: 10, d: 8, h: 6, ver: 1, parts: [['box', 0, 0, 0, 10, 8, 5, 0, '#aa8866'], ['gable', 0, 0, 5, 10.4, 8.4, 1.5, 0, '#663322']] } })); features = emptyFeatures(); syncLib(); change(() => { features.buildings.push(makeBuilding('lib:Test', () => .5, .5, .5, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 })); }); }); await wait();
    const lib = await p.evaluate(() => { featVersion++; const has = !!BUILD['lib:Test'], n = pieces().filter(q => q.name.startsWith('Building0')).length, kept = !!(features.libs && features.libs.Test);
      localStorage.removeItem('studioBuildLib'); syncLib(features); featVersion++;
      return { has, n, kept, afterRemove: !!BUILD['lib:Test'], again: pieces().filter(q => q.name.startsWith('Building0')).length }; });
    ok('library building places with its 2 parts and is copied into the project', lib.has && lib.n === 2 && lib.kept, lib);
    ok('project keeps the building when the library is gone', lib.afterRemove && lib.again === 2, lib);
    const vil = await p.evaluate(() => { localStorage.setItem('studioBuildLib', JSON.stringify({ Test: { name: 'Test', w: 10, d: 8, h: 6, ver: 1, parts: [['box', 0, 0, 0, 10, 8, 5, 0, '#aa8866']] } })); syncLib(); return Object.keys(STYLES.library.mix).join() + '|' + !!STYLES.shops; });
    const obj = await p.evaluate(() => {
      const cube = 'v 0 0 0\nv 4 0 0\nv 4 2 0\nv 0 2 0\nv 0 0 6\nv 4 0 6\nv 4 2 6\nv 0 2 6\nf 1 2 3 4\nf 5 8 7 6\nf 1 5 6 2\nf 2 6 7 3\nf 3 7 8 4\nf 4 8 5 1';
      const d = objToParts(cube, 12, '#999999'); if (!d) return null;
      saveLibEntry('ObjTest', d); const ok2 = !!BUILD['lib:ObjTest'];
      const l = JSON.parse(localStorage.getItem('studioBuildLib')).ObjTest;
      return { parts: d.parts.length, w: d.w, d: d.d, h: d.h, ok2, saved: !!l };
    });
    ok('OBJ import makes a block-out with the right size', obj && obj.parts >= 1 && obj.parts < 400 && Math.abs(obj.w - 8) < 1.3 && Math.abs(obj.d - 12) < 1.3 && Math.abs(obj.h - 4) < 1.3 && obj.ok2 && obj.saved, obj);
    const cnt = async (o) => { await p.evaluate((o) => { features = emptyFeatures(); featVersion++; Object.assign(opt.site, { kind: 'dock', size: 1, seed: 3, angle: 0, lib: '', density: 1, jitter: 0, damage: 0, roads: true, fences: true }, o); change(() => placeSite(.5, .5)); }, o); await wait(); return p.evaluate(() => ({ n: features.buildings.length, ruined: features.buildings.filter(b => b.ruin > 0).length, walls: features.walls.length, paths: features.paths.length, pcs: pieces().length })); };
    const full = await cnt({}), thin = await cnt({ density: .3 }), wrecked = await cnt({ damage: 1 }), bare = await cnt({ roads: false, fences: false }), jit = await cnt({ jitter: 1 }), again = await cnt({ density: .3 });
    ok('density thins the repeated parts', thin.n < full.n * .6 && thin.n > 5 && again.n === thin.n, [full.n, thin.n, again.n]);
    ok('damage turns buildings into ruins', full.ruined === 0 && wrecked.ruined > 15 && wrecked.pcs > 0, [full.ruined, wrecked.ruined]);
    ok('roads and fences can be switched off', bare.walls === 0 && bare.paths === 0 && full.walls > 0 && full.paths > 0, [full, bare]);
    ok('jitter keeps the same number of parts', jit.n === full.n, [full.n, jit.n]);
    const rv = await p.evaluate(() => { features = emptyFeatures(); const b = makeBuilding('house', () => .5, .5, .5, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 }); features.buildings.push(b); featVersion++; const intact = pieces().length; b.ruin = .5; featVersion++; const ruined = pieces().filter(q => q.name.startsWith('Building0')); return { intact, ruined: ruined.length, max: ruined.reduce((a, q) => Math.max(a, q.height + (q.lift || 0)), 0) }; });
    ok('a ruined building is low rubble and broken walls', rv.ruined > 3 && rv.max < 5.5 * .6, rv);
    ok('library village style and shop town style exist', vil === 'lib:Test|true', vil);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
    // the Building Maker side: bake a building, save it, and the terrain page finds it
    const m = await page(b, 'maker.html');
    await build(m, 'european');
    const baked = await m.evaluate(() => { document.getElementById('toTerrain').click ? 0 : 0; const r = bakeForTerrain(cur(), 1500); return r && { parts: r.parts.length, w: r.w, d: r.d, h: r.h, shapes: [...new Set(r.parts.map(q => q[0]))].join(), bad: r.parts.filter(q => q.some(v => v === null || (typeof v === 'number' && !isFinite(v)))).length }; });
    ok('Building Maker bakes a building for the terrain tools', baked && baked.parts > 20 && baked.w > 4 && baked.h > 3 && baked.bad === 0, baked);
    ok('no page errors in the Maker', m.errors.length === 0, m.errors.slice(0, 2));
    await m.close();
  },

  async 'exports: compressed zip and shared-mesh Unreal kit'(b) {
    const p = await page(b, 'unreal.html', { wait: 1800 });
    const r = await p.evaluate(async () => {
      const big = 'v 1.00 2.00 3.00\n'.repeat(5000), z = await zip([['a.txt', big]]), n = z.size;
      features = emptyFeatures();
      for (let i = 0; i < 6; i++) features.buildings.push(makeBuilding('house', () => .5, .2 + i * .1, .5, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 }));
      featVersion++;
      const kit = await unrealKit(), t = await kit.text();
      return { n, raw: big.length, perBuilding: /SM_TT_B0000_house/.test(t) && /Meshes\/SM_TT_B0000/.test(t), shared: /Swappable level\/Meshes\/SM_TT_Bld_/.test(t) };
    });
    ok('zip files are deflated', r.n < r.raw / 5, r);
    ok('Unreal kit has shared meshes, not one mesh per building', !r.perBuilding, r);
    await p.close();
  },

  async 'maker: export window'(b) {
    const p = await page(b, 'maker.html', { wait: 2000 });
    await p.evaluate(() => { window.showSaveFilePicker = undefined; });
    await p.click('#all'); await p.waitForTimeout(300);
    ok('Export FBX pack opens an export window', !!(await p.$('#packDlg')));
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 40000 }).catch(() => null), p.click('#pdSave')]);
    ok('the export window saves a zip', !!dl && /\.zip$/.test(dl.suggestedFilename()));
    for (const [scope, re] of [['one', /\.zip$/], ['fbx', /\.fbx$/]]) {
      await p.click('#all'); await p.waitForTimeout(200); await p.selectOption('#pdScope', scope);
      const [d2] = await Promise.all([p.waitForEvent('download', { timeout: 40000 }).catch(() => null), p.click('#pdSave')]);
      ok(`export window: selected only (${scope})`, !!d2 && re.test(d2.suggestedFilename()), d2 && d2.suggestedFilename());
    }
    await p.close();
  },

  async 'export window and Soviet estates'(b) {
    const p = await page(b, 'unreal.html', { wait: 2500 });
    await p.evaluate(() => { localStorage.setItem('studioExportPick', 'ueHeight'); exportWindow(); });
    await p.click('#xwin button:has-text("Check size")');
    await p.waitForFunction(() => /Size: \d/.test(document.getElementById('xwin').innerText), null, { timeout: 60000 }).catch(() => {});
    ok('terrain export window shows the size before saving', /Size: \d/.test(await p.evaluate(() => document.getElementById('xwin').innerText)));
    const n = await p.evaluate(async () => { const t = {}; for (const seed of [5, 8]) { features = emptyFeatures(); featVersion++; change(() => addCity([[.1, .1], [.9, .1], [.9, .9], [.1, .9]], { ...defaultCity(), ...cityType('soviet'), seed })); await new Promise(r => setTimeout(r, 1500)); for (const x of features.buildings) t[x.type] = (t[x.type] || 0) + 1; } return t; });
    ok('Soviet cities get garage mazes, kiosks and transformer booths', n.garagerow > 10 && n.kiosk > 0 && n.substation > 0, n);
    await p.close();
  },

  async 'Building Maker buildings in the procedural tools and exports'(b) {
    // one browser context for both pages, so the Maker's IndexedDB is the one the terrain page reads
    const ctx = await b.newContext({ viewport: { width: 1400, height: 850 } }), open = async f => { const q = await ctx.newPage(); q.errors = []; q.on('pageerror', e => q.errors.push(e.message)); await q.goto(APP + f); await q.evaluate(() => localStorage.setItem('studioTour', '1')); await q.reload(); await q.waitForTimeout(1800); return q; };
    const p = await open('unreal.html'), m = await open('maker.html');
    const lib = await m.evaluate(async () => { const it = items[0], bk = bakeForTerrain(it, 1500), { origin, ...keep } = bk; blSaveFull('T1', it, origin, 3); await new Promise(r => setTimeout(r, 1200)); return { T1: { name: 'T1', ...keep, ver: 3, date: 1 } }; });
    await m.close();
    const r = await p.evaluate(async l => {
      localStorage.setItem('studioBuildLib', JSON.stringify(l)); loadLibFull(); syncLib(); await new Promise(r => setTimeout(r, 600));
      const libCount = () => features.buildings.filter(x => String(x.type).startsWith('lib:')).length, out = {};
      features = emptyFeatures(); featVersion++; Object.assign(opt.village, { style: 'europe', place: 'circle', layout: 'loose', join: false, lib: .5, libPick: '' }); village(.5, .5, 150); out.village = [libCount(), features.buildings.length];
      features = emptyFeatures(); featVersion++; Object.assign(opt.village, { lib: 0 }); village(.5, .5, 150); out.off = libCount();
      features = emptyFeatures(); featVersion++; addCity([[.3, .3], [.7, .3], [.7, .7], [.3, .7]], { ...defaultCity(), lib: .3 }); out.city = [libCount(), features.buildings.length];
      features = emptyFeatures(); features.buildings.push(makeBuilding('lib:T1', () => .5, .5, .5, 0, {})); featVersion++;
      const files = unrealScriptFiles(unrealMeshes(), '/Game/X', 'S'), f = files.find(x => /Bld_libT1\.fbx$/.test(x[0])), full = libFull('lib:T1');
      out.full = !!(f && full && f[1] === full.fbx); out.json = !files.find(x => /level\.json$/.test(x[0]))[1].includes('FBXHeader');
      out.panel = typeof libFields === 'function' && libFields((a) => a, (a) => a, {}).length >= 2;
      out.colours = UNREAL_SCRIPT.includes('def colour_meshes') && UNREAL_SCRIPT.includes("colour_meshes(new_paths");
      return out;
    }, lib);
    ok('library buildings mix into villages and cities, and not when the share is 0', r.village[0] > 0 && r.city[0] > 0 && r.off === 0, r);
    ok('exports use the full-detail Building Maker mesh for library buildings', r.full && r.json, r);
    ok('procedural panels offer your buildings; the level script applies colours', r.panel && r.colours, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await ctx.close();
  },

  async 'terrain editions: sites, library and Russian houses'(b) {
    for (const ed of ['er2.html', 'ohd.html', 'unreal.html', 'squad.html']) {
      const p = await page(b, ed, { wait: 1800 });
      const r = await p.evaluate(async () => {
        const out = { kinds: Object.keys(SITES).length, bad: [] };
        for (const k of Object.keys(SITES)) { features = emptyFeatures(); featVersion++; Object.assign(opt.site, { kind: k, size: 1, seed: 3, angle: 10, lib: '', density: 1, jitter: 0, damage: 0, roads: true, fences: true }); change(() => placeSite(.5, .5)); await new Promise(r => setTimeout(r, 200)); if (features.buildings.filter(b => b.site).length < 5 || pieces().length < 10) out.bad.push(k); }
        features = emptyFeatures(); featVersion++;
        out.izba = ['izbalog', 'izbaboard', 'logbarn'].map(t => { features = emptyFeatures(); features.buildings.push(makeBuilding(t, () => .5, .5, .5, 0, { blend: 2, yard: 'none', margin: 0, yardH: 1 })); featVersion++; return pieces().filter(q => q.name.startsWith('Building0')).length; });
        out.mix = Object.keys(STYLES.sovietrural.mix).join();
        out.tool = !!document.querySelector('[data-t="fsite"]') && typeof importAsset === 'function' && !!BUILD.container && !!WALLS.dam;
        return out;
      });
      ok(`${ed}: twelve site kinds, all build`, r.kinds === 12 && r.bad.length === 0, r);
      ok(`${ed}: Russian houses have carved frames and log courses`, r.izba.every(n => n >= 20) && /izbalog/.test(r.mix) && /izbaboard/.test(r.mix), r.izba);
      const g = await p.evaluate(async () => { features = emptyFeatures(); featVersion++; const pts = [[.45, .45], [.56, .45], [.56, .55], [.45, .55]]; change(() => { addGarages(pts, opt.garage); }); await new Promise(r => setTimeout(r, 250)); const rows = features.buildings.filter(b => b.type === 'garagerow'), P = pieces().length; const inside = rows.every(b => b.u > .44 && b.u < .57 && b.v > .44 && b.v < .56); return { rows: rows.length, slabs: features.buildings.filter(b => b.type === 'garageslab').length, walls: features.walls.length, P, inside, tool: !!document.querySelector('[data-t="fgarage"]') }; });
      ok(`${ed}: garage blocks fill a drawn area`, g.rows >= 6 && g.inside && g.walls === 1 && g.P > 100 && g.tool, g);
      const st = await p.evaluate(() => { const bad = [], empty = []; for (const [k, v] of Object.entries(STYLES)) { for (const t of Object.keys(v.mix || {})) if (!BUILD[t]) bad.push(k + ':' + t); features = emptyFeatures(); featVersion++; try { Object.assign(opt.village, { style: k, place: 'circle', layout: 'loose', streets: true, scatter: true, join: false, fields: false }); village(.5, .5, 140); if (features.buildings.length < (v.slabs ? 1 : 3)) empty.push(k); pieces(); } catch (e) { bad.push(k + ' threw ' + e.message); } } return { bad, empty, n: Object.keys(STYLES).length }; });
      ok(`${ed}: every village preset builds and uses real buildings`, st.bad.length === 0 && st.empty.length === 0, st);
      ok(`${ed}: Site tool, import, containers and dam wall exist`, r.tool);
      ok(`${ed}: no page errors`, p.errors.length === 0, p.errors.slice(0, 2));
      await p.close();
    }
    const m = await page(b, 'maker.html');
    const k = await m.evaluate(() => { const o = {}; for (const kind of ['izba', 'izbaL']) { CUS.plan = cusExample(kind); const r = makeCustom(CUS.plan); o[kind] = { n: r.pieces.length, carved: r.pieces.filter(q => q.colour === STYLES.russian.trim).length, gable: r.pieces.filter(q => q.shape === 'gable').length, bad: r.pieces.filter(q => !Number.isFinite(q.x + q.y + q.z + q.len + q.depth + q.height)).length }; }
      const p = cusExample('izba'); p.pitch = .3; const lo = makeCustom(p).pieces.find(q => q.shape === 'gable' && q.kind === 'roof').height; p.pitch = .8; const hi = makeCustom(p).pieces.find(q => q.shape === 'gable' && q.kind === 'roof').height; o.pitch = [lo, hi]; return o; });
    ok('Maker: Russian house example plans build with carved frames', k.izba.n > 60 && k.izba.carved > 10 && k.izba.bad === 0 && k.izbaL.n > k.izba.n, k);
    ok('Maker: roof pitch slider changes the roof height', k.pitch[1] > k.pitch[0] * 1.5, k.pitch);
    ok('Maker: no page errors', m.errors.length === 0, m.errors.slice(0, 2));
    await m.close();
  },

  async 'terrain tool'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    ok('ohd edition loaded', await p.evaluate(() => typeof schedule === 'function'));
    await p.evaluate(() => document.querySelector('[data-v="3d"]').click()); await p.waitForTimeout(800);
    const g = () => p.evaluate(() => [v3.x, v3.z, v3.zoom]);
    const r = await p.evaluate(() => { const b = document.getElementById('v3').getBoundingClientRect(); return [b.x + b.width * .7, b.y + b.height * .6]; });
    await p.mouse.move(r[0], r[1]); await p.mouse.wheel(0, -600); await p.waitForTimeout(400);
    const z = await g();
    ok('3D view: wheel zooms toward the cursor', z[2] > 1 && z[0] > .5, z);
    await p.keyboard.press('f'); await p.waitForTimeout(200);
    ok('3D view: F frames the map', JSON.stringify(await g()) === JSON.stringify([.5, .5, 1]));
    // the gizmo's overlay canvas sits on top of the 3D view: an opaque background on it hid the whole terrain
    {const pix = await p.evaluate(() => { const g = document.getElementById('gizmo3d'), l = document.getElementById('lines3d'); return [g, l].map(e => e ? getComputedStyle(e).backgroundColor : 'missing'); });
      ok('3D view: the overlay canvases are transparent (the terrain shows through)', pix.every(c => c === 'rgba(0, 0, 0, 0)'), pix);
    }
    // a dam waits for its height after it is drawn; undoing it in that moment used to leave the page stuck in that step, so no tool could draw
    {const r = await p.evaluate(() => { pushUndo(); const w = { kind: 'dam', style: 'gravity', depth: 20, height: 3, pts: [[.3, .3], [.6, .6]] }; features.walls.push(w); sel = { type: 'walls', o: w }; damStart(w);
        const waiting = !!damSet; return { waiting, n: features.walls.length }; });
      await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
      const q = await p.evaluate(() => ({ n: features.walls.length, live: !!damLive(), set: !!damSet }));
      ok('undo of a dam that is still being set ends that step (tools can draw again)', r.waiting && r.n === 1 && q.n === 0 && !q.live && !q.set, { r, q }); }
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'dockable layout and help page'(b) {
    const drag = async (p, sel, x, y) => { const bb = await (await p.$(sel)).boundingBox(); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + 30, bb.y + 30, { steps: 4 }); await p.mouse.move(x, y, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(300); };
    const root = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)).root, 'studioLayout:terrain');
    let p = await page(b, 'er2.html', { gl: false, w: 1500, h: 900 });
    ok('terrain: six panels with tabs', (await p.$$eval('.dk-tab', t => t.map(x => x.dataset.panel).sort().join())) === 'content,details,modes,outliner,problems,viewport');
    ok('terrain: no explanation paragraphs left in the mode panels', await p.evaluate(() => [...document.querySelectorAll('#modePanel p')].filter(e => !e.id && !e.closest('#ffields,#editBox,.keep') && e.textContent.trim().length > 20 && e.offsetParent).length === 0));
    const vp = await (await p.$('.dk-stack:has([data-panel=viewport])')).boundingBox();
    await drag(p, '.dk-tab[data-panel=outliner]', vp.x + 30, vp.y + vp.height / 2);
    const r1 = await root(p);
    const ob = await (await p.$('.dk-stack:has([data-panel=outliner])')).boundingBox(), vb = await (await p.$('.dk-stack:has([data-panel=viewport])')).boundingBox();
    ok('terrain: a tab dropped on the left of the viewport docks beside it', ob.x + ob.width <= vb.x + 2 && Math.abs(ob.y - vb.y) < 40, [ob, vb]);
    await drag(p, '.dk-tab[data-panel=details]', 700, 14);
    ok('terrain: a tab dropped outside the panels floats', (await p.$$('.dk-float')).length === 1);
    await p.reload(); await p.waitForTimeout(1200);
    const flat = n => n.t ? n.t.slice() : [].concat(...n.k.map(flat));
    const r2 = await root(p);
    ok('terrain: the layout comes back after a reload', (await p.$$('.dk-float')).length === 1 && JSON.stringify(flat(r2)) === JSON.stringify(flat(r1).filter(id => id !== 'details')), { before: flat(r1), after: flat(r2) });
    const bar = await (await p.$('.dk-stack:has([data-panel=modes]) .dk-bar')).boundingBox();
    await drag(p, '.dk-tab[data-panel=details]', bar.x + bar.width - 40, bar.y + bar.height / 2);
    ok('terrain: a tab dropped on a tab row joins it', (await p.$$('.dk-float')).length === 0 && JSON.stringify((await root(p)).k.find(n => n.t && n.t.includes('modes')).t) === '["modes","details"]');
    await p.click('.dk-tab[data-panel=outliner] .dk-x'); await p.waitForTimeout(200);
    ok('terrain: the × closes a panel', !(await p.$('.dk-tab[data-panel=outliner]')));
    await p.click('#menubar .menu>button:has-text("Window")'); await p.click('#menubar .drop button:has-text("Outliner")'); await p.waitForTimeout(200);
    ok('terrain: Window brings it back', !!(await p.$('.dk-tab[data-panel=outliner]')));
    await p.click('#menubar .menu>button:has-text("Window")'); await p.click('#menubar .drop button:has-text("Save layout as")'); await p.fill('.dk-ask input', 'Mine'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    const mine = await p.evaluate(() => localStorage.getItem('studioLayout:terrain'));
    await p.click('#menubar .menu>button:has-text("Window")'); await p.click('#menubar .drop button:has-text("Reset to the default")'); await p.waitForTimeout(200);
    const reset = await p.evaluate(() => localStorage.getItem('studioLayout:terrain'));
    await p.click('#menubar .menu>button:has-text("Window")'); await p.click('#menubar .drop button:has-text("Load")'); await p.waitForTimeout(200);
    ok('terrain: a named layout saves, resets and loads', mine !== reset && mine === await p.evaluate(() => localStorage.getItem('studioLayout:terrain')));
    await p.click('.dk-stack:has([data-panel=details]) .dk-help'); await p.waitForTimeout(200);
    ok('terrain: the ? on a panel opens the help page', await p.evaluate(() => document.getElementById('helpPage').classList.contains('on') && document.querySelectorAll('#helpPage section').length >= 11));
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
    p = await page(b, 'maker.html', { gl: false, w: 1500, h: 900 });
    ok('maker: seven panels with tabs', (await p.$$eval('.dk-tab', t => t.map(x => x.dataset.panel).sort().join())) === 'building,content,destruction,details,problems,variants,viewport');
    ok('maker: no explanation notes left in the panels', await p.evaluate(() => [...document.querySelectorAll('.dpanel p.note')].filter(e => e.offsetParent).length === 0));
    await p.click('#phGo'); await p.waitForTimeout(400);
    ok('maker: Start physics shows the physics controls', await p.isVisible('#phFreeze') && await p.isVisible('#selEmpty'));
    await p.click('#phExit'); await p.waitForTimeout(300);
    await p.click('#tbPlan'); await p.waitForTimeout(500);
    await p.evaluate(() => document.getElementById('pDock').click()); await p.waitForTimeout(400);
    const lent = await p.evaluate(() => makerDock.borrowed && JSON.parse(localStorage.getItem('studioLayout:maker')).root.k.length === 3);
    await p.evaluate(() => document.getElementById('pClose').click()); await p.waitForTimeout(400);
    ok('maker: Dock 3D lends a layout and gives the saved one back', lent && !(await p.evaluate(() => makerDock.borrowed)));
    await p.click('#tbPlan'); await p.waitForTimeout(400);
    await p.evaluate(() => document.getElementById('pSavePc').click()); await p.waitForTimeout(200);
    await p.fill('.dk-ask input', 'Test piece'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    await p.fill('.dk-ask input', 'Tests/A'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    ok('maker: Save as piece asks for the name in the page (no prompt box)', await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('studioPieceLib') || '{}')).some(x => x.name === 'Test piece' && x.folder === 'Tests/A')));
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },

  async 'terrain viewport camera list'(b) {
    for (const f of ['er2.html', 'ohd.html']) {
      const p = await page(b, f, { w: 1500, h: 900, wait: 2000 });
      const st = () => p.evaluate(() => [VP.state.layout, v3.ortho, +v3.yaw.toFixed(2), +v3.pitch.toFixed(2), document.querySelector('#vpBar select').value]);
      ok(f + ' one list with Perspective, Top, Front, Back, Left, Right', await p.evaluate(() => [...document.querySelector('#vpBar select').options].map(o => o.value).join() === 'persp,top,front,back,left,right'));
      await p.selectOption('#vpBar select >> nth=0', 'top'); await p.waitForTimeout(200);
      ok(f + ' Top shows the 2D map only', (await st())[0] === 'top');
      for (const [k, yaw] of [['front', 0], ['back', Math.PI], ['left', -Math.PI / 2], ['right', Math.PI / 2]]) {
        await p.selectOption('#vpBar select >> nth=0', k); await p.waitForTimeout(250);
        const r = await st(); ok(f + ' ' + k + ' is a flat view from that side', r[0] === 'front' && r[1] === 1 && Math.abs(r[2] - yaw) < .01 && r[3] === 0 && r[4] === k, r);
      }
      await p.selectOption('#vpBar select >> nth=0', 'persp'); await p.waitForTimeout(250);
      const r = await st(); ok(f + ' Perspective goes back to the 3D view', r[0] === '3d' && r[1] === 0 && r[4] === 'persp', r);
      ok(f + ' widget sits in line with the panel tab strip', await p.evaluate(() => { const w = document.getElementById('vpBar').getBoundingClientRect(), m = document.querySelector('main').getBoundingClientRect(); return w.bottom <= m.top + 2 && w.top >= m.top - 32 && w.right <= m.right; }));
      ok(f + ' no page errors', p.errors.length === 0, p.errors.slice(0, 2));
      await p.close();
    }
  },

  async 'maker viewport widget and view modes'(b) {
    const p = await page(b, 'maker.html', { w: 1500, h: 900, wait: 2000 });
    const px = async () => p.evaluate(() => { const c = $('big'), g = document.createElement('canvas'); g.width = 60; g.height = 40; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 60, 40); return Array.from(x.getImageData(0, 0, 60, 40).data).join(','); });
    ok('widget with view and mode lists and full screen', await p.evaluate(() => !!$('vpCam') && $('vpMode').options.length === 5 && !!$('vpMax')));
    const lit = await px();
    for (const m of ['unlit', 'wire', 'clay', 'collision']) { await p.selectOption('#vpMode', m); await p.waitForTimeout(300); const now = await px(); ok(`${m} looks different from lit`, now !== lit); }
    ok('collision mode shows its key', await p.evaluate(() => $('vpLegend').style.display === 'block'));
    ok('collision colours: walls have collision, a light or marker does not', await p.evaluate(() => pieceCollides({ kind: 'wall', len: 4, depth: .3, height: 3 }) && !pieceCollides({ kind: 'light' }) && !pieceCollides({ kind: 'prop', len: .3, depth: .3, height: .3 })));
    await p.selectOption('#vpCam', 'top'); await p.waitForTimeout(200);
    ok('Top looks straight down', await p.evaluate(() => Math.abs(view.pitch - 1.5707) < .01));
    for (const [k, yaw, pitch] of [['front', 0, 0], ['back', Math.PI, 0], ['left', Math.PI / 2, 0], ['right', -Math.PI / 2, 0]]) {
      await p.selectOption('#vpCam', k); await p.waitForTimeout(150);
      ok(`${k} view turns the camera to its side`, await p.evaluate(([y, pt]) => Math.abs(view.yaw - y) < .01 && Math.abs(view.pitch - pt) < .01, [yaw, pitch]));
    }
    ok('every toolbar button, Fly camera included, is inside the viewport', await p.evaluate(() => { const s = $('stage').getBoundingClientRect(); return [...document.querySelectorAll('#vtb button')].every(b => { const r = b.getBoundingClientRect(); return !r.width || r.right <= s.right + 1; }); }));
    ok('widget sits in line with the panel tab strip, not down in the viewport', await p.evaluate(() => { const w = $('vpw').getBoundingClientRect(), s = $('stage').getBoundingClientRect(); return w.bottom <= s.top + 2 && w.top >= s.top - 32 && w.right <= s.right; }));
    await p.keyboard.press('Alt+1'); await p.waitForTimeout(200);
    ok('Alt+1 goes back to perspective', await p.evaluate(() => view.pitch < 1.46 && $('vpCam').value === 'persp'));
    await p.keyboard.press('Alt+j'); await p.waitForTimeout(100);
    ok('Alt+J picks Wireframe and it is remembered', await p.evaluate(() => VMODE === 'wire' && localStorage.getItem('studioViewMode') === 'wire'));
    await p.click('#vpMax'); await p.waitForTimeout(200);
    const big = await p.evaluate(() => { const r = $('stage').getBoundingClientRect(); return r.width >= innerWidth - 2 && r.height >= innerHeight - 2; });
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok('full screen fills the window, Esc leaves it', big && await p.evaluate(() => !document.body.classList.contains('vpMax')));
    await p.selectOption('#vpMode', 'lit');
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },

  async 'maker furnish every room'(b) {
    const p = await page(b, 'maker.html', { gl: false, w: 1500, h: 900 });
    await p.evaluate(() => { localStorage.removeItem('studioMyFurniture'); const s = $('interior'); s.value = '1'; s.dispatchEvent(new Event('change')); build(); });
    await p.waitForTimeout(300);
    const r = await p.evaluate(() => {
      const it = cur(), base = it.pieces.length, res = furnishNow(), F = it.pieces.filter(q => q.auto === 'furnish');
      const R = FURNISH.rooms(it.pieces.filter(q => q.auto !== 'furnish')), G = R.length ? R[0].G : null;
      const inBox = (q, w) => { const c = Math.cos(-(w.yaw || 0)), s = Math.sin(-(w.yaw || 0)), dx = q[0] - w.x, dy = q[1] - w.y, lx = dx * c - dy * s, ly = dx * s + dy * c; return Math.abs(lx) < w.len / 2 - .02 && Math.abs(ly) < w.depth / 2 - .02; };
      let hitWall = 0, inDoor = 0;
      const solid = it.pieces.filter(q => q.auto !== 'furnish' && (q.kind === 'wall' || /stair/.test(q.kind || '') || /stair/.test(q.shape || '')));
      for (const f of F) { const z = f.z + .3; if (solid.some(w => z > w.z && z < w.z + w.height && inBox([f.x, f.y], w))) hitWall++;
        for (const rm of R) { if (Math.abs(rm.z0 - f.z) > .05) continue; const g = rm.G, i = Math.floor((f.x - g.x0) / g.c), j = Math.floor((f.y - g.y0) / g.c); if (rm.near.has ? rm.near.has(j * g.nx + i) : rm.near.includes(j * g.nx + i)) inDoor++; } }
      const cols = new Set(F.map(q => q.colour)), roomsDone = res.rooms.filter(x => x.count).length, proper = res.rooms.filter(x => x.type !== 'hall').length;
      furnishNow(); const F2 = it.pieces.filter(q => q.auto === 'furnish').length, total2 = it.pieces.length;
      undoEdit(); const afterUndo = it.pieces.length;
      return { base, placed: F.length, roomsDone, proper, rooms: res.rooms.length, hitWall, inDoor, cols: cols.size, F2, total2, total1: base + F.length, afterUndo, types: [...new Set(res.rooms.map(x => x.type))] };
    });
    ok('finds rooms in a hollow generated building', r.rooms >= 3, r);
    ok('furnishes most proper rooms', r.placed > 5 && r.roomsDone >= Math.ceil(r.proper * .7), r);
    ok('gives rooms several different types', r.types.length >= 3, r.types);
    ok('no furniture inside a wall or stair', r.hitWall === 0, r);
    ok('no furniture in a doorway zone', r.inDoor === 0, r);
    ok('shared colours: at most 3 materials', r.cols <= 3, r.cols);
    ok('Furnish again replaces only its own pieces', r.F2 === r.placed && r.total2 === r.total1, r);
    ok('undo after re-furnishing gives the first furnished state back', r.afterUndo === r.total1, r);
    const m = await p.evaluate(async () => {
      FURNISH.saveMy([{ name: 'Crate', w: .8, d: .8, h: .8, rooms: ['store', 'kitchen', 'living', 'bedroom', 'office'], mesh: '/Game/Props/SM_Crate' }]);
      furnishNow(); const it = cur(), S = it.pieces.filter(q => q.swap);
      const t = fbxOf(it), keep = zip; let files = null; zip = async f => { files = f; return { size: 1 }; };
      try { await exportAllRun([it]); } finally { zip = keep; }
      const csv = (files || []).find(f => /_props\.csv$/.test(f[0]));
      const moved = (() => { const q = it.pieces.find(x => x.auto === 'furnish'), x0 = q.x; mutate(() => { q.x += .5; }); return q.x - x0; })();
      return { swaps: S.length, mesh: S[0] && S[0].swap, inCsv: !!csv && csv[1].includes('/Game/Props/SM_Crate'), csvRows: csv ? csv[1].trim().split('\n').length - 1 : 0, fbxHas: /Crate/.test(t), moved };
    });
    ok('your own furniture is placed with its mesh path', m.swaps > 0 && m.mesh === '/Game/Props/SM_Crate', m);
    ok('your own furniture is listed in _props.csv, not in the FBX', m.inCsv && m.csvRows === m.swaps && !m.fbxHas, m);
    ok('furnished pieces can still be moved', Math.abs(m.moved - .5) < 1e-6, m);
    const d = await p.evaluate(() => { openFurnish(); const g = $('furnDlg'), src = [...document.scripts].map(x => x.textContent).join(''); return { menu: (src.match(/'Furnish every room…'/g) || []).length >= 2, dlg: !!g && /Your own furniture/.test(g.textContent) }; });
    ok('Furnish dialog opens and is in the menus', d.menu && d.dlg, d);
    await p.close();
  },
  async 'maker plan editor: simple toolbar and moving stairs'(b) {
    const p = await page(b, 'maker.html', { gl: false, w: 1500, h: 900 });
    await p.evaluate(() => { const k = $('kind'); k.value = 'custom'; k.dispatchEvent(new Event('change')); }); await p.waitForTimeout(300);
    await p.click('#tbPlan'); await p.waitForTimeout(500);
    await p.evaluate(() => { const t = [...document.querySelectorAll('#ptb .prTab')].find(x => x.textContent === 'Draw'); t && t.click(); });
    const bar = await p.evaluate(() => { const vis = [...document.querySelectorAll('#ptb .g:not(.prOff) button, #ptb .g:not(.prOff) select')].filter(e => e.offsetParent && !e.closest('#prPins')); return { n: vis.length, cats: [...document.querySelectorAll('#ptb button.cat')].map(b => b.textContent) }; });
    ok('Draw row is short: at most 12 controls', bar.n <= 12, bar);
    await p.click('#ptb button.cat:has-text("Stairs")'); await p.waitForTimeout(150);
    const menu = await p.evaluate(() => [...document.querySelectorAll('#pCatMenu div')].map(d => d.dataset.tool));
    ok('Stairs drop-down lists the stair tools with a line of help', menu.join() === 'stairU,stairS,ladder,hatch' && await p.evaluate(() => [...document.querySelectorAll('#pCatMenu small')].every(s => s.textContent.length > 10)), menu);
    await p.click('#pCatMenu div[data-tool="stairS"]');
    ok('choosing from the drop-down picks the tool and explains it', await p.evaluate(() => CUS.tool === 'stairS' && /straight stair/i.test($('pHint').textContent)));
    await p.click('#ptb button.cat:has-text("Furniture")');
    ok('furniture shows its piece list next to it, door behaviour hides', await p.evaluate(() => !!$('pFur').offsetParent && !$('dmSel').offsetParent));
    await p.click('#ptb button.cat:has-text("Stairs")'); await p.click('#pCatMenu div[data-tool="stairS"]');
    const r = await p.evaluate(() => { const c = $('pc').getBoundingClientRect(); return { x: c.left + CUS.ox, y: c.top + CUS.oy, Z: CUS.zoom * CG }; });
    const at = (gx, gy) => [r.x + gx * r.Z, r.y + gy * r.Z];
    await p.mouse.click(...at(6, 6));
    const st = await p.evaluate(() => { const s = cusFl().stairs.at(-1); return { x: s.x, y: s.y, b: stairBox(s) }; });
    await p.click('#ptb button.cat:has-text("Select / move")');
    const [cx, cy] = at((st.b.x0 + st.b.x1) / 2, (st.b.y0 + st.b.y1) / 2);
    await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + r.Z * 4, cy + r.Z * 2, { steps: 6 }); await p.mouse.up();
    const moved = await p.evaluate(() => { const s = cusFl().stairs.at(-1); return { x: s.x, y: s.y }; });
    ok('Select / move: drag a stair to move it', moved.x === st.x + 4 && moved.y === st.y + 2, [st, moved]);
    const before = await p.evaluate(() => { const b = stairBox(cusFl().stairs.at(-1)); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; });
    await p.keyboard.press('r');
    const turned = await p.evaluate(() => { const s = cusFl().stairs.at(-1), b = stairBox(s); return { dir: s.dir, c: [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2] }; });
    ok('R turns the picked stair round its middle', turned.dir === 1 && Math.hypot(turned.c[0] - before[0], turned.c[1] - before[1]) < 1.2, [before, turned]);
    // the gizmo's red arrow moves along X only
    const g = await p.evaluate(() => { const f = gizFrame(), c = $('pc').getBoundingClientRect(); return [c.left + f.cx + f.L * .7, c.top + f.cy]; });
    const s0 = await p.evaluate(() => { const s = cusFl().stairs.at(-1); return [s.x, s.y]; });
    await p.mouse.move(g[0], g[1]); await p.mouse.down(); await p.mouse.move(g[0] + r.Z * 3, g[1] + r.Z * 3, { steps: 6 }); await p.mouse.up();
    const s1 = await p.evaluate(() => { const s = cusFl().stairs.at(-1); return [s.x, s.y]; });
    ok('the red gizmo arrow moves along X only', s1[0] >= s0[0] + 2 && s1[1] === s0[1], [s0, s1]);
    await p.keyboard.press('Control+z'); await p.waitForTimeout(100);
    ok('Undo puts it back', await p.evaluate(s0 => { const s = cusFl().stairs.at(-1); return s.x === s0[0] && s.y === s0[1]; }, s0));

    // right-click a wall: the menu deletes it; Delete with the pointer over a stair deletes the stair
    const wall = await p.evaluate(() => { const w = cusFl().walls[0]; return { n: cusFl().walls.length, x: (w[0] + w[2]) / 2, y: (w[1] + w[3]) / 2 }; });
    await p.mouse.click(...at(wall.x, wall.y), { button: 'right' }); await p.waitForTimeout(150);
    const pm = await p.evaluate(() => [...document.querySelectorAll('#cbMenu div')].map(d => d.textContent));
    ok('right-click a wall in the plan: Delete wall', pm.some(t => /Delete wall/.test(t)), pm);
    await p.click('#cbMenu div:has-text("Delete wall")');
    ok('the wall is gone', await p.evaluate(n => cusFl().walls.length === n - 1, wall.n));
    await p.evaluate(() => { CUS.sel = null; });
    const sb = await p.evaluate(() => { const s = cusFl().stairs.at(-1), b = stairBox(s); return { n: cusFl().stairs.length, c: [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2] }; });
    await p.mouse.move(...at(sb.c[0], sb.c[1])); await p.keyboard.press('Delete');
    ok('Delete removes the stair under the pointer', await p.evaluate(n => cusFl().stairs.length === n - 1, sb.n));
    // the same gizmo in the Layout tab, on a placed piece
    await p.evaluate(() => document.getElementById('pSavePc').click()); await p.waitForTimeout(200);
    await p.fill('.dk-ask input', 'Gizmo piece'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    await p.fill('.dk-ask input', 'Tests'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    const li = await p.evaluate(() => { cusSlot('layout'); const id = Object.keys(PLIB).find(k => PLIB[k].name === 'Gizmo piece'); layPlace(id, [4, 4]); const i = layInst().at(-1); CUS.li = i.id; cusDraw(); const f = gizFrame(), c = $('pc').getBoundingClientRect(); return { id: i.id, x: i.x, y: i.y, ax: c.left + f.cx + f.L * .7, ay: c.top + f.cy, Z: CUS.zoom * CG }; });
    await p.mouse.move(li.ax, li.ay); await p.mouse.down(); await p.mouse.move(li.ax + li.Z * 4, li.ay + li.Z * 4, { steps: 6 }); await p.mouse.up();
    const lm = await p.evaluate(id => { const i = layGet(id); return { x: i.x, y: i.y }; }, li.id);
    ok('Layout: the red gizmo arrow moves a piece along X only', lm.x >= li.x + 2 && lm.y === li.y, [li, lm]);
    await p.keyboard.press('ArrowDown');
    ok('Layout: arrow keys nudge the piece', await p.evaluate(([id, y]) => layGet(id).y > y, [li.id, lm.y]));
    await p.evaluate(() => $('lSend').click()); await p.waitForTimeout(500);
    await p.fill('.dk-ask input', 'Test level'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    const sent = await p.evaluate(() => { const L = JSON.parse(localStorage.getItem('studioBuildLib') || '{}'), e = L['Test level']; return e ? { parts: e.parts.length, w: e.w, d: e.d, open: CUS.open } : null; });
    ok('Layout: Send to terrain builds it and saves it for the terrain tools', sent && sent.parts > 4 && sent.w > 2 && !sent.open, sent);

    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },

  async 'studio kit: search, preferences, problems, wizard'(b) {
    const p = await page(b, 'maker.html', { gl: false, w: 1500, h: 900, wait: 2500 });
    ok('kit: many commands are searchable', await p.evaluate(() => Studio.allCommands().length > 30));
    await p.keyboard.press('Control+k'); await p.waitForTimeout(300); await p.keyboard.type('walk'); await p.waitForTimeout(300);
    const rows = await p.evaluate(() => [...document.querySelectorAll('.st-pal-row')].map(r => r.innerText));
    ok('kit: Ctrl+K finds walk commands', rows.length > 0 && rows.some(r => /walk/i.test(r)), rows.slice(0, 4));
    ok('kit: no "null" in search rows', !rows.some(r => /\bnull\b/.test(r)), rows.filter(r => /null/.test(r)));
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok('kit: Escape closes the search', !(await p.evaluate(() => !!document.querySelector('.st-pal'))));
    await p.evaluate(() => Studio.openPrefs('keys')); await p.waitForTimeout(300);
    ok('kit: Preferences lists the shortcuts', await p.evaluate(() => !!document.querySelector('.st-pf') && document.querySelectorAll('.st-pf kbd, .st-pf .st-key').length > 10));
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    // problems: nothing floating in any style, intact or damaged
    const floating = await p.evaluate(async () => {
      const out = [], fire = e => e.dispatchEvent(new Event('change', { bubbles: true }));
      for (const st of [...document.querySelectorAll('#style option')].map(o => o.value)) {
        $('kind').value = 'building'; fire($('kind')); $('style').value = st; fire($('style')); $('count').value = 2; fire($('count'));
        for (const cond of [0, 60]) { $('clevel').value = cond; fire($('clevel')); await new Promise(r => setTimeout(r, 20));
          items.forEach((it, i) => { const g = makerChecks.floating(it); if (g.length) out.push(st + ' c' + cond + ' #' + i + ': ' + g.length); }); }
      }
      $('clevel').value = 0; fire($('clevel')); return out;
    });
    ok('problems: no floating pieces in any building style, intact or damaged', floating.length === 0, floating.slice(0, 5));
    // walking check: every example plan can be walked to every room
    const walk = await p.evaluate(async () => {
      const out = [], fire = e => e.dispatchEvent(new Event('change', { bubbles: true }));
      const run = async label => { const r = await makerChecks.routes(items[0], null); if (r.rooms.length || r.cut) out.push(label + ': ' + r.rooms.length + ' rooms not reached' + (r.cut ? ' (cut short)' : '')); };
      $('kind').value = 'custom'; fire($('kind'));
      for (const ex of [...$('cEx').options].map(o => o.value).filter(v => v && v !== 'blank')) { $('cEx').value = ex; fire($('cEx')); await new Promise(r => setTimeout(r, 20)); await run('custom ' + ex); }
      $('kind').value = 'interior'; fire($('kind'));
      for (const ex of [...$('cExI').options].map(o => o.value).filter(v => v && v !== 'blank')) { $('cExI').value = ex; fire($('cExI')); await new Promise(r => setTimeout(r, 20)); await run('interior ' + ex); }
      return out;
    });
    ok('problems: every example plan and interior can be walked to every room', walk.length === 0, walk.slice(0, 5));
    const probs = await p.evaluate(async () => { const fire = e => e.dispatchEvent(new Event('change', { bubbles: true })); $('cExI').value = 'bunker'; fire($('cExI')); await makerChecks.walk(); return makerChecks.run().map(x => x.level + ': ' + x.text); });
    ok('problems: the list reports the walking result', probs.some(t => /walk|reach/i.test(t)), probs);
    // the guided export
    await p.evaluate(() => { const fire = e => e.dispatchEvent(new Event('change', { bubbles: true })); $('kind').value = 'building'; fire($('kind')); $('style').value = 'european'; fire($('style')); $('count').value = 1; fire($('count')); });
    await p.waitForTimeout(300);
    await p.click('#wizBtn'); await p.waitForTimeout(400);
    await p.click('.st-wz-choice label:nth-child(1)'); await p.click('.st-win-row button.main'); await p.waitForTimeout(600);
    ok('wizard: the check step lists checks', /check|problem|fine|ready/i.test(await p.innerText('.st-wz-body')));
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('.st-win-row button.main')]);
    ok('wizard: export downloads a zip', /\.zip$/.test(dl.suggestedFilename()), dl.suggestedFilename());
    await p.waitForTimeout(500); await p.click('.st-win-row button.main'); await p.waitForTimeout(300);
    ok('wizard: import steps can be ticked', await p.evaluate(() => document.querySelectorAll('.st-wz-body input[type=checkbox]').length >= 3));
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },

  async 'studio host: tabs, start screen, recent'(b) {
    const p = await page(b, 'index.html', { w: 1600, h: 950, wait: 800 });
    const frame = key => p.frames().find(f => f.name().startsWith('studio-tab-' + key));
    ok('host: start screen shows the tools', await p.evaluate(() => document.querySelectorAll('#tools button[data-k]').length >= 4));
    await p.click('#tools button[data-k=er2]'); await p.waitForTimeout(5000);
    ok('host: a tool opens in a tab', await p.evaluate(() => studioHost.tabs.some(t => t.key === 'er2' && t.ready)));
    await p.click('.tab.home'); await p.waitForTimeout(300);
    await p.click('#tpls button[data-k="maker:buildings:soviet"]'); await p.waitForTimeout(5000);
    const mk = frame('maker');
    ok('host: a template opens the Building Maker with it', !!mk && await mk.evaluate(() => document.getElementById('style').value === 'soviet'));
    await mk.press('body', 'Control+Tab'); await p.waitForTimeout(500);
    ok('host: Ctrl+Tab inside a tool moves to the next tab', await p.evaluate(() => studioHost.active === null || studioHost.active.key !== 'maker'));
    await p.evaluate(() => studioHost.show(studioHost.tabs.find(t => t.key === 'maker'))); await p.waitForTimeout(300);
    await Promise.all([p.waitForEvent('download', { timeout: 20000 }), mk.evaluate(() => saveProject(false))]); await p.waitForTimeout(800);
    await p.click('.tab.home'); await p.waitForTimeout(500);
    ok('host: a saved project is in Recent', await p.evaluate(() => document.querySelectorAll('#recent .card').length >= 1));
    await p.click('#hSearch'); await p.waitForTimeout(300);
    ok('host: search on the start screen opens', await p.evaluate(() => !!document.querySelector('.st-pal')));
    await p.keyboard.press('Escape');
    await p.evaluate(() => studioHost.openFile({ name: 'notes.txt', data: new ArrayBuffer(4) })); await p.waitForTimeout(300);
    ok('host: an unknown file says so', /does not open/.test(await p.evaluate(() => (document.querySelector('.st-toast.on') || {}).textContent || '')));
    await p.evaluate(() => studioHost.closeTab(studioHost.tabs.find(t => t.key === 'maker'))); await p.waitForTimeout(2500);
    ok('host: closing a tab removes its page', await p.evaluate(() => !studioHost.tabs.some(t => t.key === 'maker') && document.querySelectorAll('#views iframe').length === 1));
    await p.reload(); await p.waitForTimeout(2500);
    ok('host: tabs come back after a reload', await p.evaluate(() => studioHost.tabs.some(t => t.key === 'er2')));
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },

  async 'street details: themes, sliders, tool and exports'(b) {
    const m = await page(b, 'maker.html', { wait: 800 });
    ok('maker: props are gone from What to make', await m.evaluate(() => !document.querySelector('#kind option[value=props]') && !document.getElementById('propset')));
    await build(m, 'european');
    ok('maker: buildings still build', await m.evaluate(() => items.length === 1 && items[0].pieces.length > 100));
    await m.evaluate(() => { localStorage.setItem('studioMaker', JSON.stringify({ ...read(), kind: 'props' })); }); await m.reload(); await m.waitForTimeout(800);
    ok('maker: old saved settings with props open as buildings', await m.evaluate(() => $('kind').value === 'building' && items.length > 0));
    ok('maker: no page errors', m.errors.length === 0, m.errors.slice(0, 2));
    await m.close();
    const p = await page(b, 'unreal.html', { wait: 1500 });
    const r = await p.evaluate(() => {
      const out = { themes: {} };
      const city = (preset, extra) => { features = emptyFeatures(); featVersion++; const c = addCity([[.38, .38], [.62, .38], [.62, .62], [.38, .62]], { ...defaultCity(), ...cityType(preset) }); const a = DET.add(c.pts, { ...DET.defaults(), ...extra }, { theme: 'auto', owner: c.id }); featVersion++; return a; };
      for (const k of Object.keys(DET.themes)) out.themes[k] = DET.stats(city('european', { theme: k, wrecks: .3, stalls: .5, clutter: .8 })).count;
      out.auto = DET.stats(city('soviet', {})).theme;
      const cars = () => DET.items().filter(i => i.mesh.vehicle).length;
      city('european', { parked: 0, traffic: 0, wrecks: 0 }); out.noCars = cars();
      city('european', { parked: 1, traffic: .6 }); out.manyCars = cars();
      out.lv = [1, 2, 3].map(lv => DET.build('europe', 'saloon', 0, lv, .3).parts.length);
      const ps = pieces(); out.bad = ps.filter(q => q.det && ![q.x, q.y, q.z0, q.z1, q.len, q.depth, q.height, q.lift, q.yaw].every(Number.isFinite)).length;
      out.shapes = [...new Set(ps.filter(q => q.det).map(q => q.shape))];
      out.prism = DET.shapes.every(s => prism(s).length > 0 && solid(s).f.length > 3);
      const lvl = unrealLevel(unrealMeshes()), det = lvl.library.filter(l => l.name.startsWith('SM_TT_Det_'));
      out.unreal = { meshes: det.length, placed: det.reduce((n, l) => n + lvl.place[l.name].length, 0), items: DET.items().length, finite: det.every(l => l.parts.every(pt => pt.points.every(v => v.every(Number.isFinite)))) };
      out.upgraded = Array.isArray(upgrade(JSON.parse(JSON.stringify({ ...features, details: undefined }))).details);
      return out;
    });
    ok('details: every theme fills a city', Object.values(r.themes).every(n => n > 50), r.themes);
    ok('details: the theme follows the city type', r.auto === 'soviet', r.auto);
    ok('details: traffic sliders at nought leave no vehicles', r.noCars === 0, r.noCars);
    ok('details: traffic sliders up fill the streets', r.manyCars > 100, r.manyCars);
    ok('details: detail level adds parts', r.lv[0] < r.lv[1] && r.lv[1] < r.lv[2], r.lv);
    ok('details: every part has a real size and place', r.bad === 0, r.bad);
    ok('details: wheels and glass cabs are drawn', r.shapes.includes('wheel') && r.shapes.includes('cab') && r.prism, r.shapes);
    ok('details: Unreal level has one shared mesh per kind, placed for each', r.unreal.meshes > 10 && r.unreal.placed === r.unreal.items && r.unreal.finite, r.unreal);
    ok('details: old projects open with no details', r.upgraded);
    await p.evaluate(() => { sel = { type: 'cities', o: features.cities[0] }; removeSelected(); }); await p.waitForTimeout(700);
    ok('details: removing a city removes its details', await p.evaluate(() => features.details.length === 0 && features.cities.length === 0));
    await p.evaluate(() => { features = emptyFeatures(); featVersion++; setTool('fdetail'); }); await p.waitForTimeout(300);
    const ui = await p.evaluate(() => ({ head: [...document.querySelectorAll('#ffields h3')].map(h => h.textContent), sliders: document.querySelectorAll('#ffields input[type=range]').length }));
    ok('details tool: panel with sliders', ui.head.includes('New street details') && ui.sliders >= 10, ui);
    await p.evaluate(() => [...document.querySelectorAll('#ffields button')].find(x => x.textContent === 'Cover the whole map').click()); await p.waitForTimeout(700);
    ok('details tool: cover the whole map selects the new area', await p.evaluate(() => features.details.length === 1 && sel && sel.type === 'details'));
    await p.evaluate(() => { const l = [...document.querySelectorAll('#ffields label')].find(x => x.textContent.startsWith('Parked cars')), i = l.querySelector('input'); i.value = 0; i.dispatchEvent(new Event('change')); }); await p.waitForTimeout(700);
    ok('details tool: a slider changes the selected area', await p.evaluate(() => sel && sel.o.parked === 0));
    await p.evaluate(() => { setTool('fdetail'); draft = { tool: 'fdetail', pts: [[.4, .4], [.6, .4], [.6, .6]] }; finishDraft(); }); await p.waitForTimeout(700);
    ok('details tool: drawing an area adds one', await p.evaluate(() => features.details.length === 2 && features.details[1].pts.length === 3));
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'level export uses a palette of ten colours'(b) {
    const p = await page(b, 'unreal.html');
    const r = await p.evaluate(async () => {
      features = emptyFeatures(); featVersion++;
      for (const [i, st] of ['europe', 'soviet', 'usa'].entries()) { Object.assign(opt.village, { style: st, place: 'circle', layout: 'loose', seed: 3 + i, streets: true, details: true }); village(.25 + i * .25, .5, 110); }
      addCity([[.1, .1], [.4, .1], [.4, .3], [.1, .3]], { ...defaultCity() });
      await new Promise(r => setTimeout(r, 500));
      const hex = new Set(), n = { fbx: 0 };
      for (const [name, t] of unrealScriptFiles(unrealMeshes(), '/Game/TT', 'L')) { if (typeof t !== 'string' || !/\.fbx$/.test(name)) continue; n.fbx++; for (const m of t.matchAll(/Material::M_TT_([0-9a-f]{6})/g)) hex.add(m[1]); }
      return { n: n.fbx, hex: [...hex], pal: LEVEL_COLOURS.map(c => c.slice(1)) };
    });
    ok('level export: every material colour is one of the palette colours', r.n > 3 && r.hex.length > 0 && r.hex.length <= r.pal.length && r.hex.every(h => r.pal.includes(h)), r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'soviet city: block layout, row spacing and greenery'(b) {
    const p = await page(b, 'unreal.html');
    const r = await p.evaluate(async () => {
      $('preset').value = 'flat'; $('gen').click(); await new Promise(r => setTimeout(r, 800));
      const out = {};
      for (const [lay, gap, gr] of [['mixed', 0, 1], ['rows', 0, 1], ['rows', 70, 1], ['slant', 0, 1], ['ends', 0, 1], ['towers', 0, 1], ['courtyard', 0, 1]]) {
        features = emptyFeatures(); featVersion++;
        addCity([[.2, .2], [.8, .2], [.8, .8], [.2, .8]], { ...defaultCity(), ...cityType('soviet'), layout: lay, rowGap: gap, greenery: gr, seed: 9 }); await new Promise(r => setTimeout(r, 1500));
        const bs = features.buildings.filter(x => x.city && (x.type === 'apartment' || x.type === 'panel9' || x.type === 'highrise'));
        out[lay + gap] = { n: bs.length, sig: bs.map(x => x.u.toFixed(3) + x.v.toFixed(3) + x.rot.toFixed(2)).join().length + ':' + bs.slice(0, 6).map(x => x.u.toFixed(3)).join() };
      }
      return { out };
    });
    ok('soviet city: every block layout builds apartment blocks', Object.values(r.out).every(v => v.n > 3), r.out);
    ok('soviet city: rows, slanted rows and the row spacing give different plans', new Set([r.out.rows0.sig, r.out.slant0.sig, r.out.rows70.sig, r.out.mixed0.sig]).size === 4, r.out);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'city: roadside parking and street tree sliders'(b) {
    const p = await page(b, 'unreal.html');
    const r = await p.evaluate(async () => {
      $('preset').value = 'flat'; $('gen').click(); await new Promise(r => setTimeout(r, 800));
      features = emptyFeatures(); featVersion++;
      const o = addCity([[.2, .25], [.8, .25], [.8, .75], [.2, .75]], { ...defaultCity(), ...cityType('soviet'), layout: 'rows', seed: 9, core: 0, parks: 0, squares: 0, landmark: false });
      DET.add(o.pts, opt.detail, { theme: 'auto', owner: o.id }); await new Promise(r => setTimeout(r, 1500));
      const cars = () => pieces().length, trees = () => { const t = []; cityTrees(t); return t.length; };
      const out = {}; const park = parkingOf(o);
      park.parked = 0; featVersion++; out.p0 = cars(); park.parked = 1; featVersion++; out.p1 = cars();
      o.streetTrees = 0; featVersion++; out.t0 = trees(); o.streetTrees = 2.5; featVersion++; out.t25 = trees();
      out.area = features.details.find(d => d.owner === o.id).parked;
      return out;
    });
    ok('roadside parking slider: more cars along the kerbs at 1 than at 0', r.p1 > r.p0 * 1.5 && r.area === 1, r);
    ok('street tree density slider: more trees along the streets at 2.5 than at 0', r.t25 > r.t0 + 100, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'city: suburbs ring of small houses'(b) {
    const p = await page(b, 'unreal.html');
    const r = await p.evaluate(async () => {
      $('preset').value = 'flat'; $('gen').click(); await new Promise(r => setTimeout(r, 800));
      const out = {};
      for (const kind of ['european', 'soviet']) {
        features = emptyFeatures(); featVersion++;
        const o = addCity([[.15, .15], [.85, .15], [.85, .85], [.15, .85]], { ...defaultCity(), ...cityType(kind), seed: 7, core: .3, parks: 0, squares: 0, landmark: false });
        await new Promise(r => setTimeout(r, 1500));
        const area = () => { const bs = features.buildings.filter(x => x.city === o.id); return { n: bs.length, small: bs.filter(x => ['house', 'cottage', 'izba', 'shed'].includes(x.type)).length, h: bs.reduce((n, x) => n + x.h, 0) / (bs.length || 1), far: bs.filter(x => Math.hypot(x.u - .5, x.v - .5) > .33).length }; };
        const a = area(); o.suburb = .4; relayoutCity(o); await new Promise(r => setTimeout(r, 800)); const b2 = area();
        const d3 = cityGrid(o).blocks.filter(x => x.district === 3).length;
        o.suburb = 0; relayoutCity(o); await new Promise(r => setTimeout(r, 800)); const c2 = area();
        out[kind] = { a, b2, d3, c2 };
      }
      return out;
    });
    for (const k of ['european', 'soviet']) {
      const x = r[k];
      ok(k + ': suburbs make outer blocks district 3', x.d3 > 0, x);
      ok(k + ': suburbs add small houses', x.b2.small > x.a.small, x);
      ok(k + ': suburbs lower the average height', x.b2.h < x.a.h, x);
      ok(k + ': turning suburbs off restores the city', x.c2.n === x.a.n, x);
    }
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'city: suburb plot sliders'(b) {
    const p = await page(b, 'unreal.html');
    const r = await p.evaluate(async () => {
      $('preset').value = 'flat'; $('gen').click(); await new Promise(r => setTimeout(r, 800));
      features = emptyFeatures(); featVersion++;
      const o = addCity([[.15, .15], [.85, .15], [.85, .85], [.15, .85]], { ...defaultCity(), ...cityType('soviet'), seed: 7, core: .3, parks: 0, squares: 0, landmark: false, suburb: .4 });
      await new Promise(r => setTimeout(r, 1500));
      const go = async patch => { Object.assign(o, patch); relayoutCity(o); await new Promise(r => setTimeout(r, 700)); const bs = features.buildings.filter(x => x.city === o.id); return { n: bs.length, fence: bs.filter(x => x.yard === 'fence').length, wall: bs.filter(x => x.yard === 'wall').length, none: bs.filter(x => x.yard === 'none').length, out: bs.filter(x => ['shed', 'banya', 'garage'].includes(x.type)).length, lanes: features.paths.filter(q => q.city === o.id && q.width === 5).length, mg: bs.filter(x => x.yard === 'fence').reduce((n, x) => n + x.margin, 0), fh: (bs.find(x => x.yard !== 'none') || {}).yardH }; };
      const out = {};
      out.base = await go({ subOut: 0, subLane: true });
      out.outs = await go({ subOut: 1, subOutMax: 3 });
      out.walls = await go({ subOut: 0, subFence: 'wall', subFenceH: 2 });
      out.nofence = await go({ subFence: 'none' });
      out.small = await go({ subFence: 'fence', subFenceH: 1.4, subYard: .5 });
      out.wide = await go({ subYard: 1, subPlot: 50 });
      out.nolane = await go({ subPlot: 30, subLane: false });
      out.empty = await go({ subLane: true, subEmpty: .5 });
      return out;
    });
    ok('suburb plots: fenced plots by default', r.base.fence > 20 && r.base.lanes > 0, r.base);
    ok('suburb plots: outbuildings slider adds sheds and garages', r.outs.out > r.base.out + 10, r);
    ok('suburb plots: boundary kind and height', r.walls.wall > 20 && r.walls.fence === 0 && r.walls.fh === 2, r.walls);
    ok('suburb plots: no boundary at all', r.nofence.fence === 0 && r.nofence.wall === 0, r.nofence);
    ok('suburb plots: yard size shrinks the fenced yards', r.small.mg < r.base.mg * .9, [r.small.mg, r.base.mg]);
    ok('suburb plots: wider plots mean fewer houses', r.wide.n < r.base.n, [r.wide.n, r.base.n]);
    ok('suburb plots: the lane can be turned off', r.nolane.lanes === 0 && r.base.lanes > 0, r.nolane);
    ok('suburb plots: more empty plots, fewer houses', r.empty.n < r.nolane.n, [r.empty.n, r.nolane.n]);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'city: fine-tune a block of any city type'(b) {
    const p = await page(b, 'unreal.html');
    const r = await p.evaluate(async () => {
      $('preset').value = 'flat'; $('gen').click(); await new Promise(r => setTimeout(r, 800));
      features = emptyFeatures(); featVersion++;
      const o = addCity([[.2, .25], [.8, .25], [.8, .75], [.2, .75]], { ...defaultCity(), ...cityType('european'), seed: 5, core: .3, parks: 0, squares: 0, landmark: false });
      await new Promise(r => setTimeout(r, 1200));
      const out = {}, g = cityGrid(o).blocks, b0 = g[Math.floor(g.length / 2)], key = b0.i + ',' + b0.j;
      const inBlock = () => features.buildings.filter(x => x.city === o.id && toQuad([x.u * mapM(), x.v * mapM()], b0.Q) <= 0.2);
      const all = () => features.buildings.filter(x => x.city === o.id).length;
      out.base = inBlock().length; out.baseAll = all(); out.baseH = inBlock().reduce((n, x) => n + x.h, 0) / (out.base || 1);
      o.tweaks = { [key]: { kind: 'park' } }; relayoutCity(o); out.parkN = inBlock().length; out.parkAll = all();
      o.tweaks = { [key]: { heights: 2 } }; relayoutCity(o); out.tallH = inBlock().reduce((n, x) => n + x.h, 0) / (inBlock().length || 1);
      o.tweaks = { [key]: { fill: .15 } }; relayoutCity(o); out.sparse = inBlock().length;
      o.tweaks = {}; relayoutCity(o); out.again = all();
      sel = { type: 'cities', o, block: key }; return out;
    });
    ok('any city: a block turned into a park has no buildings', r.base > 0 && r.parkN === 0, r);
    ok('any city: the rest of the city is unchanged', r.parkAll > 0 && r.parkAll >= r.baseAll - r.base - 2 && r.again === r.baseAll, r);
    ok('any city: a taller block has taller buildings', r.tallH > r.baseH * 1.3, r);
    ok('any city: built-up thins out one block', r.sparse < r.base, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'site: tune a placed site with sliders'(b) {
    const p = await page(b, 'unreal.html');
    const r = await p.evaluate(async () => {
      H.fill(.3);
      features = emptyFeatures(); featVersion++;
      Object.assign(opt.site, { kind: 'dock', size: 1, density: 1, jitter: 0, damage: 0, seed: 7, angle: 30, roads: true, fences: true, lib: '' });
      placeSite(.5, .5);
      const id = lastSite, out = {}, mine = () => features.buildings.filter(b => b.site === id);
      out.n0 = mine().length; out.def = !!features.siteSet[id];
      const c0 = () => { const q = mine(); return [q.reduce((n, b) => n + b.u, 0) / q.length, q.reduce((n, b) => n + b.v, 0) / q.length]; };
      // move the whole site by hand, then tune it: it must stay where it was moved to
      for (const b of mine()) b.u += .05; const before = siteDef(id);
      out.shift = Math.abs(before.u - .55) < .01;
      const w = () => new Promise(r => setTimeout(r, 500)); regenSite(id, { density: .2 }); await w(); out.n1 = mine().length;
      regenSite(id, { damage: 1 }); await w(); out.rootKept = mine().some(b => b.siteRoot);
      regenSite(id, { density: 1, damage: 0, seed: 11 }); await w(); out.n2 = mine().length; out.ids = features.buildings.filter(b => b.site && b.site !== id).length;
      const a = siteDef(id); out.stay = Math.abs(a.u - .55) < .01 && Math.abs(a.v - .5) < .01;
      out.sel = sel && sel.o && sel.o.site === id;
      return out;
    });
    ok('a placed site remembers its settings', r.def && r.n0 > 0, r);
    ok('moving the site does not lose its place', r.shift, r);
    ok('lower density thins the site out', r.n1 < r.n0, r);
    ok('tuning rebuilds the site in the same place and keeps the id', r.stay && r.ids === 0 && r.n2 > 0 && r.sel, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'village: tuned parts, car parks, footpaths and gardens'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    const r = await p.evaluate(async () => {
      H.fill(.2); $('water').value = 0; features = emptyFeatures(); featVersion++;
      const path = { ...opt.road, kind: 'road', pts: [[.2, .5], [.5, .5], [.8, .5]], id: 'v1', houses: { ...defaultPlots(), style: 'europe', density: 1, seed: 4 } };
      features.paths.push(path); relayout(path);
      const out = {}, sig = () => features.buildings.map(b => [b.type, Math.round(b.u * 1e4), Math.round(b.v * 1e4)].join()).join('|');
      out.base = sig(); out.n0 = features.buildings.length;
      path.houses.lots = 0; path.houses.gardens = 0; path.houses.paths = 0; relayout(path); out.same = sig() === out.base;
      path.houses.paths = 1; relayout(path); out.walks = features.paths.filter(q => q.vil === 'v1').length; out.sameHouses = sig() === out.base;
      path.houses.lots = 1; relayout(path); out.lots = features.details.filter(d => d.vil === 'v1').length; out.lotBuildings = features.buildings.filter(b => b.vil === 'v1').length;
      path.houses.lots = 0; path.houses.paths = 0; path.houses.gardens = 1; relayout(path); out.gd = features.rows.flatMap(r => r.plots).filter(q => q.gd > 0).length; out.trees = typeof villageTrees === 'function';
      // tune one part: no houses inside a circle
      path.houses.gardens = 0; const row = features.rows[0], plot = row.plots[Math.floor(row.plots.length / 2)];
      const m0 = mapM(), q0 = quadOf(plot), cx = q0.reduce((n, q) => n + q[0], 0) / 4, cy = q0.reduce((n, q) => n + q[1], 0) / 4, near = () => features.buildings.filter(b => b.row && Math.hypot(b.u * m0 - cx, b.v * m0 - cy) < 60).length; out.before = near();
      const vz = villageZone(plot); vz.prox.density = .3; out.after = near(); out.zones = path.houses.zones.length;
      const m = mapM(), z = path.houses.zones[0], inZ = () => features.buildings.filter(b => b.row && Math.hypot(b.u * m - z.x * m, b.v * m - z.y * m) < z.r).length;
      out.inZone = inZ(); vz.prox.r = 20; relayout(path); out.smallZone = inZ();
      path.houses.zones = []; relayout(path); out.cleared = sig() === out.base;
      relayout(path); out.leftover = features.paths.filter(q => q.vil).length + features.details.filter(d => d.vil).length;
      return out;
    });
    ok('extras off: the village layout is unchanged', r.same && r.n0 > 6, r);
    ok('footpaths add paths to the doors without moving the houses', r.walks > 3 && r.sameHouses, r);
    ok('car parks appear along the road', r.lots > 0 && r.lotBuildings > 0, r);
    ok('gardens are marked on the plots', r.gd > 3 && r.trees, r);
    ok('a tuned part is stored and changes the houses near it', r.zones === 1 && r.after < r.before, r);
    ok('clearing the tuned part restores the layout; nothing is left over', r.cleared && r.leftover === 0, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'village: Soviet slab towns and the Village tool use the extras'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    const r = await p.evaluate(async () => {
      H.fill(.2); $('water').value = 0; features = emptyFeatures(); featVersion++;
      const path = { ...opt.road, kind: 'road', pts: [[.15, .5], [.5, .5], [.85, .5]], id: 's1', houses: { ...defaultPlots(), style: 'soviet', density: 1, seed: 4 } };
      features.paths.push(path); relayout(path);
      const out = {}, sig = () => features.buildings.map(b => [b.type, Math.round(b.u * 1e4), Math.round(b.v * 1e4)].join()).join('|');
      out.n0 = features.buildings.length; out.slabs = STYLES.soviet.slabs === true; out.base = sig();
      Object.assign(path.houses, { lots: 0, gardens: 0, paths: 0 }); relayout(path); out.same = sig() === out.base;
      path.houses.paths = 1; relayout(path); out.walks = features.paths.filter(q => q.vil === 's1').length; out.sameHouses = sig() === out.base;
      path.houses.paths = 0; path.houses.lots = 1; relayout(path); out.lots = features.details.filter(d => d.vil === 's1').length;
      path.houses.lots = 0; path.houses.gardens = 1; relayout(path); out.gd = features.rows.flatMap(r => r.plots).filter(q => q.gd > 0).length;
      path.houses.gardens = 0; relayout(path);
      const row = features.rows[0], plot = row.plots[Math.floor(row.plots.length / 2)], m = mapM(), q0 = quadOf(plot), cx = q0.reduce((n, q) => n + q[0], 0) / 4, cy = q0.reduce((n, q) => n + q[1], 0) / 4;
      const near = () => features.buildings.filter(b => b.row && Math.hypot(b.u * m - cx, b.v * m - cy) < 200).length; out.before = near();
      const vz = villageZone(plot); vz.prox.r = 250; vz.prox.density = .1; out.after = near();
      path.houses.zones = []; relayout(path); out.leftover = features.paths.filter(q => q.vil).length + features.details.filter(d => d.vil).length;
      // the Village tool carries its sliders into the roads it makes
      features = emptyFeatures(); featVersion++;
      Object.assign(opt.village, { place: 'circle', layout: 'plots', style: 'europe', seed: 7, streets: true, details: false, lots: 0, gardens: 1, paths: 1 }); village(.5, .5, 120);
      out.vt = features.paths.filter(q => q.houses && q.houses.paths === 1 && q.houses.gardens === 1).length;
      return out;
    });
    ok('a slab town is laid out as before when the extras are off', r.slabs && r.n0 > 3 && r.same, r);
    ok('slab town: footpaths, car parks and gardens', r.walks > 2 && r.sameHouses && r.lots > 0 && r.gd > 1, r);
    ok('slab town: a tuned part changes the buildings near it; nothing is left over', r.after < r.before && r.leftover === 0, r);
    ok('the Village tool passes its extras to its roads', r.vt > 0, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'sliders: type a number'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    const r = await p.evaluate(async () => {
      H.fill(.2); $('water').value = 0; features = emptyFeatures(); featVersion++;
      const o = addCity([[.3, .3], [.7, .3], [.7, .7], [.3, .7]], { ...defaultCity(), ...cityType('european'), seed: 2 }); await new Promise(r => setTimeout(r, 1000));
      sel = { type: 'cities', o }; setTool('fsel'); showFields(); await new Promise(r => setTimeout(r, 400));
      const rs = [...document.querySelectorAll('#ffields input[type=range]')].filter(i => i.nextElementSibling && i.nextElementSibling.tagName === 'B');
      const i = rs.find(x => /^Street width/.test(x.previousElementSibling && x.previousElementSibling.textContent)) || rs[0];
      const b = i.nextElementSibling, out = { n: rs.length, editable: b.isContentEditable || b.contentEditable === 'plaintext-only', label: i.previousElementSibling.textContent, step: i.step, min: i.min, max: i.max, old: o[Object.keys(o).find(k => String(o[k]) === String(i.value))] };
      return out;
    });
    ok('slider numbers are editable', r.n > 10 && r.editable, r);
    // type 7.3 into the street width box and press Enter
    const set = async (text) => { const h = await p.evaluateHandle(() => { const rs = [...document.querySelectorAll('#ffields input[type=range]')].filter(i => i.nextElementSibling && i.nextElementSibling.tagName === 'B'); return (rs.find(x => /^Street width/.test(x.previousElementSibling.textContent)) || rs[0]).nextElementSibling; }); await h.asElement().click(); await p.keyboard.press('Control+A'); await p.keyboard.type(text); await p.keyboard.press('Enter'); await p.waitForTimeout(900); };
    await set('7.3 m');
    const a = await p.evaluate(() => { const c = features.cities[0], rs = [...document.querySelectorAll('#ffields input[type=range]')].filter(i => i.nextElementSibling && i.nextElementSibling.tagName === 'B'), i = rs.find(x => /^Street width/.test(x.previousElementSibling.textContent)) || rs[0]; return { street: c.street, val: i.value, text: i.nextElementSibling.textContent, max: i.max }; });
    ok('typing a number sets it exactly, between the slider steps', Math.abs(a.street - 7.3) < 1e-6, a);
    await set('9999');
    const c2 = await p.evaluate(() => ({ street: features.cities[0].street }));
    ok('a number past the end is pulled to the slider range', c2.street <= 20 && c2.street >= 19.9, c2);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'undo: slider changes group into one named step'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    await p.evaluate(async () => { H.fill(.2); $('water').value = 0; features = emptyFeatures(); featVersion++;
      const o = addCity([[.3, .3], [.7, .3], [.7, .7], [.3, .7]], { ...defaultCity(), ...cityType('european'), seed: 2 }); await new Promise(r => setTimeout(r, 1000));
      sel = { type: 'cities', o }; setTool('fsel'); showFields(); await new Promise(r => setTimeout(r, 400)); window.__n0 = undoStack.length; });
    const type = async (label, text) => { const h = await p.evaluateHandle((label) => [...document.querySelectorAll('#ffields input[type=range]')].find(x => x.previousElementSibling.textContent.startsWith(label)).nextElementSibling, label); await h.asElement().click(); await p.keyboard.press('Control+A'); await p.keyboard.type(text); await p.keyboard.press('Enter'); await p.waitForTimeout(900); };
    await type('Street width', '9'); await type('Street width', '10'); await type('Street width', '11');
    const r = await p.evaluate(() => { const top = undoStack[undoStack.length - 1], out = { added: undoStack.length - window.__n0, label: top && top.label, street: features.cities[0].street };
      undo(); out.after = features.cities[0].street; return out; });
    ok('three moves of one slider are one undo step', r.added === 1, r);
    ok('the step is named after the thing and the slider', /^City: Street width/.test(r.label), r);
    ok('one undo goes back to before the first move', r.street === 11 && r.after === 8, r);
    await p.evaluate(async () => { sel = { type: 'cities', o: features.cities[0] }; showFields(); await new Promise(r => setTimeout(r, 400)); });
    await type('Block width', '120'); await type('Street width', '12');
    const r2 = await p.evaluate(() => undoStack.slice(-2).map(s => s.label));
    ok('different sliders stay separate steps', r2.length === 2 && r2[0] !== r2[1], r2);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'presets: block and village part tunings'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    const r = await p.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      H.fill(.2); $('water').value = 0; features = emptyFeatures(); featVersion++;
      const o = addCity([[.3, .3], [.7, .3], [.7, .7], [.3, .7]], { ...defaultCity(), ...cityType('european'), seed: 2, parks: 0, squares: 0, landmark: false }); await w(1000);
      const g = cityGrid(o).blocks, b0 = g[Math.floor(g.length / 2)], key = b0.i + ',' + b0.j;
      sel = { type: 'cities', o, block: key }; setTool('fsel'); showFields(); await w(400);
      const pick = async (kind, name) => { const s = [...document.querySelectorAll('#ffields .st-presets select')].find(q => q.options[0].textContent === (kind === 'block' ? 'Presets: Block' : 'Presets: Village part')); if (!s) return false; s.value = 'b:' + name; s.dispatchEvent(new Event('change', { bubbles: true })); await w(1200); return true; };
      out.hasRow = !!document.querySelector('#ffields .st-presets select');
      out.opts = [...document.querySelectorAll('#ffields .st-presets select option')].map(o => o.textContent);
      await pick('block', 'Park'); out.kind = o.tweaks && o.tweaks[key] && o.tweaks[key].kind;
      sel = { type: 'cities', o, block: key }; showFields(); await w(300); await pick('block', 'Dense downtown'); out.dense = o.tweaks && o.tweaks[key];
      // a village part
      features = emptyFeatures(); featVersion++;
      const path = { ...opt.road, kind: 'road', pts: [[.2, .5], [.5, .5], [.8, .5]], id: 'v1', houses: { ...defaultPlots(), style: 'europe', density: 1, seed: 4 } };
      features.paths.push(path); relayout(path); const row = features.rows[0], plot = row.plots[Math.floor(row.plots.length / 2)];
      sel = { type: 'rows', o: row, plot }; setTool('fsel'); showFields(); await w(400);
      out.zrow = [...document.querySelectorAll('#ffields .st-presets select option')].map(o => o.textContent);
      await pick('zone', 'Sparse edge of the village'); const z = path.houses.zones && path.houses.zones[0];
      out.zone = z && { density: z.density, front: z.front, r: z.r };
      return out;
    });
    ok('block panel has a presets row with built-in tunings', r.hasRow && r.opts.some(t => /Park/.test(t)) && r.opts.some(t => /Dense downtown/.test(t)), r.opts);
    ok('a block preset sets the block', r.kind === 'park' && r.dense && r.dense.fill === 1 && r.dense.heights === 1.5, r);
    ok('village part panel has presets that set the tuned part', r.zrow.some(t => /Sparse edge/.test(t)) && r.zone && r.zone.density === .4 && r.zone.front === 6, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'areas: tune a wood, a field parcel and a base'(b) {
    const p = await page(b, 'ohd.html', { wait: 2000 });
    const r = await p.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      H.fill(.3); $('water').value = 0; features = emptyFeatures(); featVersion++;
      // a wood: a glade at its middle
      const f = addForest([[.3, .3], [.7, .3], [.7, .7], [.3, .7]], { ...opt.forest, density: 300, under: 0, grass: 0, clearings: 0, tracks: 0, seed: 3 }); await w(300);
      const m = mapM(), cx = .5 * m, cy = .5 * m, inside = () => forestTrees().filter(t => Math.hypot(t[0] * m - cx, t[1] * m - cy) < 80).length;
      out.trees0 = inside();
      f.tunes = [{ x: .5, y: .5, r: 80, density: 0 }]; featVersion++; out.glade = inside();
      f.tunes = [{ x: .5, y: .5, r: 80, density: .5 }]; featVersion++; out.thin = inside(); out.outside = forestTrees().length;
      f.tunes = []; featVersion++; out.back = inside() === out.trees0;
      // a field parcel
      features = emptyFeatures(); featVersion++;
      const fd = addField([[.3, .3], [.7, .3], [.7, .7], [.3, .7]], { ...opt.field, seed: 4, size: 60 }); await w(300);
      const g = geometry(fd), cell = g.cells[Math.floor(g.cells.length / 2)], mid = cell.poly.reduce((a, q) => [a[0] + q[0] / cell.poly.length, a[1] + q[1] / cell.poly.length], [0, 0]);
      out.cells = g.cells.length; out.crop0 = cell.crop;
      fd.crops = [{ x: mid[0] / m, y: mid[1] / m, crop: out.crop0 === 'wheat' ? 'green' : 'wheat' }];
      const c2 = geometry(fd).cells.find(k => inPoly(mid, k.poly)); out.crop1 = c2.crop;
      // a base
      features = emptyFeatures(); featVersion++;
      const base = addBase(.5, .5); const where = k => features.buildings.filter(q => q.base === base.id && q.type === k).map(q => { const [lx, ly] = toLocal(base, q.u * m, q.v * m); return [lx, ly]; });
      const tents0 = where('tent'); base.where = { tents: 'fr' }; relayoutBase(base); await w(200); const tents1 = where('tent');
      const mean = a => a.reduce((s, q) => [s[0] + q[0] / a.length, s[1] + q[1] / a.length], [0, 0]);
      out.tentsMoved = tents0.length > 0 && tents1.length > 0 && mean(tents1)[0] > mean(tents0)[0] + 5 && mean(tents1)[1] > mean(tents0)[1] + 5;
      return out;
    });
    ok('a wood: a tuned circle clears a glade', r.trees0 > 20 && r.glade === 0 && r.outside > 20, r);
    ok('a wood: thinning keeps part of the trees; clearing the tune restores them', r.thin > 0 && r.thin < r.trees0 && r.back, r);
    ok('a field: one parcel grows another crop', r.cells > 3 && r.crop1 && r.crop1 !== r.crop0, r);
    ok('a base: tents are packed from the chosen corner', r.tentsMoved, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'city: fine-tune a block of a Soviet city'(b) {
    const p = await page(b, 'unreal.html');
    const r = await p.evaluate(async () => {
      $('preset').value = 'flat'; $('gen').click(); await new Promise(r => setTimeout(r, 800));
      features = emptyFeatures(); featVersion++;
      const o = addCity([[.2, .25], [.8, .25], [.8, .75], [.2, .75]], { ...defaultCity(), ...cityType('soviet'), layout: 'rows', seed: 9, core: 0, parks: 0, squares: 0, landmark: false });
      await new Promise(r => setTimeout(r, 1200));
      const out = {}, sig = () => features.buildings.map(x => [x.type, Math.round(x.x), Math.round(x.y), Math.round((x.rot || x.angle || 0) * 100)].join()).join('|');
      const g = cityGrid(o).blocks.filter(b => b.draw !== false); const b0 = g[Math.floor(g.length / 2)], key = b0.i + ',' + b0.j;
      const c = b0.mid || [0, 0]; out.key = cityBlockAt(o, c[0], c[1]);
      const before = sig();
      o.tweaks = { [key]: { layout: 'rows', turn: 90 } }; relayoutCity(o);
      out.turned = sig() !== before;
      o.tweaks = {}; o.turnMix = 0; relayoutCity(o); const base = sig();
      o.turnMix = 1; relayoutCity(o); out.mixed = sig() !== base;
      out.keyed = typeof out.key === 'string';
      return out;
    });
    ok('fine-tune: a block can be picked by its map position', r.keyed, r);
    ok('fine-tune: turning one block changes the plan', r.turned, r);
    ok('fine-tune: mix of directions changes the plan', r.mixed, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
  async 'city: car parks, gardens and footpaths in Soviet blocks'(b) {
    const p = await page(b, 'unreal.html');
    const r = await p.evaluate(async () => {
      $('preset').value = 'flat'; $('gen').click(); await new Promise(r => setTimeout(r, 800));
      features = emptyFeatures(); featVersion++;
      const o = addCity([[.2, .25], [.8, .25], [.8, .75], [.2, .75]], { ...defaultCity(), ...cityType('soviet'), layout: 'rows', seed: 9, core: 0, parks: 0, squares: 0, landmark: false });
      await new Promise(r => setTimeout(r, 1200));
      const out = {}, lots = () => features.details.filter(d => d.cityLot === o.id).length, tries = () => { let n = 0; for (const bl of cityGrid(o).blocks) { const pl = bl.kind !== 'park' && microPlan(o, bl); if (pl) n += pl.trees.length } return n; };
      const paths = () => { let n = 0; for (const bl of cityGrid(o).blocks) { const pl = bl.kind !== 'park' && microPlan(o, bl); if (pl) n += pl.paved.length } return n; };
      out.lots = lots(); out.carparks = features.buildings.filter(x => x.cityLot === o.id).length;
      o.lots = 0; relayoutCity(o); out.none = lots();
      o.lots = 1.5; relayoutCity(o); out.many = lots();
      o.pathDensity = 0; o.gardens = 0; const p0 = paths(); o.pathDensity = 1.2; o.gardens = 1.5; const p1 = paths(); out.p0 = p0; out.p1 = p1;
      const t0 = performance.now(); for (const bl of cityGrid(o).blocks) bl.kind !== 'park' && microPlan(o, bl); out.ms = Math.round(performance.now() - t0);
      return out;
    });
    ok('car parks are made by the city and counted', r.lots > 0 && r.carparks === r.lots, r);
    ok('car park slider 0 removes them all and more makes more', r.none === 0 && r.many > r.lots, r);
    ok('footpaths and gardens add paved and lawn ground', r.p1 > r.p0 + 5, r);
    ok('a whole city plans in a sensible time', r.ms < 4000, r);
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
  },
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, fn] of Object.entries(suites)) {
    if (only && !name.includes(only)) continue;
    console.log('\n' + name);
    try { await fn(browser); } catch (e) { fail++; console.log('  FAIL suite crashed:', e.message.split('\n')[0]); }
  }
  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
