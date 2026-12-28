@echo off
setlocal EnableExtensions DisableDelayedExpansion
rem PLATWFC-UPDATER-V3: relative-path ZIP extraction, backup, rollback and self-update.
title PLATWFC - Automatic Updater

rem Run the real updater from TEMP so UPDATE-PLATWFC.bat can update itself.
if /i "%~1"=="--no-pause" set "PLATWFC_NO_PAUSE=1"
if /i "%~1"=="--worker" goto :worker

set "ROOT=%~dp0"
set "RUNNER=%TEMP%\PLATWFC-updater-%RANDOM%-%RANDOM%.bat"
copy /b /y "%~f0" "%RUNNER%" >nul
if errorlevel 1 (
  echo ERROR: Could not prepare the temporary updater.
  if not defined PLATWFC_NO_PAUSE pause
  exit /b 1
)
call "%RUNNER%" --worker "%ROOT%"
set "RESULT=%ERRORLEVEL%"
del /q "%RUNNER%" >nul 2>nul
exit /b %RESULT%

:worker
set "ROOT=%~2"
if not defined ROOT (
  echo ERROR: The project folder was not provided.
  goto :failed
)
if not "%ROOT:~-1%"=="\" set "ROOT=%ROOT%\"

set "WORK=%TEMP%\PLATWFC-update-%RANDOM%-%RANDOM%"
set "ZIP=%WORK%\project.zip"
set "LATEST_JSON=%WORK%\latest.json"
set "LATEST_SHA="
set "ZIP_URL="
set "EXTRACT=%WORK%\extract"
set "SOURCE="
set "BACKUP="
set "ROLLBACK_NEEDED="
set "SERVER_PUSHED="

echo.
echo  ==============================================
echo        PLATWFC - AUTOMATIC GITHUB UPDATER
echo  ==============================================
echo.
echo Project: "%ROOT%"
echo Branch:  main
echo.

if not exist "%ROOT%START-PLATWFC.bat" (
  echo ERROR: START-PLATWFC.bat was not found.
  echo Place this updater in the main PLATWFC project folder.
  goto :failed
)
if not exist "%ROOT%server\server.js" (
  echo ERROR: server\server.js was not found.
  echo This folder does not look like a complete PLATWFC project.
  goto :failed
)

where curl.exe >nul 2>nul
if errorlevel 1 (
  echo ERROR: curl.exe is required. Install a supported Windows version
  echo with curl, or restore the updater after installing curl.
  goto :failed
)
rem Prefer the Windows inbox tar.exe. A Git/MSYS tar may parse C:\ paths
rem as remote-host syntax, so the archive itself is passed by relative path.
set "TAR_EXE="
if exist "%SystemRoot%\System32\tar.exe" set "TAR_EXE=%SystemRoot%\System32\tar.exe"
if not defined TAR_EXE (
  for /f "delims=" %%T in ('where tar.exe 2^>nul') do if not defined TAR_EXE set "TAR_EXE=%%~fT"
)
if not defined TAR_EXE (
  echo ERROR: No compatible tar.exe was found.
  echo Windows 10/11 normally includes tar.exe in System32.
  goto :failed
)
where robocopy.exe >nul 2>nul
if errorlevel 1 (
  echo ERROR: Robocopy was not found on this Windows installation.
  goto :failed
)

mkdir "%WORK%" >nul 2>nul
if not exist "%WORK%" (
  echo ERROR: Could not create the temporary update folder.
  goto :failed
)

echo [1/6] Checking the latest GitHub build...
curl.exe --fail --location --silent --show-error --retry 3 --retry-delay 2 --connect-timeout 15 --max-time 45 -H "User-Agent: PLATWFC-Updater" -H "Accept: application/vnd.github+json" "https://api.github.com/repos/voloda06346/platwfc-2-5d-platformer/commits/main" --output "%LATEST_JSON%"
if errorlevel 1 (
  echo ERROR: Could not read the latest GitHub commit.
  goto :failed
)
for /f "tokens=2 delims=:, " %%A in ('findstr /i /c:"sha" "%LATEST_JSON%"') do if not defined LATEST_SHA set "LATEST_SHA=%%~A"
if not defined LATEST_SHA (
  echo ERROR: GitHub did not return a valid commit identifier.
  goto :failed
)
set "ZIP_URL=https://codeload.github.com/voloda06346/platwfc-2-5d-platformer/zip/%LATEST_SHA%"
echo Latest build: %LATEST_SHA%
echo Downloading that exact build from GitHub...
curl.exe --fail --location --silent --show-error --retry 4 --retry-delay 2 --connect-timeout 20 --max-time 300 -H "User-Agent: PLATWFC-Updater" "%ZIP_URL%" --output "%ZIP%"
if errorlevel 1 (
  echo ERROR: GitHub download failed. Check the internet connection.
  goto :failed
)
if not exist "%ZIP%" (
  echo ERROR: The ZIP archive was not created.
  goto :failed
)
for %%Z in ("%ZIP%") do if %%~zZ LSS 4096 (
  echo ERROR: The downloaded archive is unexpectedly small.
  goto :failed
)

