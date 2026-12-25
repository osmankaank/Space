// Model vitrini:
//   - cokus.html?vitrin=gobek,yukgemisi,cokus : standart modeller oyunun ışığında döner.
//   - cokus.html?vitrin=ayaz_moduler        : Ayaz modüler gemi soket testi (canlı Birleştir/Patlat + tek tek parça sök-tak).
// Tekerlekle yaklaş. Yalnız geliştirme için; ana pakete girmez (main.ts gerekince yükler).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MODEL, modelKur, type ModelAd } from './modeller';

export interface VitrinSecenek {
    renderer?: THREE.WebGLRenderer;
    bagimsiz?: boolean;
}

interface ModulTanim {
    id: string;
    ad: string;
    soket: string;
    ofset: [number, number, number];
}

const AYAZ_MODULLER: readonly ModulTanim[] = [
    { id: 'ayaz_halka',        ad: 'Yarım Halka',   soket: 'SOCKET_HALKA',        ofset: [0.00,  0.00, -1.20] },
    { id: 'ayaz_burun_orta',   ad: 'Merkez Burun',  soket: 'SOCKET_BURUN',        ofset: [0.00,  0.00, +2.05] },
    { id: 'ayaz_catal_sol',    ad: 'Sol Çatal',     soket: 'SOCKET_CATAL_SOL',    ofset: [+0.85, 0.00, +2.25] },
    { id: 'ayaz_catal_sag',    ad: 'Sağ Çatal',     soket: 'SOCKET_CATAL_SAG',    ofset: [-0.85, 0.00, +2.25] },
    { id: 'ayaz_kanat_sol',    ad: 'Sol Kanat',     soket: 'SOCKET_KANAT_SOL',    ofset: [+1.75, 0.00,  0.00] },
    { id: 'ayaz_kanat_sag',    ad: 'Sağ Kanat',     soket: 'SOCKET_KANAT_SAG',    ofset: [-1.75, 0.00,  0.00] },
    { id: 'ayaz_kanatcik_sol', ad: 'Sol Kanatçık',  soket: 'SOCKET_KANATCIK_SOL', ofset: [+1.65, 0.00, -0.25] },
    { id: 'ayaz_kanatcik_sag', ad: 'Sağ Kanatçık',  soket: 'SOCKET_KANATCIK_SAG', ofset: [-1.65, 0.00, -0.25] },
    { id: 'ayaz_itici_sol',    ad: 'Sol İtici',     soket: 'SOCKET_ITICI_SOL',    ofset: [+0.85, 0.00, -1.95] },
    { id: 'ayaz_itici_sag',    ad: 'Sağ İtici',     soket: 'SOCKET_ITICI_SAG',    ofset: [-0.85, 0.00, -1.95] },
    { id: 'ayaz_kic_orta',     ad: 'Merkez Kuyruk', soket: 'SOCKET_KIC_ORTA',     ofset: [0.00,  0.00, -2.55] },
];

interface TakiliModul {
    tanim: ModulTanim;
    soket: THREE.Object3D;
    grup: THREE.Group;
    hedefOfset: THREE.Vector3;
    takili: boolean;
    ucgen: number;
}

function ucgenSay(kok: THREE.Object3D): number {
    let toplam = 0;
    kok.traverse(o => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || !m.geometry) return;
        const idx = m.geometry.index;
        toplam += idx ? idx.count / 3 : (m.geometry.attributes.position?.count ?? 0) / 3;
    });
    return Math.round(toplam);
}

function malzemeTemizle(mat: THREE.Material): void {
    const kayit = mat as unknown as Record<string, unknown>;
    for (const k of Object.keys(kayit)) {
        const v = kayit[k];
        if (v && (v as THREE.Texture).isTexture) (v as THREE.Texture).dispose();
    }
    mat.dispose();
}

