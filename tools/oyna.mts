// Oyunu hilesiz, baştan sona oynayan bot: yalnız oyuncunun gönderebildiği niyetleri kullanır, GOD kapalıdır.
//   cd server && npx tsx ../tools/oyna.mts [demirkor|ayaz|surgun] [son adım] [tohum]
// Her hikâye adımının oyun içi süresini, seviyeyi, düşmeyi ve Krediyi yazar. Bot pencere açmaz, okumaz: insan daha yavaştır (kabaca 1,5 kat).
import { DUGUM_YAKIN } from '../shared/oyun/objektif';
import { BOLUMLER, BOLUM_SIRA, bolumEngeli } from '../shared/oyun/bolum';
import type { Dunya, Dusman, Gemi } from '../shared/oyun/dunya';
import { aktifBolge, evrenAdim, evrenKur, evrenNiyet, giris, pilotPoiListesi, type Niyet, type Pilot, type SistemOdasi, seferBedeli } from '../shared/oyun/evren';
import { HANLAR, acikHan, komsular, rota, sistemBul, tehlikeSeviyesi, uzaklik, yakitBedeli, type Sistem } from '../shared/oyun/galaksi';
import { HALKALAR, halkaOzellikleri } from '../shared/oyun/halka';
import type { HanedanId } from '../shared/oyun/hanedan';
import { ADIMLAR, adimBak, adimNo, isiklar } from '../shared/oyun/hikaye';
import { KAPTANLAR, kaptanKaydi, beyinKur, dovus, kalanOran, tehlikede, type KaptanCevre } from '../shared/oyun/kaptan';
import { acikKareler, halkaEkle, halkaTak, yenidenDiz, yeniKayit, type Kayit } from '../shared/oyun/kayit';
import { BEDEL, MADEN_TURLERI } from '../shared/oyun/maden';
import { TURLER, saniyelikHasar, yapiHesapla, yerlesimHucreleri } from '../shared/oyun/parca';
import { YER_ISI } from '../shared/oyun/sahneler';
import { zarci } from '../shared/oyun/sistem';

type Nokta = { x: number; z: number };
const dt = 1 / 20, uz = (a: Nokta, b: Nokta) => Math.hypot(a.x - b.x, a.z - b.z);
const TARAF = (process.argv[2] ?? 'demirkor') as HanedanId, SON = process.argv[3] ?? 'son', TOHUM = Number(process.argv[4] ?? 7);
/** Bir adımda bu kadar saat geçerse bot takılmış sayılır. */
const TAKILMA = 8 * 3_600;

const e = evrenKur(TOHUM, false, 1_000), zar = zarci(TOHUM);
// Yalnız hata ararken: ADIM=<kod> SV=<seviye> ile o adımdan, o seviyenin kaptan gemisiyle başlar
const p: Pilot = giris(e, 'b', 'Bot', () => (process.env.ADIM ? Object.assign(kaptanKaydi(KAPTANLAR.find(q => q.hanedan === TARAF)!, Number(process.env.SV ?? 10)), { ad: 'Bot', hikaye: adimNo(process.env.ADIM), kredi: 4_000, han: process.env.HAN ?? 'Sultanhanı', karar: { taraf: TARAF }, serbest: undefined }) : yeniKayit('Bot')));
if (process.env.ADIM) { halkaEkle(p.kayit, 'derin'); halkaTak(p.kayit, p.kayit.halkalar.find(h => h.tur === 'derin')!.id); }
const beyin = beyinKur(KAPTANLAR[0], zar), k = (): Kayit => p.kayit;
const say = { dusme: 0, cekme: 0, av: 0, karsilasma: 0 };
const mesajlar: string[] = [];
let sn = 0, tikNo = 0, oluydu = false, sakin = false;

const su = (): SistemOdasi | undefined => e.sistemler[p.oda], g = (): Gemi | undefined => su()?.gemiler.b;
const w = (): Dunya | null => { const s = su(); return s ? aktifBolge(s, p)?.dunya ?? null : null; };
const n = (q: Niyet) => evrenNiyet(e, 'b', q);
const adimKod = () => ADIMLAR[k().hikaye].kod;
const canli = () => { const q = g(); return !!q && !q.olu && p.yolda <= 0; };

let izT = 0;
/** IZ=<sn>: bu kadar oyun saniyesinde bir ne yaptığını yazar. */
function izYaz(): void {
    izT = sn + Number(process.env.IZ);
    const q = g(), l = w()?.dusmanlar.filter(x => !x.olu && !x.gemi && x.tur !== 'kristal') ?? [], y = q && [...l].sort((a, b) => uz(a, q) - uz(b, q))[0];
    console.log(`  ${(sn / 60).toFixed(1)} ${is} | ${su()?.sistem.ad} ${su() ? aktifBolge(su()!, p)?.kod ?? '-' : '-'}${p.hanIcinde ? ' yanaşık' : ''} | sv ${k().seviye} Kr ${Math.round(k().kredi)} Öz ${k().yakit.toFixed(0)} | can %${q ? (kalanOran(q) * 100).toFixed(0) : '-'} hız ${q ? Math.round(q.hiz) : '-'} | ${l.length} düşman ${q && y ? `${y.tur}@${Math.round(uz(y, q))}${y.uyuyor ? ' uyur' : ''}` : ''} | kesim ${k().istatistik.kesilen} düşme ${say.dusme}`);
}
let is = '';
function tik(): void {
    if (process.env.IZ && sn >= izT) izYaz();
    evrenAdim(e, dt); sn += dt; tikNo++;
    const s = su();
    if (s) { for (const o of s.olaylar) if (o[0] === 's') { mesajlar.push(o[1]); if (mesajlar.length > 12) mesajlar.shift(); } s.olaylar.length = 0; for (const b of s.bolgeler.values()) b.dunya.olaylar.length = 0; }
    const olu = !!g()?.olu;
    if (olu && !oluydu) say.dusme++;
    oluydu = olu;
    if (k().kapsul.length) kapsulSec();
}

