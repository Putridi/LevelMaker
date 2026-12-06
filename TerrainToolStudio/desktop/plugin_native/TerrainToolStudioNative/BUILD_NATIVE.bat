@echo off
rem Builds the plugin for your engine. Run it once, from this folder, or drag the engine folder onto it.
rem Usage: BUILD_NATIVE.bat "F:\OHDcoreModKit\HDEngine"
if "%~1"=="" ( echo Usage: BUILD_NATIVE.bat "F:\OHDcoreModKit\HDEngine" & exit /b 1 )
set ENGINE=%~1
set OUT=%~dp0Built
call "%ENGINE%\Engine\Build\BatchFiles\RunUAT.bat" BuildPlugin -Plugin="%~dp0TerrainToolStudioNative.uplugin" -Package="%OUT%" -TargetPlatforms=Win64 -Rocket
if errorlevel 1 ( echo BUILD FAILED. Copy the red error lines and send them back. & exit /b 1 )
xcopy /E /I /Y "%OUT%" "%ENGINE%\Engine\Plugins\TerrainToolStudioNative"
echo Done. Restart Unreal.
