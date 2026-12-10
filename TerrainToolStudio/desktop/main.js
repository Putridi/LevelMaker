// Terrain Tool Studio as a desktop program: one window, no browser toolbars, saves and opens through the system's own dialogs.
const { app, BrowserWindow, Menu, dialog, shell, ipcMain, screen } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const stateFile = path.join(app.getPath('userData'), 'window.json');
const loadState = () => { try { return JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch (e) { return {}; } };

// ----- uninstall: take the Unreal plugins out of the engines and projects they were put in -----
// The installer's uninstall step runs this program once with --remove-plugins (see build/installer.nsh), before the program's own files go.
const PLUGIN_NAMES = ['TerrainToolStudio', 'TerrainToolStudioNative'];
const settingsPath = path.join(app.getPath('userData'), 'settings.json');
function readSettingsFile() { try { return JSON.parse(fs.readFileSync(settingsPath, 'utf8')); } catch (e) { return {}; } }
// only ever deletes a folder that is named like our plugin AND holds our .uplugin file
function removeOnePlugin(dir) {
  try {
    const name = path.basename(dir);
    if (!PLUGIN_NAMES.includes(name) || !fs.existsSync(path.join(dir, name + '.uplugin'))) return null;
    fs.rmSync(dir, { recursive: true, force: true });
    return !fs.existsSync(dir);
  } catch (e) { return false; }
}
function removeAllPlugins() {
  const st = readSettingsFile(), list = new Set(st.pluginInstalls || []);
  // places the plugins go when installed from the menu or the build script, in case the list was lost
  const roots = [];
  if (st.engineDir) roots.push(path.join(st.engineDir, 'Engine', 'Plugins', 'Marketplace'), path.join(st.engineDir, 'Engine', 'Plugins'));
  if (st.projectFile) roots.push(path.join(path.dirname(st.projectFile), 'Plugins'));
  if (st.pluginDir) roots.push(st.pluginDir, path.join(st.pluginDir, 'Plugins'), path.join(st.pluginDir, 'Engine', 'Plugins', 'Marketplace'));
  for (const r of roots) for (const n of PLUGIN_NAMES) list.add(path.join(r, n));
  const removed = [], failed = [];
  for (const d of list) { const r = removeOnePlugin(d); if (r === true) removed.push(d); else if (r === false) failed.push(d); }
  try { fs.writeFileSync(settingsPath, JSON.stringify({ ...st, pluginInstalls: failed })); } catch (e) {}
  return { removed, failed };
}
if (process.argv.includes('--remove-plugins')) {
  const r = removeAllPlugins();
  try { fs.writeFileSync(path.join(app.getPath('temp'), 'terrain-tool-studio-uninstall.log'), JSON.stringify(r, null, 1)); } catch (e) {}
  app.exit(0);
}

// a second copy started with a file hands it to the running one (see 'second-instance') and stops
const primary = app.requestSingleInstanceLock();
if (!primary) app.quit();
// use the graphics card (Direct3D 11 on Windows) even on drivers Chromium is cautious about
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');

// ----- Unreal plugin: copy the bundled plugin folder into an engine, SDK or project of the user's choice -----
const settingsFile = path.join(app.getPath('userData'), 'settings.json');
const loadSettings = () => { try { return JSON.parse(fs.readFileSync(settingsFile, 'utf8')); } catch (e) { return {}; } };
// written to a temporary file and renamed, so a crash or power cut never leaves a half-written settings file
const writeSafe = (file, text) => { const tmp = file + '.tmp'; fs.writeFileSync(tmp, text); fs.renameSync(tmp, file); };
const saveSettings = o => { try { writeSafe(settingsFile, JSON.stringify({ ...loadSettings(), ...o })); } catch (e) {} };
const pluginSource = () => [path.join(process.resourcesPath || '', 'plugin', 'TerrainToolStudio'), path.join(__dirname, 'plugin', 'TerrainToolStudio')].find(p => fs.existsSync(p));
// the chosen folder can be a project (has a .uproject), an engine or SDK root (has Engine/Plugins), or a Plugins folder itself
function pluginTarget(dir) {
  const has = (d, test) => { try { return fs.readdirSync(d).some(test); } catch (e) { return false; } };
  if (path.basename(dir).toLowerCase() === 'plugins') return dir;
  if (has(dir, f => f.toLowerCase().endsWith('.uproject'))) return path.join(dir, 'Plugins');
  if (fs.existsSync(path.join(dir, 'Engine', 'Plugins'))) return path.join(dir, 'Engine', 'Plugins', 'Marketplace');
  if (path.basename(dir).toLowerCase() === 'engine' && fs.existsSync(path.join(dir, 'Plugins'))) return path.join(dir, 'Plugins', 'Marketplace');
  if (fs.existsSync(path.join(dir, 'Plugins'))) return path.join(dir, 'Plugins');
  return null;
}
// every place a plugin was put, so uninstalling the program can take them out again
function recordPlugin(dir) { const l = new Set(loadSettings().pluginInstalls || []); l.add(dir); saveSettings({ pluginInstalls: [...l] }); }
async function installPlugin() {
  const src = pluginSource();
  if (!src) return dialog.showMessageBox(win, { type: 'error', message: 'The Unreal plugin files were not found in this install.' });
  const last = loadSettings().pluginDir;
  const pick = await dialog.showOpenDialog(win, {
    title: 'Where should the Unreal plugin go? Choose your SDK or engine folder, a project folder, or its Plugins folder',
    properties: ['openDirectory', 'createDirectory'], defaultPath: last || undefined
  });
  if (pick.canceled || !pick.filePaths[0]) return;
  let target = pluginTarget(pick.filePaths[0]);
  if (!target) {
    const ok = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Create Plugins folder', 'Cancel'], defaultId: 0, cancelId: 1, title: 'No Plugins folder found',
      message: 'That folder has no Plugins folder, no .uproject file and no Engine/Plugins folder.', detail: 'Create a Plugins folder in it and put the plugin there?\n' + pick.filePaths[0] });
    if (ok !== 0) return;
    target = path.join(pick.filePaths[0], 'Plugins');
  }
  // inside an engine (Engine/Plugins/...) the plugin is for every project on it: mark it installed and on by default
  const inEngine = /[\\/]engine[\\/]plugins([\\/]|$)/i.test(target);
  const engPlugins = inEngine ? target.replace(/([\\/]engine[\\/]plugins).*$/i, '$1') : '';
  if (inEngine && [engPlugins, path.join(engPlugins, 'Marketplace')].some(d => fs.existsSync(path.join(d, 'TerrainToolStudioNative', 'TerrainToolStudioNative.uplugin')))) {
    const r = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Keep the native plugin', 'Install the Python plugin as well'], defaultId: 0, cancelId: 0, title: 'Already installed',
      message: 'This engine already has the native Terrain Tool Studio plugin, which includes the Python commands.',
      detail: 'Installing the Python-only plugin as well would add the Tools menu entries twice. Use Unreal > Install native Unreal plugin... to update the native one.' });
    if (r === 0) return;
  }
  try {
    const dest = path.join(target, 'TerrainToolStudio');
    fs.mkdirSync(target, { recursive: true });
    fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(src, dest, { recursive: true });
    if (inEngine) {
      const up = path.join(dest, 'TerrainToolStudio.uplugin');
      const j = JSON.parse(fs.readFileSync(up, 'utf8'));
      j.EnabledByDefault = true; j.Installed = true;
      fs.writeFileSync(up, JSON.stringify(j, null, '\t'));
    }
    saveSettings({ pluginDir: pick.filePaths[0], pluginAsked: true });
    recordPlugin(dest);
    dialog.showMessageBox(win, { type: 'info', title: 'Unreal plugin installed', message: 'Plugin copied to ' + dest,
      detail: (inEngine ? 'It is in the engine, so every project on this engine gets it. ' : '') + 'Restart the Unreal editor. In Edit > Plugins make sure Python Editor Script Plugin and Terrain Tool Studio are ticked (restart again if asked). Then look under Tools for the Terrain Tool Studio entries. If nothing appears, open Window > Output Log and search for "Terrain Tool Studio".' });
  } catch (e) {
    dialog.showMessageBox(win, { type: 'error', title: 'Could not install', message: String(e.message || e), detail: 'You may need to run this program as administrator for folders under Program Files.' });
  }
}
// copies the Python plugin into a Plugins folder (engine folders mark it installed and on by default); returns where it went
function copyPythonPlugin(target) {
  const src = pluginSource();
  if (!src) throw new Error('The Unreal plugin files were not found in this install.');
  const inEngine = /[\\/]engine[\\/]plugins([\\/]|$)/i.test(target);
  const dest = path.join(target, 'TerrainToolStudio');
  fs.mkdirSync(target, { recursive: true });
  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(src, dest, { recursive: true });
  if (inEngine) {
    const up = path.join(dest, 'TerrainToolStudio.uplugin');
    const j = JSON.parse(fs.readFileSync(up, 'utf8'));
    j.EnabledByDefault = true; j.Installed = true;
    fs.writeFileSync(up, JSON.stringify(j, null, '\t'));
  }
  recordPlugin(dest);
  return dest;
}
// both plugins in one go: the Python one is copied at once, the native (C++) one is built in a console window (Windows)
async function installBoth() {
  const st = loadSettings();
  const isEngine = d => d && fs.existsSync(path.join(d, 'Engine', 'Build', 'BatchFiles', 'RunUAT.bat'));
  let engine = st.engineDir;
  if (!isEngine(engine)) {
    const e = await dialog.showOpenDialog(win, { title: 'Choose your Unreal Engine folder (the one that contains the Engine folder)', properties: ['openDirectory'], defaultPath: engine || undefined });
    if (e.canceled || !e.filePaths[0]) return;
    engine = e.filePaths[0];
    if (!isEngine(engine)) return dialog.showMessageBox(win, { type: 'error', message: 'That is not an engine folder.', detail: 'It must contain Engine\\Build\\BatchFiles\\RunUAT.bat. For a launcher install this is for example C:\\Program Files\\Epic Games\\UE_5.4' });
  }
  const where = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Into the engine (all projects)', 'Into one project...', 'Cancel'], defaultId: 0, cancelId: 2, title: 'Install both Unreal plugins',
    message: 'Install the Python and the native (C++) plugin?',
    detail: 'The Python plugin is copied now. The native plugin is built for ' + path.basename(engine) + ' in a console window (a few minutes, needs Visual Studio; close Unreal first).\n\nInto the engine: every project on it gets both. Into one project: only that project.' });
  if (where === 2) return;
  let project = '';
  if (where === 1) {
    const pr = await dialog.showOpenDialog(win, { title: 'Choose your Unreal project (the .uproject file)', properties: ['openFile'], filters: [{ name: 'Unreal project', extensions: ['uproject'] }], defaultPath: st.projectFile || undefined });
    if (pr.canceled || !pr.filePaths[0]) return;
    project = pr.filePaths[0];
  }
  saveSettings(project ? { engineDir: engine, projectFile: project, pluginAsked: true } : { engineDir: engine, pluginAsked: true });
  const lines = [];
  try {
    const dest = copyPythonPlugin(project ? path.join(path.dirname(project), 'Plugins') : path.join(engine, 'Engine', 'Plugins', 'Marketplace'));
    lines.push('Python plugin copied to ' + dest);
  } catch (e) { lines.push('Python plugin NOT installed: ' + String(e.message || e) + ' (folders under Program Files may need the program run as administrator)'); }
  const nsrc = process.platform === 'win32' && nativeSource();
  if (nsrc) { buildNative(nsrc, engine, project); lines.push('Native plugin: the build window is open; it says INSTALLED when it is done.'); }
  else lines.push(process.platform === 'win32' ? 'Native plugin NOT built: its files were not found in this install.' : 'Native plugin: built on Windows only.');
  saveSettings({ pluginVersion: app.getVersion() });
  dialog.showMessageBox(win, { type: 'info', title: 'Unreal plugins', message: 'Installing both Unreal plugins', detail: lines.join('\n') + '\n\nRestart the Unreal editor afterwards. If the Tools menu shows the entries twice, remove the Python-only copy from Edit > Plugins.' });
}
// first start: offer both plugins. Later versions of the program refresh the Python copies on their own and offer the native rebuild.
function askPluginOnce() {
  const st = loadSettings();
  if (!st.pluginAsked) {
    saveSettings({ pluginAsked: true });
    const r = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Install both...', 'Not now'], defaultId: 0, cancelId: 1, title: 'Unreal plugins',
      message: 'Install the Unreal plugins (Python and native)?', detail: 'They add the Terrain Tool button and Tools menu commands in the Unreal editor: paint your landscape from an export and import its meshes. You can do this later from the Install menu.' });
    if (r === 0) installBoth();
    return;
  }
  if (st.pluginVersion && st.pluginVersion !== app.getVersion() && (st.pluginInstalls || []).length) {
    let n = 0;
    for (const d of st.pluginInstalls) {
      if (path.basename(d) !== 'TerrainToolStudio' || !fs.existsSync(d)) continue;
      try { copyPythonPlugin(path.dirname(d)); n++; } catch (e) {}
    }
    saveSettings({ pluginVersion: app.getVersion() });
    const nat = process.platform === 'win32' && nativeSource() && (st.pluginInstalls || []).some(d => path.basename(d) === 'TerrainToolStudioNative');
    if (nat && st.engineDir) {
      const r = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Rebuild the native plugin', 'Later'], defaultId: 0, cancelId: 1, title: 'New version',
        message: 'The program was updated' + (n ? ' and the Python plugin was refreshed.' : '.'), detail: 'Rebuild the native Unreal plugin too, so Unreal gets the latest fixes? (A console window shows the progress. Close Unreal first.)' });
      if (r === 0) {
        const proj = st.projectFile && st.pluginInstalls.some(d => path.basename(d) === 'TerrainToolStudioNative' && !/[\\/]engine[\\/]/i.test(d)) ? st.projectFile : '';
        buildNative(nativeSource(), st.engineDir, proj);
      }
    }
  }
}

