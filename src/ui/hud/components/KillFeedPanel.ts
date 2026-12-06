// ============================================================================
// KillFeedPanel — Kill/death notification feed
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';
import type { TeamType } from '@/types';

const MAX_ENTRIES = 5;
const ENTRY_LIFETIME = 5000; // ms

export class KillFeedPanel extends HUDComponent {
  private entries: { el: HTMLElement; timer: ReturnType<typeof setTimeout> }[] = [];

  init(): void {
    this.container = document.createElement('div');
    this.container.className = 'hud-killfeed';

    const hud = document.getElementById('hud');
    if (hud) hud.appendChild(this.container);

    this.isInitialized = true;
  }

  subscribeEvents(): void {
    this.eventBus.on(GameEvents.UI_KILL_FEED, this.onKill.bind(this));
  }

  private onKill(data: { killer: string; victim: string; killerTeam: TeamType }): void {
    const el = document.createElement('div');
    el.className = 'kf-entry';
    el.innerHTML = `
      <span class="kf-killer ${data.killerTeam}">${this.escapeHTML(data.killer)}</span>
      <span class="kf-icon">▸</span>
      <span class="kf-victim">${this.escapeHTML(data.victim)}</span>
    `;

    this.container.prepend(el);

    // Schedule removal
    const timer = setTimeout(() => {
      el.classList.add('removing');
      setTimeout(() => {
        el.remove();
        this.entries = this.entries.filter(e => e.el !== el);
      }, 400);
    }, ENTRY_LIFETIME);

    this.entries.unshift({ el, timer });

    // Cap entries
    while (this.entries.length > MAX_ENTRIES) {
      const old = this.entries.pop()!;
      clearTimeout(old.timer);
      old.el.remove();
    }
  }

  private escapeHTML(s: string): string {
    return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
  }

  render(): void { /* DOM manipulated directly on events */ }

  dispose(): void {
    this.entries.forEach(e => { clearTimeout(e.timer); e.el.remove(); });
    this.entries = [];
    this.container?.parentElement?.removeChild(this.container);
  }
}
