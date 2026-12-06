// Faz 0 dünya durumu. Sunucu bunu 20 Hz üretir, istemci bunu çizer.
// Three.js bağımlılığı SIFIR (GDD §16.4).

import type { Kaynak } from './archetypes';
import type { KovanKaydi, ModEtki, SeferSonucu } from './meta';
import type { V2 } from './vec';

export type PostKind = 'helm' | 'turret' | 'reactor' | 'scanner' | 'refinery';

export interface Post {
    id: string;
    kind: PostKind;
    /** Kovan gövdesine göre yerel ofset. */
    off: V2;
    /** Kenetlenmiş avcının id'si. */
    crew: string | null;
    /** Taret şarj sayacı. */
    cd: number;
    /** İnsan yoksa Otomat tutuyor olabilir — %55 verim (§12.1). */
    bot: boolean;
    /** Kırık Taret yarası (§11.1): kenetlenilemez, Otomat da oturamaz. */
    kirik: boolean;
}

/** Reaktörün 10 pip'i (§6.1). Toplam sabit; anlık kaydırılır. */
export interface Power {
    motor: number;
    kalkan: number;
    silah: number;
    kapi: number;
}

/** Gövde yarığı (§6.1): serbest avcı uçup kapatır. */
export interface Breach {
    id: string;
    /** Kovan gövdesine göre yerel ofset. */
    off: V2;
    /** 0-1 onarım ilerlemesi. */
    seal: number;
}

export type RefineKind = 'onarim' | 'guc' | 'yakit';

/** Rafineri kuyruğundaki iş (§6.1). */
export interface RefineJob {
    id: string;
    kind: RefineKind;
    /** Kalan saniye. */
    left: number;
    total: number;
}

/** Kimin tarafında: mürettebat, rakip mürettebat, yatak savunması. */
export type Faction = 'crew' | 'rival' | 'defense';

export interface Fighter {
    id: string;
    name: string;
    faction: Faction;
    pos: V2;
    heading: number;
    hull: number;
    maxHull: number;
    shield: number;
    maxShield: number;
    /** Kilitli hedefin id'si (avcı veya dron). */
    target: string | null;
    /**
     * Saldırı düğmesi açık mı. DarkOrbit'in temel ayrımı: KİLİTLEMEK ATEŞ
     * ETMEK DEĞİLDİR. Sol tık seçer, boşluk saldırıyı açar/kapatır. Menzil
     * dışına çıkınca kilit korunur, sadece silah susar.
     */
    firing: boolean;
    /** Silah şarj sayacı. */
    fireCd: number;
    /** İki hazır ayar (§7): yük (dalış) / kavga (temas). C ile değişir. */
    konfig: 'yuk' | 'kavga';
    /** Konfig geçişinde kalan saniye — bu sürede silah susar. */
    konfigT: number;
    /** DarkOrbit dron formasyonu (yana güç, §21). V ile değişir. */
    formasyon: string;
    formasyonCd: number;
    /** Roket şarj sayacı (Q). */
    rocketCd: number;
    /**
     * TEST kolaylığı, YALNIZCA bu avcı için: hız çarpanı ve ölümsüzlük.
     * Dünyada global tutulunca rakibin avcıları da hızlanıyordu.
     */
    debug: { hiz: number; olumsuz: boolean };
    /** Hasar aldıktan sonra kalkanın yenilenmeye başlaması için bekleme. */
    shieldCd: number;
    /** Cephane çarpanı: 1/2/3/4 (§7). */
    ammo: number;
    /** Rakip avcıları için yapay zekâ durumu. */
    ai: RivalAI | null;
    cargo: number;
    /** Kenetli olduğu post id'si, yoksa null. */
    post: string | null;
    dest: V2 | null;
    /** Taşıdığı kargonun türü — bir seferde tek tür. */
    cargoType: Kaynak | null;
    /** Onardığı gövde yarığının id'si. */
    repairing: string | null;
    /** Yağmaladığı yatak id'si. */
    salvaging: string | null;
    salvageT: number;
    dead: boolean;
    respawn: number;
}

export type StarType = 'sari' | 'turuncu' | 'kizil_dev' | 'beyaz' | 'mavi' | 'notron' | 'karadelik';

