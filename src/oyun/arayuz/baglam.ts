// Navigasyon penceresinin dağıldığı üç yer: etkileşim çubuğu (yakındaki karşılaşmanın 1-3 düğmesi), olay şeridi
// (yalnız bir olay sürerken: sıçrama, ölüm, düello) ve Görevler satırları. Hesaplar saftır; çizimler düğmeleri
// bir kez kurar, sonra yalnız yazı, `hidden` ve `disabled` değişir (uçarken basılan düğme kaybolmasın).

import { KAPTAN_IS } from '../../../shared/oyun/ag';
import { HUY_ADI, IS_ADI, KAPTANLAR, eslikBedeli, kaptanSeviyesi } from '../../../shared/oyun/kaptan';
import type { DurumPaketi, OyuncuSatiri } from '../../../shared/oyun/ag';
import { D } from '../../../shared/oyun/denge';
import { type Niyet } from '../../../shared/oyun/evren';
import { GOREVLER } from '../../../shared/oyun/gorev';
import { sistemBul, uzaklik } from '../../../shared/oyun/galaksi';
import { adimBak, adimYeri, type Adim } from '../../../shared/oyun/hikaye';
import { YER_ISI } from '../../../shared/oyun/sahneler';
import type { Kayit } from '../../../shared/oyun/kayit';
import { DUGUM_YAKIN } from '../../../shared/oyun/objektif';
import { mesafeYaz } from '../../../shared/oyun/supercruise';
import { olumSatiri } from '../adlar';

export interface Eylem { ad: string; n: Niyet; kapali?: boolean; not?: string }
/** `karar`: düğmelerin altında ne olacakları da yazar. */
export interface Etkilesim { baslik: string; durum: string; eylemler: Eylem[]; karar?: true }

const sayi = (v: number) => Math.round(v).toLocaleString('tr-TR');
/** Karşılaşmanın düğmeleri bu kadar yakında çıkar. */
const YAKIN = 1_600;

/** Hikâye yerinin süren işi ya da bekleyen karar. Yoksa null. */
export function hikayeCubugu(d: Pick<DurumPaketi, 'hk' | 'w' | 'gx' | 'poi'>, a: Adim, x: number, z: number): Etkilesim | null {
    if (a.t === 'sec' && (a.yer.includes('/') ? d.w.yer === a.yer : d.gx.hn === 1 && d.w.sis === a.yer)) {
        return { baslik: a.baslik, durum: '', karar: true, eylemler: a.secenek!.map(s => ({ ad: s.ad, not: s.soz, n: { t: 'sec', kod: s.kod } })) };
    }
    if (!d.hk || d.w.yer !== a.yer) return null;
    const [is, kalan, biten, gerek] = d.hk, sn = `${Math.ceil(kalan)} sn`, m = d.poi.find(p => p.kod === d.w.yer);
    if (is === 'dayan') return { baslik: a.baslik, durum: biten ? `Tarama · ${sn}` : `Tarama durdu: Kapı'ya yaklaş · ${sn}`, eylemler: [] };
    if (is === 'topla') {
        const [sure, yap] = a.kod === 'iz' ? ['Sızıntı kapanıyor', 'sızdıran geminin yanında dur'] : ['Veri alınıyor', 'sondanın yanında dur'];
        return { baslik: a.baslik, durum: kalan ? `${sure} · ${sn}` : `${biten}/${gerek} · ${yap}`, eylemler: [] };
    }
    if (is !== 'kac') return null;
    const uzak = m ? Math.hypot(m.x - x, m.z - z) : 0;
    return { baslik: a.baslik, durum: a.kod === 'kopus' ? `Dayan · ${sn}` : `${sn} · merkeze ${mesafeYaz(uzak)}, ${mesafeYaz(YER_ISI.KAC_R)} olunca kurtulursun`, eylemler: [] };
}

