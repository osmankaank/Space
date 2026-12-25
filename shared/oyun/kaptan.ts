// Kaptanlar: galakside yaşayan yapay pilotlar. Her birinin adı, hanedanı, işi, huyu ve gemisi var; gemisi pilotunkiyle aynı
// parçalardan kurulur, aynı niyetlerle (git, kilit, saldir, beceri) oynar. Burada kim oldukları ve nasıl düşündükleri var;
// sisteme giriş çıkışları, ölümleri ve ödülleri evren.ts'te.

import { beklenenBolumler } from './bolum';
import { D } from './denge';
import { vurabilir } from './duello';
import type { Dunya, Dusman, Gemi } from './dunya';
import { HANLAR, tehlikeSeviyesi } from './galaksi';
import { HANEDANLAR, hanHanedani, type HanedanId } from './hanedan';
import { adimNo } from './hikaye';
import { parcaEkle, yeniKayit, yenidenDiz, type Kayit } from './kayit';
import type { Nadirlik, TurId } from './parca';
import { SEVIYE_DOYUM } from './seviye';
import { zarci } from './sistem';
import { SC } from './supercruise';

export type KaptanIsi = 'avci' | 'tuccar' | 'devriye' | 'korsan';
export type Huy = 'korkusuz' | 'temkinli' | 'kurnaz' | 'yardimsever' | 'kinci';
export interface KaptanTanim { ad: string; hanedan: HanedanId; is: KaptanIsi; huy: Huy; /** Yurdu: HANLAR sırası. */ ev: number }

export const IS_ADI: Record<KaptanIsi, string> = { avci: 'Avcı', tuccar: 'Tüccar', devriye: 'Devriye', korsan: 'Korsan' };
export const HUY_ADI: Record<Huy, string> = { korkusuz: 'korkusuz', temkinli: 'temkinli', kurnaz: 'kurnaz', yardimsever: 'yardımsever', kinci: 'kinci' };
/** Canı ve kalkanı bu payın altına inince çekilir. */
const CEKILME: Record<Huy, number> = { korkusuz: 0.12, temkinli: 0.5, kurnaz: 0.35, yardimsever: 0.28, kinci: 0.2 };

const ADLAR = `Tudhal Astat Kubaba Rimuş Tavana Naram Kilamu Hantil Telipin Erimen Enmer Rusa Sardur İşpuin Şarkal Maniş Tarhun Arnuva Mursil Huzzi
Zidan Ammun Alluva Samsu Burna Kadaş Tukul Eriba Asar Belşar Kandal Gungun Varad Urnam Şulgi Amarsin Gudea Akurgal Entem Lumma Puzur İrkab İgriş Yarim
Niqma Abban Şarra Lugal Ekur Nintur Sabium Kaştil Meli Agum Ulam Harba Kurti Asinu Tiglat Arik Enlila Ninsun Hattuş Hantaş Kurunta`.split(/\s+/);
const HUYLAR: readonly Huy[] = ['korkusuz', 'temkinli', 'kurnaz', 'yardimsever', 'kinci'];

/** Her istasyonda bir avcı, bir tüccar, bir devriye; ikinci istasyondan sonra birer de korsan (iki istasyonda bir). */
export const KAPTANLAR: readonly KaptanTanim[] = (() => {
    const l: KaptanTanim[] = [], zar = zarci(0x4b41), bas = (d: Omit<KaptanTanim, 'ad' | 'huy'>, huy?: Huy) => l.push({ ad: ADLAR[l.length], huy: huy ?? HUYLAR[Math.floor(zar() * HUYLAR.length)], ...d });
    HANLAR.filter(h => !h.han!.dusmus).forEach((_, ev) => {
        bas({ hanedan: (['demirkor', 'ayaz', 'surgun'] as const)[(ev + 1) % 3], is: 'avci', ev }, ev === 0 ? 'yardimsever' : undefined);
        bas({ hanedan: hanHanedani(ev), is: 'tuccar', ev }, 'temkinli');
        bas({ hanedan: hanHanedani(ev), is: 'devriye', ev }, 'korkusuz');
        if (ev % 2 === 1) bas({ hanedan: 'surgun', is: 'korsan', ev }, ev % 4 === 1 ? 'kurnaz' : 'kinci');
    });
    return l;
})();
export const kaptanId = (t: KaptanTanim): string => `k:${t.ad}`;

