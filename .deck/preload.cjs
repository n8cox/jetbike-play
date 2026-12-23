// preload.cjs — the only things the game may ask of the desktop app (web/src/desktop.ts)
const { contextBridge, ipcRenderer } = require("electron");
if (location.host === "setup") contextBridge.exposeInMainWorld("jbjSetup", { add: () => ipcRenderer.invoke("jbj:add"), leave: (to) => ipcRenderer.send("jbj:leave", to), said: (f) => ipcRenderer.on("jbj:said", (_e, t) => f(t)) });   // the one-button setup (setup.html)
else contextBridge.exposeInMainWorld("jbjDesktop", { pads: () => ipcRenderer.invoke("jbj:pads"), quit: () => ipcRenderer.send("jbj:quit") });
