# webdood-bloombergtv

Frameless, always-on-top Electron app that streams Bloomberg TV live via HLS — no browser paywalls, no ads, no time limits.

---

## Install

```bash
npm install webdood-bloombergtv
```

Or install globally:

```bash
npm install -g webdood-bloombergtv
```

## Desktop Shortcut (Windows)

A desktop shortcut is automatically created during `npm install`. It uses the Bloomberg Television icon and launches the Electron app directly — no terminal needed.

If the auto-creation was skipped (electron not yet downloaded, permissions, etc.), run it manually:

```bash
npm run create-shortcut
```

Or from a global install / `node_modules` path:

```bash
node node_modules/webdood-bloombergtv/scripts/create-shortcut.js
```

---

## Quick Start

### CLI

```bash
# If installed globally
webdood-bloombergtv

# Or via npx (no install needed)
npx webdood-bloombergtv
```

### Programmatic

```js
const { launch } = require("webdood-bloombergtv");

// Launch the Bloomberg TV window
const child = launch();

// Or launch detached (won't block your process)
const child = launch({ detached: true });
```

---

## Features

- **US / Europe / Asia** — Switch between Bloomberg regional live streams via the bottom bar
- **Always-on-Top Pin** — Toggle with the pin icon or `Ctrl+Shift+T` (orange = pinned)
- **Show / Hide Window** — Press `Ctrl+Shift+B` to toggle visibility without closing
- **Drag & Resize** — Drag the titlebar to move; resize from any edge; locked to 16:9
- **Volume Control** — Hover bottom-right for slider; click speaker icon to mute/unmute; double-click video to unmute
- **Auto-Fallback** — If a CDN stream fails, the app cycles through backup URLs and retries automatically
- **Help Dialog** — Click the `?` icon in the titlebar for a quick feature reference

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Shift+B` | Show / hide window |
| `Ctrl+Shift+T` | Toggle always-on-top |
| `Escape` | Close help dialog |

---

## Prerequisites

Requires **Node.js >= 18**. If you don't have Node.js installed:

### Windows — Official Installer (Recommended)

1. Go to [nodejs.org/en/download](https://nodejs.org/en/download) and download the **Windows Installer (.msi)** for the **LTS** version.
2. Double-click the `.msi` to launch the wizard.
3. Accept defaults — make sure **"npm package manager"** and **"Add to PATH"** are checked.
4. Click **Install**, then **Finish**.
5. Verify in Command Prompt or PowerShell:
   ```
   node -v
   npm -v
   ```

### Windows — NVM (Multiple Versions)

1. Download `nvm-setup.exe` from the [nvm-windows releases](https://github.com/coreybutler/nvm-windows/releases).
2. Open **PowerShell as Administrator**.
3. Install and activate:
   ```
   nvm install 22
   nvm use 22
   ```
4. Verify with `node -v` and `npm -v`.

### macOS / Linux

```bash
# Using nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
nvm install 22
nvm use 22
```

---

## Package Structure

```
webdood-bloombergtv/
├── app/
│   ├── main.js        # Electron main process
│   ├── preload.js     # Context bridge for IPC
│   ├── index.html     # Renderer — HLS player, UI chrome
│   ├── logo.png       # App icon (PNG for taskbar/dock)
│   └── logo.ico       # App icon (ICO for Windows shortcut)
├── lib/
│   └── index.js       # Module entry — exports launch()
├── bin/
│   └── cli.js         # CLI entry — npx / global bin
├── scripts/
│   └── create-shortcut.js  # Windows desktop shortcut creator
├── package.json
├── README.md
└── LICENSE
```

## Stream Sources

Bloomberg's public HLS endpoints:

| Region | URL |
|---|---|
| US | `bloomberg.com/media-manifest/streams/us.m3u8` |
| Europe | `bloomberg.com/media-manifest/streams/eu.m3u8` |
| Asia | `bloomberg.com/media-manifest/streams/asia.m3u8` |

Fallback CDN URLs (Fastly, Phoenix) are configured in `app/index.html`.

---

## Publishing

```bash
npm login
npm publish
```

## License

MIT
