@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\Update-PropertyDesk.ps1" %*
exit /b %ERRORLEVEL%
