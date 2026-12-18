// Navigasyon penceresinin dağıldığı üç yer: etkileşim çubuğu (yakındaki karşılaşmanın 1-3 düğmesi), olay şeridi
// (yalnız bir olay sürerken: sıçrama, ölüm, düello) ve Görevler satırları. Hesaplar saftır; çizimler düğmeleri
// bir kez kurar, sonra yalnız yazı, `hidden` ve `disabled` değişir (uçarken basılan düğme kaybolmasın).

import type { DurumPaketi, OyuncuSatiri } from '../../../shared/oyun/ag';
import { D } from '../../../shared/oyun/denge';
import { SICRAMA_HAZIRLIK, type Niyet } from '../../../shared/oyun/evren';
import { GOREVLER } from '../../../shared/oyun/gorev';
import { adimBul } from '../../../shared/oyun/hikaye';
import type { Kayit } from '../../../shared/oyun/kayit';
import { mesafeYaz } from '../../../shared/oyun/supercruise';

export interface Eylem { ad: string; n: Niyet; kapali?: boolean; not?: string }
export interface Etkilesim { baslik: string; durum: string; eylemler: Eylem[] }

const sayi = (v: number) => Math.round(v).toLocaleString('tr-TR');
/** Karşılaşmanın düğmeleri bu kadar yakında çıkar. */
const YAKIN = 1_600;

/** Yakındaki karşılaşma: başlık, durum ve en çok üç düğme. Yoksa ya da söyleyecek bir şey yoksa null. */
export function etkilesim(d: Pick<DurumPaketi, 'obj'>, ben: Pick<OyuncuSatiri, 'id' | 'kr' | 'olu'>, x: number, z: number): Etkilesim | null {
    if (ben.olu) return null;
    const o = d.obj?.find(q => Math.hypot(q.x - x, q.z - z) < YAKIN);
    if (!o) return null;
    const dugum = (ad: string, dugumId: string): Eylem => ({ ad, n: { t: 'objEtkilesim', objId: o.id, dugumId } });
    let durum = '', eylemler: Eylem[] = [];
    if (o.tur === 'kervan') {
        if (o.d === 'b') eylemler = [dugum('Koru', 'koru'), dugum('Bas', 'bas')];
        else if (o.kr) { durum = 'Baskın'; eylemler = [dugum('Kargoyu kır', 'bas')]; }
        else durum = `Koruma · ${Math.ceil(o.sr)} sn`;
    } else if (o.tur === 'arena') {
        if (o.d === 'p') {
            durum = `Tur ${o.tn ?? 1}/5 temiz`;
            eylemler = [{ ad: 'Çık, ganimeti al', n: { t: 'arenaSec', objId: o.id, devam: false } }, { ad: 'Sonraki tur', n: { t: 'arenaSec', objId: o.id, devam: true }, not: '+1 tehlike, iki kat ödül' }];
        } else if (o.d === 'a') durum = `Tur ${o.tn ?? 1}/5 · ×${o.cp}`;
    } else if (o.tur === 'kule' && o.d === 'a') durum = `${Math.ceil(o.sr)} sn · gövde %${o.dg[0]?.[4] ?? 100}`;
    else if (o.tur === 'kruvazor') {
        const jen = o.dg.find(q => q[1] === 'jenerator' && q[5] === 1), cek = o.dg.find(q => q[1] === 'cekirdek' && q[5] === 1);
        if (o.sr > 0) durum = `Çekirdek patlıyor: ${Math.ceil(o.sr)} sn · ${mesafeYaz(950)} dışına çık`;
        else if (jen) eylemler = [dugum('Jeneratörü vur', jen[0])];
        else if (cek) eylemler = [dugum('Çekirdeği patlat', cek[0])];
    } else if (o.tur === 'yarik' && o.d === 'a') durum = `×${o.cp.toFixed(1)} · ${mesafeYaz(o.yr)} · ${Math.ceil(o.sr)} sn`;
    else if (o.tur === 'iz_surme' && o.d === 'a') durum = 'Hedefi etkisizleştir';
    else if (o.tur === 'kopan_kargo') {
        const ceken = o.dg.find(q => q[6] === ben.id), pod = o.dg.find(q => q[1] === 'suruklenen_kargo' && q[5] === 1 && Math.hypot(q[2] - x, q[3] - z) <= 280);
        durum = `${o.dg.filter(q => q[6] === 'saved').length}/3 · çekerken silah kilitli`;
        eylemler = ceken ? [dugum('Çekici ışını bırak', ceken[0])] : pod ? [dugum('Çekici ışınla bağla', pod[0])] : [];
    } else if (o.tur === 'sessiz_gecis') durum = `${o.kr ? 'Alarm' : 'Sessiz'} · ${o.dg.filter(q => q[1] === 'enkaz_ganimet' && q[5] === 0).length}/3`;
    else if (o.tur === 'tutulma') durum = `${o.dg.filter(q => q[1] === 'enkaz_ganimet' && q[5] === 0).length}/3 kasa`;
    else if (o.tur === 'karaborsa' && o.kb?.length) {
        eylemler = o.kb.slice(0, 3).map((s, i) => ({
            ad: `${s.ad} · ${s.alindi ? 'alındı' : `${sayi(s.fiyat)} Kredi`}`, n: { t: 'karaborsaAl', objId: o.id, i }, kapali: s.alindi || ben.kr < s.fiyat, not: s.aciklama,
        }));
    }
    return durum || eylemler.length ? { baslik: o.ad, durum, eylemler } : null;
}

