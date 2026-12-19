@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\Setup-PropertyDesk.ps1" %*
exit /b %ERRORLEVEL%