/** Kaptanın pilot seviyesi: gemisi yurdunun tehlikesine denk; devriye biraz daha güçlü. */
export const kaptanSeviyesi = (t: KaptanTanim): number =>
    Math.max(4, Math.min(SEVIYE_DOYUM, Math.round(1 + (tehlikeSeviyesi(HANLAR[t.ev].tehlike) - 1) * (SEVIYE_DOYUM - 1) / 13) + (t.is === 'devriye' ? 4 : t.is === 'korsan' ? 2 : 0)));

/** Yirmi dakikalık eşliğin bedeli. */
export const eslikBedeli = (sv: number): number => 300 + 60 * sv;

/** Gemi ve bölümlere göre hazır dizilim: aramak yarım saniyenin altıdır ama oyun adımından uzundur, bir kez yapılır. */
const dizilimler = new Map<string, Pick<Kayit, 'izgara' | 'cubuk'>>();
function kur(ad: string, gemi: number, sv: number, nadirlik: () => Nadirlik, zar: () => number): Kayit {
    const k = yeniKayit(ad), b = beklenenBolumler(sv);
    Object.assign(k, { gemi, seviye: sv, bolumler: b, hikaye: adimNo('sir'), serbest: 1, parcalar: [], izgara: [] });
    const l: TurId[] = ['lazer', 'roket', 'motor', 'motor', 'kalkan', 'kalkan', 'zirh', 'zirh', 'coklu', 'motor',
        ...(b.includes('kanat') ? ['yildirim', 'hizli', 'zirh', 'guclu'] as const : []), ...(b.includes('bicak') ? ['kalkan', 'kalkan', 'kalkan'] as const : []), ...(b.includes('top') ? ['roket', 'patlama', 'nisangah'] as const : [])];
    for (const tur of l) parcaEkle(k, tur, nadirlik(), { zar });
    return k;
}
function dizilim(gemi: number, sv: number): Pick<Kayit, 'izgara' | 'cubuk'> {
    const anahtar = `${gemi}|${beklenenBolumler(sv).length}`, var_ = dizilimler.get(anahtar);
    if (var_) return var_;
    const k = kur('', gemi, sv, () => 0, () => 0.5);
    yenidenDiz(k, k.parcalar.map(p => p.id));
    dizilimler.set(anahtar, k);
    return k;
}
/** Sunucu açılırken: ilk kaptan gelirken oyun takılmasın. */
export function kaptanlariHazirla(): void { for (const h of Object.values(HANEDANLAR)) for (const sv of [4, 6, 12, 17]) dizilim(h.gemi, sv); }

export function kaptanKaydi(t: KaptanTanim, sv = kaptanSeviyesi(t)): Kayit {
    const zar = zarci(sv * 7919 + t.ad.charCodeAt(0) * 131 + t.ad.length), gemi = HANEDANLAR[t.hanedan].gemi, d = dizilim(gemi, sv);
    const k = kur(t.ad, gemi, sv, () => Math.max(0, Math.min(4, Math.floor(sv / 7 + zar() * 0.9))) as Nadirlik, zar);
    k.izgara = d.izgara.map(y => ({ ...y }));
    k.cubuk = [...d.cubuk];
    return k;
}

// ---------------------------------------------------------------- beyin

export type KaptanHali = 'gozle' | 'gez' | 'calis' | 'kac' | 'yanas' | 'dur' | 'avla' | 'kurtar' | 'eslik' | 'git';
export interface KaptanBeyni {
    t: KaptanTanim;
    hal: KaptanHali;
    /** Bu hâlde kalacağı süre, sistemde kalacağı süre (sn). */
    sure: number;
    kal: number;
    dusun: number;
    /** Hedefin çevresinde döndüğü yön ve ne zaman değişeceği. */
    don: 1 | -1;
    donT: number;
    /** Kovaladığı pilot; ateşten önceki uyarı süresi. */
    av: string | null;
    uyari: number;
    /** Eşlik ettiği pilot ve kalan süre. */
    sahip: string | null;
    eslikT: number;
    /** Bir sonraki sözüne kalan süre. */
    soz: number;
    /** Gitmek istediği yer (yer kodu). */
    yer: string | null;
}
export const beyinKur = (t: KaptanTanim, zar: () => number): KaptanBeyni => ({
    t, hal: 'gez', sure: 0, kal: 180 + zar() * 240, dusun: zar() * 0.4, don: zar() < 0.5 ? 1 : -1, donT: 2, av: null, uyari: 0, sahip: null, eslikT: 0, soz: 6 + zar() * 20, yer: null,
});

