#!/usr/bin/env node

/**
 * Node Process Manager Build Script
 * Creates launcher scripts and installers for multiple platforms
 */

import { execSync } from 'child_process';
import { existsSync, mkdirSync, writeFileSync, copyFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const platforms = {
  win32: 'win',
  darwin: 'mac',
  linux: 'linux'
};

const currentPlatform = platforms[process.platform] || 'linux';

console.log('🚀 Node Process Manager Build Script');
console.log('=====================================\n');

// Create output directories
if (!existsSync('dist')) {
  mkdirSync('dist');
  console.log('📁 Created dist/ directory');
}

if (!existsSync('installers')) {
  mkdirSync('installers');
  console.log('📁 Created installers/ directory');
}

if (!existsSync('assets')) {
  mkdirSync('assets');
  console.log('📁 Created assets/ directory');
}

// Create default icon placeholders
const iconFiles = {
  'icon.ico': 'Windows icon placeholder',
  'icon.icns': 'macOS icon placeholder',
  'icon.png': 'Linux icon placeholder'
};

Object.entries(iconFiles).forEach(([filename, description]) => {
  const iconPath = join('assets', filename);
  if (!existsSync(iconPath)) {
    // Create a simple placeholder file
    writeFileSync(iconPath, `Placeholder for ${description}`);
    console.log(`📄 Created placeholder ${filename}`);
  }
});

try {
  console.log('\n📦 Installing build dependencies...');
  execSync('npm install', { stdio: 'inherit' });

  console.log('\n🔨 Creating launcher scripts...');

  // Copy launcher scripts to dist
  if (existsSync('node-process-manager.sh')) {
    copyFileSync('node-process-manager.sh', 'dist/node-process-manager');
    execSync('chmod +x dist/node-process-manager');
    console.log('📄 Created Unix launcher: dist/node-process-manager');
  }

  if (existsSync('node-process-manager.bat')) {
    copyFileSync('node-process-manager.bat', 'dist/node-process-manager.bat');
    console.log('📄 Created Windows launcher: dist/node-process-manager.bat');
  }

  console.log('\n📦 Creating installers...');

  // Try to create platform-specific installer
  try {
    switch (currentPlatform) {
      case 'win':
        if (existsSync('create-installer.bat')) {
          execSync('call create-installer.bat', { stdio: 'inherit' });
        }
        break;
      case 'mac':
      case 'linux':
        if (existsSync('create-installer.sh')) {
          execSync('bash create-installer.sh', { stdio: 'inherit' });
        }
        break;
    }
  } catch (installerError) {
    console.log('⚠️  Installer creation failed, but launcher scripts are ready');
  }

  console.log('\n✅ Build completed successfully!');
  console.log('\n📂 Build outputs:');
  console.log('   Launcher scripts: ./dist/');
  console.log('   Installers: ./installers/ (if created)');

  console.log('\n🎯 Available launchers:');
  const fs = await import('fs');
  const distFiles = fs.readdirSync('dist');
  distFiles.forEach(file => {
    if (file.startsWith('node-process-manager')) {
      console.log(`   - ${file}`);
    }
  });

  console.log('\n📋 Usage Instructions:');
  console.log('1. CLI: Run the launcher script directly');
  console.log('2. Web GUI: Run launcher with --web flag');
  console.log('3. Installers include desktop shortcuts and proper installation');

} catch (error) {
  console.error('\n❌ Build failed:', error.message);
  process.exit(1);
}