import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
    server: {
        port: 3000,
        open: '/cokus.html',
    },
    build: {
        target: 'esnext',
        sourcemap: true,
        rollupOptions: {
            input: { cokus: resolve(__dirname, 'cokus.html'), arena: resolve(__dirname, 'arena.html') },
        },
    },
});