type Sozler = readonly string[];
const SOZ: Record<'selam' | 'is' | 'yardim' | 'uyari' | 'kacti' | 'cekil' | 'yendi' | 'dustu' | 'aranan' | 'eslik' | 'eslikBitti' | 'kurtar' | 'kin', Sozler> = {
    selam: ['Yolun açık olsun.', 'Kuşakta iş var bugün.', 'Gemin toparlanmış.', 'Suyab yolu kalabalık, dikkat et.', 'Yakıtını doldur, dışarısı uzun.'],
    is: ['Bu bölge benim, biraz yer aç.', 'Leşçiler yine çoğalmış.', 'Şunları temizleyip döneceğim.', 'Damar kurumuş, başka yere bakacağım.'],
    yardim: ['Geldim, sağından giriyorum.', 'Dayan, arkandayım.', 'Onu bana bırak.'],
    uyari: ['Motorları kes, yükünü bırak.', 'Buradan bedava geçilmez.', 'Yalnızsın. Kötü bir gün seçmişsin.'],
    kacti: ['Bu sefer kaçtın.', 'Yol uzun, yine karşılaşırız.'],
    cekil: ['Bu kadarı yeter, çekiliyorum.', 'Kalkanım gitti, dönüyorum.'],
    yendi: ['İş bitti.', 'Sıradaki.', 'Kolay oldu.'],
    dustu: ['Bunu unutmam.', 'Gemi gidiyor!', 'Bir dahaki sefere hazır ol.'],
    aranan: ['Aranıyorsun. Motorları kes.', 'Kayıtlarda adın var, dur.'],
    eslik: ['Tamam, arkandayım.', 'Sen önden git.'],
    eslikBitti: ['Süre doldu, burada ayrılıyorum.'],
    kurtar: ['Bekle, seni kaldırıyorum.'],
    kin: ['Seni hatırlıyorum.', 'Son karşılaşmamızı unutmadım.'],
};
export const sozSec = (tur: keyof typeof SOZ, zar: () => number): string => SOZ[tur][Math.floor(zar() * SOZ[tur].length)];

type Nokta = { x: number; z: number };
const uz = (a: Nokta, b: Nokta) => Math.hypot(a.x - b.x, a.z - b.z);

