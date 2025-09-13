let config = {};

async function loadConfig() {
  const res = await fetch('/api/config');
  config = await res.json();
  
  // Safely set checkbox values with null checks
  const autoRefreshToggle = document.getElementById('auto-refresh-toggle');
  if (autoRefreshToggle) autoRefreshToggle.checked = !!config.autoRefresh;
  
  const refreshInterval = document.getElementById('refresh-interval');
  if (refreshInterval) refreshInterval.value = config.refreshInterval || 5000;
  
  const showAdvancedToggle = document.getElementById('show-advanced-toggle');
  if (showAdvancedToggle) showAdvancedToggle.checked = !!config.showAdvanced;
  
  const showSystemStatsToggle = document.getElementById('show-system-stats-toggle');
  if (showSystemStatsToggle) {
    showSystemStatsToggle.checked = config.showSystemStats !== false; // Default to true
  }
  
  // Apply the system stats visibility setting
  toggleSystemHealthWidgets(config.showSystemStats !== false);
}

async function updateConfigField(field, value) {
  config[field] = value;
  await fetch('/api/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config)
  });
  showNotification('Config updated!', true);
}

let allProcesses = [];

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

// Fetch and update system health data
async function updateSystemHealth() {
  try {
    const response = await fetch('/api/system-health');
    const health = await response.json();

    // Update CPU usage
    const cpuElement = document.getElementById('cpu-usage');
    if (cpuElement) {
      cpuElement.textContent = health.cpuUsage.toFixed(1) + '%';
      cpuElement.style.color = health.cpuUsage > 80 ? 'var(--color-error)' :
                              health.cpuUsage > 60 ? 'var(--color-warning)' : 'var(--color-success)';
    }

    // Update memory usage
    const memoryElement = document.getElementById('memory-usage');
    if (memoryElement) {
      memoryElement.textContent = health.memory.usagePercent + '%';
      const memPercent = parseFloat(health.memory.usagePercent);
      memoryElement.style.color = memPercent > 80 ? 'var(--color-error)' :
                                 memPercent > 60 ? 'var(--color-warning)' : 'var(--color-success)';
    }

    // Update disk usage
    const diskElement = document.getElementById('disk-usage');
    if (diskElement) {
      diskElement.textContent = health.disk.usagePercent + '%';
      const diskPercent = parseInt(health.disk.usagePercent);
      diskElement.style.color = diskPercent > 90 ? 'var(--color-error)' :
                               diskPercent > 75 ? 'var(--color-warning)' : 'var(--color-success)';
    }

    // Update total processes
    const processesElement = document.getElementById('total-processes');
    if (processesElement) {
      processesElement.textContent = health.totalProcesses;
    }

    // Update system uptime
    const uptimeElement = document.getElementById('system-uptime');
    if (uptimeElement) {
      uptimeElement.textContent = health.uptime;
    }

    // Update load average
    const loadElement = document.getElementById('load-average');
    if (loadElement) {
      loadElement.textContent = health.loadAverage['1min'].toFixed(2);
      const loadValue = health.loadAverage['1min'];
      loadElement.style.color = loadValue > 4 ? 'var(--color-error)' :
                               loadValue > 2 ? 'var(--color-warning)' : 'var(--color-success)';
    }
  } catch (error) {
    console.error('Failed to fetch system health:', error);
  }
}

// Toggle system health widgets visibility
function toggleSystemHealthWidgets(show) {
  const widgetsContainer = document.getElementById('system-health-widgets');
  if (widgetsContainer) {
    widgetsContainer.style.display = show ? 'grid' : 'none';
  }
}

function showNotification(message, success = true) {
  const notification = document.getElementById('notification');
  if (!notification) return;
  
  notification.textContent = message;
  
  // Clear existing classes and set base notification class
  notification.className = 'notification';
  
  // Add appropriate type class
  if (!success) {
    notification.classList.add('error');
  }
  
  // Add show class to make it visible
  notification.classList.add('show');
  
  // Auto-hide after 3 seconds
  setTimeout(() => {
    if (notification) {
      notification.classList.remove('show');
    }
  }, 3000);
}

