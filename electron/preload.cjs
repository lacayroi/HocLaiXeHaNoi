const { contextBridge, ipcRenderer } = require('electron'); contextBridge.exposeInMainWorld('desk', { quit: () => ipcRenderer.send('quit') });
