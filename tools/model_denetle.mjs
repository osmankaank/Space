// Model sözleşmesi denetimi (bağımlılıksız): node tools/model_denetle.mjs [dosya.glb ...]
// Burun +Z, üst +Y, boy 1, merkez ortada; motor_* ve namlu_* düğümleri; en çok iki malzeme (govde, isik); üçgen, doku, dosya sınırı.
// Modüler paket (public/assets/model/ayaz/*.glb): parça başı üçgen, toplam ≤ 25.000 üçgen / ≤ 4 MB, SOCKET_* / motor_* / namlu_* ve pozitif ölçek denetimi.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = fileURLToPath(new URL('../public/assets/model/', import.meta.url));
const AYAZ_KOK = join(KOK, 'ayaz');

/** Oyuncu gemisinin beş parçası (gemi_pisir.py): [üçgen, doku, MB]. Bütün gemiden ölçülür, tek başına ortalı ve boy 1 değildir. */
const GEMI_PARCA = { gemi_cekirdek: [8_500, 1024, 1.6], gemi_govde: [20_500, 2048, 4], gemi_govde_ayaz: [20_500, 2048, 4], gemi_govde_surgun: [20_500, 2048, 4], gemi_kanat: [11_500, 1024, 1.8], gemi_bicak: [7_500, 1024, 1.6], gemi_top: [10_500, 1024, 1.8] };

/** Yapılar, yük gemisi, enkaz ve kaya (yapi_pisir.py): [üçgen, doku, MB]. Kulenin boyu yüksekliğidir. */
const YAPI = { gobek: [16_500, 2048, 4], kol: [8_500, 1024, 1.8], depo: [10_500, 1024, 1.8], kule: [8_500, 1024, 1.8], yukgemisi: [13_500, 2048, 4], kruvazor: [16_500, 2048, 4], asteroit: [3_200, 1024, 1.6], mayin: [3_200, 512, 0.6] };
/** Üçgen, doku kenarı, dosya (MB). Oyuncu gemileri ve boss ayrıntılı, düşman hafif, sürü en hafif. */
const SINIR = (ad) => GEMI_PARCA[ad] ?? YAPI[ad] ?? (/_uzak$|^gezgin$/.test(ad) ? [1_900, 512, 0.6] : /^(demirkor|ayaz)/.test(ad) ? [25_500, 2048, 3] : ad === 'kristal' ? [4_000, 1024, 1.3] : ad === 'kredi' ? [700, 256, 0.2] : ad === 'maden' ? [900, 256, 0.2] : ad === 'dev' ? [14_500, 2048, 3] : [8_500, 1024, 1.6]);

/** Ayaz modüler parça sözleşmesi: [üçgen sınırı, zorunlu düğüm adları]. */
const MODUL_SOZLESME = {
    ayaz_cekirdek: [6_500, [
        'SOCKET_BURUN', 'SOCKET_CATAL_SOL', 'SOCKET_CATAL_SAG',
        'SOCKET_KANAT_SOL', 'SOCKET_KANAT_SAG', 'SOCKET_KANATCIK_SOL', 'SOCKET_KANATCIK_SAG',
        'SOCKET_ITICI_SOL', 'SOCKET_ITICI_SAG', 'SOCKET_KIC_ORTA', 'SOCKET_HALKA',
    ]],
    ayaz_halka:        [1_200, []],
    ayaz_burun_orta:   [2_200, ['namlu_burun']],
    ayaz_catal_sol:    [2_400, ['namlu_catal_sol']],
    ayaz_catal_sag:    [2_400, ['namlu_catal_sag']],
    ayaz_kanat_sol:    [2_800, ['namlu_kanat_sol', 'rcs_sol']],
    ayaz_kanat_sag:    [2_800, ['namlu_kanat_sag', 'rcs_sag']],
    ayaz_kanatcik_sol: [1_200, []],
    ayaz_kanatcik_sag: [1_200, []],
    ayaz_itici_sol:    [2_200, ['motor_sol']],
    ayaz_itici_sag:    [2_200, ['motor_sag']],
    ayaz_kic_orta:     [1_400, ['motor_orta']],
};

