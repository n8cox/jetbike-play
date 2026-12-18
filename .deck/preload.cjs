// preload.cjs — the only two things the game may ask of the desktop app (web/src/desktop.ts)
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("jbjDesktop", { pads: () => ipcRenderer.invoke("jbj:pads"), quit: () => ipcRenderer.send("jbj:quit") });