/** Nokta, yere işaretlenmiş bir saldırının içinde mi. */
export function tehlikede(w: Pick<Dunya, 'alanlar'>, g: Nokta, pay = 26): boolean {
    return w.alanlar.some(a => {
        if (a.sekil === 0) return uz(a, g) < a.r + pay;
        if (a.sekil === 1) return uz(a, g) > a.r - pay && uz(a, g) < a.r2 + pay;
        const dx = a.x2 - a.x, dz = a.z2 - a.z, t = Math.max(0, Math.min(1, ((g.x - a.x) * dx + (g.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        return Math.hypot(g.x - a.x - dx * t, g.z - a.z - dz * t) < a.r + pay;
    });
}

export type KaptanNiyeti =
    | { t: 'git'; x: number; z: number } | { t: 'kilit'; id: number | null } | { t: 'saldir'; ac: boolean } | { t: 'beceri'; i: number } | { t: 'gemiV' }
    | { t: 'gaz'; hedef?: string | null; seyir?: boolean };

export interface KaptanCevre {
    g: Gemi;
    /** Bulunduğu balon; oyuncu yakında değilse null (yalnız uçar, dövüşmez). */
    w: Dunya | null;
    /** Sistemdeki oyuncular. `uygun`: korsanın sataşabileceği; `aranan`: devriyenin durduracağı; `kin`: bu kaptanı düşürmüş. */
    oyuncular: { g: Gemi; uygun: boolean; aranan: boolean; kin: boolean; yanasik: boolean }[];
    /** Öbür kaptanların gemileri ve işleri. */
    kaptanlar: { g: Gemi; is: KaptanIsi }[];
    /** Gidilebilecek yerler; açık istasyonun yeri. */
    yerler: readonly { kod: string; tur: string; x: number; z: number; r: number }[];
    han: Nokta | null;
    zar: () => number;
    niyet: (n: KaptanNiyeti) => void;
    soyle: (tur: keyof typeof SOZ) => void;
}

export const kalanOran = (g: Gemi): number => (g.can + g.kalkan) / Math.max(1, g.yapi.maxCan + g.yapi.maxKalkan);
const golgesi = (w: Dunya, id: string): Dusman | undefined => w.dusmanlar.find(d => d.gemi === id && !d.olu);

/** Kiminle dövüşecek: kovaladığı, sahibine ya da kendine saldıran, sonra yakındaki. Başkasının kaptanına dokunmaz. */
export function hedefSec(b: KaptanBeyni, c: KaptanCevre, menzil: number): Dusman | null {
    const { g, w } = c;
    if (!w) return null;
    if (b.av) { const d = golgesi(w, b.av); if (d && b.uyari <= 0) return d; }
    const sahip = b.sahip ? w.gemiler[b.sahip] : undefined, merkez = sahip ?? g;
    let en: Dusman | null = null, puan = Infinity;
    for (const d of w.dusmanlar) {
        if (d.olu || d.tur === 'kristal') continue;
        const u = uz(d, merkez);
        if (u > (sahip ? 1_100 : menzil)) continue;
        if (d.gemi) {
            const h = w.gemiler[d.gemi];
            // Pilota ancak o vurduysa ya da ortak düşmansa karşılık verir
            if (!h || !vurabilir(w, g, h) || (g.sonVuran !== d.gemi && h.taraf !== 'korsan' && !(sahip && sahip.kilit === d.id))) continue;
        } else if (!sahip && !d.ofke && b.t.huy === 'temkinli') continue;
        const p = uz(d, g) - (d.ofke === g.id ? 350 : 0) - (sahip && (d.ofke === sahip.id || sahip.kilit === d.id) ? 700 : 0) - (d.gemi ? 400 : 0)
            - (b.t.huy === 'kurnaz' ? 500 * (1 - d.can / d.maxCan) : 0);
        if (p < puan) { puan = p; en = d; }
    }
    return en;
}

/** Hedefin çevresinde menzilin içinden döner, işaretli alandan çıkar, dolan silahı ateşler, V'yi yerinde kullanır. */
export function dovus(b: KaptanBeyni, c: KaptanCevre, d: Dusman): void {
    const { g, w } = c, silahlar = g.yapi.silahlar, menzil = Math.min(...silahlar.map(s => s.menzil), 620), R = Math.max(150, menzil * (b.t.huy === 'korkusuz' ? 0.55 : 0.75)) + d.yaricap;
    // Yakın noktaya giderken gemi erken yavaşlar: ağır gövde yönünü uzağa verir, yolda tam hızda kalır
    const aci = Math.atan2(g.x - d.x, g.z - d.z), yol = g.yapi.hiz / ((g.yapi.ivme ?? 6) * 0.25), on = Math.max(0.6, Math.min(1.3, yol / R));
    let h: Nokta = { x: d.x + Math.sin(aci + b.don * on) * R, z: d.z + Math.cos(aci + b.don * on) * R };
    let capa = false;
    if (w!.alanlar.length) {
        // Alan patladığı an nerede olacağına bakar: gemi savrulur, bulunduğu yer güvenli diye duramaz
        const V = g.yapi.hiz, iv = g.yapi.ivme ?? 6;
        const sonra = (a: number, t: number): Nokta => { const x = Math.sin(a) * V, z = Math.cos(a) * V, s = (1 - Math.exp(-iv * t)) / iv; return { x: g.x + x * t + (g.vx - x) * s, z: g.z + z * t + (g.vz - z) * s }; };
        const vurulan = (a: number): number => w!.alanlar.reduce((n, q) => n + (tehlikede({ alanlar: [q] }, sonra(a, Math.max(0.05, q.kalan)), 34) ? 1 : 0), 0);
        const duz = Math.atan2(h.x - g.x, h.z - g.z), ilk = vurulan(duz);
        if (ilk) {
            let en = ilk * 1_000 + Math.abs(uz(sonra(duz, 0.8), d) - R);
            for (let i = 1; i < 16; i++) {
                const a = duz + i * Math.PI / 8, p = vurulan(a) * 1_000 + Math.abs(uz(sonra(a, 0.8), d) - R);
                if (p < en) { en = p; h = { x: g.x + Math.sin(a) * yol, z: g.z + Math.cos(a) * yol }; }
            }
            if (en >= 1_000 && g.vCd <= 0 && g.gemiId === 2) c.niyet({ t: 'gemiV' });
            // Kaçamayan Karkas vuruştan hemen önce çapa atar: kubbe hasarın çoğunu emer
            capa = en >= 1_000 && w!.alanlar.some(q => q.kalan < 0.45 && tehlikede({ alanlar: [q] }, g, 34));
        }
    }
    c.niyet({ t: 'git', x: h.x, z: h.z });
    if (g.kilit !== d.id) c.niyet({ t: 'kilit', id: d.id });
    if (!g.saldiri) c.niyet({ t: 'saldir', ac: true });
    const u = uz(g, d);
    for (let i = 1; i < 4; i++) {
        const pid = g.yapi.cubuk[i], s = pid ? silahlar.find(q => q.pid === pid) : undefined;
        if (s && (g.cd[s.pid] ?? 0) <= 0 && u <= s.menzil + d.yaricap) c.niyet({ t: 'beceri', i });
    }
    // Karkas sıkışınca çapa atar, Zemheri uzaklaşana atılır, Sürgün kavga başında dron salar
    if (g.vCd <= 0 && !g.vAktif && ((g.gemiId === 4 && capa) || (g.gemiId === 2 && u > menzil * 1.2) || (g.gemiId === 5 && g.vDurus !== 0))) c.niyet({ t: 'gemiV' });
    else if (g.gemiId === 4 && g.vAktif && !w!.alanlar.some(q => q.kalan < 0.45 && tehlikede({ alanlar: [q] }, g, 34))) c.niyet({ t: 'gemiV' });
}

const hedefBirak = (c: KaptanCevre): void => {
    if (c.g.saldiri) c.niyet({ t: 'saldir', ac: false });
    if (c.g.kilit !== null) c.niyet({ t: 'kilit', id: null });
};
function gec(b: KaptanBeyni, hal: KaptanHali, sure: number, yer: string | null = null): void { b.hal = hal; b.sure = sure; b.yer = yer; }
/** Uzaktaysa seyirle (pilotun C'si), yakındaysa doğrudan gider. Vardıysa true. */
function ucus(c: KaptanCevre, h: Nokta & { kod?: string }, varis: number): boolean {
    const { g } = c, u = uz(g, h);
    if (u < varis && g.hiz <= SC.FTL_ESIK) return true;
    if (u > 5_000 && h.kod && !g.kavga) { if (!g.seyir) c.niyet({ t: 'gaz', hedef: h.kod, seyir: true }); }
    else if (!g.seyir && (!g.hedef || uz(g.hedef, h) > varis)) c.niyet({ t: 'git', x: h.x + (c.zar() - 0.5) * varis, z: h.z + (c.zar() - 0.5) * varis });
    return false;
}

/** Saniyede beş kez. `false` dönerse kaptan sistemden ayrılmak istiyor. */
export function kaptanDusun(b: KaptanBeyni, c: KaptanCevre, dt: number): boolean {
    const { g, w, zar } = c;
    b.sure -= dt; b.kal -= dt; b.soz -= dt;
    if ((b.donT -= dt) <= 0) { b.donT = 2 + zar() * 3; if (zar() < 0.6) b.don = b.don === 1 ? -1 : 1; }
    if (b.uyari > 0) b.uyari -= dt;

    // Canı azalan çekilir; kalkanı dolana dek dönmez
    const oran = kalanOran(g), peside = !!w && w.dusmanlar.some(d => !d.olu && (d.ofke === g.id || (d.gemi && d.gemi === g.sonVuran)) && uz(d, g) < 1_300);
    if (b.hal !== 'kac' && peside && oran < CEKILME[b.t.huy]) { gec(b, 'kac', 14); b.av = null; hedefBirak(c); if (b.soz < 0) { b.soz = 20; c.soyle('cekil'); } }
    if (b.hal === 'kac') {
        if (w && peside) {
            let x = 0, z = 0;
            for (const d of w.dusmanlar) if (!d.olu && uz(d, g) < 1_300) { const u = Math.max(60, uz(d, g)); x += (g.x - d.x) / u / u; z += (g.z - d.z) / u / u; }
            const u = Math.hypot(x, z) || 1, q = { x: g.x + x / u * 700, z: g.z + z / u * 700 };
            c.niyet({ t: 'git', ...(tehlikede(w, q) ? { x: g.x - z / u * 700, z: g.z + x / u * 700 } : q) });
            if (g.vCd <= 0 && !g.vAktif) c.niyet({ t: 'gemiV' });
            return true;
        }
        if (b.sure > 0 && oran < 0.8) return true;
        gec(b, c.han && b.t.is !== 'korsan' && oran < 0.7 ? 'yanas' : 'gez', 60);
    }

    // Yanındaki pilota ya da ortak yola saldıran korsana karışır
    if (!b.av && !b.sahip && b.t.is !== 'korsan' && (b.t.is === 'devriye' || b.t.huy === 'yardimsever')) {
        const k = c.kaptanlar.find(q => q.is === 'korsan' && !q.g.olu && (q.g.kavga || q.g.saldiri) && uz(q.g, g) < 5_000);
        if (k) { b.av = k.g.id; b.uyari = 0; gec(b, 'avla', 60); c.soyle('yardim'); }
    }
    if (b.t.is === 'devriye' && !b.av) {
        const s = c.oyuncular.find(o => o.aranan && !o.yanasik && !o.g.olu && uz(o.g, g) < 4_500);
        if (s) { b.av = s.g.id; b.uyari = 5; gec(b, 'avla', 70); c.soyle('aranan'); }
    }

    if (b.sahip) {
        const s = c.oyuncular.find(o => o.g.id === b.sahip);
        if ((b.eslikT -= dt) <= 0 || !s) { b.sahip = null; gec(b, 'gez', 0); c.soyle('eslikBitti'); return true; }
        const d = hedefSec(b, c, 900);
        if (d) { dovus(b, c, d); return true; }
        hedefBirak(c);
        const yan = b.don * 0.9, y = { x: s.g.x - Math.sin(s.g.yon + yan) * 270, z: s.g.z - Math.cos(s.g.yon + yan) * 270 };
        if (uz(y, g) > 90) c.niyet({ t: 'git', ...y });
        return true;
    }

    if (b.hal === 'avla') {
        const h = b.av ? (c.oyuncular.find(o => o.g.id === b.av)?.g ?? c.kaptanlar.find(k => k.g.id === b.av)?.g) : undefined, o = c.oyuncular.find(q => q.g.id === b.av);
        const bitti = !h || h.olu || b.sure <= 0 || (o && (o.yanasik || (b.t.is === 'devriye' && !o.aranan))) || h.hiz > SC.FTL_ESIK || uz(h, g) > 4_800;
        if (bitti) {
            if (h && !h.olu && b.t.is === 'korsan') c.soyle('kacti'); else if (h?.olu) c.soyle('yendi');
            b.av = null; hedefBirak(c); gec(b, 'gez', 4);
            return true;
        }
        const d = hedefSec(b, c, 1_500);
        if (d) dovus(b, c, d); else ucus(c, h, 420);
        return true;
    }

    // Korsan pusuda bekler: yalnız ve yorgun olanı seçer; onu düşüreni ise görür görmez
    if (b.t.is === 'korsan' && w) {
        const o = c.oyuncular.filter(q => q.uygun && uz(q.g, g) < 2_600).sort((x, y) => Number(y.kin) - Number(x.kin) || kalanOran(x.g) - kalanOran(y.g))[0];
        if (o && (o.kin || b.t.huy !== 'kurnaz' || kalanOran(o.g) < 0.75 || o.g.saldiri)) { b.av = o.g.id; b.uyari = 6; gec(b, 'avla', 75); c.soyle(o.kin ? 'kin' : 'uyari'); return true; }
        // Kurnaz olan uzaktan gözler: kavgaya girmesini ya da yorulmasını bekler
        if (o && b.hal !== 'gozle' && zar() < 0.7) gec(b, 'gozle', 50);
        if (o && b.hal === 'gozle' && b.sure > 0) {
            const a = Math.atan2(g.x - o.g.x, g.z - o.g.z) + b.don * 0.25;
            c.niyet({ t: 'git', x: o.g.x + Math.sin(a) * 1_700, z: o.g.z + Math.cos(a) * 1_700 });
            return true;
        }
        if (b.hal === 'gozle') gec(b, 'gez', 0);
    }
    if (b.t.huy === 'yardimsever' || b.t.is === 'devriye') {
        const y = c.oyuncular.find(o => o.g.olu && uz(o.g, g) < 4_000);
        if (y && !peside) { if (b.hal !== 'kurtar') { gec(b, 'kurtar', 40); c.soyle('kurtar'); } hedefBirak(c); if (uz(y.g, g) > D.KURTARMA_R * 0.5) c.niyet({ t: 'git', x: y.g.x + 60, z: y.g.z + 40 }); return true; }
        if (b.hal === 'kurtar') gec(b, 'gez', 0);
    }

    const d = b.hal === 'dur' || b.t.is === 'tuccar' && !peside ? null : hedefSec(b, c, b.hal === 'calis' ? 1_800 : 800);
    if (d) { dovus(b, c, d); if (b.soz < 0 && b.t.is !== 'korsan' && c.oyuncular.some(o => uz(o.g, g) < 1_200)) { b.soz = 45 + zar() * 60; c.soyle('is'); } return true; }
    hedefBirak(c);
    if (b.soz < 0 && b.t.is !== 'korsan' && c.oyuncular.some(o => !o.g.olu && uz(o.g, g) < 700)) { b.soz = 70 + zar() * 80; c.soyle('selam'); }

    const yer = b.yer ? c.yerler.find(y => y.kod === b.yer) : undefined;
    switch (b.hal) {
        case 'git': case 'yanas': {
            const h = b.hal === 'yanas' && c.han ? { ...c.han, kod: c.yerler.find(y => y.tur === 'han')?.kod } : yer;
            if (!h || b.sure < -90) { gec(b, 'gez', 0); break; }
            if (ucus(c, h, b.hal === 'yanas' ? 620 : Math.min(900, (yer?.r ?? 400) + 300))) gec(b, b.hal === 'yanas' ? 'dur' : 'calis', b.hal === 'yanas' ? 25 + zar() * 45 : 50 + zar() * 80, b.yer);
            break;
        }
        case 'dur': if (b.sure <= 0) gec(b, 'gez', 0); break;
        case 'calis':
            if (b.sure <= 0) { gec(b, 'gez', 0); break; }
            if (!g.hedef && zar() < 0.12) { const m = yer ?? g; c.niyet({ t: 'git', x: m.x + (zar() - 0.5) * 1_600, z: m.z + (zar() - 0.5) * 1_600 }); }
            break;
        default: {
            if (b.sure > 0) break;
            if (b.kal <= 0) return false;
            if (b.t.is === 'devriye' && c.han) {
                const a = Math.atan2(g.x - c.han.x, g.z - c.han.z) + b.don * 0.9;
                c.niyet({ t: 'git', x: c.han.x + Math.sin(a) * 1_900, z: c.han.z + Math.cos(a) * 1_900 });
                b.sure = 9;
                break;
            }
            if (c.han && (b.t.is === 'tuccar' || zar() < 0.25) && uz(g, c.han) > 1_500) { gec(b, 'yanas', 90); break; }
            if (b.t.is === 'tuccar' && c.han) { b.kal = 0; b.sure = 3; break; }
            const l = c.yerler.filter(y => y.tur === 'kusak' || y.tur === 'gezegen' || y.tur === 'ay');
            if (!l.length) { b.sure = 10; break; }
            // Oyuncunun olduğu yere daha sık gider: dünya onun gözünün önünde yaşasın
            const o = c.oyuncular.find(q => !q.yanasik), yakin = o && zar() < 0.55 ? l.reduce((m, y) => (uz(y, o.g) < uz(m, o.g) ? y : m)) : l[Math.floor(zar() * l.length)];
            gec(b, 'git', 60, yakin.kod);
        }
    }
    return true;
}
