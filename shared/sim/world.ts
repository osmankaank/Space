// Faz 0 dünyası: kur, niyet uygula, 20 Hz ilerlet.
// Sunucu otoritesi burada koşar; istemci aynı kodu okuyup çizer (GDD §16.5).

import { B, at } from './balance';
import * as vec from './vec';
import type { Fighter, Intent, Phase, SozlesmeTur, StarType, World } from './types';
import { makePosts, stepCargoBay, stepMothership } from './mothership';
import { launchPos, makeFighter, stepFighters } from './fighter';
import { stepSalvage, toggleSalvage } from './salvage';
import { checkBreaches, interact, pipSigdir, queueRefine, shiftPower, stepBreaches, stepRefinery } from './posts';
import { emptyHold, type Kaynak } from './archetypes';
import { generateSystem, stepOrbits } from './system';
import { blockers, clampDest } from './collision';
import { frontAt, stepCollapse } from './collapse';
import { stepGate } from './gate';
import { fireRocket, stepCombat, turretFire } from './combat';
import { stepDrones } from './drones';
import { makeRival, stepRival } from './rival';
import { ETKISIZ, MODULLER, YARALAR, kayitDuzelt, modulEtkileri, modulSok, modulTak,
    modulUret, odulCarpani, seferiKapat, yaraOnar, yeniKayit, zorlukCarpani,
    type KovanKaydi, type YaraTur } from './meta';
import { formasyonDegistir, kargoKapasitesi, konfigDegistir, statYenile } from './fighter';
import { DEGISTIRICILER, DEGISTIRICI_SIRA, SOZLESMELER, degistiriciSec, etkin, kartlariSec, kayaUret,
    seferSuresi, sozlesmeDurumu, stepSefer } from './sefer';

/**
 * Yeni sefer dünyası HANGAR fazında doğar (§5: kalkış): mürettebat Kovan'ı
 * tamir eder, modül takar, sonra SEFERE ÇIK der. `meta` Kovan'ın kalıcı kaydı.
 */
export function createWorld(
    seed = (Math.random() * 0xffffffff) >>> 0,
    zorlaYildiz?: StarType,
    meta: KovanKaydi = kayitDuzelt(null),
): World {
    const sys = generateSystem(seed, zorlaYildiz);
    const { star, planets, beds, gateOrbit } = sys;

    const w: World = {
        t: 0,
        seed,
        phase: 'hangar',
        star,
        planets,
        ship: {
            pos: { x: 0, z: 8000 },
            heading: Math.PI, // merkeze bakıyor
            hull: B.KOVAN_GOVDE,
            maxHull: B.KOVAN_GOVDE,
            dest: null,
            posts: makePosts(),
            hold: emptyHold(),
            thrust: 1,
            turnDir: 0,
            power: { motor: 3, kalkan: 3, silah: 2, kapi: 2 },
            bonusPip: 0,
            breaches: [],
            breachSeq: 0,
            queue: [],
            gateBonus: 0,
            mod: modulEtkileri(meta),
            enkaz: -1,
        },
        fighters: {},
        beds,
        containers: [],
        shots: [],
        hits: [],
        drones: [],
        rival: null,
        collapse: { ...frontAt(0), warning: -1 },
        gate: { orbit: gateOrbit, pos: { x: 0, z: 0 }, radius: B.KAPI_YARICAPI, charge: 0, open: false },
        extracted: emptyHold(),
        meta,
        sonuc: null,
        degistirici: degistiriciSec(seed),
        kayalar: [],
        sozlesme: { kartlar: kartlariSec(seed, beds), secili: null },
        rakipSonu: null,
        derinlik: meta.derinlik,
        zorluk: 1,
        odul: 1,
        log: [{
            t: 0,
            msg: `${star.ad} sistemi. ${planets.length} gezegen, ${beds.length} yatak: `
                + `${beds.map(b => b.name).join(', ')}.`,
        }],
        nextId: 1,
        debug: { kovan: 1, olumsuz: false },
    };

    // Yörüngeleri t=0'a yerleştir, sonra Kovan'ı sistemin dışına koy.
    stepOrbits(w, 0);
    w.kayalar = kayaUret(w);

    // Kovan sistemin kenarında başlar. İki koşul: hiçbir yatağın dibinde
    // olmayacak ama en yakın yatağa da mümkün olduğunca yakın olacak — yoksa
    // sefer 40 saniye boş uçuşla başlıyor. (Gezegenler gök katmanında, engel
    // değil.)
    const r = B.SISTEM_YARICAPI * 0.86;
    const TEMIZ = 1400;
    let enIyi = 0, enIyiSkor = Infinity;
    for (let i = 0; i < 72; i++) {
        const aci = (i / 72) * Math.PI * 2;
        const p = { x: Math.sin(aci) * r, z: Math.cos(aci) * r };
        let enYakinGovde = Infinity, enYakinYatak = Infinity;
        for (const b of w.beds) {
            const d = vec.dist(p, b.pos);
            enYakinGovde = Math.min(enYakinGovde, d);
            enYakinYatak = Math.min(enYakinYatak, d);
        }
        if (enYakinGovde < TEMIZ) continue;
        if (enYakinYatak < enIyiSkor) { enIyiSkor = enYakinYatak; enIyi = aci; }
    }
    w.ship.pos = { x: Math.sin(enIyi) * r, z: Math.cos(enIyi) * r };
    w.ship.heading = enIyi + Math.PI;   // merkeze bakıyor

    // Rakip mürettebat (§10): Faz 1'de tek — Kancalar.
    w.rival = makeRival(w);
    return w;
}

