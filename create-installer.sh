#!/bin/bash

# Node Process Manager Simple Installer Creator
# Creates basic installers for different platforms

set -e

echo "🔧 Node Process Manager Installer Creator"
echo "=========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Detect platform
detect_platform() {
    case "$(uname -s)" in
        Linux*)     PLATFORM=linux;;
        Darwin*)    PLATFORM=macos;;
        CYGWIN*|MINGW*|MSYS*) PLATFORM=windows;;
        *)          PLATFORM=unknown;;
    esac
    echo $PLATFORM
}

# Create Linux AppImage
create_linux_appimage() {
    print_status "Creating Linux AppImage..."

    if ! command -v appimagetool &> /dev/null; then
        print_warning "appimagetool not found. Installing..."
        # Install appimagetool (Ubuntu/Debian)
        wget -O appimagetool "https://github.com/AppImage/AppImageKit/releases/download/continuous/appimagetool-x86_64.AppImage"
        chmod +x appimagetool
    fi

    # Create AppDir structure
    mkdir -p AppDir/usr/bin
    mkdir -p AppDir/usr/share/applications
    mkdir -p AppDir/usr/share/icons/hicolor/256x256/apps

    # Copy executable
    cp dist/node-process-manager-linux AppDir/usr/bin/node-process-manager

    # Create desktop file
    cat > AppDir/usr/share/applications/node-process-manager.desktop << EOF
[Desktop Entry]
Name=Node Process Manager
Exec=node-process-manager
Icon=node-process-manager
Type=Application
Categories=Development;Utility;
Terminal=true
EOF

    # Create AppRun script
    cat > AppDir/AppRun << EOF
#!/bin/bash
exec "\$APPDIR/usr/bin/node-process-manager" "\$@"
EOF
    chmod +x AppDir/AppRun

    # Create icon (placeholder)
    echo "Creating placeholder icon..."
    # You would replace this with actual icon conversion

    # Build AppImage
    ./appimagetool AppDir/

    print_success "Linux AppImage created: Node_Process_Manager-x86_64.AppImage"
}

# Create Windows installer
create_windows_installer() {
    print_status "Creating Windows installer..."

    if ! command -v makensis &> /dev/null; then
        print_error "NSIS not found. Please install NSIS to create Windows installers."
        print_status "You can download it from: https://nsis.sourceforge.io/"
        return 1
    fi

    # Create NSIS script
    cat > installer.nsi << EOF
!include "MUI2.nsh"

Name "Node Process Manager"
OutFile "Node_Process_Manager_Installer.exe"
Unicode True
InstallDir "\$PROGRAMFILES\Node Process Manager"
InstallDirRegKey HKCU "Software\NodeProcessManager" ""

!define MUI_ABORTWARNING

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISHED

!insertmacro MUI_UNPAGE_WELCOME
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISHED

!insertmacro MUI_LANGUAGE "English"

Section "MainSection" SEC01
    SetOutPath "\$INSTDIR"
    File "dist\node-process-manager-win.exe"

    # Create desktop shortcut
    CreateShortCut "\$DESKTOP\Node Process Manager.lnk" "\$INSTDIR\node-process-manager-win.exe"

    # Create start menu shortcut
    CreateDirectory "\$SMPROGRAMS\Node Process Manager"
    CreateShortCut "\$SMPROGRAMS\Node Process Manager\Node Process Manager.lnk" "\$INSTDIR\node-process-manager-win.exe"
    CreateShortCut "\$SMPROGRAMS\Node Process Manager\Uninstall.lnk" "\$INSTDIR\Uninstall.exe"

    # Registry information for add/remove programs
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager" "DisplayName" "Node Process Manager"
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager" "UninstallString" "\$INSTDIR\Uninstall.exe"
    WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager" "NoModify" 1
    WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager" "NoRepair" 1

    WriteUninstaller "\$INSTDIR\Uninstall.exe"
SectionEnd

Section "Uninstall"
    Delete "\$INSTDIR\Uninstall.exe"
    Delete "\$INSTDIR\node-process-manager-win.exe"

    Delete "\$DESKTOP\Node Process Manager.lnk"
    Delete "\$SMPROGRAMS\Node Process Manager\Node Process Manager.lnk"
    Delete "\$SMPROGRAMS\Node Process Manager\Uninstall.lnk"
    RMDir "\$SMPROGRAMS\Node Process Manager"

    RMDir "\$INSTDIR"

    DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\NodeProcessManager"
SectionEnd
EOF

    # Compile installer
    makensis installer.nsi

    print_success "Windows installer created: Node_Process_Manager_Installer.exe"
}

# Create macOS DMG
create_macos_dmg() {
    print_status "Creating macOS DMG..."

    if ! command -v create-dmg &> /dev/null; then
        print_warning "create-dmg not found. Installing..."
        brew install create-dmg
    fi

    # Create app bundle structure
    mkdir -p "Node Process Manager.app/Contents/MacOS"
    mkdir -p "Node Process Manager.app/Contents/Resources"

    # Copy executable
    cp dist/node-process-manager-macos "Node Process Manager.app/Contents/MacOS/node-process-manager"

    # Create Info.plist
    cat > "Node Process Manager.app/Contents/Info.plist" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>node-process-manager</string>
    <key>CFBundleIdentifier</key>
    <string>com.nodeprocessmanager.app</string>
    <key>CFBundleName</key>
    <string>Node Process Manager</string>
    <key>CFBundleVersion</key>
    <string>1.0.0</string>
    <key>CFBundleShortVersionString</key>
    <string>1.0.0</string>
    <key>CFBundleIconFile</key>
    <string>AppIcon</string>
    <key>LSMinimumSystemVersion</key>
    <string>10.15</string>
    <key>NSHighResolutionCapable</key>
    <true/>
</dict>
</plist>
EOF

    # Create DMG
    create-dmg \
        --volname "Node Process Manager" \
        --volicon "assets/icon.icns" \
        --window-pos 200 120 \
        --window-size 800 400 \
        --icon-size 100 \
        --icon "Node Process Manager.app" 200 190 \
        --hide-extension "Node Process Manager.app" \
        --app-drop-link 600 185 \
        "Node_Process_Manager.dmg" \
        "Node Process Manager.app"

    print_success "macOS DMG created: Node_Process_Manager.dmg"
}

# Main installation creation function
create_installer() {
    local platform=$(detect_platform)

    print_status "Detected platform: $platform"

    case $platform in
        linux)
            create_linux_appimage
            ;;
        macos)
            create_macos_dmg
            ;;
        windows)
            create_windows_installer
            ;;
        *)
            print_error "Unsupported platform: $platform"
            print_status "Supported platforms: linux, macos, windows"
            exit 1
            ;;
    esac
}

# Check if executables exist
check_executables() {
    if [ ! -d "dist" ]; then
        print_error "No dist directory found. Please run 'npm run build' first."
        exit 1
    fi

    local executable_found=false
    case $(detect_platform) in
        linux)
            [ -f "dist/node-process-manager-linux" ] && executable_found=true
            ;;
        macos)
            [ -f "dist/node-process-manager-macos" ] && executable_found=true
            ;;
        windows)
            [ -f "dist/node-process-manager-win.exe" ] && executable_found=true
            ;;
    esac

    if [ "$executable_found" = false ]; then
        print_error "No executable found for current platform. Please run 'npm run build' first."
        exit 1
    fi
}

# Main script
main() {
    print_status "Starting installer creation process..."

    check_executables
    create_installer

    print_success "Installer creation completed!"
    print_status "Check the current directory for the installer file."
}

# Run main function
main "$@"