echo [2/6] Verifying and extracting the archive...
rem Use relative archive and extraction paths to avoid tar's "host:file"
rem interpretation of Windows drive letters such as C:\.
pushd "%WORK%"
if errorlevel 1 (
  echo ERROR: Could not enter the temporary update folder.
  goto :failed
)
"%TAR_EXE%" -tf "project.zip" > "archive-list.txt" 2> "archive-check-error.txt"
set "ARCHIVE_CHECK_EXIT=%ERRORLEVEL%"
if not "%ARCHIVE_CHECK_EXIT%"=="0" (
  echo ERROR: The ZIP could not be inspected by the selected tar.exe.
  if exist "archive-check-error.txt" type "archive-check-error.txt"
  popd
  goto :failed
)
mkdir "extract" >nul 2>nul
"%TAR_EXE%" -xf "project.zip" -C "extract" 2> "archive-extract-error.txt"
set "ARCHIVE_EXTRACT_EXIT=%ERRORLEVEL%"
if not "%ARCHIVE_EXTRACT_EXIT%"=="0" (
  echo ERROR: The ZIP was listed, but tar.exe could not extract it.
  if exist "archive-extract-error.txt" type "archive-extract-error.txt"
  popd
  goto :failed
)
popd

for /d %%D in ("%EXTRACT%\*") do if not defined SOURCE set "SOURCE=%%~fD"
if not defined SOURCE (
  echo ERROR: The extracted project folder was not found.
  goto :failed
)

if not exist "%SOURCE%\index.html" goto :invalid_archive
if not exist "%SOURCE%\package.json" goto :invalid_archive
if not exist "%SOURCE%\src\game.js" goto :invalid_archive
if not exist "%SOURCE%\src\animation.js" goto :invalid_archive
if not exist "%SOURCE%\src\progress.js" goto :invalid_archive
if not exist "%SOURCE%\src\performance.js" goto :invalid_archive
if not exist "%SOURCE%\src\bots.js" goto :invalid_archive
if not exist "%SOURCE%\server\server.js" goto :invalid_archive
if not exist "%SOURCE%\server\addons.js" goto :invalid_archive
if not exist "%SOURCE%\server\package.json" goto :invalid_archive
if not exist "%SOURCE%\UPDATE-PLATWFC.bat" goto :invalid_archive
findstr /C:"three.module.js" "%SOURCE%\src\game.js" >nul
if errorlevel 1 goto :invalid_archive

echo [3/6] Creating a local backup before changing files...
set "BACKUP=%ROOT%backups\before-update-%RANDOM%-%RANDOM%"
mkdir "%ROOT%backups" >nul 2>nul
if not exist "%ROOT%backups" (
  echo ERROR: Could not create the backups folder.
  goto :failed
)
mkdir "%BACKUP%" >nul 2>nul
if not exist "%BACKUP%" (
  echo ERROR: Could not create the backup folder.
  goto :failed
)

robocopy "%ROOT%" "%BACKUP%" /E /R:2 /W:1 /COPY:DAT /DCOPY:DAT /FFT /NP /NFL /NDL /XD "%ROOT%.git" "%ROOT%node_modules" "%ROOT%server\node_modules" "%ROOT%dlc-workshop" "%ROOT%logs" "%ROOT%backups" /XF ".env"
set "BACKUP_EXIT=%ERRORLEVEL%"
if %BACKUP_EXIT% GEQ 8 (
  echo ERROR: The pre-update backup could not be completed.
  echo Robocopy exit code: %BACKUP_EXIT%
  goto :failed
)

