// Pont sécurisé : expose exactement window.api (voir docs/ARCHITECTURE.md).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  loadData: () => ipcRenderer.invoke('data:load'),
  saveData: (data) => ipcRenderer.invoke('data:save', data),
  exportBackup: (data) => ipcRenderer.invoke('backup:export', data),
  importBackup: () => ipcRenderer.invoke('backup:import'),
  exportPdf: (html, nomParDefaut) => ipcRenderer.invoke('pdf:export', html, nomParDefaut),
  getDataPath: () => ipcRenderer.invoke('data:path'),
  getLoadReport: () => ipcRenderer.invoke('data:report'),
});
