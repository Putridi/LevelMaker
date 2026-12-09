@echo off
rem Builds the Terrain Tool Studio native plugin and installs it, either into the engine (every project on that
rem engine gets it) or into one Unreal project. The plugin it installs holds the Python commands too (Tools menu).
rem Double-click it (or use Unreal > Install native Unreal plugin in the desktop app). The first time it asks for the
rem engine folder and where to install; after that it remembers and you just press Enter.
rem Or run:  BUILD_NATIVE.bat "F:\UE_5.8" "" engine          (all projects on that engine)
rem      or  BUILD_NATIVE.bat "F:\UE_5.8" "H:\Projects\test"   (one project)
rem The engine folder contains Engine\Build\BatchFiles\RunUAT.bat. The project is its folder or its .uproject file.
rem This first half is written flat (labels and goto, no nested brackets) so that a stray bracket or quote in a path
rem or answer cannot break the parsing of a whole block.
setlocal EnableExtensions EnableDelayedExpansion

set "STORE=%LOCALAPPDATA%\TerrainToolStudio"
if not exist "%STORE%" mkdir "%STORE%" >nul 2>&1
set "SET=%STORE%\ttsn_settings.txt"
set "LOG=%STORE%\build_log.txt"
set "WAIT=pause"
if "%TTSN_NOPAUSE%"=="1" set "WAIT=rem"

set "ENGINE="
set "PROJECT="
set "MODE="
if exist "%SET%" for /f "usebackq tokens=1,* delims==" %%a in ("%SET%") do call :readsetting "%%a" "%%b"

set "A1=%~1"
set "A2=%~2"
set "A3=%~3"
set "A4=%~4"
if defined A1 set "ENGINE=%A1%"
if defined A1 set "MODE=project"
if defined A2 set "PROJECT=%A2%"
if /I "%A3%"=="engine" set "MODE=engine"
if not defined MODE set "MODE=engine"

rem guess the engine in the usual launcher places
if not defined ENGINE for /d %%d in ("%ProgramFiles%\Epic Games\UE_5*") do set "ENGINE=%%d"

if defined A1 goto :haveengine
set "ANS="
set /p "ANS=Engine folder [%ENGINE%]: "
if defined ANS set "ENGINE=%ANS%"
:haveengine
if not defined ENGINE goto :noengine
set "ENGINE=%ENGINE:"=%"
if "%ENGINE:~-1%"=="\" set "ENGINE=%ENGINE:~0,-1%"

set "UAT=%ENGINE%\Engine\Build\BatchFiles\RunUAT.bat"
if exist "%UAT%" goto :uatok
:noengine
echo.
echo CANNOT FIND  %UAT%
echo Type only the folder of your Unreal Engine, for example F:\UE_5.8
echo It must contain Engine\Build\BatchFiles\RunUAT.bat
%WAIT%
exit /b 1
:uatok

if defined A1 goto :modeok
echo.
echo Where should the plugin go?
echo   E = into the engine: every project on this engine gets it ^(recommended^)
echo   P = into one project only
set "ANS="
set /p "ANS=E or P [%MODE%]: "
if /I "%ANS%"=="E" set "MODE=engine"
if /I "%ANS%"=="P" set "MODE=project"
:modeok

if /I not "%MODE%"=="project" goto :projectdone
if defined A2 goto :projectdone
set "ANS="
set /p "ANS=Unreal project folder or .uproject, blank = do not install [%PROJECT%]: "
if defined ANS set "PROJECT=%ANS%"
:projectdone
if defined PROJECT set "PROJECT=%PROJECT:"=%"
set "PROJDIR="
if /I not "%MODE%"=="project" goto :projdirdone
if not defined PROJECT goto :projdirdone
if exist "%PROJECT%\" set "PROJDIR=%PROJECT%"
if defined PROJDIR goto :projdirtrim
if not exist "%PROJECT%" goto :projbad
for %%p in ("%PROJECT%") do set "PROJDIR=%%~dpp"
:projdirtrim
if "%PROJDIR:~-1%"=="\" set "PROJDIR=%PROJDIR:~0,-1%"
goto :projdirdone
:projbad
echo Could not find that project: %PROJECT%
%WAIT%
exit /b 1
:projdirdone

>"%SET%" echo ENGINE=%ENGINE%
>>"%SET%" echo PROJECT=%PROJECT%
>>"%SET%" echo MODE=%MODE%

