@echo off
setlocal
cd /d "%~dp0"

REM Stop only stale Python/py HTTP servers previously started for this game on port 8000.
for /f "tokens=*" %%P in ('powershell -NoProfile -ExecutionPolicy Bypass -Command "$procs=Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(python(3)?|py)\.exe$' -and $_.CommandLine -match 'http.server\s+8000' }; $procs | ForEach-Object { $_.ProcessId }"') do (
  taskkill /PID %%P /F >nul 2>nul
)

where py >nul 2>nul
if %errorlevel%==0 (
  start "RPB Server" cmd /c "py -m http.server 8000"
) else (
  start "RPB Server" cmd /c "python -m http.server 8000"
)

timeout /t 1 /nobreak >nul

REM Read the build from data/update.json so every released build gets a NEW URL.
REM This prevents Chrome from reusing an old cached index.html after an update.
set "RPB_BUILD=24.14_tier_list"
for /f "usebackq delims=" %%B in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "$j=Get-Content -Raw '%~dp0data\\update.json' | ConvertFrom-Json; if($j.build){$j.build}else{$j.version}"`) do set "RPB_BUILD=%%B"
set "RPB_TIME=%RANDOM%%RANDOM%"
REM Keep the same localStorage origin but force a fresh document on every launch.
start "RPB Game" "http://localhost:8000/?rpb_build=%RPB_BUILD%_%RPB_TIME%"
endlocal
