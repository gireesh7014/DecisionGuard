@echo off
setlocal
cd /d "%~dp0"
set "PATH=%~dp0.tools\node_modules\node\bin;%~dp0.tools\node_modules\.bin;%~dp0node_modules\.bin;%PATH%"
if /I "%~1"=="forge" goto forge
if /I "%~1"=="check" goto check
if /I "%~1"=="build" goto build
if /I "%~1"=="browser" goto browser
if /I "%~1"=="demo" goto demo
echo Use decisionguard.cmd demo, check, browser, build or forge [command].
exit /b 1

:forge
set "FORGE_DISABLE_ANALYTICS=1"
call forge.cmd %2 %3 %4 %5 %6 %7 %8 %9
exit /b %errorlevel%

:check
call tsc.cmd --noEmit
if errorlevel 1 exit /b 1
call tsx.cmd --test tests/*.test.ts
if errorlevel 1 exit /b 1
:build
call vite.cmd build
exit /b %errorlevel%

:browser
call tsx.cmd tests/browser.ts
exit /b %errorlevel%

:demo
call vite.cmd --mode preview-local --host 127.0.0.1
exit /b %errorlevel%
