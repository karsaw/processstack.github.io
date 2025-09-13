# Node Process Manager

A powerful CLI tool and web GUI for managing Node.js processes with real-time monitoring, system health tracking, and interactive controls.

## Features

- 🖥️ **Interactive CLI** - Navigate and manage processes with keyboard shortcuts
- 🌐 **Web GUI** - Modern responsive interface with real-time updates
- 📊 **System Monitoring** - CPU, memory, disk usage, and load average tracking
- 🔍 **Process Filtering** - Filter by Node.js processes, current app, or port usage
- 🔄 **Auto-refresh** - Configurable automatic data updates
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile devices
- ⚙️ **Configurable Settings** - Customize refresh intervals and display options

## Installation

### Option 1: Using Pre-built Installer (Recommended)

1. Download the installer for your platform from the [releases page](https://github.com/yourusername/node-process-manager/releases)
2. Run the installer and follow the setup wizard
3. The application will be installed with desktop shortcuts and start menu entries

### Option 2: Build from Source

#### Prerequisites
- Node.js 18.0.0 or higher
- npm or yarn

#### Build Steps

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/node-process-manager.git
   cd node-process-manager
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Build executables and installers:**
   ```bash
   # Build for all platforms
   npm run dist

   # Or build for specific platform
   npm run build:win    # Windows
   npm run build:mac    # macOS
   npm run build:linux  # Linux
   ```

4. **Create installer only:**
   ```bash
   npm run installer:win    # Windows installer
   npm run installer:mac    # macOS installer
   npm run installer:linux  # Linux installer
   ```

## Usage

### CLI Mode

```bash
# Run interactively
node index.js

# Or if installed globally
node-process-manager

# With web GUI
node web-gui.js
```

### Available Commands

- **↑/↓** - Navigate through processes
- **V** - View process details
- **K** - Kill process
- **R** - Restart process
- **Right-click** - Context menu
- **Enter** - Select process

### Web GUI

1. Start the web server:
   ```bash
   npm run start:web
   ```

2. Open your browser to `http://localhost:3001`

3. Use the interface to:
   - View all running processes
   - Monitor system health
   - Filter and search processes
   - Kill or restart processes
   - Configure settings

## Configuration

The application uses a `config.json` file for settings:

```json
{
  "showSystemStats": true,
  "autoRefresh": true,
  "refreshInterval": 5000
}
```

### Configuration Options

- `showSystemStats` - Show/hide system health widgets
- `autoRefresh` - Enable automatic data refresh
- `refreshInterval` - Refresh interval in milliseconds (minimum 1000ms)

## Development

### Project Structure

```
node-process-manager/
├── index.js              # CLI application
├── web-gui.js           # Web server
├── public/              # Web assets
│   ├── index.html       # Main HTML
│   ├── style.css        # Styles
│   ├── app.js          # Frontend JavaScript
│   └── ux.css          # Additional styles
├── config.json         # Configuration file
├── build.js            # Build script
├── package.json        # Dependencies and scripts
└── README.md           # This file
```

### Development Commands

```bash
# Start development server with auto-reload
npm run dev

# Start web GUI for development
npm run start:web

# Clean build artifacts
npm run clean
```

### Building for Development

```bash
# Quick build for current platform
npm run build

# Full distribution build
npm run dist
```

## System Requirements

- **Node.js**: 18.0.0 or higher
- **Operating System**: Windows 10+, macOS 10.15+, Linux (Ubuntu 18.04+)
- **Memory**: 100MB RAM minimum
- **Storage**: 50MB free space

## API Endpoints

The web GUI provides REST API endpoints:

- `GET /api/processes` - Get all processes
- `POST /api/processes/:pid/kill` - Kill a process
- `POST /api/processes/:pid/restart` - Restart a process
- `GET /api/system-health` - Get system health data
- `GET /api/config` - Get configuration
- `POST /api/config` - Update configuration

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

- 📧 Email: support@nodeprocessmanager.com
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/node-process-manager/issues)
- 📖 Documentation: [Wiki](https://github.com/yourusername/node-process-manager/wiki)

## Changelog

### v1.0.0
- Initial release
- CLI interface with interactive navigation
- Web GUI with responsive design
- Real-time system monitoring
- Process management (kill/restart)
- Configurable settings
- Cross-platform executables and installers