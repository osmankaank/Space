// Kenetlendiğin postun paneli (GDD §6.1).
//
// "Hiçbir sistem oyuncuya menü açtırıp oyunu durdurmaz" (§2.8): panel dünyanın
// üstünde bir katman, oyun akmaya devam eder. Post değiştirince içerik değişir,
// bir saniyelik iş.

import { B } from '../../shared/sim/balance';
import { RAFINERI, kalkanCarpani, kapiCarpani, motorCarpani, silahCarpani, tarayiciMenzili, toplamPip } from '../../shared/sim/posts';
import { KAYNAK_ADI } from '../../shared/sim/archetypes';
import type { Intent, Power, World } from '../../shared/sim/types';

const POST_ADI: Record<string, string> = {
    helm: 'DÜMEN',
    turret: 'TARET',
    reactor: 'REAKTÖR',
    scanner: 'TARAYICI',
    refinery: 'RAFİNERİ',
};

const PIP_ADI: Record<keyof Power, string> = {
    motor: 'MOTOR',
    kalkan: 'KALKAN',
    silah: 'SİLAH',
    kapi: 'KAPI SÜRÜCÜSÜ',
};

export class PostPanel {
    private root!: HTMLElement;
    private son = '';
    private gonder: (i: Intent) => void = () => {};

    init(parent: HTMLElement, gonder: (i: Intent) => void): void {
        this.gonder = gonder;
        this.root = document.createElement('div');
        this.root.className = 'ck-postpanel hidden';
        parent.appendChild(this.root);

        // Tek dinleyici: içerik her karede yeniden yazılabildiği için
        // düğmelere tek tek dinleyici bağlamak sızıntı olurdu.
        this.root.addEventListener('click', (e) => {
            const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
            if (!el) return;
            const [tip, a, b] = el.dataset.act!.split(':');
            if (tip === 'pip') this.gonder({ k: 'power', alan: a as keyof Power, delta: Number(b) });
            else if (tip === 'ref') this.gonder({ k: 'refine', kind: a as never });
            else if (tip === 'bot') this.gonder({ k: 'automat', post: a });
        });
    }

    update(w: World, myId: string): void {
        const me = w.fighters[myId];
        const post = me?.post ? w.ship.posts.find(p => p.id === me.post) : null;

        if (!post) {
            if (!this.root.classList.contains('hidden')) {
                this.root.classList.add('hidden');
                this.son = '';
            }
            return;
        }
        this.root.classList.remove('hidden');

        const govde = `<div class="ck-label">${POST_ADI[post.kind] ?? post.kind}</div>`
            + this.icerik(w, post.kind);
        if (govde === this.son) return;
        this.son = govde;
        this.root.innerHTML = govde;
    }

    private icerik(w: World, kind: string): string {
        switch (kind) {
            case 'reactor': return this.reaktor(w);
            case 'refinery': return this.rafineri(w);
            case 'scanner': return this.tarayici(w);
            case 'helm': return this.dumen(w);
            default: return `<div class="ck-pp-not">Sol tık: ateş. Mermi yolculuk süreli — hedefin önüne nişan al.</div>`;
        }
    }

    // ---- Reaktör: 10 pip, anlık kaydırma (§6.1) ----
    private reaktor(w: World): string {
        const P = w.ship.power;
        const toplam = toplamPip(w.ship);
        const kullanilan = P.motor + P.kalkan + P.silah + P.kapi;

        const etki: Record<keyof Power, string> = {
            motor: `hız ×${motorCarpani(w.ship).toFixed(2)}`,
            kalkan: `hasar −%${Math.round((1 - kalkanCarpani(w.ship)) * 100)}`,
            silah: `taret ×${silahCarpani(w.ship).toFixed(2)}`,
            kapi: `şarj ×${kapiCarpani(w.ship).toFixed(2)}`,
        };

        const satir = (a: keyof Power) => {
            const n = P[a];
            const pipler = Array.from({ length: toplam }, (_, i) =>
                `<b class="${i < n ? 'on' : ''}"></b>`).join('');
            return `<div class="ck-pp-row">
                <span>${PIP_ADI[a]}</span>
                <button data-act="pip:${a}:-1">−</button>
                <i class="ck-pips">${pipler}</i>
                <button data-act="pip:${a}:1">+</button>
                <u>${etki[a]}</u>
            </div>`;
        };

        return (['motor', 'kalkan', 'silah', 'kapi'] as (keyof Power)[]).map(satir).join('')
            + `<div class="ck-pp-not">${kullanilan}/${toplam} pip`
            + (w.ship.bonusPip ? ` · Güç Hücresi +${w.ship.bonusPip}` : '')
            + `</div>`;
    }