export function addFighter(w: World, id: string, name: string) {
    const f = makeFighter(id, name, launchPos(w));
    f.heading = w.ship.heading;
    statYenile(w, f);
    w.fighters[id] = f;
    return f;
}

export function removeFighter(w: World, id: string): void {
    const f = w.fighters[id];
    if (!f) return;
    const p = w.ship.posts.find(p => p.id === f.post);
    if (p) p.crew = null;
    delete w.fighters[id];
}

export function applyIntent(w: World, id: string, i: Intent): void {
    const f = w.fighters[id];
    if (!f) return;
    if (i.k === 'hangar') { if (w.phase === 'hangar') hangarIslemi(w, i); return; }
    if (i.k === 'god') { tanriIslemi(w, f, i); return; }
    if (w.phase !== 'running') return;

    switch (i.k) {
        case 'konfig':
            konfigDegistir(w, f);
            break;
        case 'formasyon':
            formasyonDegistir(w, f, i.ad);
            break;
        case 'move': {
            // Dümendeyken tıklaman Kovan'ı sürer (§6.1).
            if (f.post === 'helm') {
                w.ship.dest = keepOut(w, { x: i.x, z: i.z }, 'ship');
            } else if (!f.post && !f.dead) {
                f.dest = keepOut(w, { x: i.x, z: i.z });
                f.salvaging = null;
                f.salvageT = 0;
            }
            break;
        }
        case 'dock':
            // E tek tuş: kenetlen / ayrıl / yarık onar (§6.1).
            interact(w, id);
            break;
        case 'power': {
            // Yalnızca reaktör postundan kaydırılır.
            const p = w.ship.posts.find(x => x.id === f.post);
            if (!p || p.kind !== 'reactor') break;
            shiftPower(w.ship, i.alan, i.delta);
            break;
        }
        case 'refine': {
            const p = w.ship.posts.find(x => x.id === f.post);
            if (!p || p.kind !== 'refinery') break;
            queueRefine(w, i.kind);
            break;
        }
        case 'automat': {
            const p = w.ship.posts.find(x => x.id === i.post);
            if (!p || p.crew || p.kirik) break;
            if (p.bot) { p.bot = false; break; }
            // §12.1: aynı anda en fazla `6 − oyuncu_sayısı` otomat. Yalnız
            // mürettebat sayılır — Kancalar avcıları da sayılınca tek başına
            // oynayan 5 yerine 2 Otomat alabiliyordu.
            const otomat = w.ship.posts.filter(x => x.bot).length;
            const oyuncu = Object.values(w.fighters).filter(x => x.faction === 'crew').length;
            if (otomat >= Math.max(0, B.OTOMAT_TAVAN - oyuncu)) break;
            p.bot = true;
            break;
        }
        case 'salvage':
            toggleSalvage(w, f);
            break;
        case 'debug': {
            // Test aracı YALNIZCA seni etkiler: kendi avcın ve kendi Kovan'ın.
            // Rakibin avcıları ve Kovan'ı normal hızda kalır.
            const once = `${f.debug.hiz}|${w.debug.kovan}|${w.debug.olumsuz}`;
            if (i.avci !== undefined) f.debug.hiz = Math.max(0.25, Math.min(12, i.avci));
            if (i.kovan !== undefined) w.debug.kovan = Math.max(0.25, Math.min(12, i.kovan));
            if (i.olumsuz !== undefined) {
                f.debug.olumsuz = i.olumsuz;
                w.debug.olumsuz = i.olumsuz;
            }
            // Aynı ayarı tekrar basmak anons kanalını doldurmasın.
            if (once === `${f.debug.hiz}|${w.debug.kovan}|${w.debug.olumsuz}`) break;
            w.log.push({
                t: w.t,
                msg: `TEST — avcı ×${f.debug.hiz}, Kovan ×${w.debug.kovan}`
                    + (w.debug.olumsuz ? ', ÖLÜMSÜZ' : ''),
            });
            break;
        }
        case 'fire': {
            if (!f.post) break;
            turretFire(w, w.ship, f.post, { x: i.x, z: i.z }, 'crew');
            break;
        }
        case 'attack':
            // Boşluk saldırıyı AÇAR (DarkOrbit / önceki oyun): bir kez açılınca
            // hareket tıklamaları kesmez. Yalnızca Ctrl+Sol tık (kilidi bırak)
            // ya da hedefin ölümü kapatır. Hedef yoksa açılmaz (§7).
            f.firing = i.on ?? true;
            if (!f.target) f.firing = false;
            break;
        case 'rocket':
            fireRocket(w, f);
            break;
        case 'lock': {
            // Sol tık: hedef SEÇER, ateş ETMEZ (§7 / DarkOrbit ayrımı).
            if (!i.id) { f.target = null; f.firing = false; break; }
            const h = w.fighters[i.id];
            if (i.id === 'rivalship' && w.rival) f.target = i.id;
            else if (h && !h.dead && h.faction !== f.faction) f.target = i.id;
            else if (w.drones.some(d => d.id === i.id)) f.target = i.id;
            if (!f.target) f.firing = false;
            break;
        }
        case 'ammo':
            // x1 sonsuz, x2-x4 hasar çarpanı (§7). Faz 1'de stok yok.
            f.ammo = Math.max(1, Math.min(4, Math.round(i.n)));
            break;
    }
}

