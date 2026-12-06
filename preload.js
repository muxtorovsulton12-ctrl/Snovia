const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  get: () => ipcRenderer.invoke('get'),
  set: p => ipcRenderer.send('set', p),
  quit: () => ipcRenderer.send('quit'),
  on: (ch, f) => ipcRenderer.on(ch, (_, d) => f(d))
});
