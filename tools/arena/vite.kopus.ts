// Yalnız KOPUŞ sayfasını derler: dist-kopus kendi başına bir klasördür, herhangi bir yere konabilir.
import { cpSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const kok = resolve(__dirname, '../..'), cikis = resolve(kok, 'dist-kopus');
export default defineConfig({
    root: kok, publicDir: false,
    build: { target: 'esnext', outDir: cikis, emptyOutDir: true, assetsDir: 'kod', rollupOptions: { input: { arena: resolve(kok, 'arena.html') } } },
    plugins: [{
        name: 'gerekli-varliklar',
        closeBundle() {
            mkdirSync(resolve(cikis, 'assets/gezegen'), { recursive: true });
            cpSync(resolve(kok, 'public/assets/ses'), resolve(cikis, 'assets/ses'), { recursive: true });
            for (const g of ['okyanus_2', 'volkanik_2', 'gaz_2', 'buzul_2', 'corak_1']) cpSync(resolve(kok, `public/assets/gezegen/${g}_renk.webp`), resolve(cikis, `assets/gezegen/${g}_renk.webp`));
        },
    }],
});
