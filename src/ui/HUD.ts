// ================================================
// HUD Manager — Minimal shell (loading screen + show/hide)
// All in-game HUD is handled by modular components via HUDCoordinator.
// ================================================
import { eventBus, GameEvents } from '../core/EventBus';
import { entityManager } from '../core/EntityManager';
import type { PlayerEntity } from '../types';

export class HUDManager {
    private loadingBar: HTMLElement | null = null;
    private loadingText: HTMLElement | null = null;
    private loadingScreen: HTMLElement | null = null;
    private hudContainer: HTMLElement | null = null;

    private isInitialized = false;

    constructor() {}

    init(): void {
        if (this.isInitialized) return;

        this.loadingScreen = document.getElementById('loading-screen');
        this.loadingBar = document.querySelector('.loading-bar');
        this.loadingText = document.querySelector('.loading-text');
        this.hudContainer = document.getElementById('hud');

        // Debug spawn buttons
        this.createDebugButtons();

        this.isInitialized = true;
    }

    updateLoading(progress: number, text?: string): void {
        if (this.loadingBar) this.loadingBar.style.width = `${progress}%`;
        if (this.loadingText && text) this.loadingText.textContent = text;
    }

    showGame(): void {
        if (this.loadingScreen) this.loadingScreen.classList.add('hidden');
        if (this.hudContainer) this.hudContainer.classList.remove('hidden');
    }

    /** Convenience wrapper — delegates to EventBus notification. */
    showNotification(message: string, type?: string): void {
        eventBus.emit(GameEvents.UI_NOTIFICATION, { message, type });
    }

    // --- Legacy stubs (called from main.ts game loop — now no-ops) ---
    updatePlayerStats(_player: PlayerEntity): void { /* handled by modular components */ }
    updateTimer(_seconds: number): void { /* handled by MatchHeader component */ }
    updateMinimap(): void { /* handled by MinimapPanel component */ }
    setMinimapPortals(_portals: Array<{ x: number; z: number }>): void { /* handled by MinimapPanel */ }

    // --- Debug buttons ---
    private createDebugButtons(): void {
        const container = document.createElement('div');
        container.id = 'debug-buttons';
        container.style.cssText = 'position:absolute;bottom:120px;right:20px;display:flex;flex-direction:column;gap:8px;z-index:1000;';

        const makeBtn = (label: string, color: string, team: string) => {
            const btn = document.createElement('button');
            btn.textContent = label;
            btn.style.cssText = `
                padding:6px 12px;font-family:'Exo 2',sans-serif;font-size:11px;font-weight:600;
                background:${color};color:#fff;border:1px solid rgba(255,255,255,0.15);
                border-radius:4px;cursor:pointer;opacity:0.7;transition:opacity 0.2s;
            `;
            btn.addEventListener('mouseenter', () => btn.style.opacity = '1');
            btn.addEventListener('mouseleave', () => btn.style.opacity = '0.7');
            btn.addEventListener('click', () => {
                const player = this.getLocalPlayer();
                if (!player) return;
                const pos = {
                    x: player.position.x + (Math.random() - 0.5) * 200,
                    y: 0,
                    z: player.position.z + (Math.random() - 0.5) * 200,
                };
                eventBus.emit('debug:spawn_bot', { team, position: pos });
            });
            return btn;
        };

        container.appendChild(makeBtn('+ Enemy Bot', 'rgba(239,68,68,0.6)', 'mars'));
        container.appendChild(makeBtn('+ Ally Bot', 'rgba(59,130,246,0.6)', 'earth'));
        document.body.appendChild(container);
    }

    private getLocalPlayer(): PlayerEntity | null {
        const players = entityManager.getEntitiesByType<PlayerEntity>('player');
        return players[0] || null;
    }

    dispose(): void {
        document.getElementById('debug-buttons')?.remove();
    }
}

export const hudManager = new HUDManager();

