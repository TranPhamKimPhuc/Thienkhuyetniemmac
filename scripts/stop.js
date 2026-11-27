const { execSync, execFileSync } = require('child_process');

const PORTS = [5000, 5173, 5174];

if (process.platform === 'win32') {
  const pids = new Set();
  try {
    const out = execSync('netstat -ano -p tcp', { encoding: 'utf8' });
    for (const line of out.split(/\r?\n/)) {
      const parts = line.trim().split(/\s+/);
      if (parts.length < 5 || parts[3] !== 'LISTENING') continue;
      const localAddr = parts[1];
      const port = Number(localAddr.slice(localAddr.lastIndexOf(':') + 1));
      const pid = Number(parts[4]);
      if (PORTS.includes(port) && pid > 0) {
        pids.add(pid);
      }
    }
  } catch (err) {
    console.error('[SYSTEM] Không thể kiểm tra các cổng đang mở:', err.message);
    process.exit(1);
  }

  if (pids.size === 0) {
    console.log('[SYSTEM] Không có dịch vụ nào đang chạy trên các cổng 5000, 5173, 5174.');
    process.exit(0);
  }

  for (const pid of pids) {
    let killed = false;
    try {
      execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
      killed = true;
    } catch {
      // Fallback to native kill
    }
    if (!killed) {
      try {
        process.kill(pid, 'SIGKILL');
        killed = true;
      } catch {
        // Already exited
      }
    }
    if (killed) {
      console.log(`[SYSTEM] Đã tắt tiến trình PID ${pid}.`);
    }
  }
  console.log('[SYSTEM] Đã dọn sạch toàn bộ tiến trình của hệ thống.');
} else {
  for (const port of PORTS) {
    try {
      execSync(`fuser -k ${port}/tcp`, { stdio: 'ignore' });
    } catch {
      // Ignore if not running
    }
  }
  console.log('[SYSTEM] Đã dọn sạch toàn bộ tiến trình của hệ thống.');
}
