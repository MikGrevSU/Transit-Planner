@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0scripts\Run.ps1" -Demo -OpenBrowser %*
if errorlevel 1 (
    pause
    exit /b 1
)
