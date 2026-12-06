// Simülasyonun tek koşulabilir kontrolü.
//   node ile:  cd server && npx tsx ../shared/sim/selfcheck.ts
// Döngü bozulursa burası patlar: yağma → kargo → ambar → Kapı → çıkış.

import assert from 'node:assert/strict';
import { arketip, holdTotal } from './archetypes';
import { B, at } from './balance';
import { GEZEGENLER, YILDIZLAR, generateSystem, orbitPos } from './system';
import { addFighter, applyIntent, createWorld, step, timeLeft } from './world';
import { frontAt } from './collapse';
import { bayWorldPos, postWorldPos, stepMothership } from './mothership';
import { RAFINERI, breachWorldPos, goruluyor, kalkanCarpani, motorCarpani, postVerim, tarayiciMenzili, toplamPip } from './posts';
import { applyDamage, cemberNoktasi } from './combat';
import { FORMASYONLAR, KONFIGLER, fighterSpeed, kargoKapasitesi, killFighter } from './fighter';
import { kayitDuzelt, modulEtkileri, modulSok, modulTak, modulUret, odulCarpani, seferiKapat,
    tonajCarpani, yaraOnar, yeniKayit, yuvaSayisi, zorlukCarpani } from './meta';
import { blockers, overlap, pushOutCapsule } from './collision';
import { DEGISTIRICI_SIRA, degistiriciSec, iyonAktif, kayaUret, seferSuresi, sozlesmeDurumu } from './sefer';
import * as vec from './vec';

const DT = 1 / 20;
const run = (w: any, secs: number) => { for (let i = 0; i < secs / DT; i++) step(w, DT); };
/** Testler sabit tohumla koşar - prosedürel sistem deterministik olmalı. */
const TOHUM = 20260908;
/**
 * Sefer ortası dünya: hangar atlanır, ölçek nötr (zorluk = ödül = 1) ve
 * değiştiricisiz — kurallar taban sayılarla sınansın. Meta akışının (4a-4c) ve
 * değiştiricilerin (7a-7f) kendi blokları var.
 */
const dunya = () => {
    const w = createWorld(TOHUM);
    w.phase = 'running';
    w.degistirici = [];
    w.kayalar = [];
    return w;
};

/**
 * Yıldız ve gezegenleri çarpışma dışı bırakır. Yörünge konumları her adımda
 * yeniden hesaplandığı için "uzağa taşımak" işe yaramaz — yarıçapı sıfırlamak
 * gövdeleri yerinde bırakır ama engel olmaktan çıkarır.
 */
function govdesiz(w: ReturnType<typeof createWorld>) {
    w.star.radius = 1;
    w.star.heatRadius = 1;
    for (const p of w.planets) p.radius = 1;
    return w;
}

/** Tüm yörüngeleri dondurur: çarpışma sınayan bloklarda hedef kaçmasın. */
function sabitle(w: ReturnType<typeof createWorld>) {
    for (const p of w.planets) p.orbit.speed = 0;
    for (const b of w.beds) b.orbit.speed = 0;
    w.gate.orbit.speed = 0;
    return w;
}

/** Yatakları da yolun dışına alır: yalnızca hareket/kargo sınayan bloklar için. */
function bosluk(w: ReturnType<typeof createWorld>) {
    govdesiz(w);
    for (const b of w.beds) b.orbit.radius = 90000;
    return w;
}

