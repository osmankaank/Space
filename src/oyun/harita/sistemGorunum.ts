// Sistem düzeyi: yıldız, gezegenler, aylar, kuşaklar ve içindekiler, eğik bakışla. Bulunduğun sistemde canlıdır.

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { sistemUret, yildizKodu, type Sistem } from '../../../shared/oyun/galaksi';
import { MADENLER } from '../../../shared/oyun/maden';
import { sistemKonumlari, zarci, type StarSystem } from '../../../shared/oyun/sistem';
import type { ScPoi } from '../../../shared/oyun/supercruise';
import { sistemMadeni } from '../../../shared/oyun/yildiz';
import { damarAdi } from '../adlar';
import { ADET } from '../gezegenCizim';
import { EtiketKatmani, type Aday, type Izdus } from './etiketKatmani';
import { leke, yildizRengi } from './galaksiKatman';
import { haritaYeri, kiyisinda, yaricapHarita } from './sistemYerlesim';
import { ikonSvg } from '../arayuz/yerIkon';

export interface SistemCanli {
    poi: readonly ScPoi[];
    pilotlar: readonly { ad: string; x: number; z: number; ben: boolean; parti?: boolean }[];
    /** Uçuş hedefinin yer kodu. */
    hedef: string | null;
    /** Parti üyelerinin bu sistemde işaretlediği yerler. */
    isaretler?: readonly { kod: string; ad: string }[];
}

const yer3 = (x: number, z: number) => { const v = haritaYeri(x, z); return new THREE.Vector3(v.x, 0, v.z); };

