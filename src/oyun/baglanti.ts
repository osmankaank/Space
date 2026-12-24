// Sunucuya bağlantı. Tek birleşik 20 Hz DurumPaketi + 10 Hz göreli ikili Sürü karesi.

import {
    OYUN_PORT, suruCoz,
    type BenPaketi, type DurumPaketi, type IncelePaketi, type IstemciMesaji, type Niyet, type PilotSatiri, type SunucuMesaji, type SuruKaresi,
} from '../../shared/oyun/ag';
import type { PilotOzeti } from '../../shared/oyun/kayit';
import type { TakasPaketi } from '../../shared/oyun/takas';

export type BagDurum = 'baglaniyor' | 'acik' | 'kapali' | 'reddedildi';

/** Geliştirme sayfası (:3000) :3003'teki sunucuya, sunucunun kendi verdiği sayfa geldiği kapıya bağlanır. */
export function wsAdresi(l: { protocol: string; hostname: string; host: string; port: string; search: string }): string {
    const port = Number(new URLSearchParams(l.search).get('oyunport')) || (l.port === '3000' ? OYUN_PORT : 0);
    return `${l.protocol === 'https:' ? 'wss' : 'ws'}://${port ? `${l.hostname}:${port}` : l.host}`;
}

type Depo = Pick<Storage, 'getItem' | 'setItem'>;
const ANAHTAR = 'oyun.anahtar';
const pilotAnahtari = (ad: string) => `${ANAHTAR}.${ad.toLocaleLowerCase('tr')}`;

/** Pilotun gizli anahtarı: başka tarayıcıdan kodla getirildiyse onunki, yoksa bu tarayıcınınki (ilk seferde üretilir). */
export function anahtarOku(depo: Depo, ad: string): string {
    let a = depo.getItem(pilotAnahtari(ad)) ?? depo.getItem(ANAHTAR);
    if (!a) {
        // randomUUID http adresinde yok, getRandomValues var
        a = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
        depo.setItem(ANAHTAR, a);
    }
    return a;
}

/** Pilot kodunu bu tarayıcıya tanıtır; biçimi bozuksa false. */
export function anahtarYaz(depo: Depo, ad: string, kod: string): boolean {
    const a = kod.trim().toLowerCase();
    if (!/^[0-9a-f]{32}$/.test(a)) return false;
    depo.setItem(pilotAnahtari(ad), a);
    return true;
}

export class Baglanti {
    durum: BagDurum = 'baglaniyor';
    id: string | null = null;
    /** Seçilen pilot; boşken bağlantı yalnız pilot listesini sorar. */
    ad = '';
    god = false;
    /** Arkadaşa yollanacak adresler; geliştirme sunucusunda boş. */
    davet: { ad: string; url: string }[] = [];
    d: DurumPaketi | null = null;
    ben: BenPaketi | null = null;
    /** Çevrimiçi pilotlar ve yerleri (saniyede bir; ben dahil). */
    pilotlar: PilotSatiri[] = [];
    /** Bu yarım saatte bitenler: `KOD|ne`. */
    biten: ReadonlySet<string> = new Set();
    /** Kuşağın bu yarım saatte kristali kaldı mı (`kod`: SISTEM/b1). */
    damarVar(kod: string): boolean { return !this.biten.has(`${kod.split('/')[0]}|damar/${kod}`); }
    /** Sistem → onu tarayanlar; ilki ilk gören. */
    readonly kesif = new Map<string, string[]>();
    private saatFarki = (Date.now() - performance.now()) / 1000;
    ping = 0;
    red = '';
    /** Pilot başka tarayıcının: kodu sorulur. */
    kodGerek = false;
    kbps = 0;

    onDurum: (d: DurumPaketi) => void = () => {};
    onBen: (b: BenPaketi) => void = () => {};
    onIncele: (p: IncelePaketi) => void = () => {};
    onTakas: (p: TakasPaketi) => void = () => {};
    onSuru: (k: SuruKaresi) => void = () => {};
    onBag: () => void = () => {};

    private ozetGeldi: (p: (PilotOzeti | null)[]) => void = () => {};
    private silGeldi: (r: { ad: string; ok: boolean; neden?: string }) => void = () => {};
    private ws: WebSocket | null = null;
    private bayt = 0;
    private olcum = performance.now();

