// ================================================
// Death Screen - Respawn Overlay UI
// ================================================

import type { Screen } from './ScreenManager';
import '../../styles/death-screen.css';

export class DeathScreen implements Screen {
    readonly id = 'death-screen';
    private container: HTMLElement | null = null;
    private titleEl: HTMLElement | null = null;
    private killerNameEl: HTMLElement | null = null;
    private timerValueEl: HTMLElement | null = null;
    private progressFillEl: HTMLElement | null = null;
    private locationNameEl: HTMLElement | null = null;

    private totalTime: number = 5;

    constructor() {
        this.createDOM();
    }

    private createDOM(): void {
        this.container = document.createElement('div');
        this.container.className = 'death-screen screen'; // Added screen class
        this.container.style.display = 'none'; // Ensure hidden
        this.container.innerHTML = `
            <div class="death-screen__vignette"></div>
            <div class="death-screen__content">
                <div class="death-screen__title">DESTROYED</div>
                <div class="death-screen__killer">
                    Destroyed by <span class="death-screen__killer-name">Unknown</span>
                </div>
                <div class="death-screen__timer-container">
                    <div class="death-screen__timer-label">DEPLOYING IN</div>
                    <div class="death-screen__timer-value">5</div>
                    <div class="death-screen__progress-track">
                        <div class="death-screen__progress-fill"></div>
                    </div>
                </div>
                <div class="death-screen__location">
                    Respawning at <span class="death-screen__location-name">Base</span>
                </div>
            </div>
        `;

        this.titleEl = this.container.querySelector('.death-screen__title');
        this.killerNameEl = this.container.querySelector('.death-screen__killer-name');
        this.timerValueEl = this.container.querySelector('.death-screen__timer-value');
        this.progressFillEl = this.container.querySelector('.death-screen__progress-fill');
        this.locationNameEl = this.container.querySelector('.death-screen__location-name');

        const layer = document.getElementById('screen-layer');
        if (layer) {
            layer.appendChild(this.container);
        } else {
            document.body.appendChild(this.container);
        }
    }

    /**
     * Set death context (who killed, where respawning)
     */
    setContext(killerName: string, respawnLocation: string, totalTime: number): void {
        this.totalTime = totalTime;
        if (this.killerNameEl) this.killerNameEl.textContent = killerName;
        if (this.locationNameEl) this.locationNameEl.textContent = respawnLocation;
        if (this.timerValueEl) this.timerValueEl.textContent = String(Math.ceil(totalTime));
        if (this.progressFillEl) this.progressFillEl.style.width = '0%';
    }

    /**
     * Update the countdown display
     */
    updateTimer(remaining: number): void {
        const clamped = Math.max(0, remaining);
        if (this.timerValueEl) {
            this.timerValueEl.textContent = String(Math.ceil(clamped));
        }
        if (this.progressFillEl) {
            const progress = ((this.totalTime - clamped) / this.totalTime) * 100;
            this.progressFillEl.style.width = `${Math.min(100, progress)}%`;
        }
    }

    show(): void {
        if (!this.container) this.createDOM();
        this.container!.style.display = 'flex';
        // Trigger reflow for transition
        void this.container!.offsetHeight;
        this.container!.classList.add('active');
    }

    hide(): void {
        if (this.container) {
            this.container.classList.remove('active');
            // Wait for fade-out transition
            setTimeout(() => {
                if (this.container) this.container.style.display = 'none';
            }, 400);
        }
    }

    dispose(): void {
        if (this.container) {
            this.container.remove();
            this.container = null;
        }
    }
}