/** Kapsülden: eksik türü, sonra silahı, sonra en yüksek rengi alır. */
function kapsulSec(): void {
    const once = new Set(k().parcalar.map(q => q.id));
    n({ t: 'kapsul', i: 0 });
    if (k().parcalar.every(q => once.has(q.id))) return;
    degisti = true;
}
let degisti = true;

// ---------------------------------------------------------------- dövüş
/** Peşimde ya da çok yakınımda olan en yakın düşman. */
function tehdit(menzil = 620): Dusman | null {
    const q = g(), d = w();
    if (!q || !d) return null;
    const l = d.dusmanlar.filter(x => !x.olu && !x.gemi && x.tur !== 'kristal' && !x.uyuyor && (x.ofke === 'b' ? uz(x, q) < 1_100 : x.saldirgan && uz(x, q) < Math.min(menzil, 420)));
    return l.sort((a, b) => uz(a, q) - uz(b, q))[0] ?? null;
}
function vur(d: Dusman): void {
    const q = g(), dun = w();
    if (!q || !dun || tikNo % 4) return;
    if ((beyin.donT -= 0.2) <= 0) { beyin.donT = 2 + zar() * 3; beyin.don = beyin.don === 1 ? -1 : 1; }
    // Avcı çağıran muhafızda önce sürü
    const suru = d.mh?.suru?.map(id => dun.dusmanlar.find(x => x.id === id && !x.olu)).find(x => x);
    if (['bekci', 'boss', 'elit'].includes((suru ?? d).tur)) { cember(suru ?? d, q, dun); return; }
    dovus(beyin, { g: q, w: dun, zar, niyet: n } as unknown as KaptanCevre, suru ?? d);
    if (q.gemiId === 1 && q.vCd <= 0 && kalanOran(q) < 0.6) n({ t: 'gemiV' });
}
/** Büyük düşmanın çevresinde döner; işaretli alana girmez, girdiyse en yakın çıkışa kaçar. */
function cember(d: Dusman, q: Gemi, dun: Dunya): void {
    const s = q.yapi.silahlar, ana = s.find(x => x.pid === q.yapi.cubuk[0]), R = Math.max(170, (ana?.menzil ?? 400) * 0.9) + d.yaricap * 0.5, u = uz(q, d) || 1, ex = (q.x - d.x) / u, ez = (q.z - d.z) / u;
    if (q.kilit !== d.id) n({ t: 'kilit', id: d.id });
    if (!q.saldiri) n({ t: 'saldir', ac: true });
    for (let i = 1; i < 5; i++) { const pid = q.yapi.cubuk[i], x = pid ? s.find(y => y.pid === pid) : undefined; if (x && (q.cd[x.pid] ?? 0) <= 0 && u <= x.menzil + d.yaricap) n({ t: 'beceri', i }); }
    const hiz = Math.max(150, q.yapi.hiz), aday = (a: number, r: number): Nokta => ({ x: d.x + (ex * Math.cos(a) + ez * Math.sin(a)) * r, z: d.z + (ez * Math.cos(a) - ex * Math.sin(a)) * r });
    let en: Nokta | null = null, puan = Infinity;
    // Önce dönüş yönünde, sonra geniş, dar ve ters: yolun yarısı da güvenli olmalı
    for (const [a, r] of [[0.75, R], [0.75, R * 1.35], [0.5, R * 0.6], [-0.75, R], [1.4, R], [0, R * 1.6], [-1.4, R], [0, R * 0.45], [Math.PI, R]] as const) {
        const y = aday(a * beyin.don, r), yari = { x: (q.x + y.x) / 2, z: (q.z + y.z) / 2 };
        const p1 = (tehlikede(dun, y, 45) ? 1_000 : 0) + (tehlikede(dun, yari, 25) ? 400 : 0) + (uz(q, y) < 110 ? 300 : uz(q, y) / hiz * 10) + Math.abs(r - R) * 0.05;
        if (p1 < puan) { puan = p1; en = y; }
    }
    if (en) n({ t: 'git', x: en.x, z: en.z });
    if (q.vCd <= 0 && !q.vAktif && ((q.gemiId === 1 && kalanOran(q) < 0.8) || (q.gemiId === 2 && tehlikede(dun, q)) || (q.gemiId === 4 && kalanOran(q) < 0.4 && tehlikede(dun, q)))) n({ t: 'gemiV' });
    else if (q.gemiId === 4 && q.vAktif && !tehlikede(dun, q)) n({ t: 'gemiV' });
}
function topla(): boolean {
    const q = g(), d = w();
    if (!q || !d) return false;
    const l = d.dusenler.filter(x => x.sahip === 'b').sort((a, b) => uz(a, q) - uz(b, q))[0];
    if (!l || uz(l, q) > 2_500) return false;
    if (tikNo % 20 === 0) n({ t: 'topla', id: l.id });
    degisti = true;
    return true;
}
/** Yerdeki Kredi ve madenin en yakını. */
function kirinti(): Nokta | null {
    const q = g(), d = w();
    return q && d ? [...d.krediler].sort((a, b) => uz(a, q) - uz(b, q)).find(x => uz(x, q) < 900) ?? null : null;
}

