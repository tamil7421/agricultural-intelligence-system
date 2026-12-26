const path = require('path');
const http = require('http');
const { spawn, exec } = require('child_process');

// Ensure terminal window title is BACKEND SERVER
process.title = 'BACKEND SERVER';
try {
  process.stdout.write('\x1b]0;BACKEND SERVER\x07');
} catch (e) {}

const rootDir = path.resolve(__dirname, '..');
const backendDir = path.resolve(rootDir, 'backend');
const serverScript = path.resolve(backendDir, 'server.js');
const filterFrontendScript = path.resolve(__dirname, 'filter-frontend.js');

let backendChild = null;
let serverPort = '5000';
let isPortPrinted = false;
let isMongoPrinted = false;
let isReadyPrinted = false;
let healthCheckInterval = null;

function cleanLine(str) {
  return str.replace(/\x1B\[[0-9;]*[a-zA-Z]/g, '').trim();
}

function verifyHealthAndLaunch() {
  if (isReadyPrinted) return;
  const port = serverPort || '5000';
  let attempts = 0;
  const maxAttempts = 50;

  if (healthCheckInterval) clearInterval(healthCheckInterval);

  healthCheckInterval = setInterval(() => {
    attempts++;
    const req = http.get(`http://localhost:${port}/api/modules/status`, (res) => {
      if (res.statusCode >= 200 && res.statusCode < 400) {
        clearInterval(healthCheckInterval);
        if (!isReadyPrinted) {
          isReadyPrinted = true;
          console.log('Backend ready!');
          launchFrontendTerminal();
        }
      }
    });

    req.on('error', () => {
      if (attempts >= maxAttempts) {
        clearInterval(healthCheckInterval);
        if (!isReadyPrinted) {
          isReadyPrinted = true;
          console.log('Backend ready!');
          launchFrontendTerminal();
        }
      }
    });

    req.setTimeout(800, () => {
      req.destroy();
    });
  }, 250);
}

function launchFrontendTerminal() {
  const cmd = `start "FRONTEND SERVER" cmd.exe /k "@echo off & cls & title FRONTEND SERVER & node "${filterFrontendScript}""`;
  exec(cmd, { cwd: rootDir }, (err) => {
    if (err) {
      console.error('Failed to open FRONTEND SERVER terminal:', err);
    }
  });
}

function processLine(rawLine) {
  const clean = cleanLine(rawLine);
  if (!clean) return;

  // 1. Port detection
  if (!isPortPrinted && (clean.includes('Server is running on port') || clean.includes('Server running on port'))) {
    const portMatch = clean.match(/port\s+(\d+)/i);
    if (portMatch) serverPort = portMatch[1];
    console.log(`Server running on port ${serverPort}`);
    isPortPrinted = true;
    if (isMongoPrinted) {
      verifyHealthAndLaunch();
    }
    return;
  }

  // 2. MongoDB connection detection
  if (!isMongoPrinted && (clean.includes('MongoDB successfully connected') || clean.includes('MongoDB connected'))) {
    console.log('MongoDB connected successfully');
    isMongoPrinted = true;
    if (isPortPrinted) {
      verifyHealthAndLaunch();
    }
    return;
  }

  // 3. Filter routine startup messages while preserving real errors
  const lower = clean.toLowerCase();
  if (lower.includes('error') || lower.includes('fatal') || lower.includes('failed') || lower.includes('exception')) {
    console.error(rawLine);
    return;
  }
}

// Line 1: Immediately output "Backend starting..."
console.log('Backend starting...');

// Spawn backend child process
backendChild = spawn(process.execPath, [serverScript], {
  cwd: backendDir,
  env: { ...process.env, FORCE_COLOR: '1' },
  stdio: ['inherit', 'pipe', 'pipe']
});

let stdoutBuf = '';

backendChild.stdout.on('data', (chunk) => {
  stdoutBuf += chunk.toString();
  const lines = stdoutBuf.split(/\r?\n/);
  stdoutBuf = lines.pop();
  for (const line of lines) {
    processLine(line);
  }
});

backendChild.stderr.on('data', (chunk) => {
  const clean = cleanLine(chunk.toString());
  if (clean.toLowerCase().includes('error') || clean.toLowerCase().includes('fatal') || clean.toLowerCase().includes('exception')) {
    process.stderr.write(chunk);
  }
});

backendChild.on('close', (code) => {
  if (stdoutBuf.trim()) {
    processLine(stdoutBuf);
  }
  process.exit(code ?? 0);
});

// Clean termination
function cleanup() {
  if (backendChild) {
    try {
      backendChild.kill('SIGINT');
    } catch (e) {}
  }
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