export function step(w: World, dt: number): void {
    if (w.phase !== 'running') return;

    w.t += dt;
    // Vuruşlar yalnızca bu tick'te geçerli — istemci her snapshot'ta okuyup
    // hasar sayısı ve kıvılcım basar.
    w.hits.length = 0;

    // Gövdeler önce yerine otursun: çarpışma ve yağma taze konumu görsün.
    stepOrbits(w, w.t);

    // Aynı fizik iki Kovan'ı da sürer — rakip oyuncu kurallarıyla oynar (§10).
    stepMothership(w, w.ship, dt);
    if (w.rival) stepMothership(w, w.rival.ship, dt);

    stepFighters(w, dt);
    stepSalvage(w, dt);
    stepCargoBay(w);
    stepRefinery(w, dt);
    stepBreaches(w, dt);
    checkBreaches(w);
    stepCollapse(w, dt);
    stepGate(w, dt);
    stepSefer(w, dt);

    // Önce rakip karar verir, sonra dronlar, en son mermiler işler.
    stepRival(w, dt);
    stepDrones(w, dt);
    stepCombat(w, dt);

    if (w.phase === 'running') {
        stepEnkaz(w, dt);
        if (w.phase === 'running' && w.t >= seferSuresi(w)) {
            w.phase = 'lost';
            w.log.push({ t: w.t, msg: 'Çöküş merkeze vardı. Kaçamadık.' });
        }
    }

    sonucYaz(w);
    if (w.log.length > 8) w.log.splice(0, w.log.length - 8);
}

