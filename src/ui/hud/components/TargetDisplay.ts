// ============================================================================
// TargetDisplay — Locked target information panel
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';

export class TargetDisplay extends HUDComponent {
  private isLocked = false;
  private targetType = '';
  private targetHealth = 0;
  private targetMaxHealth = 1;

  init(): void {
    this.container = document.createElement('div');
    this.container.className = 'hud-target-panel';

    this.container.innerHTML = `<div class="tgt-empty">NO TARGET</div>`;

    const hud = document.getElementById('hud');
    if (hud) hud.appendChild(this.container);

    this.isInitialized = true;
    this.markDirty();
  }

  subscribeEvents(): void {
    this.eventBus.on(GameEvents.PLAYER_TARGET_LOCK, this.onLock.bind(this));
    this.eventBus.on(GameEvents.PLAYER_TARGET_UNLOCK, this.onUnlock.bind(this));
  }

  private onLock(data: { target: { type: string; health?: number; maxHealth?: number } }): void {
    this.isLocked = true;
    this.targetType = data.target.type;
    this.targetHealth = data.target.health || 0;
    this.targetMaxHealth = data.target.maxHealth || 1;
    this.markDirty();
  }

  private onUnlock(): void {
    this.isLocked = false;
    this.targetType = '';
    this.targetHealth = 0;
    this.targetMaxHealth = 1;
    this.markDirty();
  }

  render(): void {
    if (!this.isInitialized) return;

    if (this.isLocked && this.targetType) {
      this.container.classList.add('locked');
      const pct = this.targetMaxHealth > 0 ? Math.round((this.targetHealth / this.targetMaxHealth) * 100) : 0;

      this.container.innerHTML = `
        <div class="tgt-header">
          <span class="tgt-lock-icon">⊕</span>
          <span class="tgt-name">${this.targetType.toUpperCase()}</span>
        </div>
        ${this.targetHealth > 0 ? `
          <div class="tgt-bar"><div class="tgt-bar-fill" style="width:${pct}%"></div></div>
          <div class="tgt-info">${pct}%</div>
        ` : ''}
      `;
    } else {
      this.container.classList.remove('locked');
      this.container.innerHTML = `<div class="tgt-empty">NO TARGET</div>`;
    }
  }

  dispose(): void {
    this.container?.parentElement?.removeChild(this.container);
  }
}
