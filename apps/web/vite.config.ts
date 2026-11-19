import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const API = process.env.ANU_API_URL ?? 'http://localhost:8787';
const require = createRequire(import.meta.url);
const materialIcons = dirname(require.resolve('material-icon-theme/package.json'));

// Vite's import.meta.glob excludes node_modules. Generate explicit imports so
// every official Material SVG still uses Vite's hashed asset/URL pipeline.
function materialIconAssets() {
  const id = 'virtual:material-icon-assets';
  return {
    name: 'material-icon-assets',
    resolveId(source: string) { if (source === id) return `\0${id}`; },
    load(source: string) {
      if (source !== `\0${id}`) return;
      const entries = readdirSync(join(materialIcons, 'icons'))
        .filter(name => name.endsWith('.svg'))
        .sort()
        .map((name, index) => `import icon${index} from ${JSON.stringify(`material-icon-theme/icons/${name}?url`)};`);
      const values = readdirSync(join(materialIcons, 'icons'))
        .filter(name => name.endsWith('.svg'))
        .sort()
        .map((name, index) => `  ${JSON.stringify(name)}: icon${index}`);
      return `${entries.join('\n')}\nexport const materialIconAssets = {\n${values.join(',\n')}\n};`;
    },
  };
}

export default defineConfig({
  plugins: [materialIconAssets(), react()],
  resolve: {
    alias: { '@shared': fileURLToPath(new URL('./src/shared', import.meta.url)) },
  },
  server: {
    host: '127.0.0.1',
    allowedHosts: ['.trycloudflare.com'],
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: API, changeOrigin: false, ws: true },
    },
  },
  // noVNC uses top-level await, so target ES2022+.
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
});
