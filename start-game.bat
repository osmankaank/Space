@echo off
REM ================================================
REM Orbital Command - Game Launcher
REM Starts both client (Vite) and server (WebSocket)
REM ================================================

setlocal enabledelayedexpansion

echo.
echo ================================================
echo          ORBITAL COMMAND - LAUNCHER
echo ================================================
echo.

REM Check if server dependencies are installed
if not exist "server\node_modules" (
    echo Installing server dependencies...
    echo.
    cd server
    call npm install
    cd ..
    echo.
    echo Server dependencies installed!
    echo.
)

REM Start client in new window
echo Starting client on localhost:3000...
start "Orbital Command - Client" cmd /k npm run dev

REM Wait 3 seconds for client to start
timeout /t 3 /nobreak

REM Start server in new window
echo Starting server on localhost:3001...
cd server
start "Orbital Command - Server" cmd /k npm run dev
cd ..

echo.
echo ================================================
echo Orbital Command is launching!
echo.
echo COKUS  (Faz 0): http://localhost:3000/cokus.html
echo Orbital Command : http://localhost:3000/index.html
echo Server: ws://localhost:3001 (relay) + ws://localhost:3002 (COKUS sim)
echo.
echo Close either window to stop that service.
echo ================================================
echo.

pause
