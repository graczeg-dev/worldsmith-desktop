const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("account", {
  run: (name, value) => ipcRenderer.invoke("lumnos-account", name, value),
  listen: (fn) => ipcRenderer.on("account-state", (_, data) => fn(data)),
});
