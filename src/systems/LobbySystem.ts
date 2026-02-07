// ================================================
// Lobby System - Multiplayer Room Adapter
// Bridges NetworkClient events to game systems
// ================================================

import { eventBus, GameEvents } from '../core/EventBus';
import { hudManager } from '../ui/HUD';
import { gameState } from '../core/GameState';
import { networkClient } from '../networking';
import type { MatchConfig, RoomPlayer } from '../networking';

export interface LobbyPlayer {
    id: string;
    name: string;
    team: 'earth' | 'mars';
    shipType: string;
    isHost: boolean;
    isSelf: boolean;
}

export class LobbySystem {
    private isInitialized = false;
    private unsubs: (() => void)[] = [];

    constructor() { }

    init(): void {
        if (this.isInitialized) return;

        // Listen for game start from server
        this.unsubs.push(
            networkClient.onMessage('GAME_START', (msg: any) => {
                const config: MatchConfig = msg.payload.matchConfig;
                this.handleGameStart(config);
            })
        );

        this.isInitialized = true;
    }

    private handleGameStart(config: MatchConfig): void {
        const me = networkClient.getMyPlayer();
        if (!me) return;

        hudManager.showGame();
        gameState.startMatch();

        eventBus.emit(GameEvents.MATCH_START, {
            shipType: me.shipType,
            team: me.team,
            matchConfig: config,
        });
    }

    dispose(): void {
        this.unsubs.forEach(u => u());
        this.unsubs = [];
        this.isInitialized = false;
    }
}

export const lobbySystem = new LobbySystem();
