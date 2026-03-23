import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 开发：未设置 VITE_API_BASE 时，把 /api 代理到本机 FastAPI（fastapi_app，默认 8000）。
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.join(__dirname, 'src') },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
