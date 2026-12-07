@echo off
rem Builds the Terrain Tool Studio native plugin for one engine version.
rem   .\BUILD_NATIVE.bat "F:\UE_5.8"
rem or just double-click it and type the engine folder when asked.
rem The engine folder is the one that contains Engine\Build\BatchFiles\RunUAT.bat
rem It copies the plugin to a short folder first (long paths break UnrealBuildTool), builds there,
rem shows the progress, saves everything to build_log.txt beside this file, and lists the errors at the end.
setlocal EnableExtensions

set "ENGINE=%~1"
if "%ENGINE%"=="" set /p "ENGINE=Engine folder (for example F:\UE_5.8): "
set "ENGINE=%ENGINE:"=%"
if "%ENGINE:~-1%"=="\" set "ENGINE=%ENGINE:~0,-1%"

set "UAT=%ENGINE%\Engine\Build\BatchFiles\RunUAT.bat"
echo.
echo Engine folder : %ENGINE%
if not exist "%UAT%" (
  echo.
  echo CANNOT FIND  %UAT%
  echo The engine folder must contain Engine\Build\BatchFiles\RunUAT.bat
  echo Open the folder in Explorer to check the spelling, then try again.
  pause
  exit /b 1
)

set "SRC=%~dp0"
set "WORK=%SystemDrive%\TTSN_build"
set "LOG=%~dp0build_log.txt"
echo Plugin source : %SRC%
echo Build folder  : %WORK%
echo Log file      : %LOG%
echo.

rem fresh short-path copy, without any earlier build output
if exist "%WORK%" rmdir /S /Q "%WORK%"
mkdir "%WORK%\Plugin" >nul 2>&1
robocopy "%SRC%." "%WORK%\Plugin" /E /XD Built Intermediate Binaries Saved /XF build_log.txt /NFL /NDL /NJH /NJS /NP >nul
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
echo The finished plugin is in:  %~dp0Built
echo.
echo To use it: copy the CONTENTS of that Built folder into
echo   YourProject\Plugins\TerrainToolStudioNative\
echo (or into %ENGINE%\Engine\Plugins\TerrainToolStudioNative\ for every project),
echo then restart Unreal and tick the plugin under Edit ^> Plugins.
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
