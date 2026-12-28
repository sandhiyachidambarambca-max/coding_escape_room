import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function isPortListening(port, host = '127.0.0.1') {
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

function autoPhpBackendPlugin(env) {
  let phpProc = null;
  const apiPort = Number(env.API_PORT || 8000);
  const apiHost = env.API_HOST || '127.0.0.1';
  const phpBin = env.PHP_BIN || process.env.PHP_BIN || 'C:\\xampp\\php\\php.exe';

  return {
    name: 'auto-php-backend',
    async configureServer(server) {
      const running = await isPortListening(apiPort, apiHost);
      if (!running) {
        const currentDir = path.dirname(fileURLToPath(import.meta.url));
        const backendDir = path.resolve(currentDir, '..', 'backend');
        phpProc = spawn(phpBin, ['-S', `${apiHost}:${apiPort}`, 'index.php'], {
          cwd: backendDir,
          stdio: 'ignore',
          windowsHide: true,
        });
        phpProc.on('error', (err) => {
          console.error(`[auto-php-backend] Failed to launch PHP: ${err.message}`);
        });
        console.log(`[auto-php-backend] Started PHP API server on http://${apiHost}:${apiPort}`);
      }

      server.httpServer?.once('close', () => {
        if (phpProc && !phpProc.killed) {
          phpProc.kill();
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const rootEnv = loadEnv(mode, path.resolve(currentDir, '..'), '');
  const frontendEnv = loadEnv(mode, currentDir, '');
  const mergedEnv = { ...rootEnv, ...frontendEnv };

  const port = Number(mergedEnv.VITE_PORT || 5174);
  const proxyTarget = mergedEnv.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000';

  return {
    plugins: [react(), autoPhpBackendPlugin(mergedEnv)],
    server: {
      port,
      strictPort: true,
      watch: {
        usePolling: true,
        interval: 250,
      },
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
