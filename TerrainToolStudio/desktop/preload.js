// The small, fixed set of things the editor pages may ask the desktop program to do (window.studioDesk).
// Pages never get Node or Electron themselves: only these calls, each handled in main.js.
const { contextBridge, ipcRenderer } = require('electron');

// file contents cross over as a plain ArrayBuffer, which the pages turn into a File
const plain = r => {
  if (!r || !r.data) return r;
  const d = r.data;
  return { ...r, data: d instanceof ArrayBuffer ? d : d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) };
};
const listeners = [];
ipcRenderer.on('studio-command', (e, id, arg) => {
  const a = id === 'openFile' ? plain(arg) : arg;
  for (const f of listeners) { try { f(id, a); } catch (err) { console.error(err); } }
});

contextBridge.exposeInMainWorld('studioDesk', {
  version: ipcRenderer.sendSync('studio-version'),
  platform: process.platform,
  // save: {path (save again to it), name, data, filters, export (an export, which may go straight to the export folder)} -> {path, name} or null
  saveFile: o => ipcRenderer.invoke('studio-save', o),
  // open: {filters} -> {path, name, data} or null
  openFile: async o => plain(await ipcRenderer.invoke('studio-open', o)),
  readFile: async p => plain(await ipcRenderer.invoke('studio-read', p)),
  addRecent: p => ipcRenderer.send('studio-recent', p),
  setZoom: f => ipcRenderer.send('studio-zoom', f),
  setSettings: o => ipcRenderer.send('studio-settings', o),
  chooseFolder: cur => ipcRenderer.invoke('studio-folder', cur),
  // the taskbar progress: 0..1, 2 for "busy", -1 to clear
  progress: f => ipcRenderer.send('studio-progress', f),
  checkUpdates: manual => ipcRenderer.invoke('studio-update', !!manual),
  pluginInfo: () => ipcRenderer.invoke('studio-plugin-info'),
  installPlugin: () => ipcRenderer.send('studio-install-plugin'),
  installNative: () => ipcRenderer.send('studio-install-native'),
  installBoth: () => ipcRenderer.send('studio-install-both'),
  removePlugins: () => ipcRenderer.send('studio-remove-plugins'),
  about: () => ipcRenderer.send('studio-about'),
  onCommand: f => { if (typeof f === 'function') listeners.push(f); }
});
