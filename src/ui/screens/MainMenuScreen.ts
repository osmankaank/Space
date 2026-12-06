// ================================================
// Main Menu Screen
// ================================================

import type { Screen } from './ScreenManager';
import { screenManager } from './ScreenManager';
import { networkClient } from '../../networking';

export class MainMenuScreen implements Screen {
    readonly id = 'main-menu';
    private el: HTMLElement;
    private nameInput: HTMLInputElement | null = null;
    private statusDot: HTMLElement | null = null;
    private statusText: HTMLElement | null = null;
    private unsubs: (() => void)[] = [];

    constructor() {
        this.el = document.createElement('div');
        this.el.className = 'screen screen--main-menu';
        this.el.innerHTML = this.render();
        this.el.style.display = 'none';
        document.getElementById('screen-layer')?.appendChild(this.el);
        this.bind();
    }

    private render(): string {
        const savedName = localStorage.getItem('orbital_player_name') || '';
        return `
            <div class="mm-bg">
                <div class="mm-particles"></div>
                <div class="mm-content">
                    <div class="mm-logo-section">
                        <div class="mm-logo">ORBITAL COMMAND</div>
                        <div class="mm-subtitle">TACTICAL WARFARE</div>
                        <div class="mm-divider"></div>
                    </div>

                    <div class="mm-name-section">
                        <label class="mm-label">CALLSIGN</label>
                        <input
                            type="text"
                            class="mm-name-input"
                            placeholder="Enter your name..."
                            value="${savedName}"
                            maxlength="20"
                            spellcheck="false"
                        />
                    </div>

                    <div class="mm-actions">
                        <button class="mm-btn mm-btn--primary" data-action="create">
                            <span class="mm-btn-icon">+</span>
                            <span class="mm-btn-text">CREATE ROOM</span>
                        </button>
                        <button class="mm-btn mm-btn--secondary" data-action="browse">
                            <span class="mm-btn-icon">◉</span>
                            <span class="mm-btn-text">BROWSE ROOMS</span>
                        </button>
                        <button class="mm-btn mm-btn--secondary" data-action="join">
                            <span class="mm-btn-icon">→</span>
                            <span class="mm-btn-text">JOIN BY CODE</span>
                        </button>
                    </div>

                    <div class="mm-join-code-section mm-hidden">
                        <div class="mm-join-code-row">
                            <input
                                type="text"
                                class="mm-code-input"
                                placeholder="ROOM CODE"
                                maxlength="6"
                                spellcheck="false"
                            />
                            <button class="mm-btn mm-btn--accent mm-btn--small" data-action="confirm-join">JOIN</button>
                        </div>
                        <button class="mm-link" data-action="cancel-join">Cancel</button>
                    </div>

                    <div class="mm-footer">
                        <div class="mm-connection">
                            <span class="mm-status-dot"></span>
                            <span class="mm-status-text">Connecting...</span>
                        </div>
                        <div class="mm-version">v1.0.0</div>
                    </div>
                </div>
            </div>
        `;
    }

    private bind(): void {
        this.nameInput = this.el.querySelector('.mm-name-input');
        this.statusDot = this.el.querySelector('.mm-status-dot');
        this.statusText = this.el.querySelector('.mm-status-text');

        // Name input
        this.nameInput?.addEventListener('change', () => {
            const name = this.nameInput?.value.trim() || '';
            if (name) networkClient.setName(name);
        });

        // Button actions
        this.el.addEventListener('click', (e) => {
            const btn = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
            if (!btn) return;

            const action = btn.dataset.action;
            this.ensureName();

            switch (action) {
                case 'create':
                    networkClient.createRoom();
                    break;
                case 'browse':
                    networkClient.listRooms();
                    screenManager.switchTo('lobby-browser');
                    break;
                case 'join':
                    this.showJoinInput();
                    break;
                case 'confirm-join':
                    this.submitJoinCode();
                    break;
                case 'cancel-join':
                    this.hideJoinInput();
                    break;
            }
        });

        // Enter key on code input
        const codeInput = this.el.querySelector('.mm-code-input') as HTMLInputElement;
        codeInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.submitJoinCode();
        });

        // Network events
        this.unsubs.push(
            networkClient.onMessage('ROOM_CREATED', () => {
                screenManager.switchTo('room');
            }),
            networkClient.onMessage('ROOM_JOINED', () => {
                screenManager.switchTo('room');
            }),
            networkClient.onMessage('ERROR', (msg: any) => {
                this.showError(msg.payload.message);
            }),
            networkClient.onStatusChange((status) => {
                this.updateConnectionStatus(status);
            })
        );
    }

    private ensureName(): void {
        let name = this.nameInput?.value.trim() || '';
        if (!name) {
            name = `Pilot-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
            if (this.nameInput) this.nameInput.value = name;
        }
        networkClient.setName(name);
    }

    private showJoinInput(): void {
        const section = this.el.querySelector('.mm-join-code-section');
        section?.classList.remove('mm-hidden');
        const input = this.el.querySelector('.mm-code-input') as HTMLInputElement;
        input?.focus();
    }

    private hideJoinInput(): void {
        const section = this.el.querySelector('.mm-join-code-section');
        section?.classList.add('mm-hidden');
    }

    private submitJoinCode(): void {
        const input = this.el.querySelector('.mm-code-input') as HTMLInputElement;
        const code = input?.value.trim().toUpperCase();
        if (code && code.length === 6) {
            networkClient.joinRoom(code);
        } else {
            this.showError('Enter a 6-character room code');
        }
    }

    private showError(msg: string): void {
        // Flash error on the relevant section
        const existing = this.el.querySelector('.mm-error');
        existing?.remove();

        const errorEl = document.createElement('div');
        errorEl.className = 'mm-error';
        errorEl.textContent = msg;
        this.el.querySelector('.mm-actions')?.after(errorEl);

        setTimeout(() => errorEl.remove(), 4000);
    }

    private updateConnectionStatus(status: string): void {
        if (!this.statusDot || !this.statusText) return;

        this.statusDot.className = 'mm-status-dot';
        switch (status) {
            case 'connected':
                this.statusDot.classList.add('mm-status--online');
                this.statusText.textContent = 'Online';
                break;
            case 'connecting':
                this.statusDot.classList.add('mm-status--connecting');
                this.statusText.textContent = 'Connecting...';
                break;
            case 'disconnected':
                this.statusDot.classList.add('mm-status--offline');
                this.statusText.textContent = 'Offline';
                break;
            case 'error':
                this.statusDot.classList.add('mm-status--error');
                this.statusText.textContent = 'Connection Error';
                break;
        }
    }

    show(): void {
        this.el.style.display = 'flex';
        this.updateConnectionStatus(networkClient.status);
        this.hideJoinInput();
    }

    hide(): void {
        this.el.style.display = 'none';
    }

    dispose(): void {
        this.unsubs.forEach(u => u());
        this.el.remove();
    }
}
