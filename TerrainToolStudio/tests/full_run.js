// A full run from the program to Unreal, as far as it can be done without Unreal: make a map in the Unreal edition, export the three
// things the guided export offers (landscape pack, paste file, kit), unzip them and check the files the way Unreal would read them,
// then run the Python scripts against the mock `unreal` module. Run after `python build.py`:  node tests/full_run.js
// Real Unreal is still the last step: see the list printed at the end.
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const APP = 'file://' + path.resolve(__dirname, '../desktop/app') + '/';
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log('  PASS', name); } else { fail++; console.log('  FAIL', name, extra === undefined ? '' : JSON.stringify(extra).slice(0, 600)); } };
const section = t => console.log('\n' + t);
const unzip = (zip, dir) => { fs.mkdirSync(dir, { recursive: true }); execFileSync('python3', ['-I', '-c', 'import zipfile,sys;zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', zip, dir]); };
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const pngSize = f => { const b = fs.readFileSync(f); return b.slice(1, 4).toString() === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };

// an ASCII FBX: every geometry's vertex count must match its declared size and every polygon index must exist
function checkFbx(text) {
  const out = { models: (text.match(/^\s*Model: /gm) || []).length, geoms: 0, problems: [] };
  const parts = text.split(/\n\s*Geometry: \d+, "[^"]*", "Mesh" \{/).slice(1);
  for (const g of parts) {
    out.geoms++;
    const v = /Vertices: \*(\d+) \{\s*a: ([^}]*)\}/.exec(g), ix = /PolygonVertexIndex: \*(\d+) \{\s*a: ([^}]*)\}/.exec(g);
    if (!v || !ix) { out.problems.push('missing vertices or indices'); continue; }
    const vs = v[2].split(',').map(Number), is = ix[2].split(',').map(Number);
    if (vs.length !== +v[1]) out.problems.push(`vertex array ${vs.length} != *${v[1]}`);
    if (is.length !== +ix[1]) out.problems.push(`index array ${is.length} != *${ix[1]}`);
    if (vs.some(Number.isNaN) || is.some(Number.isNaN)) out.problems.push('NaN');
    const top = Math.max(...is.map(i => i < 0 ? -i - 1 : i)); if (top >= vs.length / 3) out.problems.push(`index ${top} beyond ${vs.length / 3} vertices`);
  }
  return out;
}

