///////////////////////////////////////////////////////////////////////////////
// index.js - Webdood-BloombergTV - Module Entry Point                       //
// ========                                                                  //
// Exports a launch() function that spawns the Electron app as a child       //
// process. Consumers can require("webdood-bloombergtv") and call launch()   //
// or run it directly via the CLI bin.                                       //
// Date: 2026-03-11                                                          //
///////////////////////////////////////////////////////////////////////////////

const { spawn } = require("child_process");
const path = require("path");

const APP_MAIN = path.join(__dirname, "..", "app", "main.js");

/**
 * launch - Spawns the Bloomberg TV Electron window.
 *
 * @param {Object} [opts]           Optional configuration
 * @param {boolean} [opts.detached] Run detached from parent process (default: false)
 * @returns {ChildProcess}          The spawned Electron process
 */
function launch(opts = {}) {
  const electronPath = require("electron");
  const detached = opts.detached || false;

  const child = spawn(electronPath, [APP_MAIN], {
    stdio: detached ? "ignore" : "inherit",
    detached,
  });

  if (detached) {
    child.unref();
  }

  return child;
}

module.exports = { launch };