// ----- native Unreal plugin: build it for the user's engine and install it into their project in one go (Windows) -----
const nativeSource = () => [path.join(process.resourcesPath || '', 'plugin_native', 'TerrainToolStudioNative'), path.join(__dirname, 'plugin_native', 'TerrainToolStudioNative')].find(p => fs.existsSync(path.join(p, 'BUILD_NATIVE.bat')));
async function installNative() {
  if (process.platform !== 'win32') return dialog.showMessageBox(win, { type: 'info', message: 'The native Unreal plugin is built on Windows only.', detail: 'Use the Python plugin (Studio > Install Unreal plugin...) on other systems.' });
  const src = nativeSource();
  if (!src) return dialog.showMessageBox(win, { type: 'error', message: 'The native plugin files were not found in this install.' });
  const st = loadSettings();
  const isEngine = d => d && fs.existsSync(path.join(d, 'Engine', 'Build', 'BatchFiles', 'RunUAT.bat'));
  let engine = st.engineDir;
  if (!isEngine(engine)) {
    const e = await dialog.showOpenDialog(win, { title: 'Choose your Unreal Engine folder (the one that contains the Engine folder)', properties: ['openDirectory'], defaultPath: engine || undefined });
    if (e.canceled || !e.filePaths[0]) return;
    engine = e.filePaths[0];
    if (!isEngine(engine)) return dialog.showMessageBox(win, { type: 'error', message: 'That is not an engine folder.', detail: 'It must contain Engine\\Build\\BatchFiles\\RunUAT.bat. For a launcher install this is for example C:\\Program Files\\Epic Games\\UE_5.4' });
  }
  // the engine (every project on it) or one project
  const where = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Into the engine (all projects)', 'Into one project...', 'Cancel'], defaultId: 0, cancelId: 2, title: 'Install the Unreal plugin',
    message: 'Where should the plugin go?',
    detail: 'Into the engine: every project on ' + path.basename(engine) + ' gets it, including new ones. It goes into Engine\\Plugins\\Marketplace; for an engine in Program Files, Windows asks for administrator rights.\n\nInto one project: only that project gets it.' });
  if (where === 2) return;
  let project = '';
  if (where === 1) {
    const pr = await dialog.showOpenDialog(win, { title: 'Choose your Unreal project (the .uproject file)', properties: ['openFile'], filters: [{ name: 'Unreal project', extensions: ['uproject'] }], defaultPath: st.projectFile || undefined });
    if (pr.canceled || !pr.filePaths[0]) return;
    project = pr.filePaths[0];
  }
  saveSettings(project ? { engineDir: engine, projectFile: project } : { engineDir: engine });
  const go = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Build and install', 'Cancel'], defaultId: 0, cancelId: 1, title: 'Install the Unreal plugin',
    message: 'Build the plugin for ' + path.basename(engine) + ' and install it ' + (project ? 'into ' + path.basename(project) : 'into the engine for all projects') + '?',
    detail: 'A console window opens and shows the progress (a few minutes). Close Unreal first. When it says INSTALLED, open ' + (project ? 'your project' : 'any project') + ': the Terrain Tool button is in the toolbar and the commands are under Tools.\n\nThe plugin includes the Python commands, so you do not need the Python-only plugin as well.\n\nNeeds Visual Studio with the C++ game development workload. If it fails, the window lists the error lines.' });
  if (go !== 0) return;
  buildNative(src, engine, project);
}
function buildNative(src, engine, project) {
  recordPlugin(project ? path.join(path.dirname(project), 'Plugins', 'TerrainToolStudioNative') : path.join(engine, 'Engine', 'Plugins', 'Marketplace', 'TerrainToolStudioNative'));
  const args = project ? [engine, project] : [engine, '', 'engine'];
  // paths hold spaces ("Terrain Tool Studio", "Program Files"), so the command line is quoted by hand: with /k, cmd drops the outer pair of quotes
  const quoted = [path.join(src, 'BUILD_NATIVE.bat'), ...args].map(a => '"' + a + '"').join(' ');
  spawn('cmd.exe', ['/d', '/c', 'start "Terrain Tool Studio plugin build" cmd.exe /d /k "' + quoted + '"'], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true }).unref();
}

