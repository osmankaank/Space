// ============================================================================
// NotificationPanel — System notification log
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';

const MAX_ENTRIES = 6;
const ENTRY_LIFETIME = 4000; // ms
const FADE_TIME = 300;

export class NotificationPanel extends HUDComponent {
  private entries: { el: HTMLElement; timer: ReturnType<typeof setTimeout> }[] = [];
  private lastMessage = '';

  init(): void {
    this.container = document.createElement('div');
    this.container.className = 'hud-notifications';

    const hud = document.getElementById('hud');
    if (hud) hud.appendChild(this.container);

    this.isInitialized = true;
  }

  subscribeEvents(): void {
    this.eventBus.on(GameEvents.UI_NOTIFICATION, this.onNotification.bind(this));
  }

  /** Public helper so other systems can call directly. */
  notify(message: string, type?: string): void {
    this.onNotification({ message, type });
  }

  private onNotification(data: { message: string; type?: string }): void {
    // Deduplicate consecutive identical messages
    if (data.message === this.lastMessage && this.entries.length > 0) return;
    this.lastMessage = data.message;

    const el = document.createElement('div');
    el.className = `notif-entry${data.type ? ' ' + data.type : ''}`;
    el.textContent = data.message;

    this.container.prepend(el);

    const timer = setTimeout(() => {
      el.classList.add('removing');
      setTimeout(() => {
        el.remove();
        this.entries = this.entries.filter(e => e.el !== el);
        if (this.entries.length === 0) this.lastMessage = '';
      }, FADE_TIME);
    }, ENTRY_LIFETIME);

    this.entries.unshift({ el, timer });

    while (this.entries.length > MAX_ENTRIES) {
      const old = this.entries.pop()!;
      clearTimeout(old.timer);
      old.el.remove();
    }
  }

  render(): void { /* DOM manipulated directly on events */ }

  dispose(): void {
    this.entries.forEach(e => { clearTimeout(e.timer); e.el.remove(); });
    this.entries = [];
    this.container?.parentElement?.removeChild(this.container);
  }
}
