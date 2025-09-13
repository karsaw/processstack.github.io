#!/usr/bin/env node

// Node Process Manager CLI (ESM)
// Lists all Node.js processes and allows restart, kill, and view details interactively

import inquirer from 'inquirer';
import { execSync } from 'child_process';
import chalk from 'chalk';
import { fileURLToPath } from 'url';
import path from 'path';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Helper function to format memory usage
function formatMemory(kb) {
  if (kb >= 1024 * 1024) {
    return (kb / (1024 * 1024)).toFixed(1) + ' GB';
  } else if (kb >= 1024) {
    return (kb / 1024).toFixed(1) + ' MB';
  } else {
    return kb + ' KB';
  }
}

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
      health.cpuUsage = 0;
      health.loadAverage = { '1min': 0, '5min': 0, '15min': 0 };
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

function getNodeProcesses() {
  // Get all Node.js processes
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

    return {
      pid,
      port,
      shortName,
      command,
      status,
      cpuPercent: cpuPercent.toFixed(1),
      memPercent: memPercent.toFixed(1),
      memUsageKB,
      virtualMemKB
    };
  });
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

async function main() {
  let guiPid = null;
  while (true) {
    // Main menu
    const mainChoices = [
      { name: 'List Node.js Processes', value: 'list' },
      { name: 'System Health Overview', value: 'health' },
      { name: guiPid ? 'Stop Web GUI' : 'Open Web GUI', value: guiPid ? 'stop-gui' : 'gui' },
      { name: 'Exit', value: 'exit' }
    ];
    const { mainAction } = await inquirer.prompt([
      {
        type: 'list',
        name: 'mainAction',
        message: 'Select an option:',
        choices: mainChoices
      }
    ]);
    if (mainAction === 'exit') break;
    if (mainAction === 'gui') {
      // Launch the web GUI server
      const { spawn } = await import('child_process');
      const guiServer = spawn('node', ['web-gui.js'], { stdio: 'inherit', cwd: __dirname });
      guiPid = guiServer.pid;
      console.log('Web GUI started at http://localhost:3001');
      continue;
    }
    if (mainAction === 'stop-gui') {
      if (guiPid) {
        try {
          process.kill(guiPid);
          console.log('Web GUI stopped.');
          guiPid = null;
        } catch (e) {
          console.error('Failed to stop Web GUI:', e.message);
        }
      } else {
        console.log('Web GUI is not running.');
      }
      continue;
    }
    if (mainAction === 'health') {
      const health = getSystemHealth();
      console.log(chalk.bold.cyan('\n================ System Health Overview ================\n'));
      console.log(`${chalk.bold('CPU Usage:')}     ${chalk.blue(health.cpuUsage.toFixed(1) + '%')}`);
      console.log(`${chalk.bold('Load Average:')} ${chalk.yellow(health.loadAverage['1min'].toFixed(2))} (1m), ${health.loadAverage['5min'].toFixed(2)} (5m), ${health.loadAverage['15min'].toFixed(2)} (15m)`);
      console.log(`${chalk.bold('Memory:')}       ${chalk.blue(health.memory.usagePercent + '%')} used (${formatMemory(health.memory.used)} / ${formatMemory(health.memory.total)})`);
      console.log(`${chalk.bold('Disk Usage:')}   ${chalk.blue(health.disk.usagePercent + '%')} used (${health.disk.used} / ${health.disk.total})`);
      console.log(`${chalk.bold('Total Processes:')} ${chalk.green(health.totalProcesses)}`);
      console.log(`${chalk.bold('System Uptime:')} ${chalk.magenta(health.uptime)}`);
      console.log(chalk.bold.cyan('\n=======================================================\n'));
      await inquirer.prompt([{ type: 'input', name: 'continue', message: 'Press Enter to continue...' }]);
      continue;
    }
    if (mainAction === 'list') {
      // Process selection and actions
      while (true) {
        const processes = getNodeProcesses();
        if (processes.length === 0) {
          console.log('No Node.js processes found.');
          break;
        }
        const choices = processes.map(p => {
          const statusColor = p.status === 'running' ? chalk.green : chalk.red;
          const statusText = p.status === 'running' ? 'Running' : 'Stopped';
          const cpuDisplay = `${p.cpuPercent}% CPU`;
          const memDisplay = `${p.memPercent}% MEM`;
          return {
            name: `${statusColor('●')} ${chalk.bold(p.pid)} | Port: ${p.port || 'N/A'} | ${cpuDisplay} | ${memDisplay} | ${p.shortName} | ${statusColor(statusText)}`,
            value: p.pid
          };
        });
        choices.push({ name: 'Back', value: 'back' });
        const { selectedPid } = await inquirer.prompt([
          {
            type: 'list',
            name: 'selectedPid',
            message: 'Select a Node.js process:',
            choices
          }
        ]);
        if (selectedPid === 'back') break;
        const actionChoices = [
          { name: 'View Details', value: 'view' },
          { name: 'Restart', value: 'restart' },
          { name: 'Kill', value: 'kill' },
          { name: 'Back', value: 'back' }
        ];
        const { action } = await inquirer.prompt([
          {
            type: 'list',
            name: 'action',
            message: `Action for PID ${selectedPid}:`,
            choices: actionChoices
          }
        ]);
        const proc = processes.find(p => p.pid === selectedPid);
        if (action === 'view') {
          const statusColor = proc.status === 'running' ? chalk.green : chalk.red;
          const statusText = proc.status === 'running' ? 'Running' : 'Stopped';

          console.log(chalk.bold.cyan('\n================ Process Details ================\n'));
          console.log(`${chalk.bold('PID:')}        ${chalk.green(proc.pid)}`);
          console.log(`${chalk.bold('Status:')}     ${statusColor(statusText)}`);
          console.log(`${chalk.bold('Port:')}       ${chalk.yellow(proc.port || 'N/A')}`);
          console.log(`${chalk.bold('CPU Usage:')}  ${chalk.blue(proc.cpuPercent + '%')}`);
          console.log(`${chalk.bold('Memory:')}     ${chalk.blue(proc.memPercent + '%')} (${formatMemory(proc.memUsageKB)})`);
          console.log(`${chalk.bold('Short Name:')} ${chalk.magenta(proc.shortName)}`);
          console.log(`${chalk.bold('Command:')}    ${chalk.white(proc.command)}`);
          console.log(chalk.bold.cyan('\n===============================================\n'));
        } else if (action === 'restart') {
          try {
            execSync(`kill -HUP ${selectedPid}`);
            console.log(`Sent SIGHUP to process ${selectedPid} (restart signal).`);
          } catch (e) {
            console.error('Failed to restart:', e.message);
          }
        } else if (action === 'kill') {
          try {
            execSync(`kill -9 ${selectedPid}`);
            console.log(`Killed process ${selectedPid}.`);
          } catch (e) {
            console.error('Failed to kill:', e.message);
          }
        }
        // Loop back to process list
      }
    }
  }
}

main();
