@echo off
REM KOPUS: ayri mod. Derler, kendi sunucusuyla acar (http://localhost:3010).
REM Pencere acik kaldikca arkadaslarin da asagida yazan adresten girebilir.
chcp 65001 >nul
cd /d "%~dp0"
if not exist "node_modules" call npm install
if not exist "server\node_modules" call npm --prefix server install
set KOPUS_AC=1
call npm run kopus
pause