/** `bitti` olana ya da süre dolana dek yaşar: tehdit varsa dövüşür, yoksa toplar. Ölünce doğana dek bekler ve false döner. */
function yasa(sure: number, bitti: () => boolean, bosken?: () => void, savas = true): boolean {
    const son = sn + sure, d0 = say.dusme;
    while (sn < son) {
        if (say.dusme !== d0) { for (let i = 0; i < 20 * 90 && !canli(); i++) tik(); return false; }
        if (bitti()) return true;
        if (canli()) {
            const t = savas && !p.hanIcinde ? tehdit() : null;
            const q = g()!;
            if (!t && q.gemiId === 4 && q.vAktif && tikNo % 40 === 0) n({ t: 'gemiV' });   // çapa açıkken gemi kımıldamaz
            if (t) vur(t);
            else if (!(savas && topla())) bosken?.();
        }
        tik();
    }
    return bitti();
}

/** Sistemin içinde bir yere uçar. */
function uc(kod: string, yakin = 900): boolean {
    let son = -1e9;
    const yer = () => { const s = su(); return s ? pilotPoiListesi(s, p).find(q => q.kod === kod) : undefined; };
    if (!yer()) return false;
    return yasa(420, () => { const y = yer(), q = g(); return !y || (y.tur === 'han' && p.hanIcinde) || (!!q && uz(q, y) < yakin + (y.exR || 0)); }, () => {
        const y = yer(), q = g();
        if (!y || !q) return;
        if (uz(q, y) < 6_000 && q.hiz < 400) { if (tikNo % 8 === 0) n({ t: 'git', x: y.x, z: y.z }); return; }
        if (sn - son > 6 && !q.seyir) { son = sn; n({ t: 'gaz', hedef: kod, seyir: true }); }
    });
}
const ucNokta = (y: () => Nokta | null, yakin: number, sure = 120, savas = true): boolean => yasa(sure, () => { const q = g(), t = y(); return !!q && !!t && uz(q, t) < yakin && q.hiz < 400; }, () => { const t = y(); if (t && tikNo % 6 === 0) n({ t: 'git', x: t.x, z: t.z }); }, savas);

function yanas(): boolean {
    const s = su();
    if (!s || !acik(s.sistem)) return false;
    if (p.hanIcinde) return true;
    for (let i = 0; i < 6 && !p.hanIcinde; i++) {
        uc(s.kod, 300);
        yasa(60, () => p.hanIcinde, () => { const h = su()?.sys.hanPos; if (h && tikNo % 6 === 0) n({ t: 'git', x: h.x, z: h.z }); });
    }
    return p.hanIcinde;
}

