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
if defined BI_NODE (
  "%BI_NODE%" server\coop.mjs --static --open
) else (
  where py.exe >nul 2>nul
  if errorlevel 1 (
    python tools\serve-dist.py --open
  ) else (
    py -3 tools\serve-dist.py --open
  )
)
if errorlevel 1 pause
