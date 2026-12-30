@echo off
cd /d "%~dp0"
if not "%CANVAS_PORT%"=="4180" set "CANVAS_PORT=5678"
echo AI Canvas Studio - http://127.0.0.1:%CANVAS_PORT%/ai-canvas/
echo Mantenha esta janela aberta. Para sair, pressione Ctrl+C.
node server.mjs
if errorlevel 1 pause
