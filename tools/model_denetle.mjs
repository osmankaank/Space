// Model sözleşmesi denetimi (bağımlılıksız): node tools/model_denetle.mjs [dosya.glb ...]
// Burun +Z, üst +Y, boy 1, merkez ortada; motor_* ve namlu_* düğümleri; en çok iki malzeme (govde, isik); üçgen, doku, dosya sınırı.
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = fileURLToPath(new URL('../public/assets/model/', import.meta.url));
/** Üçgen, doku kenarı, dosya (MB). Oyuncu gemileri ve boss ayrıntılı, düşman hafif, sürü en hafif. */
const SINIR = (ad) => (/_uzak$|^gezgin$/.test(ad) ? [1_900, 512, 0.6] : /^(demirkor|ayaz)/.test(ad) ? [25_500, 2048, 3] : ad === 'kristal' ? [1_500, 512, 0.6] : ad === 'dev' ? [14_500, 2048, 3] : [8_500, 1024, 1.6]);

/** WebP başlığından genişlik (VP8, VP8L, VP8X). */
function webpEn(b) {
    const t = b.toString('latin1', 12, 16);
    if (t === 'VP8X') return 1 + b.readUIntLE(24, 3);
    if (t === 'VP8L') return 1 + (b.readUInt32LE(21) & 0x3fff);
    return b.readUInt16LE(26) & 0x3fff;
}

let hata = 0;
for (const yol of process.argv.length > 2 ? process.argv.slice(2) : readdirSync(KOK).filter(f => f.endsWith('.glb')).map(f => join(KOK, f))) {
    const b = readFileSync(yol), ad = basename(yol, '.glb'), n = b.readUInt32LE(12);
    const j = JSON.parse(b.toString('utf8', 20, 20 + n)), veri = 28 + n, sorun = [];
    const kotu = (kosul, m) => { if (kosul) sorun.push(m); };
    const [ucgenS, dokuS, mbS] = SINIR(ad);
    const parca = j.meshes.flatMap(m => m.primitives), ucgen = parca.reduce((t, p) => t + j.accessors[p.indices].count / 3, 0);
    const mn = [0, 1, 2].map(i => Math.min(...parca.map(p => j.accessors[p.attributes.POSITION].min[i])));
    const mx = [0, 1, 2].map(i => Math.max(...parca.map(p => j.accessors[p.attributes.POSITION].max[i])));
    const dugum = (d) => j.nodes.filter(q => d.test(q.name));
    if (ad !== 'kristal') for (const d of ['motor', 'namlu']) kotu(!dugum(new RegExp(`^${d}_`)).length, `${d}_* düğümü yok`);
    kotu(Math.abs(mx[2] - mn[2] - 1) > 0.02, `boy ${(mx[2] - mn[2]).toFixed(3)}, 1 olmalı (burun +Z)`);
    kotu([0, 1, 2].some(i => Math.abs(mx[i] + mn[i]) > 0.03), `merkez ortada değil: ${mn.map(v => v.toFixed(2))} / ${mx.map(v => v.toFixed(2))}`);
    kotu(dugum(/^motor_/).some(q => (q.translation?.[2] ?? 0) > -0.2), 'motor önde: burun ters');
    kotu(!j.materials.some(m => m.name === 'govde') || j.materials.length > 2 || j.materials.some(m => !['govde', 'isik'].includes(m.name)), `malzemeler: ${j.materials.map(m => m.name)}`);
    kotu(ucgen > ucgenS, `${ucgen} üçgen, sınır ${ucgenS}`);
    for (const im of j.images ?? []) { const v = j.bufferViews[im.bufferView], en = webpEn(b.subarray(veri + (v.byteOffset ?? 0))); kotu(im.mimeType !== 'image/webp' || en > dokuS, `doku ${im.name}: ${im.mimeType} ${en}`); }
    kotu(b.length > mbS * 1048576, `${(b.length / 1048576).toFixed(2)} MB, sınır ${mbS}`);
    console.log(`${sorun.length ? 'HATA ' : 'tamam'} ${ad}: ${ucgen} üçgen, ${(b.length / 1048576).toFixed(2)} MB, ${mx.map((v, i) => (v - mn[i]).toFixed(2)).join('×')}${sorun.map(s => `\n      ${s}`).join('')}`);
    hata += sorun.length;
}
process.exit(hata ? 1 : 0);