rem an engine install writes under the engine folder, which for a launcher install is in Program Files:
rem check now (before the long build) and ask Windows for administrator rights if needed
set "ENGDEST=%ENGINE%\Engine\Plugins\Marketplace\TerrainToolStudioNative"
if /I not "%MODE%"=="engine" goto :accessok
mkdir "%ENGINE%\Engine\Plugins\Marketplace" >nul 2>&1
set "PROBE=%ENGINE%\Engine\Plugins\Marketplace\tts_write_test.txt"
2>nul >"%PROBE%" echo test
if not exist "%PROBE%" goto :needadmin
del "%PROBE%" >nul 2>&1
goto :accessok
:needadmin
if /I "%A4%"=="elevated" goto :stillnoaccess
echo The engine folder needs administrator rights. Windows will ask you to allow it...
set "TTSN_BAT=%~f0"
set "TTSN_ENG=%ENGINE%"
powershell -NoProfile -Command "$q=[char]34; Start-Process cmd.exe -Verb RunAs -ArgumentList ('/k ' + $q + $q + $env:TTSN_BAT + $q + ' ' + $q + $env:TTSN_ENG + $q + ' ' + $q + $q + ' engine elevated' + $q)"
echo A second window with the build should open now. If Windows asked for permission and you said No, run this again and say Yes.
echo If no second window appears, right-click BUILD_NATIVE.bat and choose Run as administrator.
pause
exit /b 0
:stillnoaccess
echo Cannot write to %ENGINE%\Engine\Plugins even as administrator.
%WAIT%
exit /b 1
:accessok

set "SRC=%~dp0"
set "WORK=%SystemDrive%\TTSN_build"
rem the Python half lives next to this folder in the repository and in the installed program
set "PYSRC=%~dp0..\..\plugin\TerrainToolStudio\Content\Python\terraintool.py"
set "PYINIT=%~dp0..\..\plugin\TerrainToolStudio\Content\Python\init_unreal.py"
echo.
echo Engine  : %ENGINE%
if /I "%MODE%"=="engine" (echo Install : %ENGDEST%  ^(all projects^)) else (echo Project : %PROJDIR%)
echo Log     : %LOG%
echo.

rem fresh short-path copy, without any earlier build output
if exist "%WORK%" rmdir /S /Q "%WORK%"
mkdir "%WORK%\Plugin" >nul 2>&1
robocopy "%SRC%." "%WORK%\Plugin" /E /XD Built Intermediate Binaries Saved /XF build_log.txt ttsn_settings.txt /NFL /NDL /NJH /NJS /NP >nul
rem bundle the Python half (terraintool.py, and init_unreal.py for the Tools menu) so this one plugin is all you need
mkdir "%WORK%\Plugin\Content\Python" >nul 2>&1
copy /Y "%PYSRC%" "%WORK%\Plugin\Content\Python\" >nul
if exist "%PYINIT%" copy /Y "%PYINIT%" "%WORK%\Plugin\Content\Python\" >nul
if not exist "%WORK%\Plugin\Content\Python\terraintool.py" (
  echo Could not find terraintool.py at %PYSRC%
  echo Keep the whole desktop folder together ^(plugin and plugin_native side by side^).
  %WAIT%
  exit /b 1
)
if not exist "%WORK%\Plugin\TerrainToolStudioNative.uplugin" (
  echo Could not copy the plugin to %WORK%. Is the drive writable?
  %WAIT%
  exit /b 1
)

rem the editor locks the plugin's dll while it runs
tasklist /FI "IMAGENAME eq UnrealEditor.exe" 2>nul | find /I "UnrealEditor.exe" >nul
if not errorlevel 1 (
  echo Unreal Editor is running. Close it now so the new plugin can be installed, then
  %WAIT%
)

rem an earlier engine copy is moved out of the engine while building (two plugins with one name can clash),
rem and put back if the build fails
set "MOVED="
if /I "%MODE%"=="engine" if exist "%ENGDEST%\TerrainToolStudioNative.uplugin" (
  robocopy "%ENGDEST%" "%WORK%\Previous" /E /MOVE /NFL /NDL /NJH /NJS /NP >nul
  if exist "%ENGDEST%" rmdir /S /Q "%ENGDEST%"
  set "MOVED=1"
)

echo Building. This takes a few minutes and prints a lot. Please wait...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "& '%UAT%' BuildPlugin -Plugin='%WORK%\Plugin\TerrainToolStudioNative.uplugin' -Package='%WORK%\Built' -TargetPlatforms=Win64 2>&1 | Tee-Object -FilePath '%LOG%'; exit $LASTEXITCODE"
set "RESULT=%ERRORLEVEL%"

