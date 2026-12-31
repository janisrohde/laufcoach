@echo off
cd /d "%~dp0"
echo Neuer Zugangscode wird erstellt. Der alte Code gilt danach nicht mehr.
call npm.cmd run code
echo.
echo Code abschreiben und sicher speichern. Danach Fenster schliessen.
pause
