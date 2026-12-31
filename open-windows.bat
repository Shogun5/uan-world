@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto nonode
node -e "process.exit(parseInt(process.versions.node)>=20?0:1)"
if errorlevel 1 goto nonode
rem XiaoHu waits until the world is ready. Her own window stays open for status and Ctrl+C.
start "XiaoHu" cmd /k powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-xiaohu.ps1"
node start.mjs --open %*
if errorlevel 1 pause
exit /b
:nonode
echo.
echo   Please install Node.js 20 or newer first, then double-click this file again.
echo   The download page will open now: https://nodejs.org/
echo.
start "" "https://nodejs.org/"
pause