/** WebP başlığından genişlik (VP8, VP8L, VP8X). */
function webpEn(b) {
    const t = b.toString('latin1', 12, 16);
    if (t === 'VP8X') return 1 + b.readUIntLE(24, 3);
    if (t === 'VP8L') return 1 + (b.readUInt32LE(21) & 0x3fff);
    return b.readUInt16LE(26) & 0x3fff;
}

function glbOku(yol) {
    const b = readFileSync(yol), n = b.readUInt32LE(12);
    return { b, j: JSON.parse(b.toString('utf8', 20, 20 + n)), veri: 28 + n };
}

function denetleTek(yol, moduler) {
    const { b, j, veri } = glbOku(yol), ad = basename(yol, '.glb'), sorun = [];
    const kotu = (kosul, m) => { if (kosul) sorun.push(m); };
    const parca = j.meshes.flatMap(m => m.primitives), ucgen = parca.reduce((t, p) => t + j.accessors[p.indices].count / 3, 0);
    const mn = [0, 1, 2].map(i => Math.min(...parca.map(p => j.accessors[p.attributes.POSITION].min[i])));
    const mx = [0, 1, 2].map(i => Math.max(...parca.map(p => j.accessors[p.attributes.POSITION].max[i])));
    const dugum = (d) => (j.nodes ?? []).filter(q => d.test(q.name ?? ''));
    const dugumAdlari = new Set((j.nodes ?? []).map(q => q.name));

    // Uzunluğu sıfır normal NaN piksel üretir, ışıma onu ekrana siyah blok olarak yayar (Çöküş kapısında böyle oldu)
    const bozuk = parca.reduce((t, p) => {
        const a = j.accessors[p.attributes.NORMAL], v = a && j.bufferViews[a.bufferView];
        if (!v || a.componentType !== 5126) return t;
        for (let i = 0, o = veri + (v.byteOffset ?? 0) + (a.byteOffset ?? 0); i < a.count; i++, o += v.byteStride ?? 12)
            if (!(Math.hypot(b.readFloatLE(o), b.readFloatLE(o + 4), b.readFloatLE(o + 8)) > 1e-4)) t++;
        return t;
    }, 0);
    kotu(bozuk, `${bozuk} bozuk normal`);

    // Ters/negatif aynalama ölçeği kontrolü
    kotu((j.nodes ?? []).some(q => (q.scale ?? [1, 1, 1]).some(s => s < 0)), 'negatif scale (aynalama uygulanmamış)');
    // Altı silah tek dosyada, dokusuz; her biri kendi tabanından ölçülür (silah_pisir.py)
    const silah = ad === 'silah';
    kotu(!silah && (!j.materials.some(m => m.name === 'govde') || j.materials.length > 2 || j.materials.some(m => !['govde', 'isik'].includes(m.name))), `malzemeler: ${j.materials.map(m => m.name)}`);

    if (silah) {
        for (const g of ['lazer', 'roket', 'mayin', 'yildirim', 'sok', 'dron']) kotu(!dugumAdlari.has(g), `eksik silah: ${g}`);
        kotu(ucgen > 12_000 || b.length > 0.5 * 1048576, `${ucgen} üçgen, ${(b.length / 1048576).toFixed(2)} MB; sınır 12.000 ve 0,5`);
    } else if (moduler) {
        const [ucgenS, gerekli] = MODUL_SOZLESME[ad] ?? [6_500, []];
        for (const g of gerekli) kotu(!dugumAdlari.has(g), `eksik düğüm: ${g}`);
        if (ad === 'ayaz_halka') kotu(!j.materials.some(m => m.name === 'isik'), 'ayaz_halka isik malzemesi taşımalı');
        kotu(ucgen > ucgenS, `${ucgen} üçgen, sınır ${ucgenS}`);
        for (const im of j.images ?? []) {
            const v = j.bufferViews[im.bufferView], en = webpEn(b.subarray(veri + (v.byteOffset ?? 0)));
            kotu(im.mimeType !== 'image/webp' || en > 2048, `doku ${im.name}: ${im.mimeType} ${en}`);
        }
    } else {
        const [ucgenS, dokuS, mbS] = SINIR(ad);
        const gemi = ad in GEMI_PARCA;
        if (gemi) kotu(!dugum(/^namlu_/).length || (/cekirdek|govde/.test(ad) && !dugum(/^motor_/).length), 'namlu_* ya da motor_* yok');
        else if (!['kristal', 'kredi', 'maden'].includes(ad) && !(ad in YAPI)) for (const d of ['motor', 'namlu']) kotu(!dugum(new RegExp(`^${d}_`)).length, `${d}_* düğümü yok`);
        if (gemi) kotu(mx[2] > 0.56 || mn[2] < -0.5 || Math.max(-mn[0], mx[0]) > 0.4, `yeri tutmuyor: ${mn.map(v => v.toFixed(2))} / ${mx.map(v => v.toFixed(2))}`);
        const eks = ad === 'kule' ? 1 : 2;
        kotu(!gemi && Math.abs(mx[eks] - mn[eks] - 1) > 0.02, `boy ${(mx[eks] - mn[eks]).toFixed(3)}, 1 olmalı (burun +Z)`);
        kotu(!gemi && [0, 1, 2].some(i => Math.abs(mx[i] + mn[i]) > 0.03), `merkez ortada değil: ${mn.map(v => v.toFixed(2))} / ${mx.map(v => v.toFixed(2))}`);
        kotu(dugum(/^motor_/).some(q => (q.translation?.[2] ?? 0) > (gemi ? -0.1 : -0.2)), 'motor önde: burun ters');
        kotu(ucgen > ucgenS, `${ucgen} üçgen, sınır ${ucgenS}`);
        for (const im of j.images ?? []) {
            const v = j.bufferViews[im.bufferView], en = webpEn(b.subarray(veri + (v.byteOffset ?? 0)));
            kotu(im.mimeType !== 'image/webp' || en > dokuS, `doku ${im.name}: ${im.mimeType} ${en}`);
        }
        kotu(b.length > mbS * 1048576, `${(b.length / 1048576).toFixed(2)} MB, sınır ${mbS}`);
    }

    console.log(`${sorun.length ? 'HATA ' : 'tamam'} ${moduler ? 'ayaz/' : ''}${ad}: ${ucgen} üçgen, ${(b.length / 1048576).toFixed(2)} MB, ${mx.map((v, i) => (v - mn[i]).toFixed(2)).join('×')}${sorun.map(s => `\n      ${s}`).join('')}`);
    return { hata: sorun.length, ucgen, bayt: b.length };
}

