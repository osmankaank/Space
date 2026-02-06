// ============================================================================
// StatsPanel - Speed, Damage, and Configuration buttons
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';
import type { PlayerEntity } from '@/types';

/**
 * StatsPanel displays player stats and configuration controls:
 * - Speed stat (current movement speed)
 * - Damage stat (current weapon damage)
 * - Configuration buttons (Assault/Speed presets)
 */
export class StatsPanel extends HUDComponent {
  // Cached state
  private cachedSpeed: number = 0;
  private cachedDamage: number = 0;
  private cachedConfigId: number = 1;

  // DOM elements
  private statSpeed!: HTMLElement;
  private statDamage!: HTMLElement;
  private config1Button!: HTMLElement;
  private config2Button!: HTMLElement;

  init(): void {
    this.createDOM();
    this.isInitialized = true;
  }

  private createDOM(): void {
    // Find or create container
    const existingContainer = document.querySelector('.hud-stats-panel');
    if (existingContainer) {
      this.container = existingContainer as HTMLElement;
    } else {
      this.container = document.createElement('div');
      this.container.className = 'hud-stats-panel';
      
      // Position: Left side of modern HUD bar
      const hudMainBar = document.querySelector('.hud-modern-bar');
      if (hudMainBar) {
        hudMainBar.insertBefore(this.container, hudMainBar.firstChild);
      } else {
        const hud = document.getElementById('hud');
        if (hud) hud.appendChild(this.container);
      }
    }

    // Build HTML structure
    this.container.innerHTML = `
      <div class="stats-panel__stats">
        <div class="stats-panel__stat stats-panel__stat--speed">
          <div class="stats-panel__stat-icon">⚡</div>
          <div class="stats-panel__stat-content">
            <div class="stats-panel__stat-label">Speed</div>
            <div class="stats-panel__stat-value" id="stat-speed">0</div>
          </div>
        </div>
        <div class="stats-panel__stat stats-panel__stat--damage">
          <div class="stats-panel__stat-icon">⚔️</div>
          <div class="stats-panel__stat-content">
            <div class="stats-panel__stat-label">Damage</div>
            <div class="stats-panel__stat-value" id="stat-damage">0</div>
          </div>
        </div>
      </div>
      <div class="stats-panel__configs">
        <button class="stats-panel__config-btn active" id="config-1" data-config="1">
          <span class="config-keybind">C</span>
          <span class="config-label">Assault</span>
        </button>
        <button class="stats-panel__config-btn" id="config-2" data-config="2">
          <span class="config-keybind">C</span>
          <span class="config-label">Speed</span>
        </button>
      </div>
    `;

    // Cache DOM references
    this.statSpeed = this.container.querySelector('#stat-speed')!;
    this.statDamage = this.container.querySelector('#stat-damage')!;
    this.config1Button = this.container.querySelector('#config-1')!;
    this.config2Button = this.container.querySelector('#config-2')!;

    // Add click handlers for config buttons
    this.config1Button.addEventListener('click', () => {
      this.eventBus.emit(GameEvents.PLAYER_CONFIG_CHANGE, { configId: 1 });
    });

    this.config2Button.addEventListener('click', () => {
      this.eventBus.emit(GameEvents.PLAYER_CONFIG_CHANGE, { configId: 2 });
    });

    // Initial render
    this.markDirty();
  }

  subscribeEvents(): void {
    // Listen for player stats updates
    this.eventBus.on('ui:update_stats', this.handlePlayerStatsUpdate.bind(this));
    this.eventBus.on(GameEvents.PLAYER_STATS, this.handlePlayerStatsUpdate.bind(this));
    
    // Listen for config changes
    this.eventBus.on(GameEvents.PLAYER_CONFIG_CHANGE, this.handleConfigChange.bind(this));
  }

  private handlePlayerStatsUpdate(player: PlayerEntity): void {
    let changed = false;

    // Speed
    const speed = Math.round(player.speed);
    if (speed !== this.cachedSpeed) {
      this.cachedSpeed = speed;
      changed = true;
    }

    // Damage from current config
    const damage = Math.round(
      player.configurations[player.currentConfig - 1]?.config.damage || 0
    );
    if (damage !== this.cachedDamage) {
      this.cachedDamage = damage;
      changed = true;
    }

    // Current config
    if (player.currentConfig !== this.cachedConfigId) {
      this.cachedConfigId = player.currentConfig;
      changed = true;
    }

    if (changed) {
      this.markDirty();
    }
  }

  private handleConfigChange(data?: { configId: number }): void {
    if (!data) return;

    if (data.configId !== this.cachedConfigId) {
      this.cachedConfigId = data.configId;
      this.markDirty();

      // Show notification
      this.eventBus.emit(GameEvents.UI_NOTIFICATION, {
        message: `Config ${data.configId} Active`,
        type: 'info'
      });
    }
  }

  render(): void {
    if (!this.isInitialized) return;

    // Update stat values
    this.statSpeed.textContent = this.cachedSpeed.toString();
    this.statDamage.textContent = this.cachedDamage.toString();

    // Update config button states
    this.config1Button.classList.toggle('active', this.cachedConfigId === 1);
    this.config2Button.classList.toggle('active', this.cachedConfigId === 2);
  }

  dispose(): void {
    // Remove event listeners (EventBus handles this automatically)
    
    // Remove click handlers
    if (this.config1Button) {
      this.config1Button.replaceWith(this.config1Button.cloneNode(true));
    }
    if (this.config2Button) {
      this.config2Button.replaceWith(this.config2Button.cloneNode(true));
    }

    // Remove DOM
    if (this.container && this.container.parentElement) {
      this.container.parentElement.removeChild(this.container);
    }
  }
}
