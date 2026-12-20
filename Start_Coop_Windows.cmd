@echo off
setlocal
cd /d "%~dp0"
echo Banana Imperium 4.0.0  ^|  NOVARIUS
echo Keep this window open while playing. Close it to stop serving the game.
set "BI_NODE=node"
where node.exe >nul 2>nul
if errorlevel 1 (
  set "BI_NODE="
  if exist "%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" set "BI_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
)
if not defined BI_NODE (
  echo Install Node.js 22.12 or later and run again.
  pause
  exit /b 1
)
"%BI_NODE%" server\coop.mjs --lan
if errorlevel 1 pause
