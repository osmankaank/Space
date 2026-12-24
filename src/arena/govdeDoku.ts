// Gövde kaplaması: levha çizgileri, perçin, aşınma. Tuvalde bir kez çizilir; renk ve pürüz + normal haritası çıkar.

import * as THREE from 'three';

const BOY = 1024;
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

export function govdeDokusu(): { renk: THREE.CanvasTexture; normal: THREE.DataTexture; puruz: THREE.CanvasTexture } {
    const r = rng(77), tuval = (): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = c.height = BOY; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
    const [rc, R] = tuval(), [yc, Y] = tuval(), [pc, P] = tuval();
    R.fillStyle = '#fff'; R.fillRect(0, 0, BOY, BOY);
    Y.fillStyle = '#808080'; Y.fillRect(0, 0, BOY, BOY);
    P.fillStyle = '#7a7a7a'; P.fillRect(0, 0, BOY, BOY);
    const levha: [number, number, number, number][] = [];
    const bol = (x: number, y: number, w: number, h: number, d: number): void => {
        if (d <= 0 || (w < 110 && h < 110) || (d < 3 && r() < 0.14)) { levha.push([x, y, w, h]); return; }
        const o = 0.32 + r() * 0.36;
        if (w > h * (0.7 + r() * 0.6)) { const a = Math.round((w * o) / 16) * 16; bol(x, y, a, h, d - 1); bol(x + a, y, w - a, h, d - 1); }
        else { const a = Math.round((h * o) / 16) * 16; bol(x, y, w, a, d - 1); bol(x, y + a, w, h - a, d - 1); }
    };
    bol(0, 0, BOY, BOY, 7);
    for (const [x, y, w, h] of levha) {
        const t = 0.86 + r() * 0.14, g = Math.round(255 * t);
        R.fillStyle = `rgb(${g},${g},${Math.min(255, g + 3)})`; R.fillRect(x, y, w, h);
        const yk = 118 + Math.round(r() * 26); Y.fillStyle = `rgb(${yk},${yk},${yk})`; Y.fillRect(x + 2, y + 2, w - 4, h - 4);
        const pr = 92 + Math.round(r() * 70); P.fillStyle = `rgb(${pr},${pr},${pr})`; P.fillRect(x, y, w, h);
        for (const [c, st, lw] of [[R, 'rgba(18,22,30,.62)', 3], [Y, '#3a3a3a', 4], [P, '#c8c8c8', 4]] as const) { c.strokeStyle = st; c.lineWidth = lw; c.strokeRect(x, y, w, h); }
        if (w > 60 && h > 60) {
            if (r() < 0.55) for (const [a, b] of [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]]) { Y.fillStyle = '#b8b8b8'; Y.beginPath(); Y.arc(x + a, y + b, 3, 0, 7); Y.fill(); R.fillStyle = 'rgba(20,24,32,.35)'; R.beginPath(); R.arc(x + a, y + b, 3.4, 0, 7); R.fill(); }
            const q = r();
            if (q < 0.2) { const n = 3 + Math.floor(r() * 4), bw = w * 0.5, bx = x + w * 0.25; for (let i = 0; i < n; i++) { const by = y + h * 0.3 + (i * h * 0.4) / n; Y.fillStyle = '#404040'; Y.fillRect(bx, by, bw, (h * 0.2) / n); R.fillStyle = 'rgba(12,14,20,.7)'; R.fillRect(bx, by, bw, (h * 0.2) / n); } }
            else if (q < 0.36) { Y.strokeStyle = '#555'; Y.lineWidth = 3; Y.strokeRect(x + w * 0.2, y + h * 0.2, w * 0.6, h * 0.6); R.strokeStyle = 'rgba(18,22,30,.35)'; R.lineWidth = 2; R.strokeRect(x + w * 0.2, y + h * 0.2, w * 0.6, h * 0.6); }
            else if (q < 0.44) { R.fillStyle = 'rgba(30,36,48,.55)'; R.fillRect(x + 8, y + 8, w - 16, h - 16); }
        }
        // Kenar aşınması
        for (let i = 0; i < 7; i++) { const a = r() * w, b = r() < 0.5 ? r() * 7 : h - r() * 7; R.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.12})`; R.fillRect(x + a, y + b, 4 + r() * 22, 1 + r() * 2); }
    }
    for (let i = 0; i < 1600; i++) { const a = r() * BOY, b = r() * BOY; R.fillStyle = `rgba(20,24,32,${r() * 0.05})`; R.beginPath(); R.arc(a, b, 2 + r() * 14, 0, 7); R.fill(); }

    const im = Y.getImageData(0, 0, BOY, BOY).data, N = new Uint8Array(BOY * BOY * 4), yk = (x: number, y: number) => im[(((y + BOY) % BOY) * BOY + ((x + BOY) % BOY)) * 4] / 255;
    for (let y = 0; y < BOY; y++) for (let x = 0; x < BOY; x++) {
        const dx = (yk(x - 1, y) - yk(x + 1, y)) * 2.4, dy = (yk(x, y - 1) - yk(x, y + 1)) * 2.4, l = Math.hypot(dx, dy, 1), i = (y * BOY + x) * 4;
        N[i] = (dx / l * 0.5 + 0.5) * 255; N[i + 1] = (-dy / l * 0.5 + 0.5) * 255; N[i + 2] = (1 / l * 0.5 + 0.5) * 255; N[i + 3] = 255;
    }
    const ayar = <T extends THREE.Texture>(t: T, srgb = false): T => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    return { renk: ayar(new THREE.CanvasTexture(rc), true), puruz: ayar(new THREE.CanvasTexture(pc)), normal: ayar(new THREE.DataTexture(N, BOY, BOY)) };
}
