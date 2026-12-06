import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
    resolve: {
        alias: {
            '@': '/src'
        }
    },
    server: {
        port: 3000,
        open: '/cokus.html'
    },
    build: {
        target: 'esnext',
        sourcemap: true,
        rollupOptions: {
            input: {
                // Eski oyun (Orbital Command) ve ÇÖKÜŞ Faz 0 yan yana koşar.
                main: resolve(__dirname, 'index.html'),
                cokus: resolve(__dirname, 'cokus.html'),
            }
        }
    }
});
