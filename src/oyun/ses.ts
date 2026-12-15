// ÇÖKÜŞ — Sıfır bağımlılıklı prosedürel Web Audio SFX sentezleyicisi:
//   - İlk kullanıcı tıklaması/tuşunda otomatik açılır; ses seviyesi localStorage'da saklanır.
//   - Hız sınırlandırmalı (rate-limited): 500 düşman patlarken bile klip/boğulma yapmaz.

const ANAHTAR = 'oyun.ses';

interface SesAyar {
    vol: number;
    sessiz: boolean;
}

class SesMotoru {
    private ctx: AudioContext | null = null;
    private master: GainNode | null = null;
    private gurultuBuf: AudioBuffer | null = null;
    private ayar: SesAyar = { vol: 0.45, sessiz: false };
    private son: Record<string, number> = {};

    constructor() {
        try {
            const ham = JSON.parse(localStorage.getItem(ANAHTAR) ?? '{}');
            if (typeof ham.vol === 'number' && Number.isFinite(ham.vol)) this.ayar.vol = Math.max(0, Math.min(1, ham.vol));
            if (typeof ham.sessiz === 'boolean') this.ayar.sessiz = ham.sessiz;
        } catch { /* varsayılan */ }
    }

    /** İlk kullanıcı hareketinde AudioContext'i uyandır. */
    ac(): void {
        if (typeof window === 'undefined') return;
        if (!this.ctx) {
            const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!AC) return;
            try {
                this.ctx = new AC();
                this.master = this.ctx.createGain();
                this.master.gain.value = this.ayar.sessiz ? 0 : this.ayar.vol;
                this.master.connect(this.ctx.destination);
                this.gurultuKur();
            } catch {
                this.ctx = null;
                return;
            }
        }
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }

    ayarGetir(): SesAyar {
        return { ...this.ayar };
    }

    sesAyarla(vol: number): void {
        this.ayar.vol = Math.max(0, Math.min(1, vol));
        if (this.ayar.vol > 0 && this.ayar.sessiz) this.ayar.sessiz = false;
        this.uygula();
    }

    sessizDegistir(): boolean {
        this.ayar.sessiz = !this.ayar.sessiz;
        this.uygula();
        return this.ayar.sessiz;
    }

    private uygula(): void {
        try { localStorage.setItem(ANAHTAR, JSON.stringify(this.ayar)); } catch { /* yoksay */ }
        if (this.master && this.ctx) {
            this.master.gain.setTargetAtTime(this.ayar.sessiz ? 0 : this.ayar.vol, this.ctx.currentTime, 0.02);
        }
    }

    private gurultuKur(): void {
        const ctx = this.ctx;
        if (!ctx) return;
        const len = Math.floor(ctx.sampleRate * 0.6);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        this.gurultuBuf = buf;
    }

    private hazir(ad: string, aralikMs: number): AudioContext | null {
        if (this.ayar.sessiz || this.ayar.vol <= 0.005 || !this.ctx || !this.master || this.ctx.state !== 'running') return null;
        const simdi = performance.now();
        if (simdi - (this.son[ad] ?? 0) < aralikMs) return null;
        this.son[ad] = simdi;
        return this.ctx;
    }

    private ton(
        tur: OscillatorType, f0: number, f1: number, sure: number, guc: number, gecikme = 0,
    ): void {
        const ctx = this.ctx, out = this.master;
        if (!ctx || !out) return;
        const t = ctx.currentTime + gecikme;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = tur;
        osc.frequency.setValueAtTime(Math.max(20, f0), t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + sure);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(guc, t + Math.min(0.012, sure * 0.25));
        g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + sure + 0.015);
    }

    private gurultu(sure: number, f0: number, f1: number, guc: number, q = 1.2, gecikme = 0): void {
        const ctx = this.ctx, out = this.master;
        if (!ctx || !out || !this.gurultuBuf) return;
        const t = ctx.currentTime + gecikme;
        const src = ctx.createBufferSource();
        src.buffer = this.gurultuBuf;
        const flt = ctx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.setValueAtTime(Math.max(40, f0), t);
        flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + sure);
        flt.Q.value = q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(guc, t + Math.min(0.015, sure * 0.2));
        g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
        src.connect(flt);
        flt.connect(g);
        g.connect(out);
        src.start(t);
        src.stop(t + sure + 0.02);
    }

    // ---------------------------------------------------------------- savaş

    lazer(): void {
        if (!this.hazir('lazer', 65)) return;
        const kay = 0.94 + Math.random() * 0.12;
        this.ton('triangle', 920 * kay, 260 * kay, 0.075, 0.14);
        this.ton('sine', 1680 * kay, 440 * kay, 0.05, 0.06);
    }

    roket(): void {
        if (!this.hazir('roket', 120)) return;
        this.gurultu(0.16, 1200, 320, 0.18, 0.9);
        this.ton('sawtooth', 180, 68, 0.15, 0.12);
    }

    yildirim(): void {
        if (!this.hazir('yildirim', 110)) return;
        this.gurultu(0.11, 3200, 900, 0.2, 2.2);
        this.ton('square', 1420, 360, 0.08, 0.09);
    }

    sok(): void {
        if (!this.hazir('sok', 180)) return;
        this.ton('sine', 155, 36, 0.28, 0.3);
        this.gurultu(0.22, 620, 140, 0.16, 1.0);
    }

    patlama(boy: 'kucuk' | 'elit' | 'boss'): void {
        if (!this.hazir(`pat_${boy}`, boy === 'kucuk' ? 60 : 120)) return;
        if (boy === 'kucuk') {
            this.gurultu(0.14, 720, 140, 0.16, 0.8);
            this.ton('sine', 135, 42, 0.12, 0.15);
        } else if (boy === 'elit') {
            this.gurultu(0.32, 650, 95, 0.26, 0.7);
            this.ton('sine', 115, 32, 0.3, 0.28);
        } else {
            this.gurultu(0.55, 520, 65, 0.34, 0.6);
            this.ton('sine', 96, 24, 0.55, 0.38);
            this.ton('triangle', 220, 58, 0.42, 0.18, 0.05);
        }
    }

    kritik(): void {
        if (!this.hazir('kritik', 95)) return;
        this.ton('sine', 1320, 1760, 0.07, 0.1);
    }

    kredi(): void {
        if (!this.hazir('kredi', 90)) return;
        this.ton('sine', 1046, 1318, 0.055, 0.06);
    }

    // ---------------------------------------------------------------- ganimet, ocak, kontrat

    /** Mor / Turuncu / Eşsiz / Mühür Loot Beam düşüşü için ARPG rezonans çanı. */
    ganimet(n: number, bayrak: number): void {
        if (!this.hazir('ganimet', 180)) return;
        if (bayrak > 0) {
            // Eşsiz (1) / Mühür (2): derin altın-kızıl armonik çan
            this.ton('sine', 220, 220, 0.65, 0.24);
            this.ton('triangle', 587.3, 587.3, 0.55, 0.16, 0.04);
            this.ton('sine', 880, 880, 0.6, 0.14, 0.10);
            this.ton('sine', 1174.6, 1174.6, 0.5, 0.10, 0.17);
        } else if (n >= 4) {
            this.ton('triangle', 523.3, 523.3, 0.45, 0.18);
            this.ton('sine', 784, 784, 0.48, 0.15, 0.06);
            this.ton('sine', 1046.5, 1046.5, 0.42, 0.11, 0.13);
        } else {
            this.ton('sine', 440, 440, 0.34, 0.14);
            this.ton('sine', 659.3, 659.3, 0.36, 0.12, 0.07);
        }
    }

    ocak(tur: 'bile' | 'dov' | 'sok' | 'muhur'): void {
        if (!this.hazir(`ocak_${tur}`, 100)) return;
        if (tur === 'bile') {
            this.ton('triangle', 1240, 1860, 0.16, 0.14);
            this.ton('sine', 1860, 2200, 0.22, 0.09, 0.06);
        } else if (tur === 'dov') {
            this.gurultu(0.09, 1800, 600, 0.2, 1.8);
            this.ton('triangle', 480, 140, 0.22, 0.24);
            this.ton('sine', 960, 880, 0.32, 0.12, 0.03);
        } else if (tur === 'sok') {
            this.ton('sine', 620, 180, 0.24, 0.16);
            this.gurultu(0.18, 1400, 300, 0.12, 1.4);
        } else {
            // Çöküş Mührü: ağır gonk + kristal kırılması
            this.ton('sine', 110, 52, 0.62, 0.32);
            this.ton('sawtooth', 164.8, 155, 0.45, 0.1, 0.03);
            this.gurultu(0.14, 3400, 1100, 0.2, 2.8, 0.08);
            this.ton('sine', 1480, 1180, 0.35, 0.1, 0.1);
        }
    }

    kontrat(): void {
        if (!this.hazir('kontrat', 250)) return;
        this.ton('triangle', 440, 440, 0.24, 0.14);
        this.ton('triangle', 554.4, 554.4, 0.28, 0.14, 0.09);
        this.ton('sine', 659.3, 659.3, 0.42, 0.16, 0.18);
    }

    // ---------------------------------------------------------------- seyahat & tarama

    tarama(): void {
        if (!this.hazir('tarama', 300)) return;
        this.ton('sine', 360, 920, 0.32, 0.15);
        this.ton('sine', 720, 460, 0.28, 0.08, 0.14);
    }

    ftlGiris(): void {
        if (!this.hazir('ftl', 500)) return;
        this.ton('sine', 85, 220, 0.26, 0.22);
        this.ton('sine', 220, 110, 0.28, 0.14, 0.22);
        this.gurultu(0.32, 420, 1100, 0.12, 0.9);
    }

    sicrama(faz: 'sarj' | 'giris' | 'cikis'): void {
        if (!this.hazir(`sic_${faz}`, 400)) return;
        if (faz === 'sarj') {
            this.ton('sine', 140, 420, 0.55, 0.16);
        } else if (faz === 'giris') {
            this.ton('sine', 130, 32, 0.55, 0.34);
            this.gurultu(0.42, 1600, 200, 0.24, 0.8);
        } else {
            this.ton('sine', 95, 38, 0.34, 0.26);
        }
    }
}

export const ses = new SesMotoru();