let win, pageReady = false;
const pending = [];
// a command for whichever tab is in front; the start screen (index.html) passes it on
const send = (id, arg) => {
  if (win && !win.isDestroyed() && pageReady) return win.webContents.send('studio-command', id, arg);
  pending.push([id, arg]);
  if ((!win || win.isDestroyed()) && app.isReady()) create(); // a Mac keeps running with no window
};

// ----- project files: opened from the system (double-click, Open with, the command line) -----
const PROJECT = /\.(er2terrain|ohdterrain|ttsproj)$/i;
const READABLE = /\.(er2terrain|ohdterrain|ttsproj|json|png|jpe?g)$/i;
function remember(file) {
  try { app.addRecentDocument(file); } catch (e) {}
  const list = [file, ...(loadSettings().recent || []).filter(f => f !== file)].slice(0, 10);
  saveSettings({ recent: list, lastDir: path.dirname(file) });
  menu();
}
async function readFor(file) {
  const data = await fs.promises.readFile(file);
  if (PROJECT.test(file)) remember(file); else saveSettings({ lastDir: path.dirname(file) });
  return { path: file, name: path.basename(file), data: data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) };
}
async function openPath(file) {
  try { send('openFile', await readFor(file)); if (win) { if (win.isMinimized()) win.restore(); win.focus(); } }
  catch (e) { dialog.showMessageBox(win, { type: 'error', message: 'Could not open ' + path.basename(file), detail: String(e.message || e) }); }
}
const fileArg = argv => argv.slice(1).find(a => PROJECT.test(a) && fs.existsSync(a));
app.on('open-file', (e, file) => { e.preventDefault(); if (app.isReady()) openPath(file); else app.once('ready', () => setTimeout(() => openPath(file), 1500)); });