function showSpinner(show) {
  const spinner = document.getElementById('spinner');
  if (show) spinner.classList.add('show');
  else spinner.classList.remove('show');
}

function showModal(proc) {
  const modal = document.getElementById('process-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const overlay = document.getElementById('modal-overlay');
  const killBtn = document.getElementById('kill-btn');
  const restartBtn = document.getElementById('restart-btn');
  const backBtn = document.getElementById('back-btn');

  const isCurrentApp = proc.isCurrentApp;

  // Update title
  modalTitle.textContent = `${proc.shortName} (PID: ${proc.pid})`;
  if (isCurrentApp) {
    modalTitle.innerHTML += ' <span class="current-app-indicator">⚠️ Current App</span>';
  }

  // Enhanced process details
  modalBody.innerHTML = `
    <div class="process-details-grid">
      <div class="detail-section">
        <h4>Process Information</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <div class="detail-label">Process ID</div>
            <div class="detail-value"><code>${proc.pid}</code></div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Status</div>
            <div class="detail-value">
              <span class="status-indicator ${proc.status === 'running' ? 'status-running' : 'status-stopped'}">
                ${proc.status === 'running' ? 'Running' : 'Stopped'}
              </span>
            </div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Port</div>
            <div class="detail-value">${proc.port || 'N/A'}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">CPU Usage</div>
            <div class="detail-value">${proc.cpuPercent || '0.0'}%</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Memory Usage</div>
            <div class="detail-value">${proc.memPercent || '0.0'}% (${formatMemory(proc.memUsageKB || 0)})</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Process Name</div>
            <div class="detail-value">${proc.shortName}</div>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <h4>Command & Environment</h4>
        <div class="detail-item command-item">
          <div class="detail-label">Full Command</div>
          <div class="detail-value command-value">
            <code>${proc.command}</code>
          </div>
        </div>
      </div>

      ${isCurrentApp ? `
      <div class="detail-section warning-section">
        <div class="warning-content">
          <div class="warning-icon">⚠️</div>
          <div class="warning-text">
            <h4>Warning</h4>
            <p>This is the current Node Process Manager application. Be careful when killing or restarting this process as it may affect your current session.</p>
          </div>
        </div>
      </div>
      ` : ''}

      <div class="detail-section">
        <h4>Quick Actions</h4>
        <div class="action-hints">
          <p>Use the buttons below to manage this process, or use keyboard shortcuts:</p>
          <div class="keyboard-shortcuts">
            <kbd>K</kbd> Kill Process • <kbd>R</kbd> Restart Process • <kbd>Esc</kbd> Close
          </div>
        </div>
      </div>
    </div>
  `;

  // Store current process PID for actions
  modal.setAttribute('data-current-pid', proc.pid);

  // Setup action button handlers
  killBtn.onclick = async () => {
    const pid = modal.getAttribute('data-current-pid');
    if (pid && confirm(`Are you sure you want to kill process ${pid}?`)) {
      await performAction('kill', pid);
      hideModal();
    }
  };

  restartBtn.onclick = async () => {
    const pid = modal.getAttribute('data-current-pid');
    if (pid && confirm(`Are you sure you want to restart process ${pid}?`)) {
      await performAction('restart', pid);
      hideModal();
    }
  };

  backBtn.onclick = () => {
    hideModal();
  };

  // Handle modal overlay click to close
  overlay.addEventListener('click', hideModal);

  modal.classList.add('show');
  overlay.classList.add('show');
}

function hideModal() {
  const modal = document.getElementById('process-modal');
  const overlay = document.getElementById('modal-overlay');
  modal.classList.remove('show');
  overlay.classList.remove('show');
}

function renderTable(processes) {
  const tableBody = document.getElementById('process-table-body');
  const emptyState = document.getElementById('empty-state');

  if (!processes || processes.length === 0) {
    tableBody.innerHTML = '';
    emptyState.classList.add('show');
    return;
  }

  emptyState.classList.remove('show');

  tableBody.innerHTML = processes.map(proc => {
    const isCurrentApp = proc.isCurrentApp;
    const statusClass = proc.status === 'running' ? 'status-running' : 'status-stopped';
    const statusText = proc.status === 'running' ? 'Running' : 'Stopped';

    return `
      <tr data-pid="${proc.pid}">
        <td class="col-status">
          <span class="status-indicator ${statusClass}">${statusText}</span>
        </td>
        <td class="col-pid">
          <code>${proc.pid}</code>
        </td>
        <td class="col-port">
          ${proc.port || '-'}
        </td>
        <td class="col-cpu">
          ${proc.cpuPercent || '0.0'}%
        </td>
        <td class="col-memory">
          ${proc.memPercent || '0.0'}%
        </td>
        <td class="col-name">
          <div class="process-name">
            ${isCurrentApp ? '<span class="current-indicator" title="Current App"></span>' : ''}
            ${proc.shortName}
          </div>
        </td>
        <td class="col-command">
          <div class="process-command" title="${proc.command}">${proc.command}</div>
        </td>
      </tr>
    `;
  }).join('');
}

async function fetchAndRender(showLoading = false) {
  if (showLoading) showSpinner(true);
  try {
    const response = await fetch('/api/processes');
    allProcesses = await response.json();
    renderTable(filterProcesses(allProcesses));

    // Update system health data
    await updateSystemHealth();
  } finally {
    if (showLoading) showSpinner(false);
  }
}

// Settings Panel Functions
function openSettings() {
  const panel = document.getElementById('settings-panel');
  panel.classList.add('open');
}

function closeSettings() {
  const panel = document.getElementById('settings-panel');
  panel.classList.remove('open');
}

// Filter Functions
let currentFilter = 'all';

function setFilter(filter) {
  currentFilter = filter;

  // Update filter buttons
  document.querySelectorAll('.filter-toggle').forEach(btn => {
    btn.classList.remove('active');
  });
  document.querySelector(`[data-filter="${filter}"]`).classList.add('active');

  // Re-render table with filter
  renderTable(filterProcesses(allProcesses));
}

function filterProcesses(processes) {
  // Search filter
  const query = document.getElementById('search-bar')?.value?.trim().toLowerCase() || '';
  let filtered = processes;

  if (query) {
    filtered = filtered.filter(proc => {
      return proc.pid.toString().includes(query)
        || (proc.port && proc.port.toString().includes(query))
        || proc.shortName.toLowerCase().includes(query)
        || proc.command.toLowerCase().includes(query);
    });
  }

  // Type filter
  switch (currentFilter) {
    case 'node':
      filtered = filtered.filter(proc => proc.command.includes('node'));
      break;
    case 'current':
      filtered = filtered.filter(proc => proc.isCurrentApp);
      break;
    case 'with-port':
      filtered = filtered.filter(proc => proc.port && proc.port !== 'N/A' && proc.port !== '');
      break;
    case 'all':
    default:
      // No additional filtering
      break;
  }

  return filtered;
}

let autoRefreshTimer = null;

function setAutoRefreshInterval() {
  if (autoRefreshTimer) clearInterval(autoRefreshTimer);
  if (config.autoRefresh) {
    autoRefreshTimer = setInterval(fetchAndRender, config.refreshInterval || 5000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadConfig().then(() => {
    setAutoRefreshInterval();
    fetchAndRender(true);
  });

  // Settings panel with null checks
  const settingsClose = document.getElementById('settings-close');
  if (settingsClose) settingsClose.addEventListener('click', closeSettings);
  
  const settingsBtn = document.getElementById('settings-btn');
  if (settingsBtn) settingsBtn.addEventListener('click', openSettings);

  // Modal handling with null checks
  const modalClose = document.getElementById('modal-close');
  if (modalClose) modalClose.addEventListener('click', hideModal);
  
  const modalOverlay = document.getElementById('modal-overlay');
  if (modalOverlay) modalOverlay.addEventListener('click', hideModal);

  // Search and filters with null checks
  const searchBar = document.getElementById('search-bar');
  if (searchBar) {
    searchBar.addEventListener('input', () => {
      renderTable(filterProcesses(allProcesses));
    });
  }

  // Filter buttons
  document.querySelectorAll('.filter-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      setFilter(btn.getAttribute('data-filter'));
    });
  });

  // Refresh button with null check
  const refreshBtn = document.getElementById('refresh-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => fetchAndRender(true));
  }

  // Settings controls with null checks
  const autoRefreshToggle = document.getElementById('auto-refresh-toggle');
  if (autoRefreshToggle) {
    autoRefreshToggle.addEventListener('change', e => {
      updateConfigField('autoRefresh', e.target.checked);
      config.autoRefresh = e.target.checked;
      setAutoRefreshInterval();
    });
  }

  const refreshInterval = document.getElementById('refresh-interval');
  if (refreshInterval) {
    refreshInterval.addEventListener('change', e => {
      updateConfigField('refreshInterval', Number(e.target.value));
      config.refreshInterval = Number(e.target.value);
      setAutoRefreshInterval();
    });
  }

  const showAdvancedToggle = document.getElementById('show-advanced-toggle');
  if (showAdvancedToggle) {
    showAdvancedToggle.addEventListener('change', e => {
      updateConfigField('showAdvanced', e.target.checked);
      config.showAdvanced = e.target.checked;
    });
  }

  const showSystemStatsToggle = document.getElementById('show-system-stats-toggle');
  if (showSystemStatsToggle) {
    showSystemStatsToggle.addEventListener('change', e => {
      updateConfigField('showSystemStats', e.target.checked);
      config.showSystemStats = e.target.checked;
      toggleSystemHealthWidgets(e.target.checked);
    });
  }

  // Event delegation for dynamic elements
  document.addEventListener('click', async (e) => {
    // Handle row selection
    if (e.target.closest('tr[data-pid]')) {
      const row = e.target.closest('tr[data-pid]');
      const pid = row.getAttribute('data-pid');

      // Remove previous selection
      document.querySelectorAll('tr.selected').forEach(r => r.classList.remove('selected'));

      // Select current row
      row.classList.add('selected');
      selectedPid = pid;

      e.stopPropagation();
      return;
    }
  });

  // Keyboard shortcuts for actions
  document.addEventListener('keydown', async (e) => {
    // Check if modal is open
    const modal = document.getElementById('process-modal');
    const isModalOpen = modal.classList.contains('show');

    if (isModalOpen) {
      // Handle modal-specific shortcuts
      switch (e.key.toLowerCase()) {
        case 'escape':
          e.preventDefault();
          hideModal();
          break;
        case 'k':
          e.preventDefault();
          const killBtn = document.getElementById('kill-btn');
          if (killBtn) killBtn.click();
          break;
        case 'r':
          e.preventDefault();
          const restartBtn = document.getElementById('restart-btn');
          if (restartBtn) restartBtn.click();
          break;
      }
      return;
    }

    // Only handle shortcuts if we have a selected process
    if (!selectedPid) return;

    // Don't trigger shortcuts when typing in input fields
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    switch (e.key.toLowerCase()) {
      case 'v':
        e.preventDefault();
        await performAction('view', selectedPid);
        break;
      case 'k':
        e.preventDefault();
        await performAction('kill', selectedPid);
        break;
      case 'r':
        e.preventDefault();
        await performAction('restart', selectedPid);
        break;
      case 'arrowup':
        e.preventDefault();
        selectPreviousRow();
        break;
      case 'arrowdown':
        e.preventDefault();
        selectNextRow();
        break;
      case 'escape':
        e.preventDefault();
        // Close context menu if open
        document.getElementById('context-menu').classList.remove('show');
        break;
    }
  });

  // Context menu for table rows
  document.addEventListener('contextmenu', (e) => {
    // Check if right-clicked on a table row
    const row = e.target.closest('tr[data-pid]');
    if (row) {
      e.preventDefault();

      const pid = row.getAttribute('data-pid');
      const contextMenu = document.getElementById('context-menu');

      // Update selected process
      document.querySelectorAll('tr.selected').forEach(r => r.classList.remove('selected'));
      row.classList.add('selected');
      selectedPid = pid;

      // Position the context menu
      const menuWidth = 180;
      const menuHeight = 120;

      let left = e.clientX;
      let top = e.clientY;

      // Adjust if menu would go off-screen
      if (left + menuWidth > window.innerWidth) {
        left = window.innerWidth - menuWidth - 10;
      }

      if (top + menuHeight > window.innerHeight) {
        top = window.innerHeight - menuHeight - 10;
      }

      // Ensure menu doesn't go off edges
      left = Math.max(10, left);
      top = Math.max(10, top);

      contextMenu.style.left = left + 'px';
      contextMenu.style.top = top + 'px';

      // Store the PID for menu actions
      contextMenu.setAttribute('data-pid', pid);

      // Show the menu
      contextMenu.classList.add('show');
    }
  });

  // Handle context menu item clicks
  document.addEventListener('click', async (e) => {
    if (e.target.closest('.context-menu-item')) {
      const menuItem = e.target.closest('.context-menu-item');
      const action = menuItem.getAttribute('data-action');
      const contextMenu = document.getElementById('context-menu');
      const pid = contextMenu.getAttribute('data-pid');

      // Hide the context menu
      contextMenu.classList.remove('show');

      // Perform the action
      if (pid) {
        await performAction(action, pid);
      }

      e.stopPropagation();
      return;
    }

    // Hide context menu when clicking elsewhere
    if (!e.target.closest('#context-menu')) {
      document.getElementById('context-menu').classList.remove('show');
    }
  });
});

