// ================================================
// Game State Manager
// ================================================

import type { MatchState, TeamType } from '../types';
import { MAX_TICKETS, MATCH_DURATION } from '../constants';
import { eventBus, GameEvents } from './EventBus';

export class GameState {
    private matchState: MatchState;
    private isInitialized = false;

    constructor() {
        this.matchState = this.createDefaultMatchState();
    }

    /**
     * Create default match state
     */
    private createDefaultMatchState(): MatchState {
        return {
            isActive: false,
            isPaused: false,
            matchTime: 0,
            maxMatchTime: MATCH_DURATION,
            earthTickets: MAX_TICKETS,
            marsTickets: MAX_TICKETS,
            maxTickets: MAX_TICKETS,
            winner: null,
        };
    }

    /**
     * Initialize game state
     */
    init(): void {
        if (this.isInitialized) return;
        this.isInitialized = true;
    }

    /**
     * Start a new match
     */
    startMatch(): void {
        this.matchState = this.createDefaultMatchState();
        this.matchState.isActive = true;
        eventBus.emit(GameEvents.MATCH_START, { ...this.matchState });
    }

    /**
     * End the current match
     */
    endMatch(winner: TeamType | null): void {
        this.matchState.isActive = false;
        this.matchState.winner = winner;
        eventBus.emit(GameEvents.MATCH_END, { winner, matchState: { ...this.matchState } });
    }

    /**
     * Update match time
     */
    updateTime(deltaTime: number): void {
        if (!this.matchState.isActive || this.matchState.isPaused) return;

        this.matchState.matchTime += deltaTime;

        // Check time limit
        if (this.matchState.matchTime >= this.matchState.maxMatchTime) {
            const winner = this.determineWinner();
            this.endMatch(winner);
        }
    }

    /**
     * Modify team tickets
     */
    modifyTickets(team: TeamType, amount: number): void {
        if (team === 'earth') {
            this.matchState.earthTickets = Math.max(0, this.matchState.earthTickets + amount);
            if (this.matchState.earthTickets <= 0) {
                this.endMatch('mars');
            }
        } else {
            this.matchState.marsTickets = Math.max(0, this.matchState.marsTickets + amount);
            if (this.matchState.marsTickets <= 0) {
                this.endMatch('earth');
            }
        }

        eventBus.emit(GameEvents.TICKETS_UPDATE, {
            earthTickets: this.matchState.earthTickets,
            marsTickets: this.matchState.marsTickets,
        });
    }

    /**
     * Drain tickets (called when holding stations)
     */
    drainTickets(team: TeamType, amount: number): void {
        this.modifyTickets(team, -amount);
    }

    /**
     * Determine winner based on tickets
     */
    private determineWinner(): TeamType | null {
        if (this.matchState.earthTickets > this.matchState.marsTickets) {
            return 'earth';
        } else if (this.matchState.marsTickets > this.matchState.earthTickets) {
            return 'mars';
        }
        return null; // Draw
    }

    /**
     * Pause/unpause match
     */
    togglePause(): void {
        this.matchState.isPaused = !this.matchState.isPaused;
        eventBus.emit(this.matchState.isPaused ? GameEvents.MATCH_PAUSE : GameEvents.MATCH_RESUME);
    }

    /**
     * Get match state
     */
    getMatchState(): MatchState {
        return { ...this.matchState };
    }

    /**
     * Get remaining time
     */
    getRemainingTime(): number {
        return Math.max(0, this.matchState.maxMatchTime - this.matchState.matchTime);
    }

    /**
     * Check if match is active
     */
    isMatchActive(): boolean {
        return this.matchState.isActive && !this.matchState.isPaused;
    }

    /**
     * Reset state
     */
    reset(): void {
        this.matchState = this.createDefaultMatchState();
    }
}

// Singleton instance
export const gameState = new GameState();
