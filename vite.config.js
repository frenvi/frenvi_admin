import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Admin UI runs on its own port (default 5173).
 * Backend API is a separate origin (default https://api.frenvi.co).
 * Dev server proxies /api + /socket.io → backend so the two stay decoupled.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backend = String(env.VITE_BACKEND_URL || 'https://api.frenvi.co').replace(/\/$/, '');
  const adminPort = Number(env.VITE_ADMIN_DEV_PORT) || 5173;

  const redirectRootToAdmin = {
    name: 'redirect-root-to-admin',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/' || req.url === '') {
          res.statusCode = 302;
          res.setHeader('Location', '/admin/');
          res.end();
          return;
        }
        next();
      });
    }
  };

  return {
    plugins: [react(), redirectRootToAdmin],
    // On Vercel, process.env.VERCEL is auto-set to '1' at build time — use '/' (root).
    // On the API server (api.frenvi.co), app lives at /admin/ so keep that prefix.
    base: process.env.VERCEL ? '/' : (env.VITE_BASE_URL || '/admin/'),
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
