///////////////////////////////////////////////////////////////////////////////
// main.js - WebdoodTV - Electron Main Process                               //
// =======                                                                   //
// Launches a frameless, always-on-top Electron window hosting Bloomberg     //
// TV US live via HLS stream. Supports drag-to-move, resize, and hotkeys.    //
// Tool windows are managed via a generic factory — add new tools by         //
// adding an entry to TOOL_CONFIGS only.                                     //
// Date: 2026-03-13                                                          //
///////////////////////////////////////////////////////////////////////////////

const { app, BrowserWindow, globalShortcut, ipcMain, screen } = require("electron");
const path = require("path");
const fs   = require("fs");

app.setPath("userData", path.join(
  process.env.LOCALAPPDATA || process.env.APPDATA || app.getPath("userData"),
  "WebdoodTV"
));

///////////////////////////////////////////////////////////////////////////////
// windowState - persist / restore per-window bounds to userData/bounds.json //
///////////////////////////////////////////////////////////////////////////////
let _boundsCache = null;

function boundsPath() {
  return path.join(app.getPath("userData"), "bounds.json");
}

function loadBoundsCache() {
  if (_boundsCache) return _boundsCache;
  try {
    _boundsCache = JSON.parse(fs.readFileSync(boundsPath(), "utf8"));
  } catch (_) {
    _boundsCache = {};
  }
  return _boundsCache;
}