export interface Serit { metin: string; oran: number | null; eylem: Eylem | null; eylem2?: Eylem | null }

/** Üst ortadaki şerit: yalnız bir olay sürerken. */
export function olaySeridi(d: DurumPaketi, ben: OyuncuSatiri | undefined, ad: (kod: string) => string, davet?: { id: string; ad: string } | null): Serit | null {
    const gx = d.gx;
    if (gx.du) {
        const r = d.g.find(o => o.id === gx.du!.r)?.ad ?? '';
        return { metin: gx.du.g ? `Düello: ${r} · ${gx.du.g}` : `Düello: ${r} · ${gx.du.s} sn`, oran: null, eylem: null };
    }
    if (gx.yd > 0) return { metin: `Sıçrama: ${ad(d.w.sis)}`, oran: null, eylem: null };
    if (ben?.olu && ben.kt) return { metin: 'Arkadaşın kaldırıyor', oran: ben.kt, eylem: null };
    if (ben?.olu) {
        return {
            metin: `Gemin düştü${gx.bd ? ` · çekme ücreti ${sayi(gx.bd)} Kredi` : ''}${gx.dg > 0 ? ` · ${Math.ceil(gx.dg)}` : ''}${gx.dg > D.DOGUS_SURESI ? ' · arkadaşın kaldırabilir' : ''}`,
            oran: null, eylem: { ad: 'Vazgeç', n: { t: 'vazgec' } },
        };
    }
    if (gx.hd && ben) return { metin: `Sıçrama hazırlanıyor: ${ad(gx.hd)}`, oran: (SICRAMA_HAZIRLIK - ben.sj) / SICRAMA_HAZIRLIK, eylem: null };
    if (d.w.f === 'sandik') return { metin: `Düşenleri topla · ${Math.max(0, Math.ceil(D.SANDIK_SURESI - d.w.ft))}`, oran: null, eylem: null };
    if (davet) return { metin: `${davet.ad} partiye çağırıyor`, oran: null, eylem: { ad: 'Katıl', n: { t: 'parti', is: 'davet', id: davet.id } }, eylem2: { ad: 'Reddet', n: { t: 'parti', is: 'red', id: davet.id } } };
    return null;
}

export interface GorevSatiri { tur: 'gorev' | 'ara' | 'olay'; baslik: string; alt: string; yer: string | null; biten: boolean }

/** Görevler penceresi: önce hikâye adımı, sonra açık ara görevler, sonra Sinyal Kayıtları. */
export function gorevSatirlari(k: Kayit, sis: string): GorevSatiri[] {
    const a = adimBul(k.hikaye), l: GorevSatiri[] = [];
    if (a.t !== 'son') l.push({ tur: 'gorev', baslik: a.baslik, alt: a.hedef.split(' · ')[0], yer: a.yer || null, biten: false });
    for (const g of GOREVLER) if (k.gorev[g.kod] === 1) l.push({ tur: 'ara', baslik: g.ad, alt: g.sistem === sis ? g.hedef : g.sistem, yer: g.is.tur === 'obj' ? `${g.sistem}/olay_${g.is.obj}` : g.sistem, biten: false });
    for (const c of k.kontratlar ?? []) l.push({ tur: 'olay', baslik: c.baslik, alt: `${c.ilerleme}/${c.gerek}${c.durum === 'tamam' ? ' · istasyonda teslim et' : ''}`, yer: c.sistem, biten: c.durum === 'tamam' });
    return l;
}