/** Sefer bitti: kalıcı kayda işle (kargo, Derinlik, yaralar — §11). Bir kez. */
function sonucYaz(w: World): void {
    // stepGate fazı başka fonksiyonda değiştirir; TS daraltması bunu görmez.
    const faz = w.phase as Phase;
    if (faz === 'running' || faz === 'hangar' || w.sonuc) return;
    const kacti = faz === 'escaped';
    const s = sozlesmeDurumu(w);
    w.sonuc = seferiKapat(w.meta, kacti, w.extracted,
        w.ship.hull / w.ship.maxHull, w.ship.enkaz >= 0, w.seed, {
            // İlk çıkan (§5.1): rakip bizden önce sıçramadıysa.
            oncelik: kacti && w.rakipSonu !== 'kacti',
            sozlesme: s && { tur: s.tur, tamam: kacti && s.durum === 'tamam', bonus: SOZLESMELER[s.tur].bonus },
        });
}

/**
 * Katı bir cismin içine tıklarsan hedef yüzeye taşınır. Bu olmadan gemi
 * sürekli gövdeye bastırır; Kovan'da gaz kesilip durur, avcı da kenarda
 * titrer — asıl sinir bozucu şey bu.
 */
export function keepOut(w: World, to: vec.V2, kendisi?: string): vec.V2 {
    // Kovan için TÜM gövde boyu hesaba katılır; yoksa hedef gövdenin içinde
    // kalıyor ve gemi sürekli engele bastırıp gaz kesiyor.
    const r = kendisi === 'ship' || kendisi === 'rivalship'
        ? B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP + B.KOVAN_BOYU * B.KOVAN_KAPSUL_UZUNLUK
        : B.AVCI_YARICAP;
    return clampDest(to, blockers(w, kendisi), r);
}

/** Sefer geri sayımı (saniye). */
export const timeLeft = (w: World) => Math.max(0, seferSuresi(w) - w.t);
/** Kapı uyanışına kalan saniye; açıldıysa 0. */
export const gateEta = (w: World) => Math.max(0, at(B.KAPI_ACILIS, seferSuresi(w)) - w.t);

// ---------------------------------------------------------------- Faz 2: meta

/** Hangar niyetleri: kalıcı kayıt değişir, sunucu dosyaya yazar. */
function hangarIslemi(w: World, i: Extract<Intent, { k: 'hangar' }>): void {
    switch (i.islem) {
        case 'onar': yaraOnar(w.meta, i.i); break;
        case 'uret': modulUret(w.meta, i.id); break;
        case 'tak': modulTak(w.meta, i.id); break;
        case 'sok': modulSok(w.meta, i.id); break;
        case 'sozlesme': {
            // Yalnızca sunulan kartlardan biri; aynı karta tekrar basmak bırakır.
            const s = w.sozlesme;
            const id = i.id as SozlesmeTur;
            if (s.kartlar.includes(id)) s.secili = s.secili === id ? null : id;
            return;
        }
        case 'sefer': seferBaslat(w); return;
    }
    // Hangardaki Kovan da güncel kayda göre görünsün (gövde, pip).
    w.ship.mod = modulEtkileri(w.meta);
}

