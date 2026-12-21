const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('__reelBridge', {
  open: (meta) => ipcRenderer.invoke('reel:open', meta),
  chunk: (arr) => ipcRenderer.invoke('reel:chunk', arr),
  close: () => ipcRenderer.invoke('reel:close'),
});
