@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0])<18?1:0)" >nul 2>nul
if not errorlevel 1 (
  node .\Server\rooms.mjs --open
  goto done
)
py -3 -V >nul 2>nul
if not errorlevel 1 (
  py -3 .\Server\local.py --open
  goto done
)
python -V >nul 2>nul
if not errorlevel 1 (
  python .\Server\local.py --open
  goto done
)
echo Install Node.js 18 or newer, or Python 3. You can also use the separate Windows player.
:done
if errorlevel 1 pause
endlocal

