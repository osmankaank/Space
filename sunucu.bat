@echo off
chcp 65001 >nul
title COKUS - Sunucu
cd /d "%~dp0"
node tools\ac.mjs sunucu
pause
