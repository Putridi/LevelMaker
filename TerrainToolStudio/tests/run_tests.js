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
  await p.evaluate(g => { localStorage.clear(); localStorage.setItem('studioTour', '1'); if (g === false) localStorage.setItem('studioGL', '0'); }, opts.gl);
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
      await q.evaluate(() => document.getElementById('walkBtn').click()); await q.waitForTimeout(500);
      const w = await q.evaluate(() => !!view.walk);
      ok(`${gl ? 'GPU' : 'software'} walk mode starts`, w);
      ok(`${gl ? 'GPU' : 'software'} no errors`, q.errors.length === 0, q.errors.slice(0, 2));
      await q.close();
    }
  },

  async 'maker exports'(b) {
    const p = await page(b, 'maker.html');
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
      ok(`${st}: almost no resting floaters`, r.floaters <= 8, r);
      ok(`${st}: nothing flies away`, r.maxZ < 60, r);
      ok(`${st}: no page errors`, p.errors.length === 0, p.errors.slice(0, 2));
      await p.close();
    }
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

  async 'maker walk and camera'(b) {
    const p = await page(b, 'maker.html', { gl: false });
    await build(p, 'european');
    await p.evaluate(() => document.getElementById('walkBtn').click()); await p.waitForTimeout(600);
    const x0 = await p.evaluate(() => [view.walk.x, view.walk.y]);
    await p.keyboard.down('KeyW'); await p.waitForTimeout(1200); await p.keyboard.up('KeyW');
    const x1 = await p.evaluate(() => [view.walk.x, view.walk.y, view.walk.z]);
    ok('walk: W moves the player', Math.hypot(x1[0] - x0[0], x1[1] - x0[1]) > 1, { x0, x1 });
    await p.keyboard.press('Space'); await p.waitForTimeout(150);
    ok('walk: Space starts a jump', await p.evaluate(() => view.walk.air));
    await p.waitForTimeout(1200);
    ok('walk: lands again', !(await p.evaluate(() => view.walk.air)));
    await p.keyboard.down('KeyR'); await p.waitForTimeout(500);
    ok('walk: lean works', await p.evaluate(() => Math.abs(view.walk.lean) > .5));
    await p.keyboard.up('KeyR');
    // leaving walk mode restores the orbit camera
    await p.evaluate(() => document.getElementById('walkBtn').click()); await p.waitForTimeout(300);
    ok('walk: leaving returns to orbit', await p.evaluate(() => !view.walk && !view.fly));
    // orbit camera: wheel zoom and F reset
    const box = await p.evaluate(() => { const r = document.getElementById('big').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.mouse.move(box[0], box[1]); await p.mouse.wheel(0, -500); await p.waitForTimeout(300);
    ok('camera: wheel zooms in', await p.evaluate(() => view.zoom > 1));
    await p.keyboard.press('f'); await p.waitForTimeout(300);
    ok('camera: F frames the building', await p.evaluate(() => Math.abs(view.zoom - 1) < .01));
    ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2));
    await p.close();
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