const VS = /* glsl */ `varying vec3 vN, vW; varying vec2 vUv;
void main() { vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** Işık ortadaki yıldızdan; karanlık yan siluet kalır, kenarda atmosfer. */
const FS = /* glsl */ `uniform sampler2D t; uniform vec3 uA, uI; varying vec3 vN, vW; varying vec2 vUv;
void main() {
    vec3 N = normalize(vN), L = normalize(vec3(-vW.x, 0.35 * length(vW.xz), -vW.z)), V = normalize(cameraPosition - vW);
    float g = max(dot(N, L), 0.0), kenar = pow(1.0 - max(dot(N, V), 0.0), 2.6);
    vec3 c = texture2D(t, vUv).rgb * (0.05 + 1.25 * g) * uI + uA * kenar * (0.12 + 0.9 * g);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
}`;
const ATMOS: Record<string, [number, number, number]> = {
    kayalik: [0.25, 0.25, 0.25], corak: [0.8, 0.35, 0.13], volkanik: [0.9, 0.25, 0.08], buzul: [0.3, 0.62, 1], okyanus: [0.22, 0.5, 1], gaz: [0.55, 0.5, 0.42], iyon: [0.16, 0.85, 0.95],
};
const UST = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;

interface Govde { g: THREE.Object3D; r: number; ad: string; alt: string }

export class SistemGorunum {
    readonly kamera = new THREE.PerspectiveCamera(38, 1, 0.5, 3000);
    private sahne = new THREE.Scene();
    private kok = new THREE.Group();
    private kontrol: OrbitControls;
    private yazi: EtiketKatmani;
    private sistem: Sistem | null = null;
    private sys: StarSystem | null = null;
    private govdeler = new Map<string, Govde>();
    private canli: SistemCanli | null = null;
    private atilacak: { dispose(): void }[] = [];
    private yukleme = 0;
    private vp = new THREE.Matrix4();
    private en = 1;
    private boy = 1;
    private kirli = true;

    constructor(tuval: HTMLElement, katman: HTMLElement, private kutular: () => [number, number, number, number][], private damarVar: (kod: string) => boolean) {
        this.sahne.add(this.kok);
        this.yazi = new EtiketKatmani(katman);
        this.kamera.position.set(-6, 168, 226);
        const c = this.kontrol = new OrbitControls(this.kamera, tuval);
        Object.assign(c, { enableDamping: true, dampingFactor: 0.1, minDistance: 40, maxDistance: 420, maxPolarAngle: 1.35, screenSpacePanning: false, enabled: false });
        c.target.set(20, 0, 22);
        c.addEventListener('change', () => { this.kirli = true; });
    }

    etkin(acik: boolean): void {
        this.kontrol.enabled = acik;
        if (!acik) this.yazi.temizle();
        this.kirli = true;
    }

    boyut(en: number, boy: number): void {
        this.en = en; this.boy = boy;
        this.kamera.aspect = en / boy;
        this.kamera.updateProjectionMatrix();
        this.kirli = true;
    }

    kur(s: Sistem): void {
        if (this.sistem?.kod === s.kod) return;
        this.sok();
        this.sistem = s;
        const sys = this.sys = sistemUret(s), kod = (id: string | number) => `${s.kod}/${id}`, no = ++this.yukleme;
        sistemKonumlari(sys, 0);
        const isik = new THREE.Color(sys.star.isik), renk = new THREE.Color(yildizRengi(s.yildiz)), z = zarci(s.tohum);
        const cember = (r: number, c: number, guc: number): THREE.LineLoop => {
            const g = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 192 }, (_, i) => new THREE.Vector3(Math.cos(i / 96 * Math.PI) * r, 0, Math.sin(i / 96 * Math.PI) * r)));
            const m = new THREE.LineBasicMaterial({ color: c, opacity: guc, ...UST });
            this.atilacak.push(g, m);
            return new THREE.LineLoop(g, m);
        };
        const noktalar = (poz: number[], c: THREE.ColorRepresentation, boy: number, guc: number, uzakta = false): THREE.Points => {
            const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)), m = new THREE.PointsMaterial({ color: c, size: boy, sizeAttenuation: false, opacity: guc, ...UST });
            if (uzakta) m.depthTest = false;
            this.atilacak.push(g, m);
            return new THREE.Points(g, m);
        };
        // Uzak gök
        const gok: number[] = [];
        for (let i = 0; i < 2600; i++) { const u = z() * 2 - 1, t = z() * Math.PI * 2, q = Math.sqrt(1 - u * u); gok.push(q * Math.cos(t) * 1500, u * 1500, q * Math.sin(t) * 1500); }
        const g0 = noktalar(gok, 0x9fb4d8, 1.2, 0.5, true);
        g0.renderOrder = -1;
        this.kok.add(g0);

        // Yıldız
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const ctx = c.getContext('2d')!, [r, g, b] = renk.clone().convertLinearToSRGB().toArray().map(v => Math.round(v * 255));
        leke(ctx, 128, 128, 128, `${r},${g},${b}`, 0.35); leke(ctx, 128, 128, 70, `${r},${g},${b}`, 0.8); leke(ctx, 128, 128, 34, '255,255,255', 1);
        const dok = new THREE.CanvasTexture(c);
        dok.colorSpace = THREE.SRGBColorSpace;
        const sm = new THREE.SpriteMaterial({ map: dok, ...UST }), yildiz = new THREE.Sprite(sm);
        yildiz.scale.setScalar(26 + sys.star.radius / 85);
        this.atilacak.push(dok, sm);
        this.govde(yildizKodu(s), yildiz, 8, sys.star.ad, 'korona');

        const kure = (tur: string, tohum: number, yari: number, atmos: [number, number, number]): THREE.Mesh => {
            const t = { value: new THREE.Texture() as THREE.Texture }, geo = new THREE.SphereGeometry(yari, 40, 26);
            const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { t, uA: { value: new THREE.Vector3(...atmos) }, uI: { value: isik } } });
            this.atilacak.push(geo, m);
            // Pişmiş gezegen dokusu küçültülerek: harita için 2048 gereksiz
            void fetch(`/assets/gezegen/${tur}_${tohum % ADET[tur] + 1}_renk.webp`).then(q => q.blob()).then(q => createImageBitmap(q, { resizeWidth: 512, imageOrientation: 'flipY' })).then(bmp => {
                if (no !== this.yukleme) { bmp.close(); return; }   // bu arada başka sisteme geçildi
                const doku = new THREE.Texture(bmp);
                Object.assign(doku, { colorSpace: THREE.SRGBColorSpace, flipY: false, needsUpdate: true });
                t.value = doku;
                this.atilacak.push(doku, { dispose: () => bmp.close() });
                this.kirli = true;
            }).catch(() => {});
            return new THREE.Mesh(geo, m);
        };
        for (const p of sys.planets) {
            const R = 1.9 + (p.radius - 1100) / 480, grup = new THREE.Group();
            grup.add(kure(p.kind, p.tohum, R, ATMOS[p.kind]));
            if (p.halka) {
                const geo = new THREE.RingGeometry(R * 1.35, R * Math.max(1.9, p.halka), 96), m = new THREE.MeshBasicMaterial({ color: p.renk, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }), h = new THREE.Mesh(geo, m);
                h.rotation.x = -Math.PI / 2 + 0.28;
                grup.add(h);
                this.atilacak.push(geo, m);
            }
            this.kok.add(cember(yaricapHarita(p.orbit.radius), 0x5fb4dc, 0.33));
            const [ad, alt = ''] = p.ad.split(' — ');
            this.govde(kod(sys.planets.indexOf(p) + 1), grup, R, ad, alt);
            p.moons.forEach((m, i) => {
                const mr = R + 3.2 + i * 2, hl = cember(mr, 0x5fb4dc, 0.2), tur = `ay_${m.kind}`;
                grup.add(hl);
                const ay = kure(ADET[tur] ? tur : m.kind, m.tohum, 0.75, ATMOS[m.kind] ?? ATMOS.kayalik);
                ay.userData = { anne: kod(sys.planets.indexOf(p) + 1), mr };
                this.govde(kod(m.id), ay, 0.9, m.ad.split(' — ')[0], '');
            });
        }
        for (const q of sys.belts) {
            const R = yaricapHarita((q.icR + q.disR) / 2), poz: number[] = [];
            for (let i = 0; i < 900; i++) { const a = z() * Math.PI * 2, d = R + (z() + z() - 1) * 2.6; poz.push(Math.cos(a) * d, (z() - 0.5) * 0.8, Math.sin(a) * d); }
            this.kok.add(noktalar(poz, 0xb8a27a, 1.6, 0.55));
            const merkez = new THREE.Object3D();
            merkez.userData.kusak = true;
            this.govde(kod(q.id), merkez, 1.5, q.ad.split(' — ')[0], '');
        }
        this.kok.add(cember(yaricapHarita(258_000), 0x4fd6ff, 0.14));
        this.konumla();
        this.kirli = true;
    }

    /** İki dünya noktasını (gemi ve hedef) birlikte ortalayıp ekrana sığdırır. */
    odaklaIkiNokta(a: { x: number; z: number }, b: { x: number; z: number }): void {
        const va = this.yakininda(a.x, a.z), vb = this.yakininda(b.x, b.z);
        const orta = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
        const mesafe = Math.max(55, Math.min(360, va.distanceTo(vb) * 1.65 + 26));
        // Mevcut bakış doğrultusunu koru (eğik kuş bakışı)
        const yon = new THREE.Vector3(-0.02, 0.596, 0.802).normalize();
        this.kontrol.target.copy(orta);
        this.kamera.position.copy(orta).addScaledVector(yon, mesafe);
        this.kontrol.update();
        this.kirli = true;
    }

    /** null: başka sistem, yalnız bakılır. */
    guncelle(canli: SistemCanli | null): void {
        this.canli = canli;
        this.konumla();
        this.kirli = true;
    }

    ciz(r: THREE.WebGLRenderer): void {
        this.kontrol.update();
        if (!this.kirli) return;
        this.kirli = false;
        this.kamera.updateMatrixWorld();
        this.vp.multiplyMatrices(this.kamera.projectionMatrix, this.kamera.matrixWorldInverse);
        r.render(this.sahne, this.kamera);
        this.yazilar();
    }

    /** Tıklanan yerin kodu. */
    sec(x: number, y: number): string | null {
        const kod = this.yazi.sec(x, y);
        if (kod) return kod;
        let en: string | null = null, enD = 22;
        for (const [k, q] of this.govdeler) {
            const p = this.izdus(q.g.position.x, 0, q.g.position.z);
            const d = p ? Math.hypot(p[0] - x, p[1] - y) - q.r * 4 : Infinity;
            if (d < enD) { enD = d; en = k; }
        }
        return en;
    }

    sok(): void {
        this.yukleme++;
        for (const q of this.atilacak) q.dispose();
        this.atilacak = [];
        this.kok.clear();
        this.govdeler.clear();
        this.yazi.temizle();
        this.sistem = this.sys = this.canli = null;
    }

    private govde(kod: string, g: THREE.Object3D, r: number, ad: string, alt: string): void {
        this.govdeler.set(kod, { g, r, ad, alt });
        this.kok.add(g);
    }

    private konumla(): void {
        const sys = this.sys, s = this.sistem;
        if (!sys || !s) return;
        const yer = new Map(this.canli?.poi.map(p => [p.kod, p]));
        const koy = (kod: string, v: { x: number; z: number }) => { const q = yer.get(kod) ?? v; this.govdeler.get(kod)?.g.position.copy(yer3(q.x, q.z)); };
        sys.planets.forEach((p, i) => koy(`${s.kod}/${i + 1}`, p.pos));
        for (const b of sys.belts) koy(`${s.kod}/${b.id}`, b.pos);
        for (const m of sys.moons) {
            const g = this.govdeler.get(`${s.kod}/${m.id}`)?.g, anne = g && this.govdeler.get(g.userData.anne as string)?.g;
            if (!g || !anne) continue;
            const ap = yer.get(g.userData.anne as string) ?? sys.planets.find(p => p.moons.includes(m))!.pos, mp = yer.get(`${s.kod}/${m.id}`) ?? m.pos;
            const a = Math.atan2(mp.z - ap.z, mp.x - ap.x), mr = g.userData.mr as number;
            g.position.set(anne.position.x + Math.cos(a) * mr, 0, anne.position.z + Math.sin(a) * mr);
        }
    }

    /** Gök cisminin dibindeki şey onun kıyısında durur. */
    private yakininda(x: number, z: number): THREE.Vector3 {
        const v = kiyisinda(x, z, this.canli?.poi ?? [], kod => { const q = this.govdeler.get(kod); return q && { x: q.g.position.x, z: q.g.position.z, r: q.r }; });
        return new THREE.Vector3(v.x, 0, v.z);
    }

    private izdus: Izdus = (x, y, z) => {
        const m = this.vp.elements, w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (w <= 0) return null;
        const a = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, b = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
        return Math.abs(a) > 1.02 || Math.abs(b) > 1.02 ? null : [(a + 1) / 2 * this.en, (1 - b) / 2 * this.boy];
    };

    private yazilar(): void {
        const l: Aday[] = [], s = this.sistem, c = this.canli;
        if (!s) return;
        const ekle = (id: string, v: THREE.Vector3, sinif: string, html: string, harf: number, oncelik: number, kod?: string) =>
            l.push({ id, sinif: `hr-et ${sinif}`, html, x: v.x, y: v.y, z: v.z, en: harf * 6.8 + 6, oncelik, kod });
        const isaret = (id: string, v: THREE.Vector3, sinif: string, html = '', kod?: string) => l.push({ id, sinif: `hr-im ${sinif}`, html, x: v.x, y: v.y, z: v.z, en: 0, oncelik: 0, isaret: true, kod });
        for (const [kod, q] of this.govdeler) {
            const v = q.g.position, secili = c?.hedef === kod, ay = !!q.g.userData.anne;
            if (secili) isaret('hedef', v, 'hedef');
            if (q.g.userData.kusak && this.damarVar(kod)) {
                const m = sistemMadeni(s), ad = damarAdi(m.tur, m.zengin);
                ekle(kod, v, secili ? 'secili' : 'yakin', `<span style="color:${MADENLER[m.tur].renk}">${ad}</span>`, ad.length, secili ? -50 : 1, kod);
                continue;
            }
            ekle(kod, v, secili ? 'secili' : ay ? '' : 'yakin', q.ad + (q.alt ? ` <em>${q.alt}</em>` : ''), q.ad.length + (q.alt ? q.alt.length * 0.9 + 1 : 0), secili ? -50 : ay ? 6 : 2, kod);
        }
        const han = c?.poi.find(p => p.tur === 'han') ?? (this.sys?.hanPos ? { kod: `${s.kod}`, x: this.sys.hanPos.x, z: this.sys.hanPos.z } : null);
        if (s.han && han) { const v = c ? this.yakininda(han.x, han.z) : yer3(han.x, han.z); if (c?.hedef === han.kod) isaret('hedef', v, 'hedef'); isaret('han', v, 'han', ikonSvg('istasyon', 18), c ? han.kod : undefined); ekle('han-y', v, 'han', s.ad, s.ad.length * 1.1, -20, c ? han.kod : undefined); }
        for (const p of c?.poi ?? []) {
            if (p.tur !== 'hikaye') continue;
            const v = this.yakininda(p.x, p.z);
            if (c!.hedef === p.kod) isaret('hedef', v, 'hedef');
            isaret(`o${p.kod}`, v, 'gorev', ikonSvg(p.kod.includes('/olay_') ? 'olay' : 'gorev', 18), p.kod);
            ekle(p.kod, v, 'gorev', p.ad, p.ad.length, -10, p.kod);
        }
        for (const p of c?.pilotlar ?? []) {
            const v = this.yakininda(p.x, p.z);
            const cls = p.ben ? 'burada' : p.parti ? 'pilot parti' : 'pilot';
            isaret(`p${p.ad}`, v, cls, p.ben ? '<i></i>' : ikonSvg('parti', 16));
            ekle(`p${p.ad}-y`, v, cls, p.ben ? 'Buradasın' : p.ad, (p.ben ? 9 : p.ad.length) * 1.1, p.ben ? -40 : -30);
        }
        for (const q of c?.isaretler ?? []) {
            const poi = c?.poi.find(x => x.kod === q.kod);
            if (!poi) continue;
            const v = this.yakininda(poi.x, poi.z);
            isaret(`b${q.kod}`, v, 'bayrak', '⚑');
            ekle(`b${q.kod}-y`, v, 'bayrak', `${q.ad} gösteriyor`, q.ad.length + 11, -35);
        }
        this.yazi.yerlestir(l, this.izdus, this.kutular(), 60);
    }
}
