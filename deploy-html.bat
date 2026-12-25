@echo off
REM Deploy-Helper: kopiert die aktuelle V18_0 aus dem Vault ins git-Repo
REM Quelle = Vault-SERVER-Ordner (Single Source of Truth fuer den Deploy-Stand)
set SRC=C:\Users\Elitebook\Documents\Obsidian Vault\Phoenix Brain\01_BRAIN\PROJEKTE\DARTS\DARTS_APP\SERVER
set VER=DARTS_APP_V20_3_7.html

echo Kopiere %VER% ...
copy /Y "%SRC%\%VER%" "%~dp0%VER%" >nul
copy /Y "%SRC%\%VER%" "%~dp0public\index.html" >nul
REM Begleitdateien der App (#071): sw.js VERSION bei jedem Release mitzaehlen
xcopy /Y /E /I "%SRC%\..\VERSIONEN\PWA" "%~dp0public" >nul

if %errorlevel%==0 (
    echo OK aktualisiert: %VER%, public\index.html
    echo Naechste Schritte: git add public %VER% ^&^& git commit -m "deploy V20.3.7" ^&^& git push
) else (
    echo FEHLER beim Kopieren — pruefe Pfad %SRC%
)
pause
