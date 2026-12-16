// Patlamalar: genişleyen dalga cephesi (alanVfx'te çizilir), dönen enkaz ve boss'un zincirleme patlaması.

import * as THREE from 'three';
import { ALAN, type AlanVfx } from './alanVfx';

const DALGA_KAP = 96;
const ENKAZ_KAP = 240;
const AYAR_ANAHTAR = 'oyun.efekt';

let _efektYogunluk = (() => {
    try {
        const v = Number(localStorage.getItem(AYAR_ANAHTAR));
        return Number.isFinite(v) && v >= 0.2 && v <= 1 ? v : 1;
    } catch {
        return 1;
    }
})();

export function efektYogunlukGetir(): number {
    return _efektYogunluk;
}

export function efektYogunlukAyarla(v: number): void {
    _efektYogunluk = Math.max(0.2, Math.min(1, v));
    try { localStorage.setItem(AYAR_ANAHTAR, String(_efektYogunluk)); } catch { /* sessiz */ }
}

interface Dalga { x: number; z: number; r: number; renk: number; guc: number; t: number; omur: number }

interface EnkazKaydi {
    aktif: boolean;
    wx: number;
    wz: number;
    y: number;
    vx: number;
    vz: number;
    vy: number;
    rx: number;
    ry: number;
    vrx: number;
    vry: number;
    boy: number;
    t: number;
    omur: number;
}

interface ZincirKaydi {
    t: number;
    wx: number;
    wz: number;
    boy: number;
}

export class PatlamaVfx {
    private readonly dalgalar: Dalga[] = [];

    private readonly enkazMesh: THREE.InstancedMesh;
    private readonly enkazlar: EnkazKaydi[] = [];
    private enkazSira = 0;

    private readonly zincir: ZincirKaydi[] = [];

    private readonly m4 = new THREE.Matrix4();
    private readonly pos = new THREE.Vector3();
    private readonly quat = new THREE.Quaternion();
    private readonly scl = new THREE.Vector3();
    private readonly eul = new THREE.Euler();
    private readonly col = new THREE.Color();

