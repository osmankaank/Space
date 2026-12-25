// Denetim ve ölçüm için: dengi olan kaptan gemisi bir muhafızla dövüşür. Oyunda kullanılmaz (kontrol.ts, tools/muhafiz.mts).

import { adim, beceri, gemiEkle, kilitle, objDusmanDogur, saldir, sistemKur, type Dunya, type Gemi } from './dunya';
import { KAPTANLAR, beyinKur, dovus, kaptanKaydi, type KaptanCevre } from './kaptan';
import { HANEDANLAR } from './hanedan';
import { acikKareler } from './kayit';
import { yapiHesapla } from './parca';
import { zarci } from './sistem';
import { ucusAdimi } from './ucus';

const dt = 1 / 20;
/**
 * `kacan`: işaretli alandan çıkarak dövüşür; değilse yerinde durup ateş eder. Gemi oyundaki gibi uçar: ivmelenir, döner. Her tohum o hanedanın başka bir kaptanının dizilimidir.
 * Karkas Çapa'sını kullanır, öbür V'ler katılmaz.
 */
export function dovusturet(ad: string, yer: number, sv: number, kacan: boolean, tohum: number, kat = 1, gemi = 4, vurus = 1): { kazandi: boolean; sure: number; can: number } {
    const l = KAPTANLAR.filter(q => HANEDANLAR[q.hanedan].gemi === gemi), kp = l[tohum % l.length], k = kaptanKaydi(kp, sv), zar = zarci(tohum), w: Dunya = sistemKur({ tohum, seviye: yer, tur: 'savas', boss: ad, bos: true, muhafiz: false, zar: tohum, biyom: 'yok', merkezX: 0, merkezZ: 0, yariCap: 3_200 } as never);
    const g: Gemi = gemiEkle(w, 'a', 'A', yapiHesapla(k.gemi, k.parcalar, k.izgara, acikKareler(k), k.cubuk));
    g.gemiId = k.gemi;
    const d = objDusmanDogur(w, 'boss', g.x + 420, g.z, 'a');
    d.can = d.maxCan *= kat;
    d.hasar *= vurus;
    const b = beyinKur({ ...kp, huy: 'kurnaz' }, zar);
    const niyet = (n: Parameters<KaptanCevre['niyet']>[0]) => {
        if (n.t === 'git') g.hedef = { x: n.x, z: n.z }; else if (n.t === 'kilit') kilitle(w, g, n.id); else if (n.t === 'saldir') saldir(w, g, n.ac); else if (n.t === 'beceri') beceri(w, g, n.i);
        else if (n.t === 'gemiV' && g.gemiId === 4) { g.vAktif = !g.vAktif; g.vCd = 2; }   // Çapa; öbür V'ler ölçüme katılmaz
    };
    let t = 0;
    for (; t < 180 && !d.olu && !g.olu; t += dt) {
        if (Math.round(t * 20) % 4 === 0) {
            const h = d.mh?.suru?.map(id => w.dusmanlar.find(q => q.id === id && !q.olu)).find(q => q) ?? d;
            if (kacan) {
                if ((b.donT -= 0.2) <= 0) { b.donT = 2 + zar() * 3; b.don = b.don === 1 ? -1 : 1; }
                dovus(b, { g, w, zar, niyet } as unknown as KaptanCevre, h);
            } else { niyet({ t: 'kilit', id: d.id }); if (!g.saldiri) niyet({ t: 'saldir', ac: true }); for (let i = 1; i < 4; i++) niyet({ t: 'beceri', i }); }
        }
        w.olaylar.length = 0;
        if (g.vCd > 0) g.vCd = Math.max(0, g.vCd - dt);
        if (g.vAktif) { g.hedef = null; g.vx = g.vz = g.hiz = 0; } else ucusAdimi([], g, dt, { scHiz: 1, direnc: 0, kavga: true, hedef: null, bak: g.saldiri && !d.olu ? d : null });
        adim(w, dt, true);
    }
    return { kazandi: d.olu, sure: t, can: Math.max(0, g.can + g.kalkan) / (g.yapi.maxCan + g.yapi.maxKalkan) };
}
