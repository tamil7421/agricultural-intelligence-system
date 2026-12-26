const path = require('path');
const { spawn } = require('child_process');

// Ensure terminal window title is FRONTEND SERVER
process.title = 'FRONTEND SERVER';
try {
  process.stdout.write('\x1b]0;FRONTEND SERVER\x07');
} catch (e) {}

const rootDir = path.resolve(__dirname, '..');
const frontendDir = path.resolve(rootDir, 'frontend');
const viteBin = path.resolve(frontendDir, 'node_modules/vite/bin/vite.js');

let viteChild = null;
let readyPrinted = false;
let urlPrinted = false;

function cleanLine(str) {
  return str.replace(/\x1B\[[0-9;]*[a-zA-Z]/g, '').trim();
}

function processLine(rawLine) {
  const clean = cleanLine(rawLine);
  if (!clean) return;

  // 1. Line 1: Vite server ready
  if (!readyPrinted && clean.includes('VITE') && clean.includes('ready in')) {
    console.log('Vite server ready');
    readyPrinted = true;
    return;
  }

  // 2. Line 2: URL
  if (!urlPrinted && clean.includes('Local:') && clean.includes('http')) {
    console.log('http://localhost:5173');
    urlPrinted = true;
    return;
  }

  // Fallback: If ready is printed and local line arrives
  if (readyPrinted && !urlPrinted && clean.includes('localhost:5173')) {
    console.log('http://localhost:5173');
    urlPrinted = true;
    return;
  }

  // Preserve fatal build errors or syntax errors
  const lower = clean.toLowerCase();
  if (lower.includes('error') || lower.includes('syntaxerror') || lower.includes('fatal')) {
    console.error(rawLine);
  }
}

// Spawn Vite strictly on port 5173
viteChild = spawn(process.execPath, [viteBin, '--port', '5173', '--strictPort'], {
  cwd: frontendDir,
  env: { ...process.env, FORCE_COLOR: '1' },
  stdio: ['inherit', 'pipe', 'pipe']
});

let stdoutBuf = '';

viteChild.stdout.on('data', (chunk) => {
  stdoutBuf += chunk.toString();
  const lines = stdoutBuf.split(/\r?\n/);
  stdoutBuf = lines.pop();
  for (const line of lines) {
    processLine(line);
  }
});

viteChild.stderr.on('data', (chunk) => {
  const clean = cleanLine(chunk.toString());
  if (clean.toLowerCase().includes('error') || clean.toLowerCase().includes('fatal')) {
    process.stderr.write(chunk);
  }
});

viteChild.on('close', (code) => {
  if (stdoutBuf.trim()) {
    processLine(stdoutBuf);
  }
  process.exit(code ?? 0);
});

// Clean termination
function cleanup() {
  if (viteChild) {
    try {
      viteChild.kill('SIGINT');
    } catch (e) {}
  }
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
