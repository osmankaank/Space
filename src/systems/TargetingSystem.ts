// ================================================
// Targeting System - Lock-on Mechanics
// ================================================

import type { Entity, ShipEntity, Vector3D } from '../types';
import { eventBus, GameEvents } from '../core/EventBus';
import { entityManager } from '../core/EntityManager';
import { sectorManager } from '../world/SectorManager';
import { distanceXZ } from '../utils';
import { LASER_RANGE } from '../constants';

export class TargetingSystem {
    private lockedTarget: Entity | null = null;
    private lockRange: number = LASER_RANGE;
    private isInitialized = false;

    constructor() { }

    /**
     * Initialize targeting system
     */
    init(): void {
        if (this.isInitialized) return;

        // Listen for click events
        eventBus.on(GameEvents.INPUT_CLICK, this.handleClick.bind(this)); 
        
        // Listen for sector transitions to clear target
        eventBus.on('transition:start', this.unlockTarget.bind(this));

        this.isInitialized = true;
    }

    /**
     * Handle click for targeting
     */
    private handleClick(data: {
        worldPosition: Vector3D;
        ctrlKey: boolean;
    }): void {
        // Try to target regardless of key state
        // If we found a target, we lock it.
        this.tryLockTarget(data.worldPosition);
    }

    /**
     * Try to lock onto a target near the click position
     */
    tryLockTarget(clickPosition: Vector3D): Entity | null {
        const clickRadius = 50; // Increased radius for easier clicking
        const currentSectorId = sectorManager.getActiveSectorId();

        // Find potential targets
        const enemies = entityManager.getEntitiesByType('enemy_ship');
        const aliens = entityManager.getEntitiesByType('ai_alien');
        
        // Filter by sector!
        // Allow if sector matches OR if entity has no sectorId (failsafe for legacy/local objects)
        const potentialTargets = [...enemies, ...aliens].filter(
            e => !e.sectorId || e.sectorId === currentSectorId
        );

        let nearestTarget: Entity | null = null;
        let nearestDistance = clickRadius;

        for (const target of potentialTargets) {
            if (!target.isActive) continue;

            const distance = distanceXZ(clickPosition, target.position);
            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearestTarget = target;
            }
        }

        if (nearestTarget) {
            this.lockTarget(nearestTarget);
        }

        return nearestTarget;
    }

    /**
     * Lock onto a specific target
     */
    lockTarget(target: Entity): void {
        this.lockedTarget = target;
        eventBus.emit(GameEvents.PLAYER_TARGET_LOCK, { target });
    }

    /**
     * Unlock current target
     */
    unlockTarget(): void {
        if (this.lockedTarget) {
            eventBus.emit(GameEvents.PLAYER_TARGET_UNLOCK, { target: this.lockedTarget });
            this.lockedTarget = null;
        }
    }

    /**
     * Get currently locked target
     */
    getLockedTarget(): Entity | null {
        return this.lockedTarget;
    }

    /**
     * Check if a target is locked
     */
    hasTarget(): boolean {
        return this.lockedTarget !== null && this.lockedTarget.isActive;
    }

    /**
     * Check if target is in range
     */
    isTargetInRange(sourcePosition: Vector3D): boolean {
        if (!this.lockedTarget) return false;

        const distance = distanceXZ(sourcePosition, this.lockedTarget.position);
        return distance <= this.lockRange;
    }

    /**
     * Get distance to target
     */
    getDistanceToTarget(sourcePosition: Vector3D): number {
        if (!this.lockedTarget) return Infinity;
        return distanceXZ(sourcePosition, this.lockedTarget.position);
    }

    /**
     * Get angle to target
     */
    getAngleToTarget(sourcePosition: Vector3D): number {
        if (!this.lockedTarget) return 0;
        return Math.atan2(
            this.lockedTarget.position.x - sourcePosition.x,
            this.lockedTarget.position.z - sourcePosition.z
        );
    }

    /**
     * Update targeting (check if target still valid)
     */
    update(): void {
        if (this.lockedTarget) {
            // Check if target is still active
            if (!this.lockedTarget.isActive) {
                this.unlockTarget();
            }
        }
    }

    /**
     * Check if a position is near any enemy (for cursor hover)
     */
    isNearEnemy(position: Vector3D, radius: number = 30): boolean {
        const enemies = entityManager.getEntitiesByType('enemy_ship');
        const aliens = entityManager.getEntitiesByType('ai_alien');
        const currentSectorId = sectorManager.getActiveSectorId();
        
        const potentialTargets = [...enemies, ...aliens].filter(
            e => !e.sectorId || e.sectorId === currentSectorId
        );

        for (const target of potentialTargets) {
            if (!target.isActive) continue;
            const distance = distanceXZ(position, target.position);
            if (distance < radius) return true;
        }
        return false;
    }

    /**
     * Set lock range
     */
    setLockRange(range: number): void {
        this.lockRange = range;
    }

    /**
     * Get lock range
     */
    getLockRange(): number {
        return this.lockRange;
    }

    /**
     * Cleanup
     */
    dispose(): void {
        this.lockedTarget = null;
        eventBus.clearEvent(GameEvents.INPUT_CLICK);
    }
}

// Singleton instance
export const targetingSystem = new TargetingSystem();
