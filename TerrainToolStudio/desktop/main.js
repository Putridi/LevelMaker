// Terrain Tool Studio as a desktop program: one window, no browser toolbars, saves and opens through the system's own dialogs.
const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const stateFile = path.join(app.getPath('userData'), 'window.json');
const loadState = () => { try { return JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch (e) { return {}; } };

if (!app.requestSingleInstanceLock()) app.quit();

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
  win.once('ready-to-show', () => win.show());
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
    { label: 'Studio', submenu: [
      { label: 'Start page', accelerator: 'CmdOrCtrl+Shift+H', click: () => win && win.loadFile(path.join(__dirname, 'app', 'index.html')) },
      { type: 'separator' }, mac ? { role: 'close' } : { role: 'quit' } ] },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools', visible: false }] },
    { role: 'windowMenu' }
  ]));
  // the editor has its own menu bar, so the system one is tucked away on Windows and Linux (Alt shows it)
}

app.whenReady().then(() => {
  menu(); create();
  if (process.platform !== 'darwin') win.setAutoHideMenuBar(true);
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) create(); });
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