// ---------------------------------------------------------------- istasyon
const depo = () => halkaOzellikleri(k().halkalar, k().takiliHalkalar);
function diz(): void {
    if (!degisti) return;
    degisti = false;
    const kopya: Kayit = JSON.parse(JSON.stringify(k())), hesap = (x: Kayit) => { const y = yapiHesapla(x.gemi, x.parcalar, x.izgara, acikKareler(x), x.cubuk); return Math.log(saniyelikHasar(y) + 1) + 0.7 * Math.log(y.maxCan + y.maxKalkan) + Math.min(0, y.hiz - 170) * 0.03; };
    let en = hesap(kopya), enk: Kayit | null = null;
    // En iyi parçalarla birkaç farklı sırada dizer, en güçlüsünü takar
    for (let i = 0; i < 24; i++) {
        const x: Kayit = JSON.parse(JSON.stringify(k()));
        const l = x.parcalar.filter(q => !TURLER[q.tur].lanetli).sort((a, b) => b.n - a.n || zar() - 0.5), al: string[] = [], tur = new Map<string, number>();
        for (const q of l) { const c = tur.get(q.tur) ?? 0, sinir = TURLER[q.tur].sinif === 'destek' ? 1 + (i % 2) : q.tur === 'motor' ? 2 + (i % 3) : TURLER[q.tur].sinif === 'silah' ? 1 : 6; if (c < sinir && (i < 2 || zar() < 0.86)) { al.push(q.id); tur.set(q.tur, c + 1); } }
        yenidenDiz(x, al);
        const y = hesap(x);
        if (y > en + 0.01) { en = y; enk = x; }
    }
    if (!enk) return;
    for (const z of [...k().izgara]) n({ t: 'kaldir', p: z.p });
    for (const z of enk.izgara) n({ t: 'yerlestir', p: z.p, x: z.x, y: z.y, r: z.r });
}
let halkaLazim = false;
function dukkan(): void {
    if (!p.hanIcinde) return;
    if (halkaLazim && !k().halkalar.some(h => h.tur === 'derin') && k().kredi < HALKALAR.derin.fiyat + 400) { diz(); return; }   // para Halkaya biriksin
    if (k().hikaye >= adimNo('yagma') && k().gemi === 1) { n({ t: 'hanedanSec', h: TARAF }); degisti = true; }
    n({ t: 'birlestirHepsi' });
    for (const b of BOLUM_SIRA) {
        if (k().bolumler.includes(b) || bolumEngeli(k(), b).startsWith('Önce')) continue;
        const t = BOLUMLER[b];
        // Kredisi yeten bölümün eksik madenini Borsa'dan alır
        if (k().kredi >= t.kredi * 1.25) for (const [m, a] of Object.entries(t.maden) as [typeof MADEN_TURLERI[number], number][]) if (k().maden[m] < a) n({ t: 'borsa', m, adet: a - k().maden[m] });
        n({ t: 'bolumYap', b });
        if (k().bolumler.includes(b)) degisti = true;
        break;
    }
    // Mavi ve mor üçlüler, sonra Laboratuvar'da Yakutla renk yükseltme: silahtan başlar, en düşük renkten
    for (const q of [...k().parcalar]) if (q.n >= 2 && q.n < 4 && k().parcalar.filter(x => x.tur === q.tur && x.n === q.n).length >= 3 && k().kredi > 4_000) { n({ t: 'birlestir', p: q.id }); degisti = true; }
    if (k().bolumler.length === 3) for (let i = 0; i < 6 && k().kredi > 5_000; i++) {
        const l = k().izgara.map(z => k().parcalar.find(q => q.id === z.p)!).filter(q => q.n < 4 && !TURLER[q.tur].lanetli).sort((a, c) => a.n - c.n || (TURLER[a.tur].sinif === 'silah' ? 0 : 1) - (TURLER[c.tur].sinif === 'silah' ? 0 : 1)), q = l[0];
        if (!q) break;
        const eksik = BEDEL.yukselt[q.n] - k().maden.yakut, once = q.n;
        if (eksik > 0) n({ t: 'borsa', m: 'yakut', adet: Math.min(eksik, Math.floor(e.piyasa.ist[su()!.kod]?.stok.yakut ?? 0) - 1) });
        n({ t: 'lab', is: 'yukselt', p: q.id });
        if (k().parcalar.find(x => x.id === q.id)!.n === once) break;
        degisti = true;
    }
    // Yol 100'lük depoya sığmıyorsa önce Halka
    if (halkaLazim && !k().halkalar.some(h => h.tur === 'derin') && k().kredi >= HALKALAR.derin.fiyat) n({ t: 'halkaTakas', tur: 'derin' });
    const siradaki = BOLUM_SIRA.find(b => !k().bolumler.includes(b)), ayir = siradaki ? BOLUMLER[siradaki].kredi : 0;
    if (p.tuccar) p.tuccar.forEach((t, i) => {
        // Kalkan, Zırh ve Motor üst üste sayılır: iyisinden birkaç tane alınır
        const kac = ({ kalkan: 6, zirh: 4, motor: 3 } as Record<string, number>)[t.tur] ?? 1, var_ = k().parcalar.filter(q => q.tur === t.tur && q.n >= t.n).length >= kac;
        if (!t.alindi && !var_ && !TURLER[t.tur].lanetli && k().kredi - t.fiyat > (k().bolumler.length ? ayir * 0.6 : ayir * 0.9)) { n({ t: 'al', i }); degisti = true; }
    });
    diz();
}

// ---------------------------------------------------------------- yolculuk
const bedelBellek = new Map<string, { bedel: number; yol: string[] } | null>();
function yol(a: Sistem, b: Sistem): { bedel: number; yol: string[] } | null {
    const menzil = depo().menzil, ad = `${a.kod}>${b.kod}>${menzil}`;
    if (!bedelBellek.has(ad)) {
        const r = rota(a, b, menzil);
        bedelBellek.set(ad, r ? { bedel: r.slice(1).reduce((t, s, i) => t + yakitBedeli(uzaklik(r[i], s)), 0), yol: r.slice(1).map(s => s.kod) } : null);
    }
    return bedelBellek.get(ad)!;
}
/** Çalışan ya da ışığını yaktığı istasyon. */
function acik(s: Sistem): boolean { return acikHan(s, isiklar(k())); }
/** İstasyondan istasyona, deposu yeten en ucuz yol; ilk durak. Yol yoksa null. */
function ilkDurak(hedef: Sistem, donus: boolean): string | null {
    const kap = depo().kap, bas = su()!.sistem, uzak = new Map<string, number>([[bas.kod, 0]]), once = new Map<string, string>(), kuyruk = [bas], bitti = new Set<string>();
    const geri = donus && !acik(hedef) ? Math.min(...HANLAR.filter(acik).map(h => (uzaklik(h, hedef) < 9_000 ? yol(hedef, h)?.bedel ?? 1e9 : 1e9))) : 0;
    while (kuyruk.length) {
        kuyruk.sort((a, b) => uzak.get(a.kod)! - uzak.get(b.kod)!);
        const s = kuyruk.shift()!;
        if (bitti.has(s.kod)) continue;
        bitti.add(s.kod);
        if (s.kod === hedef.kod) break;
        const elde = s === bas ? k().yakit : kap;
        for (const h of [...HANLAR.filter(acik), hedef]) {
            if (bitti.has(h.kod) || uzaklik(s, h) > 13_000) continue;
            const y = yol(s, h);
            if (!y || y.bedel + (h.kod === hedef.kod ? geri : 0) > elde) continue;
            const c = uzak.get(s.kod)! + y.bedel + 3;
            if (c < (uzak.get(h.kod) ?? Infinity)) { uzak.set(h.kod, c); once.set(h.kod, s.kod); kuyruk.push(h); }
        }
    }
    if (!once.has(hedef.kod)) return null;
    let x = hedef.kod;
    while (once.get(x) !== bas.kod) x = once.get(x)!;
    return x;
}
function sicra(kod: string): boolean {
    const s = su()!, y = yol(s.sistem, sistemBul(kod)!);
    if (!y || k().yakit < y.bedel) return false;
    yasa(90, () => !tehdit(), undefined);
    n({ t: 'sicra', kod, yol: y.yol });
    yasa(40, () => p.yolda > 0 || su()?.sistem.kod === kod, () => { if (!p.sicrama && tikNo % 40 === 0) n({ t: 'sicra', kod, yol: y.yol }); });
    for (let i = 0; i < 20 * 30 && p.yolda > 0; i++) tik();
    yasa(4, () => false);
    return su()?.sistem.kod === kod;
}
function sistemeGit(kod: string): boolean {
    for (let i = 0; i < 30; i++) {
        if (su()?.sistem.kod === kod) return true;
        if (!canli()) { yasa(100, canli); continue; }
        const h = sistemBul(kod)!, d = ilkDurak(h, true) ?? ilkDurak(h, false);
        if (d) { if (sicra(d) && d !== kod && yanas()) dukkan(); continue; }
        // Depo yetmez ama sefer kalkıyor (ışıkları yanan Eridu)
        if (acik(h) && k().istasyonlar?.[kod] && acik(su()!.sistem) && yanas() && k().kredi >= seferBedeli(su()!.sistem, h)) { n({ t: 'sefer', kod }); for (let j = 0; j < 20 * 30 && p.yolda > 0; j++) tik(); yasa(2, () => false); continue; }
        // Öz yetmiyor: buradaki istasyonda doldur, yoksa çekici çağır (son istasyonda uyanır)
        if (acik(su()!.sistem)) {
            const once = k().yakit;
            if (p.hanIcinde) { uc(pilotPoiListesi(su()!, p).find(q => q.tur === 'gezegen')?.kod ?? '', 3_000); }
            if (yanas()) dukkan();
            if (k().yakit <= once + 1) { if (k().yakit > depo().kap - 2) halkaLazim = true; if (++bosDepo > 40) return false; avlan(600); }
        } else { say.cekme++; n({ t: 'imha' }); yasa(100, canli); }
    }
    return su()?.sistem.kod === kod;
}
let bosDepo = 0;