/** Merkezdeki yıldız. Koronası öldürür, ışığı sahneyi boyar. */
export interface Star {
    kind: StarType;
    ad: string;
    pos: V2;
    /**
     * GÖRSEL yarıçap — yıldız gök katmanında çizilir, çarpışması yok. Oyun
     * düzleminde bu yarıçapın içindeysen yıldızın ÜSTÜNDEN uçuyorsun.
     */
    radius: number;
    /** Bu yarıçapın içinde gövde hasarı (görsel diskten küçük: üstünden uçulur). */
    heatRadius: number;
    /** Korona içinde saniyede maks gövde oranı. */
    heatDps: number;
    renk: number;
    kor: number;
    isik: number;
    isikGuc: number;
}

/** Bir gövdenin çevresinde dairesel yörünge. Konum t'den analitik çıkar. */
export interface Orbit {
    /** 'star' veya gezegen id'si. */
    parent: string;
    radius: number;
    /** rad/sn; işaret dönüş yönü. */
    speed: number;
    phase: number;
}

export interface Planet {
    id: string;
    ad: string;
    kind: 'kayalik' | 'corak' | 'volkanik' | 'buzul' | 'okyanus' | 'gaz';
    /**
     * GÖRSEL yarıçap. Gezegen oyun düzleminin çok altındaki gök katmanında
     * çizilir, çarpışması yoktur; bu değer yalnızca çizim ve etrafındaki
     * yatakların yörünge mesafesi için.
     */
    radius: number;
    renk: number;
    renk2: number;
    /** 0 = halkasız; >0 ise halkanın dış yarıçapı = radius × bu. */
    halka: number;
    /** Prosedürel doku tohumu (istemci). */
    tohum: number;
    orbit: Orbit;
    pos: V2;
}

export interface Bed {
    id: string;
    /** Arketip kimliği (archetypes.ts). */
    kind: string;
    /** Konuşulabilir ad — GDD §14: "Şurada" değil, "Alfa Madeni". */
    name: string;
    /** Hangi gövdenin çevresinde döndüğü. */
    orbit: Orbit;
    pos: V2;
    remaining: number;
    total: number;
    /** Şu an kaç avcı yağmalıyor (istemci görseli için). */
    active: number;
    /**
     * Tehlike 0-100 (§8.1). Yağmaladıkça dolar, bıraktıkça söner. Rakip
     * tarayıcılarında yatağı parlatır ve 60'ı geçince savunma dronlarını
     * uyandırır — dronlar Faz 1 adım 3'te geliyor.
     */
    danger: number;
    /** Çöküş cephesi yuttu: artık yağmalanamaz. */
    lost: boolean;
}

/** Ambardaki ganimet, kaynak türüne göre (§11.2). */
export type Hold = Record<Kaynak, number>;

export interface Container {
    id: string;
    pos: V2;
    units: number;
    kaynak: Kaynak;
}

export interface Shot {
    id: string;
    faction: Faction;
    /** Ateşleyen (avcı id'si veya 'ship'/'rivalship'). */
    owner: string;
    pos: V2;
    vel: V2;
    life: number;
    damage: number;
    /** Görsel + hız/menzil sınıfı. */
    kind: ShotKind;
    /**
     * Güdümlü mermilerin hedefi (lazer, roket). Taret mermisi balistik: null.
     * Hedef kaybolursa mermi düz devam edip söner.
     */
    hedef: string | null;
    /** Lazerin cephane rengi (1-4); diğerlerinde 1. */
    ammo: number;
}

export type ShotKind = 'lazer' | 'roket' | 'taret';

/** Bu karede olan vuruşlar — istemci hasar sayısı ve kıvılcım için okur. */
export interface Hit {
    x: number;
    z: number;
    dmg: number;
    /** Kalkana mı girdi — kıvılcımın türü. */
    kalkan: boolean;
    /** Vurulanın id'si. */
    hedef: string;
    /** Ateş edenin id'si — hasar sayısının rengi (sen vurdun / seni vurdular). */
    kaynak: string;
    /** Lazer ıskaladı: dmg 0, ekranda "ISKA". */
    iska: boolean;
}