/** Yakındaki karşılaşma: başlık, durum ve en çok üç düğme. Yoksa ya da söyleyecek bir şey yoksa null. */
export function etkilesim(d: Pick<DurumPaketi, 'obj'> & Partial<Pick<DurumPaketi, 'g'>>, ben: Pick<OyuncuSatiri, 'id' | 'kr' | 'olu'>, x: number, z: number): Etkilesim | null {
    if (ben.olu) return null;
    const o = d.obj?.find(q => q.d !== 't' && Math.hypot(q.x - x, q.z - z) < YAKIN);
    if (!o) return kaptanla(d.g ?? [], ben, x, z);
    const dugum = (ad: string, dugumId: string): Eylem => ({ ad, n: { t: 'objEtkilesim', objId: o.id, dugumId } });
    let durum = '', eylemler: Eylem[] = [];
    if (o.tur === 'kervan') {
        if (o.d === 'b') eylemler = [dugum('Koru', 'koru'), dugum('Soy', 'bas')];
        else if (o.kr) { durum = 'Soygun'; eylemler = [dugum('Kargoyu kır', 'bas')]; }
        else durum = `Koruma · ${Math.ceil(o.sr)} sn`;
    } else if (o.tur === 'arena') {
        if (o.d === 'p') {
            durum = `Tur ${o.tn ?? 1}/5 temiz`;
            eylemler = [{ ad: 'Çık, ganimeti al', n: { t: 'arenaSec', objId: o.id, devam: false } }, { ad: 'Sonraki tur', n: { t: 'arenaSec', objId: o.id, devam: true }, not: '+1 tehlike, iki kat ödül' }];
        } else if (o.d === 'a') durum = `Tur ${o.tn ?? 1}/5 · ×${o.cp}`;
    } else if (o.tur === 'kule' && o.d === 'a') durum = `${Math.ceil(o.sr)} sn · gövde %${o.dg[0]?.[4] ?? 100}`;
    else if (o.tur === 'yapi' && o.d === 'a') durum = o.il < 1 ? 'Çevresindeki yaratıkları temizle' : o.sr > 0 ? `Kayıt okunuyor · ${Math.ceil(3 - o.sr)} sn` : 'Kaydı dinlemek için yanına git';
    else if (o.tur === 'kruvazor') {
        const jen = o.dg.find(q => q[1] === 'jenerator' && q[5] === 1), cek = o.dg.find(q => q[1] === 'cekirdek' && q[5] === 1);
        if (o.sr > 0) durum = `Çekirdek patlıyor: ${Math.ceil(o.sr)} sn · ${mesafeYaz(950)} dışına çık`;
        else {
            // Muhafızı ayakta olan düğüm patlatılamaz; yanına gelince düğme çıkar
            const q = o.dg.filter(v => v[1] === (jen ? 'jenerator' : 'cekirdek') && v[5] === 1).sort((s, t) => Math.hypot(s[2] - x, s[3] - z) - Math.hypot(t[2] - x, t[3] - z))[0];
            const [ad, is] = jen ? ['Jeneratör', 'Jeneratörü patlat'] : ['Çekirdek', 'Çekirdeği patlat'];
            if (q?.[6] === 'koru') durum = `${ad} korunuyor: muhafızlarını indir`;
            else if (q && Math.hypot(q[2] - x, q[3] - z) > DUGUM_YAKIN) durum = `${ad} savunmasız: yanına git`;
            else if (q) eylemler = [dugum(is, q[0])];
        }
    } else if (o.tur === 'yarik' && o.d === 'a') durum = `×${o.cp.toFixed(1)} · ${mesafeYaz(o.yr)} · ${Math.ceil(o.sr)} sn`;
    else if (o.tur === 'iz_surme' && o.d === 'a') durum = 'Hedefi etkisizleştir';
    else if (o.tur === 'karaborsa' && o.kb?.length) {
        eylemler = o.kb.slice(0, 3).map((s, i) => ({
            ad: `${s.ad} · ${s.alindi ? 'alındı' : `${sayi(s.fiyat)} Kredi`}`, n: { t: 'karaborsaAl', objId: o.id, i }, kapali: s.alindi || ben.kr < s.fiyat, not: s.aciklama,
        }));
    }
    return durum || eylemler.length ? { baslik: o.ad, durum, eylemler } : null;
}

/** Yanındaki avcı ya da devriye: Krediyle eşlik eder. Yanında biri varken sorulmaz. */
function kaptanla(g: readonly OyuncuSatiri[], ben: Pick<OyuncuSatiri, 'id' | 'kr'>, x: number, z: number): Etkilesim | null {
    if (g.some(q => q.kp?.[1] === ben.id)) return null;
    const k = g.filter(q => q.kp && !q.olu && !q.kp[1] && ['avci', 'devriye'].includes(KAPTAN_IS[q.kp[0]]) && Math.hypot(q.x - x, q.z - z) < 700)
        .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    const t = k && KAPTANLAR.find(q => q.ad === k.ad);
    if (!k || !t) return null;
    const bedel = eslikBedeli(kaptanSeviyesi(t));
    return { baslik: k.ad, durum: `${IS_ADI[t.is]}, ${HUY_ADI[t.huy]}`, eylemler: [{ ad: `Eşlik et · ${sayi(bedel)} Kredi · 20 dk`, n: { t: 'eslik', id: k.id }, kapali: ben.kr < bedel }] };
}

