import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { fileURLToPath, URL } from 'node:url';
import handler from './api/contact.ts';

const envDir = fileURLToPath(new URL('.', import.meta.url));

function applyEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) continue;
    const index = line.indexOf('=');
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key) process.env[key] = value;
  }
}

function applyLocalEnv(mode: string) {
  // Read files directly. Vite's loadEnv keeps the first process.env value, so an
  // earlier empty SMTP_* entry would otherwise hide later .env updates.
  for (const file of ['.env', '.env.local', `.env.${mode}`, `.env.${mode}.local`]) {
    applyEnvFile(path.join(envDir, file));
  }
}

function apiContactPlugin(mode: string): Plugin {
  return {
    name: 'api-contact-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const requestPath = req.url?.split('?')[0];
        if (requestPath === '/api/contact') {
          applyLocalEnv(mode);
          await handler(req, res);
        } else {
          next();
        }
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  applyLocalEnv(mode);

  return {
    plugins: [react(), apiContactPlugin(mode)],
    server: {
      watch: {
        // Chrome locks unfinished downloads. Watching them crashes the dev server on Windows.
        ignored: ['**/.git/**', '**/node_modules/**', '**/*.crdownload']
      }
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: (id) => {
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router')) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/gsap')) {
              return 'gsap-vendor';
            }
            if (id.includes('node_modules/framer-motion')) {
              return 'animation-vendor';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'ui-vendor';
            }
            return undefined;
          }
        }
      }
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  };
});
