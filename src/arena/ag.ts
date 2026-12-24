// Canlı karşılaşma: iki tarayıcı aynı hesabı yapar, tel üstünden yalnız girdiler gider (kilit adım).
// Hesaplar ayrışırsa odayı kuranın durumu öbürüne kopyalanır.

import { BOS_GIRDI, type Girdi, type Savas } from '../../shared/arena/savas';

type Ileti = { t: string; [k: string]: unknown };

export interface AgBag {
    ben: 0 | 1; gecikme: number;
    gonder: (adim: number, g: Girdi) => void;
    /** Öbür tarafın o adımdaki girdisi; henüz gelmediyse null. */
    uzak: (adim: number) => Girdi | null;
    imza: (adim: number, s: Savas) => void;
    /** Kuranın yolladığı düzeltme: `n` adımındaki tam durum. */
    durum: () => { n: number; d: string } | null;
}

export class Oda {
    private ws: WebSocket | null = null;
    kod = '';
    yer: 0 | 1 = 0;
    private uzakG = new Map<number, Girdi>();
    private imzalar = new Map<number, number>();
    private tur = 0;
    /** Öbür taraf çıktı ya da bağlantı koptu. */
    koptu = false;
    ayrisma = 0;
    onIleti: (m: Ileti) => void = () => { /* ekran bağlar */ };
    onKapandi: (neden: string) => void = () => { /* ekran bağlar */ };

    static adres(): string {
        const q = new URLSearchParams(location.search).get('sunucu');
        if (q) return q;
        const dev = location.port === '4100' || location.port === '3000';
        return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${dev ? `${location.hostname}:3010` : location.host}/oda`;
    }

    baglan(kod?: string): Promise<void> {
        return new Promise((r, j) => {
            const ws = this.ws = new WebSocket(Oda.adres());
            let acildi = false;
            const zaman = setTimeout(() => { if (!acildi) { ws.close(); j(new Error('sunucu')); } }, 6000);
            ws.onopen = () => ws.send(JSON.stringify(kod ? { t: 'gir', kod } : { t: 'kur' }));
            ws.onerror = () => { if (!acildi) { clearTimeout(zaman); j(new Error('sunucu')); } };
            ws.onclose = () => { if (acildi && !this.koptu) { this.koptu = true; this.onKapandi('koptu'); } };
            ws.onmessage = e => {
                const m = JSON.parse(e.data as string) as Ileti;
                if (m.t === 'oda') { acildi = true; clearTimeout(zaman); this.kod = m.kod as string; this.yer = m.yer as 0 | 1; r(); return; }
                if (m.t === 'yok') { clearTimeout(zaman); j(new Error(m.neden as string)); return; }
                if (m.t === 'g') { if (m.r === this.tur) this.uzakG.set(m.n as number, m.g as Girdi); else if ((m.r as number) > this.tur) this.erken.push(m); return; }
                if (m.t === 'gitti') { this.koptu = true; this.onKapandi('gitti'); return; }
                if (m.t === 'i') { if (m.r === this.tur) this.imzalar.set(m.n as number, m.i as number); return; }
                if (m.t === 'durum') { if (m.r === this.tur) this.bekleyen = { n: m.n as number, d: m.d as string }; return; }
                this.onIleti(m);
            };
        });
    }
    private erken: Ileti[] = [];
    private bekleyen: { n: number; d: string } | null = null;
    private benimImza = new Map<number, number>();

    yolla(m: Ileti): void { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }

    /** Yeni raunt: eski girdiler atılır, erken gelenler yerine konur. */
    raunt(n: number): void {
        this.tur = n; this.uzakG.clear(); this.imzalar.clear(); this.benimImza.clear(); this.bekleyen = null;
        const e = this.erken; this.erken = [];
        for (const m of e) if (m.r === n) this.uzakG.set(m.n as number, m.g as Girdi); else if ((m.r as number) > n) this.erken.push(m);
    }

    /** Dovus'a verilen bağ. */
    bag(): AgBag {
        return {
            ben: this.yer, gecikme: 6,
            gonder: (n, g) => this.yolla({ t: 'g', r: this.tur, n, g }),
            uzak: n => this.uzakG.get(n) ?? (this.koptu ? { ...BOS_GIRDI } : null),
            durum: () => { const b = this.bekleyen; this.bekleyen = null; return b; },
            imza: (n, s) => {
                const i = s.imza();
                this.benimImza.set(n, i);
                if (this.yer === 1) { this.yolla({ t: 'i', r: this.tur, n, i }); return; }
                // Kuran denetler: gelen imza kendi geçmişiyle uyuşmuyorsa durumunu yollar
                for (const [k, v] of this.imzalar) { const b = this.benimImza.get(k); if (b === undefined) continue; this.imzalar.delete(k); if (b !== v) { this.ayrisma++; this.yolla({ t: 'durum', r: this.tur, n, d: s.ver() }); break; } }
                for (const k of this.benimImza.keys()) if (k < n - 600) this.benimImza.delete(k);
                for (const k of this.uzakG.keys()) if (k < n - 400) this.uzakG.delete(k);
            },
        };
    }
    kapat(): void { this.onKapandi = () => { /* bilerek */ }; this.ws?.close(); this.ws = null; }
}
