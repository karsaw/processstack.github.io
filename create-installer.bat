@echo off
REM Node Process Manager Windows Installer Creator
REM Creates NSIS installer for Windows

echo 🔧 Node Process Manager Windows Installer Creator
echo ==================================================

REM Check if NSIS is installed
where makensis >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] NSIS not found. Please install NSIS from: https://nsis.sourceforge.io/
    echo You can also use the Microsoft Store version or Chocolatey: choco install nsis
    pause
    exit /b 1
)

REM Check if executable exists
if not exist "dist\node-process-manager-win.exe" (
    echo [ERROR] Executable not found. Please run 'npm run build:win' first.
    pause
    exit /b 1
)

echo [INFO] Creating NSIS installer script...

REM Create NSIS script
(
echo !include "MUI2.nsh"
echo.
echo Name "Node Process Manager"
echo OutFile "Node_Process_Manager_Installer.exe"
echo Unicode True
echo InstallDir "$PROGRAMFILES\Node Process Manager"
echo InstallDirRegKey HKCU "Software\NodeProcessManager" ""
echo.
echo !define MUI_ABORTWARNING
echo.
echo !insertmacro MUI_PAGE_WELCOME
echo !insertmacro MUI_PAGE_DIRECTORY
echo !insertmacro MUI_PAGE_INSTFILES
echo !insertmacro MUI_PAGE_FINISHED
echo.
echo !insertmacro MUI_UNPAGE_WELCOME
echo !insertmacro MUI_UNPAGE_CONFIRM
echo !insertmacro MUI_UNPAGE_INSTFILES
echo !insertmacro MUI_UNPAGE_FINISHED
echo.
echo !insertmacro MUI_LANGUAGE "English"
echo.
echo Section "MainSection" SEC01
echo     SetOutPath "$INSTDIR"
echo     File "dist\node-process-manager-win.exe"
echo.
echo     REM Create desktop shortcut
echo     CreateShortCut "$DESKTOP\Node Process Manager.lnk" "$INSTDIR\node-process-manager-win.exe"
echo.
echo     REM Create start menu entries
echo     CreateDirectory "$SMPROGRAMS\Node Process Manager"
echo     CreateShortCut "$SMPROGRAMS\Node Process Manager\Node Process Manager.lnk" "$INSTDIR\node-process-manager-win.exe"
echo     CreateShortCut "$SMPROGRAMS\Node Process Manager\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
echo.
echo     REM Registry information for add/remove programs
echo     WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager" "DisplayName" "Node Process Manager"
echo     WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager" "UninstallString" "$INSTDIR\Uninstall.exe"
echo     WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager" "DisplayVersion" "1.0.0"
echo     WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager" "NoModify" 1
echo     WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager" "NoRepair" 1
echo     WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager" "EstimatedSize" 50000
echo.
echo     WriteUninstaller "$INSTDIR\Uninstall.exe"
echo SectionEnd
echo.
echo Section "Uninstall"
echo     Delete "$INSTDIR\Uninstall.exe"
echo     Delete "$INSTDIR\node-process-manager-win.exe"
echo.
echo     Delete "$DESKTOP\Node Process Manager.lnk"
echo     Delete "$SMPROGRAMS\Node Process Manager\Node Process Manager.lnk"
echo     Delete "$SMPROGRAMS\Node Process Manager\Uninstall.lnk"
echo     RMDir "$SMPROGRAMS\Node Process Manager"
echo.
echo     RMDir "$INSTDIR"
echo.
echo     DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager"
echo SectionEnd
) > installer.nsi

echo [INFO] Compiling installer...

REM Compile the installer
makensis installer.nsi

if %errorlevel% equ 0 (
    echo [SUCCESS] Windows installer created: Node_Process_Manager_Installer.exe
    echo.
    echo Installation includes:
    echo - Desktop shortcut
    echo - Start Menu entries
    echo - Add/Remove Programs integration
    echo - Uninstaller
) else (
    echo [ERROR] Failed to create installer
)

echo.
echo Press any key to continue...
pause >nul