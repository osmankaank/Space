// ============================================================================
// WeaponsPanel - Ammo slots and rocket indicators
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';
import { formatNumber } from '@/utils';
import type { PlayerEntity } from '@/types';

// Ammo type colors matching game constants
const AMMO_COLORS = ['#00ff00', '#00bfff', '#ff00ff', '#ffa500']; // x1, x2, x3, x4
const AMMO_LABELS = ['x1', 'x2', 'x3', 'x4'];

/**
 * WeaponsPanel displays player weapons:
 * - 4 laser ammo slots with counts
 * - 2 rocket types (standard Q, heavy W)
 */
export class WeaponsPanel extends HUDComponent {
  // Cached state
  private cachedAmmo: Array<{ id: number; count: number; isInfinite: boolean }> = [];
  private cachedSelectedAmmo: number = 1;
  private cachedRockets: Array<{ id: number; name: string; damage: number; cooldown: number; count: number }> = [];

  // DOM elements
  private ammoSlots: HTMLElement[] = [];
  private rocketSlots: HTMLElement[] = [];
  private configToggle: HTMLElement | null = null;
  private cachedConfigId: number = 1;

  init(): void {
    this.createDOM();
    this.isInitialized = true;
  }

  private createDOM(): void {
    // Find or create container
    const existingContainer = document.querySelector('.hud-weapons-panel');
    if (existingContainer) {
      this.container = existingContainer as HTMLElement;
    } else {
      this.container = document.createElement('div');
      this.container.className = 'hud-weapons-panel';
      
      // Position: Center-right of modern HUD bar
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
      <div class="weapons-panel__ammo">
        ${this.createAmmoSlotHTML(0)}
        ${this.createAmmoSlotHTML(1)}
        ${this.createAmmoSlotHTML(2)}
        ${this.createAmmoSlotHTML(3)}
      </div>
      <div class="weapons-panel__rockets">
        ${this.createRocketSlotHTML(0, 'Q', 'Standard')}
        ${this.createRocketSlotHTML(1, 'W', 'Heavy')}
      </div>
      <div class="weapons-panel__config-toggle">
        <div class="config-toggle rocket-slot" id="config-toggle">
          <div class="rocket-slot__keybind">C</div>
          <div class="config-toggle__label">Assault</div>
        </div>
      </div>
    `;

    // Cache DOM references
    this.ammoSlots = Array.from(this.container.querySelectorAll('.ammo-slot'));
    this.rocketSlots = Array.from(this.container.querySelectorAll('.rocket-slot'));
    this.configToggle = this.container.querySelector('#config-toggle');

    // Add click handlers for ammo selection
    this.ammoSlots.forEach((slot, index) => {
      slot.addEventListener('click', () => {
        this.eventBus.emit(GameEvents.PLAYER_AMMO_CHANGE, { ammoType: index + 1 });
      });
    });

    // Config toggle click
    if (this.configToggle) {
      this.configToggle.addEventListener('click', () => {
        const next = this.cachedConfigId === 1 ? 2 : 1;
        this.eventBus.emit(GameEvents.PLAYER_CONFIG_CHANGE, { configId: next });
      });
    }

    // Initial render
    this.markDirty();

    // Ensure config label initial state
    this.updateConfigLabel();
  }

  private createAmmoSlotHTML(index: number): string {
    const ammoId = index + 1;
    const label = AMMO_LABELS[index];
    const color = AMMO_COLORS[index];

    return `
      <div class="ammo-slot" data-ammo-id="${ammoId}" data-index="${index}" style="--ammo-color: ${color}">
        <div class="ammo-slot__keybind">${ammoId}</div>
        <div class="ammo-slot__label">${label}</div>
        <div class="ammo-slot__count ammo-count">0</div>
      </div>
    `;
  }

  private createRocketSlotHTML(index: number, keybind: string, label: string): string {
    return `
      <div class="rocket-slot" data-rocket-id="${index}">
        <div class="rocket-slot__keybind">${keybind}</div>
        <div class="rocket-slot__count rocket-count">0</div>
        <div class="rocket-slot__label">${label}</div>
      </div>
    `;
  }

  subscribeEvents(): void {
    // Listen for ammo changes
    this.eventBus.on(GameEvents.PLAYER_AMMO_CHANGE, this.handleAmmoChange.bind(this));
    
    // Listen for player stats updates (contains ammo data)
    this.eventBus.on('ui:update_stats', this.handlePlayerStatsUpdate.bind(this));
    this.eventBus.on(GameEvents.PLAYER_STATS, this.handlePlayerStatsUpdate.bind(this));

    // Listen for config changes to update label
    this.eventBus.on(GameEvents.PLAYER_CONFIG_CHANGE, (data?: { configId: number }) => {
      if (!data) return;
      this.cachedConfigId = data.configId;
      this.updateConfigLabel();
      this.markDirty();
    });
  }

  private handleAmmoChange(data: { ammoType: number }): void {
    if (data.ammoType !== this.cachedSelectedAmmo) {
      this.cachedSelectedAmmo = data.ammoType;
      this.markDirty();
    }
  }

  private handlePlayerStatsUpdate(player: PlayerEntity): void {
    let changed = false;

    // Check ammo changes
    if (player.ammo && JSON.stringify(player.ammo) !== JSON.stringify(this.cachedAmmo)) {
      this.cachedAmmo = player.ammo.map(a => ({ ...a }));
      changed = true;
    }

    // Check selected ammo
    if (player.selectedAmmo !== this.cachedSelectedAmmo) {
      this.cachedSelectedAmmo = player.selectedAmmo;
      changed = true;
    }

    // Check rockets (if tracked)
    if ((player as any).rockets !== undefined && JSON.stringify((player as any).rockets) !== JSON.stringify(this.cachedRockets)) {
      this.cachedRockets = (player as any).rockets.map((r: any) => ({ ...r }));
      changed = true;
    }

    // Sync config id from player stats (initial state)
    if ((player as any).currentConfig !== undefined && (player as any).currentConfig !== this.cachedConfigId) {
      this.cachedConfigId = (player as any).currentConfig;
      changed = true;
    }

    if (changed) {
      this.markDirty();
    }
  }

  render(): void {
    if (!this.isInitialized) return;

    // Update ammo slots
    this.ammoSlots.forEach((slot, index) => {
      const ammoId = index + 1;
      const ammoType = this.cachedAmmo.find(a => a.id === ammoId);
      const isActive = this.cachedSelectedAmmo === ammoId;
      const color = AMMO_COLORS[index];

      if (ammoType) {
        // Slot has ammo - make it visible and active
        slot.style.opacity = '1';
        slot.style.visibility = 'visible';

        // Update count
        const countSpan = slot.querySelector('.ammo-count');
        if (countSpan) {
          countSpan.textContent = ammoType.isInfinite ? '∞' : formatNumber(ammoType.count);
        }

        // Update active state
        if (isActive) {
          slot.classList.add('active');
          slot.style.borderColor = color;
          slot.style.boxShadow = `0 0 10px ${color}, inset 0 0 10px rgba(255,255,255,0.2)`;
          slot.style.transform = 'scale(1.1)';
        } else {
          slot.classList.remove('active');
          slot.style.borderColor = 'transparent';
          slot.style.boxShadow = 'none';
          slot.style.transform = 'scale(1)';
        }

        // Apply color to text
        slot.style.color = color;
        slot.style.textShadow = `0 0 5px ${color}`;
      } else {
        // Slot has no ammo - dim it
        slot.style.opacity = '0.3';
        slot.style.visibility = 'visible';
        slot.classList.remove('active');
      }
    });

    // Update rocket slots
    if (this.rocketSlots.length >= 2) {
      const standardRocketCount = this.rocketSlots[0].querySelector('.rocket-count');
      const heavyRocketCount = this.rocketSlots[1].querySelector('.rocket-count');

      const standardRocket = this.cachedRockets.find(r => r.id === 1);
      const heavyRocket = this.cachedRockets.find(r => r.id === 2);

      if (standardRocketCount && standardRocket) {
        standardRocketCount.textContent = formatNumber(standardRocket.count);
      }
      if (heavyRocketCount && heavyRocket) {
        heavyRocketCount.textContent = formatNumber(heavyRocket.count);
      }
    }

    // Update config toggle label
    this.updateConfigLabel();
  }

  private updateConfigLabel(): void {
    if (!this.configToggle) return;

    const labelEl = this.configToggle.querySelector('.config-toggle__label') as HTMLElement | null;
    if (!labelEl) return;

    labelEl.textContent = this.cachedConfigId === 1 ? 'Assault' : 'Speed';

    // Visual active state
    if (this.cachedConfigId === 1) {
      this.configToggle.classList.add('active');
      this.configToggle.style.borderColor = 'var(--team-earth)';
      this.configToggle.style.boxShadow = '0 0 10px var(--team-earth-glow)';
    } else {
      this.configToggle.classList.remove('active');
      this.configToggle.style.borderColor = 'transparent';
      this.configToggle.style.boxShadow = 'none';
    }
  }

  dispose(): void {
    // Remove event listeners (EventBus handles this automatically)
    
    // Remove click handlers
    this.ammoSlots.forEach(slot => {
      slot.replaceWith(slot.cloneNode(true)); // Remove all listeners
    });
    if (this.configToggle) {
      this.configToggle.replaceWith(this.configToggle.cloneNode(true));
    }

    // Remove DOM
    if (this.container && this.container.parentElement) {
      this.container.parentElement.removeChild(this.container);
    }
  }
}
