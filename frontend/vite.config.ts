import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/',
  define: {
    __BUILD_STAMP__: JSON.stringify(String(Date.now())),
  },
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    sourcemap: false,
    outDir: 'dist',
  },
});
