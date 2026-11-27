const path = require('path');
const { spawn, execFileSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');

const services = [
  {
    name: 'BACKEND',
    color: '\x1b[34m',
    cwd: path.join(rootDir, 'backend'),
    script: path.join(rootDir, 'backend', 'node_modules', 'nodemon', 'bin', 'nodemon.js'),
    args: ['index.js'],
  },
  {
    name: 'USER',
    color: '\x1b[32m',
    cwd: path.join(rootDir, 'frontend user'),
    script: path.join(rootDir, 'frontend user', 'node_modules', 'vite', 'bin', 'vite.js'),
    args: [],
  },
  {
    name: 'ADMIN',
    color: '\x1b[35m',
    cwd: path.join(rootDir, 'frontend admin'),
    script: path.join(rootDir, 'frontend admin', 'node_modules', 'vite', 'bin', 'vite.js'),
    args: [],
  },
];

const RESET = '\x1b[0m';
const children = new Map();
let shuttingDown = false;

function writePrefixed(service, chunk, targetStream) {
  const prefix = `${service.color}[${service.name}]${RESET} `;
  const lines = chunk.toString().split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === lines.length - 1 && line === '') continue;
    targetStream.write(`${prefix}${line}\n`);
  }
}

function killProcessTree(child) {
  const pid = child && child.pid;
  if (!pid) return;
  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } catch {
      // Fallback if taskkill fails or process already exited
    }
    try {
      child.kill('SIGKILL');
    } catch {
      // Process already terminated
    }
  } else {
    try {
      process.kill(-pid, 'SIGTERM');
    } catch {
      try {
        child.kill('SIGTERM');
      } catch {
        // Process already terminated
      }
    }
  }
}

function killAllChildren() {
  for (const child of children.values()) {
    killProcessTree(child);
  }
  children.clear();
}

function shutdown(reason, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log(`\n[SYSTEM] Đang dừng toàn bộ hệ thống (${reason})...`);
  killAllChildren();
  console.log('[SYSTEM] Đã tắt toàn bộ Backend, Frontend User và Frontend Admin.');
  process.exit(exitCode);
}

for (const service of services) {
  const child = spawn(process.execPath, [service.script, ...service.args], {
    cwd: service.cwd,
    env: { ...process.env, FORCE_COLOR: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
    windowsHide: true,
  });

  children.set(service.name, child);

  child.stdout.on('data', (chunk) => writePrefixed(service, chunk, process.stdout));
  child.stderr.on('data', (chunk) => writePrefixed(service, chunk, process.stderr));

  child.on('error', (err) => {
    console.error(`[${service.name}] Lỗi khởi chạy:`, err.message);
    shutdown(`${service.name} error`, 1);
  });

  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      console.log(
        `\n[SYSTEM] Dịch vụ ${service.name} đã dừng (code=${code ?? 'null'}, signal=${signal ?? 'null'}).`
      );
      shutdown(`${service.name} exited`, code && code !== 0 ? code : 0);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));
process.on('SIGBREAK', () => shutdown('SIGBREAK', 0));
process.on('SIGHUP', () => shutdown('SIGHUP', 0));
process.on('uncaughtException', (err) => {
  console.error('[SYSTEM] Uncaught exception:', err);
  shutdown('uncaughtException', 1);
});
process.on('exit', () => {
  killAllChildren();
});