let hata = 0;
const arglar = process.argv.slice(2);
if (arglar.length) {
    for (const yol of arglar) {
        const ad = basename(yol, '.glb');
        hata += denetleTek(yol, ad in MODUL_SOZLESME).hata;
    }
} else {
    for (const f of readdirSync(KOK).filter(f => f.endsWith('.glb'))) {
        hata += denetleTek(join(KOK, f), false).hata;
    }
    if (existsSync(AYAZ_KOK)) {
        let topUcgen = 0, topBayt = 0;
        const bulunan = new Set();
        for (const f of readdirSync(AYAZ_KOK).filter(f => f.endsWith('.glb')).sort()) {
            const r = denetleTek(join(AYAZ_KOK, f), true);
            hata += r.hata;
            topUcgen += r.ucgen;
            topBayt += r.bayt;
            bulunan.add(basename(f, '.glb'));
        }
        const eksik = Object.keys(MODUL_SOZLESME).filter(k => !bulunan.has(k));
        const paketSorun = [];
        if (eksik.length) paketSorun.push(`eksik modüller: ${eksik.join(', ')}`);
        if (topUcgen > 25_000) paketSorun.push(`toplam ${topUcgen} üçgen > 25000`);
        if (topBayt > 4 * 1048576) paketSorun.push(`toplam ${(topBayt / 1048576).toFixed(2)} MB > 4.00 MB`);
        console.log(`${paketSorun.length ? 'HATA ' : 'tamam'} ayaz_paket: ${bulunan.size}/12 modül, ${topUcgen} üçgen, ${(topBayt / 1048576).toFixed(2)} MB${paketSorun.map(s => `\n      ${s}`).join('')}`);
        hata += paketSorun.length;
    }
}
process.exit(hata ? 1 : 0);
