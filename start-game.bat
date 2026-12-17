@echo off
REM ÇÖKÜŞ başlatıcı. 1: geliştirme (sunucu :3003, sayfa :3000). 2: arkadaşlarla, tek kapı (:3003).
chcp 65001 >nul

if not exist "node_modules" call npm install
if not exist "server\node_modules" (
    pushd server
    call npm install
    popd
)

echo.
echo  [1] Kendim için
echo  [2] Arkadaşlarla
echo.
choice /c 12 /n /m " Seç (1/2): "
if errorlevel 2 goto arkadas

start "COKUS - Sunucu" cmd /k "cd server && npm run dev"
start "COKUS - Istemci" cmd /k npm run dev
echo.
echo  COKUS aciliyor: http://localhost:3000/cokus.html
echo  Pencerelerden birini kapatmak o parcayi durdurur.
echo.
pause
exit /b

:arkadas
echo.
echo  Windows güvenlik duvarı Node.js için sorarsa izin ver: yoksa arkadaşın bağlanamaz.
echo  Davet adresleri aşağıda çıkacak. Bu pencere açık kaldıkça sunucu çalışır.
echo.
set COKUS_AC=1
call npm run arkadas
pause
