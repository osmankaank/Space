// ============================================================================
// TargetDisplay - Locked target information panel
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';

/**
 * TargetDisplay shows information about the currently locked target:
 * - Target name/type
 * - Target health (if available)
 * - Lock status indicator
 */
export class TargetDisplay extends HUDComponent {
  // Cached state
  private isLocked: boolean = false;
  private targetType: string = '';
  private targetHealth: number = 0;
  private targetMaxHealth: number = 1;

  // DOM elements
  private targetContent!: HTMLElement;

  init(): void {
    this.createDOM();
    this.isInitialized = true;
  }

  private createDOM(): void {
    // Find or create container
    const existingContainer = document.getElementById('target-display');
    const hudModern = document.getElementById('hud-modern');
    if (existingContainer) {
      this.container = existingContainer;
      this.container.className = 'target-display';
      if (hudModern && this.container.parentElement !== hudModern) {
        hudModern.appendChild(this.container);
      }
    } else {
      this.container = document.createElement('div');
      this.container.id = 'target-display';
      this.container.className = 'target-display';
      
      // Position: Bottom-left of HUD
      if (hudModern) {
        hudModern.appendChild(this.container);
      } else {
        const hud = document.getElementById('hud');
        if (hud) hud.appendChild(this.container);
      }
    }

    // Build HTML structure
    this.container.innerHTML = `
      <div class="target-display__content">
        <span class="target-display__no-target">NO TARGET</span>
      </div>
    `;

    // Cache DOM references
    this.targetContent = this.container.querySelector('.target-display__content')!;

    // Initial render
    this.markDirty();
  }

  subscribeEvents(): void {
    // Listen for target lock/unlock events
    this.eventBus.on(GameEvents.PLAYER_TARGET_LOCK, this.handleTargetLock.bind(this));
    this.eventBus.on(GameEvents.PLAYER_TARGET_UNLOCK, this.handleTargetUnlock.bind(this));
  }

  private handleTargetLock(data: { target: { type: string; health?: number; maxHealth?: number } }): void {
    this.isLocked = true;
    this.targetType = data.target.type;
    this.targetHealth = data.target.health || 0;
    this.targetMaxHealth = data.target.maxHealth || 1;

    // Re-cache content in case DOM was replaced externally
    const content = this.container.querySelector('.target-display__content');
    if (content) this.targetContent = content as HTMLElement;

    this.markDirty();
  }

  private handleTargetUnlock(): void {
    this.isLocked = false;
    this.targetType = '';
    this.targetHealth = 0;
    this.targetMaxHealth = 1;

    // Re-cache content in case DOM was replaced externally
    const content = this.container.querySelector('.target-display__content');
    if (content) this.targetContent = content as HTMLElement;

    this.markDirty();
  }

  render(): void {
    if (!this.isInitialized) return;

    if (this.isLocked && this.targetType) {
      // Show locked target info
      this.container.classList.add('locked');
      
      const healthPercent = this.targetMaxHealth > 0
        ? Math.round((this.targetHealth / this.targetMaxHealth) * 100)
        : 0;

      this.targetContent.innerHTML = `
        <div class="target-display__locked-frame">
          <div class="target-display__lock-indicator">🎯</div>
          <div class="target-display__info">
            <div class="target-display__name">${this.targetType.toUpperCase()}</div>
            ${this.targetHealth > 0 ? `
              <div class="target-display__health-bar">
                <div class="target-display__health-fill" style="width: ${healthPercent}%"></div>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    } else {
      // Show no target state
      this.container.classList.remove('locked');
      this.targetContent.innerHTML = `
        <span class="target-display__no-target">NO TARGET</span>
      `;
    }
  }

  dispose(): void {
    // Remove event listeners (EventBus handles this automatically)
    
    // Remove DOM
    if (this.container && this.container.parentElement) {
      this.container.parentElement.removeChild(this.container);
    }
  }
}