// ---------------------------------------------------------------- güçlenme
/** Bulunduğu yıldızda gezegen gezegen avlanır, yakındaki karşılaşmalara girer. */
function avlan(sure: number): void {
    is = 'av';
    const son = sn + sure, d0 = say.dusme;
    say.av += sure;
    const s = su();
    if (!s) return;
    const yerler = pilotPoiListesi(s, p).filter(q => q.tur === 'gezegen' || q.tur === 'ay' || q.kod.endsWith('/han_av') || q.tur === 'kusak').sort(() => zar() - 0.5);
    for (const y of yerler) {
        if (sn > son || say.dusme !== d0) return;
        const obj = s.objektifler.find(o => o.durum === 'bekliyor' && !o.gizli && ['iz_surme', 'kule', 'arena', 'yarik'].includes(o.tur));
        if (obj && zar() < 0.6) karsilasma(obj.tur);
        if (sn > son || say.dusme !== d0) return;
        if (!uc(y.kod, y.tur === 'kusak' ? 700 : 1_500)) continue;
        if (y.tur === 'kusak') { kaz(120, 5); continue; }
        // Yakındaki grupları sırayla temizler; canı azalınca bırakır
        yasa(150, () => { const q = g(), dun = w(); return !q || !dun || kalanOran(q) < 0.3 || !dun.dusmanlar.some(d => !d.olu && !d.gemi && !d.uyuyor && d.tur !== 'boss' && d.tur !== 'kristal' && uz(d, q) < 3_200); }, () => {
            const q = g()!, kr = kirinti();
            if (kr) { if (tikNo % 6 === 0) n({ t: 'git', x: kr.x, z: kr.z }); return; }
            const d = w()!.dusmanlar.filter(x => !x.olu && !x.gemi && !x.uyuyor && x.tur !== 'boss' && x.tur !== 'kristal').sort((a, b) => uz(a, q) - uz(b, q))[0];
            if (d) vur(d);
        });
        const q = g();
        if (q && !q.olu && kalanOran(q) < 0.45 && acik(s.sistem)) { if (yanas()) dukkan(); }
    }
}
function kaz(sure: number, zincir: number): boolean {
    is = `kazı ${zincir}`;
    let en = 0;
    const bitti = yasa(sure, () => { const d = w()?.damarlar[0]; return !d || d.zincir >= zincir || d.sayilan >= zincir || d.kristal.every(x => !x); }, () => {
        const q = g()!, d = w()!, dm = d.damarlar[0], kr = kirinti();
        const l = dm.kristal.filter(x => x).map(id => d.dusmanlar.find(x => x.id === id)!).filter(x => x && !x.olu);
        const parlak = l.filter(x => (x as Dusman & { parlak?: number }).parlak).sort((a, b) => uz(a, q) - uz(b, q))[0];
        if (kalanOran(q) < 0.35 && tehdit()) { vur(tehdit()!); return; }
        const hedef = parlak ?? l.sort((a, b) => uz(a, q) - uz(b, q))[0];
        if (kr && !dm.zincir) { if (tikNo % 6 === 0) n({ t: 'git', x: kr.x, z: kr.z }); return; }
        en = Math.max(en, dm.zincir);
        if (hedef) vur(hedef);
    }, false);
    if (process.env.IZ) console.log(`  kazı: en uzun zincir ${en}/${zincir}, kalan ${w()?.damarlar[0]?.kristal.filter(x => x).length ?? '-'}, can %${g() ? (kalanOran(g()!) * 100).toFixed(0) : '-'}`);
    return bitti;
}
/** Bir karşılaşmayı bitirir; olduysa true. */
function karsilasma(tur: string): boolean {
    const s = su()!, o = s.objektifler.find(x => x.tur === tur && x.durum !== 'tamam' && x.durum !== 'basarisiz');
    if (!o) return false;
    is = tur;
    say.karsilasma++;
    if (!uc(o.id, tur === 'kruvazor' ? 900 : 300)) return false;
    const bitti = () => o.durum === 'tamam' || o.durum === 'basarisiz' || !su()?.objektifler.includes(o);
    if (tur === 'kervan' && o.durum === 'bekliyor') { ucNokta(() => o, 700); n({ t: 'objEtkilesim', objId: o.id, dugumId: 'koru' }); }
    yasa(tur === 'kervan' ? 150 : 260, bitti, () => {
        const q = g()!;
        if (o.durum === 'durak') { n({ t: 'arenaSec', objId: o.id, devam: kalanOran(q) > 0.75 && (o.turNo ?? 1) < 3 }); return; }
        if (tur === 'kruvazor') {
            if (o.sure > 0) { const u = uz(q, o) || 1; if (tikNo % 6 === 0) n({ t: 'git', x: o.x + (q.x - o.x) / u * 1_500, z: o.z + (q.z - o.z) / u * 1_500 }); return; }
            const d = o.dugumler.filter(x => x.aktif && (x.tur === 'jenerator' || x.tur === 'cekirdek')).sort((a, b) => (a.tur === 'jenerator' ? 0 : 1) - (b.tur === 'jenerator' ? 0 : 1) || uz(a, q) - uz(b, q))[0];
            if (d) { if (uz(d, q) > DUGUM_YAKIN * 0.7) { if (tikNo % 6 === 0) n({ t: 'git', x: d.x, z: d.z }); } else if (tikNo % 20 === 0) n({ t: 'objEtkilesim', objId: o.id, dugumId: d.id }); }
            return;
        }
        if (uz(q, o) > 180 && tikNo % 6 === 0) n({ t: 'git', x: o.x, z: o.z });
    });
    yasa(12, () => false);   // ganimeti toplar
    return o.durum === 'tamam';
}
/** Bir seviye atlayana dek (en çok 40 dakika) güçlenir. */
function guclen(): void {
    const s0 = k().seviye, son = sn + 2_400;
    while (k().seviye === s0 && sn < son) {
        if (!canli()) { yasa(100, canli); continue; }
        if (!acik(su()!.sistem)) sistemeGit(k().han);
        if (yanas()) dukkan();
        avlan(600);
    }
    if (canli() && acik(su()!.sistem) && yanas()) dukkan();
}

