// Sunucuya bağlantı (:3003). JSON durum 20 Hz, ikili Sürü karesi 10 Hz.

import {
    OYUN_PORT, suruCoz,
    type BenPaketi, type DurumPaketi, type IstemciMesaji, type Niyet, type PilotSatiri, type SunucuMesaji, type SuruKaresi,
} from '../../shared/oyun/ag';
import type { Harita } from '../../shared/oyun/harita';

export type BagDurum = 'baglaniyor' | 'acik' | 'kapali' | 'reddedildi';

export class Baglanti {
    durum: BagDurum = 'baglaniyor';
    id: string | null = null;
    ad = '';
    god = false;
    d: DurumPaketi | null = null;
    ben: BenPaketi | null = null;
    harita: Harita | null = null;
    /** Çevrimiçi pilotlar ve yerleri (G2, saniyede bir; ben dahil). */
    pilotlar: PilotSatiri[] = [];
    ping = 0;
    red = '';
    /** Son bir saniyede gelen bayt (GOD penceresi). */
    kbps = 0;

    onDurum: (d: DurumPaketi) => void = () => {};
    onBen: (b: BenPaketi) => void = () => {};
    onHarita: () => void = () => {};
    onSuru: (k: SuruKaresi) => void = () => {};
    onBag: () => void = () => {};

    private ws: WebSocket | null = null;
    private bayt = 0;
    private olcum = performance.now();

    baglan(ad: string): void {
        this.ad = ad;
        this.durum = 'baglaniyor';
        // ?oyunport=4003: ayrı bir test sunucusuna bağlan (açık oyunu bozmadan denemek için).
        const port = Number(new URLSearchParams(location.search).get('oyunport')) || OYUN_PORT;
        const ws = this.ws = new WebSocket(`ws://${location.hostname}:${port}`);
        ws.binaryType = 'arraybuffer';
        ws.onopen = () => {
            this.gonder({ t: 'ad', ad });
            this.durum = 'acik';
            this.onBag();
        };
        ws.onclose = () => {
            if (this.ws !== ws) return;
            this.ws = null;
            if (this.durum === 'reddedildi') { this.onBag(); return; }
            this.durum = 'kapali';
            this.onBag();
            setTimeout(() => this.baglan(this.ad), 2000);
        };
        ws.onmessage = (e) => this.mesaj(e.data);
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
            case 'hos': this.id = m.id; this.ad = m.ad; this.god = m.god; this.onBag(); break;
            case 'd': this.d = m; this.onDurum(m); break;
            case 'ben': this.ben = m; this.onBen(m); break;
            case 'h': this.harita = m.harita; this.onHarita(); break;
            case 'pl': this.pilotlar = m.p; break;
            case 'pong': this.ping = Math.round(performance.now() - m.c); break;
            case 'red':
                this.durum = 'reddedildi';
                this.red = m.neden;
                this.onBag();
                break;
        }
    }
}