echo.
echo ------------------------------------------------------------
if not "%RESULT%"=="0" goto :failed
if not exist "%WORK%\Built\Binaries" goto :failed

echo BUILD SUCCEEDED.
if /I "%MODE%"=="engine" goto :engine
if "%PROJDIR%"=="" (
  echo The finished plugin is in:  %WORK%\Built
  echo Run this again with a project to install it, or copy the CONTENTS of that folder into
  echo   YourProject\Plugins\TerrainToolStudioNative\
  %WAIT%
  exit /b 0
)
set "DEST=%PROJDIR%\Plugins\TerrainToolStudioNative"
if exist "%DEST%" rmdir /S /Q "%DEST%"
mkdir "%DEST%" >nul 2>&1
robocopy "%WORK%\Built" "%DEST%" /E /XD Intermediate /NFL /NDL /NJH /NJS /NP >nul
if not exist "%DEST%\TerrainToolStudioNative.uplugin" (
  echo Built, but copying into %DEST% failed. Copy the CONTENTS of %WORK%\Built there yourself.
  %WAIT%
  exit /b 1
)
echo INSTALLED into %DEST%
echo Open your project in Unreal. The Terrain Tool button is in the toolbar.
%WAIT%
exit /b 0

:engine
rem engine plugins are switched on in every project only when the .uplugin says so
powershell -NoProfile -ExecutionPolicy Bypass -Command "$f='%WORK%\Built\TerrainToolStudioNative.uplugin'; $j=Get-Content -Raw -LiteralPath $f | ConvertFrom-Json; $j | Add-Member -Force NoteProperty EnabledByDefault $true; $j | Add-Member -Force NoteProperty Installed $true; $j | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $f -Encoding UTF8"
if exist "%ENGDEST%" rmdir /S /Q "%ENGDEST%"
mkdir "%ENGDEST%" >nul 2>&1
robocopy "%WORK%\Built" "%ENGDEST%" /E /XD Intermediate /NFL /NDL /NJH /NJS /NP >nul
if not exist "%ENGDEST%\TerrainToolStudioNative.uplugin" (
  echo Built, but copying into %ENGDEST% failed. Run this again as administrator,
  echo or copy the CONTENTS of %WORK%\Built there yourself.
  %WAIT%
  exit /b 1
)
rem the Python-only plugin would add the same menu twice: this plugin already holds it
for %%d in ("%ENGINE%\Engine\Plugins\Marketplace\TerrainToolStudio" "%ENGINE%\Engine\Plugins\TerrainToolStudio") do if exist "%%~d\TerrainToolStudio.uplugin" (
  rmdir /S /Q "%%~d"
  echo Removed the older Python-only plugin from %%~d ^(this one includes it^).
)
echo INSTALLED into %ENGDEST%
echo Every project on this engine now has it. Open any project: the Terrain Tool button is in the
echo main toolbar and the commands are under Tools ^> Terrain Tool Studio.
echo.
echo If a project has its own copy in YourProject\Plugins\TerrainToolStudioNative (or TerrainToolStudio),
echo delete that copy: a project copy is used instead of the engine one.
if not "%PROJECT%"=="" (
  set "OLDP=%PROJECT%"
  if not exist "!OLDP!\" for %%p in ("!OLDP!") do set "OLDP=%%~dpp"
  if "!OLDP:~-1!"=="\" set "OLDP=!OLDP:~0,-1!"
  if exist "!OLDP!\Plugins\TerrainToolStudioNative" echo   Found one in: !OLDP!\Plugins\TerrainToolStudioNative
  if exist "!OLDP!\Plugins\TerrainToolStudio" echo   Found one in: !OLDP!\Plugins\TerrainToolStudio
)
%WAIT%
exit /b 0

:failed
echo BUILD FAILED  (code %RESULT%).
if "%MOVED%"=="1" (
  robocopy "%WORK%\Previous" "%ENGDEST%" /E /NFL /NDL /NJH /NJS /NP >nul
  echo The plugin that was installed before has been put back.
)
echo.
echo The error lines were:
powershell -NoProfile -Command "Get-Content -LiteralPath '%LOG%' | Select-String -Pattern 'error C','error LNK','error :','Error:','fatal error' | ForEach-Object { $_.Line }"
echo.
echo The whole output is saved in:  %LOG%
echo Send me the lines above (or that file) and I will fix them.
%WAIT%
exit /b 1

:readsetting
if /I "%~1"=="ENGINE" set "ENGINE=%~2"
if /I "%~1"=="PROJECT" set "PROJECT=%~2"
if /I "%~1"=="MODE" set "MODE=%~2"
goto :eof