/** Etkileşim çubuğu: eylem panelinin üstünde, yalnız bir karşılaşmanın yanındayken. Düğmeler bir kez kurulur. */
export class EtkilesimCubugu {
    readonly el = document.createElement('div');
    private eylemler: Eylem[] = [];

    constructor(private niyet: (n: Niyet) => void) {
        this.el.className = 'etk';
        this.el.hidden = true;
        this.el.innerHTML = `<b class="etk-ad"></b><span class="etk-durum soluk"></span>${[1, 2, 3].map(i => `<button class="etk-d" data-i="${i - 1}" hidden><span class="tusk">${i}</span><span></span></button>`).join('')}`;
        this.el.querySelectorAll<HTMLButtonElement>('.etk-d').forEach(b => { b.onclick = () => this.bas(Number(b.dataset.i)); });
    }

    /** 1-3 tuşu ya da tık. Bir iş yaptıysa true. */
    bas(i: number): boolean {
        const e = this.eylemler[i];
        if (this.el.hidden || !e || e.kapali) return false;
        this.niyet(e.n);
        return true;
    }

    guncelle(e: Etkilesim | null): void {
        this.el.hidden = !e;
        this.eylemler = e?.eylemler ?? [];
        if (!e) return;
        yaz(this.el.querySelector('.etk-ad'), e.baslik);
        yaz(this.el.querySelector('.etk-durum'), e.durum);
        this.el.querySelectorAll<HTMLButtonElement>('.etk-d').forEach((b, i) => {
            const q = e.eylemler[i];
            b.hidden = !q;
            if (!q) return;
            yaz(b.lastElementChild, q.ad);
            b.disabled = !!q.kapali;
            if (b.title !== (q.not ?? '')) b.title = q.not ?? '';
        });
    }
}

/** Olay şeridi: üst ortada, yalnız olay sürerken. */
export class OlaySeridi {
    readonly el = document.createElement('div');
    private eylem: Eylem | null = null;
    private eylem2: Eylem | null = null;

    constructor(private niyet: (n: Niyet) => void) {
        this.el.className = 'olay-serit';
        this.el.hidden = true;
        this.el.innerHTML = '<span class="os-metin"></span><div class="cubuk sicrama ince os-bar" hidden><i></i></div><button class="dugme ikincil kucuk-d os-d" hidden></button><button class="dugme ikincil kucuk-d os-d2" hidden></button>';
        this.el.querySelector<HTMLButtonElement>('.os-d')!.onclick = () => { if (this.eylem) this.niyet(this.eylem.n); };
        this.el.querySelector<HTMLButtonElement>('.os-d2')!.onclick = () => { if (this.eylem2) this.niyet(this.eylem2.n); };
    }

    guncelle(s: Serit | null): void {
        this.el.hidden = !s;
        this.eylem = s?.eylem ?? null;
        this.eylem2 = s?.eylem2 ?? null;
        if (!s) return;
        yaz(this.el.querySelector('.os-metin'), s.metin);
        const bar = this.el.querySelector<HTMLElement>('.os-bar')!, d = this.el.querySelector<HTMLButtonElement>('.os-d')!, d2 = this.el.querySelector<HTMLButtonElement>('.os-d2')!;
        bar.hidden = s.oran === null;
        if (s.oran !== null) (bar.firstElementChild as HTMLElement).style.width = `${Math.max(0, Math.min(1, s.oran)) * 100}%`;
        d.hidden = !s.eylem;
        if (s.eylem) yaz(d, s.eylem.ad);
        d2.hidden = !s.eylem2;
        if (s.eylem2) yaz(d2, s.eylem2.ad);
    }
}

function yaz(el: Element | null, s: string): void {
    if (el && el.textContent !== s) el.textContent = s;
}
