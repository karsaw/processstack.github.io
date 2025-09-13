# Node Process Manager Build System
# Makefile for easy building and installation

.PHONY: help build build-all installer installer-simple clean install dev test

# Default target
help:
	@echo "Node Process Manager Build System"
	@echo "=================================="
	@echo ""
	@echo "Available targets:"
	@echo "  build         - Build executable for current platform"
	@echo "  build-all     - Build executables for all platforms"
	@echo "  installer     - Create installer using electron-builder"
	@echo "  installer-simple - Create simple installer"
	@echo "  dist          - Build everything + installer"
	@echo "  clean         - Remove build artifacts"
	@echo "  install       - Install dependencies"
	@echo "  dev           - Start development mode"
	@echo "  test          - Run tests"
	@echo ""
	@echo "Examples:"
	@echo "  make build          # Build for current platform"
	@echo "  make installer      # Create installer"
	@echo "  make dist           # Full distribution build"

# Install dependencies
install:
	@echo "📦 Installing dependencies..."
	npm install

# Build targets
build:
	@echo "🔨 Building executable for current platform..."
	npm run build

build-all:
	@echo "🔨 Building executables for all platforms..."
	npm run build:all

# Installer targets
installer:
	@echo "📦 Creating installer..."
	npm run installer

installer-simple:
	@echo "📦 Creating simple installer..."
	npm run installer:simple

# Distribution build
dist:
	@echo "🚀 Creating full distribution..."
	npm run dist

dist-simple:
	@echo "🚀 Creating simple distribution..."
	npm run dist:simple

# Development
dev:
	@echo "🔧 Starting development mode..."
	npm run dev

# Testing
test:
	@echo "🧪 Running tests..."
	npm test

# Cleaning
clean:
	@echo "🧹 Cleaning build artifacts..."
	npm run clean

# Platform-specific builds
build-win:
	@echo "🔨 Building for Windows..."
	npm run build:win

build-mac:
	@echo "🔨 Building for macOS..."
	npm run build:mac

build-linux:
	@echo "🔨 Building for Linux..."
	npm run build:linux

# Platform-specific installers
installer-win:
	@echo "📦 Creating Windows installer..."
	npm run installer:win

installer-mac:
	@echo "📦 Creating macOS installer..."
	npm run installer:mac

installer-linux:
	@echo "📦 Creating Linux installer..."
	npm run installer:linux

# Quick start
quick-start: install build installer-simple
	@echo "✅ Quick build completed!"
	@echo "Check the dist/ and installers/ directories for output files."