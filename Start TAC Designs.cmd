@echo off
setlocal
pushd "%~dp0" || exit /b 1
if exist "runtime\node.exe" (
    "runtime\node.exe" launch.cjs
) else (
    where node.exe >nul 2>&1
    if errorlevel 1 (
        echo TAC Designs needs Node.js. Extract the full release or get Node.js from https://nodejs.org/
        pause
        exit /b 1
    )
    node.exe launch.cjs
)
set "launch_status=%errorlevel%"
popd
if not "%launch_status%"=="0" pause
exit /b %launch_status%