// Global variable to track selected process
let selectedPid = null;

// Perform action on a process
async function performAction(action, pid) {
  if (action === 'view') {
    showSpinner(true);
    const response = await fetch('/api/processes');
    const processes = await response.json();
    const proc = processes.find(p => p.pid === pid);
    showSpinner(false);
    if (proc) {
      showModal(proc);
    }
  } else if (action === 'kill' || action === 'restart') {
    showSpinner(true);
    const endpoint = `/api/processes/${pid}/${action}`;
    const res = await fetch(endpoint, { method: 'POST' });
    const result = await res.json();
    showSpinner(false);
    showNotification(result.message, result.success);
    fetchAndRender();
  }
}

// Select previous row
function selectPreviousRow() {
  const rows = Array.from(document.querySelectorAll('tr[data-pid]'));
  if (rows.length === 0) return;

  let currentIndex = rows.findIndex(row => row.classList.contains('selected'));
  if (currentIndex === -1) {
    // No selection, select first row
    currentIndex = 0;
  } else {
    // Select previous row, or last row if at first
    currentIndex = currentIndex > 0 ? currentIndex - 1 : rows.length - 1;
  }

  selectRowByIndex(currentIndex);
}

// Select next row
function selectNextRow() {
  const rows = Array.from(document.querySelectorAll('tr[data-pid]'));
  if (rows.length === 0) return;

  let currentIndex = rows.findIndex(row => row.classList.contains('selected'));
  if (currentIndex === -1) {
    // No selection, select first row
    currentIndex = 0;
  } else {
    // Select next row, or first row if at last
    currentIndex = currentIndex < rows.length - 1 ? currentIndex + 1 : 0;
  }

  selectRowByIndex(currentIndex);
}

// Select row by index
function selectRowByIndex(index) {
  const rows = Array.from(document.querySelectorAll('tr[data-pid]'));
  if (rows.length === 0 || index < 0 || index >= rows.length) return;

  // Remove previous selection
  document.querySelectorAll('tr.selected').forEach(r => r.classList.remove('selected'));

  // Select new row
  rows[index].classList.add('selected');
  selectedPid = rows[index].getAttribute('data-pid');

  // Scroll into view if needed
  rows[index].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
