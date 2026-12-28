import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'three-core';
          if (
            id.includes('node_modules/@react-three/') ||
            id.includes('node_modules/postprocessing/') ||
            id.includes('node_modules/three-stdlib/')
          ) {
            return 'r3f-ecosystem';
          }
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/zustand/') ||
            id.includes('node_modules/lucide-react/')
          ) {
            return 'react-vendor';
          }
          if (id.includes('/data/songs.json') || id.includes('\\data\\songs.json')) {
            return 'archive-catalog';
          }
          return undefined;
        },
      },
    },
  },
});
