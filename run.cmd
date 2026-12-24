@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
set "NODE_CMD=node.exe"
if exist "%~dp0runtime\node.exe" set "NODE_CMD=%~dp0runtime\node.exe"
"%NODE_CMD%" -e "process.exit(process.versions.node.split('.')[0] === '24' ? 0 : 1)" >nul 2>&1
if errorlevel 1 goto :neednode
if not defined PORTAL_HOST set "PORTAL_HOST=127.0.0.1"
"%NODE_CMD%" server.js %*
set "RC=%errorlevel%"
popd
exit /b %RC%
:neednode
echo Install Node.js 24 LTS and try again. 1>&2
popd
exit /b 1
