import express from 'express';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3001;
const configPath = path.join(__dirname, 'config.json');

function getConfig() {
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  } catch {
    return {};
  }
}

function updateConfig(newConfig) {
  fs.writeFileSync(configPath, JSON.stringify(newConfig, null, 2));
}

function getNodeProcesses() {
  const output = execSync('ps aux | grep node | grep -v grep').toString();
  const lines = output.split('\n').filter(Boolean);
  return lines.map(line => {
    const parts = line.trim().split(/\s+/);
    const command = parts.slice(10).join(' ');

    // Enhanced port detection - check multiple sources
    let port = getPortFromCommand(command) || getListeningPort(parts[1]);

    // Extract short name
    let shortName = '';
    const cmdParts = command.split(/\s+/);
    if (cmdParts[0] === 'node' && cmdParts[1]) {
      const scriptPath = cmdParts[1];
      shortName = scriptPath.split('/').pop().replace(/\.js$/, '');
    } else {
      shortName = cmdParts[0].split('/').pop();
    }

    // Determine process status by checking if PID exists and is running
    const pid = parts[1];
    let status = 'stopped';
    try {
      // Check if process exists and is running
      execSync(`kill -0 ${pid}`, { stdio: 'pipe' });
      status = 'running';
    } catch (e) {
      // Process doesn't exist or is not running
      status = 'stopped';
    }

    // Extract CPU and memory usage from ps aux output
    const cpuPercent = parseFloat(parts[2]) || 0;
    const memPercent = parseFloat(parts[3]) || 0;
    const memUsageKB = parseInt(parts[5]) || 0; // RSS in KB
    const virtualMemKB = parseInt(parts[4]) || 0; // VSZ in KB

    // Check if this is the current app process
    const isCurrentApp = port === '3001' || command.includes('web-gui.js') || command.includes('node-process-manager');

    return {
      pid,
      port,
      shortName,
      command,
      status,
      isCurrentApp,
      cpuPercent: cpuPercent.toFixed(1),
      memPercent: memPercent.toFixed(1),
      memUsageKB,
      virtualMemKB
    };
  });
}

// Get system health information
function getSystemHealth() {
  try {
    const health = {};

    // Get CPU usage and load average
    try {
      const topOutput = execSync('top -l 1 | head -10', { encoding: 'utf8' });
      const cpuMatch = topOutput.match(/CPU usage: (\d+\.\d+)%/);
      if (cpuMatch) {
        health.cpuUsage = parseFloat(cpuMatch[1]);
      }

      const loadMatch = topOutput.match(/Load Avg: ([\d.]+), ([\d.]+), ([\d.]+)/);
      if (loadMatch) {
        health.loadAverage = {
          '1min': parseFloat(loadMatch[1]),
          '5min': parseFloat(loadMatch[2]),
          '15min': parseFloat(loadMatch[3])
        };
      }
    } catch (e) {
      // Fallback to vmstat for CPU
      try {
        const vmstatOutput = execSync('vm_stat | head -10', { encoding: 'utf8' });
        // Parse vm_stat output for basic memory info
      } catch (e2) {
        health.cpuUsage = 0;
      }
    }

    // Get memory information
    try {
      const memOutput = execSync('vm_stat', { encoding: 'utf8' });
      const pagesMatch = memOutput.match(/Pages free:[\s]+(\d+)/);
      const pagesActiveMatch = memOutput.match(/Pages active:[\s]+(\d+)/);
      const pagesWiredMatch = memOutput.match(/Pages wired down:[\s]+(\d+)/);

      if (pagesMatch && pagesActiveMatch && pagesWiredMatch) {
        const pageSize = 4096; // macOS page size
        const freePages = parseInt(pagesMatch[1]);
        const activePages = parseInt(pagesActiveMatch[1]);
        const wiredPages = parseInt(pagesWiredMatch[1]);

        const totalMemoryKB = (freePages + activePages + wiredPages) * pageSize / 1024;
        const usedMemoryKB = (activePages + wiredPages) * pageSize / 1024;
        const freeMemoryKB = freePages * pageSize / 1024;

        health.memory = {
          total: Math.round(totalMemoryKB),
          used: Math.round(usedMemoryKB),
          free: Math.round(freeMemoryKB),
          usagePercent: ((usedMemoryKB / totalMemoryKB) * 100).toFixed(1)
        };
      }
    } catch (e) {
      health.memory = { total: 0, used: 0, free: 0, usagePercent: '0.0' };
    }

    // Get disk usage
    try {
      const dfOutput = execSync('df -h / | tail -1', { encoding: 'utf8' });
      const parts = dfOutput.trim().split(/\s+/);
      if (parts.length >= 5) {
        health.disk = {
          total: parts[1],
          used: parts[2],
          available: parts[3],
          usagePercent: parts[4].replace('%', '')
        };
      }
    } catch (e) {
      health.disk = { total: '0B', used: '0B', available: '0B', usagePercent: '0' };
    }

    // Get system uptime
    try {
      const uptimeOutput = execSync('uptime', { encoding: 'utf8' });
      const uptimeMatch = uptimeOutput.match(/up ([\d:\s,]+)/);
      if (uptimeMatch) {
        health.uptime = uptimeMatch[1].trim();
      }
    } catch (e) {
      health.uptime = 'Unknown';
    }

    // Get process count
    try {
      const processCount = execSync('ps aux | wc -l', { encoding: 'utf8' }).trim();
      health.totalProcesses = parseInt(processCount) - 1; // Subtract header line
    } catch (e) {
      health.totalProcesses = 0;
    }

    return health;
  } catch (e) {
    return {
      cpuUsage: 0,
      loadAverage: { '1min': 0, '5min': 0, '15min': 0 },
      memory: { total: 0, used: 0, free: 0, usagePercent: '0.0' },
      disk: { total: '0B', used: '0B', available: '0B', usagePercent: '0' },
      uptime: 'Unknown',
      totalProcesses: 0
    };
  }
}