/**
 * GOD MODE: test paneli. Kayıt işlemleri her fazda, sefer işlemleri yalnızca
 * sefer sırasında. Sunucu kaydı değişince dosyaya yazar.
 * shortcut: her istemciye açık (kayıt sıfırlama dahil) — yerel test için;
 * sunucu herkese açılmadan önce bir sunucu bayrağıyla kapat.
 */
function tanriIslemi(w: World, f: Fighter, i: Extract<Intent, { k: 'god' }>): void {
    const m = w.meta;
    // Ağdan gelen sayı: bozuk değer kaydı (string birleştirme, NaN) bozmasın.
    const n = typeof i.n === 'number' && Number.isFinite(i.n) ? Math.max(-1e5, Math.min(1e5, i.n)) : 0;
    switch (i.islem) {
        case 'sifirla': w.meta = yeniKayit(); break;
        case 'kaynak': for (const r of Object.keys(m.kaynak) as Kaynak[]) m.kaynak[r] = Math.max(0, m.kaynak[r] + n); break;
        case 'derinlik': m.derinlik = Math.max(1, Math.min(B.DERINLIK_MAKS, Math.round(n))); break;
        case 'moduller': m.depo.push(...MODULLER.map(x => x.id)); break;
        case 'yaraEkle': {
            const y = (Object.keys(YARALAR) as YaraTur[]).find(t => !m.yaralar.includes(t));
            if (y && m.yaralar.length < B.YARA_MAKS) m.yaralar.push(y);
            break;
        }
        case 'yaraSil': m.yaralar = []; m.izler = 0; break;
        case 'degistirici': {
            // Değiştirici sistemin parçası: yalnızca kalkıştan önce değişir.
            const d = DEGISTIRICI_SIRA[Math.round(n)];
            if (w.phase !== 'hangar' || !d) return;
            w.degistirici = etkin(w, d) ? w.degistirici.filter(x => x !== d) : [...w.degistirici, d];
            w.kayalar = kayaUret(w);
            break;
        }
        default: {
            if (w.phase !== 'running') return;
            const s = w.ship;
            switch (i.islem) {
                case 'zaman': w.t = Math.min(seferSuresi(w) - 5, w.t + n); break;
                case 'kapi': w.t = Math.max(w.t, at(B.KAPI_ACILIS, seferSuresi(w))); break;
                case 'sicra': w.phase = 'escaped'; w.extracted = { ...s.hold }; break;
                case 'kaybet': w.phase = 'lost'; break;
                case 'enkaz': s.hull = 0; break;
                case 'onar':
                    s.hull = s.maxHull; s.breaches = []; s.enkaz = -1;
                    f.hull = f.maxHull; f.shield = f.maxShield;
                    break;
                case 'ambar': for (const r of Object.keys(s.hold) as Kaynak[]) s.hold[r] = Math.max(0, s.hold[r] + n); break;
                case 'kargo': f.cargoType ??= 'alasim'; f.cargo = kargoKapasitesi(w, f); break;
                case 'dronlar': w.drones = []; break;
                case 'rakip': if (w.rival) w.rival.ship.hull = 0; break;
                case 'sarj': f.fireCd = f.rocketCd = f.konfigT = f.formasyonCd = 0; break;
            }
            sonucYaz(w);
        }
    }
    if (w.phase === 'hangar') w.ship.mod = modulEtkileri(w.meta);
    w.log.push({ t: w.t, msg: `GOD — ${String(i.islem).replace(/[^a-zA-Z]/g, '').slice(0, 12)} ${n || ''}` });
}

