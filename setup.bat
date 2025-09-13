@echo off
REM Node Process Manager Windows Setup Script
REM Sets up the development environment and builds the application

echo 🚀 Node Process Manager Windows Setup
echo ======================================
echo.

REM Check Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo [SUCCESS] Node.js version: %NODE_VERSION% ✓

REM Check npm
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] npm is not installed.
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
echo [SUCCESS] npm version: %NPM_VERSION% ✓

echo.
echo [INFO] Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)
echo [SUCCESS] Dependencies installed ✓

REM Create default config if it doesn't exist
if not exist "config.json" (
    echo [INFO] Creating default configuration...
    (
    echo {
    echo   "showSystemStats": true,
    echo   "autoRefresh": true,
    echo   "refreshInterval": 5000
    echo }
    ) > config.json
    echo [SUCCESS] Default configuration created ✓
) else (
    echo [INFO] Configuration file already exists
)

echo.
echo [INFO] Building application...
call npm run build:win
if %errorlevel% neq 0 (
    echo [ERROR] Failed to build application
    pause
    exit /b 1
)
echo [SUCCESS] Application built ✓

echo.
echo [INFO] Creating installer...
if exist "create-installer.bat" (
    call create-installer.bat
) else (
    echo [WARNING] Installer script not found, skipping installer creation
)

echo.
echo [SUCCESS] Setup completed successfully!
echo.
echo ================================
echo Usage Instructions:
echo ================================
echo.
echo 1. Run the CLI version:
echo    dist\node-process-manager-win.exe
echo.
echo 2. Run the Web GUI:
echo    node web-gui.js
echo    Then open http://localhost:3001
echo.
echo 3. Development:
echo    npm run dev          (Development mode)
echo    npm run start:web    (Web GUI only)
echo.
echo 4. Building:
echo    npm run build:win    (Build for Windows)
echo    npm run installer:win-simple (Create installer)
echo    npm run dist         (Full distribution)
echo.
echo Output locations:
echo   Executables: .\dist\
echo   Installers: .\installers\
echo.
echo Press any key to continue...
pause >nul