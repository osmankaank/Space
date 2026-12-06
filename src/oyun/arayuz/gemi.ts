// Gemi penceresi (§3, §12): ızgara + ambar. Parçayı sürükle-bırak, R ile
// döndür, sağ tıkla ambara al. Bağlantı ışıkları sunucunun hesapladığı
// `yapi.baglar`dan çizilir: ışık yanıyorsa destek gerçekten bir şey yapıyordur.

import type { BenPaketi } from '../../../shared/oyun/ag';
import type { Niyet } from '../../../shared/oyun/sefer';
import {
    BIRLESTIRME_BEDELI, NADIRLIK, SILAH, TURLER, destekMetni, dondur, gemiTanim, parcaAdi, satisFiyati, sigarMi,
    yerlesimHucreleri, type DestekTur, type GovdeTur, type Hucre, type Parca, type SilahTur, type Yapi,
} from '../../../shared/oyun/parca';
import { ikon } from './ikonlar';
import type { Pencere } from './pencere';

const H = 46, ARA = 2, ADIM = H + ARA;

interface Surukle { pid: string; r: number; tutulan: Hucre; takili: boolean; hayalet: HTMLElement }

export const centik = (n: number) => `<span class="centik">${'<i></i>'.repeat(n)}</span>`;

const sinifAdi = (p: Pick<Parca, 'tur'>) => {
    const t = TURLER[p.tur];
    return t.sinif === 'destek' ? (t.evrensel ? 'destek evrensel' : 'destek') : t.sinif;
};

/** İpucu kartının içeriği: renkli ad, tek satır etki, sayılar, bağlantılar. */
export function parcaKarti(p: Pick<Parca, 'tur' | 'n'> & { id?: string }, yapi: Yapi | null, adlar?: Map<string, Parca>): string {
    const t = TURLER[p.tur];
    const n = (p.id ? yapi?.renk[p.id] : undefined) ?? p.n;
    let deger = '';
    if (t.sinif === 'silah') {
        const s = p.id ? yapi?.silahlar.find(x => x.pid === p.id) : null;
        const tm = SILAH[p.tur as SilahTur];
        const hasar = s ? s.hasar : Math.round(tm.hasar * NADIRLIK[p.n].carpan);
        deger = `Hasar ${hasar} · her ${(s ? s.sarj : tm.sarj).toFixed(2)} sn`;
        if (s?.coklu) deger += ` · +${s.coklu} çoklu`;
        if (s?.zincir) deger += ` · ${s.zincir} sekme`;
        if (s?.alan) deger += ` · ${s.alan} br alan`;
        if (s?.delici) deger += ` · ${s.delici} delme`;
    } else if (t.sinif === 'destek') {
        deger = destekMetni(p.tur as DestekTur, n);
    } else {
        const g = { kalkan: 650, motor: 20, zirh: 320 }[p.tur as GovdeTur];
        const birim = { kalkan: 'Kalkan', motor: 'Hız', zirh: 'Can' }[p.tur as GovdeTur];
        deger = `+${Math.round(g * NADIRLIK[n].carpan)} ${birim}`;
    }
    let bag = '';
    if (p.id && yapi && adlar) {
        const ilgili = yapi.baglar.filter(([d, h]) => d === p.id || h === p.id).map(([d, h]) => (d === p.id ? h : d));
        const isimler = [...new Set(ilgili)].map(id => adlar.get(id)).filter(Boolean).map(q => TURLER[q!.tur].ad);
        if (isimler.length) bag = `<div class="bag">Bağlı: ${isimler.join(', ')}</div>`;
        else if (t.sinif === 'destek') bag = `<div class="soluk kucuk">Işık sönük: bir silaha dokundur</div>`;
    }
    const yukseldi = n !== p.n ? ` <span class="vurgu kucuk">(Yükseltici: ${NADIRLIK[n].ad})</span>` : '';
    return `<div class="baslik n${n}">${parcaAdi({ tur: p.tur, n: p.n })} ${centik(p.n)}${yukseldi}</div>
        <div class="soluk">${t.aciklama}</div><div class="ac">${deger}</div>${bag}`;
}

