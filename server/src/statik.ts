// Derlenmiş oyunu (dist) oyun sunucusuyla aynı kapıdan verir: arkadaş tek bağlantıya tıklar, kurulum yok.

import { createReadStream, statSync } from 'node:fs';
import type { RequestListener } from 'node:http';
import { extname, join, sep } from 'node:path';

const TUR: Record<string, string> = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
    '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg',
};

/** İstenen adresin dosyası; klasörün dışına çıkan ya da bozuk adres null. */
export function dosyaYolu(kok: string, url: string): string | null {
    let yol: string;
    try { yol = decodeURIComponent(url.split('?')[0]); } catch { return null; }
    if (yol.includes('\0') || yol.split(/[\\/]/).includes('..')) return null;
    const d = join(kok, yol === '/' ? 'cokus.html' : yol);
    return d.startsWith(kok + sep) ? d : null;
}

export function statikSunucu(kok: string): RequestListener {
    return (istek, cevap) => {
        if (istek.method !== 'GET' && istek.method !== 'HEAD') { cevap.writeHead(405).end(); return; }
        const url = istek.url ?? '/', d = dosyaYolu(kok, url), st = d ? statSync(d, { throwIfNoEntry: false }) : undefined;
        if (!d || !st?.isFile()) { cevap.writeHead(404).end(); return; }
        cevap.writeHead(200, {
            'content-type': TUR[extname(d).toLowerCase()] ?? 'application/octet-stream', 'content-length': st.size,
            'cache-control': url.startsWith('/assets/') ? 'max-age=3600' : 'no-cache',
        });
        if (istek.method === 'HEAD') { cevap.end(); return; }
        createReadStream(d).on('error', () => cevap.destroy()).pipe(cevap);
    };
}
