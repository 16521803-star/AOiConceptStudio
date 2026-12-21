@echo off
cd /d "%~dp0.."
set PYTHONUTF8=1
if not exist .voice-env\Scripts\python.exe py -3.12 -m venv .voice-env
.voice-env\Scripts\python.exe -m pip install -r voice\requirements.txt || goto fail
echo Open http://127.0.0.1:8765 when ready
.voice-env\Scripts\python.exe -m uvicorn server:app --app-dir voice --host 127.0.0.1 --port 8765
:fail
pause
