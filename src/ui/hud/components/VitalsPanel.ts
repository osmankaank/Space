// ============================================================================
// VitalsPanel - Health, Shield, Ship Portrait, Level Badge
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';
import type { PlayerEntity } from '@/types';

/**
 * VitalsPanel displays player vitals:
 * - Health bar with percentage and value
 * - Shield bar with percentage and value
 * - Ship portrait/icon
 * - Level badge
 */
export class VitalsPanel extends HUDComponent {
  // Cached state
  private cachedHealth: number = 0;
  private cachedMaxHealth: number = 1;
  private cachedShield: number = 0;
  private cachedMaxShield: number = 1;
  private cachedLevel: number = 1;
  private cachedShipType: string = '';

  // DOM elements
  private healthBar!: HTMLElement;
  private healthValue!: HTMLElement;
  private shieldBar!: HTMLElement;
  private shieldValue!: HTMLElement;
  private levelBadge!: HTMLElement;
  private shipPortrait!: HTMLElement;

  init(): void {
    this.createDOM();
    this.isInitialized = true;
  }

  private createDOM(): void {
    // Find or create container
    const existingContainer = document.querySelector('.hud-vitals-panel');
    if (existingContainer) {
      this.container = existingContainer as HTMLElement;
    } else {
      this.container = document.createElement('div');
      this.container.className = 'hud-vitals-panel';
      
      // Position: Center of modern HUD bar
      const hudMainBar = document.querySelector('.hud-modern-bar');
      if (hudMainBar) {
        hudMainBar.appendChild(this.container);
      } else {
        const hud = document.getElementById('hud');
        if (hud) hud.appendChild(this.container);
      }
    }

    // Build HTML structure
    this.container.innerHTML = `
      <div class="vitals-panel__portrait-container">
        <div class="vitals-panel__portrait" id="ship-portrait">
          <div class="vitals-panel__portrait-placeholder">🚀</div>
        </div>
        <div class="vitals-panel__level-badge" id="level-badge">1</div>
      </div>
      <div class="vitals-panel__bars">
        <div class="vitals-panel__bar vitals-panel__bar--health">
          <div class="vitals-panel__bar-fill" id="health-bar"></div>
          <div class="vitals-panel__bar-text">
            <span class="vitals-panel__bar-label">HP</span>
            <span class="vitals-panel__bar-value" id="health-value">0</span>
          </div>
        </div>
        <div class="vitals-panel__bar vitals-panel__bar--shield">
          <div class="vitals-panel__bar-fill" id="shield-bar"></div>
          <div class="vitals-panel__bar-text">
            <span class="vitals-panel__bar-label">SHD</span>
            <span class="vitals-panel__bar-value" id="shield-value">0</span>
          </div>
        </div>
      </div>
    `;

    // Cache DOM references
    this.healthBar = this.container.querySelector('#health-bar')!;
    this.healthValue = this.container.querySelector('#health-value')!;
    this.shieldBar = this.container.querySelector('#shield-bar')!;
    this.shieldValue = this.container.querySelector('#shield-value')!;
    this.levelBadge = this.container.querySelector('#level-badge')!;
    this.shipPortrait = this.container.querySelector('#ship-portrait')!;

    // Initial render
    this.markDirty();
  }

  subscribeEvents(): void {
    // Listen for player stats updates
    this.eventBus.on('ui:update_stats', this.handlePlayerStatsUpdate.bind(this));
    this.eventBus.on(GameEvents.PLAYER_STATS, this.handlePlayerStatsUpdate.bind(this));
    
    // Listen for damage events (for shake animation)
    this.eventBus.on(GameEvents.PLAYER_DAMAGE, this.handlePlayerDamage.bind(this));
  }

  private handlePlayerStatsUpdate(player: PlayerEntity): void {
    let changed = false;

    // Health
    if (player.health !== this.cachedHealth || player.maxHealth !== this.cachedMaxHealth) {
      this.cachedHealth = player.health;
      this.cachedMaxHealth = player.maxHealth;
      changed = true;
    }

    // Shield
    if (player.shield !== this.cachedShield || player.maxShield !== this.cachedMaxShield) {
      this.cachedShield = player.shield;
      this.cachedMaxShield = player.maxShield;
      changed = true;
    }

    // Level
    if (player.level !== this.cachedLevel) {
      this.cachedLevel = player.level;
      changed = true;
    }

    // Ship type
    if (player.type !== this.cachedShipType) {
      this.cachedShipType = player.type;
      changed = true;
    }

    if (changed) {
      this.markDirty();
    }
  }

  private handlePlayerDamage(data: any): void {
    // Trigger shake animation on damage
    if (this.container) {
      this.container.classList.add('hud-animate-shake');
      setTimeout(() => {
        this.container.classList.remove('hud-animate-shake');
      }, 300);
    }
  }

  render(): void {
    if (!this.isInitialized) return;

    // Update health bar
    const healthPercent = Math.max(0, Math.min(100, (this.cachedHealth / this.cachedMaxHealth) * 100));
    this.healthBar.style.width = `${healthPercent}%`;
    this.healthValue.textContent = Math.ceil(this.cachedHealth).toString();

    // Health bar color based on percentage
    if (healthPercent < 25) {
      this.healthBar.style.backgroundColor = 'var(--status-health-critical)';
    } else if (healthPercent < 50) {
      this.healthBar.style.backgroundColor = 'var(--status-health-low)';
    } else {
      this.healthBar.style.backgroundColor = 'var(--status-health)';
    }

    // Update shield bar
    const shieldPercent = Math.max(0, Math.min(100, (this.cachedShield / this.cachedMaxShield) * 100));
    this.shieldBar.style.width = `${shieldPercent}%`;
    this.shieldValue.textContent = Math.ceil(this.cachedShield).toString();

    // Shield bar color based on percentage
    if (shieldPercent < 25) {
      this.shieldBar.style.backgroundColor = 'var(--status-shield-low)';
    } else {
      this.shieldBar.style.backgroundColor = 'var(--status-shield)';
    }

    // Update level badge
    this.levelBadge.textContent = this.cachedLevel.toString();

    // Update ship portrait (placeholder for now - can be enhanced with ship images)
    // No action needed if using placeholder icon
  }

  dispose(): void {
    // Remove event listeners (EventBus handles this automatically)
    
    // Remove DOM
    if (this.container && this.container.parentElement) {
      this.container.parentElement.removeChild(this.container);
    }
  }
}
