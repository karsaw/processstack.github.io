#!/bin/bash

# Node Process Manager Launcher
# Simple launcher script for the application

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(dirname "$SCRIPT_DIR")"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed."
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

# Check if the main script exists
if [ ! -f "$APP_DIR/index.js" ]; then
    echo "Error: Application files not found."
    echo "Please ensure the application is properly installed."
    exit 1
fi

# Change to the application directory
cd "$APP_DIR"

# Run the application with all passed arguments
exec node index.js "$@"