// ---------------------------------------------------------------- hikâye
const acilisYap: Record<string, () => void> = {
    uyanis: () => { const q = g(); if (q) n({ t: 'git', x: q.x + 600, z: q.z + 200 }); yasa(6, () => adimKod() !== 'uyanis'); },
    kamera: () => { yasa(3, () => false); n({ t: 'ders', ne: 'kamera' }); },
    ilk_temas: () => { yasa(60, () => adimKod() !== 'ilk_temas', () => { const q = g()!, d = w()?.dusmanlar.filter(x => !x.olu && x.tur === 'suru').sort((a, b) => uz(a, q) - uz(b, q))[0]; if (d && p.egitim?.durum === 'aktif') vur(d); }); },
    enkaz: () => { ucNokta(() => aktifBolge(su()!, p)?.sahne?.dekor[0] ?? null, 200); yasa(6, () => adimKod() !== 'enkaz'); },
    izgara: () => {
        yasa(6, () => p.egitim?.durum === 'aktif');
        const bul = (t: string, nn = 0) => k().parcalar.find(q => q.tur === t && q.n >= nn && !k().izgara.some(z => z.p === q.id));
        const kal = bul('kalkan'), mot = bul('motor', 1), cok = bul('coklu');
        if (kal) n({ t: 'yerlestir', p: kal.id, x: 6, y: 2, r: 1 });
        if (mot) { const eski = k().izgara.find(z => z.x === 3 && z.y === 5); if (eski) n({ t: 'kaldir', p: eski.p }); n({ t: 'yerlestir', p: mot.id, x: 3, y: 5, r: 0 }); }
        if (cok) n({ t: 'yerlestir', p: cok.id, x: 5, y: 1, r: 0 });
        yasa(1, () => false); n({ t: 'ders', ne: 'gemiKapat' }); yasa(2, () => adimKod() !== 'izgara');
    },
    taktik: () => { yasa(120, () => adimKod() !== 'taktik'); },
    hiz_bari: () => {
        yasa(6, () => p.egitim?.durum === 'aktif');
        const q = g()!; n({ t: 'git', x: q.x + 3_000, z: q.z + 2_000 }); yasa(2, () => false);
        n({ t: 'gaz', itki: true }); yasa(25, () => (g()?.hiz ?? 0) > 10_500); n({ t: 'gaz', itki: false }); yasa(12, () => adimKod() !== 'hiz_bari');
    },
    harita: () => { yasa(5, () => p.egitim?.durum === 'aktif'); uc(`${su()!.kod.split('@')[0]}/kusak`, 1_200); yasa(8, () => adimKod() !== 'harita'); },
    damar: () => { yasa(6, () => p.egitim?.durum === 'aktif'); kaz(120, 3); yasa(3, () => adimKod() !== 'damar'); },
    cekirdek: () => { yasa(6, () => p.egitim?.durum === 'aktif'); uc(`${su()!.kod.split('@')[0]}/cekirdek`, 1_300); yasa(8, () => adimKod() !== 'cekirdek'); },
    bekci: () => { diz(); yasa(200, () => adimKod() !== 'bekci', () => { const d = w()?.dusmanlar.find(x => x.tur === 'bekci' && !x.olu); if (d) vur(d); }); },
    ikinci_silah: () => {
        yasa(4, () => p.egitim?.durum === 'aktif');
        const y = k().parcalar.find(q => q.tur === 'yildirim');
        // Ekranda parlayan şekil: 3,2 3,3 4,3 4,4
        if (y && !k().izgara.some(z => z.p === y.id)) for (let r = 0; r < 4; r++) for (let i = 0; i < 100; i++) { const z = { p: y.id, x: i % 10, y: Math.floor(i / 10), r }; if (yerlesimHucreleri(y, z).map(String).sort().join(';') === '3,2;3,3;4,3;4,4') n({ t: 'yerlestir', ...z }); }
        yasa(40, () => adimKod() !== 'ikinci_silah', () => { const q = g()!, d = w()?.dusmanlar.filter(x => !x.olu && x.tur !== 'kristal').sort((a, b) => uz(a, q) - uz(b, q))[0]; if (d) vur(d); });
    },
    sicrama: () => { yasa(5, () => p.egitim?.durum === 'aktif'); n({ t: 'sicra', kod: HANLAR[0].kod }); yasa(30, () => adimKod() !== 'sicrama'); for (let i = 0; i < 400 && p.yolda > 0; i++) tik(); },
    isik: () => { yanas(); },
};

