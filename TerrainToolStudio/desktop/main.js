// Terrain Tool Studio as a desktop program: one window, no browser toolbars, saves and opens through the system's own dialogs.
const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const { spawn } = require('child_process');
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
  const pr = await dialog.showOpenDialog(win, { title: 'Choose your Unreal project (the .uproject file)', properties: ['openFile'], filters: [{ name: 'Unreal project', extensions: ['uproject'] }], defaultPath: st.projectFile || undefined });
  if (pr.canceled || !pr.filePaths[0]) return;
  const project = pr.filePaths[0];
  saveSettings({ engineDir: engine, projectFile: project });
  const go = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Build and install', 'Cancel'], defaultId: 0, cancelId: 1, title: 'Install the Unreal plugin',
    message: 'Build the plugin for ' + path.basename(engine) + ' and install it into ' + path.basename(project) + '?',
    detail: 'A console window opens and shows the progress (a few minutes). Close Unreal first. When it says INSTALLED, open your project: the Terrain Tool button is in the toolbar.\n\nNeeds Visual Studio with the C++ game development workload. If it fails, the window lists the error lines.' });
  if (go !== 0) return;
  spawn('cmd.exe', ['/c', 'start', 'Terrain Tool Studio plugin build', 'cmd.exe', '/k', path.join(src, 'BUILD_NATIVE.bat'), engine, project], { detached: true, stdio: 'ignore' }).unref();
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
      { label: 'Install native Unreal plugin (builds it for you)...', click: () => installNative() },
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
