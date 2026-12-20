@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22+ from nodejs.org and retry. & pause & exit /b 1)
node server.cjs
pause
