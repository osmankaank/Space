// ================================================
// Event System - Pub/Sub Pattern
// ================================================

type EventCallback<T = unknown> = (data: T) => void;

interface EventSubscription {
    unsubscribe: () => void;
}

class EventBus {
    private events: Map<string, Set<EventCallback>> = new Map();

    /**
     * Subscribe to an event
     */
    on<T>(event: string, callback: EventCallback<T>): EventSubscription {
        if (!this.events.has(event)) {
            this.events.set(event, new Set());
        }
        this.events.get(event)!.add(callback as EventCallback);

        return {
            unsubscribe: () => this.off(event, callback),
        };
    }

    /**
     * Subscribe to an event once
     */
    once<T>(event: string, callback: EventCallback<T>): EventSubscription {
        const wrapper: EventCallback<T> = (data) => {
            callback(data);
            this.off(event, wrapper);
        };
        return this.on(event, wrapper);
    }

    /**
     * Unsubscribe from an event
     */
    off<T>(event: string, callback: EventCallback<T>): void {
        const callbacks = this.events.get(event);
        if (callbacks) {
            callbacks.delete(callback as EventCallback);
            if (callbacks.size === 0) {
                this.events.delete(event);
            }
        }
    }

    /**
     * Emit an event
     */
    emit<T>(event: string, data?: T): void {
        const callbacks = this.events.get(event);
        if (callbacks) {
            callbacks.forEach((callback) => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Error in event handler for "${event}":`, error);
                }
            });
        }
    }

    /**
     * Clear all event listeners
     */
    clear(): void {
        this.events.clear();
    }

    /**
     * Remove all listeners for a specific event
     */
    clearEvent(event: string): void {
        this.events.delete(event);
    }
}

// Singleton instance
export const eventBus = new EventBus();

// Game Event Names
export const GameEvents = {
    // Input Events
    INPUT_CLICK: 'input:click',
    INPUT_RIGHT_CLICK: 'input:rightClick',
    INPUT_KEY_DOWN: 'input:keyDown',
    INPUT_KEY_UP: 'input:keyUp',

    // Player Events
    PLAYER_MOVE: 'player:move',
    PLAYER_FIRE: 'player:fire',
    PLAYER_TARGET_LOCK: 'player:targetLock',
    PLAYER_TARGET_UNLOCK: 'player:targetUnlock',
    PLAYER_CONFIG_CHANGE: 'player:configChange',
    PLAYER_CONFIG_REQUEST: 'player:configRequest',
    PLAYER_AMMO_CHANGE: 'player:ammoChange',
    PLAYER_DAMAGE: 'player:damage',
    PLAYER_HEAL: 'player:heal',
    PLAYER_DEATH: 'player:death',
    PLAYER_RESPAWN: 'player:respawn',
    PLAYER_LEVEL_UP: 'player:levelUp',
    PLAYER_STATS: 'player:stats', // New: Unified player stats update event

    // Combat Events
    PROJECTILE_SPAWN: 'combat:projectileSpawn',
    PROJECTILE_HIT: 'combat:projectileHit',
    PROJECTILE_DESTROYED: 'combat:projectileDestroyed',
    ROCKET_SPAWN: 'combat:rocketSpawn',
    ROCKET_HIT: 'combat:rocketHit',
    ENTITY_DESTROYED: 'combat:entityDestroyed',

    // Match Events
    MATCH_START: 'match:start',
    MATCH_END: 'match:end',
    MATCH_PAUSE: 'match:pause',
    MATCH_RESUME: 'match:resume',
    TICKETS_UPDATE: 'match:ticketsUpdate',
    MATCH_TIMER_UPDATE: 'match:timerUpdate', // New: Match timer update event

    // Strategic Events
    STATION_CAPTURE_START: 'strategic:captureStart',
    STATION_CAPTURE_END: 'strategic:captureEnd',
    BEACON_PLACED: 'strategic:beaconPlaced',
    BEACON_DESTROYED: 'strategic:beaconDestroyed',

    // Economy Events
    CREDITS_CHANGE: 'economy:creditsChange',
    SHOP_OPEN: 'economy:shopOpen',
    SHOP_CLOSE: 'economy:shopClose',
    SHOP_PURCHASE: 'economy:shopPurchase',

    // UI Events
    UI_NOTIFICATION: 'ui:notification',
    UI_KILL_FEED: 'ui:killFeed',
    UI_UPDATE_HUD: 'ui:updateHud',

    // Multiplayer Events
    MP_CONNECTED: 'mp:connected',
    MP_DISCONNECTED: 'mp:disconnected',
    MP_ROOM_JOINED: 'mp:roomJoined',
    MP_ROOM_LEFT: 'mp:roomLeft',
    MP_GAME_START: 'mp:gameStart',
    MP_GAME_COUNTDOWN: 'mp:gameCountdown',

    // System Events
    GAME_INIT: 'system:init',
    GAME_READY: 'system:ready',
    GAME_ERROR: 'system:error',
} as const;

export type GameEventName = typeof GameEvents[keyof typeof GameEvents];
