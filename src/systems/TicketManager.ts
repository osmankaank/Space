// ================================================
// Ticket Manager System - Faction War Score
// ================================================

import { eventBus, GameEvents } from '../core/EventBus';
import type { TeamType } from '../types';

export interface TicketState {
    earthTickets: number;
    marsTickets: number;
    matchActive: boolean;
    winner: TeamType | null;
}

// Ticket configuration
const TICKET_CONFIG = {
    INITIAL_TICKETS: 10,            // Starting tickets per team
    SHIP_DEATH_COST: 5,             // Tickets lost per ship death
    BASE_DAMAGE_COST: 1,            // Tickets per 100 damage to base
    BASE_DAMAGE_THRESHOLD: 100,     // Damage needed for 1 ticket
};

export class TicketManager {
    private static instance: TicketManager;

    private earthTickets: number = TICKET_CONFIG.INITIAL_TICKETS;
    private marsTickets: number = TICKET_CONFIG.INITIAL_TICKETS;
    private matchActive: boolean = false;
    private winner: TeamType | null = null;
    
    // Track base damage for ticket drain
    private earthBaseDamageAccum: number = 0;
    private marsBaseDamageAccum: number = 0;

    private isInitialized = false;

    private constructor() {}

    static getInstance(): TicketManager {
        if (!TicketManager.instance) {
            TicketManager.instance = new TicketManager();
        }
        return TicketManager.instance;
    }

    /**
     * Initialize ticket manager
     */
    init(): void {
        if (this.isInitialized) return;

        // Listen for bot/player deaths
        eventBus.on('bot:destroyed', this.handleBotDeath.bind(this));
        eventBus.on(GameEvents.PLAYER_DEATH, this.handlePlayerDeath.bind(this));
        eventBus.on('base:damaged', this.handleBaseDamage.bind(this));

        this.isInitialized = true;
    }

    /**
     * Start a new match
     */
    startMatch(): void {
        this.earthTickets = TICKET_CONFIG.INITIAL_TICKETS;
        this.marsTickets = TICKET_CONFIG.INITIAL_TICKETS;
        this.matchActive = true;
        this.winner = null;
        this.earthBaseDamageAccum = 0;
        this.marsBaseDamageAccum = 0;

        this.emitUpdate();

        eventBus.emit('tickets:matchStart', {
            earthTickets: this.earthTickets,
            marsTickets: this.marsTickets,
        });
    }

    /**
     * End the current match
     */
    endMatch(winner: TeamType): void {
        this.matchActive = false;
        this.winner = winner;

        eventBus.emit('tickets:matchEnd', {
            winner,
            earthTickets: this.earthTickets,
            marsTickets: this.marsTickets,
        });
    }

    /**
     * Handle bot death
     */
    private handleBotDeath(data: { team: TeamType; botName: string }): void {
        if (!this.matchActive) return;

        this.bleedTickets(data.team, TICKET_CONFIG.SHIP_DEATH_COST);
        
        eventBus.emit(GameEvents.UI_KILL_FEED, {
            killer: 'Enemy',
            victim: data.botName,
            killerTeam: data.team === 'earth' ? 'mars' : 'earth',
        });
    }

    /**
     * Handle player death
     */
    private handlePlayerDeath(data: { team: TeamType; playerName?: string }): void {
        if (!this.matchActive) return;

        this.bleedTickets(data.team, TICKET_CONFIG.SHIP_DEATH_COST);
    }

    /**
     * Handle base damage
     */
    private handleBaseDamage(data: { team: TeamType; damage: number }): void {
        if (!this.matchActive) return;

        if (data.team === 'earth') {
            this.earthBaseDamageAccum += data.damage;
            while (this.earthBaseDamageAccum >= TICKET_CONFIG.BASE_DAMAGE_THRESHOLD) {
                this.earthBaseDamageAccum -= TICKET_CONFIG.BASE_DAMAGE_THRESHOLD;
                this.bleedTickets('earth', TICKET_CONFIG.BASE_DAMAGE_COST);
            }
        } else {
            this.marsBaseDamageAccum += data.damage;
            while (this.marsBaseDamageAccum >= TICKET_CONFIG.BASE_DAMAGE_THRESHOLD) {
                this.marsBaseDamageAccum -= TICKET_CONFIG.BASE_DAMAGE_THRESHOLD;
                this.bleedTickets('mars', TICKET_CONFIG.BASE_DAMAGE_COST);
            }
        }
    }

    /**
     * Bleed tickets from a team
     */
    bleedTickets(team: TeamType, amount: number): void {
        if (!this.matchActive) return;

        if (team === 'earth') {
            this.earthTickets = Math.max(0, this.earthTickets - amount);
            if (this.earthTickets <= 0) {
                this.endMatch('mars');
            }
        } else {
            this.marsTickets = Math.max(0, this.marsTickets - amount);
            if (this.marsTickets <= 0) {
                this.endMatch('earth');
            }
        }

        this.emitUpdate();
    }

    /**
     * Emit ticket update event
     */
    private emitUpdate(): void {
        eventBus.emit('tickets:update', {
            earthTickets: this.earthTickets,
            marsTickets: this.marsTickets,
        });

        // Also emit to standard game state
        eventBus.emit(GameEvents.TICKETS_UPDATE, {
            earthTickets: this.earthTickets,
            marsTickets: this.marsTickets,
        });
    }

    /**
     * Get current ticket state
     */
    getState(): TicketState {
        return {
            earthTickets: this.earthTickets,
            marsTickets: this.marsTickets,
            matchActive: this.matchActive,
            winner: this.winner,
        };
    }

    /**
     * Get earth tickets
     */
    getEarthTickets(): number {
        return this.earthTickets;
    }

    /**
     * Get mars tickets
     */
    getMarsTickets(): number {
        return this.marsTickets;
    }

    /**
     * Check if match is active
     */
    isMatchActive(): boolean {
        return this.matchActive;
    }

    /**
     * Get winner
     */
    getWinner(): TeamType | null {
        return this.winner;
    }

    /**
     * Reset for testing
     */
    reset(): void {
        this.earthTickets = TICKET_CONFIG.INITIAL_TICKETS;
        this.marsTickets = TICKET_CONFIG.INITIAL_TICKETS;
        this.matchActive = false;
        this.winner = null;
        this.emitUpdate();
    }
}

// Export singleton
export const ticketManager = TicketManager.getInstance();
