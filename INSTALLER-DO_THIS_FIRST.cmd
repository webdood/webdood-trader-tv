@echo off
title Webdood-BloombergTV Setup
echo.
echo  ============================================================
echo   Webdood-BloombergTV - First-Time Setup
echo  ============================================================
echo.

:: ---- Check for npm ----
where npm >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo  [ERROR] npm is not installed or not in your PATH.
    echo.
    echo  npm comes bundled with Node.js. Download and install it from:
    echo.
    echo    https://nodejs.org/dist/v22.15.0/node-v22.15.0-x64.msi
    echo.
    echo  After installing, close this window and run INSTALLER-DO_THIS_FIRST.cmd again.
    echo.
    pause
    exit /b 1
)

:: ---- Show versions ----
echo  [OK] npm found:
for /f "tokens=*" %%v in ('node -v') do echo       node %%v
for /f "tokens=*" %%v in ('npm -v')  do echo       npm  %%v
echo.

:: ---- Install dependencies ----
echo  Installing dependencies (this may take a minute on first run)...
echo.
set "SHORTCUT_PATH="
for /f "tokens=1,* delims==" %%A in ('npm install 2^>^&1') do (
    if "%%A"=="SHORTCUT_PATH" set "SHORTCUT_PATH=%%B"
)
if %ERRORLEVEL% neq 0 (
    echo.
    echo  [ERROR] npm install failed. Check the output above for details.
    echo.
    pause
    exit /b 1
)

echo.
echo  ============================================================
echo   Setup complete!
echo  ============================================================
echo.
echo   A "Bloomberg TV" shortcut has been created on your Desktop.
echo.

:: ---- Ask to launch ----
set /p LAUNCH="  Would you like to launch Bloomberg TV now? (Y/N): "
if /i "%LAUNCH%"=="Y" (
    echo.
    echo   Launching Bloomberg TV...
    echo.
    if defined SHORTCUT_PATH (
        start "" cmd /c start "" "%SHORTCUT_PATH%"
    ) else (
        start "" cmd /c start "" "%HOMEDRIVE%%HOMEPATH%\Desktop\Bloomberg TV.lnk"
    )
)

echo.
echo   You can launch anytime by double-clicking the Desktop shortcut
echo   or running: npm start
echo.
timeout /t 3 >nul