// --- 1. Yağma → kargo → ambar zinciri ---
{
    const w = govdesiz(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    // Tek kişilik bir yatak seç (istasyon 2 kişi ister).
    const bed = w.beds.find(b => arketip(b.kind).ekip === 1)!;
    const a = arketip(bed.kind);
    const toplam = bed.total;

    f.pos = { x: bed.pos.x, z: bed.pos.z };
    applyIntent(w, 'p1', { k: 'salvage' });
    assert.equal(f.salvaging, bed.id, 'menzildeyken yağma başlamalı');
    assert.equal(f.cargoType, a.kaynak, 'kargo türü yatağın kaynağı olmalı');

    run(w, a.birimSuresi * 3 + 0.5);
    assert.equal(f.cargo, 3, `birim süresi ${a.birimSuresi}: ${f.cargo}`);
    assert.equal(bed.remaining, toplam - 3, 'yataktan aynı kadar düşmeli');

    // Kargo doluyken yavaşsın.
    run(w, a.birimSuresi * 4);
    assert.equal(f.cargo, B.AVCI_KARGO, 'kargo tavanda durmalı');
    assert.equal(f.salvaging, null, 'kargo dolunca yağma kesilmeli');

    // Ambar ağzına uç -> boşalt.
    f.pos = { ...bayWorldPos(w.ship) };
    step(w, DT);
    assert.equal(f.cargo, 0, 'ambar ağzında kargo boşalmalı');
    assert.equal(w.ship.hold[a.kaynak], B.AVCI_KARGO, 'ambar doğru kaynakta dolmalı');
    assert.equal(holdTotal(w.ship.hold), B.AVCI_KARGO, 'toplam da tutmalı');
}

// --- 2. Kenetlenme: dümen Kovan'ı sürer ---
{
    const w = dunya();
    const f = addFighter(w, 'p1', 'Kaptan');
    const helm = w.ship.posts.find(p => p.id === 'helm')!;

    f.pos = postWorldPos(w.ship, helm);
    applyIntent(w, 'p1', { k: 'dock' });
    assert.equal(f.post, 'helm');
    assert.equal(helm.crew, 'p1');

    const before = vec.dist(w.ship.pos, { x: 0, z: 0 });
    applyIntent(w, 'p1', { k: 'move', x: 0, z: 0 });
    run(w, 20);
    const after = vec.dist(w.ship.pos, { x: 0, z: 0 });
    assert.ok(after < before - 500, `dümen Kovan'ı sürmeli: ${before} → ${after}`);
    assert.ok(vec.dist(f.pos, postWorldPos(w.ship, helm)) < 1, 'kenetli avcı postla taşınmalı');

    applyIntent(w, 'p1', { k: 'dock' });
    assert.equal(f.post, null, 'E ile ayrılmalı');
    assert.equal(helm.crew, null);
}

// --- 2b. Gövde katıyken posta bordadan kenetlenilebilmeli ---
{
    const w = dunya();
    const f = addFighter(w, 'p1', 'Kaptan');
    const helm = w.ship.posts.find(p => p.id === 'helm')!;

    // Postun tam üstüne tıkla: hedef gövdenin dışına itilir.
    const hp = postWorldPos(w.ship, helm);
    applyIntent(w, 'p1', { k: 'move', x: hp.x, z: hp.z });
    run(w, 12);

    assert.ok(vec.dist(f.pos, hp) <= B.POST_YARICAP,
        `bordadan kenetlenme menzilinde durmalı: ${vec.dist(f.pos, hp).toFixed(0)} > ${B.POST_YARICAP}`);
    applyIntent(w, 'p1', { k: 'dock' });
    assert.equal(f.post, 'helm', 'gövde katıyken de kenetlenebilmeli');
}

// --- 3. Ölünce kargo konteyner olarak düşer, 15 sn'de Kovan'dan doğarsın ---
{
    const w = dunya();
    const f = addFighter(w, 'p1', 'Pilot');
    bosluk(w);
    f.cargo = 4;
    f.cargoType = 'alasim';
    f.pos = { x: 1000, z: 1000 };
    killFighter(w, f);

    assert.equal(w.containers.length, 1, 'kargo düşmeli');
    assert.equal(w.containers[0].units, 4);
    assert.equal(w.containers[0].kaynak, 'alasim', 'konteyner kaynağı korunmalı');
    assert.equal(f.cargo, 0);

    run(w, B.AVCI_DOGUS + 0.5);
    assert.equal(f.dead, false, 'yeniden doğmalı');
    assert.ok(vec.dist(f.pos, bayWorldPos(w.ship)) <= B.DOGUS_MESAFESI + 200, "hangar ağzından doğmalı, üsten değil");

    // Konteyneri toplayabilmeli.
    f.pos = { x: 1000, z: 1000 };
    step(w, DT);
    assert.equal(f.cargo, 4, 'düşen konteyner toplanmalı');
    assert.equal(w.containers.length, 0);
}

// --- 3b. Avcı hedefe VARIR (etrafında dönmez) ---
{
    const w = bosluk(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    f.pos = { x: 0, z: 0 };
    f.heading = Math.PI;                       // hedefin tam tersine bakıyor
    applyIntent(w, 'p1', { k: 'move', x: 900, z: 0 });
    run(w, 8);
    assert.equal(f.dest, null, 'hedefe varınca dest temizlenmeli');
    assert.ok(vec.dist(f.pos, { x: 900, z: 0 }) <= B.AVCI_VARIS, `varmalı: ${JSON.stringify(f.pos)}`);
}

// --- 3c. Yataklar katı değil: tıklanan yatağın üstüne varılır (oyuncu isteği) ---
{
    const w = dunya();
    const f = addFighter(w, 'p1', 'Pilot');
    sabitle(govdesiz(w));
    const bed = w.beds[0];
    assert.ok(!blockers(w).some(b => b.id === bed.id), 'yatak engel listesinde olmamalı');
    f.pos = { x: bed.pos.x, z: bed.pos.z - 900 };
    applyIntent(w, 'p1', { k: 'move', x: bed.pos.x, z: bed.pos.z });
    run(w, 6);
    const d = vec.dist(f.pos, bed.pos);
    assert.ok(d <= B.AVCI_VARIS + 1, `avcı yatağın üstüne varmalı: ${d.toFixed(0)}`);
}

// --- 3d. Katı cisimler: avcı Kovan'ın içinden geçemez, yatağın üstünden geçer ---
{
    const w = dunya();
    const f = addFighter(w, 'p1', 'Pilot');
    sabitle(govdesiz(w));
    const bed = w.beds[0];

    // Yatağın tam ortasından geçip öbür yana var.
    const hedef = { x: bed.pos.x, z: bed.pos.z + 900 };
    f.pos = { x: bed.pos.x, z: bed.pos.z - 1200 };
    f.dest = { ...hedef };
    run(w, 12);
    assert.ok(vec.dist(f.pos, hedef) <= B.AVCI_VARIS + 1,
        `avcı yatağın üstünden geçmeli: ${JSON.stringify(f.pos)}`);

    // Kovan gövdesine doğru uç.
    f.pos = { x: w.ship.pos.x, z: w.ship.pos.z + 900 };
    f.dest = { x: w.ship.pos.x, z: w.ship.pos.z };
    run(w, 10);
    const ileri = { x: Math.sin(w.ship.heading), z: Math.cos(w.ship.heading) };
    const rel = vec.sub(f.pos, w.ship.pos);
    const eksende = Math.abs(rel.x * ileri.x + rel.z * ileri.z);
    const yanal = vec.len(vec.sub(rel, vec.scale(ileri, rel.x * ileri.x + rel.z * ileri.z)));
    const kapsulUz = B.KOVAN_BOYU * B.KOVAN_KAPSUL_UZUNLUK;
    const kapsulYari = B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP;
    assert.ok(eksende > kapsulUz || yanal > kapsulYari - 1,
        `avcı Kovan gövdesine giremez: eksen ${eksende.toFixed(0)} yanal ${yanal.toFixed(0)}`);
}

// --- 3e. Kovan çarpması: kafa kafaya gaz keser, uzaklaşınca toparlanır ---
// Engel artık yalnızca Kovan'lar: rakip Kovan donuk dururken bizimkini ona sür.
{
    const w = dunya();
    addFighter(w, 'p1', 'Kaptan');
    sabitle(govdesiz(w));
    const halfLen = B.KOVAN_BOYU * B.KOVAN_KAPSUL_UZUNLUK;
    const r = B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP;
    const rv = w.rival!.ship;
    rv.pos = { x: 0, z: 0 }; rv.heading = 0; rv.dest = null;
    w.ship.pos = { x: halfLen + 2 * r + 900, z: 0 };
    w.ship.heading = -Math.PI / 2;               // rakibin bordasına doğru
    w.ship.dest = { x: 0, z: 0 };
    const sur = (sn: number) => { for (let i = 0; i < sn / DT; i++) stepMothership(w, w.ship, DT); };
    sur(30);

    assert.ok(w.ship.pos.x - halfLen >= 2 * r - 2, `Kovan rakibin içine giremez: x ${w.ship.pos.x.toFixed(0)}`);
    assert.ok(w.ship.thrust < 0.6, `kafa kafaya çarpınca gaz düşmeli: ${w.ship.thrust.toFixed(2)}`);

    // Uzaklaşınca gaz toparlanır — kalıcı ceza yok.
    w.ship.dest = { x: 6000, z: 0 };
    sur(8);
    assert.ok(w.ship.thrust > 0.95, `gaz toparlanmalı: ${w.ship.thrust.toFixed(2)}`);
}

// --- 3e2. Olduğu yerde dönen gövde engelin içinden geçmez (kapsül süpürmesi) ---
{
    const halfLen = B.KOVAN_BOYU * B.KOVAN_KAPSUL_UZUNLUK;
    const r = B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP;
    const R = 220;
    const engel = [{ id: 'x', pos: { x: 0, z: 0 }, heading: 0, halfLen: 0, radius: R }];
    const pos = { x: 0, z: halfLen + r + R + 10 };
    let enYakin = Infinity;
    for (let h = 0; h < Math.PI * 2; h += 0.05) {
        pushOutCapsule(pos, h, halfLen, r, engel);
        const f = { x: Math.sin(h), z: Math.cos(h) };
        for (let k = 0; k <= 8; k++) {
            const t = (k / 8 - 0.5) * 2 * halfLen;
            enYakin = Math.min(enYakin, vec.dist({ x: pos.x + f.x * t, z: pos.z + f.z * t }, engel[0].pos));
        }
    }
    assert.ok(enYakin >= R + r - 6,
        `dönerken gövde engelin içine giremez: en yakın ${enYakin.toFixed(0)}, gereken ${(R + r).toFixed(0)}`);
}

// --- 3f. Tam 180° arkaya tıklamak gemiyi titretmez ---
{
    const w = dunya();
    addFighter(w, 'p1', 'Kaptan');
    bosluk(w);
    w.ship.pos = { x: 0, z: 0 };
    w.ship.heading = 0;                          // +Z'ye bakıyor
    w.ship.dest = { x: 0, z: -4000 };            // tam arkası

    // Görülebilir bir yön değişimi = tur hızının en az %10'u. Bunun altındaki
    // kayan nokta gürültüsü ekranda yoktur.
    const esik = B.KOVAN_DONUS * DT * 0.1;
    let oncekiFark = 0;
    let isaretDegisimi = 0;
    for (let i = 0; i < 700; i++) {
        const onceki = w.ship.heading;
        step(w, DT);
        const fark = vec.angleDiff(onceki, w.ship.heading);
        if (Math.abs(fark) < esik) continue;
        if (oncekiFark !== 0 && Math.sign(fark) !== Math.sign(oncekiFark)) isaretDegisimi++;
        oncekiFark = fark;
    }
    assert.equal(isaretDegisimi, 0, `dönüş yönü değiştirip titrememeli (${isaretDegisimi} kez döndü)`);
    assert.ok(Math.abs(vec.angleDiff(w.ship.heading, Math.PI)) < 0.3,
        `sonunda arkaya dönmeli: ${(w.ship.heading * 180 / Math.PI).toFixed(0)}°`);
}

// --- 3g. Prosedürel YILDIZ SİSTEMİ: deterministik ve kurallı ---
{
    const a1 = generateSystem(TOHUM);
    const a2 = generateSystem(TOHUM);
    assert.equal(a1.star.kind, a2.star.kind, 'ayni tohum ayni yildizi vermeli');
    assert.deepEqual(
        a1.beds.map(b => [b.kind, b.orbit.parent, Math.round(b.orbit.radius), b.total]),
        a2.beds.map(b => [b.kind, b.orbit.parent, Math.round(b.orbit.radius), b.total]),
        'ayni tohum ayni sistemi vermeli');

    const turler = new Set<string>();
    for (const t of [TOHUM, 99, 12345, 7, 424242, 5150, 8080, 31337]) {
        const sys = generateSystem(t);
        turler.add(sys.star.kind);

        assert.ok(sys.planets.length >= 3 && sys.planets.length <= 5,
            `3-5 gezegen: ${sys.planets.length}`);
        assert.ok(sys.beds.length >= 2, `en az 2 yatak: ${sys.beds.length}`);
        assert.ok(sys.beds.some(b => b.kind === 'maden'), 'her sistemde en az bir Maden olmali');
        assert.equal(new Set(sys.beds.map(b => b.name)).size, sys.beds.length,
            'yatak adlari benzersiz olmali');

        // Gezegenler yildizin koronasinin ve Kapi yorungesinin disinda.
        for (const p of sys.planets) {
            assert.ok(p.orbit.radius > sys.star.heatRadius + 1000,
                `${p.ad} koronanin icinde olamaz`);
            assert.ok(p.orbit.radius > sys.gateOrbit.radius,
                `${p.ad} Kapi yorungesinin disinda olmali`);
            assert.ok(p.orbit.radius + p.radius < B.SISTEM_YARICAPI,
                `${p.ad} sistemin icinde kalmali`);
        }

        // Kapi son cokus kademesinin icinde kalmali, yoksa kacis imkansiz.
        const sonKademe = B.COKUS_KADEMELERI[B.COKUS_KADEMELERI.length - 1].r;
        assert.ok(sys.gateOrbit.radius + B.KAPI_YARICAPI < sonKademe,
            `Kapi son kademede erisilebilir olmali: ${Math.round(sys.gateOrbit.radius)}`);
        assert.ok(sys.gateOrbit.radius > sys.star.heatRadius,
            'Kapi koronanin disinda olmali');

        // Her yatak gecerli bir gövdeye bagli.
        const idler = new Set(['star', ...sys.planets.map(p => p.id)]);
        for (const b of sys.beds) {
            assert.ok(idler.has(b.orbit.parent), `${b.name}: gecersiz yorunge merkezi`);
        }

        // Hicbir govde avcidan hizli olmamali, yoksa hedefi kovalayamazsin.
        for (const o of [...sys.planets.map(p => p.orbit), ...sys.beds.map(b => b.orbit), sys.gateOrbit]) {
            const hiz = Math.abs(o.speed) * o.radius;
            assert.ok(hiz < B.AVCI_HIZI * 0.2,
                `yorunge hizi avcinin %20'sini gecmemeli: ${hiz.toFixed(1)}`);
        }
    }
    assert.ok(turler.size >= 3, `farkli tohumlar farkli yildiz turleri vermeli: ${turler.size}`);
}

// --- 3g2. Yorunge: govde doner, yagmalayan avci onunla tasinir ---
{
    const w = govdesiz(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    const bed = w.beds.find(b => arketip(b.kind).ekip === 1 && Math.abs(b.orbit.speed) > 1e-5)!;

    const bas = { ...bed.pos };
    f.pos = { x: bed.pos.x, z: bed.pos.z };
    applyIntent(w, 'p1', { k: 'salvage' });
    assert.equal(f.salvaging, bed.id);

    run(w, 30);
    const yatakYolu = vec.dist(bed.pos, bas);
    assert.ok(yatakYolu > 30, `yatak yorungede kaymali: ${yatakYolu.toFixed(0)}`);
    assert.equal(f.salvaging, bed.id, 'kayan yatakta yagma kesilmemeli');
    assert.ok(vec.dist(f.pos, bed.pos) <= arketip(bed.kind).yaricap,
        'avci yatakla birlikte tasinmali');

    // Yorunge analitik: ayni t ayni konum.
    const konum = orbitPos(bed.orbit, bed.orbit.parent === 'star'
        ? w.star.pos : w.planets.find(p => p.id === bed.orbit.parent)!.pos, w.t);
    assert.ok(vec.dist(konum, bed.pos) < 1, 'yatak konumu yorungeden analitik cikmali');
}

// --- 3g3. Yildiz isisi yakar; yildiz ve gezegen KATI DEGIL (gok katmani) ---
{
    const w = dunya();
    const f = addFighter(w, 'p1', 'Pilot');
    // Gok katmanindaki govdeler engel listesinde olmamali: ustlerinden uculur.
    const engeller = blockers(w).map(b => b.id);
    assert.ok(!engeller.includes('star'), 'yıldız engel olmamalı');
    assert.ok(!w.planets.some(p => engeller.includes(p.id)), 'gezegen engel olmamalı');
    // Isi bolgesi gorsel diskten kucuk: diskin kiyisindan ucmak yakmaz.
    assert.ok(w.star.heatRadius < w.star.radius, 'ısı bölgesi görsel diskten küçük olmalı');
    // Isi bolgesinin ortasina koy.
    const r = w.star.heatRadius / 2;
    f.pos = { x: r, z: 0 };
    const once = f.hull;
    for (let i = 0; i < 2 / DT; i++) { f.pos = { x: r, z: 0 }; step(w, DT); }
    assert.ok(once - f.hull > 0.5, `koronada gövde erimeli: ${(once - f.hull).toFixed(2)}`);
    assert.ok(YILDIZLAR.length >= 6 && GEZEGENLER.length >= 5, 'tur cesitliligi korunmali');
}

// --- 3h. Tehlike: yagmaladikca dolar, biraktikca soner (SS8.1) ---
{
    const w = govdesiz(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    const bed = w.beds.find(b => arketip(b.kind).ekip === 1)!;
    const a = arketip(bed.kind);

    f.pos = { x: bed.pos.x, z: bed.pos.z };
    applyIntent(w, 'p1', { k: 'salvage' });

    // Kargo dolmadan once olc: dolunca yagma kesilir, tehlike sonmeye baslar.
    const sure = Math.min(20, a.birimSuresi * (B.AVCI_KARGO - 1));
    run(w, sure);
    const beklenen = (100 / a.tehlikeSuresi) * sure;
    assert.ok(Math.abs(bed.danger - beklenen) < 1.5,
        `tehlike ${a.tehlikeSuresi} sn'de dolmali: ${bed.danger.toFixed(1)} yerine ${beklenen.toFixed(1)}`);

    const tepe = bed.danger;
    applyIntent(w, 'p1', { k: 'salvage' });   // birak
    run(w, 2);
    const dusus = tepe - bed.danger;
    assert.ok(Math.abs(dusus - B.TEHLIKE_SONME * 2) < 1,
        `birakinca ${B.TEHLIKE_SONME}/sn sonmeli: ${dusus.toFixed(1)}`);
}

// --- 3i. Cokus cephesi yataklari yutar (SS5) ---
{
    const w = dunya();
    addFighter(w, 'p1', 'Pilot');
    w.t = at(B.COKUS_KADEMELERI[3].at) + B.KADEME_SURESI;
    run(w, 0.5);
    const kalan = w.beds.filter(b => !b.lost).length;
    assert.ok(kalan < w.beds.length, `son kademede yatak sayisi azalmali: ${kalan}/${w.beds.length}`);
    for (const b of w.beds) {
        const r = Math.hypot(b.pos.x, b.pos.z);
        assert.equal(b.lost, r > w.collapse.radius, `${b.name}: yutulma cephe ile tutarli olmali`);
    }
}

// --- 3j. Reaktör: toplam pip sabit, etkiler değişir (SS6.1) ---
{
    const w = govdesiz(dunya());
    const f = addFighter(w, 'p1', 'Kaptan');
    const post = w.ship.posts.find(p => p.kind === 'reactor')!;
    f.pos = postWorldPos(w.ship, post);
    applyIntent(w, 'p1', { k: 'dock' });
    assert.equal(f.post, 'reactor', 'reaktore kenetlenilmeli');

    const toplam = () => w.ship.power.motor + w.ship.power.kalkan + w.ship.power.silah + w.ship.power.kapi;
    const bas = toplam();
    const hizOnce = motorCarpani(w.ship);

    for (let i = 0; i < 6; i++) applyIntent(w, 'p1', { k: 'power', alan: 'motor', delta: 1 });
    assert.equal(toplam(), bas, `toplam pip sabit kalmali: ${toplam()}`);
    assert.ok(motorCarpani(w.ship) > hizOnce, 'motor pipi hizi artirmali');
    assert.ok(w.ship.power.motor <= B.REAKTOR_PIP, 'tek alan toplami asamaz');

    // Kalkan hasari dusurur.
    for (let i = 0; i < 4; i++) applyIntent(w, 'p1', { k: 'power', alan: 'kalkan', delta: 1 });
    assert.ok(kalkanCarpani(w.ship) < 1, `kalkan hasari dusurmeli: ${kalkanCarpani(w.ship).toFixed(2)}`);
    assert.equal(toplam(), bas, 'kaydirma sonrasi toplam yine sabit');

    // Post disindan degistirilemez.
    applyIntent(w, 'p1', { k: 'dock' });
    const kilit = { ...w.ship.power };
    applyIntent(w, 'p1', { k: 'power', alan: 'silah', delta: 1 });
    assert.deepEqual(w.ship.power, kilit, 'post disindan pip kaydirilamaz');
}

// --- 3k. Rafineri: kargo harcar, is bitince fayda verir (SS6.1) ---
{
    const w = govdesiz(dunya());
    const f = addFighter(w, 'p1', 'Kaptan');
    const post = w.ship.posts.find(p => p.kind === 'refinery')!;
    f.pos = postWorldPos(w.ship, post);
    applyIntent(w, 'p1', { k: 'dock' });

    const t = RAFINERI.find(x => x.kind === 'guc')!;
    w.ship.hold.cekirdek = t.maliyet;
    applyIntent(w, 'p1', { k: 'refine', kind: 'guc' });
    assert.equal(w.ship.queue.length, 1, 'is kuyruga girmeli');
    assert.equal(w.ship.hold.cekirdek, 0, 'ham kargo harcanmali');

    run(w, t.sure + 1);
    assert.equal(w.ship.queue.length, 0, 'is bitmeli');
    assert.equal(w.ship.bonusPip, 1, 'Guc Hucresi reaktore +1 pip vermeli');
    assert.equal(toplamPip(w.ship), B.REAKTOR_PIP + 1, 'toplam pip artmali');

    // Kaynak yetmezse kuyruga girmez.
    const n = w.ship.queue.length;
    applyIntent(w, 'p1', { k: 'refine', kind: 'onarim' });
    assert.equal(w.ship.queue.length, n, 'alasim yokken is alinmamali');
}

// --- 3l. Govde yariklari: acilir, sizdirir, kapatilir (SS6.1, SS6.2) ---
{
    const w = govdesiz(dunya());
    const f = addFighter(w, 'p1', 'Tamirci');

    w.ship.hull = w.ship.maxHull * 0.5;   // uc esigin altina in
    run(w, 0.2);
    assert.ok(w.ship.breaches.length >= 3, `esik basina yarik acilmali: ${w.ship.breaches.length}`);

    // Sizinti: kimse onarmazsa govde erir.
    const once = w.ship.hull;
    run(w, 10);
    assert.ok(w.ship.hull < once, 'acik yarik sizdirmali');

    // Yariga uc, E ile onar.
    const y = w.ship.breaches[0];
    f.pos = { ...breachWorldPos(w.ship, y) };
    applyIntent(w, 'p1', { k: 'dock' });     // post yok -> onarim
    assert.equal(f.repairing, y.id, 'post yoksa E yarigi onarmali');

    const sayi = w.ship.breaches.length;
    const hullOnce = w.ship.hull;
    run(w, B.YARIK_ONARIM_SURESI + 1);
    assert.equal(w.ship.breaches.length, sayi - 1, 'yarik kapanmali');
    assert.ok(w.ship.hull > hullOnce, 'kapanan yarik govde geri vermeli');
    assert.equal(f.repairing, null, 'onarim bitince birakilmali');
}

// --- 3m. Otomat: tavan `6 - oyuncu`, verim %55 (SS12.1) ---
{
    const w = govdesiz(dunya());
    addFighter(w, 'p1', 'Pilot');
    assert.equal(postVerim(w.ship, 'scanner'), 0, 'bos post katki vermez');

    applyIntent(w, 'p1', { k: 'automat', post: 'scanner' });
    assert.equal(postVerim(w.ship, 'scanner'), B.OTOMAT_VERIM, 'otomat %55 verimle calismali');
    assert.ok(tarayiciMenzili(w) > B.TARAYICI_TABAN, 'otomat tarayici menzilini acmali');

    // Tavan: 6 - 1 oyuncu = 5
    for (const p of w.ship.posts) applyIntent(w, 'p1', { k: 'automat', post: p.id });
    const aktif = w.ship.posts.filter(p => p.bot).length;
    assert.ok(aktif <= B.OTOMAT_TAVAN - 1, `otomat tavani asilmamali: ${aktif}`);

    // Insan oturunca post insanin: verim 1.
    const f2 = addFighter(w, 'p2', 'Ikinci');
    const sp = w.ship.posts.find(p => p.kind === 'scanner')!;
    f2.pos = postWorldPos(w.ship, sp);
    applyIntent(w, 'p2', { k: 'dock' });
    assert.equal(postVerim(w.ship, 'scanner'), 1, 'insan tam verim vermeli');
}

// --- 3n. Savas: SEC != ATES, menzil, kalkan sizintisi (SS7 / DarkOrbit) ---
{
    const w = bosluk(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    const r = w.rival!;
    const av = w.fighters[r.fighters[0]];

    // Iki avciyi menzil icinde karsi karsiya koy, rakip AI karismasin.
    r.ship.pos = { x: 60000, z: 60000 };
    av.ai = null;
    av.pos = { x: B.AVCI_MENZIL * 0.7, z: 0 };
    av.dest = null;
    f.pos = { x: 0, z: 0 };
    f.dest = null;

    // Dost kilitlenemez, dusman kilitlenir.
    applyIntent(w, 'p1', { k: 'lock', id: 'p1' });
    assert.equal(f.target, null, 'kendi mürettebatın kilitlenemez');
    applyIntent(w, 'p1', { k: 'lock', id: av.id });
    assert.equal(f.target, av.id, 'düşman kilitlenmeli');

    // KILITLEMEK ATES ETMEK DEGILDIR: saldiri acilmadan tek mermi cikmaz.
    const kalkanBas = av.shield;
    run(w, 2);
    assert.equal(w.shots.length, 0, 'saldırı kapalıyken ateş edilmemeli');
    assert.equal(av.shield, kalkanBas, 'saldırı kapalıyken hasar olmamalı');

    // Bosluk: saldiriyi ac.
    applyIntent(w, 'p1', { k: 'attack' });
    assert.equal(f.firing, true, 'saldırı açılmalı');

    // Mermi yol alir: aninda isabet yok.
    run(w, 0.6);
    assert.ok(w.shots.length > 0 || av.shield < kalkanBas, 'ateş açılmalı');

    run(w, 3);
    assert.ok(av.shield < kalkanBas, `kalkan erimeli: ${av.shield.toFixed(0)}/${kalkanBas}`);
    // Kalkan doluyken bile govde sizinti alir (KALKAN_EMILIM).
    assert.ok(av.hull < av.maxHull, 'kalkan doluyken de gövdeye sızmalı');
    assert.ok(av.hull > av.maxHull * 0.5, 'sızıntı gövdeyi hızla eritmemeli');

    // MENZIL: disina cikinca kilit kalir, silah susar. Yolda olan gudumlu
    // lazerler yine de ulasir (DarkOrbit) — once onlar yerine otursun.
    av.pos = { x: B.AVCI_MENZIL + 400, z: 0 };
    run(w, 1);
    assert.equal(w.shots.filter(x => x.owner === 'p1').length, 0, 'menzil dışında yeni lazer çıkmamalı');
    const uzakta = av.shield + av.hull;
    run(w, 2);
    assert.equal(f.target, av.id, 'menzil dışında kilit korunmalı');
    assert.equal(f.firing, true, 'menzil dışında saldırı düğmesi kapanmamalı');
    assert.ok(av.shield + av.hull >= uzakta, 'menzil dışında hasar olmamalı');
    av.pos = { x: B.AVCI_MENZIL * 0.7, z: 0 };

    // Cephane carpani hasari artirir.
    applyIntent(w, 'p1', { k: 'ammo', n: 4 });
    assert.equal(f.ammo, 4);
    const oncekiKalkan = av.shield;
    run(w, 3);
    assert.ok(oncekiKalkan - av.shield > 0, 'x4 cephaneyle hasar sürmeli');

    // Kalkan bitince govde erir, sonra olur ve kargosu duser.
    av.shield = 0;
    av.cargo = 3;
    av.cargoType = 'alasim';
    run(w, 12);
    assert.ok(av.dead || av.hull < av.maxHull, 'kalkan bitince gövde hasar almalı');

    // Hedef olunce kilit de saldiri da duser (DarkOrbit ayni sekilde davranir).
    if (av.dead) {
        assert.equal(f.target, null, 'hedef ölünce kilit düşmeli');
        assert.equal(f.firing, false, 'hedef ölünce saldırı kapanmalı');
    }
}

// --- 3n2. Roket: uzun menzil, uzun sarj (menzil savasinin acilisi) ---
{
    const w = bosluk(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    const r = w.rival!;
    const av = w.fighters[r.fighters[0]];
    r.ship.pos = { x: 60000, z: 60000 };
    av.ai = null;
    av.dest = null;
    f.dest = null;
    f.pos = { x: 0, z: 0 };

    // Lazer menzilinin DISINDA ama roket menzilinde: roket ulasir.
    av.pos = { x: (B.AVCI_MENZIL + B.AVCI_ROKET_MENZIL) / 2, z: 0 };
    applyIntent(w, 'p1', { k: 'lock', id: av.id });
    applyIntent(w, 'p1', { k: 'rocket' });
    assert.equal(w.shots.length, 1, 'roket menzilinde atılmalı');
    assert.equal(w.shots[0].kind, 'roket');
    assert.ok(f.rocketCd > 0, 'roket şarja girmeli');

    // Sarj bitmeden ikinci roket yok.
    applyIntent(w, 'p1', { k: 'rocket' });
    assert.equal(w.shots.length, 1, 'şarj dolmadan ikinci roket olmamalı');

    // Roket vurunca hasar verir; lazer o mesafede hic ates etmez.
    const once = av.shield + av.hull;
    applyIntent(w, 'p1', { k: 'attack', on: true });
    run(w, 4);
    assert.ok(av.shield + av.hull < once, 'roket hedefi vurmalı');

    // Roket menzilinin de disinda: hicbir sey atilmaz.
    w.shots.length = 0;
    f.rocketCd = 0;
    av.pos = { x: B.AVCI_ROKET_MENZIL + 500, z: 0 };
    applyIntent(w, 'p1', { k: 'rocket' });
    assert.equal(w.shots.length, 0, 'roket menzili dışında atılmamalı');
}

// --- 3n4. DarkOrbit ayrintilari: gudum, burun kilidi, bot hizi, iska, dogus ---
{
    const w = bosluk(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    const r = w.rival!;
    const av = w.fighters[r.fighters[0]];
    r.ship.pos = { x: 60000, z: 60000 };
    av.ai = null;
    f.pos = { x: 0, z: 0 };
    const M = B.AVCI_MENZIL;
    av.pos = { x: M * 0.6, z: 0 };

    // Bosluk saldiriyi ACAR, tekrar basmak kapatmaz (yalniz Ctrl+tik iptal eder).
    applyIntent(w, 'p1', { k: 'lock', id: av.id });
    applyIntent(w, 'p1', { k: 'attack' });
    applyIntent(w, 'p1', { k: 'attack' });
    assert.equal(f.firing, true, 'boşluk tekrar basılınca saldırı kapanmamalı');

    // Hareket emri saldiriyi kesmez; burun hedefe kilitli kalir.
    applyIntent(w, 'p1', { k: 'move', x: 0, z: -M * 0.3 });
    const once = av.shield + av.hull;
    let isabet = 0, iska = 0;
    for (let i = 0; i < 6 / DT; i++) {
        av.dest = { x: M * 0.6, z: M * 0.5 };   // hedef kaciyor: gudum yine vurmali
        step(w, DT);
        for (const h of w.hits) if (h.kaynak === 'p1') h.iska ? iska++ : isabet++;
        if (vec.dist(f.pos, av.pos) > B.AVCI_MENZIL) break;
    }
    assert.equal(f.firing, true, 'hareket saldırıyı kesmemeli');
    assert.ok(av.shield + av.hull < once, 'güdümlü lazer kaçan hedefi vurmalı');
    assert.ok(isabet > iska, `çoğu lazer isabet etmeli: ${isabet}/${iska}`);
    const hedefYonu = vec.bearing(f.pos, av.pos);
    if (vec.dist(f.pos, av.pos) <= B.AVCI_MENZIL) {
        assert.ok(Math.abs(vec.angleDiff(f.heading, hedefYonu)) < 0.2,
            'ateş ederken burun hedefe bakmalı, hareket yönüne değil');
    }

    // Botlar oyuncudan ucte bir yavas.
    const bot = w.fighters[r.fighters[1]];
    f.konfig = bot.konfig;   // aynı konfigde kıyasla (Yük konfigi +%15 hız verir)
    assert.ok(Math.abs(fighterSpeed(bot) / fighterSpeed(f) - B.BOT_HIZ_ORANI) < 1e-6,
        "bot hızı oyuncunun 2/3'ü olmalı");

    // Iska sansi: cok sayida lazerde ~%10 iska.
    let t = 0, m = 0;
    for (let n = 1; n <= 2000; n++) { t++; if (((n * 2654435761) >>> 0) % 1000 / 1000 >= B.AVCI_ISABET) m++; }
    assert.ok(m / t > 0.05 && m / t < 0.15, `ıska oranı ~%10 olmalı: ${(m / t * 100).toFixed(1)}`);

    // Rakip avci KENDI Kovan'indan dogar (bizimkinden degil).
    killFighter(w, bot);
    run(w, B.AVCI_DOGUS + 1);
    assert.ok(!bot.dead, 'rakip avcı yeniden doğmalı');
    assert.ok(vec.dist(bot.pos, r.ship.pos) < vec.dist(bot.pos, w.ship.pos),
        "rakip avcı kendi Kovan'ından doğmalı");
}

// --- 3n4b. Saldırı açıkken burun menzil DIŞINDA da hedefte (DarkOrbit) ---
{
    const w = bosluk(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    const r = w.rival!;
    r.ship.pos = { x: 60000, z: 60000 };
    const av = w.fighters[r.fighters[0]];
    av.ai = null; av.dest = null;
    av.pos = { x: 0, z: 0 };
    f.pos = { x: -B.AVCI_MENZIL * 2, z: 0 };
    f.heading = 0;
    applyIntent(w, 'p1', { k: 'lock', id: av.id });
    applyIntent(w, 'p1', { k: 'attack' });
    applyIntent(w, 'p1', { k: 'move', x: -B.AVCI_MENZIL * 2, z: -3000 });   // hedefe dik uç
    run(w, 1);
    assert.equal(f.firing, true, 'menzil dışı saldırıyı kapatmaz');
    assert.ok(Math.abs(vec.angleDiff(f.heading, vec.bearing(f.pos, av.pos))) < 0.1,
        `menzil dışında da burun hedefte kalmalı: ${f.heading.toFixed(2)}`);
}

// --- 3n5. DarkOrbit kadansi ve NPC cemberi ---
{
    const w = bosluk(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    const r = w.rival!;
    const av = w.fighters[r.fighters[0]];
    r.ship.pos = { x: 60000, z: 60000 };
    av.ai = null;
    av.dest = null;
    f.dest = null;
    f.pos = { x: 0, z: 0 };
    av.pos = { x: B.AVCI_MENZIL * 0.5, z: 0 };
    applyIntent(w, 'p1', { k: 'lock', id: av.id });
    applyIntent(w, 'p1', { k: 'attack' });

    // Saniyede bir salvo, her salvoda AVCI_LAZER isin (emulator: 1 sn).
    const salvolar: number[] = [];
    for (let i = 0; i < 3.5 / DT; i++) {
        const once = w.nextId;
        step(w, DT);
        const yeni = w.shots.filter(x => x.owner === 'p1' && Number(x.id.slice(1)) >= once).length;
        if (yeni) { salvolar.push(yeni); }
    }
    assert.equal(salvolar.length, 4, `3.5 sn'de 4 salvo olmalı: ${salvolar.length}`);
    assert.ok(salvolar.every(n => n === B.AVCI_LAZER), `her salvoda ${B.AVCI_LAZER} ışın: ${salvolar}`);

    // Cember noktasi: yaricap dogru, ayni saniyede ayni nokta, sonraki saniyede yenisi.
    const m = { x: 100, z: -50 };
    const a = cemberNoktasi(w, 'd9', m, 300);
    assert.ok(Math.abs(vec.dist(a, m) - 300) < 1e-6, 'çember yarıçapı 300 olmalı');
    assert.deepEqual(cemberNoktasi(w, 'd9', m, 300), a, 'aynı saniyede aynı nokta');
    w.t += 1;
    assert.ok(vec.dist(cemberNoktasi(w, 'd9', m, 300), a) > 1, 'sonraki saniyede yeni nokta');
}

// --- 3n3. TEST butonlari: yalniz KENDI gemini etkiler, olumsuzluk calisir ---
{
    const w = bosluk(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    const r = w.rival!;
    const av = w.fighters[r.fighters[0]];

    applyIntent(w, 'p1', { k: 'debug', avci: 6, kovan: 6, olumsuz: true });
    assert.equal(f.debug.hiz, 6, 'kendi avcın hızlanmalı');
    assert.equal(av.debug.hiz, 1, 'rakibin avcısı hızlanmamalı');

    // Kovan dönüs hizi da carpani gormeli: 6x carpanla ayni surede daha cok doner.
    const donus = (carpan: number) => {
        const t = bosluk(dunya());
        addFighter(t, 'p1', 'Pilot');
        applyIntent(t, 'p1', { k: 'debug', kovan: carpan });
        t.ship.dest = {
            x: t.ship.pos.x - Math.sin(t.ship.heading) * 9000,
            z: t.ship.pos.z - Math.cos(t.ship.heading) * 9000,
        };
        const bas = t.ship.heading;
        run(t, 2);
        return Math.abs(vec.angleDiff(bas, t.ship.heading));
    };
    assert.ok(donus(6) > donus(1) * 2,
        `TEST çarpanı Kovan dönüşünü de hızlandırmalı: ${donus(6).toFixed(2)} vs ${donus(1).toFixed(2)}`);

    // Olumsuzluk: hasar hic islemez.
    const govdeOnce = f.hull, kalkanOnce = f.shield;
    applyDamage(w, 'p1', 5000);
    assert.equal(f.hull, govdeOnce, 'ölümsüzken gövde hasar almamalı');
    assert.equal(f.shield, kalkanOnce, 'ölümsüzken kalkan hasar almamalı');
    assert.equal(f.dead, false, 'ölümsüzken ölünmemeli');

    // Rakip ayni korumadan yararlanmaz.
    const rakipOnce = av.shield + av.hull;
    applyDamage(w, av.id, 200);
    assert.ok(av.shield + av.hull < rakipOnce, 'ölümsüzlük rakibi korumamalı');

    // Kapatinca tekrar hasar alir.
    applyIntent(w, 'p1', { k: 'debug', olumsuz: false });
    applyDamage(w, 'p1', 100);
    assert.ok(f.shield < kalkanOnce, 'ölümsüzlük kapanınca hasar işlemeli');
}

// --- 3o. Savunma dronlari: tehlike 60'i gecince uyanir (SS8.1) ---
{
    const w = govdesiz(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    w.rival!.ship.pos = { x: 60000, z: 60000 };
    for (const id of w.rival!.fighters) w.fighters[id].pos = { x: 60000, z: 60000 };

    const bed = w.beds.find(b => arketip(b.kind).ekip === 1)!;
    assert.equal(w.drones.length, 0, 'başta dron yok');

    f.pos = { x: bed.pos.x, z: bed.pos.z };
    applyIntent(w, 'p1', { k: 'salvage' });
    // Kargo dolunca yağma kesilip tehlike sönüyor; test boyunca ambarı boşalt.
    for (let i = 0; i < arketip(bed.kind).tehlikeSuresi * 0.8 / DT; i++) {
        f.cargo = 0;
        step(w, DT);
    }
    assert.ok(bed.danger >= B.TEHLIKE_ESIGI, `tehlike eşiği aşılmalı: ${bed.danger.toFixed(0)}`);
    for (let i = 0; i < (B.DRON_ARALIK + 1) / DT; i++) { f.cargo = 0; step(w, DT); }
    assert.ok(w.drones.length > 0, 'eşik aşılınca dron uyanmalı');

    // Dron avciya ates eder: kalkan + govde toplami dusmeli.
    f.shield = f.maxShield;
    f.hull = f.maxHull;
    const toplamOnce = f.shield + f.hull;
    for (let i = 0; i < 8 / DT; i++) { f.cargo = 0; step(w, DT); }
    assert.ok(f.shield + f.hull < toplamOnce,
        `dron avcıya hasar vermeli: ${(f.shield + f.hull).toFixed(0)} < ${toplamOnce}`);

    // Yagmayi birak: tehlike sonunce dronlar cekilir.
    applyIntent(w, 'p1', { k: 'salvage' });
    f.pos = { x: bed.pos.x + 9000, z: bed.pos.z };
    run(w, 40);
    assert.equal(w.drones.length, 0, `tehlike sönünce dronlar çekilmeli: ${w.drones.length}`);
}

// --- 3p. Kancalar: uc katmanli AI, oyuncu kurallariyla (SS10) ---
{
    const w = govdesiz(dunya());
    addFighter(w, 'p1', 'Pilot');
    const r = w.rival!;

    assert.equal(r.ad, 'Kancalar');
    assert.equal(r.fighters.length, B.RAKIP_AVCI, 'rakip avcı sayısı');
    assert.ok(r.ship.posts.some(p => p.bot), 'post katmanı: sanal mürettebat postlarda');
    for (const id of r.fighters) {
        assert.equal(w.fighters[id].faction, 'rival', 'rakip avcılar rakip fraksiyonunda');
    }

    // Filo katmani: gurultulu yatagi hedefler.
    const bed = w.beds.find(b => !b.lost)!;
    bed.danger = 90;
    r.karar = 0;
    run(w, 0.2);
    assert.equal(r.hedefBed, bed.id, 'filo katmanı gürültülü yatağı seçmeli');
    assert.ok(r.ship.dest, 'Kovan o yöne rota almalı');

    // Avci katmani: dusen konteyneri toplar (Kancalar ekonomisi).
    const k = { id: 'ctest', pos: { x: r.ship.pos.x + 800, z: r.ship.pos.z }, units: 4, kaynak: 'alasim' as const };
    w.containers.push(k);
    run(w, 0.5);
    const toplayan = r.fighters.map(id => w.fighters[id]).filter(f => f.ai?.mod === 'yagma');
    assert.ok(toplayan.length > 0, 'rakip avcı düşen konteynere yönelmeli');

    // Kovan enkaza donunce mürettebat sistemi terk eder.
    r.ship.hull = 0;
    run(w, 0.2);
    assert.equal(w.rival, null, 'gövde 0 olunca rakip sistemi terk etmeli');
    for (const id of r.fighters) assert.equal(w.fighters[id], undefined, 'rakip avcılar da gitmeli');
}

// --- 4. Çöküş: cephe daralır, dışarıda kalan erir ---
{
    assert.equal(frontAt(0).radius, B.SISTEM_YARICAPI);
    const k0 = B.COKUS_KADEMELERI[0];
    assert.equal(frontAt(at(k0.at) + B.KADEME_SURESI).radius, k0.r, '1. kademe tamamlanmalı');
    assert.ok(frontAt(at(k0.at) + B.KADEME_SURESI / 2).radius > k0.r, 'kademe kademeli daralmalı');

    const w = dunya();
    const f = addFighter(w, 'p1', 'Pilot');
    bosluk(w);
    w.t = at(k0.at) + B.KADEME_SURESI;    // cephe 1. kademede
    f.pos = { x: 0, z: k0.r + 800 };      // net biçimde dışarıda
    const hull = f.hull;
    run(w, 2);
    const beklenen = B.AVCI_GOVDE * B.COKUS_HASARI * 2;
    assert.ok(Math.abs((hull - f.hull) - beklenen) < 0.5, `%1.5/sn hasar: ${hull - f.hull}`);
}

// --- 5. Kapı: 90 sn şarj, kesilince geri sayar, çıkışta ganimet kalıcı ---
{
    const w = dunya();
    addFighter(w, 'p1', 'Pilot');
    w.ship.hold.alasim = 17;
    w.t = at(B.KAPI_ACILIS);
    run(w, 1);
    assert.equal(w.gate.open, true, 'Kapı %80te uyanmalı');

    // Kapı yıldızın çevresinde dönüyor: Kovan'ı her karede üstüne oturt.
    const kapida = () => { w.ship.pos = { x: w.gate.pos.x, z: w.gate.pos.z }; };
    kapida();
    for (let i = 0; i < 30 / DT; i++) { kapida(); step(w, DT); }
    assert.ok(w.gate.charge > 29 && w.gate.charge < 32, `şarj ilerlemeli: ${w.gate.charge}`);

    // Kesinti: yarıçap dışına çık → %50 oranında geri sayar.
    const kesik = w.gate.charge;
    for (let i = 0; i < 10 / DT; i++) {
        w.ship.pos = { x: w.gate.pos.x, z: w.gate.pos.z + B.KAPI_YARICAPI + 500 };
        step(w, DT);
    }
    assert.ok(Math.abs((kesik - w.gate.charge) - 5) < 0.5, `%50 geri sayım: ${kesik} → ${w.gate.charge}`);

    // Geri dön, şarjı bitir.
    for (let i = 0; i < (B.KAPI_SARJI + 2) / DT; i++) { kapida(); step(w, DT); }
    assert.equal(w.phase, 'escaped', 'şarj dolunca kaçmalı');
    assert.equal(holdTotal(w.extracted), 17, 'ambardaki her şey çıkarılmalı');
}

// --- 6. Kaçamazsan sefer kaybı ---
{
    const w = dunya();
    addFighter(w, 'p1', 'Pilot');
    w.ship.hold.alasim = 40;
    w.t = B.SEFER_SURESI - 1;
    run(w, 2);
    assert.equal(w.phase, 'lost');
    assert.equal(holdTotal(w.extracted), 0, 'kaçamayan ham kargosunu kaybeder');
}


// --- 4a. Kalici kayit: temizleme, onarim, uretim, takma (SS11, SS6.3) ---
{
    // Bozuk / elle duzenlenmis dosya guvenle yuklenir.
    const k = kayitDuzelt({ kaynak: { alasim: -5, yakit: 'x' }, derinlik: 99, yaralar: ['govde', 'uydurma'], takili: ['zirh', 'yok'] });
    assert.equal(k.kaynak.alasim, 0, 'negatif kaynak sıfırlanmalı');
    assert.equal(k.kaynak.yakit, yeniKayit().kaynak.yakit, 'bozuk sayı varsayılana dönmeli');
    assert.equal(k.derinlik, B.DERINLIK_MAKS, 'Derinlik tavanı');
    assert.deepEqual(k.yaralar, ['govde'], 'bilinmeyen yara atılmalı');
    assert.deepEqual(k.takili, ['zirh'], 'bilinmeyen modül atılmalı');

    // Onarim bedeli odenir, yetmezse yapilmaz.
    k.kaynak = { alasim: 59, cekirdek: 0, veri: 0, yakit: 0 };
    assert.equal(yaraOnar(k, 0), false, 'yetersiz kaynakla onarılmamalı');
    k.kaynak.alasim = 60;
    assert.equal(yaraOnar(k, 0), true);
    assert.equal(k.yaralar.length, 0);
    assert.equal(k.kaynak.alasim, 0, 'Çatlak Gövde 60 Alaşım');

    // Uret -> depo, tak -> yuva, sok -> depo.
    k.kaynak = { alasim: 500, cekirdek: 500, veri: 500, yakit: 0 };
    k.takili = [];
    assert.ok(modulUret(k, 'kondansator'));
    assert.deepEqual(k.depo, ['kondansator']);
    assert.ok(modulTak(k, 'kondansator'));
    assert.deepEqual(k.takili, ['kondansator']);
    assert.ok(modulSok(k, 'kondansator'));
    assert.deepEqual(k.depo, ['kondansator']);

    // Guc siniri: reaktorde REAKTOR_MIN pip kalmali (3+3 = 6 guc -> 4 pip kalir; 7. pip yok).
    assert.ok(modulTak(k, 'kondansator'));
    assert.ok(modulUret(k, 'kondansator') && modulTak(k, 'kondansator'), '6 güce kadar takılabilmeli');
    assert.ok(modulUret(k, 'suru'));
    assert.equal(modulTak(k, 'suru'), false, 'reaktör REAKTOR_MIN altına düşmemeli');

    // Yuva siniri.
    const y = yeniKayit();
    for (let i = 0; i < yuvaSayisi(y) + 1; i++) y.depo.push('zirh');
    for (let i = 0; i < yuvaSayisi(y) + 1; i++) modulTak(y, 'zirh');
    assert.equal(y.takili.length, yuvaSayisi(y), 'yuva sayısı aşılmamalı');
    assert.equal(tonajCarpani(24), 0.4, 'çok ağır gemi de yürür (taban 0.4)');
}

// --- 4b. Sefer baslangici: yakit, olcek, modul ve yara etkileri (SS11.2, SS12.2) ---
{
    const meta = yeniKayit();
    meta.derinlik = 3;
    meta.takili = ['zirh'];
    meta.yaralar = ['govde', 'taret', 'reaktor'];
    const w = createWorld(TOHUM, undefined, meta);
    assert.equal(w.phase, 'hangar', 'dünya hangarda doğmalı');
    const f = addFighter(w, 'p1', 'Pilot');
    addFighter(w, 'p2', 'Pilot 2');

    // Hangarda sim durur, savas niyeti islenmez.
    applyIntent(w, 'p1', { k: 'move', x: 99999, z: 0 });
    assert.equal(f.dest, null, 'hangarda uçuş niyeti işlenmemeli');

    const toplamOnce = w.beds.reduce((n, b) => n + b.total, 0);
    applyIntent(w, 'p1', { k: 'hangar', islem: 'sefer' });
    assert.equal(w.phase, 'running');
    assert.equal(meta.kaynak.yakit, yeniKayit().kaynak.yakit - B.YAKIT_BEDELI, 'yakıt ödenmeli');
    assert.equal(w.derinlik, 3);
    assert.ok(Math.abs(w.zorluk - zorlukCarpani(2, 3)) < 1e-9, 'zorluk §12.2');
    assert.ok(Math.abs(w.odul - odulCarpani(2, 3)) < 1e-9, 'ödül §12.2');
    const toplamSonra = w.beds.reduce((n, b) => n + b.total, 0);
    assert.ok(Math.abs(toplamSonra / toplamOnce - w.odul) < 0.05, 'yataklar ödülle ölçeklenmeli');
    assert.ok(Math.abs(w.rival!.ship.maxHull - B.KOVAN_GOVDE * w.zorluk) < 1e-6, 'rakip Kovan zorlukla');

    // Zirh x1.25, Catlak Govde x0.85.
    assert.ok(Math.abs(w.ship.maxHull - B.KOVAN_GOVDE * 1.25 * 0.85) < 1e-6, 'gövde modül ve yarayla');
    assert.equal(w.ship.hull, w.ship.maxHull);
    // Olu Reaktor Hatti: 10 -> 8 pip, dagitim sigdirilir.
    assert.equal(toplamPip(w.ship), B.REAKTOR_PIP - 2);
    const p = w.ship.power;
    assert.ok(p.motor + p.kalkan + p.silah + p.kapi <= toplamPip(w.ship), 'pip dağılımı sığmalı');
    // Kirik Taret: iskele taretine kenetlenilemez.
    const iskele = w.ship.posts.find(x => x.id === 'turret_p')!;
    assert.equal(iskele.kirik, true);
    f.pos = postWorldPos(w.ship, iskele);
    applyIntent(w, 'p1', { k: 'dock' });
    assert.notEqual(f.post, 'turret_p', 'kırık tarete kenetlenilmemeli');

    // Yakit yetmezse sefer yine baslar ama bir kademe sig.
    const fakir = yeniKayit();
    fakir.derinlik = 2;
    fakir.kaynak.yakit = 10;
    const w2 = createWorld(TOHUM, undefined, fakir);
    addFighter(w2, 'p1', 'Pilot');
    applyIntent(w2, 'p1', { k: 'hangar', islem: 'sefer' });
    assert.equal(w2.phase, 'running', 'yakıtsız da sefere çıkılmalı');
    assert.equal(w2.derinlik, 1, 'yakıtsız sefer bir kademe sığ');
    assert.equal(fakir.kaynak.yakit, 0);
}

// --- 4c. Sefer sonu: kaynak, sizinti, Derinlik, yaralar, iz (SS11) ---
{
    const k = yeniKayit();
    k.yaralar = ['ambar'];
    const alasimOnce = k.kaynak.alasim;
    const s1 = seferiKapat(k, true, { alasim: 50, cekirdek: 0, veri: 10, yakit: 0 }, 0.8, false, 7);
    assert.equal(s1.sizan, 5 + 1, 'Sızdıran Ambar %10');
    assert.equal(k.kaynak.alasim, alasimOnce + 45);
    assert.equal(k.derinlik, 2, 'kaçış +1 Derinlik');
    assert.equal(s1.yeniYaralar.length, 0, 'sağlam kaçış yara bırakmaz');

    const s2 = seferiKapat(k, true, { alasim: 0, cekirdek: 0, veri: 0, yakit: 0 }, 0.3, false, 7);
    assert.equal(s2.yeniYaralar.length, 1, 'yaralı kaçış 1 yara');

    const s3 = seferiKapat(k, false, { alasim: 99, cekirdek: 0, veri: 0, yakit: 0 }, 0, true, 7);
    assert.equal(s3.yeniYaralar.length, 3, 'enkazda kayıp 3 yara');
    assert.equal(s3.kazanilan.alasim, 0, 'kaçamayan kargo kazanmaz');
    assert.equal(k.derinlik, 2, 'kayıp -1 Derinlik');
    assert.equal(k.yaralar.length, 5);

    // Alti: en eskisi kalici ize doner, yara sayisi 5'te kalir.
    const s4 = seferiKapat(k, false, { alasim: 0, cekirdek: 0, veri: 0, yakit: 0 }, 0.9, false, 7);
    assert.ok(s4.ize >= 1, 'altıncı yara ize dönmeli');
    assert.equal(k.yaralar.length, B.YARA_MAKS);
    assert.ok(k.izler >= 1);
    assert.ok(modulEtkileri(k).govde < 1, 'iz gövdeyi kalıcı düşürür');

    // Belirlenimci: ayni tohum ayni yarayi verir.
    const a = yeniKayit(), b = yeniKayit();
    assert.deepEqual(seferiKapat(a, false, a.kaynak, 0, false, 123).yeniYaralar,
        seferiKapat(b, false, b.kaynak, 0, false, 123).yeniYaralar);
    assert.equal(k.derinlik >= 1 && k.derinlik <= B.DERINLIK_MAKS, true);
}

// --- 4d. Enkaz Modu (SS6.2) ---
{
    const w = govdesiz(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    w.ship.hull = 1;
    applyDamage(w, 'ship', 50);
    step(w, DT);
    assert.equal(w.phase, 'running', 'gövde sıfırı artık kayıp değil');
    assert.ok(w.ship.enkaz > 0, 'Enkaz Modu başlamalı');
    const once = { ...w.ship.pos };
    w.ship.dest = { x: w.ship.pos.x + 5000, z: w.ship.pos.z };
    run(w, 2);
    assert.ok(vec.dist(once, w.ship.pos) < 20, 'enkazda motorlar ölü');
    killFighter(w, f);
    assert.equal(f.respawn, B.ENKAZ_DOGUS, 'enkazda doğuş 40 sn');

    // %25'e tamir -> toparlanir.
    // Açık yarıklar sızdırır: tam eşiğe koyarsak aynı adımda altına düşer.
    w.ship.hull = w.ship.maxHull * (B.ENKAZ_ESIK + 0.01);
    step(w, DT);
    assert.equal(w.ship.enkaz, -1, 'Kovan toparlanmalı');

    // Tekrar sifir ve sure dolarsa sefer kaybi (gemi yine kaybolmaz).
    w.ship.hull = 0;
    step(w, DT);
    w.ship.enkaz = 0.01;
    step(w, DT);
    assert.equal(w.phase, 'lost');
    assert.ok(w.sonuc && w.sonuc.yeniYaralar.length === 3, 'enkazdan kayıp 3 yara');
}

// --- 4e. Konfig ve formasyon: yana guc (SS7, DarkOrbit) ---
{
    const w = bosluk(dunya());
    const f = addFighter(w, 'p1', 'Pilot');
    assert.equal(f.konfig, 'yuk', 'mürettebat Yük konfigiyle başlar (dalış)');
    assert.equal(kargoKapasitesi(w, f), Math.round(B.AVCI_KARGO * KONFIGLER.yuk.kargo));

    f.shield = f.maxShield / 2;
    applyIntent(w, 'p1', { k: 'konfig' });
    assert.equal(f.konfig, 'kavga');
    assert.ok(f.konfigT > 0, 'geçiş süresi başlamalı');
    assert.ok(Math.abs(f.shield / f.maxShield - 0.5) < 1e-9, 'kalkan ORANI korunmalı');
    assert.ok(Math.abs(f.maxShield - B.AVCI_KALKAN * KONFIGLER.kavga.kalkan) < 1e-6);
    applyIntent(w, 'p1', { k: 'konfig' });
    assert.equal(f.konfig, 'kavga', 'geçiş bitmeden tekrar değişmemeli');

    // Gecis boyunca silah susar.
    const r = w.rival!;
    const av = w.fighters[r.fighters[0]];
    r.ship.pos = { x: 60000, z: 60000 };
    av.ai = null; av.dest = null; f.dest = null;
    f.pos = { x: 0, z: 0 };
    av.pos = { x: B.AVCI_MENZIL * 0.5, z: 0 };
    applyIntent(w, 'p1', { k: 'lock', id: av.id });
    applyIntent(w, 'p1', { k: 'attack' });
    run(w, B.KONFIG_SURESI * 0.8);
    assert.equal(w.shots.filter(x => x.owner === 'p1').length, 0, 'geçişte ateş yok');
    run(w, B.KONFIG_SURESI);
    assert.ok(w.shots.some(x => x.owner === 'p1') || av.shield < av.maxShield, 'geçiş bitince ateş');

    // Formasyon: sirayla degisir, sarji var, Kalp +%20 can.
    const sira = FORMASYONLAR.map(x => x.id);
    applyIntent(w, 'p1', { k: 'formasyon', ad: 'kalp' });
    assert.equal(f.formasyon, 'kalp');
    assert.ok(Math.abs(f.maxHull - B.AVCI_GOVDE * 1.2) < 1e-6, 'Kalp +%20 can');
    applyIntent(w, 'p1', { k: 'formasyon' });
    assert.equal(f.formasyon, 'kalp', 'şarj dolmadan değişmemeli');
    run(w, B.FORMASYON_SARJ + 0.1);
    applyIntent(w, 'p1', { k: 'formasyon' });
    assert.equal(f.formasyon, sira[(sira.indexOf('kalp') + 1) % sira.length], 'V sıradakine geçer');
}

// --- 4f. GOD MODE: hangarda da çalışır, sefer kısayolları sonucu yazar ---
{
    const w = createWorld(TOHUM);
    addFighter(w, 'p1', 'Pilot');
    const a0 = w.meta.kaynak.alasim;
    applyIntent(w, 'p1', { k: 'god', islem: 'kaynak', n: 50 });
    assert.equal(w.meta.kaynak.alasim, a0 + 50, 'hangarda kaynak basılmalı');
    applyIntent(w, 'p1', { k: 'god', islem: 'derinlik', n: 99 });
    assert.equal(w.meta.derinlik, B.DERINLIK_MAKS);
    applyIntent(w, 'p1', { k: 'god', islem: 'sicra' });
    assert.equal(w.phase, 'hangar', 'sefer kısayolu hangarda işlememeli');
    applyIntent(w, 'p1', { k: 'god', islem: 'sifirla' });
    assert.equal(w.meta.derinlik, 1);
    assert.equal(w.meta.kaynak.alasim, a0, 'sıfırlama yeni kayda dönmeli');

    applyIntent(w, 'p1', { k: 'hangar', islem: 'sefer' });
    applyIntent(w, 'p1', { k: 'god', islem: 'ambar', n: 10 });
    applyIntent(w, 'p1', { k: 'god', islem: 'sicra' });
    assert.equal(w.phase, 'escaped');
    assert.ok(w.sonuc?.kacti, 'sıçrayınca sonuç yazılmalı');
    assert.ok(w.meta.kaynak.alasim > a0, 'çıkarılan ambar kayda geçmeli');
}

// --- 7a. Çekiliş: tohumdan 1-2 değiştirici, 3 farklı kart, imkânsız sözleşme yok ---
{
    const gorulen = new Set<string>();
    for (let s = 1; s <= 200; s++) {
        const d = degistiriciSec(s);
        assert.ok(d.length >= 1 && d.length <= 2 && new Set(d).size === d.length, `1-2 farklı değiştirici: ${d}`);
        d.forEach(x => gorulen.add(x));
    }
    assert.equal(gorulen.size, DEGISTIRICI_SIRA.length, 'her değiştirici çıkabilmeli');
    assert.deepEqual(createWorld(TOHUM).degistirici, createWorld(TOHUM).degistirici, 'aynı tohum aynı koşullar');
    for (let s = 1; s <= 60; s++) {
        const w = createWorld(s);
        const k = w.sozlesme.kartlar;
        assert.equal(new Set(k).size, 3, '3 farklı kart');
        const cek = w.beds.filter(b => arketip(b.kind).kaynak === 'cekirdek').reduce((n, b) => n + b.total, 0);
        if (k.includes('cekirdek')) assert.ok(cek >= B.SOZLESME_CEKIRDEK * 1.5, 'imkânsız çekirdek sözleşmesi');
    }
}

// --- 7b. Nebula: tarayıcı −%60, radar uzak temasları göremez ---
{
    const w = dunya();
    addFighter(w, 'p1', 'Pilot');
    const once = tarayiciMenzili(w);
    const p = { x: w.ship.pos.x + 2000, z: w.ship.pos.z };
    assert.equal(goruluyor(w, p), true, 'tarayıcı tabanı 2000 br ötesini görür');
    w.degistirici = ['nebula'];
    assert.ok(Math.abs(tarayiciMenzili(w) - once * B.NEBULA_TARAYICI) < 1e-6, 'Nebula tarayıcıyı −%60');
    assert.equal(goruluyor(w, p), false, 'nebulada uzak temas radarda görünmemeli');
}

// --- 7c. İyon Fırtınası: kalkanlar düşer, dolmaz, Kovan kalkanı da işlemez; sonra toparlanır ---
{
    const w = dunya();
    const f = addFighter(w, 'p1', 'Pilot');
    bosluk(w);
    w.debug.olumsuz = false;
    w.degistirici = ['iyon'];
    const bas = B.IYON_PERIYOT - B.IYON_SURESI;
    w.t = bas - 1;
    run(w, 0.5);
    assert.equal(f.shield, f.maxShield, 'fırtına öncesi kalkan dolu');
    run(w, 1);
    assert.ok(iyonAktif(w), 'fırtına başlamalı');
    assert.equal(f.shield, 0, 'fırtınada kalkan sıfır');
    assert.ok(w.log.some(l => l.msg.startsWith('İYON FIRTINASI')), 'fırtına anonsu');
    w.ship.mod = { ...w.ship.mod, kalkan: 0.5 };
    const h0 = w.ship.hull;
    applyDamage(w, 'ship', 1000);
    assert.equal(h0 - w.ship.hull, 1000, 'fırtınada Kalkan Jeneratörü işlemez');
    assert.equal(kalkanCarpani(w.ship, true), 1, 'fırtınada kalkan pip\'i işlemez');
    run(w, B.IYON_SURESI);
    assert.equal(iyonAktif(w), false, 'fırtına bitmeli');
    const s0 = f.shield;
    run(w, 2);
    assert.ok(f.shield > s0, 'fırtına sonrası kalkan dolmalı');
}

// --- 7d. Enkaz Tarlası: kayalar Kovan'ı durdurur, avcıyı değil; rakip kayayı dolanır ---
{
    const w = createWorld(TOHUM);
    w.degistirici = ['enkazTarlasi'];
    w.kayalar = kayaUret(w);
    assert.ok(w.kayalar.length >= 15, `kaya sayısı: ${w.kayalar.length}`);
    for (const k of w.kayalar) {
        const m = vec.dist(k.pos, w.star.pos);
        assert.ok(m + k.r <= B.COKUS_KADEMELERI[0].r, 'kayalar ilk halkanın içinde: doğuş kenarı temiz');
        assert.ok(Math.abs(m - w.gate.orbit.radius) >= B.KAPI_YARICAPI + k.r, 'Kapı bandı boş');
    }
    assert.ok(blockers(w, 'ship').some(b => b.id.startsWith('kaya')), 'Kovan kayaya çarpar');
    assert.ok(!blockers(w).some(b => b.id.startsWith('kaya')), 'avcı kayadan geçer');

    // Rakip Kovan, Kapı yolunun tam ortasındaki kayaya kafa kafaya gelir.
    w.phase = 'running';
    sabitle(w);
    w.debug.olumsuz = true;
    w.t = at(B.KAPI_ACILIS);
    const g = { ...w.gate.pos };
    const yon = vec.norm(vec.sub(g, w.star.pos));
    const r = w.rival!;
    r.ship.pos = vec.add(g, vec.scale(yon, 3000));
    r.ship.heading = vec.bearing(r.ship.pos, g);
    const kaya = { pos: vec.add(g, vec.scale(yon, 1700)), r: 300 };
    w.kayalar = [kaya];
    const engel = { id: 'k', pos: kaya.pos, heading: 0, halfLen: 0, radius: kaya.r };
    const halfLen = B.KOVAN_BOYU * B.KOVAN_KAPSUL_UZUNLUK, kr = B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP;
    let vardi = false;
    for (let i = 0; i < 150 / DT && !vardi; i++) {
        step(w, DT);
        const s = r.ship;
        for (let j = 0; j < 5; j++) {
            const t = (j / 4 - 0.5) * 2 * halfLen;
            const q = { x: s.pos.x + Math.sin(s.heading) * t, z: s.pos.z + Math.cos(s.heading) * t };
            const h = overlap(engel, q, kr);
            assert.ok(!h || h.depth < 1, `Kovan kayanın içine girmemeli: ${h?.depth}`);
        }
        vardi = vec.dist(s.pos, g) <= w.gate.radius;
    }
    assert.ok(vardi, 'rakip kayayı dolanıp Kapı\'ya varmalı');
}

// --- 7e. Sıcak Çekirdek: yataklar ×1.4, Çöküş, Kapı ve son %25 erken ---
{
    const w = createWorld(TOHUM);
    addFighter(w, 'p1', 'Pilot');
    w.degistirici = ['sicakCekirdek'];
    w.kayalar = [];
    const once = w.beds.map(b => b.total);
    applyIntent(w, 'p1', { k: 'hangar', islem: 'sefer' });
    w.beds.forEach((b, i) => assert.equal(b.total, Math.max(1, Math.round(once[i] * w.odul * B.SICAK_ZENGINLIK))));
    w.debug.olumsuz = true;
    const sure = B.SEFER_SURESI / B.SICAK_HIZ;
    assert.equal(seferSuresi(w), sure);
    assert.ok(Math.abs(timeLeft(w) - sure) < 1e-9, 'geri sayım kısalmalı');
    const k0 = B.COKUS_KADEMELERI[0];
    w.t = at(k0.at, sure) + B.KADEME_SURESI + 0.01;
    assert.equal(frontAt(w.t).stage, 0, 'normal seferde bu an ilk kademe bitmemiş');
    run(w, DT);
    assert.equal(w.collapse.stage, 1, 'Çöküş erken kapanmalı');
    w.t = at(B.KAPI_ACILIS, sure) + 0.01;
    run(w, DT);
    assert.equal(w.gate.open, true, 'Kapı erken açılmalı');
    w.t = sure - 0.02;
    run(w, 0.1);
    assert.equal(w.phase, 'lost', 'sefer erken bitmeli');
}

// --- 7f. Sözleşme seçimi, öncelik primi, rakibin Kapı yarışı ---
{
    const w = createWorld(TOHUM);
    addFighter(w, 'p1', 'Pilot');
    w.degistirici = [];
    w.kayalar = [];
    w.sozlesme.kartlar = ['oncu', 'enkaz', 'yagma'];
    const soz = (id: string) => applyIntent(w, 'p1', { k: 'hangar', islem: 'sozlesme', id });
    soz('cekirdek');
    assert.equal(w.sozlesme.secili, null, 'sunulmayan kart seçilemez');
    soz('oncu');
    assert.equal(w.sozlesme.secili, 'oncu');
    soz('oncu');
    assert.equal(w.sozlesme.secili, null, 'aynı karta basmak bırakır');
    soz('oncu');
    applyIntent(w, 'p1', { k: 'hangar', islem: 'sefer' });
    soz('enkaz');
    assert.equal(w.sozlesme.secili, 'oncu', 'seferde sözleşme değişmez');

    // Rakip Kapı'da bekliyor: pip'leri sürücüye aktarır, bizden önce sıçrar.
    sabitle(w);
    w.debug.olumsuz = true;
    w.t = at(B.KAPI_ACILIS);
    const r = w.rival!;
    const ids = [...r.fighters];
    r.ship.pos = { ...w.gate.pos };
    run(w, 1);
    assert.ok(r.sarj > 0, 'rakip şarja başlamalı');
    assert.equal(r.ship.power.kapi, 4, 'rakip pip\'leri Kapı sürücüsüne aktarmalı');
    run(w, B.KAPI_SARJI / (B.KAPI_TABAN + 4 * B.KAPI_ADIM) + 1);
    assert.equal(w.rakipSonu, 'kacti', 'rakip Kapı\'dan çıkmalı');
    assert.equal(w.rival, null);
    for (const id of ids) assert.equal(w.fighters[id], undefined, 'rakip avcılar da gitmeli');
    assert.equal(sozlesmeDurumu(w)!.durum, 'bozuk', 'Öncü bozuldu');
    const d0 = w.meta.derinlik;
    w.ship.hold = { alasim: 20, cekirdek: 0, veri: 0, yakit: 0 };
    applyIntent(w, 'p1', { k: 'god', islem: 'sicra' });
    assert.equal(w.sonuc!.oncelik, false, 'ikinci çıkana öncelik yok');
    assert.equal(w.sonuc!.sozlesme!.tamam, false);
    assert.equal(w.sonuc!.kazanilan.alasim, 20, 'primsiz ganimet');
    assert.equal(w.meta.derinlik, d0 + 1, 'ikinci çıkış +1 Derinlik');

    // İlk biz çıkarsak: öncelik +%15 ve Öncü +%35 → ×1.5, Derinlik +2.
    const w2 = createWorld(TOHUM);
    addFighter(w2, 'p1', 'Pilot');
    w2.sozlesme.kartlar = ['oncu', 'enkaz', 'yagma'];
    applyIntent(w2, 'p1', { k: 'hangar', islem: 'sozlesme', id: 'oncu' });
    applyIntent(w2, 'p1', { k: 'hangar', islem: 'sefer' });
    const d1 = w2.meta.derinlik;
    w2.ship.hold = { alasim: 20, cekirdek: 0, veri: 0, yakit: 0 };
    applyIntent(w2, 'p1', { k: 'god', islem: 'sicra' });
    assert.ok(w2.sonuc!.oncelik && w2.sonuc!.sozlesme!.tamam, 'ilk çıkan: öncelik + Öncü');
    assert.equal(w2.sonuc!.kazanilan.alasim, 30, '+%15 +%35');
    assert.equal(w2.meta.derinlik, d1 + 2, 'öncelikli çıkış +2 Derinlik');

    // Kanca Avı / Tam Yağma / Reaktör Çekirdeği; kaybedilen seferde bonus yok.
    const w3 = dunya();
    addFighter(w3, 'p1', 'Pilot');
    w3.sozlesme = { kartlar: ['enkaz', 'yagma', 'cekirdek'], secili: 'enkaz' };
    assert.equal(sozlesmeDurumu(w3)!.durum, 'acik');
    applyIntent(w3, 'p1', { k: 'god', islem: 'rakip' });
    run(w3, DT);
    assert.equal(w3.rakipSonu, 'enkaz');
    assert.equal(sozlesmeDurumu(w3)!.durum, 'tamam', 'rakip batınca Kanca Avı tamam');
    w3.sozlesme.secili = 'yagma';
    for (const b of w3.beds.slice(0, B.SOZLESME_YATAK - 1)) b.remaining = 0;
    assert.equal(sozlesmeDurumu(w3)!.durum, 'acik');
    w3.beds[B.SOZLESME_YATAK - 1].remaining = 0;
    assert.equal(sozlesmeDurumu(w3)!.durum, 'tamam', 'üç yatak boşalınca tamam');
    w3.sozlesme.secili = 'cekirdek';
    w3.ship.hold.cekirdek = B.SOZLESME_CEKIRDEK;
    assert.equal(sozlesmeDurumu(w3)!.durum, 'tamam');
    applyIntent(w3, 'p1', { k: 'god', islem: 'kaybet' });
    assert.equal(w3.sonuc!.sozlesme!.tamam, false, 'kaybedilen seferde sözleşme tutmaz');
    assert.equal(holdTotal(w3.sonuc!.kazanilan), 0);
}

console.log('✓ Sim kontrolü geçti (42 blok)');
