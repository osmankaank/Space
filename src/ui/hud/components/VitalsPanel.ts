// ============================================================================
// VitalsPanel — Ship info, HP/Shield bars, Speed/Damage stats
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';
import type { PlayerEntity } from '@/types';

const SHIP_ICONS: Record<string, string> = {
  phoenix: '✦', fighter: '⚔', valkyrie: '♦', titan: '◆', spectre: '◇',
};

export class VitalsPanel extends HUDComponent {
  private cachedHealth = 0;
  private cachedMaxHealth = 1;
  private cachedShield = 0;
  private cachedMaxShield = 1;
  private cachedLevel = 1;
  private cachedShipType = 'phoenix';
  private cachedSpeed = 0;
  private cachedDamage = 0;

  private hpBar!: HTMLElement;
  private hpVal!: HTMLElement;
  private hpRow!: HTMLElement;
  private shBar!: HTMLElement;
  private shVal!: HTMLElement;
  private shRow!: HTMLElement;
  private levelEl!: HTMLElement;
  private shipNameEl!: HTMLElement;
  private shipIconEl!: HTMLElement;
  private speedEl!: HTMLElement;
  private damageEl!: HTMLElement;

  init(): void {
    this.container = document.createElement('div');
    this.container.className = 'hud-vitals';

    this.container.innerHTML = `
      <div class="vit-header">
        <div class="vit-ship">
          <div class="vit-ship-icon">✦</div>
          <span class="vit-ship-name">PHOENIX</span>
        </div>
        <span class="vit-level">LV.1</span>
      </div>
      <div class="vit-bars">
        <div class="vit-bar vit-bar--hp">
          <div class="vit-bar-fill"></div>
          <div class="vit-bar-text">
            <span class="vit-bar-label">HP</span>
            <span class="vit-bar-value">0</span>
          </div>
        </div>
        <div class="vit-bar vit-bar--sh">
          <div class="vit-bar-fill"></div>
          <div class="vit-bar-text">
            <span class="vit-bar-label">SH</span>
            <span class="vit-bar-value">0</span>
          </div>
        </div>
      </div>
      <div class="vit-stats">
        <div class="vit-stat"><span class="vit-stat-icon">⚡</span><span class="vit-stat-val vit-speed">0</span></div>
        <div class="vit-stat"><span class="vit-stat-icon">⚔</span><span class="vit-stat-val vit-damage">0</span></div>
      </div>
    `;

    const hud = document.getElementById('hud');
    if (hud) hud.appendChild(this.container);

    // Cache refs
    const bars = this.container.querySelectorAll('.vit-bar');
    this.hpRow = bars[0] as HTMLElement;
    this.shRow = bars[1] as HTMLElement;
    this.hpBar = this.hpRow.querySelector('.vit-bar-fill') as HTMLElement;
    this.hpVal = this.hpRow.querySelector('.vit-bar-value') as HTMLElement;
    this.shBar = this.shRow.querySelector('.vit-bar-fill') as HTMLElement;
    this.shVal = this.shRow.querySelector('.vit-bar-value') as HTMLElement;
    this.levelEl = this.container.querySelector('.vit-level') as HTMLElement;
    this.shipNameEl = this.container.querySelector('.vit-ship-name') as HTMLElement;
    this.shipIconEl = this.container.querySelector('.vit-ship-icon') as HTMLElement;
    this.speedEl = this.container.querySelector('.vit-speed') as HTMLElement;
    this.damageEl = this.container.querySelector('.vit-damage') as HTMLElement;

    this.isInitialized = true;
    this.markDirty();
  }

  subscribeEvents(): void {
    this.eventBus.on(GameEvents.PLAYER_STATS, this.onStats.bind(this));
    this.eventBus.on(GameEvents.PLAYER_DAMAGE, this.onDamage.bind(this));
  }

  private onStats(player: PlayerEntity): void {
    let changed = false;

    if (player.health !== this.cachedHealth || player.maxHealth !== this.cachedMaxHealth) {
      this.cachedHealth = player.health;
      this.cachedMaxHealth = player.maxHealth;
      changed = true;
    }
    if (player.shield !== this.cachedShield || player.maxShield !== this.cachedMaxShield) {
      this.cachedShield = player.shield;
      this.cachedMaxShield = player.maxShield;
      changed = true;
    }
    if (player.level !== this.cachedLevel) {
      this.cachedLevel = player.level;
      changed = true;
    }
    const st = player.shipType || 'phoenix';
    if (st !== this.cachedShipType) {
      this.cachedShipType = st;
      changed = true;
    }
    const spd = Math.round(player.speed);
    if (spd !== this.cachedSpeed) { this.cachedSpeed = spd; changed = true; }

    const dmg = Math.round(player.configurations[player.currentConfig - 1]?.config.damage || 0);
    if (dmg !== this.cachedDamage) { this.cachedDamage = dmg; changed = true; }

    if (changed) this.markDirty();
  }

  private onDamage(): void {
    this.container.classList.add('shake');
    setTimeout(() => this.container.classList.remove('shake'), 300);
  }

  render(): void {
    if (!this.isInitialized) return;

    // HP
    const hp = Math.max(0, Math.min(100, (this.cachedHealth / this.cachedMaxHealth) * 100));
    this.hpBar.style.width = `${hp}%`;
    this.hpVal.textContent = Math.ceil(this.cachedHealth).toLocaleString();
    this.hpRow.classList.toggle('low', hp < 50 && hp >= 25);
    this.hpRow.classList.toggle('critical', hp < 25);

    // Shield
    const sh = Math.max(0, Math.min(100, (this.cachedShield / this.cachedMaxShield) * 100));
    this.shBar.style.width = `${sh}%`;
    this.shVal.textContent = Math.ceil(this.cachedShield).toLocaleString();
    this.shRow.classList.toggle('low', sh < 25);

    // Ship info
    this.levelEl.textContent = `LV.${this.cachedLevel}`;
    this.shipNameEl.textContent = this.cachedShipType.toUpperCase();
    this.shipIconEl.textContent = SHIP_ICONS[this.cachedShipType] || '✦';

    // Stats
    this.speedEl.textContent = this.cachedSpeed.toString();
    this.damageEl.textContent = this.cachedDamage.toString();
  }

  dispose(): void {
    this.container?.parentElement?.removeChild(this.container);
  }
}
