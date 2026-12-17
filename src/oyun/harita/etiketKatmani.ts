// Haritanın HTML yazıları ve işaretleri. Hangi yazının nereye sığdığı saniyede birkaç kez bulunur; aralarda yazı
// yıldızını izler, böylece dönerken titremez.

import { ETIKET_BOY, etiketYerlestir, isabet, type Kutu } from './etiket';

export interface Aday {
    id: string;
    sinif: string;
    html: string;
    x: number; y: number; z: number;
    /** Yazının tahmini eni (px); işarette 0. */
    en: number;
    oncelik: number;
    /** İşaret: yıldızın tam üstünde durur, yer aramaz. */
    isaret?: boolean;
    /** Tıklanınca seçilen. */
    kod?: string;
}

/** Dünya noktasının ekrandaki yeri; görünmüyorsa null. */
export type Izdus = (x: number, y: number, z: number) => [number, number] | null;

/** İşaretin tıklanan alanı (px). */
const SIMGE = 28;

/** `en`: yazının ölçülen eni (0: henüz ölçülmedi). */
interface Yazi { el: HTMLElement; a: Aday; en: number; dx: number; dy: number; sx: number; sy: number; gorunur: boolean }

export class EtiketKatmani {
    private yazilar = new Map<string, Yazi>();

    constructor(private kok: HTMLElement) {}

    yerlestir(adaylar: readonly Aday[], izdus: Izdus, dolu: readonly (readonly [number, number, number, number])[], enCok: number): void {
        const gorunen = adaylar.map(a => ({ a, p: izdus(a.x, a.y, a.z) })).filter((q): q is { a: Aday; p: [number, number] } => !!q.p);
        const isaretler = gorunen.filter(q => q.a.isaret), yazilar = gorunen.filter(q => !q.a.isaret);
        const yer = etiketYerlestir(yazilar.map(({ a, p }) => ({ x: p[0], y: p[1], en: a.en, oncelik: a.oncelik })), dolu, enCok);
        const kalan = new Set<string>();
        const koy = (a: Aday, p: [number, number], dx: number, dy: number) => {
            let y = this.yazilar.get(a.id);
            if (!y) {
                const el = document.createElement('div');
                this.kok.append(el);
                this.yazilar.set(a.id, y = { el, a, en: 0, dx, dy, sx: 0, sy: 0, gorunur: true });
                el.className = a.sinif;
                el.innerHTML = a.html;
            } else {
                if (y.a.sinif !== a.sinif) { y.el.className = a.sinif; y.en = 0; }
                if (y.a.html !== a.html) { y.el.innerHTML = a.html; y.en = 0; }
            }
            Object.assign(y, { a, dx, dy });
            this.tasi(y, p);
            kalan.add(a.id);
        };
        for (const { a, p } of isaretler) koy(a, p, 0, 0);
        yazilar.forEach(({ a, p }, i) => { const q = yer[i]; if (q) koy(a, p, q.x - p[0], q.y - p[1]); });
        for (const [id, y] of this.yazilar) if (!kalan.has(id)) { y.el.remove(); this.yazilar.delete(id); }
    }

    guncelle(izdus: Izdus): void {
        for (const y of this.yazilar.values()) this.tasi(y, izdus(y.a.x, y.a.y, y.a.z));
    }

    /** Simgenin ya da yazının üstüne tıklandıysa kodu. */
    sec(x: number, y: number): string | null {
        const l: Kutu[] = [];
        for (const q of this.yazilar.values()) {
            if (!q.gorunur || !q.a.kod) continue;
            if (q.a.isaret) l.push({ kod: q.a.kod, x: q.sx - SIMGE / 2, y: q.sy - SIMGE / 2, en: SIMGE, boy: SIMGE, simge: true });
            else l.push({ kod: q.a.kod, x: q.sx, y: q.sy, en: q.en ||= q.el.offsetWidth, boy: ETIKET_BOY, simge: false });
        }
        return isabet(l, x, y);
    }

    temizle(): void {
        for (const y of this.yazilar.values()) y.el.remove();
        this.yazilar.clear();
    }

    private tasi(y: Yazi, p: [number, number] | null): void {
        if (y.gorunur !== !!p) { y.gorunur = !!p; y.el.style.display = p ? '' : 'none'; }
        if (!p) return;
        y.sx = p[0] + y.dx; y.sy = p[1] + y.dy;
        y.el.style.transform = `translate(${y.sx.toFixed(1)}px, ${y.sy.toFixed(1)}px)`;
    }
}
