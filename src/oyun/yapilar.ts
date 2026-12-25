// Yapılar: istasyon, arena ve kara borsa aynı dört modülden dizilir (göbek, yanaşma kolu, depo, sinyal kulesi; tools/yapi_pisir.py).
// Dizilim yıldızın tohumundan çıkar: aynı istasyon hep aynı görünür. Düşmüş istasyon aynı modüllerin kırılıp sönmüşüdür.

import * as THREE from 'three';
import { HANEDANLAR, tersane } from '../../shared/oyun/hanedan';
import type { Sistem } from '../../shared/oyun/galaksi';
import { zarci } from '../../shared/oyun/sistem';
import { YAPI_ADI } from '../../shared/oyun/yapi';
import { vurusEkle } from './mermiCizim';
import { modelKur, type ModelAd } from './modeller';

/** Göbeğin eni, kolun ve deponun boyu, kulenin yüksekliği (br). Kolun ucundaki kelepçe, yanaşan geminin burnuna denk gelir. */
const GOBEK = 360, KOL = 330, DEPO = 250, KULE = 190, BINDIR = 14;

type Modul = 'kol' | 'depo' | 'bos';
/** Yakalar: 0 güney (yanaşılan yön, hep kol), sonra saat yönünün tersine. */
const DIZILIM: readonly (readonly Modul[][])[] = [
    [['kol'], ['depo'], ['kol'], ['depo']],
    [['kol'], ['kol'], ['depo'], ['kol']],
    [['kol'], ['depo', 'kol'], ['depo'], ['kol']],
    [['kol'], ['kol'], ['depo', 'depo'], ['depo']],
];

function modul(ad: ModelAd, boy: number): THREE.Group {
    const g = new THREE.Group();
    g.add(modelKur(ad, boy).g);
    return g;
}

/** Karartır: güçsüz yapı yalnız yıldız ışığıyla görünür. */
export function sondur(g: THREE.Object3D, kat: number): void {
    g.traverse(o => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const k = m.material = (m.material as THREE.MeshStandardMaterial).clone();
        k.color.multiplyScalar(kat);
        k.emissiveIntensity = 0;
    });
}

export function istasyonKur(s: Sistem): THREE.Group {
    const g = new THREE.Group(), zar = zarci(s.tohum ^ 0x15a7), dusmus = !!s.han?.dusmus, egri = () => (dusmus ? (zar() - 0.5) * 0.3 : 0);
    g.add(modul('gobek', GOBEK));
    DIZILIM[Math.floor(zar() * DIZILIM.length)].forEach((zincir, yaka) => {
        const kol = new THREE.Group();
        kol.rotation.y = yaka * Math.PI / 2;
        let uc = GOBEK / 2 - BINDIR;
        for (const m of zincir) {
            if (m === 'bos' || (dusmus && yaka && zar() < 0.3)) break;   // kopan yaka: ötesi yok
            const boy = m === 'kol' ? KOL : DEPO, n = modul(m, boy), kop = dusmus && zar() < 0.5 ? 40 + zar() * 90 : 0;
            n.position.set(egri() * 60, egri() * 80, uc + kop + boy / 2);
            n.rotation.set(egri(), egri() * 1.6, egri() * 2);
            uc += kop + boy - BINDIR;
            kol.add(n);
            if (m === 'depo' && !dusmus && zar() < 0.75) {
                const k = modul('kule', KULE);
                k.position.set(0, DEPO * 0.19 + KULE / 2, n.position.z + DEPO * 0.3);
                kol.add(k);
            }
        }
        g.add(kol);
    });
    if (dusmus) { sondur(g, 0.34); g.rotation.set(0.1, 0, -0.14); return g; }
    const h = tersane(s.kod);
    if (h && h !== 'demirkor') vurusEkle(g, new THREE.Color(HANEDANLAR[h].renk));
    return g;
}

/** Terk edilmiş yapı: istasyonla aynı modüllerden, küçük, kırık ve sönük. `ad` türünü söyler (yapi.ts). */
export function yikikYapiKur(ad: string): THREE.Group {
    const g = new THREE.Group(), koy = (m: ModelAd, boy: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const n = modul(m, boy); n.position.set(x, y, z); n.rotation.set(rx, ry, rz); g.add(n); };
    if (ad === YAPI_ADI.rafineri) {
        koy('depo', 230, 0, 0, 0);
        koy('depo', 230, 215, -14, 30, 0.1, 0.25, 0.12);
        koy('depo', 230, -225, 26, -60, -0.2, -0.5, 0.3);
        koy('kol', 260, 40, 10, 240, 0.1, 0.1, 0);
    } else if (ad === YAPI_ADI.gozlemevi) {
        koy('gobek', 210, 0, 0, 0);
        koy('kule', 270, 0, 150, 0, 0.12, 0.6, 0.16);
        koy('kol', 220, 60, -20, 200, 0.25, 0.5, 0.2);
    } else {
        koy('gobek', 260, 0, 0, 0);
        koy('kol', 260, 0, 0, 235, 0.04, 0, 0.1);
        koy('depo', 190, 235, 40, -50, 0.4, 1.3, 0.35);
        koy('kol', 220, -330, -30, 60, -0.3, -1.1, 0.5);
    }
    sondur(g, 0.4);
    g.rotation.set(0.12, 0.7, -0.1);
    return g;
}

/** Arena: kelepçeleri ortaya bakan altı kol. */
export function arenaKur(r: number): THREE.Group {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) {
        const kol = new THREE.Group(), n = modul('kol', 210);
        n.rotation.y = Math.PI;
        n.position.z = r + 105;
        kol.add(n);
        kol.rotation.y = i * Math.PI / 3;
        g.add(kol);
    }
    return g;
}

/** Kara Borsa: ışığı kısık küçük göbek, iki yanında depo. */
export function karaborsaKur(): THREE.Group {
    const g = modul('gobek', 150);
    for (const y of [-1, 1]) {
        const d = modul('depo', 105);
        d.rotation.y = y * Math.PI / 2;
        d.position.x = y * 122;
        g.add(d);
    }
    vurusEkle(g, new THREE.Color(0x9a4dff));
    g.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) m.color.multiplyScalar(0.55); });
    return g;
}
