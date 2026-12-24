import { Kare, HAVA, Y } from './kare';
import { BOYA, GemiModel } from './gemiModel';
import { modullereCevir } from '../../shared/arena/izgara';
import { rakipUret } from '../../shared/arena/uretec';

const kare = new Kare(document.getElementById('tuval') as HTMLCanvasElement);
const q = new URLSearchParams(location.search);
if (q.has('vitrin')) {
    const sev = Number(q.get('vitrin') || 5), t = Number(q.get('t') ?? 1);
    kare.hava(HAVA[t % HAVA.length], t);
    const say = 3;
    for (let i = 0; i < say * 2; i++) {
        const m = new GemiModel(i < say ? BOYA.ben : i === 5 ? BOYA.dev : BOYA.rakip), p = rakipUret(sev, 0, t * 100 + i).plan, mo = modullereCevir(p);
        m.kur(mo);
        m.g.position.set(((i % say) - 1) * 175, Y, i < say ? 85 : -85);
        m.g.rotation.y = Math.PI;
        if (i === 4) m.durumYaz(mo, x => ({ parla: 0, yara: (x.id * 0.17) % 1, yangin: x.id % 5 === 0 ? 1 : 0, sus: x.id % 7 === 0 }));
        kare.sahne.add(m.g);
    }
    kare.uzak = Number(q.get('u') ?? 560); kare.egim = Number(q.get('e') ?? 0.56);
}
document.getElementById('boot')!.classList.add('gizli');
let son = performance.now();
const dongu = (s: number): void => { const dt = Math.min(0.05, (s - son) / 1000); son = s; kare.ciz(dt); requestAnimationFrame(dongu); };
requestAnimationFrame(dongu);
(window as unknown as { kare: Kare }).kare = kare;