// ----- what the pages may ask for (see preload.js) -----
ipcMain.on('studio-version', e => { e.returnValue = app.getVersion(); });
const unique = file => { if (!fs.existsSync(file)) return file; const ext = path.extname(file), base = file.slice(0, -ext.length); for (let i = 2; ; i++) { const f = `${base} (${i})${ext}`; if (!fs.existsSync(f)) return f; } };
ipcMain.handle('studio-save', async (e, o) => {
  const st = loadSettings(), folder = st.exportDir && fs.existsSync(st.exportDir) ? st.exportDir : null;
  let file = o.path && PROJECT.test(o.path) ? o.path : null;
  if (!file) {
    if (o.export && folder && st.exportAsk === false) file = unique(path.join(folder, o.name));
    else {
      const r = await dialog.showSaveDialog(win, { defaultPath: path.join((o.export && folder) || st.lastDir || app.getPath('documents'), o.name), filters: [...(o.filters || []), { name: 'All files', extensions: ['*'] }] });
      if (r.canceled || !r.filePath) return null;
      file = r.filePath;
    }
  }
  await fs.promises.writeFile(file, Buffer.from(o.data));
  if (PROJECT.test(file)) remember(file); else saveSettings({ lastDir: path.dirname(file) });
  return { path: file, name: path.basename(file) };
});
ipcMain.handle('studio-open', async (e, o) => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: (o && o.filters) || [], defaultPath: loadSettings().lastDir || undefined });
  if (r.canceled || !r.filePaths[0]) return null;
  return readFor(r.filePaths[0]);
});
// only project and picture files, so a page cannot read anything else on the computer
ipcMain.handle('studio-read', async (e, file) => { if (typeof file !== 'string' || !READABLE.test(file)) return null; try { return await readFor(file); } catch (err) { return null; } });
ipcMain.on('studio-recent', (e, file) => { if (typeof file === 'string' && PROJECT.test(file)) remember(file); });
ipcMain.on('studio-zoom', (e, f) => { const z = Math.max(.5, Math.min(3, +f || 1)); if (win) win.webContents.setZoomFactor(z); saveSettings({ zoom: z }); });
ipcMain.on('studio-settings', (e, o) => { if (o && typeof o === 'object') saveSettings({ exportDir: String(o.exportDir || ''), exportAsk: o.exportAsk !== false, updates: o.updates !== false }); });
ipcMain.handle('studio-folder', async (e, cur) => { const r = await dialog.showOpenDialog(win, { title: 'Where should exports go?', properties: ['openDirectory', 'createDirectory'], defaultPath: cur || undefined }); return r.canceled ? null : r.filePaths[0]; });
ipcMain.on('studio-progress', (e, f) => { if (win) win.setProgressBar(f < 0 ? -1 : f > 1 ? 2 : f); });
ipcMain.handle('studio-update', (e, manual) => checkUpdates(manual));
ipcMain.handle('studio-plugin-info', () => ({ python: !!pluginSource(), native: !!nativeSource(), folder: loadSettings().pluginDir || '' }));
ipcMain.on('studio-install-plugin', () => installPlugin());
ipcMain.on('studio-install-native', () => installNative());
ipcMain.on('studio-install-both', () => installBoth());
ipcMain.on('studio-remove-plugins', () => removePluginsDialog());
ipcMain.on('studio-about', () => aboutDialog());

