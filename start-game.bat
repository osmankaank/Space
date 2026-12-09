@echo off
REM ÇÖKÜŞ başlatıcı: sunucu (ws://localhost:3003) ve istemci (http://localhost:3000/cokus.html)
chcp 65001 >nul

if not exist "node_modules" call npm install
if not exist "server\node_modules" (
    pushd server
    call npm install
    popd
)

start "COKUS - Sunucu" cmd /k "cd server && npm run dev"
start "COKUS - Istemci" cmd /k npm run dev

echo.
echo  COKUS aciliyor: http://localhost:3000/cokus.html
echo  Pencerelerden birini kapatmak o parcayi durdurur.
echo.
pause
