// ================================================
// Movement System - Hold-to-Move with Fast Rotation (UPDATED)
// ================================================

import type { ShipEntity, Vector3D } from '../types';
import { distanceXZ, angleXZ, clamp } from '../utils';
import { targetingSystem } from './TargetingSystem';

// Fast rotation - ship turns almost instantly
const BASE_TURN_SPEED = 15; // Much faster turning

export class MovementSystem {
    private isInitialized = false;

    constructor() { }

    /**
     * Initialize movement system
     */
    init(): void {
        if (this.isInitialized) return;
        this.isInitialized = true;
    }

    /**
     * Update ship movement with Independent Rotation (Strafe)
     */
    updateShip(ship: ShipEntity, deltaTime: number): void {
        if (!ship.isActive) return;

        // 1. Handle Movement (Position)
        if (ship.targetPosition) {
            const currentPos = ship.position;
            const targetPos = ship.targetPosition;
            const distance = distanceXZ(currentPos, targetPos);

            if (distance < 1) {
                ship.isMoving = false;
                ship.targetPosition = null;
            } else {
                ship.isMoving = true;
                const moveSpeed = ship.speed * deltaTime;
                const moveDistance = Math.min(moveSpeed, distance);

                // Calculate normalized direction vector towards target position
                const dx = targetPos.x - currentPos.x;
                const dz = targetPos.z - currentPos.z;
                const length = Math.sqrt(dx * dx + dz * dz);
                
                if (length > 0) {
                    ship.position.x += (dx / length) * moveDistance;
                    ship.position.z += (dz / length) * moveDistance;
                }
            }
        }

        // 2. Handle Rotation (Heading)
        let targetAngle = ship.rotation;
        const lockedTarget = targetingSystem.getLockedTarget();

        // Check if this ship is the player (only player follows targeting system logic)
        if (ship.type === 'player' && lockedTarget && lockedTarget.isActive) {
             targetAngle = angleXZ(ship.position, lockedTarget.position);
        } else if (ship.isMoving && ship.targetPosition) {
             // Face movement direction if not locked
             targetAngle = angleXZ(ship.position, ship.targetPosition);
        }

        // Apply Rotation
        let angleDiff = targetAngle - ship.rotation;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

        const turnSpeed = BASE_TURN_SPEED * deltaTime;

        if (Math.abs(angleDiff) < turnSpeed) {
            ship.rotation = targetAngle;
        } else {
            ship.rotation += clamp(angleDiff, -turnSpeed, turnSpeed);
        }
    }

    /**
     * Set ship target position
     */
    setTargetPosition(ship: ShipEntity, position: Vector3D): void {
        ship.targetPosition = { ...position };
        ship.isMoving = true;
    }

    /**
     * Stop ship movement
     */
    stopMovement(ship: ShipEntity): void {
        ship.targetPosition = null;
        ship.isMoving = false;
    }

    /**
     * Check if ship is moving
     */
    isMoving(ship: ShipEntity): boolean {
        return ship.isMoving && ship.targetPosition !== null;
    }

    /**
     * Get remaining distance to target
     */
    getDistanceToTarget(ship: ShipEntity): number {
        if (!ship.targetPosition) return 0;
        return distanceXZ(ship.position, ship.targetPosition);
    }

    /**
     * Cleanup
     */
    dispose(): void {
        // Nothing to clean up now
    }
}

// Singleton instance
export const movementSystem = new MovementSystem();