/** Yatağın savunma dronu (§8.1): tehlike 60'ı geçince uyanır. */
export interface Drone {
    id: string;
    bedId: string;
    pos: V2;
    heading: number;
    hull: number;
    maxHull: number;
    target: string | null;
    fireCd: number;
}

/** Rakip avcının davranış durumu (§10.3 avcı katmanı). */
export interface RivalAI {
    mod: 'yagma' | 'av' | 'donus' | 'bekle';
    hedef: string | null;
}

/** Rakip mürettebat (§10). Faz 1'de tek: Kancalar. */
export interface RivalCrew {
    id: string;
    ad: string;
    doktrin: 'saldirgan' | 'toplayici' | 'teknik' | 'mevzici' | 'sinsi';
    ship: Mothership;
    /** Filo katmanının hedefi. */
    hedefBed: string | null;
    /** Filo katmanı kararının yenilenme sayacı. */
    karar: number;
    /** Rakip avcıların id'leri. */
    fighters: string[];
    /** Kapı şarjı (sn): rakip de Kapı'dan çıkar, ilk çıkan öncelik primini alır (§5.1). */
    sarj: number;
}

export interface Mothership {
    pos: V2;
    heading: number;
    hull: number;
    maxHull: number;
    dest: V2 | null;
    posts: Post[];
    /** Ambar — Kapı'dan çıkarsa kalıcı olur (§8.2). */
    hold: Hold;
    /** Çarpma sonrası düşen, zamanla toparlanan gaz oranı (0-1). */
    thrust: number;
    /** Histerezisli dönüş yönü kilidi: -1 / 0 / +1. */
    turnDir: number;
    /** Reaktör dağılımı (§6.1). */
    power: Power;
    /** Rafineride üretilmiş kalıcı ek pip (Güç Hücresi). */
    bonusPip: number;
    /** Gövde yarıkları. */
    breaches: Breach[];
    /** Kaç hasar eşiği tetiklendi — onarılınca geri kurulur. */
    breachSeq: number;
    /** Rafineri kuyruğu. */
    queue: RefineJob[];
    /** Rafinerinin ürettiği Sıçrama Yakıtı: Kapı şarjından düşen saniye. */
    gateBonus: number;
    /** Kalıcı modül ve yaraların bu seferdeki etkisi (§6.3, §11.1). */
    mod: ModEtki;
    /** Enkaz Modu'nda kalan saniye (§6.2); -1 = değil. */
    enkaz: number;
}

export interface Collapse {
    radius: number;
    /** Tamamlanan kademe sayısı. */
    stage: number;
    /** Sonraki kapanmaya kalan saniye; uyarı penceresi dışındaysa -1. */
    warning: number;
}

export interface Gate {
    /** Kapı da yıldızın çevresinde döner. */
    orbit: Orbit;
    pos: V2;
    radius: number;
    charge: number;
    open: boolean;
}

export interface LogEntry {
    t: number;
    msg: string;
}

/** hangar: sefer öncesi (Kovan tamiri, modüller); sonra running → escaped/lost. */
export type Phase = 'hangar' | 'running' | 'escaped' | 'lost';

/** Sistem değiştiricisi (§13.2): her sefer 1-2 tanesi aktif. */
export type Degistirici = 'nebula' | 'iyon' | 'oluYildiz' | 'enkazTarlasi' | 'sicakCekirdek';

/** Sözleşme (§13.3): kalkıştan önce 3 karttan biri seçilir. */
export type SozlesmeTur = 'cekirdek' | 'yagma' | 'oncu' | 'enkaz';

/** Enkaz Tarlası kayası: yalnız Kovan'ları durdurur. */
export interface Kaya {
    pos: V2;
    r: number;
}