export class GemiPenceresi {
    private ben: BenPaketi | null = null;
    private dolu = new Map<string, string>();      // "x,y" → parça id
    private surukle: Surukle | null = null;
    private sonFare = { clientX: 0, clientY: 0 };
    private ipucu: HTMLElement;
    private izgaraEl: HTMLElement | null = null;
    private izinler = { birlestir: false, sat: false };

    constructor(private p: Pencere, private niyet: (n: Niyet) => void, private olcek: () => number) {
        this.ipucu = document.createElement('div');
        this.ipucu.className = 'ipucu';
        this.ipucu.style.display = 'none';
        document.body.appendChild(this.ipucu);
        window.addEventListener('pointermove', (e) => this.hareket(e));
        window.addEventListener('pointerup', (e) => this.birak(e));
        window.addEventListener('keydown', (e) => {
            if (this.surukle && e.key.toLowerCase() === 'r') { this.surukle.r = (this.surukle.r + 1) % 4; this.hayaletCiz(); this.onizle(this.sonFare); }
        });
        window.addEventListener('contextmenu', (e) => {
            if (!this.surukle) return;
            e.preventDefault();
            this.surukle.r = (this.surukle.r + 1) % 4;
            this.hayaletCiz();
            this.onizle(this.sonFare);
        });
        p.onAc = () => this.ciz();
    }

    /** İstasyonda ve hangarda birleştirme ve satış açılır (§5). */
    izin(birlestir: boolean, sat: boolean): void {
        if (birlestir === this.izinler.birlestir && sat === this.izinler.sat) return;
        this.izinler = { birlestir, sat };
        this.ciz();
    }

    guncelle(ben: BenPaketi): void {
        this.ben = ben;
        this.ciz();
    }

