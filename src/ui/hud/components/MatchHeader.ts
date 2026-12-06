// ============================================================================
// MatchHeader — Timer + team ticket display
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';
import { formatTime } from '@/utils';

export class MatchHeader extends HUDComponent {
  private cachedTime = 0;
  private cachedEarth = 0;
  private cachedMars = 0;
  private lastUpdate = 0;

  private timerEl!: HTMLElement;
  private earthEl!: HTMLElement;
  private marsEl!: HTMLElement;

  init(): void {
    this.container = document.createElement('div');
    this.container.className = 'hud-match-header';

    this.container.innerHTML = `
      <div class="mh-team mh-team--earth">
        <span class="mh-team-label">EARTH</span>
        <span class="mh-team-tickets">100</span>
      </div>
      <div class="mh-timer">20:00</div>
      <div class="mh-team mh-team--mars">
        <span class="mh-team-tickets">100</span>
        <span class="mh-team-label">MARS</span>
      </div>
    `;

    const hud = document.getElementById('hud');
    if (hud) hud.appendChild(this.container);

    this.timerEl = this.container.querySelector('.mh-timer') as HTMLElement;
    this.earthEl = this.container.querySelector('.mh-team--earth .mh-team-tickets') as HTMLElement;
    this.marsEl = this.container.querySelector('.mh-team--mars .mh-team-tickets') as HTMLElement;

    this.isInitialized = true;
    this.markDirty();
  }

  subscribeEvents(): void {
    this.eventBus.on(GameEvents.MATCH_TIMER_UPDATE, this.onTimer.bind(this));
    this.eventBus.on(GameEvents.TICKETS_UPDATE, this.onTickets.bind(this));
  }

  private onTimer(seconds: number): void {
    const now = Date.now();
    if (now - this.lastUpdate >= 1000 || Math.abs(seconds - this.cachedTime) > 2) {
      this.cachedTime = seconds;
      this.lastUpdate = now;
      this.markDirty();
    }
  }

  private onTickets(data: { earthTickets: number; marsTickets: number }): void {
    if (data.earthTickets !== this.cachedEarth || data.marsTickets !== this.cachedMars) {
      this.cachedEarth = data.earthTickets;
      this.cachedMars = data.marsTickets;
      this.markDirty();
    }
  }

  render(): void {
    if (!this.isInitialized) return;

    this.timerEl.textContent = formatTime(this.cachedTime);
    this.earthEl.textContent = this.cachedEarth.toString();
    this.marsEl.textContent = this.cachedMars.toString();

    this.earthEl.classList.toggle('mh-tickets-low', this.cachedEarth < 20);
    this.marsEl.classList.toggle('mh-tickets-low', this.cachedMars < 20);
  }

  dispose(): void {
    this.container?.parentElement?.removeChild(this.container);
  }
}
