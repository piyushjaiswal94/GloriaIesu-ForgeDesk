const {contextBridge,ipcRenderer} = require("electron");
contextBridge.exposeInMainWorld("forge",{invoke:(action,payload) => ipcRenderer.invoke("forge:action",action,payload)});