    private ciz(): void {
        const ben = this.ben;
        if (!ben || !this.p.acik || this.surukle) return;
        const { kayit, yapi } = ben;
        const gemi = gemiTanim(kayit.gemi);
        const W = Math.max(...gemi.maske.map(s => s.length)), Hh = gemi.maske.length;
        const adlar = new Map(kayit.parcalar.map(p => [p.id, p]));
        this.dolu.clear();

        let hucreler = '';
        for (let y = 0; y < Hh; y++) {
            for (let x = 0; x < W; x++) {
                hucreler += `<div class="hucre${gemi.maske[y][x] === 'X' ? '' : ' yok'}" data-x="${x}" data-y="${y}"></div>`;
            }
        }
        let parcalar = '';
        const merkez = new Map<string, [number, number]>();
        for (const yer of kayit.izgara) {
            const p = adlar.get(yer.p);
            if (!p) continue;
            const hs = yerlesimHucreleri(p.tur, yer);
            const n = yapi.renk[p.id] ?? p.n;
            let ic = '';
            for (const [x, y] of hs) {
                this.dolu.set(`${x},${y}`, p.id);
                ic += `<i style="left:${x * ADIM}px;top:${y * ADIM}px;width:${H}px;height:${H}px"></i>`;
            }
            const mx = hs.reduce((s, h) => s + h[0], 0) / hs.length, my = hs.reduce((s, h) => s + h[1], 0) / hs.length;
            // Simge kendi karelerinden birinin üstünde dursun (L, T gibi şekillerde ağırlık merkezi boşta kalabilir).
            const en = hs.reduce((b, h) => (Math.hypot(h[0] - mx, h[1] - my) < Math.hypot(b[0] - mx, b[1] - my) ? h : b), hs[0]);
            merkez.set(p.id, [en[0], en[1]]);
            parcalar += `<div class="parca-k ${sinifAdi(p)} n${n}" data-p="${p.id}">${ic}`
                + `<span style="left:${en[0] * ADIM + (H - 24) / 2}px;top:${en[1] * ADIM + (H - 24) / 2}px;position:absolute">${ikon(p.tur, 24)}</span></div>`;
        }
        // Işıklar: destek ile etkilediği parçanın en yakın iki karesi arasında.
        let isiklar = '';
        const hucresi = new Map<string, Hucre[]>();
        for (const yer of kayit.izgara) { const p = adlar.get(yer.p); if (p) hucresi.set(p.id, yerlesimHucreleri(p.tur, yer)); }
        for (const [d, h] of yapi.baglar) {
            const a = hucresi.get(d), b = hucresi.get(h);
            if (!a || !b) continue;
            let en: [Hucre, Hucre] = [a[0], b[0]], enD = Infinity;
            for (const x of a) for (const y of b) { const dd = Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]); if (dd < enD) { enD = dd; en = [x, y]; } }
            const [x1, y1] = [en[0][0] * ADIM + H / 2, en[0][1] * ADIM + H / 2];
            const [x2, y2] = [en[1][0] * ADIM + H / 2, en[1][1] * ADIM + H / 2];
            const boy = Math.hypot(x2 - x1, y2 - y1), aci = Math.atan2(y2 - y1, x2 - x1);
            // Yalnız ortadaki kısım: kenarı aşan kısa parlak çizgi.
            const kisa = Math.min(boy, enD === 1 ? 26 : boy - 20);
            const bas = (boy - kisa) / 2;
            isiklar += `<div class="isik-ip" style="left:${x1 + Math.cos(aci) * bas}px;top:${y1 + Math.sin(aci) * bas - 1.5}px;width:${kisa}px;transform:rotate(${aci}rad)"></div>`;
        }

        // Ambar: takılı olmayanlar, tür+renk gruplanmış.
        const takili = new Set(kayit.izgara.map(z => z.p));
        const gruplar = new Map<string, Parca[]>();
        for (const p of kayit.parcalar) {
            if (takili.has(p.id)) continue;
            const k = `${p.tur}|${p.n}`;
            gruplar.set(k, [...(gruplar.get(k) ?? []), p]);
        }
        const sira = [...gruplar.values()].sort((a, b) => b[0].n - a[0].n || TURLER[a[0].tur].ad.localeCompare(TURLER[b[0].tur].ad, 'tr'));
        const toplam = (p: Parca) => kayit.parcalar.filter(q => q.tur === p.tur && q.n === p.n).length;
        const ambar = sira.map(g => {
            const p = g[0];
            const birles = this.izinler.birlestir && p.n < 4 && toplam(p) >= 3
                ? `<button class="dugme kucuk-d" data-birlestir="${p.id}" title="3 ${parcaAdi(p)} → 1 ${parcaAdi({ tur: p.tur, n: (p.n + 1) as Parca['n'] })}">Birleştir ${BIRLESTIRME_BEDELI[p.n]}</button>` : '';
            const sat = this.izinler.sat ? `<button class="dugme ikincil kucuk-d" data-sat="${p.id}" title="Sat">+${satisFiyati(p)}</button>` : '';
            return `<div class="ambar-satir n${p.n}" data-p="${p.id}">${ikon(p.tur, 18)}<span class="ad">${parcaAdi(p)}</span>`
                + `<span class="sayi">×${g.length}</span>${birles}${sat}</div>`;
        }).join('') || '<div class="soluk kucuk">Ambar boş. Düşen parçalar buraya gelir.</div>';

        const silahlar = yapi.silahlar.map(s => `<span class="n${s.n}">${TURLER[s.tur].ad}</span><span>${s.hasar} hasar · ${s.sarj.toFixed(2)} sn</span>`).join('');

        this.p.govde.innerHTML = `<div class="gemi-pen">
            <div class="izgara-kap">
                <div class="izgara" style="grid-template-columns:repeat(${W},${H}px)">${hucreler}</div>
                ${parcalar}${isiklar}
                <div class="sil-ipucu" style="margin-top:8px">Sürükle: tak/taşı · R ya da sağ tık (sürüklerken): döndür · Sağ tık: ambara al</div>
            </div>
            <div class="ambar">
                <div class="degerler">
                    <span class="soluk">Can</span><span>${yapi.maxCan.toLocaleString('tr-TR')}</span>
                    <span class="soluk">Kalkan</span><span>${yapi.maxKalkan.toLocaleString('tr-TR')}</span>
                    <span class="soluk">Hız</span><span>${yapi.hiz}</span>
                    ${silahlar}
                </div>
                <div class="etiket-k" style="margin-top:6px">Ambar</div>
                <div class="ambar-liste">${ambar}</div>
            </div>
        </div>`;
        this.izgaraEl = this.p.govde.querySelector('.izgara');
        this.bagla(adlar, yapi);
    }

    private bagla(adlar: Map<string, Parca>, yapi: Yapi): void {
        const g = this.p.govde;
        const izgara = this.izgaraEl!;
        izgara.addEventListener('pointerdown', (e) => {
            const c = this.hucre(e);
            const pid = c && this.dolu.get(`${c[0]},${c[1]}`);
            if (!pid || !this.ben) return;
            e.preventDefault();
            if (e.button === 2) { this.niyet({ t: 'kaldir', p: pid }); return; }
            const yer = this.ben.kayit.izgara.find(z => z.p === pid)!;
            this.basla(pid, yer.r, [c![0] - yer.x, c![1] - yer.y], true, e);
        });
        izgara.addEventListener('contextmenu', (e) => e.preventDefault());
        izgara.addEventListener('pointermove', (e) => {
            if (this.surukle) return;
            const c = this.hucre(e);
            const pid = c && this.dolu.get(`${c[0]},${c[1]}`);
            const p = pid ? adlar.get(pid) : null;
            this.ipucuGoster(p ? parcaKarti(p, yapi, adlar) : null, e, p ? (yapi.renk[p.id] ?? p.n) : 0);
        });
        izgara.addEventListener('pointerleave', () => this.ipucuGoster(null));
        g.querySelectorAll<HTMLElement>('.ambar-satir').forEach(el => {
            const p = adlar.get(el.dataset.p!)!;
            el.addEventListener('pointerdown', (e) => {
                if ((e.target as HTMLElement).closest('button') || e.button !== 0) return;
                e.preventDefault();
                this.basla(p.id, 0, dondur(TURLER[p.tur].sekil, 0)[0] as Hucre, false, e);
            });
            el.addEventListener('pointermove', (e) => { if (!this.surukle) this.ipucuGoster(parcaKarti(p, yapi, adlar), e, p.n); });
            el.addEventListener('pointerleave', () => this.ipucuGoster(null));
        });
        g.querySelectorAll<HTMLElement>('[data-birlestir]').forEach(b => { b.onclick = () => this.niyet({ t: 'birlestir', p: b.dataset.birlestir! }); });
        g.querySelectorAll<HTMLElement>('[data-sat]').forEach(b => { b.onclick = () => this.niyet({ t: 'sat', p: b.dataset.sat! }); });
    }

    /** İmlecin altındaki ızgara karesi (yakınlaştırmadan bağımsız: kutu oranıyla). */
    private hucre(e: { clientX: number; clientY: number }): Hucre | null {
        const iz = this.izgaraEl;
        if (!iz || !this.ben) return null;
        const r = iz.getBoundingClientRect();
        const gemi = gemiTanim(this.ben.kayit.gemi);
        const W = Math.max(...gemi.maske.map(s => s.length)), Hh = gemi.maske.length;
        const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
        if (fx < 0 || fy < 0 || fx >= 1 || fy >= 1) return null;
        return [Math.floor(fx * W), Math.floor(fy * Hh)];
    }

    private basla(pid: string, r: number, tutulan: Hucre, takili: boolean, e: PointerEvent): void {
        const hayalet = document.createElement('div');
        hayalet.className = 'hayalet';
        document.body.appendChild(hayalet);
        this.surukle = { pid, r, tutulan, takili, hayalet };
        this.ipucuGoster(null);
        this.p.govde.querySelector(`.parca-k[data-p="${pid}"]`)?.classList.add('surukleniyor');
        this.hayaletCiz();
        this.hareket(e);
    }

    private hayaletCiz(): void {
        const s = this.surukle;
        if (!s || !this.ben) return;
        const p = this.ben.kayit.parcalar.find(x => x.id === s.pid)!;
        const k = this.olcek(), h = H * k, adim = ADIM * k;
        const hs = dondur(TURLER[p.tur].sekil, s.r);
        s.hayalet.innerHTML = hs.map(([x, y]) => `<i style="position:absolute;left:${x * adim}px;top:${y * adim}px;width:${h}px;height:${h}px;border:1.5px solid ${NADIRLIK[p.n].css};background:rgba(10,18,32,.85)"></i>`).join('')
            + `<span style="position:absolute;left:${hs[0][0] * adim + h / 2 - 12}px;top:${hs[0][1] * adim + h / 2 - 12}px;color:${NADIRLIK[p.n].css}">${ikon(p.tur, 24)}</span>`;
    }

    /** Döndürülmüş şekilde, tutulan karenin yeni yeri (döndürünce tutulan kare de döner). */
    private capa(s: Surukle, c: Hucre): { x: number; y: number } {
        const p = this.ben!.kayit.parcalar.find(x => x.id === s.pid)!;
        const hs = dondur(TURLER[p.tur].sekil, s.r);
        // Tutulan kare şekilde yoksa (döndürmeden sonra) ilk kareyi tut.
        const t = hs.find(h => h[0] === s.tutulan[0] && h[1] === s.tutulan[1]) ?? hs[0];
        return { x: c[0] - t[0], y: c[1] - t[1] };
    }

    private hareket(e: PointerEvent): void {
        this.sonFare = { clientX: e.clientX, clientY: e.clientY };
        const s = this.surukle;
        if (!s) return;
        const k = this.olcek();
        s.hayalet.style.left = `${e.clientX - (s.tutulan[0] * ADIM + H / 2) * k}px`;
        s.hayalet.style.top = `${e.clientY - (s.tutulan[1] * ADIM + H / 2) * k}px`;
        this.onizle(e);
    }

    private onizle(e: { clientX: number; clientY: number }): void {
        const s = this.surukle;
        if (!s || !this.izgaraEl || !this.ben) return;
        this.izgaraEl.querySelectorAll('.isik, .olmaz').forEach(x => x.classList.remove('isik', 'olmaz'));
        const c = this.hucre(e);
        if (!c) return;
        const a = this.capa(s, c);
        const { kayit } = this.ben;
        const yeni = { p: s.pid, x: a.x, y: a.y, r: s.r };
        const sigar = a.x >= 0 && a.y >= 0 && sigarMi(kayit.gemi, kayit.parcalar, kayit.izgara, yeni);
        const p = kayit.parcalar.find(x => x.id === s.pid)!;
        for (const [x, y] of yerlesimHucreleri(p.tur, yeni)) {
            this.izgaraEl.querySelector(`[data-x="${x}"][data-y="${y}"]`)?.classList.add(sigar ? 'isik' : 'olmaz');
        }
    }

    private birak(e: PointerEvent): void {
        const s = this.surukle;
        if (!s) return;
        this.surukle = null;
        s.hayalet.remove();
        const c = this.hucre(e);
        if (c && this.ben) {
            const a = this.capa(s, c);
            if (a.x >= 0 && a.y >= 0) this.niyet({ t: 'yerlestir', p: s.pid, x: a.x, y: a.y, r: s.r });
        } else if (s.takili) {
            this.niyet({ t: 'kaldir', p: s.pid });
        }
        this.ciz();
    }

    private ipucuGoster(html: string | null, e?: { clientX: number; clientY: number }, n = 0): void {
        if (!html || !e) { this.ipucu.style.display = 'none'; return; }
        if (this.ipucu.dataset.h !== html) { this.ipucu.innerHTML = html; this.ipucu.dataset.h = html; }
        this.ipucu.style.display = 'block';
        this.ipucu.style.color = NADIRLIK[n].css;
        const w = this.ipucu.offsetWidth, h = this.ipucu.offsetHeight;
        this.ipucu.style.left = `${Math.min(window.innerWidth - w - 8, e.clientX + 16)}px`;
        this.ipucu.style.top = `${Math.min(window.innerHeight - h - 8, e.clientY + 12)}px`;
    }
}
