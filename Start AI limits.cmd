@echo off
title AI limits helper
where node >nul 2>nul
if errorlevel 1 (
  echo AI limits needs Node.js. Get it from https://nodejs.org and try again.
  pause
  exit /b 1
)
start "AI limits helper" /min node "%~dp0helper.mjs"
