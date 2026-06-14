///////////////////////////////////////////////////////////////////////////////
// preload.js - WebdoodTV - Preload Bridge                                   //
// ==========                                                                //
// Exposes safe IPC methods to the renderer via contextBridge.               //
// Main window controls are explicit. Tool windows use generic               //
// tool-spawn / tool-cmd channels keyed by tool name.                        //
// Date: 2026-03-13                                                          //
///////////////////////////////////////////////////////////////////////////////

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {

  /////////////////////////////////////////////////////////////////////////////
  // Main Bloomberg TV window controls                                        //
  /////////////////////////////////////////////////////////////////////////////
  minimize:     () => ipcRenderer.send("window-minimize"),
  close:        () => ipcRenderer.send("window-close"),
  togglePin:    () => ipcRenderer.send("window-toggle-pin"),
  closeAllTools:() => ipcRenderer.send("window-close-all-tools"),
  mainDevTools: () => ipcRenderer.send("window-devtools"),
  onAlwaysOnTopChanged: (cb) => {
    ipcRenderer.on("always-on-top-changed", (_e, val) => cb(val));
  },

  /////////////////////////////////////////////////////////////////////////////
  // Tool window — spawn (called from index.html toolbar)                    //
  /////////////////////////////////////////////////////////////////////////////
  spawnTool: (name) => ipcRenderer.send("tool-spawn", name),

  /////////////////////////////////////////////////////////////////////////////
  // Tool window — controls (called from within each tool html)              //
  /////////////////////////////////////////////////////////////////////////////
  toolCmd: (name, cmd) => ipcRenderer.send("tool-cmd", { name, cmd }),
  onToolPinChanged: (cb) => {
    ipcRenderer.on("tool-pin-changed", (_e, val) => cb(val));
  },

});