    constructor(sahne: THREE.Scene) {
        const enkazGeo = new THREE.TetrahedronGeometry(1, 0);
        const enkazMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.92,
            toneMapped: false,
        });
        this.enkazMesh = new THREE.InstancedMesh(enkazGeo, enkazMat, ENKAZ_KAP);
        this.enkazMesh.count = 0;
        this.enkazMesh.frustumCulled = false;
        this.enkazMesh.renderOrder = 8;
        sahne.add(this.enkazMesh);

        for (let i = 0; i < ENKAZ_KAP; i++) {
            this.enkazlar.push({
                aktif: false, wx: 0, wz: 0, y: 16, vx: 0, vz: 0, vy: 0,
                rx: 0, ry: 0, vrx: 0, vry: 0, boy: 3, t: 0, omur: 0.7,
            });
        }
    }

    private enkazAl(): EnkazKaydi {
        for (const e of this.enkazlar) {
            if (!e.aktif) return e;
        }
        return this.enkazlar[this.enkazSira++ % ENKAZ_KAP];
    }

    private enkazSac(wx: number, wz: number, adet: number, hizTaban: number, boyTaban: number): void {
        const n = Math.max(2, Math.round(adet * _efektYogunluk));
        for (let i = 0; i < n; i++) {
            const e = this.enkazAl();
            const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
            const v = hizTaban * (0.55 + Math.random() * 0.85);
            e.aktif = true;
            e.wx = wx + Math.cos(a) * 4;
            e.wz = wz + Math.sin(a) * 4;
            e.y = 14 + Math.random() * 8;
            e.vx = Math.cos(a) * v;
            e.vz = Math.sin(a) * v;
            e.vy = (Math.random() - 0.35) * 28;
            e.rx = Math.random() * 6.28;
            e.ry = Math.random() * 6.28;
            e.vrx = (Math.random() - 0.5) * 11;
            e.vry = (Math.random() - 0.5) * 11;
            e.boy = boyTaban * (0.65 + Math.random() * 0.75);
            e.t = 0;
            e.omur = 0.55 + Math.random() * 0.45;
        }
    }

    /** Düşman ölümü: fiziksel sıcak patlama + dönen enkaz + boss ise kademeli 4 zincirleme patlama. */
    dusmanOlum(wx: number, wz: number, boy: number, bossMu = false): void {
        this.dalga(wx, wz, Math.max(36, boy * 0.85), 0xff9a50, bossMu ? 0.92 : boy > 100 ? 0.68 : 0.48);

        const adet = bossMu ? 10 : boy > 100 ? 8 : 6;
        this.enkazSac(wx, wz, adet, Math.min(260, 75 + boy * 0.55), bossMu ? 7 : boy > 100 ? 4.8 : 3.2);

        if (bossMu) {
            const gecikmeler = [0.09, 0.21, 0.34, 0.48];
            for (const g of gecikmeler) {
                const a = Math.random() * Math.PI * 2;
                const d = (0.2 + Math.random() * 0.35) * boy;
                this.zincir.push({ t: g, wx: wx + Math.cos(a) * d, wz: wz + Math.sin(a) * d, boy: boy * 0.52 });
            }
        }
    }

    /** Genişleyip sönen tek cephe; kalabalıkta hepsi birlikte incelir. */
    dalga(x: number, z: number, r: number, renk: number, omur = 0.36): void {
        if (this.dalgalar.length >= DALGA_KAP) this.dalgalar.shift();
        this.dalgalar.push({ x, z, r, renk, guc: 0.9 * _efektYogunluk, t: 0, omur });
    }

    /** Patlatıcı destekleyicisi: büyüdükçe rengi ve süresi değişir (90 ve 155 br eşikleri). */
    patlatici(x: number, z: number, r: number): void {
        this.dalga(x, z, Math.max(40, r), r > 155 ? 0xb47aff : r >= 90 ? 0xffb347 : 0x5ef0d5, r > 155 ? 0.52 : r >= 90 ? 0.44 : 0.36);
    }

    guncelle(dt: number, ox: number, oz: number, alan: AlanVfx): void {
        // Boss zincirleme patlamaları
        for (let i = this.zincir.length - 1; i >= 0; i--) {
            const z = this.zincir[i];
            z.t -= dt;
            if (z.t <= 0) {
                this.zincir.splice(i, 1);
                this.dusmanOlum(z.wx, z.wz, z.boy, false);
            }
        }

        const incelme = Math.min(1, 14 / Math.max(1, this.dalgalar.length));
        for (let i = this.dalgalar.length - 1; i >= 0; i--) {
            const h = this.dalgalar[i];
            h.t += dt;
            if (h.t >= h.omur) { this.dalgalar.splice(i, 1); continue; }
            alan.ekle({ tur: ALAN.dalga, x: h.x, z: h.z, r: h.r, k: h.t / h.omur, renk: h.renk, guc: h.guc * incelme });
        }

        // Enkaz parçaları (yalnız düşman ölümleri)
        let ei = 0;
        for (const e of this.enkazlar) {
            if (!e.aktif) continue;
            e.t += dt;
            const p = e.t / e.omur;
            if (p >= 1) { e.aktif = false; continue; }

            const surt = Math.max(0, 1 - dt * 2.2);
            e.vx *= surt; e.vz *= surt;
            e.wx += e.vx * dt;
            e.wz += e.vz * dt;
            e.y += e.vy * dt;
            e.rx += e.vrx * dt;
            e.ry += e.vry * dt;

            const k = (1 - p) * e.boy;
            this.pos.set(e.wx - ox, e.y, e.wz - oz);
            this.eul.set(e.rx, e.ry, 0);
            this.quat.setFromEuler(this.eul);
            this.scl.set(k, k * 0.65, k * 1.25);
            this.m4.compose(this.pos, this.quat, this.scl);
            this.enkazMesh.setMatrixAt(ei, this.m4);

            // Sıcak turuncudan koyu köze soğuma
            const soguk = Math.min(1, p * 1.25);
            this.col.setRGB(1.15 - soguk * 0.85, 0.68 - soguk * 0.56, 0.28 - soguk * 0.22);
            this.enkazMesh.setColorAt(ei, this.col);
            ei++;
        }
        this.enkazMesh.count = ei;
        if (ei > 0) {
            this.enkazMesh.instanceMatrix.needsUpdate = true;
            if (this.enkazMesh.instanceColor) this.enkazMesh.instanceColor.needsUpdate = true;
        }
    }
}
