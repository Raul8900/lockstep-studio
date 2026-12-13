@echo off
setlocal
set "REPO=%~dp0.."
if exist "%LOCALAPPDATA%\Microsoft\WinGet\Links" set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%"
for /d %%P in ("%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_*") do (
  for /d %%B in ("%%P\ffmpeg-*") do if exist "%%B\bin" set "PATH=%%B\bin;%PATH%"
)
for /d %%D in ("%REPO%\.agents\tools\fluidsynth\*") do if exist "%%D\bin" set "PATH=%%D\bin;%PATH%"
if not defined LOCKSTEP_CHROMIUM_ARGS set "LOCKSTEP_CHROMIUM_ARGS=--force_high_performance_gpu"
"C:\Program Files\Git\bin\bash.exe" "%REPO%\bin\lockstep" %*
exit /b %ERRORLEVEL%
