// ================================================
// Configuration System - Ship Stat Presets
// ================================================

import type { PlayerEntity, ConfigurationPreset } from '../types';
import { eventBus, GameEvents } from '../core/EventBus';
import { DEFAULT_CONFIGURATIONS } from '../constants';

export class ConfigurationSystem {
    private isInitialized = false;
    private lastConfigSwapTime = 0;

    constructor() { }

    /**
     * Initialize configuration system
     */
    init(): void {
        if (this.isInitialized) return;

        // Listen for config change key
        eventBus.on(GameEvents.INPUT_KEY_DOWN, this.handleKeyDown.bind(this));

        this.isInitialized = true;
    }

    /**
     * Handle key down for config swap
     */
    private handleKeyDown(data: { key: string }): void {
        const now = Date.now();
        if (now - this.lastConfigSwapTime < 250) return; // Debounce 250ms

        if (data.key === 'c') {
            // Emit a request event - the player instance will perform the swap for itself
            eventBus.emit(GameEvents.PLAYER_CONFIG_REQUEST);
            this.lastConfigSwapTime = now;
        }
    }

    /**
     * Swap player configuration
     */
    swapConfiguration(player: PlayerEntity): void {
        const numConfigs = player.configurations.length;
        player.currentConfig = (player.currentConfig % numConfigs) + 1;

        // Apply new config stats
        this.applyConfiguration(player);

        eventBus.emit(GameEvents.PLAYER_CONFIG_CHANGE, {
            configId: player.currentConfig,
            config: player.configurations[player.currentConfig - 1],
        });
    }

    /**
     * Apply configuration to player stats
     */
    applyConfiguration(player: PlayerEntity): void {
        const config = player.configurations[player.currentConfig - 1];
        if (!config) return;

        // Update player speed based on config
        player.speed = config.config.speed;
    }

    /**
     * Get current configuration
     */
    getCurrentConfig(player: PlayerEntity): ConfigurationPreset | null {
        return player.configurations[player.currentConfig - 1] || null;
    }

    /**
     * Get configuration by ID
     */
    getConfigById(player: PlayerEntity, configId: number): ConfigurationPreset | null {
        return player.configurations.find(c => c.id === configId) || null;
    }

    /**
     * Create default configurations for new player
     */
    getDefaultConfigurations(): ConfigurationPreset[] {
        return DEFAULT_CONFIGURATIONS.map(c => ({ ...c, config: { ...c.config } }));
    }

    /**
     * Cleanup
     */
    dispose(): void {
        eventBus.clearEvent(GameEvents.INPUT_KEY_DOWN);
    }
}

// Singleton instance  
export const configurationSystem = new ConfigurationSystem();
