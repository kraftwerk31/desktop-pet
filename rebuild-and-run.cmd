@echo off
setlocal
cd /d "%~dp0"
call npm run package:test
if errorlevel 1 (
  echo Build or tests failed. The EXE was not updated successfully.
  pause
  exit /b 1
)
start "" "%~dp0dist\CatOnWatch.exe"
endlocal
