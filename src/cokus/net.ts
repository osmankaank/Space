// Sunucuya niyet gönderir, anlık görüntü alır (GDD §16.5).

import type { Intent, World } from '../../shared/sim/types';

export class CokusNet {
    private ws: WebSocket | null = null;
    myId = '';
    world: World | null = null;
    /** Son anlık görüntünün geliş zamanı (performance.now). */
    lastSnap = 0;
    connected = false;
    /** Kullanıcıya gösterilecek bağlantı durumu. */
    status: 'connecting' | 'connected' | 'down' = 'connecting';
    onStatus: (() => void) | null = null;
    /** Her anlık görüntüde tetiklenir — tahmin uzlaştırması buradan koşar. */
    onSnap: (() => void) | null = null;

    connect(url = `ws://${location.hostname}:3002`): void {
        // Zaten açık/açılmakta olan soket varsa ikincisini kurma — yeniden
        // bağlanma zamanlayıcısı üst üste binerse sunucuda hayalet avcı doğuyor.
        if (this.ws && this.ws.readyState <= WebSocket.OPEN) return;
        this.ws = new WebSocket(url);

        this.ws.onopen = () => {
            this.connected = true;
            this.setStatus('connected');
            const name = localStorage.getItem('cokus_name');
            if (name) this.send({ t: 'name', name });
            console.log('[Çöküş] Sunucuya bağlanıldı');
        };

        this.ws.onmessage = (e) => {
            const msg = JSON.parse(e.data);
            if (msg.t === 'welcome') {
                this.myId = msg.id;
            } else if (msg.t === 'snap') {
                this.world = msg.w;
                this.lastSnap = performance.now();
                this.onSnap?.();
            }
        };

        this.ws.onclose = () => {
            this.connected = false;
            this.world = null;
            this.setStatus('down');
            setTimeout(() => this.connect(url), 2000);
        };
    }

    private setStatus(s: 'connecting' | 'connected' | 'down'): void {
        if (this.status === s) return;
        this.status = s;
        this.onStatus?.();
    }

    private send(msg: unknown): void {
        if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
    }

    intent(i: Intent): void {
        this.send({ t: 'intent', i });
    }

    restart(yildiz?: string): void {
        this.send({ t: 'restart', yildiz });
    }

    get me() {
        return this.world?.fighters[this.myId] ?? null;
    }
}