/** Hikâye adımını bir kez dener. */
function dene(): void {
    is = adimKod();
    const a = adimBak(k()), kod = a.kod, sis = a.yer.split('/')[0], gecti = () => adimKod() !== kod;
    if (acilisYap[kod]) { acilisYap[kod](); return; }
    if (a.t === 'son') return;
    if (process.env.IZ && a.t === 'yak') { const h = [...HANLAR].slice(18).find(q => !isiklar(k()).includes(q.kod))!, r = yol(su()!.sistem, h), y = p.yapi; console.log(`  IŞIK ${isiklar(k()).length}/3 → ${h.ad} yer ${tehlikeSeviyesi(h.tehlike)} | yol ${r?.bedel.toFixed(0)}/${depo().kap} Öz | sv ${k().seviye} can ${y.maxCan} kalkan ${y.maxKalkan} hız ${y.hiz} hasar/sn ${Math.round(saniyelikHasar(y))} | ${k().izgara.map(z => { const x = k().parcalar.find(o => o.id === z.p)!; return x.tur + x.n; }).join(' ')}`); }
    if (a.t === 'yak') { const h = [...HANLAR].slice(18).find(q => !isiklar(k()).includes(q.kod))!; if (sistemeGit(h.kod)) { uc(h.kod, 700); let kacar = false; yasa(500, () => gecti() || isiklar(k()).includes(h.kod), () => {
        const q = g()!, m = su()!.sys.hanPos!, ic = aktifBolge(su()!, p)?.kod === h.kod, u = uz(q, m) || 1;
        // Canı azalınca bölgenin dışına çekilir, kalkan dolunca döner
        kacar = kacar ? kalanOran(q) < 0.95 : kalanOran(q) < 0.4;
        if (kacar) { if (tikNo % 6 === 0) n({ t: 'git', x: m.x + (q.x - m.x) / u * 6_500, z: m.z + (q.z - m.z) / u * 6_500 }); return; }
        const d = ic ? w()?.dusmanlar.filter(x => !x.olu && !x.gemi && x.tur !== 'kristal').sort((x, y) => (x.tur === 'boss' ? 0 : 1) - (y.tur === 'boss' ? 0 : 1) || uz(x, q) - uz(y, q))[0] : undefined;   // sürü yenilenir: doğrudan muhafıza
        if (d && uz(d, q) < 3_000) vur(d); else if (tikNo % 6 === 0) n({ t: 'git', x: m.x, z: m.z });
    }, false); yasa(15, () => false); } return; }
    if (!sistemeGit(sis)) return;
    if (a.t === 'yanas' || (a.t === 'sec' && !a.yer.includes('/'))) { if (yanas()) { if (a.t === 'sec') n({ t: 'sec', kod: kod === 'taraf' ? TARAF : a.secenek![0].kod }); dukkan(); } return; }
    if (a.t === 'obj') { if (a.zincir) { const b = pilotPoiListesi(su()!, p).filter(q => q.tur === 'kusak'); if (b[0] && uc(b[0].kod, 700)) kaz(240, a.zincir); } else karsilasma(a.obj!); yasa(3, gecti); return; }
    if (!uc(a.yer, 1_100)) return;
    const sahne = () => aktifBolge(su()!, p)?.sahne, merkez = () => { const y = su() && pilotPoiListesi(su()!, p).find(q => q.kod === a.yer); return y ?? null; };
    if (a.t === 'sec') { ucNokta(merkez, 500); n({ t: 'sec', kod: a.secenek![0].kod }); tik(); for (let i = 0; i < 400 && p.yolda > 0; i++) tik(); return; }
    if (a.t === 'yaklas') { ucNokta(() => sahne()?.dekor[0] ?? null, 300); yasa(3, gecti); return; }
    if (a.t === 'dayan') { yasa(200, gecti, () => { const m = merkez(); if (m && uz(g()!, m) > 500 && tikNo % 6 === 0) n({ t: 'git', x: m.x, z: m.z }); }); return; }
    if (a.t === 'topla') { yasa(300, gecti, () => { const q = g()!, d = sahne()?.dekor.filter(x => x.tur === 'sonda' && !x.isik).sort((x, y) => uz(x, q) - uz(y, q))[0]; if (d && uz(d, q) > 120 && tikNo % 6 === 0) n({ t: 'git', x: d.x, z: d.z }); }); return; }
    if (a.t === 'kac') { yasa(60, gecti, () => { const q = g()!, m = merkez(); if (!m || tikNo % 6) return; const u = uz(q, m) || 1; n({ t: 'git', x: m.x + (q.x - m.x) / u * 5_000, z: m.z + (q.z - m.z) / u * 5_000 }); }, false); for (let i = 0; i < 400 && p.yolda > 0; i++) tik(); return; }
    // yen: ölü gemiler okunur ya da sızıntıları kapatılır, sonra muhafız
    yasa(420, gecti, () => {
        const q = g()!, dun = w(), s = sahne(), b = dun?.dusmanlar.find(x => x.tur === 'boss' && !x.olu);
        if (b && !b.uyuyor) { vur(b); return; }
        const gemi = s?.dekor.filter(x => x.tur === 'kervan' && !x.isik).slice(0, kod === 'iz' && s.dekor.filter(x => x.tur === 'kervan' && !x.isik).length > 1 ? 1 : undefined).sort((x, y) => uz(x, q) - uz(y, q))[0];
        const git = ['yagma', 'iz'].includes(kod) && gemi ? gemi : b;
        if (git && uz(git, q) > 150 && tikNo % 6 === 0) n({ t: 'git', x: git.x, z: git.z });
    });
}
void YER_ISI; void komsular;

