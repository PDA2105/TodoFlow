import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { crx } from '@crxjs/vite-plugin';
import manifest from './manifest.json';

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(manifest.version),
  },
  plugins: [
    react(),
    tailwindcss(),
    crx({ manifest }),
  ],
  build: {
    sourcemap: false,
    rollupOptions: {
      input: {
        index: 'index.html',
      },
    },
  },
});
