// ============================================================================
// EconomyPanel - Credits, Uridium, and XP Bar display
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';
import { formatNumber } from '@/utils';
import type { PlayerEntity } from '@/types';

/**
 * EconomyPanel displays player economy stats:
 * - Credits (gold currency)
 * - Uridium (premium currency)
 * - XP bar with level progression
 */
export class EconomyPanel extends HUDComponent {
  // Cached state
  private cachedCredits: number = 0;
  private cachedUridium: number = 0;
  private cachedXP: number = 0;
  private cachedLevel: number = 1;

  // DOM elements
  private creditsValue!: HTMLElement;
  private uridiumValue!: HTMLElement;
  private expBar!: HTMLElement;
  private expText!: HTMLElement;

  init(): void {
    this.createDOM();
    this.isInitialized = true;
  }

  private createDOM(): void {
    // Find or create container
    const existingContainer = document.querySelector('.hud-economy-panel');
    if (existingContainer) {
      this.container = existingContainer as HTMLElement;
    } else {
      this.container = document.createElement('div');
      this.container.className = 'hud-economy-panel';
      
      // Position: Bottom-right of modern HUD bar
      const hudMainBar = document.querySelector('.hud-modern-bar');
      if (hudMainBar) {
        hudMainBar.appendChild(this.container);
      } else {
        // Fallback: append to #hud
        const hud = document.getElementById('hud');
        if (hud) hud.appendChild(this.container);
      }
    }

    // Build HTML structure
    this.container.innerHTML = `
      <div class="economy-panel__currencies">
        <div class="economy-panel__currency economy-panel__currency--credits">
          <span class="economy-panel__icon">💰</span>
          <span class="economy-panel__value" id="credits-value">0</span>
        </div>
        <div class="economy-panel__currency economy-panel__currency--uridium">
          <span class="economy-panel__icon">💎</span>
          <span class="economy-panel__value" id="uridium-value">0</span>
        </div>
      </div>
      <div class="economy-panel__xp">
        <div class="economy-panel__xp-bar-container">
          <div class="economy-panel__xp-bar" id="exp-bar"></div>
          <span class="economy-panel__xp-text" id="exp-text">0 / 1000 XP</span>
        </div>
      </div>
    `;

    // Cache DOM references
    this.creditsValue = this.container.querySelector('#credits-value')!;
    this.uridiumValue = this.container.querySelector('#uridium-value')!;
    this.expBar = this.container.querySelector('#exp-bar')!;
    this.expText = this.container.querySelector('#exp-text')!;

    // Initial render
    this.markDirty();
  }

  subscribeEvents(): void {
    // Listen for economy changes
    this.eventBus.on(GameEvents.CREDITS_CHANGE, this.handleCreditsChange.bind(this));
    
    // Listen for player stats updates (for XP)
    this.eventBus.on('ui:update_stats', this.handlePlayerStatsUpdate.bind(this));
    this.eventBus.on(GameEvents.PLAYER_STATS, this.handlePlayerStatsUpdate.bind(this));
  }

  private handleCreditsChange(data: { credits?: number; uridium?: number }): void {
    let changed = false;

    if (data.credits !== undefined && data.credits !== this.cachedCredits) {
      this.cachedCredits = data.credits;
      changed = true;
    }

    if (data.uridium !== undefined && data.uridium !== this.cachedUridium) {
      this.cachedUridium = data.uridium;
      changed = true;
    }

    if (changed) {
      this.markDirty();
    }
  }

  private handlePlayerStatsUpdate(player: PlayerEntity): void {
    let changed = false;

    // Update credits if not set via CREDITS_CHANGE event
    if ((player as any).credits !== undefined && (player as any).credits !== this.cachedCredits) {
      this.cachedCredits = (player as any).credits;
      changed = true;
    }

    // Update uridium
    if ((player as any).uridium !== undefined && (player as any).uridium !== this.cachedUridium) {
      this.cachedUridium = (player as any).uridium;
      changed = true;
    }

    // Update XP
    if (player.experience !== this.cachedXP || player.level !== this.cachedLevel) {
      this.cachedXP = player.experience;
      this.cachedLevel = player.level;
      changed = true;
    }

    if (changed) {
      this.markDirty();
    }
  }

  render(): void {
    if (!this.isInitialized) return;

    // Update credits
    this.creditsValue.textContent = formatNumber(this.cachedCredits);

    // Update uridium
    this.uridiumValue.textContent = formatNumber(this.cachedUridium);

    // Update XP bar
    const maxXP = this.cachedLevel * 1000;
    const xpPercent = Math.min(100, (this.cachedXP / maxXP) * 100);
    this.expBar.style.width = `${xpPercent}%`;
    this.expText.textContent = `${Math.floor(this.cachedXP)} / ${maxXP} XP`;
  }

  dispose(): void {
    // Remove event listeners (EventBus handles this automatically)
    
    // Remove DOM
    if (this.container && this.container.parentElement) {
      this.container.parentElement.removeChild(this.container);
    }
  }
}
