// ============================================================================
// EconomyPanel — Credits, Uridium, XP bar
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';
import { formatNumber } from '@/utils';
import type { PlayerEntity } from '@/types';

export class EconomyPanel extends HUDComponent {
  private cachedCredits = 0;
  private cachedUridium = 0;
  private cachedXP = 0;
  private cachedLevel = 1;

  private creditsEl!: HTMLElement;
  private uridiumEl!: HTMLElement;
  private xpFill!: HTMLElement;
  private xpText!: HTMLElement;

  init(): void {
    this.container = document.createElement('div');
    this.container.className = 'hud-economy';

    this.container.innerHTML = `
      <div class="eco-currencies">
        <div class="eco-row">
          <span class="eco-label eco-label--credits">CRD</span>
          <span class="eco-value eco-credits-val">0</span>
        </div>
        <div class="eco-row">
          <span class="eco-label eco-label--uridium">URI</span>
          <span class="eco-value eco-uridium-val">0</span>
        </div>
      </div>
      <div class="eco-xp">
        <div class="eco-xp-track"><div class="eco-xp-fill"></div></div>
        <span class="eco-xp-text">0 / 1000 XP</span>
      </div>
    `;

    const hud = document.getElementById('hud');
    if (hud) hud.appendChild(this.container);

    this.creditsEl = this.container.querySelector('.eco-credits-val') as HTMLElement;
    this.uridiumEl = this.container.querySelector('.eco-uridium-val') as HTMLElement;
    this.xpFill = this.container.querySelector('.eco-xp-fill') as HTMLElement;
    this.xpText = this.container.querySelector('.eco-xp-text') as HTMLElement;

    this.isInitialized = true;
    this.markDirty();
  }

  subscribeEvents(): void {
    this.eventBus.on(GameEvents.CREDITS_CHANGE, this.onCredits.bind(this));
    this.eventBus.on(GameEvents.PLAYER_STATS, this.onStats.bind(this));
  }

  private onCredits(data: { credits?: number; uridium?: number }): void {
    let changed = false;
    if (data.credits !== undefined && data.credits !== this.cachedCredits) { this.cachedCredits = data.credits; changed = true; }
    if (data.uridium !== undefined && data.uridium !== this.cachedUridium) { this.cachedUridium = data.uridium; changed = true; }
    if (changed) this.markDirty();
  }

  private onStats(player: PlayerEntity): void {
    let changed = false;
    if (player.credits !== this.cachedCredits) { this.cachedCredits = player.credits; changed = true; }
    if (player.uridium !== undefined && player.uridium !== this.cachedUridium) { this.cachedUridium = player.uridium; changed = true; }
    if (player.experience !== this.cachedXP || player.level !== this.cachedLevel) {
      this.cachedXP = player.experience;
      this.cachedLevel = player.level;
      changed = true;
    }
    if (changed) this.markDirty();
  }

  render(): void {
    if (!this.isInitialized) return;

    this.creditsEl.textContent = formatNumber(this.cachedCredits);
    this.uridiumEl.textContent = formatNumber(this.cachedUridium);

    const maxXP = this.cachedLevel * 1000;
    const pct = Math.min(100, (this.cachedXP / maxXP) * 100);
    this.xpFill.style.width = `${pct}%`;
    this.xpText.textContent = `${Math.floor(this.cachedXP)} / ${maxXP} XP`;
  }

  dispose(): void {
    this.container?.parentElement?.removeChild(this.container);
  }
}