echo [4/6] Installing the new full 3D game files...
echo Preserving .env, Git data, node_modules, logs, DLC and backups.
set "ROLLBACK_NEEDED=1"
robocopy "%SOURCE%" "%ROOT%" /E /R:3 /W:2 /COPY:DAT /DCOPY:DAT /FFT /NP /TEE /XD "%ROOT%.git" "%ROOT%node_modules" "%ROOT%server\node_modules" "%ROOT%dlc-workshop" "%ROOT%logs" "%ROOT%backups" /XF ".env"
set "COPY_EXIT=%ERRORLEVEL%"
if %COPY_EXIT% GEQ 8 (
  echo ERROR: Some files could not be installed.
  echo Robocopy exit code: %COPY_EXIT%
  goto :failed
)

echo [5/6] Checking Node.js dependencies and running project tests...
where node >nul 2>nul
if errorlevel 1 goto :validation_skipped
where npm >nul 2>nul
if errorlevel 1 goto :validation_skipped
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)" >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer is required for the automated test step.
  goto :validation_skipped
)

pushd "%ROOT%server"
set "SERVER_PUSHED=1"
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo ERROR: Server dependencies could not be installed.
  goto :failed
)
call npm test
if errorlevel 1 (
  echo ERROR: Automated tests failed. The updater will restore the backup.
  goto :failed
)
popd
set "SERVER_PUSHED="

echo [6/6] Finalizing the update...
>"%ROOT%PLATWFC-BUILD.txt" echo %LATEST_SHA%
if errorlevel 1 (
  echo ERROR: Could not save the installed build identifier.
  goto :failed
)
set "ROLLBACK_NEEDED="
rmdir /s /q "%WORK%" >nul 2>nul
echo.
echo  ==============================================
echo       PLATWFC UPDATE COMPLETED SUCCESSFULLY
echo  ==============================================
echo.
echo The updater has also updated itself.
echo Backup: "%BACKUP%"
echo Kept: .env, .git, node_modules, logs and dlc-workshop.
echo.
echo Start the game with START-PLATWFC.bat.
echo Open http://localhost:8080/ and press Ctrl+F5.
echo.
if not defined PLATWFC_NO_PAUSE pause
exit /b 0

:validation_skipped
echo Node.js 20+ or npm was not found.
echo Files were updated, but dependency installation and tests were skipped.
echo Install Node.js 20+ before launching the local server.
goto :update_without_tests

:update_without_tests
if defined SERVER_PUSHED (
  popd
  set "SERVER_PUSHED="
)
goto :success_without_tests

:success_without_tests
>"%ROOT%PLATWFC-BUILD.txt" echo %LATEST_SHA%
if errorlevel 1 (
  echo ERROR: Could not save the installed build identifier.
  goto :failed
)
set "ROLLBACK_NEEDED="
rmdir /s /q "%WORK%" >nul 2>nul
echo.
echo  ==============================================
echo        PLATWFC FILE UPDATE COMPLETED
echo  ==============================================
echo.
echo Backup: "%BACKUP%"
echo Node.js validation was skipped; install Node.js 20+ to run the server.
echo The updater has updated itself. Start with START-PLATWFC.bat.
echo.
if not defined PLATWFC_NO_PAUSE pause
exit /b 0

:invalid_archive
echo ERROR: The downloaded project failed its file-structure check.
echo The update was cancelled before any project files were changed.
goto :failed

:failed
if defined SERVER_PUSHED (
  popd
  set "SERVER_PUSHED="
)
if defined ROLLBACK_NEEDED (
  echo.
  echo Restoring the previous project files from the backup...
  call :restore_backup
)
if defined WORK rmdir /s /q "%WORK%" >nul 2>nul
echo.
echo UPDATE FAILED. Read the error above.
if defined BACKUP echo Your pre-update backup is kept at: "%BACKUP%"
echo Local settings and DLC were excluded from replacement.
echo.
if not defined PLATWFC_NO_PAUSE pause
exit /b 1

:restore_backup
if not defined BACKUP exit /b 0
if not exist "%BACKUP%" exit /b 0
robocopy "%BACKUP%" "%ROOT%" /E /R:2 /W:1 /COPY:DAT /DCOPY:DAT /FFT /NP /TEE /XD "%ROOT%.git" "%ROOT%node_modules" "%ROOT%server\node_modules" "%ROOT%dlc-workshop" "%ROOT%logs" "%ROOT%backups" /XF ".env"
set "RESTORE_EXIT=%ERRORLEVEL%"
if %RESTORE_EXIT% GEQ 8 echo WARNING: Backup restoration reported an error. Keep the backup folder.
exit /b 0
