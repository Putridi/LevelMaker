@echo off
rem Opens Terrain Tool Studio in its own window using Edge or Chrome, or in your normal browser if neither is found.
setlocal
set "PAGE=%~dp0app\index.html"
set "URL=file:///%PAGE:\=/%"
set "URL=%URL: =%20%"
for %%B in ("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe") do (
  if exist %%B (start "" %%B "--app=%URL%" & exit /b)
)
start "" "%PAGE%"
