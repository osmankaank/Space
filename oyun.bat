@echo off
chcp 65001 >nul
title COKUS - Oyun
cd /d "%~dp0"
node tools\ac.mjs oyun
if errorlevel 1 pause
