import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
    server: {
        port: 3000,
        open: '/cokus.html',
    },
    build: {
        target: 'esnext',
        sourcemap: false,
        chunkSizeWarningLimit: 2000,
        rollupOptions: {
            input: { cokus: resolve(__dirname, 'cokus.html') },
        },
    },
});
