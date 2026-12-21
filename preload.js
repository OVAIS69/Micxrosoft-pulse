'use strict';

const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('pulse', {
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    toggleMaximize: () => ipcRenderer.send('window:toggle-maximize'),
    close: () => ipcRenderer.send('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:is-maximized'),
    onMaximizedChange: (callback) => {
      const listener = (_event, maximized) => callback(maximized);
      ipcRenderer.on('window:maximized-changed', listener);
      return () => ipcRenderer.removeListener('window:maximized-changed', listener);
    },
  },
  app: {
    getBootstrap: () => ipcRenderer.invoke('app:get-bootstrap'),
    saveSettings: (data) => ipcRenderer.invoke('app:save-settings', data),
    openExternal: (url) => ipcRenderer.invoke('app:open-external', url),
  },
  system: {
    detect: () => ipcRenderer.invoke('system:detect'),
    activate: () => ipcRenderer.invoke('system:activate'),
    deactivate: () => ipcRenderer.invoke('system:deactivate'),
    installVbCable: () => ipcRenderer.invoke('system:install-vb-cable'),
    onVbInstallProgress: (callback) => {
      const listener = (_event, progress) => callback(progress);
      ipcRenderer.on('system:vb-install-progress', listener);
      return () => ipcRenderer.removeListener('system:vb-install-progress', listener);
    },
  },
  files: {
    open: () => ipcRenderer.invoke('files:open'),
    tracksFromPaths: (paths) => ipcRenderer.invoke('files:tracks-from-paths', paths),
    getPathForFile: (file) => {
      try {
        return webUtils.getPathForFile(file) || '';
      } catch {
        return '';
      }
    },
  },
});
