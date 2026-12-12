@echo off
setlocal
set "bash_path=%ProgramFiles%\Git\bin\bash.exe"
if not exist "%bash_path%" set "bash_path=%LocalAppData%\Programs\Git\bin\bash.exe"
if not exist "%bash_path%" (
  echo Git Bash is required. Run bash bin/lockstep from Git Bash if installed elsewhere. 1>&2
  exit /b 1
)
"%bash_path%" "%~dp0bin\lockstep" %*
exit /b %errorlevel%
