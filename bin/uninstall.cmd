@echo off
where node >nul 2>nul || (echo falta a ferramenta node & exit /b 1)
node "%~dp0install.mjs" --remover