export interface World {
    t: number;
    phase: Phase;
    star: Star;
    planets: Planet[];
    ship: Mothership;
    /** Yatak savunma dronları. */
    drones: Drone[];
    /** Rakip mürettebat (§10). Faz 1: tek. */
    rival: RivalCrew | null;
    fighters: Record<string, Fighter>;
    beds: Bed[];
    containers: Container[];
    shots: Shot[];
    /** Yalnızca bu tick'te geçerli; her adımın başında temizlenir. */
    hits: Hit[];
    collapse: Collapse;
    gate: Gate;
    /** Sefer bitince Kapı'dan çıkarılan ganimet. */
    extracted: Hold;
    /** Kovan'ın kalıcı kaydı (§11) — hangarda değişir, sefer sonunda güncellenir. */
    meta: KovanKaydi;
    /** Son seferin dökümü (sonuç ekranı). */
    sonuc: SeferSonucu | null;
    /** Bu seferin Derinliği (yakıtsız sefer bir kademe sığ), zorluk ve ödül (§12.2). */
    derinlik: number;
    zorluk: number;
    odul: number;
    /** Sistemin prosedürel tohumu. */
    seed: number;
    /** Bu seferin değiştiricileri (§13.2) — tohumdan, hangarda görünür. */
    degistirici: Degistirici[];
    /** Enkaz Tarlası kayaları; değiştirici yoksa boş. */
    kayalar: Kaya[];
    /** Hangarda sunulan 3 kart ve seçilen (§13.3). */
    sozlesme: { kartlar: SozlesmeTur[]; secili: SozlesmeTur | null };
    /** Rakip Kovan'ın akıbeti: batırıldı ya da Kapı'dan bizden önce çıktı. */
    rakipSonu: 'enkaz' | 'kacti' | null;
    /**
     * TEST kolaylığı: hız çarpanları. Sim'de tutuluyor ki sunucu ile istemci
     * tahmini aynı değeri görsün — istemcide çarpsak tahmin anında ayrışırdı.
     */
    debug: { kovan: number; olumsuz: boolean };
    log: LogEntry[];
    nextId: number;
}

// ---- Niyetler (istemci → sunucu) ----

export type Intent =
    | { k: 'move'; x: number; z: number }
    /** Yakın posta kenetlen, kenetliyse ayrıl (E). */
    | { k: 'dock' }
    /** Yakın yatakta yağmayı başlat/durdur. */
    | { k: 'salvage' }
    /** Taret postundayken bir noktaya ateş. */
    | { k: 'fire'; x: number; z: number }
    /** Hedef kilitle / bırak (§7: sol tık). */
    | { k: 'lock'; id: string | null }
    /** Cephane tipi: 1-4 (§7). */
    | { k: 'ammo'; n: number }
    /** Saldırıyı aç/kapat (boşluk). `on` verilmezse ters çevirir. */
    | { k: 'attack'; on?: boolean }
    /** Kilitli hedefe roket (Q). */
    | { k: 'rocket' }
    /** Reaktörde bir alana pip aktar (§6.1). */
    | { k: 'power'; alan: keyof Power; delta: number }
    /** Rafineriye iş ekle. */
    | { k: 'refine'; kind: RefineKind }
    /** Boş bir posta Otomat ata / kaldır (§12.1). */
    | { k: 'automat'; post: string }
    /** TEST: yalnız kendi avcın ve kendi Kovan'ın için hız / ölümsüzlük. */
    | { k: 'debug'; avci?: number; kovan?: number; olumsuz?: boolean }
    /** Konfig değiştir (C, §7). */
    | { k: 'konfig' }
    /** Formasyon değiştir (V). `ad` yoksa sıradaki. */
    | { k: 'formasyon'; ad?: string }
    /** Hangar işlemleri (§11) — yalnızca hangar fazında. */
    | { k: 'hangar'; islem: 'onar'; i: number }
    | { k: 'hangar'; islem: 'uret' | 'tak' | 'sok' | 'sozlesme'; id: string }
    | { k: 'hangar'; islem: 'sefer' }
    /** GOD MODE (test paneli): her fazda çalışır, kalıcı kaydı da değiştirir. */
    | { k: 'god'; islem: TanriIslem; n?: number };

export type TanriIslem =
    // kalıcı kayıt — hangarda da çalışır
    | 'sifirla' | 'kaynak' | 'derinlik' | 'moduller' | 'yaraEkle' | 'yaraSil'
    // yalnızca sefer sırasında
    | 'zaman' | 'kapi' | 'sicra' | 'kaybet' | 'enkaz' | 'onar' | 'ambar' | 'kargo'
    | 'dronlar' | 'rakip' | 'sarj'
    // hangarda: n. değiştiriciyi aç/kapat
    | 'degistirici';