export interface Serit { metin: string; oran: number | null; eylem: Eylem | null; eylem2?: Eylem | null }

/** Üst ortadaki şerit: yalnız bir olay sürerken (yıldız sıçraması artık hız barında gösterilir). */
export function olaySeridi(d: DurumPaketi, ben: OyuncuSatiri | undefined, _ad: (kod: string) => string, davet?: { id: string; ad: string } | null): Serit | null {
    const gx = d.gx;
    if (gx.du) {
        const r = d.g.find(o => o.id === gx.du!.r)?.ad ?? '';
        return { metin: gx.du.g ? `Düello: ${r} · ${gx.du.g}` : `Düello: ${r} · ${gx.du.s} sn`, oran: null, eylem: null };
    }
    if (ben?.olu && ben.kt) return { metin: 'Arkadaşın kaldırıyor', oran: ben.kt, eylem: null };
    if (ben?.olu && d.ky) return { metin: `${gx.ol ? olumSatiri(gx.ol) : 'Gemin düştü'} · kapında doğuyorsun: ${Math.max(0, Math.ceil(gx.dg))}`, oran: null, eylem: null };
    if (ben?.olu) {
        return {
            metin: `${gx.ol ? olumSatiri(gx.ol) : 'Gemin düştü'}${gx.bd ? ` · çekme ücreti ${sayi(gx.bd)} Kredi` : ''}${gx.dg > 0 ? ` · ${Math.ceil(gx.dg)}` : ''}${gx.dg > D.DOGUS_SURESI ? ' · arkadaşın kaldırabilir' : ''}`,
            oran: null, eylem: { ad: 'Vazgeç', n: { t: 'vazgec' } },
        };
    }
    if (d.w.f === 'sandik') return { metin: `Düşenleri topla · ${Math.max(0, Math.ceil(D.SANDIK_SURESI - d.w.ft))}`, oran: null, eylem: null };
    if (davet) return { metin: `${davet.ad} partiye çağırıyor`, oran: null, eylem: { ad: 'Katıl', n: { t: 'parti', is: 'davet', id: davet.id } }, eylem2: { ad: 'Reddet', n: { t: 'parti', is: 'red', id: davet.id } } };
    return null;
}

export interface GorevSatiri { tur: 'gorev' | 'ara' | 'olay'; baslik: string; alt: string; yer: string | null; biten: boolean }

/** Görevler penceresi: önce hikâye adımı, sonra açık ara görevler, sonra Sinyal Kayıtları. */
export function gorevSatirlari(k: Kayit, sis: string): GorevSatiri[] {
    const a = adimBak(k), l: GorevSatiri[] = [];
    if (a.t !== 'son') l.push({ tur: 'gorev', baslik: a.baslik, alt: a.t === 'yak' ? `${a.hedef.split(' · ')[1]} yandı · sıradaki ${sistemBul(a.yer)!.ad}` : a.hedef.split(' · ')[0], yer: adimYeri(a) || null, biten: false });
    // En yakın dört ara görev; pencere uzayıp öbürlerinin üstüne binmesin
    const b = sistemBul(sis), ara = GOREVLER.filter(g => k.gorev[g.kod] === 1).sort((x, y) => (b ? uzaklik(b, sistemBul(x.sistem)!) - uzaklik(b, sistemBul(y.sistem)!) : 0));
    for (const g of ara.slice(0, 4)) l.push({ tur: 'ara', baslik: g.ad, alt: g.sistem === sis ? g.hedef : g.sistem, yer: g.is.tur === 'obj' ? `${g.sistem}/olay_${g.is.obj}` : g.sistem, biten: false });
    if (ara.length > 4) l.push({ tur: 'ara', baslik: `${ara.length - 4} görev daha`, alt: 'Yerleri haritada işaretli', yer: null, biten: false });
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
        this.el.classList.toggle('karar', !!e.karar);
        yaz(this.el.querySelector('.etk-ad'), e.baslik);
        yaz(this.el.querySelector('.etk-durum'), e.durum);
        this.el.querySelectorAll<HTMLButtonElement>('.etk-d').forEach((b, i) => {
            const q = e.eylemler[i];
            b.hidden = !q;
            if (!q) return;
            yaz(b.lastElementChild, q.ad);
            b.disabled = !!q.kapali;
            if (b.title !== (q.not ?? '')) b.title = q.not ?? '';
            if (e.karar && b.dataset.soz !== q.not) b.dataset.soz = q.not;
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
