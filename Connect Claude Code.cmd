@echo off
title Connect Claude Code
where node >nul 2>nul
if errorlevel 1 (
  echo AI limits needs Node.js. Get it from https://nodejs.org and try again.
  pause
  exit /b 1
)
node "%~dp0claude-limits.mjs" --setup
pause
