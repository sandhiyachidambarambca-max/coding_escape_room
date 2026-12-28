import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.join(rootDir, 'backend');
const frontendDir = path.join(rootDir, 'frontend');
const phpExe = process.env.PHP_BIN || 'C:\\xampp\\php\\php.exe';

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      resolve(false);
    });
  });
}

async function main() {
  const children = [];
  const phpAlreadyRunning = await isPortOpen(8000);

  if (phpAlreadyRunning) {
    console.log('[dev] PHP API server is already running on http://127.0.0.1:8000');
  } else {
    console.log('[dev] Starting PHP API server on http://127.0.0.1:8000 ...');
    const phpProc = spawn(phpExe, ['-S', '127.0.0.1:8000', 'index.php'], {
      cwd: backendDir,
      stdio: 'inherit',
    });
    phpProc.on('error', (err) => {
      console.error(`[dev] Failed to start PHP (${phpExe}): ${err.message}`);
    });
    children.push(phpProc);
  }

  console.log('[dev] Starting Vite frontend on http://localhost:5173 ...');
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const viteProc = spawn(npmCmd, ['run', 'dev'], {
    cwd: frontendDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  children.push(viteProc);

  const shutdown = () => {
    for (const child of children) {
      if (!child.killed) {
        child.kill();
      }
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  viteProc.on('exit', (code) => {
    for (const child of children) {
      if (child !== viteProc && !child.killed) {
        child.kill();
      }
    }
    process.exit(code ?? 0);
  });
}

main();