// ----- updates: new versions come from the "studio-latest" release on GitHub (see docs/RELEASES.md) -----
let updater = null;
try { updater = require('electron-updater').autoUpdater; } catch (e) { updater = null; }
let updateNote = '';
// a Mac only installs updates for a signed program, so there the check just offers the download page
const RELEASE_PAGE = 'https://github.com/Putridi/LevelMaker/releases/tag/studio-latest';
const selfInstall = process.platform !== 'darwin';
let manualCheck = false;
function offerDownload(v) {
  if (!win) return;
  dialog.showMessageBox(win, { type: 'info', buttons: ['Open download page', 'Later'], defaultId: 0, cancelId: 1, title: 'New version',
    message: 'Terrain Tool Studio ' + v + ' is out.', detail: 'Download it from the release page and install it over this one. Your settings and projects are kept.' })
    .then(r => { if (r.response === 0) shell.openExternal(RELEASE_PAGE); });
}
function setupUpdates() {
  if (!updater || !app.isPackaged) return;
  updater.autoDownload = selfInstall; updater.autoInstallOnAppQuit = selfInstall;
  updater.on('update-available', i => { updateNote = 'Version ' + i.version + (selfInstall ? ' is downloading.' : ' is on the release page.'); if (!selfInstall && !manualCheck) offerDownload(i.version); });
  updater.on('update-not-available', () => { updateNote = 'You have the newest version.'; });
  updater.on('error', err => { updateNote = 'Could not check for updates: ' + String(err && err.message || err).split('\n')[0]; });
  updater.on('update-downloaded', i => {
    updateNote = 'Version ' + i.version + ' is ready. It installs when you close the program.';
    dialog.showMessageBox(win, { type: 'info', buttons: ['Restart now', 'Later'], defaultId: 1, cancelId: 1, title: 'Update ready',
      message: 'Terrain Tool Studio ' + i.version + ' is ready to install.', detail: 'Restart now, or carry on: it installs when you close the program. Save your work first.' })
      .then(r => { if (r.response === 0) updater.quitAndInstall(); });
  });
  if (loadSettings().updates !== false) setTimeout(() => updater.checkForUpdates().catch(() => {}), 10000);
}
async function checkUpdates(manual) {
  if (!updater) return { text: 'Updates are not part of this build.' };
  if (!app.isPackaged) return { text: 'Updates work in the installed program, not when it is run from the source folder.' };
  manualCheck = true;
  try {
    const r = await updater.checkForUpdates();
    const v = r && r.updateInfo && r.updateInfo.version;
    const newer = r && r.isUpdateAvailable !== undefined ? r.isUpdateAvailable : !!(v && v !== app.getVersion());
    const text = !newer ? 'You have the newest version (' + app.getVersion() + ').'
      : selfInstall ? 'Version ' + v + ' is downloading. You are asked to restart when it is ready.' : 'Version ' + v + ' is on the release page.';
    // on a Mac a newer version always offers the download page; the menu also says when there is nothing new
    if (newer && !selfInstall && manual) offerDownload(v); else if (manual === 'menu') dialog.showMessageBox(win, { type: 'info', message: text });
    return { text };
  } catch (e) {
    const text = 'Could not check: ' + String(e.message || e).split('\n')[0];
    if (manual === 'menu') dialog.showMessageBox(win, { type: 'warning', message: text });
    return { text };
  } finally { manualCheck = false; }
}

