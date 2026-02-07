// ================================================
// Radiation System - Map Boundaries
// ================================================

import { eventBus, GameEvents } from '../core/EventBus';
import type { ShipEntity } from '../types';
import { sectorManager } from '../world/SectorManager';

// Radiation zone settings
const WARNING_TIME = 10; // Seconds before damage
const DAMAGE_PER_SECOND = 2000; // Damage when out of bounds

export class RadiationSystem {
    private warningTimer: number = 0;
    private isOutOfBounds: boolean = false;
    private isInitialized = false;

    constructor() { }

    init(): void {
        this.isInitialized = true;
    }

    /**
     * Update radiation logic
     */
    update(player: ShipEntity, deltaTime: number): void {
        if (!player || !player.isActive) return;

        // Get sector size from config
        const activeSector = sectorManager.getActiveSector();
        const sectorSize = activeSector?.config.size || 5000;

        // Check bounds (assuming 0,0 is center of sector)
        const x = Math.abs(player.position.x);
        const z = Math.abs(player.position.z);
        const halfSize = sectorSize / 2;

        const isOut = x > halfSize || z > halfSize;

        if (isOut) {
            if (!this.isOutOfBounds) {
                this.isOutOfBounds = true;
                this.warningTimer = 0;
                eventBus.emit(GameEvents.UI_NOTIFICATION, {
                    message: 'WARNING: LEAVING SECTOR! RADIATION IMMINENT!',
                    type: 'warning',
                    duration: 5000
                });
            }

            this.warningTimer += deltaTime;

            // Update UI/Warning logic
            const remaining = Math.max(0, WARNING_TIME - this.warningTimer);

            if (remaining > 0) {
                if (Math.floor(this.warningTimer) % 2 === 0) {
                    // Flashing warning could go here or processed by UI
                }
            } else {
                // Apply Damage
                this.applyRadiationDamage(player, deltaTime);
            }

        } else {
            if (this.isOutOfBounds) {
                this.isOutOfBounds = false;
                this.warningTimer = 0;
                eventBus.emit(GameEvents.UI_NOTIFICATION, {
                    message: 'Returned to Safe Zone',
                    type: 'success',
                    duration: 2000
                });
            }
        }
    }

    /**
     * Apply damage
     */
    private applyRadiationDamage(player: ShipEntity, deltaTime: number): void {
        const damage = DAMAGE_PER_SECOND * deltaTime;

        // Direct hull damage, ignore shields for radiation? Or standard?
        // Let's do standard damage but effectively
        // We need to bypass shields typically for "Environment" damage, but let's just reduce HP directly
        player.health = Math.max(0, player.health - damage);

        eventBus.emit(GameEvents.PLAYER_DAMAGE, {
            target: player,
            damage: damage
        });

        if (player.health <= 0) {
            eventBus.emit(GameEvents.PLAYER_DEATH, { entity: player });
        }
    }

    dispose(): void {
        // Cleanup
    }
}

export const radiationSystem = new RadiationSystem();
