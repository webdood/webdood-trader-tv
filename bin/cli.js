#!/usr/bin/env node
///////////////////////////////////////////////////////////////////////////////
// cli.js - Webdood-BloombergTV - CLI Launcher                               //
// ======                                                                    //
// Entry point for `npx webdood-bloombergtv` or global install bin.          //
// Spawns the Electron main process from the app/ directory.                 //
// Date: 2026-03-11                                                          //
///////////////////////////////////////////////////////////////////////////////

const { launch } = require("../lib/index.js");

launch();
