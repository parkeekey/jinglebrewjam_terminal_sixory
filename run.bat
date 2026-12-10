@echo off
REM ============================================================
REM  One-click launcher for the local webapp (Next.js dev server)
REM  Usage: double-click run.bat
REM  Opens http://localhost:3000 in your default browser.
REM ============================================================

set "PORT=3000"

where next >nul 2>nul || (
    echo "Node.js is not on PATH. Install Node.js and restart this window." >nul
    pause
    exit /b 1
)

echo Starting dev server on http://localhost:%PORT% ...
start "" cmd /c "npm run dev -- --port %PORT%"

REM Wait for the server to print its URL, then open the browser.
timeout /t 8 >nul

start "" http://localhost:%PORT%/

echo.
echo Dev server is running. Press Ctrl+C in its window to stop.
pause