function saveBounds(name, bounds) {
  const cache = loadBoundsCache();
  cache[name] = { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
  try {
    const dir = app.getPath("userData");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(boundsPath(), JSON.stringify(cache, null, 2));
  } catch (e) {
    console.warn("saveBounds failed:", e.message);
  }
}

function getSavedBounds(name) {
  return loadBoundsCache()[name] || null;
}

///////////////////////////////////////////////////////////////////////////////
// TOOL_CONFIGS - add new tool windows here only                             //
// Fields:                                                                   //
//   htmlFile    - filename in app/ directory                                //
//   hotkey      - global shortcut (null to skip)                            //
//   widthPct    - default width as fraction of screen width                 //
//   aspectRatio - height = width * aspectRatio (null for free height)       //
//   heightPct   - used when aspectRatio is null                             //
//   minWidth    - minimum window width in px                                //
//   minHeight   - minimum window height in px                               //
//   bgColor     - background color shown before content loads               //
//   x / y       - default position ('auto' = staggered offset)             //
///////////////////////////////////////////////////////////////////////////////
const TOOL_CONFIGS = {
  heatmap: {
    htmlFile:    "heatmap.html",
    hotkey:      "CommandOrControl+Shift+H",
    widthPct:    0.55,
    aspectRatio: 0.65,
    heightPct:   null,
    minWidth:    480,
    minHeight:   340,
    bgColor:     "#131722",
    x:           "auto",
    y:           "auto",
  },
  calendar: {
    htmlFile:    "calendar.html",
    hotkey:      "CommandOrControl+Shift+E",
    widthPct:    0.50,
    aspectRatio: null,
    heightPct:   0.70,
    minWidth:    480,
    minHeight:   400,
    bgColor:     "#0f0f0f",
    x:           "auto",
    y:           "auto",
  },
  stocktwits: {
    htmlFile:    "stocktwits.html",
    hotkey:      "CommandOrControl+Shift+S",
    widthPct:    0.28,
    aspectRatio: null,
    heightPct:   0.80,
    minWidth:    320,
    minHeight:   400,
    bgColor:     "#0f0f0f",
    x:           "auto",
    y:           "auto",
  },
  news: {
    htmlFile:    "news.html",
    hotkey:      "CommandOrControl+Shift+N",
    widthPct:    0.40,
    aspectRatio: null,
    heightPct:   0.75,
    minWidth:    420,
    minHeight:   400,
    bgColor:     "#0d1117",
    x:           "auto",
    y:           "auto",
  },
};

///////////////////////////////////////////////////////////////////////////////
// STATE                                                                      //
///////////////////////////////////////////////////////////////////////////////
let mainWindow           = null;
const toolWindows        = {};    // keyed by tool name
let   autoPositionOffset = 0;     // stagger successive tool windows

///////////////////////////////////////////////////////////////////////////////
// createWindow - Bloomberg TV main window                                   //
///////////////////////////////////////////////////////////////////////////////
function createWindow() {
  const { width: screenW, height: screenH } = screen.getPrimaryDisplay().workAreaSize;

  const winW = Math.round(screenW * 0.4);
  const winH = Math.round(winW * 9 / 16);
  const x    = screenW - winW - 20;
  const y    = screenH - winH - 20;

  mainWindow = new BrowserWindow({
    width:       winW,
    height:      winH,
    x,
    y,
    frame:       false,
    transparent: false,
    alwaysOnTop: true,
    resizable:   true,
    minimizable: true,
    backgroundColor: "#000000",
    icon: path.join(__dirname, "logo.png"),
    webPreferences: {
      preload:          path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration:  false,
    },
  });

  mainWindow.setAspectRatio(16 / 9);
  mainWindow.loadFile(path.join(__dirname, "index.html"));
  mainWindow.on("closed", () => { mainWindow = null; });
}

///////////////////////////////////////////////////////////////////////////////
// createToolWindow - generic factory for all tool windows                   //
///////////////////////////////////////////////////////////////////////////////
function createToolWindow(name) {
  const cfg = TOOL_CONFIGS[name];
  if (!cfg) return;

  // Focus if already open
  const existing = toolWindows[name];
  if (existing && !existing.isDestroyed()) {
    existing.focus();
    return;
  }

  const { width: screenW, height: screenH } = screen.getPrimaryDisplay().workAreaSize;

  const saved = getSavedBounds(name);

  const winW = saved ? saved.width : Math.round(screenW * cfg.widthPct);
  const winH = saved ? saved.height : (cfg.aspectRatio
    ? Math.round(winW * cfg.aspectRatio)
    : Math.round(screenH * cfg.heightPct));

  // Auto-stagger only when no saved position
  let x, y;
  if (saved) {
    x = saved.x;
    y = saved.y;
  } else {
    const offset = autoPositionOffset * 30;
    autoPositionOffset = (autoPositionOffset + 1) % 8;
    x = cfg.x === "auto" ? 20 + offset : cfg.x;
    y = cfg.y === "auto" ? 20 + offset : cfg.y;
  }

  const win = new BrowserWindow({
    width:       winW,
    height:      winH,
    x,
    y,
    minWidth:    cfg.minWidth,
    minHeight:   cfg.minHeight,
    frame:       false,
    transparent: false,
    alwaysOnTop: true,
    resizable:   true,
    minimizable: true,
    backgroundColor: cfg.bgColor,
    icon: path.join(__dirname, "logo.png"),
    webPreferences: {
      preload:          path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration:  false,
    },
  });

  win.loadFile(path.join(__dirname, cfg.htmlFile));

  // Persist bounds on every move or resize (debounced)
  let _boundsTimer = null;
  function onBoundsChanged() {
    clearTimeout(_boundsTimer);
    _boundsTimer = setTimeout(() => {
      if (!win.isDestroyed() && !win.isMinimized()) {
        saveBounds(name, win.getBounds());
      }
    }, 400);
  }
  win.on("move",   onBoundsChanged);
  win.on("resize", onBoundsChanged);

  win.on("closed", () => { toolWindows[name] = null; });

  toolWindows[name] = win;
}

///////////////////////////////////////////////////////////////////////////////
// toggleToolWindow - show/hide existing or create fresh                     //
///////////////////////////////////////////////////////////////////////////////
function toggleToolWindow(name) {
  const win = toolWindows[name];
  if (win && !win.isDestroyed()) {
    win.isVisible() ? win.hide() : win.show();
  } else {
    createToolWindow(name);
  }
}

///////////////////////////////////////////////////////////////////////////////
// App ready                                                                  //
///////////////////////////////////////////////////////////////////////////////
app.whenReady().then(() => {
  createWindow();

  // Main window hotkeys
  globalShortcut.register("CommandOrControl+Shift+B", () => {
    if (mainWindow) mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show();
  });

  globalShortcut.register("CommandOrControl+Shift+T", () => {
    if (mainWindow) {
      const isOnTop = mainWindow.isAlwaysOnTop();
      mainWindow.setAlwaysOnTop(!isOnTop);
      mainWindow.webContents.send("always-on-top-changed", !isOnTop);
    }
  });

  // Register hotkeys for all tool windows from config
  Object.entries(TOOL_CONFIGS).forEach(([name, cfg]) => {
    if (cfg.hotkey) {
      globalShortcut.register(cfg.hotkey, () => toggleToolWindow(name));
    }
  });
});

///////////////////////////////////////////////////////////////////////////////
// IPC — main Bloomberg TV window                                             //
///////////////////////////////////////////////////////////////////////////////
ipcMain.on("window-minimize",   () => mainWindow?.minimize());
ipcMain.on("window-close",      () => mainWindow?.close());
ipcMain.on("window-toggle-pin", () => {
  if (mainWindow) {
    const isOnTop = mainWindow.isAlwaysOnTop();
    mainWindow.setAlwaysOnTop(!isOnTop);
    mainWindow.webContents.send("always-on-top-changed", !isOnTop);
  }
});
ipcMain.on("window-close-all-tools", () => {
  Object.values(toolWindows).forEach((win) => {
    if (win && !win.isDestroyed()) win.close();
  });
});
ipcMain.on("window-devtools", () => {
  mainWindow?.webContents.openDevTools({ mode: "detach" });
});

///////////////////////////////////////////////////////////////////////////////
// IPC — generic tool window controls                                         //
// Renderer sends "tool-spawn" or "tool-cmd" with { name, cmd } payload      //
///////////////////////////////////////////////////////////////////////////////
ipcMain.on("tool-spawn", (_event, name) => {
  createToolWindow(name);
});

ipcMain.on("tool-cmd", (_event, { name, cmd }) => {
  const win = toolWindows[name];
  if (!win || win.isDestroyed()) return;

  switch (cmd) {
    case "minimize":
      win.minimize();
      break;
    case "close":
      win.close();
      break;
    case "toggle-pin": {
      const isOnTop = win.isAlwaysOnTop();
      win.setAlwaysOnTop(!isOnTop);
      win.webContents.send("tool-pin-changed", !isOnTop);
      break;
    }
    case "devtools":
      win.webContents.openDevTools({ mode: "detach" });
      break;
  }
});

///////////////////////////////////////////////////////////////////////////////
// App lifecycle                                                              //
///////////////////////////////////////////////////////////////////////////////
app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {
  app.quit();
});
