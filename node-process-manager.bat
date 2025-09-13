@echo off
REM Node Process Manager Windows Launcher
REM Simple launcher script for Windows

setlocal enabledelayedexpansion

REM Get the directory where this script is located
set "SCRIPT_DIR=%~dp0"
set "APP_DIR=%SCRIPT_DIR%.."

REM Remove trailing backslash if present
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed.
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if the main script exists
if not exist "%APP_DIR%\index.js" (
    echo Error: Application files not found.
    echo Please ensure the application is properly installed.
    pause
    exit /b 1
)

REM Change to the application directory
cd /d "%APP_DIR%"

REM Run the application with all passed arguments
node index.js %*