// Enhanced port detection from command line
function getPortFromCommand(command) {
  const portPatterns = [
    /--port[=:](\d+)/i,
    /:(\d{2,5})\b/,
    /-p\s+(\d+)/i,
    /PORT=(\d+)/i,
    /port\s*[:=]\s*(\d+)/i,
    /listen.*(\d{2,5})/i,
    /bind.*(\d{2,5})/i
  ];

  for (const pattern of portPatterns) {
    const match = command.match(pattern);
    if (match && match[1]) {
      const detectedPort = parseInt(match[1]);
      if (detectedPort > 0 && detectedPort < 65536) {
        return detectedPort.toString();
      }
    }
  }
  return null;
}

// Get listening port from system network connections
function getListeningPort(pid) {
  try {
    // Use lsof to find listening ports for this PID
    const lsofOutput = execSync(`lsof -i -P -n | grep LISTEN | grep ${pid}`, { encoding: 'utf8', stdio: 'pipe' });

    if (lsofOutput) {
      const lines = lsofOutput.split('\n').filter(Boolean);
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 9) {
          const address = parts[8]; // Format: IP:PORT or *:PORT
          const portMatch = address.match(/:(\d+)$/);
          if (portMatch && portMatch[1]) {
            const port = parseInt(portMatch[1]);
            if (port > 0 && port < 65536) {
              return port.toString();
            }
          }
        }
      }
    }
  } catch (e) {
    // lsof command failed or no listening ports found
  }

  // Fallback: try netstat
  try {
    const netstatOutput = execSync(`netstat -tlnp 2>/dev/null | grep ${pid}`, { encoding: 'utf8', stdio: 'pipe' });

    if (netstatOutput) {
      const lines = netstatOutput.split('\n').filter(Boolean);
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 4) {
          const localAddress = parts[3]; // Format: IP:PORT
          const portMatch = localAddress.match(/:(\d+)$/);
          if (portMatch && portMatch[1]) {
            const port = parseInt(portMatch[1]);
            if (port > 0 && port < 65536) {
              return port.toString();
            }
          }
        }
      }
    }
  } catch (e) {
    // netstat command failed
  }

  return null;
}

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

app.get('/api/config', (req, res) => {
  res.json(getConfig());
});

app.post('/api/config', (req, res) => {
  const newConfig = req.body;
  updateConfig(newConfig);
  res.json({ success: true, config: newConfig });
});

app.get('/api/processes', (req, res) => {
  res.json(getNodeProcesses());
});

app.get('/api/system-health', (req, res) => {
  res.json(getSystemHealth());
});

app.post('/api/processes/:pid/kill', (req, res) => {
  const { pid } = req.params;
  try {
    process.kill(pid, 'SIGKILL');
    res.json({ success: true, message: `Process ${pid} killed.` });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/processes/:pid/restart', (req, res) => {
  const { pid } = req.params;
  try {
    process.kill(pid, 'SIGHUP');
    res.json({ success: true, message: `Process ${pid} restarted (SIGHUP sent).` });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`Web GUI running at http://localhost:${PORT}`);
});
