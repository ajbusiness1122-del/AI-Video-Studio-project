import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
export default defineConfig({
  root: path.resolve(process.cwd(), 'client'),
  plugins: [react()],
  server: { host: '0.0.0.0', proxy: { '/api': 'http://localhost:10000' } },
  build: { outDir: path.resolve(process.cwd(), 'dist'), emptyOutDir: true }
});
