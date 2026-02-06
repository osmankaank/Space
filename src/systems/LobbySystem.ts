// ================================================
// Lobby System - 5v5 Team Management
// ================================================

import { eventBus, GameEvents } from '../core/EventBus';
import { hudManager } from '../ui/HUD';
import { gameState } from '../core/GameState';

export interface LobbyPlayer {
    id: string;
    name: string;
    team: 'earth' | 'mars';
    shipType: string;
    isHost: boolean;
    isSelf: boolean;
}

export class LobbySystem {
    private container: HTMLElement | null = null;
    private codeDisplay: HTMLElement | null = null;
    private isInitialized = false;
    private currentLobbyCode: string = '';

    // Mock State for single player prototype
    private players: LobbyPlayer[] = [];
    private myPlayerId: string = 'player-1';

    constructor() { }

    init(): void {
        if (this.isInitialized) return;

        this.container = document.getElementById('lobby-screen');
        this.codeDisplay = document.getElementById('lobby-code');

        // Ship Selection
        const shipOptions = document.querySelectorAll('.ship-option');
        shipOptions.forEach(opt => {
            opt.addEventListener('click', () => {
                const shipType = (opt as HTMLElement).dataset.ship;
                // Deselect others
                shipOptions.forEach(o => o.classList.remove('selected'));
                opt.classList.add('selected');

                // Update my player ship
                const me = this.players.find(p => p.isSelf);
                if (me && shipType) {
                    me.shipType = shipType;
                    this.renderSlots();
                }
            });
        });

        // Slot Logic (Team Switching)
        const slots = document.querySelectorAll('.player-slot');
        slots.forEach(slot => {
            slot.addEventListener('click', () => {
                const slotId = (slot as HTMLElement).dataset.slot; // e.g., 'blue-1'
                if (!slotId) return;

                const isBlue = slotId.startsWith('blue');
                const targetTeam = isBlue ? 'earth' : 'mars';

                // Move self to this team/slot
                const me = this.players.find(p => p.isSelf);
                if (me) {
                    me.team = targetTeam;
                    this.renderSlots();
                }
            });
        });

        // Actions
        document.getElementById('btn-leave-lobby')?.addEventListener('click', () => {
            this.leaveLobby();
        });

        document.getElementById('btn-start-game')?.addEventListener('click', () => {
            this.startGame();
        });

        this.isInitialized = true;
    }

    createLobby(): void {
        this.currentLobbyCode = this.generateCode();
        if (this.codeDisplay) this.codeDisplay.textContent = this.currentLobbyCode;

        // Reset players: Me + Empty slots logic managed by rendering
        this.players = [{
            id: this.myPlayerId,
            name: 'Commander',
            team: 'earth', // Default Blue
            shipType: 'phoenix',
            isHost: true,
            isSelf: true
        }];

        this.show();
        this.renderSlots();
    }

    joinLobby(code: string): void {
        this.currentLobbyCode = code;
        if (this.codeDisplay) this.codeDisplay.textContent = code;

        // Mock Join: Add self as Guest
        this.players = [{
            id: 'host',
            name: 'Host Player',
            team: 'earth',
            shipType: 'phoenix',
            isHost: true,
            isSelf: false
        }, {
            id: this.myPlayerId,
            name: 'Guest Player',
            team: 'mars', // Default Red for guest
            shipType: 'valkyrie',
            isHost: false,
            isSelf: true
        }];

        this.show();
        this.renderSlots();
    }

    private renderSlots(): void {
        // Clear all slots first
        const allSlots = document.querySelectorAll('.player-slot');
        allSlots.forEach(s => {
            s.innerHTML = '<span>Empty Slot</span>';
            s.className = 'player-slot empty';
        });

        // Place players in slots
        // Simple logic: Fill slots 1-5 for each team
        let blueCount = 0;
        let redCount = 0;

        this.players.forEach(p => {
            let slotElement: HTMLElement | null = null;

            if (p.team === 'earth') {
                blueCount++;
                slotElement = document.querySelector(`.player-slot[data-slot="blue-${blueCount}"]`);
            } else {
                redCount++;
                slotElement = document.querySelector(`.player-slot[data-slot="red-${redCount}"]`);
            }

            if (slotElement) {
                slotElement.className = 'player-slot filled';
                if (p.isSelf) slotElement.classList.add('self');

                slotElement.innerHTML = `
                    <div class="slot-info">
                        <span class="slot-name">${p.name} ${p.isHost ? '👑' : ''}</span>
                        <span class="slot-ship">${p.shipType.toUpperCase()}</span>
                    </div>
                 `;
            }
        });
    }

    startGame(): void {
        this.hide();
        // Trigger Game Start
        // We need to tell Main to start the loop or showing HUD
        hudManager.showGame();

        // Notify game to spawn correct ship for player
        const me = this.players.find(p => p.isSelf);
        if (me) {
            gameState.startMatch(); // Start the timer and game state
            eventBus.emit(GameEvents.MATCH_START, {
                shipType: me.shipType,
                team: me.team
            });
        }
    }

    leaveLobby(): void {
        this.hide();
        document.getElementById('main-menu')?.classList.remove('hidden');
    }

    show(): void {
        this.container?.classList.remove('hidden');
    }

    hide(): void {
        this.container?.classList.add('hidden');
    }

    private generateCode(): string {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }
}

export const lobbySystem = new LobbySystem();
