@echo off
setlocal EnableExtensions
title PLATWFC - LOCAL SERVER

set "ROOT=%~dp0"
set "SERVER_DIR=%ROOT%server"
set "SERVER_FILE=%SERVER_DIR%\server.js"
set "PACKAGE_FILE=%SERVER_DIR%\package.json"

echo.
echo  ========================================
echo       PLATWFC - LOCAL SERVER
echo  ========================================
echo.
echo Launcher: "%~f0"
echo Project:  "%ROOT%"
echo Server:   "%SERVER_DIR%"
echo.

if not exist "%SERVER_FILE%" (
  echo ERROR: server.js was not found.
  echo Expected file: "%SERVER_FILE%"
  echo.
  echo Make sure this folder contains a "server" folder
  echo with server.js and package.json inside it.
  echo Project files:
  echo https://github.com/voloda06346/platwfc-2-5d-platformer/tree/main/server
  echo.
  pause
  exit /b 1
)

if not exist "%PACKAGE_FILE%" (
  echo ERROR: package.json was not found.
  echo Expected file: "%PACKAGE_FILE%"
  pause
  exit /b 1
)

echo.
echo Checking for PLATWFC updates...
call :check_for_updates
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js was not found in PATH.
  echo Install Node.js 20 or newer, then reopen this launcher.
  start "" "https://nodejs.org/"
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: npm was not found in PATH.
  pause
  exit /b 1
)

echo.
echo Changing directory to the server folder...
pushd "%SERVER_DIR%"
if errorlevel 1 (
  echo ERROR: Could not enter the server folder.
  echo Folder: "%SERVER_DIR%"
  pause
  exit /b 1
)

echo Installing/checking dependencies with npm install...
call npm install
if errorlevel 1 goto :install_failed

if not exist "node_modules\ws" (
  popd
  echo ERROR: The ws package is missing after npm install.
  pause
  exit /b 1
)

echo.
echo Starting PLATWFC directly with Node.js...
echo Health:    http://localhost:8080/health
echo WebSocket: ws://localhost:8080/ws
echo Keep this window open. Press Ctrl+C to stop.
echo.

node "%SERVER_FILE%"
set "SERVER_EXIT=%ERRORLEVEL%"
popd

echo.
echo PLATWFC stopped with exit code %SERVER_EXIT%.
pause
exit /b %SERVER_EXIT%

:install_failed
set "INSTALL_EXIT=%ERRORLEVEL%"
popd
echo.
echo ERROR: Dependency installation failed with code %INSTALL_EXIT%.
echo Check that server\package.json exists and that internet access works.
pause
exit /b %INSTALL_EXIT%

:check_for_updates
if not exist "%ROOT%UPDATE-PLATWFC.bat" exit /b 0
where curl.exe >nul 2>nul
if errorlevel 1 (
  echo Auto-update check skipped: curl.exe is not available.
  exit /b 0
)

set "UPDATE_JSON=%TEMP%\PLATWFC-check-%RANDOM%-%RANDOM%.json"
set "LATEST_SHA="
curl.exe --fail --location --silent --show-error --connect-timeout 8 --max-time 18 -H "User-Agent: PLATWFC-AutoUpdater" -H "Accept: application/vnd.github+json" "https://api.github.com/repos/voloda06346/platwfc-2-5d-platformer/commits/main" --output "%UPDATE_JSON%" >nul 2>nul
if errorlevel 1 (
  if exist "%UPDATE_JSON%" del /q "%UPDATE_JSON%" >nul 2>nul
  echo GitHub is unavailable. Continuing with the installed version.
  exit /b 0
)

for /f "tokens=2 delims=:, " %%A in ('findstr /i /c:"sha" "%UPDATE_JSON%"') do if not defined LATEST_SHA set "LATEST_SHA=%%~A"
del /q "%UPDATE_JSON%" >nul 2>nul
if not defined LATEST_SHA (
  echo Could not read the GitHub build identifier. Skipping update check.
  exit /b 0
)

set "CURRENT_SHA="
if exist "%ROOT%PLATWFC-BUILD.txt" set /p CURRENT_SHA=<"%ROOT%PLATWFC-BUILD.txt"
if /i "%LATEST_SHA%"=="%CURRENT_SHA%" (
  echo PLATWFC is up to date: %LATEST_SHA:~0,7%
  exit /b 0
)

echo.
echo  A NEW PLATWFC BUILD IS AVAILABLE!
echo  Installed: %CURRENT_SHA%
echo  Latest:    %LATEST_SHA:~0,7%
echo.
choice /c YN /n /m "Download and install the update now? [Y/N] "
if errorlevel 2 (
  echo Update postponed. You can run UPDATE-PLATWFC.bat any time.
  exit /b 0
)

call "%ROOT%UPDATE-PLATWFC.bat" --no-pause
if errorlevel 1 (
  echo Auto-update did not complete. The installed project was kept.
  exit /b 0
)
echo Update installed. Continuing launcher startup...
exit /b 0