/**
 * SEFERE ÇIK: yakıt ödenir, kalıcı modül ve yaralar Kovan'a uygulanır,
 * sistem Derinlik ve kalabalığa göre ölçeklenir (§11.2, §11.3, §12.2).
 * Yakıt yetmezse sefer yine başlar ama bir kademe sığ — kimse oyundan
 * atılmaz, sadece daha az kazanır.
 */
export function seferBaslat(w: World): void {
    if (w.phase !== 'hangar') return;
    const m = w.meta;
    const oyuncu = Math.max(1, Object.values(w.fighters).filter(f => f.faction === 'crew').length);

    const yakitVar = m.kaynak.yakit >= B.YAKIT_BEDELI;
    m.kaynak.yakit = Math.max(0, m.kaynak.yakit - B.YAKIT_BEDELI);
    w.derinlik = yakitVar ? m.derinlik : Math.max(1, m.derinlik - 1);
    w.zorluk = zorlukCarpani(oyuncu, w.derinlik);
    w.odul = odulCarpani(oyuncu, w.derinlik);

    const ship = w.ship;
    ship.mod = modulEtkileri(m);
    ship.maxHull = B.KOVAN_GOVDE * ship.mod.govde;
    ship.hull = ship.maxHull;
    ship.enkaz = -1;
    pipSigdir(ship);
    const iskele = ship.posts.find(p => p.id === 'turret_p');
    if (iskele) iskele.kirik = ship.mod.kirikTaret;

    // Sıcak Çekirdek (§13.2): yataklar %40 zengin.
    const zengin = etkin(w, 'sicakCekirdek') ? B.SICAK_ZENGINLIK : 1;
    for (const b of w.beds) {
        b.total = b.remaining = Math.max(1, Math.round(b.total * w.odul * zengin));
    }
    if (w.rival) {
        w.rival.ship.maxHull = w.rival.ship.hull = B.KOVAN_GOVDE * w.zorluk;
    }
    for (const f of Object.values(w.fighters)) statYenile(w, f);

    w.phase = 'running';
    w.log.push({
        t: 0,
        msg: `Sefer başladı — Derinlik ${w.derinlik}${yakitVar ? '' : ' (yakıt yetmedi, sığ sefer)'}.`,
    });
    if (w.degistirici.length) {
        w.log.push({ t: 0, msg: `Sistem: ${w.degistirici.map(d => DEGISTIRICILER[d].ad).join(', ')}.` });
    }
    const soz = w.sozlesme.secili;
    if (soz) w.log.push({ t: 0, msg: `Sözleşme: ${SOZLESMELER[soz].ad} — ${SOZLESMELER[soz].hedef}.` });
}

/**
 * Enkaz Modu (§6.2): gövde sıfırlanınca Kovan yok olmaz. Motorlar ölür,
 * taretler %30, avcılar 40 sn'de doğar. 3 dakikada %25'e tamir edilirse
 * toparlanır; edilemezse sefer kaybı. Gemi yine kaybolmaz.
 */
function stepEnkaz(w: World, dt: number): void {
    const s = w.ship;
    if (s.enkaz < 0) {
        if (s.hull > 0) return;
        s.hull = 0;
        s.enkaz = B.ENKAZ_SURESI;
        s.dest = null;
        w.log.push({ t: w.t, msg: 'KOVAN ENKAZ MODUNDA — 3 dakikada gövdeyi %25’e çıkarın.' });
        return;
    }
    s.hull = Math.max(0, s.hull);
    if (s.hull >= s.maxHull * B.ENKAZ_ESIK) {
        s.enkaz = -1;
        w.log.push({ t: w.t, msg: 'Kovan toparlandı — motorlar yeniden çalışıyor.' });
        return;
    }
    s.enkaz -= dt;
    if (s.enkaz <= 0) {
        s.enkaz = 0;
        w.phase = 'lost';
        w.log.push({ t: w.t, msg: 'Kovan enkazdan kurtarılamadı. Ham kargo gitti — gemi yaralı döner.' });
    }
}
