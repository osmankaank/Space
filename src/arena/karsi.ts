// Canlı karşılaşmanın akışı: oda, hangarlar, rauntlar. Üç raunt alan kazanır. Yenilen daha iyi bir parça seçer.

import type { GemiPlani } from '../../shared/arena/tanim';
import { planOku } from '../../shared/arena/paylas';
import { rastgele } from '../../shared/arena/savas';
import { oduller, rakipUret, yeniEsya, yerUret } from '../../shared/arena/uretec';
import { avlar, sahipsizler, sonucla, yeniTur, type Tur } from '../../shared/arena/tur';
import { HUY } from '../../shared/arena/pilot';
import { BOYA } from './gemiModel';
import { Oda } from './ag';
import type { DovusKur, DovusSonuc } from './dovus';

export const RAUNT = 3;
export interface KarsiEkran {
    hangar: (t: Tur, k: KarsiBilgi) => void;
    dovus: (k: DovusKur, bitti: (s: DovusSonuc) => void) => void;
    bekle: (yazi: string, kod?: string) => void;
    /** Ortak tur bitti. */
    turSon: (t: Tur, rakip: string) => void;
    son: (kazandi: boolean, ben: number, o: number, rakip: string, yeniden: () => void) => void;
    hata: (yazi: string) => void;
    /** Süren dövüşün kazananı belli mi? */
    belli: () => boolean;
    /** Maç bittikten sonra arkadaş çıktı: sonuç ekranda kalır. */
    dostGitti: () => void;
}
export interface KarsiBilgi { rakip: string; skor: [number, number]; raunt: number; hazir: () => void; sure: number; /** Ortak tur: avı oylayan. */ oy?: (i: number) => void; dostOy?: number }

export class Karsi {
    private oda = new Oda();
    private tohum = 0; private raunt = 0; private skor: [number, number] = [0, 0];
    private tur!: Tur;
    private rakipAd = 'Rakip';
    private benHazir = false; private rakipPlan: GemiPlani | null = null; private rakipRaunt = 0; private yeniden = [false, false];

    private kopus = ''; private macBitti = false;
    /** "Hazırım" derken yollanan gemi. Dövüş bununla kurulur: sonradan değişen gemi iki tarafı ayrıştırırdı. */
    private benPlan: GemiPlani | null = null;
    private ortak = false; private benOy = -1; private dostOy = -1; private bilgi: KarsiBilgi | null = null;

    constructor(private ad: string, private e: KarsiEkran, ortak = false) {
        this.ortak = ortak;
        this.oda.onIleti = m => this.ileti(m);
        this.oda.onKapandi = n => {
            this.kopus = n === 'gitti' ? 'Arkadaşın ayrıldı.' : 'Bağlantı koptu.';
            if (this.macBitti) this.e.dostGitti(); else if (!this.e.belli()) this.e.hata(this.kopus);   // belli olan dövüş sonuna kadar oynanır
        };
    }

    async ac(kod?: string): Promise<void> {
        this.e.bekle(kod ? 'Odaya giriliyor' : 'Oda açılıyor');
        try { await this.oda.baglan(kod); } catch (h) {
            const n = (h as Error).message;
            this.e.hata(n === 'yok' ? 'Bu odayı bulamadım. Kod yanlış ya da oda kapanmış.' : n === 'dolu' ? 'Bu odada zaten iki kişi var.' : 'Sunucuya ulaşamadım. "npm run kopus" açık mı?');
            return;
        }
        if (this.oda.yer === 0) this.e.bekle('Arkadaşını bekliyorum', this.oda.kod);
    }

