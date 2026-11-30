import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Admin UI — Vite config
 * Dev server: http://localhost:5173/
 * Production: Vercel serves from root (/), assets at /assets/...
 * Backend API: https://api.frenvi.co (proxied in dev)
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backend = String(env.VITE_BACKEND_URL || 'https://api.frenvi.co').replace(/\/$/, '');
  const adminPort = Number(env.VITE_ADMIN_DEV_PORT) || 5173;

  return {
    plugins: [react()],
    // base '/' works on Vercel (root domain) and local dev.
    // If hosted under a sub-path on another server, set VITE_BASE_URL in that env.
    base: env.VITE_BASE_URL || '/',
    optimizeDeps: {
      exclude: ['agora-rtc-sdk-ng', 'lucide-react']
    },
    server: {
      port: adminPort,
      strictPort: true,
      host: true,
      cors: true,
      proxy: {
        '/api': {
          target: backend,
          changeOrigin: true,
          secure: backend.startsWith('https')
        },
        '/socket.io': {
          target: backend,
          ws: true,
          changeOrigin: true,
          secure: backend.startsWith('https'),
          configure: (proxy) => {
            proxy.on('error', (err) => {
              if (err.code !== 'ECONNABORTED' && err.code !== 'ECONNRESET') {
                console.warn('[Admin→API proxy]', err.message);
              }
            });
          }
        }
      }
    },
    preview: {
      port: adminPort,
      host: true
    }
  };
});