// the saved size and place, but not the place if that screen is gone (a laptop away from its monitor): then centred
function placement() {
  const st = loadState(), o = { width: st.width > 200 ? st.width : 1480, height: st.height > 150 ? st.height : 920, max: !!st.max };
  if (!Number.isFinite(st.x) || !Number.isFinite(st.y)) return o;
  const seen = screen.getAllDisplays().some(d => { const a = d.workArea; return st.x + 100 < a.x + a.width && st.x + o.width - 100 > a.x && st.y >= a.y - 20 && st.y + 40 < a.y + a.height; });
  return seen ? { ...o, x: st.x, y: st.y } : o;
}
function create() {
  const st = placement();
  win = new BrowserWindow({
    width: st.width, height: st.height, x: st.x, y: st.y, minWidth: 900, minHeight: 600,
    title: 'Terrain Tool Studio', backgroundColor: '#111111', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'),
    // the preload runs in every tab (iframe) too, so each tool can save and open through the system dialogs
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false, preload: path.join(__dirname, 'preload.js'), nodeIntegrationInSubFrames: true }
  });
  if (st.max) win.maximize();
  if (process.platform !== 'darwin') win.setMenuBarVisibility(false);   // the tools draw their own menu bar; the native menu stays for its shortcuts
  win.on('closed', () => { win = null; pageReady = false; });
  win.once('ready-to-show', () => { win.show(); setTimeout(askPluginOnce, 1200); });
  win.webContents.on('did-start-loading', () => { pageReady = false; });
  win.webContents.on('did-finish-load', () => {
    const z = loadSettings().zoom; if (z) win.webContents.setZoomFactor(z);
    setTimeout(() => { pageReady = true; for (const [id, arg] of pending.splice(0)) send(id, arg); }, 600);
  });
  const first = fileArg(process.argv);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  if (first) openPath(first);
  // the editor warns before you leave with unsaved work; show that as a normal dialog
  win.webContents.on('will-prevent-unload', e => {
    const leave = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Stay', 'Leave'], defaultId: 0, cancelId: 0, title: 'Unsaved changes', message: 'You have changes that are not saved to a file.', detail: 'They are kept in the automatic backup, and File > Recover brings them back. Leave anyway?' });
    if (leave === 1) e.preventDefault();
  });
  // if a page crashes, load the program again: the start screen offers the unsaved work back
  win.webContents.on('render-process-gone', (e, d) => { if (d.reason !== 'clean-exit') setTimeout(() => { if (win && !win.isDestroyed()) win.loadFile(path.join(__dirname, 'app', 'index.html')); }, 500); });
  // links to websites open in the normal browser, everything else stays in the program
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (/^https?:/.test(url)) { e.preventDefault(); shell.openExternal(url); } });
  win.webContents.on('will-frame-navigate', e => { if (/^https?:/.test(e.url) && !e.isMainFrame) { e.preventDefault(); shell.openExternal(e.url); } });
  // exports saved with the browser's download go to the export folder from Preferences
  win.webContents.session.on('will-download', (e, item) => {
    const s = loadSettings(), folder = s.exportDir && fs.existsSync(s.exportDir) ? s.exportDir : null;
    if (folder && s.exportAsk === false) item.setSavePath(unique(path.join(folder, item.getFilename())));
    else item.setSaveDialogOptions({ defaultPath: path.join(folder || s.lastDir || app.getPath('downloads'), item.getFilename()) });
    item.once('done', (ev, state) => { if (state === 'completed') { try { saveSettings({ lastDir: path.dirname(item.getSavePath()) }); } catch (err) {} } });
  });
  win.on('close', () => {
    try { const b = win.getNormalBounds(); writeSafe(stateFile, JSON.stringify({ ...b, max: win.isMaximized() })); } catch (e) {}
  });
}