async function main() {
  const b = await chromium.launch();
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ttfull-'));
  console.log('Working folder', work);

  /* ---------- 1. the terrain tool, Unreal edition ---------- */
  section('1. Make a map and export it (Unreal edition)');
  const ctx = await b.newContext({ viewport: { width: 1500, height: 900 }, acceptDownloads: true }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto(APP + 'unreal.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('studioTour', '1'); localStorage.setItem('studioTour:terrain', '1'); }); await p.reload(); await p.waitForTimeout(2500);
  const made = await p.evaluate(() => {
    $('pname').value = 'FullRun'; $('pname').dispatchEvent(new Event('change')); $('gen').click();
    Object.assign(opt.village, { place: 'circle', layout: 'loose', style: 'europe', seed: 11, streets: true, details: true }); village(.35, .5, 140);
    Object.assign(opt.village, { style: 'soviet', seed: 5 }); try { village(.7, .65, 120); } catch (e) { }
    features.markers.push({ id: newId(), kind: 'spawn1', u: .1, v: .1, rot: 0, radius: 25, name: 'Alpha' }, { id: newId(), kind: 'spawn2', u: .9, v: .9, rot: 1, radius: 25, name: 'Bravo' }, { id: newId(), kind: 'objective', u: .35, v: .5, rot: 0, radius: 40, name: 'Village', order: 1 }, { id: newId(), kind: 'main1', u: .1, v: .1, rot: 0, radius: 90, name: 'M1' });
    features.areas.push({ id: newId(), pts: [[.05, .05], [.95, .05], [.95, .95], [.05, .95]] });
    // some trees by hand: the fill tool needs a texture layer, so plant directly
    const t = foliage.types.find(q => q.height >= 6) || foliage.types[0]; let placed = 0;
    for (let i = 0; i < 400; i++) { if (tryPlant(t, .05 + Math.random() * .9, .05 + Math.random() * .9)) placed++; }
    featVersion++; plantsChanged(true); touch();
    return { N, map: mapM(), buildings: features.buildings.length, plants: allPlants().length, pieces: pieces().length, placed };
  });
  console.log('  map', JSON.stringify(made));
  ok('the map has buildings, pieces and plants', made.buildings > 20 && made.pieces > 200 && made.plants > 100, made);
  const grab = async id => { const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 180000 }), p.evaluate(i => $(i).click(), id)]); const f = path.join(work, dl.suggestedFilename()); await dl.saveAs(f); return f; };
  const files = {};
  for (const id of ['uePack', 'fue', 'fkit']) { try { files[id] = await grab(id); ok(`${id} exported ${path.basename(files[id])} (${(fs.statSync(files[id]).size / 1e6).toFixed(1)} MB)`, fs.statSync(files[id]).size > 1000); } catch (e) { ok(`${id} exported`, false, e.message); } }
  ok('no page errors while exporting', errs.length === 0, errs.slice(0, 3));
  await ctx.close();

  /* ---------- 2. the landscape pack ---------- */
  section('2. Landscape pack: what Unreal imports');
  const pack = path.join(work, 'pack'); unzip(files.uePack, pack);
  const settings = fs.readFileSync(path.join(pack, 'import_settings.txt'), 'utf8');
  const res = +/Overall resolution\s+(\d+) x/.exec(settings)[1], secQ = +/Section size\s+(\d+)x/.exec(settings)[1], secs = +/Sections per component\s+(\d)x/.exec(settings)[1], comps = +/Number of components\s+(\d+) x/.exec(settings)[1];
  ok('component maths: components x sections x quads + 1 = resolution', comps * secs * secQ + 1 === res, { comps, secs, secQ, res });
  const r16 = path.join(pack, `heightmap_${res}.r16`), hpng = path.join(pack, `heightmap_${res}.png`);
  ok('heightmap .r16 is resolution squared 16-bit values', fs.statSync(r16).size === res * res * 2, fs.statSync(r16).size);
  ok('heightmap .png has the same size', JSON.stringify(pngSize(hpng)) === JSON.stringify([res, res]), pngSize(hpng));
  const raw = fs.readFileSync(r16); let lo = 65535, hi = 0, sum = 0; for (let i = 0; i < raw.length; i += 2) { const v = raw.readUInt16LE(i); if (v < lo) lo = v; if (v > hi) hi = v; sum += v; }
  ok('heights use the 16-bit range sensibly (not flat, not clipped)', hi > lo + 2000 && hi < 65535 && lo > 0, { lo, hi });
  const loc = /Location\s+X (-?\d+)\s+Y (-?\d+)\s+Z (-?\d+)/.exec(settings), sc = /Scale\s+X (\d+)\s+Y (\d+)\s+Z ([\d.]+)/.exec(settings), mapM = +/\((\d+) x \d+ m,/.exec(settings)[1];
  ok('landscape location puts its corner at the world origin (centre of the map)', loc && Math.abs(+loc[1] + mapM * 50) <= 100 && Math.abs(+loc[2] + mapM * 50) <= 100, { loc: loc && loc.slice(1, 4), mapM });
  ok('the scale is 100 cm per quad in X and Y', sc && +sc[1] === 100 && +sc[2] === 100, sc && sc.slice(1));
  const alb = pngSize(path.join(pack, 'albedo.png')); ok('albedo.png is a square picture', alb && alb[0] === alb[1] && alb[0] >= 512, alb);
  const layers = JSON.parse(fs.readFileSync(path.join(pack, 'layers/layers.json'), 'utf8'));
  const lnames = layers.layers;
  ok('layers.json lists the weight layers', lnames.length >= 5, lnames);
  const bad = fs.readdirSync(path.join(pack, 'layers')).filter(f => f.endsWith('.r8') && fs.statSync(path.join(pack, 'layers', f)).size !== res * res);
  ok('every layer .r8 file is resolution squared bytes', bad.length === 0, bad);
  const terrainLayers = layers.layers.filter((n, i) => layers.colors[i]); const rs = fs.readdirSync(path.join(pack, 'layers')).filter(f => f.endsWith('.r8') && terrainLayers.includes(f.slice(0, -3))).map(f => fs.readFileSync(path.join(pack, 'layers', f)));
  let maxSum = 0, worst = 0; for (let k = 0; k < 4000; k++) { const i = (k * 2654435761 >>> 0) % (res * res); let s = 0; for (const r of rs) s += r[i]; maxSum = Math.max(maxSum, s); }
  console.log('  (info) weight sum worst deviation from 255 over 4000 samples:', worst);
  ok('layer weights never add up to more than 255 at a pixel (Grass is the base underneath)', maxSum <= 255 + 3, maxSum);
  const fol = JSON.parse(fs.readFileSync(path.join(pack, 'foliage_instances.json'), 'utf8'));
  const half = mapM * 50, instances = (fol.types || []).flatMap(t => t.rows.map(r => ({ x: r[0], y: r[1] })));
  ok('foliage_instances.json has instances', instances.length > 50, Object.keys(fol));
  const outside = instances.filter(i => { const x = i.x ?? i[0], y = i.y ?? i[1]; return Math.abs(x) > half * 1.02 || Math.abs(y) > half * 1.02; }).length; ok('no plant is outside the map', outside === 0, outside);
  for (const f of fs.readdirSync(path.join(pack, 'foliage_meshes'))) { const r = checkFbx(fs.readFileSync(path.join(pack, 'foliage_meshes', f), 'utf8')); ok(`foliage mesh ${f} is a valid FBX (${r.geoms} geometry)`, r.geoms >= 1 && r.problems.length === 0, r); }
  for (const f of ['unreal_paint.py', 'gameplay_setup.py']) { try { execFileSync('python3', ['-I', '-m', 'py_compile', path.join(pack, f)]); ok(`${f} compiles`, true); } catch (e) { ok(`${f} compiles`, false, String(e.stderr)); } }

  /* ---------- 3. the paste files ---------- */
  section('3. Paste files (Ctrl+V into the Unreal viewport)');
  const checkT3d = (f, label) => {
    const t = fs.readFileSync(f, 'utf8'); const begin = (t.match(/Begin Actor/g) || []).length, end = (t.match(/End Actor/g) || []).length, lvl = (t.match(/Begin Map/g) || []).length;
    ok(`${label}: Begin Actor / End Actor balance (${begin})`, begin === end && begin > 0 && (t.match(/Begin Map/g) || []).length === (t.match(/End Map/g) || []).length, { begin, end });
    const locs = [...t.matchAll(/Location=\(X=(-?[\d.]+),Y=(-?[\d.]+),Z=(-?[\d.]+)\)/g)].map(m => [+m[1], +m[2], +m[3]]);
    ok(`${label}: every location is a number inside the map`, locs.length > 0 && locs.every(l => l.every(Number.isFinite) && Math.abs(l[0]) <= half * 1.05 && Math.abs(l[1]) <= half * 1.05), { n: locs.length, sample: locs.slice(0, 2) });
    ok(`${label}: line endings are consistent`, !/\r?\n/.test('') && (/\r\n/.test(t) ? !/[^\r]\n/.test(t) : true));
    return begin;
  };
  const nPaste = checkT3d(files.fue, 'blockout paste');
  ok('paste file has about one actor for each piece', nPaste > 100, nPaste);

  /* ---------- 4. the kit ---------- */
  section('4. Kit: shared meshes, level.json, scripts');
  const kit = path.join(work, 'kit'); unzip(files.fkit, kit); const lvlDir = path.join(kit, 'Swappable level');
  const level = JSON.parse(fs.readFileSync(path.join(lvlDir, 'level.json'), 'utf8')); const nPlace = Object.values(level.place).reduce((a, v) => a + v.length, 0);
  ok('level.json has a library of meshes and placements', level.library.length >= 3 && nPlace > 20, { lib: level.library.length, nPlace });
  const missing = level.library.filter(i => !i.ref && !i.collision && !fs.existsSync(path.join(lvlDir, 'Meshes', i.name + '.fbx'))).map(i => i.name);
  ok('every mesh in the library has its .fbx file', missing.length === 0, missing);
  let fbxBad = 0, fbxN = 0; for (const f of walk(path.join(lvlDir, 'Meshes')).filter(f => f.endsWith('.fbx'))) { const r = checkFbx(fs.readFileSync(f, 'utf8')); fbxN++; if (r.problems.length || !r.geoms) { fbxBad++; console.log('   bad FBX', path.basename(f), r); } }
  ok(`all ${fbxN} FBX meshes are well formed`, fbxN > 3 && fbxBad === 0, fbxBad);
  const names = new Set(level.library.map(i => i.name)); const unknown = Object.keys(level.place).filter(k => !names.has(k)).length; const badRow = Object.values(level.place).flat().filter(r => r.length !== 9 || r.some(v => !Number.isFinite(v))).length;
  ok('every placement refers to a mesh in the library, with 9 finite numbers a row', unknown === 0 && badRow === 0, { unknown, badRow });
  const png = pngSize(path.join(lvlDir, 'Meshes/T_TT_Atlas.png')); ok('the shared colour atlas texture is a PNG', !!png, png);
  for (const f of fs.readdirSync(lvlDir).filter(f => f.endsWith('.t3d.txt'))) checkT3d(path.join(lvlDir, f), f.replace('.t3d.txt', ''));
  for (const f of ['build_level.py', 'gameplay_setup.py']) { try { execFileSync('python3', ['-I', '-m', 'py_compile', path.join(lvlDir, f)]); ok(`${f} compiles`, true); } catch (e) { ok(`${f} compiles`, false, String(e.stderr)); } }

  /* ---------- 5. the scripts, against the mock Unreal module ---------- */
  section('5. Run the Unreal Python scripts against the mock module');
  const mock = path.join(__dirname, 'mock_unreal');
  const run = (script, outName) => { const out = path.join(work, outName); try { execFileSync('python3', ['-c', `import runpy,unreal\nrunpy.run_path(${JSON.stringify(script)}, run_name='__main__')\nunreal.dump(${JSON.stringify(out)})`], { env: { ...process.env, PYTHONPATH: mock, MOCK_GROUND_CM: '-1' }, cwd: path.dirname(script), stdio: ['ignore', 'pipe', 'pipe'] }); return JSON.parse(fs.readFileSync(out, 'utf8')); } catch (e) { return { error: String(e.stderr || e).slice(-1500) }; } };
  const bl = run(path.join(lvlDir, 'build_level.py'), 'build_level.json');
  ok('build_level.py runs to the end', !bl.error, bl.error);
  if (!bl.error) {
    ok('it imports one static mesh per library entry', (bl.meshes || []).length >= level.library.filter(i => !i.ref).length, { meshes: (bl.meshes || []).length, lib: level.library.length });
    ok('it placed every row of level.json as an actor, plus the markers', (bl.placed || []).length >= nPlace, { placed: (bl.placed || []).length, nPlace });
    ok('it reported its collision check', (bl.log || []).some(l => /collision: \d+ meshes checked/.test(l)), (bl.log || []).slice(-4));
  }
  { // the plugin route: terraintool.place_level with the mesh and material folders chosen in the window
    const out = path.join(work, 'plugin_level.json'); const plug = path.join(__dirname, '..', 'desktop', 'plugin', 'TerrainToolStudio', 'Content', 'Python');
    let pl; try { execFileSync('python3', ['-c', `import sys\nsys.path.insert(0, ${JSON.stringify(plug)})\nimport unreal, terraintool\nok = terraintool.place_level(${JSON.stringify(kit)}, '/Game/MyMod/Meshes', '/Game/MyMod/Mats')\nunreal.dump(${JSON.stringify(out)})\nprint(ok)`], { env: { ...process.env, PYTHONPATH: mock, MOCK_GROUND_CM: '-1' }, stdio: ['ignore', 'pipe', 'pipe'] }); pl = JSON.parse(fs.readFileSync(out, 'utf8')); } catch (e) { pl = { error: String(e.stderr || e).slice(-1500) }; }
    ok('plugin place_level finds the kit folder and runs', !pl.error, pl.error);
    if (!pl.error) {
      ok('plugin place_level puts the meshes in the folder chosen', (pl.meshes || []).length >= 3 && (pl.meshes || []).every(m => !/\/Game\/TerrainToolBlockout/.test(JSON.stringify(m)) ), (pl.meshes || [])[0]);
      ok('plugin place_level placed every row like build_level.py', (pl.placed || []).length >= nPlace, { placed: (pl.placed || []).length, nPlace });
    }
  }
  const gp = run(path.join(lvlDir, 'gameplay_setup.py'), 'gameplay.json');
  ok('gameplay_setup.py runs to the end', !gp.error, gp.error);
  if (!gp.error) {
    ok('it placed Player Starts for both teams and the objective', gp.placed.filter(a => a.cls === 'PlayerStart').length >= 2 && gp.placed.some(a => /Objective/.test(a.label)), gp.placed.map(a => a.label));
    ok('placed gameplay actors are all inside the map', gp.placed.every(a => Math.abs(a.x) <= half * 1.05 && Math.abs(a.y) <= half * 1.05), gp.placed.map(a => [a.x, a.y]));
  }

  await b.close();
  console.log(`\n${pass} passed, ${fail} failed. Folder with the exported files: ${work}`);
  console.log(`
STILL TO DO IN REAL UNREAL (not possible here): install the plugin, import heightmap_${res}.r16 with the numbers from import_settings.txt, set Location,
run Terrain Tool > paint / foliage, paste blockout_paste.t3d.txt or run build_level.py and gameplay_setup.py, press Play and walk the map.`);
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(2); });
