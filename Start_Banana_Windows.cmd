@echo off
cd /d "%~dp0"
echo Banana Imperium 2.0.0  ^|  http://127.0.0.1:4173/
echo Leave this window open while playing. Close it to stop serving the game.
where py >nul 2>nul
if errorlevel 1 (
  python tools\serve-dist.py --open
) else (
  py -3 tools\serve-dist.py --open
)
if errorlevel 1 pause