    baglan(): void {
        this.durum = 'baglaniyor';
        const ws = this.ws = new WebSocket(wsAdresi(location));
        ws.binaryType = 'arraybuffer';
        ws.onopen = () => {
            if (this.ad) this.adYolla();
            this.durum = 'acik';
            this.onBag();
        };
        ws.onclose = () => {
            if (this.ws !== ws) return;
            this.ws = null;
            if (this.durum === 'reddedildi') { this.onBag(); return; }
            this.durum = 'kapali';
            this.onBag();
            setTimeout(() => { if (!this.ws) this.baglan(); }, 2000);
        };
        ws.onmessage = (e) => this.mesaj(e.data);
    }

    /** Sunucunun saati (sn). */
    saat(): number {
        return performance.now() / 1000 + this.saatFarki;
    }

    /** Pilotu seçer ve oyuna girer. */
    sec(ad: string): void {
        this.ad = ad;
        if (!this.ws) this.baglan();
        else this.adYolla();   // henüz açılmadıysa gitmez, açılınca onopen yollar
    }

    private adYolla(): void {
        this.gonder({ t: 'ad', ad: this.ad, a: anahtarOku(localStorage, this.ad) });
    }

    pilotSor(adlar: string[]): Promise<(PilotOzeti | null)[]> {
        return new Promise(r => { this.ozetGeldi = r; this.gonder({ t: 'pilotlar', adlar }); });
    }

    pilotSil(ad: string): Promise<{ ok: boolean; neden?: string }> {
        return new Promise(r => {
            this.silGeldi = ({ ok, neden }) => r({ ok, neden });
            this.gonder({ t: 'pilotSil', ad, a: anahtarOku(localStorage, ad) });
        });
    }

    niyet(n: Niyet): void {
        this.gonder({ t: 'n', n });
    }

    private gonder(m: IstemciMesaji): void {
        if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
    }

    pingAt(): void {
        this.gonder({ t: 'ping', c: performance.now() });
    }

    get gx() {
        return this.d?.gx ?? null;
    }

    get yerKodu(): string | null {
        return this.d?.w.yer ?? null;
    }

    get sisKodu(): string | null {
        return this.d?.w.sis ?? null;
    }

    private mesaj(veri: string | ArrayBuffer): void {
        this.bayt += typeof veri === 'string' ? veri.length : veri.byteLength;
        const simdi = performance.now();
        if (simdi - this.olcum >= 1000) {
            this.kbps = this.bayt / 1024 / ((simdi - this.olcum) / 1000);
            this.bayt = 0;
            this.olcum = simdi;
        }
        if (typeof veri !== 'string') {
            const k = suruCoz(veri);
            if (k) this.onSuru(k);
            return;
        }
        let m: SunucuMesaji;
        try { m = JSON.parse(veri); } catch { return; }
        switch (m.t) {
            case 'hos': this.onTakas({ t: 'takas', k: null, surum: 0, kilit: 0 });   // kopunca takas sunucuda kapandı, haberi gelmez
                this.id = m.id; this.ad = m.ad; this.god = m.god; this.davet = m.davet; this.onBag(); break;
            case 'd': this.d = m; this.onDurum(m); break;
            case 'ben': this.ben = m; this.onBen(m); break;
            case 'incele': this.onIncele(m); break;
            case 'takas': this.onTakas(m); break;
            case 'pilotlar': this.ozetGeldi(m.p); break;
            case 'pilotSilindi': this.silGeldi(m); break;
            case 'pl': this.pilotlar = m.p; this.biten = new Set(m.b); this.saatFarki = m.z - performance.now() / 1000; break;
            case 'kesif': for (const [k, l] of m.k) this.kesif.set(k, [...new Set([...(this.kesif.get(k) ?? []), ...l])]); break;
            case 'pong': this.ping = Math.round(performance.now() - m.c); break;
            case 'red':
                this.durum = 'reddedildi';
                this.red = m.neden;
                this.kodGerek = m.kod === 'anahtar';
                if (this.kodGerek) this.ws?.close();
                this.onBag();
                break;
        }
    }
}
