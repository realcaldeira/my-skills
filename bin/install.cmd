@echo off
where node >nul 2>nul || (echo falta a ferramenta node. No PowerShell: winget install --id OpenJS.NodeJS.LTS -e & exit /b 1)
node "%~dp0install.mjs" %*
