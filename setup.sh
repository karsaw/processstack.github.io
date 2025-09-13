#!/bin/bash

# Node Process Manager Quick Setup Script
# Sets up the development environment and builds the application

set -e

echo "🚀 Node Process Manager Quick Setup"
echo "===================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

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

# Check Node.js version
check_node() {
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/"
        exit 1
    fi

    local node_version=$(node -v | sed 's/v//')
    local major_version=$(echo $node_version | cut -d. -f1)

    if [ "$major_version" -lt 18 ]; then
        print_error "Node.js version 18+ is required. Current version: $node_version"
        print_status "Please upgrade Node.js from https://nodejs.org/"
        exit 1
    fi

    print_success "Node.js version: $node_version ✓"
}

# Check npm
check_npm() {
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed."
        exit 1
    fi

    local npm_version=$(npm -v)
    print_success "npm version: $npm_version ✓"
}

# Install dependencies
install_deps() {
    print_status "Installing dependencies..."
    npm install
    print_success "Dependencies installed ✓"
}

# Create default config if it doesn't exist
create_config() {
    if [ ! -f "config.json" ]; then
        print_status "Creating default configuration..."
        cat > config.json << EOF
{
  "showSystemStats": true,
  "autoRefresh": true,
  "refreshInterval": 5000
}
EOF
        print_success "Default configuration created ✓"
    else
        print_status "Configuration file already exists"
    fi
}

# Build the application
build_app() {
    print_status "Building application..."
    npm run build
    print_success "Application built ✓"
}

# Create installer
create_installer() {
    print_status "Creating installer..."
    if [ -f "create-installer.sh" ]; then
        bash create-installer.sh
        print_success "Installer created ✓"
    else
        print_warning "Installer script not found, skipping installer creation"
    fi
}

# Show usage instructions
show_usage() {
    echo ""
    print_success "Setup completed successfully!"
    echo ""
    echo "📋 Usage Instructions:"
    echo "======================"
    echo ""
    echo "1. Run the CLI version:"
    echo "   ./dist/node-process-manager-linux    # Linux"
    echo "   ./dist/node-process-manager-macos    # macOS"
    echo "   ./dist/node-process-manager-win.exe  # Windows"
    echo ""
    echo "2. Run the Web GUI:"
    echo "   node web-gui.js"
    echo "   Then open http://localhost:3001"
    echo ""
    echo "3. Development:"
    echo "   npm run dev          # Development mode"
    echo "   npm run start:web    # Web GUI only"
    echo ""
    echo "4. Building:"
    echo "   make build           # Build for current platform"
    echo "   make installer       # Create installer"
    echo "   make dist            # Full distribution"
    echo ""
    echo "📁 Output locations:"
    echo "   Executables: ./dist/"
    echo "   Installers: ./installers/"
    echo ""
}

# Main setup function
main() {
    print_status "Starting setup process..."

    check_node
    check_npm
    install_deps
    create_config
    build_app
    create_installer
    show_usage
}

# Handle command line arguments
case "${1:-}" in
    "--help"|"-h")
        echo "Node Process Manager Setup Script"
        echo ""
        echo "Usage: $0 [options]"
        echo ""
        echo "Options:"
        echo "  --help, -h     Show this help message"
        echo "  --no-installer Skip installer creation"
        echo "  --quick        Quick setup (no installer)"
        echo ""
        exit 0
        ;;
    "--no-installer")
        print_status "Skipping installer creation..."
        check_node
        check_npm
        install_deps
        create_config
        build_app
        show_usage
        ;;
    "--quick")
        print_status "Quick setup mode..."
        check_node
        check_npm
        install_deps
        create_config
        build_app
        show_usage
        ;;
    *)
        main
        ;;
esac