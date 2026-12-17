@echo off
cd /d "%~dp0"
where node > nul 2>nul || (echo Install Node.js 20+ then run again. & pause & exit /b 1)
node server\coop.mjs --lan
pause
