// ============================================================================
// MatchHeader - Match timer and team tickets display
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';
import { formatTime } from '@/utils';

/**
 * MatchHeader displays match status:
 * - Match timer (countdown)
 * - Earth team tickets
 * - Mars team tickets
 */
export class MatchHeader extends HUDComponent {
  // Cached state
  private cachedTimeRemaining: number = 0;
  private cachedEarthTickets: number = 0;
  private cachedMarsTickets: number = 0;
  private lastUpdateTime: number = 0;

  // DOM elements
  private matchTimer!: HTMLElement;
  private earthTickets!: HTMLElement;
  private marsTickets!: HTMLElement;

  init(): void {
    this.createDOM();
    this.isInitialized = true;
  }

  private createDOM(): void {
    // Find or create container
    const existingContainer = document.querySelector('.hud-match-header');
    if (existingContainer) {
      this.container = existingContainer as HTMLElement;
    } else {
      this.container = document.createElement('div');
      this.container.className = 'hud-match-header hud-top-center';
      
      // Position: Top-center of HUD
      const hudModern = document.getElementById('hud-modern');
      if (hudModern) {
        hudModern.appendChild(this.container);
      } else {
        const hud = document.getElementById('hud');
        if (hud) hud.appendChild(this.container);
      }
    }

    // Build HTML structure
    this.container.innerHTML = `
      <div class="match-header__timer" id="match-timer">20:00</div>
      <div class="match-header__tickets">
        <div class="match-header__team match-header__team--earth">
          <span class="match-header__team-label">EARTH</span>
          <span class="match-header__team-value" id="earth-tickets">100</span>
        </div>
        <span class="match-header__separator">VS</span>
        <div class="match-header__team match-header__team--mars">
          <span class="match-header__team-label">MARS</span>
          <span class="match-header__team-value" id="mars-tickets">100</span>
        </div>
      </div>
    `;

    // Cache DOM references
    this.matchTimer = this.container.querySelector('#match-timer')!;
    this.earthTickets = this.container.querySelector('#earth-tickets')!;
    this.marsTickets = this.container.querySelector('#mars-tickets')!;

    // Initial render
    this.markDirty();
  }

  subscribeEvents(): void {
    // Listen for timer updates
    this.eventBus.on(GameEvents.MATCH_TIMER_UPDATE, this.handleTimerUpdate.bind(this));
    
    // Listen for ticket updates
    this.eventBus.on(GameEvents.TICKETS_UPDATE, this.handleTicketsUpdate.bind(this));
  }

  private handleTimerUpdate(remainingSeconds: number): void {
    // Only update once per second to avoid excessive DOM writes
    const now = Date.now();
    if (now - this.lastUpdateTime >= 1000 || Math.abs(remainingSeconds - this.cachedTimeRemaining) > 2) {
      this.cachedTimeRemaining = remainingSeconds;
      this.lastUpdateTime = now;
      this.markDirty();
    }
  }

  private handleTicketsUpdate(data: { earthTickets: number; marsTickets: number }): void {
    let changed = false;

    if (data.earthTickets !== this.cachedEarthTickets) {
      this.cachedEarthTickets = data.earthTickets;
      changed = true;
    }

    if (data.marsTickets !== this.cachedMarsTickets) {
      this.cachedMarsTickets = data.marsTickets;
      changed = true;
    }

    if (changed) {
      this.markDirty();
    }
  }

  render(): void {
    if (!this.isInitialized) return;

    // Update timer
    this.matchTimer.textContent = formatTime(this.cachedTimeRemaining);

    // Update tickets
    this.earthTickets.textContent = this.cachedEarthTickets.toString();
    this.marsTickets.textContent = this.cachedMarsTickets.toString();

    // Add low ticket warning (below 20)
    if (this.cachedEarthTickets < 20) {
      this.earthTickets.classList.add('low-tickets');
    } else {
      this.earthTickets.classList.remove('low-tickets');
    }

    if (this.cachedMarsTickets < 20) {
      this.marsTickets.classList.add('low-tickets');
    } else {
      this.marsTickets.classList.remove('low-tickets');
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
