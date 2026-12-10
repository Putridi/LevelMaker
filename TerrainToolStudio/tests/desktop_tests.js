// Tests the real desktop program (Electron), not just the pages: the studioDesk bridge, menus, saving to the export folder,
// recent files, opening a file from the system, a second launch, crash reload, window placement, and closing with unsaved work.
// First: cd desktop && npm install   (and python build.py). Then from TerrainToolStudio:
//   Windows / Mac:  node tests/desktop_tests.js
//   Linux (no screen): xvfb-run -a node tests/desktop_tests.js
// It uses a fresh settings folder in the temp folder, so your own settings and recent files are not touched.
const { _electron } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const DESK = path.resolve(__dirname, '../desktop');
const ELECTRON = require(path.join(DESK, 'node_modules', 'electron'));
const ud = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-ud-'));
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-out-'));
fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ pluginAsked: true }));
fs.writeFileSync(path.join(ud, 'window.json'), JSON.stringify({ x: 9000, y: 9000, width: 1200, height: 800 }));
const fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 20000) { const t = Date.now(); while (Date.now() - t < ms) { try { const v = await f(); if (v) return v; } catch (e) {} await wait(150); } return null; }

const CLOSE_TEST = String.raw`// Loads the real desktop main.js with the dialogs answered by the test, then checks closing with unsaved work.
const { app, dialog, BrowserWindow } = require('electron');
let asked = 0, answer = 0; const log = [];
dialog.showMessageBoxSync = () => { asked++; return answer; };
dialog.showMessageBox = async () => ({ response: 1 });
require(process.env.TTS_MAIN);
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 20000) { const t = Date.now(); while (Date.now() - t < ms) { try { const v = await f(); if (v) return v; } catch (e) {} await wait(150); } return null; }
const ok = (c, m) => log.push((c ? 'ok   ' : 'FAIL ') + m);
app.on('will-quit', () => { console.log(log.join('\n')); console.log(log.some(l => l.startsWith('FAIL')) ? 'CLOSE TEST FAILED' : 'CLOSE TEST PASSED'); });
app.whenReady().then(async () => {
  const win = await until(() => BrowserWindow.getAllWindows()[0]);
  const wc = win.webContents, js = c => wc.executeJavaScript(c);
  await until(() => js('!!window.studioHost'));
  await js('studioHost.openTab("er2.html"); 1');
  const er = () => wc.mainFrame.framesInSubtree.find(f => f.name.startsWith('studio-tab-er2'));
  ok(await until(() => er() && er().executeJavaScript('typeof unsaved !== "undefined" && !!document.querySelector("canvas")')), 'er2 tab loaded');
  await wait(1500);
  for (const type of ['mouseDown', 'mouseUp']) wc.sendInputEvent({ type, x: 700, y: 400, button: 'left', clickCount: 1 });
  await wait(300);
  await er().executeJavaScript('unsaved = true; 1');
  win.close(); await wait(1500);
  ok(BrowserWindow.getAllWindows().length === 1 && asked === 1, 'unsaved work: asked (' + asked + ') and Stay kept the window');
  answer = 1; win.close(); await wait(3000);
  ok(false, 'Leave should have closed the window and quit');
  app.exit(1);
});
`;