// the Unreal plugin removal and the About box: from the menu (kept on a Mac) and from the pages' own Help menu
function removePluginsDialog() {
  const l = loadSettings().pluginInstalls || [];
  if (dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Remove', 'Cancel'], defaultId: 1, cancelId: 1, title: 'Uninstall plugins', message: 'Delete the Terrain Tool Studio plugins from Unreal?', detail: (l.length ? l.join('\n') : 'The folders used last time.') + '\n\nClose the Unreal editor first.' }) !== 0) return;
  const r = removeAllPlugins();
  dialog.showMessageBox(win, { type: r.failed.length ? 'warning' : 'info', message: r.removed.length ? 'Removed ' + r.removed.length + ' plugin folder(s).' : 'No installed plugin was found.', detail: r.failed.length ? 'Could not delete (close Unreal, or run as administrator for Program Files):\n' + r.failed.join('\n') : r.removed.join('\n') });
}
function aboutDialog() {
  dialog.showMessageBox(win, { type: 'info', message: 'Terrain Tool Studio ' + app.getVersion(), detail: 'Unofficial tools for Easy Red 2, Operation: Harsh Doorstop, Squad and Unreal Engine maps. Not affiliated with any game or engine maker.' + (updateNote ? '\n\n' + updateNote : '') });
}

function menu() {
  const mac = process.platform === 'darwin', cmd = (id, arg) => () => send(id, arg);
  const recent = (loadSettings().recent || []).filter(f => fs.existsSync(f));
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [
      { label: 'Start screen', accelerator: 'CmdOrCtrl+Shift+H', click: cmd('home') },
      { label: 'Open...', accelerator: 'CmdOrCtrl+O', click: cmd('open') },
      { label: 'Open recent', submenu: recent.length ? [...recent.map(f => ({ label: path.basename(f), sublabel: path.dirname(f), click: () => openPath(f) })), { type: 'separator' }, { label: 'Clear the list', click: () => { saveSettings({ recent: [] }); try { app.clearRecentDocuments(); } catch (e) {} menu(); } }] : [{ label: 'No recent projects', enabled: false }] },
      { label: 'Save', accelerator: 'CmdOrCtrl+S', click: cmd('save') },
      { label: 'Save as...', accelerator: 'CmdOrCtrl+Shift+S', click: cmd('saveAs') },
      { type: 'separator' },
      { label: 'Export to the game (guided)...', click: cmd('wizard') },
      { type: 'separator' },
      { label: 'Close tab', accelerator: 'CmdOrCtrl+W', click: cmd('closeTab') },
      { label: 'Next tab', accelerator: 'Ctrl+Tab', click: cmd('nextTab') },
      { label: 'Previous tab', accelerator: 'Ctrl+Shift+Tab', click: cmd('prevTab') },
      { type: 'separator' },
      { label: 'Preferences...', accelerator: 'CmdOrCtrl+,', click: cmd('prefs') },
      { type: 'separator' }, mac ? { role: 'close' } : { role: 'quit' } ] },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ label: 'Search commands and settings...', accelerator: 'CmdOrCtrl+K', click: cmd('palette') }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools', visible: false }] },
    { label: 'Unreal', submenu: [
      { label: 'Install Unreal plugins (Python and C++)...', click: () => installBoth() },
      { label: 'Install Unreal plugin (Python only)...', click: () => installPlugin() },
      { label: 'Uninstall plugins...', click: () => removePluginsDialog() },
      { label: 'Build the native Unreal plugin (engine or one project)...', click: () => installNative() },
      { label: 'Unreal / SDK setup guide', click: cmd('go', 'setup.html') } ] },
    { role: 'windowMenu' },
    { label: 'Help', submenu: [
      { label: 'Help for this tool', accelerator: 'F1', click: cmd('help') },
      { label: 'Keyboard shortcuts...', click: cmd('prefs') },
      { label: 'Check for updates...', click: () => checkUpdates('menu') },
      { type: 'separator' },
      { label: 'About Terrain Tool Studio', click: () => aboutDialog() } ] }
  ]));
}

app.whenReady().then(() => {
  if (!primary) return;
  menu(); create(); setupUpdates();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) create(); });
});
app.on('second-instance', (e, argv) => {
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  const f = fileArg(argv); if (f) openPath(f);
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