function ayazModulerKur(sahne: THREE.Scene, y: number, secenek?: VitrinSecenek): (t: number) => void {
    const kok = new THREE.Group();
    kok.name = 'ayaz_moduler_vitrin';
    // 12 m gerçek ölçekli modüler gemiyi ÇÖKÜŞ vitrin boyutuna (150 br) ölçekle
    kok.scale.setScalar(150 / 12.0);
    kok.position.set(0, y, secenek?.bagimsiz ? 0 : -130);
    kok.rotation.y = -0.35;
    sahne.add(kok);

    const yukleyici = new GLTFLoader();
    const takililar: TakiliModul[] = [];
    let cekirdekUcgen = 0;
    let hazir = false;
    let patlatHedef = 0;
    let patlatAnlik = 0;
    let donuyor = true;
    let sonT = -1;
    let isikMat: THREE.MeshStandardMaterial | null = null;
    let govdeMat: THREE.MeshStandardMaterial | null = null;
    const maxAniso = secenek?.renderer?.capabilities.getMaxAnisotropy() ?? 8;

    // Kompakt, okunaklı ÇÖKÜŞ test paneli
    const panel = document.createElement('div');
    panel.id = 'ayaz-vitrin-panel';
    panel.style.cssText = [
        'position:fixed', 'top:16px', 'right:16px', 'z-index:9000',
        'width:248px', 'padding:12px 14px', 'border-radius:10px',
        'background:rgba(7,12,20,0.86)', 'border:1px solid rgba(88,230,255,0.28)',
        'backdrop-filter:blur(8px)', 'color:#e6eef7', 'font:12px/1.45 system-ui,-apple-system,sans-serif',
        'box-shadow:0 10px 28px rgba(0,0,0,0.55)', 'user-select:none',
    ].join(';');
    panel.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <strong style="letter-spacing:.08em;font-size:11px;color:#7deaff;">AYAZ MODÜLER VİTRİN</strong>
            <span id="ayaz-durum" style="font-size:10px;color:#98adc4;">Yükleniyor…</span>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:10px;">
            <button id="ayaz-btn-patlat" type="button" style="flex:1;padding:6px 8px;border-radius:6px;border:1px solid rgba(88,230,255,0.45);background:rgba(28,82,110,0.55);color:#eaf6ff;cursor:pointer;font-weight:600;font-size:11px;">Patlat</button>
            <button id="ayaz-btn-don" type="button" style="padding:6px 10px;border-radius:6px;border:1px solid rgba(180,200,220,0.25);background:rgba(255,255,255,0.06);color:#d0deec;cursor:pointer;font-size:11px;">Durdur</button>
        </div>
        <div id="ayaz-modul-listesi" style="display:grid;grid-template-columns:1fr 1fr;gap:4px 8px;margin-bottom:8px;"></div>
        <div id="ayaz-olcum" style="font-size:10px;color:#8fa6bf;border-top:1px solid rgba(255,255,255,0.08);padding-top:6px;">Soket: 0/11 · Üçgen: 0</div>
    `;
    document.body.appendChild(panel);

    const btnPatlat = panel.querySelector<HTMLButtonElement>('#ayaz-btn-patlat')!;
    const btnDon = panel.querySelector<HTMLButtonElement>('#ayaz-btn-don')!;
    const elDurum = panel.querySelector<HTMLElement>('#ayaz-durum')!;
    const elListe = panel.querySelector<HTMLElement>('#ayaz-modul-listesi')!;
    const elOlcum = panel.querySelector<HTMLElement>('#ayaz-olcum')!;

    const guncelleOzet = () => {
        const aktif = takililar.filter(m => m.takili);
        const tri = cekirdekUcgen + aktif.reduce((t, m) => t + m.ucgen, 0);
        const dc = secenek?.renderer?.info.render.calls ?? 0;
        elDurum.textContent = hazir ? `${aktif.length + 1}/12 parça` : 'Yükleniyor…';
        elOlcum.textContent = `Soket: ${aktif.length}/11 · ${tri.toLocaleString('tr-TR')} üçgen${dc ? ` · ${dc} draw` : ''}`;
    };

    const patlatAyarla = (acik: boolean) => {
        patlatHedef = acik ? 1 : 0;
        btnPatlat.textContent = acik ? 'Birleştir' : 'Patlat';
    };

    btnPatlat.onclick = () => patlatAyarla(patlatHedef < 0.5);
    btnDon.onclick = () => {
        donuyor = !donuyor;
        btnDon.textContent = donuyor ? 'Durdur' : 'Döndür';
    };

    const modulDurumAyarla = (id: string, acik: boolean) => {
        const kayit = takililar.find(m => m.tanim.id === id);
        if (!kayit || kayit.takili === acik) return;
        kayit.takili = acik;
        if (acik) kayit.soket.add(kayit.grup);
        else kayit.soket.remove(kayit.grup);
        const cb = elListe.querySelector<HTMLInputElement>(`input[data-mod="${id}"]`);
        if (cb) cb.checked = acik;
        guncelleOzet();
    };

    // Tek tek parça sök/tak kutucukları
    for (const tanim of AYAZ_MODULLER) {
        const lbl = document.createElement('label');
        lbl.style.cssText = 'display:flex;align-items:center;gap:5px;cursor:pointer;font-size:11px;color:#d6e3f0;white-space:nowrap;';
        lbl.innerHTML = `<input type="checkbox" checked data-mod="${tanim.id}" style="accent-color:#58e6ff;cursor:pointer;"><span>${tanim.ad}</span>`;
        const cb = lbl.querySelector('input')!;
        cb.onchange = () => modulDurumAyarla(tanim.id, cb.checked);
        elListe.appendChild(lbl);
    }

    // 1) Önce çekirdeği yükle ve 2048px ortak `govde` + `isik` malzemelerini çıkar
    void (async () => {
        try {
            const cekGltf = await yukleyici.loadAsync('/assets/model/ayaz/ayaz_cekirdek.glb');
            const cekirdek = cekGltf.scene;
            cekirdek.traverse(o => {
                const mesh = o as THREE.Mesh;
                if (!mesh.isMesh) return;
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
                if (!mat) return;
                if (mat.name === 'govde' && !govdeMat) {
                    govdeMat = mat;
                    for (const tex of [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap, mat.emissiveMap]) {
                        if (tex) tex.anisotropy = maxAniso;
                    }
                    mat.emissiveIntensity = 1.6;
                } else if (mat.name === 'isik' && !isikMat) {
                    isikMat = mat;
                    mat.emissive.setHex(0x38dcff);
                    mat.emissiveIntensity = 2.6;
                }
            });
            cekirdekUcgen = ucgenSay(cekirdek);
            kok.add(cekirdek);

            // 2) 11 modülü paralel yükle ve gerçek SOCKET_* Empty düğümlerine `socket.add(modul)` ile dinamik tak!
            await Promise.all(AYAZ_MODULLER.map(async tanim => {
                const gltf = await yukleyici.loadAsync(`/assets/model/ayaz/${tanim.id}.glb`);
                const grup = gltf.scene;
                const soket = cekirdek.getObjectByName(tanim.soket);
                if (!soket) {
                    console.warn(`[Vitrin] Soket bulunamadı: ${tanim.soket}`);
                    return;
                }
                const atikMat = new Set<THREE.Material>();
                grup.traverse(o => {
                    const mesh = o as THREE.Mesh;
                    if (!mesh.isMesh) return;
                    mesh.castShadow = true;
                    mesh.receiveShadow = true;
                    const eski = mesh.material as THREE.MeshStandardMaterial | undefined;
                    if (eski?.name === 'govde' && govdeMat && eski !== govdeMat) {
                        atikMat.add(eski);
                        mesh.material = govdeMat;
                    } else if (eski?.name === 'isik') {
                        if (!isikMat) {
                            isikMat = eski;
                            eski.emissive.setHex(0x38dcff);
                            eski.emissiveIntensity = 2.6;
                        } else if (eski !== isikMat) {
                            atikMat.add(eski);
                            mesh.material = isikMat;
                        }
                    }
                });
                for (const m of atikMat) malzemeTemizle(m);

                // Gerçek sokete milimetrik kenetleme!
                grup.position.set(0, 0, 0);
                soket.add(grup);
                takililar.push({
                    tanim,
                    soket,
                    grup,
                    hedefOfset: new THREE.Vector3(...tanim.ofset),
                    takili: true,
                    ucgen: ucgenSay(grup),
                });
            }));

            hazir = true;
            guncelleOzet();
        } catch (err) {
            console.error('[Vitrin] Ayaz modüler yükleme hatası:', err);
            elDurum.textContent = 'HATA';
        }
    })();

    // Deterministik QA & otomasyon kancası
    (window as unknown as { __AYAZ_VITRIN__: unknown }).__AYAZ_VITRIN__ = {
        ready: () => hazir,
        setExploded: (v: boolean, aninda = false) => {
            patlatAyarla(v);
            if (aninda) {
                patlatAnlik = patlatHedef;
                for (const m of takililar) m.grup.position.copy(m.hedefOfset).multiplyScalar(patlatAnlik);
            }
        },
        setPaused: (p: boolean) => {
            donuyor = !p;
            btnDon.textContent = donuyor ? 'Durdur' : 'Döndür';
        },
        setYaw: (rad: number) => { kok.rotation.y = rad; },
        setModule: (id: string, on: boolean) => modulDurumAyarla(id, on),
        getStats: () => ({
            ready: hazir,
            exploded: patlatHedef > 0.5,
            explodeProgress: Number(patlatAnlik.toFixed(3)),
            attachedCount: takililar.filter(m => m.takili).length,
            totalModules: takililar.length + (hazir ? 1 : 0),
            triangles: cekirdekUcgen + takililar.filter(m => m.takili).reduce((t, m) => t + m.ucgen, 0),
            sockets: takililar.map(m => ({ id: m.tanim.id, socket: m.tanim.soket, attached: m.takili })),
            render: secenek?.renderer ? {
                calls: secenek.renderer.info.render.calls,
                triangles: secenek.renderer.info.render.triangles,
                textures: secenek.renderer.info.memory.textures,
                geometries: secenek.renderer.info.memory.geometries,
            } : null,
        }),
    };

    let sonOzetT = 0;
    return (t: number) => {
        const dt = sonT < 0 ? 1 / 60 : Math.min(0.1, Math.max(0, t - sonT));
        sonT = t;
        if (donuyor) kok.rotation.y += dt * 0.28;

        // Yumuşak [Birleştir / Patlat] animasyonu
        const hiz = 1 - Math.exp(-6.5 * dt);
        if (Math.abs(patlatAnlik - patlatHedef) > 1e-4) {
            patlatAnlik += (patlatHedef - patlatAnlik) * hiz;
            if (Math.abs(patlatAnlik - patlatHedef) < 1e-3) patlatAnlik = patlatHedef;
            const e = patlatAnlik * patlatAnlik * (3 - 2 * patlatAnlik);
            for (const m of takililar) {
                m.grup.position.copy(m.hedefOfset).multiplyScalar(e);
            }
        }

        // Öz akışı canlı nefes efekti (`isik` malzemesi)
        if (isikMat) {
            isikMat.emissiveIntensity = 2.45 + Math.sin(t * 2.6) * 0.35;
        }

        if (t - sonOzetT > 0.4) {
            sonOzetT = t;
            guncelleOzet();
        }
    };
}

export function vitrinKur(sahne: THREE.Scene, adlar: string[], y: number, secenek?: VitrinSecenek): (t: number) => void {
    const guncelleyiciler: ((t: number) => void)[] = [];

    if (adlar.includes('ayaz_moduler')) {
        guncelleyiciler.push(ayazModulerKur(sahne, y, secenek));
    }

    const standart = adlar.filter((a): a is ModelAd => a in MODEL);
    if (standart.length) {
        const nesneler = standart.map((ad, i, l) => {
            const { g } = modelKur(ad, 150);
            g.position.set((i - (l.length - 1) / 2) * 190, y, -130);
            sahne.add(g);
            return g;
        });
        guncelleyiciler.push(t => nesneler.forEach((g, i) => g.rotation.set(0, t * 0.35 + i * 0.6, 0)));
    }

    return t => { for (const fn of guncelleyiciler) fn(t); };
}
