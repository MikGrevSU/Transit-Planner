@echo off
setlocal
cd /d "%~dp0"
call demo.bat -Admin %*
exit /b %errorlevel%
