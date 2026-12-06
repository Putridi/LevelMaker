// Terrain Tool Studio as a desktop program: one window, no browser toolbars, saves and opens through the system's own dialogs.
const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const stateFile = path.join(app.getPath('userData'), 'window.json');
const loadState = () => { try { return JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch (e) { return {}; } };

if (!app.requestSingleInstanceLock()) app.quit();
// use the graphics card (Direct3D 11 on Windows) even on drivers Chromium is cautious about
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');

// ----- Unreal plugin: copy the bundled plugin folder into an engine, SDK or project of the user's choice -----
const settingsFile = path.join(app.getPath('userData'), 'settings.json');
const loadSettings = () => { try { return JSON.parse(fs.readFileSync(settingsFile, 'utf8')); } catch (e) { return {}; } };
const saveSettings = o => { try { fs.writeFileSync(settingsFile, JSON.stringify({ ...loadSettings(), ...o })); } catch (e) {} };
const pluginSource = () => [path.join(process.resourcesPath || '', 'plugin', 'TerrainToolStudio'), path.join(__dirname, 'plugin', 'TerrainToolStudio')].find(p => fs.existsSync(p));
// the chosen folder can be a project (has a .uproject), an engine or SDK root (has Engine/Plugins), or a Plugins folder itself
function pluginTarget(dir) {
  const has = (d, test) => { try { return fs.readdirSync(d).some(test); } catch (e) { return false; } };
  if (path.basename(dir).toLowerCase() === 'plugins') return dir;
  if (has(dir, f => f.toLowerCase().endsWith('.uproject'))) return path.join(dir, 'Plugins');
  if (fs.existsSync(path.join(dir, 'Engine', 'Plugins'))) return path.join(dir, 'Engine', 'Plugins');
  if (fs.existsSync(path.join(dir, 'Plugins'))) return path.join(dir, 'Plugins');
  if (path.basename(dir).toLowerCase() === 'engine' && fs.existsSync(path.join(dir, 'Plugins'))) return path.join(dir, 'Plugins');
  return null;
}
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
  try {
    const dest = path.join(target, 'TerrainToolStudio');
    fs.mkdirSync(target, { recursive: true });
    fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(src, dest, { recursive: true });
    saveSettings({ pluginDir: pick.filePaths[0], pluginAsked: true });
    dialog.showMessageBox(win, { type: 'info', title: 'Unreal plugin installed', message: 'Plugin copied to ' + dest,
      detail: 'Restart the Unreal editor. In Edit > Plugins make sure Python Editor Script Plugin and Terrain Tool Studio are ticked (restart again if asked). Then look under Tools for the Terrain Tool Studio entries.' });
  } catch (e) {
    dialog.showMessageBox(win, { type: 'error', title: 'Could not install', message: String(e.message || e), detail: 'You may need to run this program as administrator for folders under Program Files.' });
  }
}
function askPluginOnce() {
  if (loadSettings().pluginAsked) return;
  saveSettings({ pluginAsked: true });
  const r = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Choose folder...', 'Not now'], defaultId: 0, cancelId: 1, title: 'Unreal plugin',
    message: 'Install the Unreal plugin?', detail: 'It adds Tools menu commands in the Unreal editor that paint your landscape from an export and import its FBX files. Choose your SDK or engine folder (or a project folder). You can do this later from the Studio menu.' });
  if (r === 0) installPlugin();
}

let win;
function create() {
  const st = loadState();
  win = new BrowserWindow({
    width: st.width || 1480, height: st.height || 920, x: st.x, y: st.y, minWidth: 900, minHeight: 600,
    title: 'Terrain Tool Studio', backgroundColor: '#111111', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false }
  });
  if (st.max) win.maximize();
  win.once('ready-to-show', () => { win.show(); setTimeout(askPluginOnce, 1200); });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  // the editor warns before you leave with unsaved work; show that as a normal dialog
  win.webContents.on('will-prevent-unload', e => {
    const leave = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Stay', 'Leave'], defaultId: 0, cancelId: 0, title: 'Unsaved changes', message: 'You have changes that are not saved to a file.', detail: 'They are kept in the automatic backup, and File > Recover brings them back. Leave anyway?' });
    if (leave === 1) e.preventDefault();
  });
  // links to websites open in the normal browser, everything else stays in the program
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (/^https?:/.test(url)) { e.preventDefault(); shell.openExternal(url); } });
  win.on('close', () => {
    try { const b = win.getNormalBounds(); fs.writeFileSync(stateFile, JSON.stringify({ ...b, max: win.isMaximized() })); } catch (e) {}
  });
}

function menu() {
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ role: 'appMenu' }] : []),
    { label: '◂ Main menu', click: () => win && win.loadFile(path.join(__dirname, 'app', 'index.html')) },
    { label: 'Studio', submenu: [
      { label: 'Main menu (choose a tool)', accelerator: 'CmdOrCtrl+Shift+H', click: () => win && win.loadFile(path.join(__dirname, 'app', 'index.html')) },
      { label: 'Install Unreal plugin...', click: () => installPlugin() },
      { label: 'Unreal / SDK setup guide', click: () => win && win.loadFile(path.join(__dirname, 'app', 'setup.html')) },
      { label: 'Open native Unreal plugin folder (needs Visual Studio)...', click: () => {
        const n = [path.join(process.resourcesPath || '', 'plugin_native', 'TerrainToolStudioNative'), path.join(__dirname, 'plugin_native', 'TerrainToolStudioNative')].find(p => fs.existsSync(p));
        if (n) { shell.showItemInFolder(path.join(n, 'BUILD_NATIVE.bat')); dialog.showMessageBox(win, { type: 'info', message: 'Native plugin (real Foliage-tool placement in Unreal 4.25)', detail: 'Copy this folder somewhere writable, open a Command Prompt in it and run:\n\nBUILD_NATIVE.bat "F:\\OHDcoreModKit\\HDEngine"\n\n(use your own engine folder). Restart Unreal afterwards. The Python plugin uses it automatically when present.' }); } } },
      { type: 'separator' }, mac ? { role: 'close' } : { role: 'quit' } ] },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools', visible: false }] },
    { role: 'windowMenu' }
  ]));
}

app.whenReady().then(() => {
  menu(); create();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) create(); });
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
