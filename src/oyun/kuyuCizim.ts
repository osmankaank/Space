// Kör Kuyu'nun sahası: ortada kuyunun ağzı, üç hanedan kapısı, yerde ve sırtta taşınan Öz külçeleri.

import * as THREE from 'three';
import type { DurumPaketi } from '../../shared/oyun/ag';
import { HANEDANLAR, HANEDAN_SIRA } from '../../shared/oyun/hanedan';
import { KUYU } from '../../shared/oyun/kuyu';
import { ALAN, type AlanVfx } from './alanVfx';
import type { IsaretVfx } from './isaretVfx';
import { vurusEkle } from './mermiCizim';
import { modelKur } from './modeller';

const ALTIN = 0xffd36b;

/** İki yanaşma kolu: aralarından geçilen kapı. */
function kapiKur(renk: number): THREE.Group {
    const g = new THREE.Group();
    for (const yan of [-1, 1]) {
        const { g: kol } = modelKur('kol', 420), { g: depo } = modelKur('depo', 210);
        kol.position.set(yan * 250, 0, -60);
        kol.rotation.y = yan * 0.35;
        depo.position.set(yan * 320, 0, -290);
        g.add(kol, depo);
    }
    vurusEkle(g, new THREE.Color(renk));
    return g;
}

export class KuyuCizim {
    private kapilar: THREE.Group[] = [];
    private kuleler: THREE.Group[] = [];
    private kulce = new Map<number, { g: THREE.Group; x: number; z: number }>();
    private kurulu = false;

    constructor(private sahne: THREE.Scene) {}

    guncelle(d: DurumPaketi, ox: number, oz: number, dt: number, t: number, y: number, alan: AlanVfx, isaret: IsaretVfx, gemi: (id: string) => { x: number; z: number } | null): void {
        const k = d.ky;
        if (!k) { if (this.kurulu) this.temizle(); return; }
        if (!this.kurulu) {
            this.kurulu = true;
            this.kapilar = HANEDAN_SIRA.map((h, i) => {
                const g = kapiKur(HANEDANLAR[h].renk), [x, z] = k.kp[i];
                g.rotation.y = Math.atan2(k.x - x, k.z - z);
                this.sahne.add(g);
                return g;
            });
            for (let i = 0; i < 3; i++) { const g = modelKur('kule', 300).g; g.userData.a = i * Math.PI * 2 / 3 - Math.PI / 6; this.sahne.add(g); this.kuleler.push(g); }
        }
        this.kapilar.forEach((g, i) => {
            const [x, z] = k.kp[i], renk = HANEDANLAR[HANEDAN_SIRA[i]].renk;
            g.position.set(x - ox, y - 130, z - oz);
            alan.ekle({ tur: ALAN.sinir, x, z, r: KUYU.TESLIM, renk, guc: 1.1 + 0.25 * Math.sin(t * 2.4 + i) });
        });
        for (const g of this.kuleler) g.position.set(k.x + Math.sin(g.userData.a) * 640 - ox, y - 60, k.z + Math.cos(g.userData.a) * 640 - oz);
        alan.ekle({ tur: ALAN.yarik, x: k.x, z: k.z, r: KUYU.AGIZ, renk: ALTIN, guc: 1 });
        alan.ekle({ tur: ALAN.sinir, x: k.x, z: k.z, r: KUYU.R, renk: 0x8a7bff, guc: 0.7 });

        const sirtta = new Map<string, number>(), gorulen = new Set<number>();
        for (const [id, x, z, kim] of k.k) {
            gorulen.add(id);
            let q = this.kulce.get(id);
            if (!q) { q = { g: modelKur('kredi', 44).g, x, z }; this.sahne.add(q.g); this.kulce.set(id, q); }
            const g = kim ? gemi(kim) : null;
            if (g) {
                // Taşınan külçeler geminin çevresinde döner: kimin yüklü olduğu uzaktan belli
                const n = sirtta.get(kim!) ?? 0, a = t * 2.2 + n * 2.1;
                sirtta.set(kim!, n + 1);
                q.x = g.x + Math.sin(a) * 96; q.z = g.z + Math.cos(a) * 96;
            } else { const s = 1 - Math.exp(-14 * dt); q.x += (x - q.x) * s; q.z += (z - q.z) * s; }
            q.g.position.set(q.x - ox, y + 8 + Math.sin(t * 3 + id) * 5, q.z - oz);
            q.g.rotation.set(0.5, t * 1.6 + id, 0.2);
            isaret.zerre(q.x - ox, y + 10, q.z - oz, 26, 1.5, ALTIN);
            if (!kim) isaret.ganimet(q.x - ox, q.z - oz, 170, 18, 0.9 + Math.sin(t * 4 + id) * 0.2, ALTIN);
        }
        for (const [id, q] of this.kulce) if (!gorulen.has(id)) { this.sahne.remove(q.g); this.kulce.delete(id); }
    }

    private temizle(): void {
        for (const g of [...this.kapilar, ...this.kuleler, ...[...this.kulce.values()].map(q => q.g)]) this.sahne.remove(g);
        this.kapilar = []; this.kuleler = [];
        this.kulce.clear();
        this.kurulu = false;
    }
}
