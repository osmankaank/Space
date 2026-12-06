// ============================================================================
// WeaponsPanel — Ammo slots, rockets, config toggle
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';
import { formatNumber } from '@/utils';
import type { PlayerEntity } from '@/types';

export class WeaponsPanel extends HUDComponent {
  private cachedAmmo: Array<{ id: number; count: number; isInfinite: boolean }> = [];
  private cachedSelected = 1;
  private cachedRockets: Array<{ id: number; count: number }> = [];
  private cachedConfigId = 1;

  private ammoSlots: HTMLElement[] = [];
  private rocketSlots: HTMLElement[] = [];
  private configEl: HTMLElement | null = null;
  private configLabel: HTMLElement | null = null;

  init(): void {
    this.container = document.createElement('div');
    this.container.className = 'hud-weapons';

    this.container.innerHTML = `
      <div class="wpn-section wpn-ammo-section">
        ${[1,2,3,4].map(i => `
          <div class="wpn-slot" data-id="${i}">
            <span class="wpn-slot-key">${i}</span>
            <span class="wpn-slot-count">0</span>
          </div>
        `).join('')}
      </div>
      <div class="wpn-section wpn-rocket-section">
        <div class="wpn-rocket" data-id="0">
          <span class="wpn-rocket-key">Q</span>
          <span class="wpn-rocket-count">0</span>
        </div>
        <div class="wpn-rocket" data-id="1">
          <span class="wpn-rocket-key">W</span>
          <span class="wpn-rocket-count">0</span>
        </div>
      </div>
      <div class="wpn-section">
        <div class="wpn-config">
          <span class="wpn-config-key">C</span>
          <span class="wpn-config-label">AST</span>
        </div>
      </div>
    `;

    const hud = document.getElementById('hud');
    if (hud) hud.appendChild(this.container);

    this.ammoSlots = Array.from(this.container.querySelectorAll('.wpn-slot'));
    this.rocketSlots = Array.from(this.container.querySelectorAll('.wpn-rocket'));
    this.configEl = this.container.querySelector('.wpn-config');
    this.configLabel = this.container.querySelector('.wpn-config-label');

    // Click handlers
    this.ammoSlots.forEach((slot) => {
      slot.addEventListener('click', () => {
        const id = Number(slot.dataset.id);
        this.eventBus.emit(GameEvents.PLAYER_AMMO_CHANGE, { ammoType: id });
      });
    });

    this.configEl?.addEventListener('click', () => {
      const next = this.cachedConfigId === 1 ? 2 : 1;
      this.eventBus.emit(GameEvents.PLAYER_CONFIG_CHANGE, { configId: next });
    });

    this.isInitialized = true;
    this.markDirty();
  }

  subscribeEvents(): void {
    this.eventBus.on(GameEvents.PLAYER_AMMO_CHANGE, (d: { ammoType: number }) => {
      if (d.ammoType !== this.cachedSelected) { this.cachedSelected = d.ammoType; this.markDirty(); }
    });
    this.eventBus.on(GameEvents.PLAYER_STATS, this.onStats.bind(this));
    this.eventBus.on(GameEvents.PLAYER_CONFIG_CHANGE, (d?: { configId: number }) => {
      if (d && d.configId !== this.cachedConfigId) { this.cachedConfigId = d.configId; this.markDirty(); }
    });
  }

  private onStats(player: PlayerEntity): void {
    let changed = false;

    if (player.ammo && JSON.stringify(player.ammo) !== JSON.stringify(this.cachedAmmo)) {
      this.cachedAmmo = player.ammo.map(a => ({ id: a.id, count: a.count, isInfinite: a.isInfinite }));
      changed = true;
    }
    if (player.selectedAmmo !== this.cachedSelected) { this.cachedSelected = player.selectedAmmo; changed = true; }
    if (player.rockets && JSON.stringify(player.rockets.map(r => ({ id: r.id, count: r.count }))) !== JSON.stringify(this.cachedRockets)) {
      this.cachedRockets = player.rockets.map(r => ({ id: r.id, count: r.count }));
      changed = true;
    }
    if (player.currentConfig !== this.cachedConfigId) { this.cachedConfigId = player.currentConfig; changed = true; }

    if (changed) this.markDirty();
  }

  render(): void {
    if (!this.isInitialized) return;

    // Ammo slots
    this.ammoSlots.forEach(slot => {
      const id = Number(slot.dataset.id);
      const ammo = this.cachedAmmo.find(a => a.id === id);
      const active = this.cachedSelected === id;

      slot.classList.toggle('active', active);

      const countEl = slot.querySelector('.wpn-slot-count') as HTMLElement;
      if (ammo) {
        slot.style.opacity = '';
        if (countEl) countEl.textContent = ammo.isInfinite ? '∞' : formatNumber(ammo.count);
      } else {
        slot.style.opacity = '0.25';
        slot.classList.remove('active');
      }
    });

    // Rockets
    this.rocketSlots.forEach((slot, idx) => {
      const rocket = this.cachedRockets.find(r => r.id === idx + 1);
      const countEl = slot.querySelector('.wpn-rocket-count') as HTMLElement;
      if (countEl && rocket) countEl.textContent = formatNumber(rocket.count);
    });

    // Config
    if (this.configLabel) {
      this.configLabel.textContent = this.cachedConfigId === 1 ? 'AST' : 'SPD';
    }
  }

  dispose(): void {
    this.container?.parentElement?.removeChild(this.container);
  }
}