    // ---- Rafineri: kuyruk (§6.1) ----
    private rafineri(w: World): string {
        const dugmeler = RAFINERI.map(t => {
            const yeter = w.ship.hold[t.kaynak] >= t.maliyet;
            const dolu = w.ship.queue.length >= B.RAFINERI_KUYRUK;
            const tavan = t.kind === 'guc' && w.ship.bonusPip >= B.REAKTOR_MAKS_BONUS;
            const kapali = !yeter || dolu || tavan;
            return `<button class="ck-pp-job ${kapali ? 'off' : ''}" data-act="ref:${t.kind}">
                <b>${t.ad}</b>
                <i>${t.maliyet} ${KAYNAK_ADI[t.kaynak]} · ${t.sure} sn</i>
                <u>${t.aciklama}</u>
            </button>`;
        }).join('');

        const kuyruk = w.ship.queue.length
            ? w.ship.queue.map((j, i) => {
                const t = RAFINERI.find(x => x.kind === j.kind)!;
                const p = (1 - j.left / j.total) * 100;
                return `<div class="ck-pp-q">
                    <span>${i + 1}. ${t.ad}</span>
                    <em>${Math.ceil(j.left)} sn</em>
                    <div class="ck-bar"><i style="width:${p.toFixed(0)}%"></i></div>
                </div>`;
            }).join('')
            : `<div class="ck-pp-not">Kuyruk boş. Ham kargo harcarsan Kapı'dan çıkmaz — şimdi mi güçlen, sonra mı zenginleş?</div>`;

        return `<div class="ck-pp-jobs">${dugmeler}</div>${kuyruk}`;
    }

    // ---- Tarayıcı: menzil + otomat ataması (§6.1, §12.1) ----
    private tarayici(w: World): string {
        const menzil = Math.round(tarayiciMenzili(w));
        const yatak = w.beds.filter(b => !b.lost && b.remaining > 0).length;
        const tehlikeli = w.beds.filter(b => b.danger >= B.TEHLIKE_ESIGI).length;
        return `<div class="ck-pp-not">Menzil ${menzil} br · ${yatak} açık yatak`
            + (tehlikeli ? ` · <em class="uyari">${tehlikeli} yatak gürültülü</em>` : '')
            + `</div>${this.otomatlar(w)}`;
    }

    // ---- Dümen: gaz durumu + otomat ataması ----
    private dumen(w: World): string {
        const yarik = w.ship.breaches.length;
        return `<div class="ck-pp-not">`
            + `Gaz ×${w.ship.thrust.toFixed(2)} · Motor ×${motorCarpani(w.ship).toFixed(2)}`
            + (yarik ? ` · <em class="uyari">${yarik} yarık, hız −%${yarik * B.YARIK_HIZ_CEZASI * 100}</em>` : '')
            + `</div>${this.otomatlar(w)}`;
    }

    /** Boş postlara tek tıkla Otomat atanır (§12.1: "tarayıcıdan veya dümenden"). */
    private otomatlar(w: World): string {
        const oyuncu = Object.keys(w.fighters).length;
        const aktif = w.ship.posts.filter(p => p.bot).length;
        const tavan = Math.max(0, B.OTOMAT_TAVAN - oyuncu);

        const dugmeler = w.ship.posts.filter(p => !p.crew).map(p => {
            const kapali = !p.bot && aktif >= tavan;
            return `<button class="ck-pp-bot ${p.bot ? 'on' : ''} ${kapali ? 'off' : ''}" data-act="bot:${p.id}">
                ${POST_ADI[p.kind] ?? p.kind}${p.bot ? ' ✓' : ''}
            </button>`;
        }).join('');

        return `<div class="ck-pp-not">OTOMAT ${aktif}/${tavan} · %${B.OTOMAT_VERIM * 100} verim</div>`
            + `<div class="ck-pp-bots">${dugmeler || '<i>boş post yok</i>'}</div>`;
    }
}