const saat = (s: number) => (s >= 3_600 ? `${Math.floor(s / 3_600)}sa${String(Math.floor(s % 3_600 / 60)).padStart(2, '0')}` : `${(s / 60).toFixed(1)}dk`);
console.log(`${'adım'.padEnd(13)} ${'süre'.padStart(8)} ${'toplam'.padStart(8)}  sv  yer  düşme  çekme   Kredi  parça  bölüm`);
let bas = sn, basAdim = k().hikaye, deneme = 0, dusme0 = 0, cekme0 = 0;
const perde: Record<number, number> = {}, t0 = Date.now();
while (adimKod() !== SON && adimKod() !== 'son') {
    const once = k().hikaye, d0 = say.dusme;
    dene();
    if (!canli()) yasa(100, canli);
    // Labarna'ya yenildi, Kapı'ya döndü: birikeni Hatra'da parçaya çevirir, sonra avlanır
    if (k().hikaye < once) {
        deneme++;
        if (k().kredi > 7_000 && yanas()) { n({ t: 'sefer', kod: 'Hatun Han' }); for (let j = 0; j < 20 * 30 && p.yolda > 0; j++) tik(); yasa(2, () => false); dukkan(); }
        guclen();
        continue;
    }
    if (k().hikaye !== once) {
        const a = ADIMLAR[basAdim], yerSv = a.yer ? tehlikeSeviyesi(sistemBul(a.yer.split('/')[0])?.tehlike ?? 0) : 1;
        perde[a.perde] = (perde[a.perde] ?? 0) + sn - bas;
        console.log(`${a.kod.padEnd(13)} ${saat(sn - bas).padStart(8)} ${saat(sn).padStart(8)}  ${String(k().seviye).padStart(2)}  ${String(yerSv).padStart(3)}  ${String(say.dusme - dusme0).padStart(5)}  ${String(say.cekme - cekme0).padStart(5)}  ${String(Math.round(k().kredi)).padStart(6)}  ${String(k().parcalar.length).padStart(5)}  ${k().bolumler.length}`);
        bosDepo = 0; bas = sn; basAdim = k().hikaye; deneme = 0; dusme0 = say.dusme; cekme0 = say.cekme;
        continue;
    }
    deneme++;
    if (say.dusme !== d0 || deneme % 3 === 0) { if (k().hikaye > adimNo('isik')) guclen(); }
    if (sn - bas > TAKILMA) { console.log(`TAKILDI: ${adimKod()} · ${saat(sn - bas)} · ${deneme} deneme · sistem ${su()?.kod} · yakıt ${k().yakit.toFixed(0)}/${depo().kap} · seviye ${k().seviye} · Kredi ${Math.round(k().kredi)} · düşme ${say.dusme - dusme0}\n  ${mesajlar.slice(-6).join('\n  ')}`); break; }
}
console.log(`\nperdeler: ${Object.entries(perde).map(([q, s]) => `${q}: ${saat(s)}`).join('  ')} | toplam ${saat(sn)}, ${say.dusme} düşme, ${say.cekme} çekme, ${say.karsilasma} karşılaşma, ${k().istatistik.kesilen} kesim (${((Date.now() - t0) / 1000).toFixed(0)} sn'de)`);
if (process.env.BAK) { const q = k(), y = p.yapi; console.log('dizilim', q.izgara.map(z => { const x = q.parcalar.find(o => o.id === z.p)!; return x.tur + x.n; }).join(' '), '| can', y.maxCan, 'kalkan', y.maxKalkan, 'hız', y.hiz, 'hasar/sn', Math.round(saniyelikHasar(y)), 'menzil', y.silahlar.map(s => s.menzil).join('/')); }