    private ileti(m: { t: string; [k: string]: unknown }): void {
        if (m.t === 'geldi') { this.tohum = Math.floor(Math.random() * 1e9); this.oda.yolla({ t: 'basla', tohum: this.tohum, ad: this.ad, ortak: this.ortak }); }
        else if (m.t === 'basla') { this.tohum = Number(m.tohum) || 1; this.ortak = m.ortak === true; this.adAl(m.ad); this.oda.yolla({ t: 'ad', ad: this.ad }); this.macKur(); }
        else if (m.t === 'ad') { this.adAl(m.ad); this.macKur(); }
        else if (m.t === 'hazir') { const p = planOku(m.plan); if (!p) { this.e.hata('Arkadaşının gemisi okunamadı.'); return; } this.rakipPlan = p; this.rakipRaunt = Number(m.raunt); this.dene(); }
        else if (m.t === 'oy') { const p = planOku(m.plan); if (!p) { this.e.hata('Arkadaşının gemisi okunamadı.'); return; } this.rakipPlan = p; this.rakipRaunt = Number(m.raunt); this.dostOy = Math.max(0, Math.min(2, Number(m.i) || 0)); if (this.bilgi && this.rakipRaunt === this.raunt) this.bilgi.dostOy = this.dostOy; this.ortakDene(); }
        else if (m.t === 'yeniden') { this.yeniden[1] = true; this.yenidenDene(); }
    }
    private adAl(a: unknown): void { this.rakipAd = String(a ?? 'Rakip').replace(/[<>&"'`]/g, '').slice(0, 16) || 'Rakip'; }

    private macKur(): void {
        this.raunt = 1; this.skor = [0, 0]; this.yeniden = [false, false]; this.rakipPlan = null; this.rakipRaunt = 0; this.macBitti = false;
        this.tur = yeniTur(this.ad, this.tohum);
        if (this.ortak) { this.ortakHangar(); return; }
        // İkisine de aynı başlangıç: fark, nasıl dizdiğinde
        const r = rastgele(this.tohum);
        this.tur.ambar = [yeniEsya('kiris'), yeniEsya('kiris'), yeniEsya('zirh'), yeniEsya('motor'), ...oduller(3, r, 4)];
        this.hangarAc();
    }
    // ---------------------------------------------------------------- ortak tur

    private ortakHangar(): void {
        this.benOy = -1;
        this.bilgi = { rakip: this.rakipAd, skor: [0, 0], raunt: this.raunt, sure: -1, hazir: () => { /* oy ile */ }, dostOy: this.rakipRaunt === this.raunt ? this.dostOy : undefined, oy: i => { this.benOy = i; this.benPlan = JSON.parse(JSON.stringify(this.tur.gemi)); this.oda.yolla({ t: 'oy', raunt: this.raunt, i, plan: this.benPlan }); this.ortakDene(); } };
        this.e.hangar(this.tur, this.bilgi);
    }
    private ortakDene(): void {
        if (this.benOy < 0 || !this.rakipPlan || this.rakipRaunt !== this.raunt) return;
        // Oylar ayrıysa yazı tura: iki tarafta aynı sonuç
        const l = this.oda.yer === 0 ? [this.benOy, this.dostOy] : [this.dostOy, this.benOy], t = this.tur, r = avlar(t)[l[0] === l[1] ? l[0] : l[Math.floor(rastgele((this.tohum + this.raunt * 97) >>> 0)() * 2)]];
        const dost = { plan: this.rakipPlan, ad: this.rakipAd };
        // İki kişiye iki rakip: tek avın yanına bir de yoldaş gelir
        const yoldas = !r.ekip && !r.dev && t.dovus > 1 ? [rakipUret(Math.min(10, t.dovus), 0, r.tohum + 9).plan] : [];
        this.oda.raunt(this.raunt);
        this.e.dovus({
            ben: planOku(this.benPlan)!, dost, rakipler: [r.plan, ...(r.ekip ?? []), ...yoldas].map(p => ({ plan: planOku(JSON.parse(JSON.stringify(p)))!, huy: r.huy, boya: r.dev ? BOYA.dev : BOYA.rakip, kacis: r.dev ? 1 : 0 })),
            ekipCan: r.ekip ? (r.ekip.length > 2 ? 0.45 : 0.62) : 1, seviye: Math.min(10, t.dovus), tohum: r.tohum, kayalar: yerUret(t.dovus, r.tohum), yer: r.yer, sahipsiz: r.yer === 'mezarlik' ? sahipsizler(t) : undefined, ust: `${t.dovus}. dövüş`, ad: r.ad, ag: this.oda.bag(),
        }, s => {
            sonucla(t, s.kazandi, s.ganimet, s.kalan, s.sure);
            this.raunt++;   // öbür taraf önde olup planını yollamış olabilir: rakipPlan silinmez, raunt numarası ayırır
            if (t.bitti) { this.macBitti = true; this.e.turSon(t, this.rakipAd); } else if (this.kopus) this.e.hata(this.kopus); else this.ortakHangar();
        });
    }

    // ---------------------------------------------------------------- karşılıklı

    private hangarAc(): void {
        this.benHazir = false;
        this.e.hangar(this.tur, { rakip: this.rakipAd, skor: this.skor, raunt: this.raunt, sure: this.raunt === 1 ? 75 : 50, hazir: () => { if (this.benHazir) return; this.benHazir = true; this.benPlan = JSON.parse(JSON.stringify(this.tur.gemi)); this.oda.yolla({ t: 'hazir', raunt: this.raunt, plan: this.benPlan }); this.dene(); } });
    }
    private dene(): void {
        if (!this.benHazir || !this.rakipPlan || this.rakipRaunt !== this.raunt) return;
        const sev = Math.min(10, 1 + this.raunt * 2), tohum = (this.tohum + this.raunt * 7919) >>> 0;
        this.oda.raunt(this.raunt);
        // Kendi planım da telden geçmiş gibi kurulur: iki tarafta birebir aynı olsun
        this.e.dovus({ ben: planOku(this.benPlan)!, rakipler: [{ plan: this.rakipPlan, huy: HUY, boya: BOYA.rakip, kacis: 1, sahip: this.rakipAd }], seviye: sev, tohum, kayalar: yerUret(sev, tohum), ust: `${this.raunt}. raunt`, ad: this.rakipAd, ag: this.oda.bag() }, s => this.rauntBitti(s));
    }
    private rauntBitti(s: DovusSonuc): void {
        this.skor[s.kazandi ? 0 : 1]++;
        for (const g of s.ganimet) if (g.kod !== 'kokpit') this.tur.ambar.push(yeniEsya(g.kod, g.renk, g.sahip));
        if (Math.max(...this.skor) >= RAUNT) { this.macBitti = true; this.e.son(this.skor[0] > this.skor[1], this.skor[0], this.skor[1], this.rakipAd, () => { this.yeniden[0] = true; this.oda.yolla({ t: 'yeniden' }); this.yenidenDene(); }); if (this.kopus) this.e.dostGitti(); return; }
        if (this.kopus) { this.e.hata(this.kopus); return; }
        const r = rastgele((this.tohum + this.raunt * 31 + this.oda.yer) >>> 0);
        this.tur.secim = oduller(Math.min(10, 2 + this.raunt * 2), r, 3, s.kazandi ? 0 : 1);
        this.tur.secimNeden = s.kazandi ? 'raunt' : 'yenilgi';
        this.raunt++;
        this.tur.dovus = Math.min(4, this.raunt + 1);
        this.hangarAc();
    }
    private yenidenDene(): void { if (this.yeniden[0] && this.yeniden[1]) { this.tohum = (this.tohum * 48271) % 2147483647; this.macKur(); } else if (this.yeniden[0]) this.e.bekle('Arkadaşının rövanşı kabul etmesini bekliyorum'); }
    kapat(): void { this.oda.kapat(); }
    get ayrisma(): number { return this.oda.ayrisma; }
}