(async () => {
  const app = await _electron.launch({ executablePath: ELECTRON, args: [DESK, '--user-data-dir=' + ud, '--no-sandbox'], cwd: DESK });
  const errors = [];
  app.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const page = await app.firstWindow();
  page.on('pageerror', e => errors.push('pageerror ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.waitForLoadState('load');
  ok(await app.evaluate(({ app }) => app.getPath('userData')) === ud, 'separate settings folder used');
  ok(await until(() => page.evaluate(() => !!window.studioHost)), 'start screen loaded');
  const bounds = await app.evaluate(({ BrowserWindow, screen }) => ({ b: BrowserWindow.getAllWindows()[0].getBounds(), d: screen.getPrimaryDisplay().workArea }));
  ok(bounds.b.width === 1200 && bounds.b.x < bounds.d.x + bounds.d.width && bounds.b.y < bounds.d.y + bounds.d.height, 'window saved on a missing screen opens on this one: ' + JSON.stringify(bounds));
  fs.rmSync(path.join(ud, 'window.json'));
  const desk = await page.evaluate(() => window.studioDesk && { v: studioDesk.version, p: studioDesk.platform, keys: Object.keys(studioDesk).length });
  ok(desk && desk.v === '1.1.0' && desk.p === 'linux', 'studioDesk bridge in the main page: ' + JSON.stringify(desk));
  ok(await page.evaluate(() => typeof require === 'undefined' && typeof process === 'undefined'), 'no Node in the page');

  // a tool tab gets the bridge too
  await page.evaluate(() => { studioHost.openTab('maker.html') });
  const frameOf = key => page.frames().find(f => f.name().startsWith('studio-tab-' + key));
  const mk = await until(() => frameOf('maker'));
  ok(!!mk, 'maker tab opened');
  ok(await until(() => mk.evaluate(() => !!(window.studioDesk && window.Studio && document.querySelector('#vtb')))), 'maker has studioDesk and loaded');
  await wait(1500);

  // menus send commands to the page
  const click = label => app.evaluate(({ Menu }, label) => {
    const find = items => { for (const it of items) { if (it.label === label) return it; if (it.submenu) { const f = find(it.submenu.items); if (f) return f; } } };
    const it = find(Menu.getApplicationMenu().items); if (!it) return false; it.click(); return true;
  }, label);
  ok(await click('Preferences...') || await click('Preferences'), 'Preferences menu item exists');
  ok(await until(() => mk.evaluate(() => !!document.querySelector('.st-modal'))), 'Preferences opened in the maker tab from the menu');
  await mk.evaluate(() => document.querySelector('.st-modal .st-x, .st-modal [data-close]') ? document.querySelector('.st-modal .st-x, .st-modal [data-close]').click() : document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  await mk.evaluate(() => { const m = document.querySelector('.st-modal'); if (m) m.remove(); });
  ok(await click('Start screen'), 'Start screen menu item exists');
  ok(await until(() => page.evaluate(() => !document.getElementById('home').hidden)), 'Start screen shown from the menu');
  // one menu bar: the native one is hidden (the tools draw their own), but its menu is still installed for the shortcuts
  ok(await app.evaluate(({ BrowserWindow }) => !BrowserWindow.getAllWindows()[0].isMenuBarVisible()), 'the native File / Edit / View bar is hidden');
  ok(await app.evaluate(({ Menu }) => !!Menu.getApplicationMenu() && Menu.getApplicationMenu().items.some(i => i.label === 'File')), 'the native menu is still installed (its shortcuts keep working)');
  const bar = await mk.evaluate(() => [...document.querySelectorAll('.st-menubar button, #menubar button, .menubar button')].map(b => b.textContent.trim()));
  ok(bar.includes('Install') && bar.indexOf('Install') < bar.indexOf('Help'), 'the menu bar has an Install menu before Help: ' + bar.join(' | '));
  // the menu bar sits above the tabs, in the host, and its items come from the tab in front
  await page.evaluate(() => { studioHost.show(studioHost.tabs.find(t => t.key === 'maker')) });
  ok(await until(() => page.evaluate(() => { const b = [...document.querySelectorAll('#mbar button')].map(x => x.textContent); return b.includes('File') && b.includes('Install') && b.includes('Help') })), 'menu titles are drawn above the tabs');
  ok(await page.evaluate(() => document.getElementById('mbar').getBoundingClientRect().bottom <= document.getElementById('bar').getBoundingClientRect().top + 1), 'the menu bar is above the tab strip');
  await page.evaluate(() => [...document.querySelectorAll('#mbar button')].find(x => x.textContent === 'Install').click());
  ok(await until(() => page.evaluate(() => /Uninstall plugins/.test((document.getElementById('mdrop') || {}).textContent || ''))), 'opening Install above the tabs lists its items');
  await page.evaluate(() => document.getElementById('mdrop').querySelector('button').dispatchEvent(new Event('pointerdown')));
  await page.keyboard.press('Escape');
  ok(await until(() => page.evaluate(() => !document.getElementById('mdrop'))), 'Escape closes the menu');
  const dm = await mk.evaluate(() => Studio.desktopMenu().filter(Boolean).map(x => x[0]));
  ok(dm.some(l => /About/.test(l)) && dm.some(l => /Uninstall plugins/.test(l)) && dm.some(l => /native Unreal plugin/.test(l)), 'the in-page Help menu carries the desktop items: ' + dm.join(' | '));
  await page.evaluate(() => { studioHost.show(studioHost.tabs.find(t => t.key === 'maker')) });
  await wait(300);

  // export straight to a chosen folder
  await page.evaluate(o => studioDesk.setSettings({ exportDir: o, exportAsk: false, updates: true }), out);
  const s1 = await page.evaluate(() => studioDesk.saveFile({ name: 'pack.zip', data: new Uint8Array([1, 2, 3]).buffer, export: true }));
  const s2 = await page.evaluate(() => studioDesk.saveFile({ name: 'pack.zip', data: new Uint8Array([4]).buffer, export: true }));
  ok(s1 && s1.path === path.join(out, 'pack.zip') && fs.readFileSync(s1.path).length === 3, 'export written to the export folder: ' + (s1 && s1.path));
  ok(s2 && /pack \(2\)\.zip$/.test(s2.path), 'second export does not overwrite: ' + (s2 && s2.name));

  // save the project with Ctrl+S (the save dialog is answered by the test)
  const proj = path.join(out, 'test house.ttsproj');
  await app.evaluate(({ dialog }, f) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: f }); }, proj);
  await mk.evaluate(() => document.querySelector('#vp, canvas') && document.querySelector('#vp, canvas').focus && document.body.focus());
  await mk.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', code: 'KeyS', ctrlKey: true, bubbles: true })));
  ok(await until(() => fs.existsSync(proj)), 'Ctrl+S saved the project through the desktop dialog');
  const st = await until(() => { const v = JSON.parse(fs.readFileSync(path.join(ud, 'settings.json'), 'utf8')); return (v.recent || [])[0] === proj && v; }) || JSON.parse(fs.readFileSync(path.join(ud, 'settings.json'), 'utf8'));
  console.log('  recent:', st.recent);
  ok((st.recent || [])[0] === proj, 'saved project is first in the recent list');
  ok(await app.evaluate(({ Menu }, f) => { const file = Menu.getApplicationMenu().items.find(i => i.label === 'File'); const rec = file.submenu.items.find(i => /recent/i.test(i.label)); return !!(rec && rec.submenu && rec.submenu.items.some(i => i.label.includes(f))); }, path.basename(proj)), 'File > Open recent lists it');
  ok(await until(() => page.evaluate(n => JSON.stringify(localStorage).includes(n), 'test house')), 'start screen recent list has it');
  // a second Ctrl+S saves to the same file without asking
  await app.evaluate(({ dialog }) => { dialog.showSaveDialog = async () => { global.__asked = true; return { canceled: true }; }; });
  const before = fs.statSync(proj).mtimeMs; await wait(50);
  await mk.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', code: 'KeyS', ctrlKey: true, bubbles: true })));
  await until(() => fs.statSync(proj).mtimeMs !== before, 5000);
  ok(fs.statSync(proj).mtimeMs !== before && !(await app.evaluate(() => !!global.__asked)), 'second Ctrl+S saves again to the same file without a dialog');

  // opening a project file from the system (double-click / Open with)
  await page.evaluate(async () => { const t = studioHost.tabs.find(t => t.key === 'maker'); t.dirty = false; await studioHost.closeTab(t); });
  ok(await until(() => !frameOf('maker')), 'maker tab closed');
  await app.evaluate(({ app }, f) => app.emit('open-file', { preventDefault() {} }, f), proj);
  const mk2 = await until(() => frameOf('maker'));
  ok(!!mk2 && await until(() => mk2.evaluate(f => sessionStorage.getItem('studioMakerPath') === f && !!document.querySelector('#vtb'), proj)), 'open-file opened the project in a maker tab');
  await wait(1500);

  // zoom and taskbar progress
  await page.evaluate(() => studioDesk.setZoom(1.25));
  ok(Math.abs(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.getZoomFactor()) - 1.25) < .01, 'zoom applied');
  await page.evaluate(() => studioDesk.setZoom(1));
  await page.evaluate(() => { studioDesk.progress(.5); studioDesk.progress(-1); });
  const up = await page.evaluate(() => studioDesk.checkUpdates(true));
  ok(up && /installed program/.test(up.text), 'update check from source explains itself: ' + (up && up.text));
  const info = await page.evaluate(() => studioDesk.pluginInfo());
  ok(info && info.python === true, 'plugin files found: ' + JSON.stringify(info));
  ok(await page.evaluate(() => studioDesk.readFile('/etc/passwd')) === null, 'readFile refuses other files');

  // a crashed page reloads the program
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.forcefullyCrashRenderer());
  await wait(2500);
  const js = code => app.evaluate(({ BrowserWindow }, code) => BrowserWindow.getAllWindows()[0].webContents.executeJavaScript(code), code);
  ok(await until(() => js('!!window.studioHost')), 'program came back after a page crash');
  console.log('  tabs after crash:', await js('JSON.stringify(studioHost.tabs.map(t => t.key))'), 'restore banner:', await js('!!document.querySelector("#restore").children.length'));
  // a second launch with a file hands the file to the running program and quits
  await js('(async()=>{const t=studioHost.tabs.find(t=>t.key==="maker");if(t){t.dirty=false;await studioHost.closeTab(t)}})()');
  const { spawnSync } = require('child_process');
  const t0 = Date.now();
  const r2 = spawnSync(ELECTRON, [DESK, '--user-data-dir=' + ud, '--no-sandbox', proj], { timeout: 20000, env: process.env });
  ok(r2.status === 0 && Date.now() - t0 < 15000, 'second launch quit by itself (' + (Date.now() - t0) + ' ms, status ' + r2.status + ')');
  ok(await until(() => js('!!studioHost.tabs.find(t=>t.key==="maker")')), 'file from the second launch opened in the running program');
  ok(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length) === 1, 'still one window');

  console.log('page errors:', errors.filter(e => !/Autofill|GPU|gpu|GLES|WebGL/.test(e)).slice(0, 10));
  await app.close().catch(() => {});
  ok(await until(() => fs.existsSync(path.join(ud, 'window.json')), 5000), 'window size and place saved on close');
  console.log('  saved:', fs.existsSync(path.join(ud, 'window.json')) && fs.readFileSync(path.join(ud, 'window.json'), 'utf8'));

  // closing with unsaved work: run without the test driver attached (it would answer the question itself)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-close-')), ud2 = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-ud-'));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'close-test', version: '0.0.0', main: 'main.js' }));
  fs.writeFileSync(path.join(dir, 'main.js'), CLOSE_TEST);
  fs.writeFileSync(path.join(ud2, 'settings.json'), JSON.stringify({ pluginAsked: true }));
  const r3 = require('child_process').spawnSync(ELECTRON, [dir, '--user-data-dir=' + ud2, '--no-sandbox'], { timeout: 60000, env: { ...process.env, TTS_MAIN: path.join(DESK, 'main.js') }, encoding: 'utf8' });
  for (const l of String(r3.stdout).split('\n').filter(l => /^(ok|FAIL) /.test(l))) ok(l.startsWith('ok'), l.slice(5));
  ok(/CLOSE TEST PASSED/.test(r3.stdout), 'close test finished');
  console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASSED');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(2); });
