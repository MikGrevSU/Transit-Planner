@echo off
setlocal
cd /d "%~dp0"
dotnet test TransitPlanner.sln
set "result=%errorlevel%"
if not "%1"=="--no-pause" pause
exit /b %result%
