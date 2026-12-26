const path = require('path');
const http = require('http');
const net = require('net');
const { execSync, execFileSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const backendDir = path.resolve(rootDir, 'backend');
const frontendDir = path.resolve(rootDir, 'frontend');
const viteBin = path.resolve(frontendDir, 'node_modules/vite/bin/vite.js');

const BACKEND_PORT = 5000;
const FRONTEND_PORT = 5173;

const trackedWindowPids = new Set();
let backendWindowPid = null;
let frontendWindowPid = null;
let monitorInterval = null;
let isShuttingDown = false;

try {
  process.title = 'MAIN CONTROLLER';
  process.stdout.write('\x1b]0;MAIN CONTROLLER\x07');
} catch {}

function getListeningPids(port) {
  const pids = new Set();
  try {
    const stdout = execSync('netstat -ano', { encoding: 'utf8' });
    for (const line of stdout.split(/\r?\n/)) {
      if (!line.includes('LISTENING')) continue;
      const parts = line.trim().split(/\s+/);
      if (parts.length < 5) continue;
      const localAddr = parts[1] || '';
      const pid = parts[parts.length - 1];
      if (
        (localAddr.endsWith(`:${port}`) ||
          localAddr === `0.0.0.0:${port}` ||
          localAddr === `[::]:${port}` ||
          localAddr === `[::1]:${port}` ||
          localAddr === `127.0.0.1:${port}`) &&
        pid &&
        pid !== '0'
      ) {
        pids.add(pid);
      }
    }
  } catch {}
  return Array.from(pids);
}

function isPortInUse(port) {
  return new Promise((resolve) => {
    const checkHost = (host) =>
      new Promise((resHost) => {
        const socket = new net.Socket();
        socket.setTimeout(500);
        socket.once('connect', () => {
          socket.destroy();
          resHost(true);
        });
        socket.once('timeout', () => {
          socket.destroy();
          resHost(false);
        });
        socket.once('error', () => {
          socket.destroy();
          resHost(false);
        });
        socket.connect(port, host);
      });

    Promise.all([checkHost('127.0.0.1'), checkHost('::1')]).then(([v4, v6]) => {
      resolve(v4 || v6 || getListeningPids(port).length > 0);
    });
  });
}

function isPidAlive(pid) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function terminateWindowTree(pid) {
  if (!pid) return;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /T /F /PID ${pid}`, { stdio: 'ignore' });
    } else {
      process.kill(pid, 'SIGTERM');
    }
  } catch {}
}

function shutdownAll(exitCode = 0, reason = null) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  if (monitorInterval) {
    clearInterval(monitorInterval);
    monitorInterval = null;
  }

  if (reason) console.log(`\n[MAIN CONTROLLER] ${reason}`);

  for (const pid of trackedWindowPids) {
    terminateWindowTree(pid);
  }
  trackedWindowPids.clear();
  backendWindowPid = null;
  frontendWindowPid = null;

  process.exit(exitCode);
}

function launchCmdWindow(title, workingDir, command) {
  if (process.platform !== 'win32') {
    throw new Error('Three-window CMD startup is only supported on Windows.');
  }

  const escapePs = (str) => str.replace(/'/g, "''");
  const fullCmd = `title ${title} && ${command}`;
  const psScript = [
    `$ProgressPreference = 'SilentlyContinue'`,
    `$p = Start-Process -FilePath 'cmd.exe' -WorkingDirectory '${escapePs(workingDir)}' -ArgumentList @('/k', '${escapePs(fullCmd)}') -PassThru`,
    `Write-Output $p.Id`
  ].join('; ');

  const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
  const stdout = execFileSync('powershell.exe', ['-NoProfile', '-EncodedCommand', encoded], {
    encoding: 'utf8'
  });

  const pid = parseInt(stdout.trim().split(/\r?\n/).pop(), 10);
  if (!Number.isInteger(pid) || pid <= 0) {
    throw new Error(`Failed to capture CMD window PID for ${title}`);
  }

  trackedWindowPids.add(pid);
  return pid;
}

function waitForHttpReady(url, label, watchedPid, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      if (isShuttingDown) return reject(new Error('Main controller shutting down'));
      if (watchedPid && !isPidAlive(watchedPid)) {
        return reject(new Error(`${label} window closed unexpectedly before becoming ready.`));
      }
      if (Date.now() - start > timeoutMs) {
        return reject(new Error(`${label} readiness check timed out after ${timeoutMs / 1000}s (GET ${url})`));
      }

      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode >= 200 && res.statusCode < 400) {
          resolve();
        } else {
          setTimeout(poll, 350);
        }
      });

      req.on('error', () => setTimeout(poll, 350));
      req.setTimeout(1000, () => req.destroy());
    };

    poll();
  });
}

function startWindowMonitor() {
  monitorInterval = setInterval(() => {
    if (isShuttingDown) return;

    if (backendWindowPid && !isPidAlive(backendWindowPid)) {
      trackedWindowPids.delete(backendWindowPid);
      backendWindowPid = null;
      shutdownAll(1, 'BACKEND SERVER window closed unexpectedly. Stopping FRONTEND SERVER.');
      return;
    }

    if (frontendWindowPid && !isPidAlive(frontendWindowPid)) {
      trackedWindowPids.delete(frontendWindowPid);
      frontendWindowPid = null;
      shutdownAll(1, 'FRONTEND SERVER window closed unexpectedly. Stopping BACKEND SERVER.');
    }
  }, 1000);
}

async function main() {
  console.log('======================================================');
  console.log('Agricultural Intelligence System — MAIN CONTROLLER');
  console.log('======================================================');

  // 1. Pre-flight port conflict & duplicate instance checks (never kill existing processes)
  for (const [label, port] of [
    ['Backend', BACKEND_PORT],
    ['Frontend', FRONTEND_PORT]
  ]) {
    const busy = await isPortInUse(port);
    if (busy) {
      const pids = getListeningPids(port);
      const pidInfo = pids.length > 0 ? ` (PID: ${pids.join(', ')})` : '';
      console.error(`[ERROR] ${label} port ${port} is already in use${pidInfo}.`);
      console.error('[ERROR] Existing process preserved. Stop the conflicting process or close the existing instance before starting.');
      process.exit(1);
    }
  }

  // 2. Launch Window 2: BACKEND SERVER
  console.log(`[MAIN CONTROLLER] Opening BACKEND SERVER window on port ${BACKEND_PORT}...`);
  backendWindowPid = launchCmdWindow(
    'BACKEND SERVER',
    backendDir,
    `"${process.execPath}" server.js`
  );
  console.log(`[MAIN CONTROLLER] BACKEND SERVER window opened (PID: ${backendWindowPid}).`);

  // 3. Wait for MongoDB + Backend /api/modules/status readiness before launching Frontend
  console.log('[MAIN CONTROLLER] Waiting for MongoDB connection and Backend API readiness...');
  try {
    await waitForHttpReady(
      `http://localhost:${BACKEND_PORT}/api/modules/status`,
      'BACKEND SERVER',
      backendWindowPid,
      30000
    );
    console.log(`[MAIN CONTROLLER] Backend health check passed (http://localhost:${BACKEND_PORT}/api/modules/status).`);
  } catch (err) {
    shutdownAll(1, err.message);
    return;
  }

  if (isShuttingDown) return;

  // 4. Launch Window 3: FRONTEND SERVER strictly on port 5173
  console.log(`[MAIN CONTROLLER] Opening FRONTEND SERVER window on port ${FRONTEND_PORT}...`);
  frontendWindowPid = launchCmdWindow(
    'FRONTEND SERVER',
    frontendDir,
    `"${process.execPath}" "${viteBin}" --port ${FRONTEND_PORT} --strictPort`
  );
  console.log(`[MAIN CONTROLLER] FRONTEND SERVER window opened (PID: ${frontendWindowPid}).`);

  // 5. Wait for Frontend Vite readiness
  try {
    await waitForHttpReady(
      `http://localhost:${FRONTEND_PORT}/`,
      'FRONTEND SERVER',
      frontendWindowPid,
      30000
    );
    console.log(`[MAIN CONTROLLER] Frontend readiness check passed (http://localhost:${FRONTEND_PORT}/).`);
  } catch (err) {
    shutdownAll(1, err.message);
    return;
  }

  if (isShuttingDown) return;

  startWindowMonitor();

  console.log('======================================================');
  console.log('All three windows are active:');
  console.log(`  1. MAIN CONTROLLER -> PID ${process.pid}`);
  console.log(`  2. BACKEND SERVER  -> http://localhost:${BACKEND_PORT} (PID ${backendWindowPid})`);
  console.log(`  3. FRONTEND SERVER -> http://localhost:${FRONTEND_PORT} (PID ${frontendWindowPid})`);
  console.log('======================================================');
  console.log('Press Ctrl+C in this MAIN CONTROLLER window to stop Backend & Frontend.');
}

process.on('SIGINT', () => shutdownAll(0, 'Received SIGINT (Ctrl+C). Stopping tracked server windows...'));
process.on('SIGBREAK', () => shutdownAll(0, 'Received SIGBREAK. Stopping tracked server windows...'));
process.on('SIGTERM', () => shutdownAll(0, 'Received SIGTERM. Stopping tracked server windows...'));

main().catch((err) => {
  shutdownAll(1, `Main controller fatal error: ${err.message}`);
});
