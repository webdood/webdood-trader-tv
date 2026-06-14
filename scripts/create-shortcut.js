#!/usr/bin/env node
///////////////////////////////////////////////////////////////////////////////
// create-shortcut.js - Webdood-BloombergTV - Desktop Shortcut Creator       //
// ====================                                                      //
// Creates a Windows desktop shortcut (.lnk) that launches the Electron      //
// app via electron.exe. Uses PowerShell COM to build the .lnk file.         //
//                                                                           //
// Runs automatically via postinstall. Fully guarded — will never break      //
// npm install. Can also be run manually: npm run create-shortcut             //
// Date: 2026-03-12                                                          //
///////////////////////////////////////////////////////////////////////////////

"use strict";

// ---- Guard: non-Windows platforms ----
if (process.platform !== "win32") {
  console.log("[webdood-bloombergtv] Skipping shortcut — not Windows.");
  process.exit(0);
}

// ---- Wrap everything so we NEVER throw during npm install ----
(function createShortcut() {
  const { execSync } = require("child_process");
  const path = require("path");
  const fs = require("fs");

  // __dirname is always reliable — it's where THIS file lives
  const PKG_ROOT = path.resolve(__dirname, "..");
  const appMain = path.join(PKG_ROOT, "app", "main.js");
  const icoPath = path.join(PKG_ROOT, "app", "logo.ico");

  // Sanity check: do our own files exist?
  if (!fs.existsSync(appMain)) {
    console.log("[webdood-bloombergtv] app/main.js not found at: " + appMain);
    console.log("[webdood-bloombergtv] Skipping shortcut creation.");
    return;
  }

  if (!fs.existsSync(icoPath)) {
    console.log("[webdood-bloombergtv] app/logo.ico not found at: " + icoPath);
    console.log("[webdood-bloombergtv] Skipping shortcut creation.");
    return;
  }

  // ---- Locate electron.exe ----
  let electronBin;

  // Strategy 1: require("electron") returns the binary path as a string
  try {
    const electronExport = require("electron");
    if (typeof electronExport === "string" && fs.existsSync(electronExport)) {
      electronBin = electronExport;
    }
  } catch (_) {
    // electron module not yet available — fall through
  }

  // Strategy 2: Walk up looking for node_modules/electron/dist/electron.exe
  if (!electronBin) {
    const candidates = [
      path.join(PKG_ROOT, "node_modules", "electron", "dist", "electron.exe"),
      path.join(PKG_ROOT, "..", "electron", "dist", "electron.exe"),
      path.join(PKG_ROOT, "..", "..", "node_modules", "electron", "dist", "electron.exe"),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) {
        electronBin = c;
        break;
      }
    }
  }

  if (!electronBin) {
    console.log("[webdood-bloombergtv] Could not locate electron.exe.");
    console.log("[webdood-bloombergtv] Run after install: npm run create-shortcut");
    return;
  }

  // ---- Resolve actual Desktop path (handles OneDrive redirection, etc.) ----
  let desktop;

  // Strategy 1: Ask PowerShell for the real shell folder path
  try {
    desktop = execSync(
      'powershell -NoProfile -Command "[Environment]::GetFolderPath([Environment+SpecialFolder]::Desktop)"',
      { stdio: "pipe", timeout: 10000 }
    ).toString().trim();
  } catch (_) {}

  // Strategy 2: Fall back to USERPROFILE\Desktop
  if (!desktop || !fs.existsSync(desktop)) {
    desktop = path.join(
      process.env.USERPROFILE || process.env.HOME || "C:\\Users\\Public",
      "Desktop"
    );
  }

  // Strategy 3: OneDrive Desktop
  if (!fs.existsSync(desktop)) {
    const oneDrive = process.env.OneDriveConsumer || process.env.OneDrive || "";
    if (oneDrive) {
      const odDesktop = path.join(oneDrive, "Desktop");
      if (fs.existsSync(odDesktop)) {
        desktop = odDesktop;
      }
    }
  }

  if (!fs.existsSync(desktop)) {
    console.log("[webdood-bloombergtv] Desktop folder not found.");
    console.log("[webdood-bloombergtv] Tried: " + desktop);
    console.log("[webdood-bloombergtv] Skipping shortcut creation.");
    return;
  }

  const shortcutPath = path.join(desktop, "Bloomberg TV.lnk");

  // Write a temp .ps1 script — uses PS variables to avoid all quoting issues
  const tmpPs1 = path.join(
    process.env.TEMP || process.env.TMP || PKG_ROOT,
    "webdood-bloombergtv-shortcut.ps1"
  );

  // Assign paths to PS variables first, then reference them — no inline escaping
  const psScript = [
    "$shortcut   = '" + shortcutPath.replace(/'/g, "''") + "'",
    "$target     = '" + electronBin.replace(/'/g, "''") + "'",
    "$appMain    = '" + appMain.replace(/'/g, "''") + "'",
    "$workingDir = '" + path.dirname(appMain).replace(/'/g, "''") + "'",
    "$icon       = '" + icoPath.replace(/'/g, "''") + "'",
    "",
    "$ws = New-Object -ComObject WScript.Shell",
    "$sc = $ws.CreateShortcut($shortcut)",
    "$sc.TargetPath = $target",
    '$sc.Arguments = "`"$appMain`""',
    "$sc.WorkingDirectory = $workingDir",
    '$sc.IconLocation = "$icon,0"',
    "$sc.Description = 'Bloomberg TV Live Stream'",
    "$sc.Save()",
  ].join("\n");

  try {
    fs.writeFileSync(tmpPs1, psScript, "utf8");
    execSync(
      'powershell -NoProfile -ExecutionPolicy Bypass -File "' + tmpPs1 + '"',
      { stdio: "pipe", timeout: 15000 }
    );
    console.log("[webdood-bloombergtv] Desktop shortcut created: " + shortcutPath);
    // Print a machine-readable line the installer .cmd can capture
    console.log("SHORTCUT_PATH=" + shortcutPath);
  } catch (psErr) {
    console.log("[webdood-bloombergtv] PowerShell shortcut creation failed:");
    console.log("  " + (psErr.stderr ? psErr.stderr.toString().trim() : psErr.message));
    console.log("[webdood-bloombergtv] Run manually: npm run create-shortcut");
  } finally {
    // Clean up temp script
    try { fs.unlinkSync(tmpPs1); } catch (_) {}
  }
})();
