@echo off
rem Builds the Terrain Tool Studio native plugin and installs it into your Unreal project.
rem Double-click it. The first time it asks for the engine folder and your project; after that it remembers
rem both (ttsn_settings.txt) and you just press Enter. You can also run:  BUILD_NATIVE.bat "F:\UE_5.8" "H:\Projects\test"
rem The engine folder contains Engine\Build\BatchFiles\RunUAT.bat. The project is its folder or its .uproject file.
setlocal EnableExtensions EnableDelayedExpansion

set "SET=%~dp0ttsn_settings.txt"
set "ENGINE=" & set "PROJECT="
if exist "%SET%" (
  for /f "usebackq tokens=1,* delims==" %%a in ("%SET%") do (
    if /I "%%a"=="ENGINE" set "ENGINE=%%b"
    if /I "%%a"=="PROJECT" set "PROJECT=%%b"
  )
)
if not "%~1"=="" set "ENGINE=%~1"
if not "%~2"=="" set "PROJECT=%~2"

rem guess the engine in the usual launcher places
if "%ENGINE%"=="" for /d %%d in ("%ProgramFiles%\Epic Games\UE_5*") do set "ENGINE=%%d"

if "%~1"=="" (
  set "ANS="
  set /p "ANS=Engine folder [!ENGINE!]: "
  if not "!ANS!"=="" set "ENGINE=!ANS!"
)
set "ENGINE=%ENGINE:"=%"
if "%ENGINE:~-1%"=="\" set "ENGINE=%ENGINE:~0,-1%"

set "UAT=%ENGINE%\Engine\Build\BatchFiles\RunUAT.bat"
if not exist "%UAT%" (
  echo.
  echo CANNOT FIND  %UAT%
  echo The engine folder must contain Engine\Build\BatchFiles\RunUAT.bat
  pause
  exit /b 1
)

if "%~2"=="" (
  set "ANS="
  set /p "ANS=Unreal project folder or .uproject (blank = do not install) [!PROJECT!]: "
  if not "!ANS!"=="" set "PROJECT=!ANS!"
)
set "PROJECT=%PROJECT:"=%"
set "PROJDIR="
if not "%PROJECT%"=="" (
  if exist "%PROJECT%\" (set "PROJDIR=%PROJECT%") else if exist "%PROJECT%" (for %%p in ("%PROJECT%") do set "PROJDIR=%%~dpp")
  if "!PROJDIR!"=="" (
    echo Could not find that project: %PROJECT%
    pause
    exit /b 1
  )
  if "!PROJDIR:~-1!"=="\" set "PROJDIR=!PROJDIR:~0,-1!"
)
(
  echo ENGINE=%ENGINE%
  echo PROJECT=%PROJECT%
) > "%SET%"

set "SRC=%~dp0"
set "WORK=%SystemDrive%\TTSN_build"
set "LOG=%~dp0build_log.txt"
echo.
echo Engine  : %ENGINE%
echo Project : %PROJDIR%
echo Log     : %LOG%
echo.

rem fresh short-path copy, without any earlier build output
if exist "%WORK%" rmdir /S /Q "%WORK%"
mkdir "%WORK%\Plugin" >nul 2>&1
robocopy "%SRC%." "%WORK%\Plugin" /E /XD Built Intermediate Binaries Saved /XF build_log.txt ttsn_settings.txt /NFL /NDL /NJH /NJS /NP >nul
rem bundle the Python half (terraintool.py) so this one plugin is all a project needs
mkdir "%WORK%\Plugin\Content\Python" >nul 2>&1
copy /Y "%~dp0..\plugin\TerrainToolStudio\Content\Python\terraintool.py" "%WORK%\Plugin\Content\Python\" >nul
if not exist "%WORK%\Plugin\Content\Python\terraintool.py" (
  echo Could not find ..\plugin\TerrainToolStudio\Content\Python\terraintool.py next to this folder. Keep the whole desktop folder together.
  pause
  exit /b 1
)
if not exist "%WORK%\Plugin\TerrainToolStudioNative.uplugin" (
  echo Could not copy the plugin to %WORK%. Is the drive writable?
  pause
  exit /b 1
)

rem the editor locks the plugin's dll while it runs
tasklist /FI "IMAGENAME eq UnrealEditor.exe" 2>nul | find /I "UnrealEditor.exe" >nul
if not errorlevel 1 (
  echo Unreal Editor is running. Close it now so the new plugin can be installed, then
  pause
)

echo Building. This takes a few minutes and prints a lot. Please wait...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "& '%UAT%' BuildPlugin -Plugin='%WORK%\Plugin\TerrainToolStudioNative.uplugin' -Package='%WORK%\Built' -TargetPlatforms=Win64 2>&1 | Tee-Object -FilePath '%LOG%'; exit $LASTEXITCODE"
set "RESULT=%ERRORLEVEL%"

echo.
echo ------------------------------------------------------------
if not "%RESULT%"=="0" goto :failed
if not exist "%WORK%\Built\Binaries" goto :failed

if exist "%~dp0Built" rmdir /S /Q "%~dp0Built"
robocopy "%WORK%\Built" "%~dp0Built" /E /NFL /NDL /NJH /NJS /NP >nul
echo BUILD SUCCEEDED.
if "%PROJDIR%"=="" (
  echo The finished plugin is in:  %~dp0Built
  echo Run this again with a project to install it, or copy the CONTENTS of Built into
  echo   YourProject\Plugins\TerrainToolStudioNative\
  pause
  exit /b 0
)
set "DEST=%PROJDIR%\Plugins\TerrainToolStudioNative"
if exist "%DEST%" rmdir /S /Q "%DEST%"
mkdir "%DEST%" >nul 2>&1
robocopy "%~dp0Built" "%DEST%" /E /XD Intermediate /NFL /NDL /NJH /NJS /NP >nul
if not exist "%DEST%\TerrainToolStudioNative.uplugin" (
  echo Built, but copying into %DEST% failed. Copy the CONTENTS of %~dp0Built there yourself.
  pause
  exit /b 1
)
echo INSTALLED into %DEST%
echo Open your project in Unreal. The Terrain Tool button is in the toolbar.
pause
exit /b 0

:failed
echo BUILD FAILED  (code %RESULT%).
echo.
echo The error lines were:
powershell -NoProfile -Command "Get-Content -LiteralPath '%LOG%' | Select-String -Pattern 'error C','error LNK','error :','Error:','fatal error' | ForEach-Object { $_.Line }"
echo.
echo The whole output is saved in:  %LOG%
echo Send me the lines above (or that file) and I will fix them.
pause
exit /b 1
