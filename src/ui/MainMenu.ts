// ================================================
// Main Menu Manager
// ================================================

import { lobbySystem } from '../systems/LobbySystem';

export class MainMenu {
    private container: HTMLElement | null = null;
    private joinModal: HTMLElement | null = null;
    private isInitialized = false;

    constructor() { }

    init(): void {
        if (this.isInitialized) return;

        this.container = document.getElementById('main-menu');
        this.joinModal = document.getElementById('join-modal');

        // Buttons
        document.getElementById('btn-create-lobby')?.addEventListener('click', () => {
            lobbySystem.createLobby();
            this.hide();
        });

        document.getElementById('btn-join-lobby')?.addEventListener('click', () => {
            this.showJoinModal();
        });

        // Join Modal Controls
        document.getElementById('join-close')?.addEventListener('click', () => {
            this.hideJoinModal();
        });

        document.getElementById('btn-confirm-join')?.addEventListener('click', () => {
            const input = document.getElementById('join-code-input') as HTMLInputElement;
            const code = input?.value;
            if (code && code.length === 6) {
                lobbySystem.joinLobby(code);
                this.hideJoinModal();
                this.hide();
            } else {
                alert('Invalid Lobby Code');
            }
        });

        this.isInitialized = true;
    }

    show(): void {
        this.container?.classList.remove('hidden');
    }

    hide(): void {
        this.container?.classList.add('hidden');
    }

    showJoinModal(): void {
        this.joinModal?.classList.remove('hidden');
    }

    hideJoinModal(): void {
        this.joinModal?.classList.add('hidden');
    }
}

export const mainMenu = new MainMenu();
