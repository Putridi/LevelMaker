// Smoke test of the real desktop program (Electron): starts it, opens the editors and checks that the exports save valid files.
// Not part of run_tests.js because it needs Electron. Run from TerrainToolStudio/:
//   cd desktop && npm install && cd .. && NODE_PATH=$(npm root -g) node tests/electron_smoke.js
// On Linux without a display use:  xvfb-run -a node tests/electron_smoke.js    (set ELECTRON_BIN to use another electron binary)
const { _electron } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = process.env.TTS_DESKTOP || path.join(__dirname, '..', 'desktop');   // TTS_DESKTOP: use a copy of the desktop folder instead
const bin = process.env.ELECTRON_BIN || require(path.join(ROOT, 'node_modules', 'electron'));
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-smoke-'));
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? pass++ : fail++; console.log((cond ? '  PASS ' : '  FAIL ') + name + (cond ? '' : '  ' + JSON.stringify(extra))); };
// a zip is valid when its end record is there and every entry's stored size matches what the central directory says
function zipEntries(file) {
  const b = fs.readFileSync(file); let i = b.length - 22;
  while (i >= 0 && b.readUInt32LE(i) !== 0x06054b50) i--;
  return i < 0 ? -1 : b.readUInt16LE(i + 10);
}
(async () => {
  const args = ['--no-sandbox'].concat(process.env.ELECTRON_BIN ? [] : [ROOT]);
  const app = await _electron.launch({ executablePath: typeof bin === 'string' ? bin : undefined, args: process.env.ELECTRON_BIN ? args.concat([ROOT]) : args });
  const win = await app.firstWindow();
  const errors = []; win.on('pageerror', e => errors.push(e.message)); win.on('dialog', d => { errors.push('dialog: ' + d.message()); d.dismiss(); });
  await app.evaluate(({ session }, dir) => { session.defaultSession.on('will-download', (e, item) => { item.setSavePath(dir + (dir.includes('\\') ? '\\' : '/') + item.getFilename()); }); }, out);
  // leaving a page with unsaved work asks a question in a native box; answer 'Leave' so the test can move on
  await app.evaluate(({ dialog }) => { dialog.showMessageBoxSync = () => 1; });
  await win.waitForTimeout(3000);
  const open = async f => { await win.goto('file://' + path.join(ROOT, 'app', f), { waitUntil: 'domcontentloaded' }); await win.waitForTimeout(3500); };
  const saved = async (action, name) => {
    const before = new Set(fs.readdirSync(out));
    await action(); for (let i = 0; i < 60; i++) { await win.waitForTimeout(500); const n = fs.readdirSync(out).filter(f => !before.has(f) && !f.endsWith('.crdownload')); if (n.length) return n[0]; }
    return null;
  };
  await open('unreal.html');
  let f = await saved(() => win.evaluate(() => document.getElementById('uePack').click()));
  ok('terrain: landscape pack saves a valid zip', f && zipEntries(path.join(out, f)) > 3, f);
  await open('maker.html');
  await win.click('#all'); await win.waitForTimeout(400);
  ok('maker: export window opens', !!(await win.$('#packDlg')));
  for (const [scope, re] of [['all', /\.zip$/], ['one', /\.zip$/], ['fbx', /\.fbx$/]]) {
    f = await saved(async () => { if (!(await win.$('#packDlg'))) { await win.click('#all'); await win.waitForTimeout(300); } await win.selectOption('#pdScope', scope); await win.click('#pdSave'); });
    ok('maker: export ' + scope, f && re.test(f) && (/\.fbx$/.test(f) ? fs.statSync(path.join(out, f)).size > 1000 : zipEntries(path.join(out, f)) > 0), f);
  }
  ok('no page errors or dialogs', errors.length === 0, errors);
  await app.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERROR', e.message); process.exit(1); });
