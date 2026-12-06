// ================================================
// AI Ship Entity - NPC Alien Logic
// ================================================

import * as THREE from 'three';
import type { AIEntity, Vector3D, TeamType } from '../types';
import { entityManager } from '../core/EntityManager';
import { eventBus, GameEvents } from '../core/EventBus';
import { shipFactory } from '../rendering/ShipFactory';
import { movementSystem } from '../systems/MovementSystem';
import {
    BASE_HEALTH,
    BASE_SHIELD,
    BASE_SPEED,
    AI_SETTINGS
} from '../constants';
import { sectorManager } from '../world/SectorManager';
import { randomRange, distanceXZ } from '../utils';

export class AIShip {
    public entity: AIEntity;
    public mesh: THREE.Group;
    private scene: THREE.Scene;

    private patrolCenter: Vector3D;
    private patrolRadius: number;
    private nextPatrolTime: number = 0;

    private isInitialized = false;

    constructor(
        scene: THREE.Scene,
        position: Vector3D,
        difficulty: number = 1,
        aiType: 'patrol' | 'aggressive' | 'defensive' = 'patrol'
    ) {
        this.scene = scene;
        this.patrolCenter = { ...position };
        this.patrolRadius = 200;

        // Difficulty scaling
        const healthMult = 0.5 + difficulty * 0.25;
        // const damageMult = 0.5 + difficulty * 0.2; // Unused
        
        // Get active sector ID (Mobs always spawn in active sector)
        const currentSectorId = sectorManager.getActiveSectorId() || '4-4';

        // Create AI entity
        this.entity = entityManager.createEntity<AIEntity>('ai_alien', {
            id: undefined,
            type: 'ai_alien',
            sectorId: currentSectorId, // [NEW] Link to sector
            position: { ...position },
            team: 'neutral' as TeamType, // Aliens are neutral/hostile to all
            health: 100,
            maxHealth: 100,
            shield: BASE_SHIELD * healthMult * 0.5,
            maxShield: BASE_SHIELD * healthMult * 0.5,
            speed: BASE_SPEED * 0.5, // Slower (was 0.7)
            currentConfig: 1,
            targetPosition: null,
            lockedTarget: null,
            isMoving: false,
            isFiring: false,
            aiType,
            difficultyLevel: difficulty,
            rewardCredits: Math.floor(50 * difficulty),
            rewardExperience: Math.floor(25 * difficulty),
        });

        // Create visual mesh
        this.mesh = shipFactory.createAlienShip(difficulty);
        this.mesh.position.set(position.x, 5, position.z);
        this.scene.add(this.mesh);
    }

    /**
     * Initialize AI ship
     */
    init(): void {
        if (this.isInitialized) return;

        // Set initial patrol point
        this.setRandomPatrolPoint();

        this.isInitialized = true;
    }

    /**
     * Update AI logic each frame
     */
    update(deltaTime: number, playerPosition?: Vector3D): void {
        if (!this.entity.isActive) return;

        const settings = AI_SETTINGS[this.entity.aiType];

        // Check for player in range
        if (playerPosition) {
            const distToPlayer = distanceXZ(this.entity.position, playerPosition);

            if (distToPlayer < settings.detectionRange) {
                // React based on AI type
                this.handlePlayerDetected(playerPosition, distToPlayer, settings);
            } else {
                // Patrol behavior
                this.updatePatrol(deltaTime);
            }
        } else {
            this.updatePatrol(deltaTime);
        }

        // Update movement
        movementSystem.updateShip(this.entity, deltaTime);

        // Sync mesh with entity
        this.mesh.position.set(
            this.entity.position.x,
            5,
            this.entity.position.z
        );
        this.mesh.rotation.y = this.entity.rotation;
    }

    /**
     * Handle player detected
     */
    private handlePlayerDetected(
        playerPosition: Vector3D,
        distance: number,
        settings: typeof AI_SETTINGS.patrol
    ): void {
        const hpPercent = this.entity.health / this.entity.maxHealth;

        // FLEE if low health
        if (hpPercent < 0.3) {
            this.entity.isFiring = false; // Stop firing to focus on escape

            const retreatDir = {
                x: this.entity.position.x - playerPosition.x,
                y: 0,
                z: this.entity.position.z - playerPosition.z,
            };
            const len = Math.sqrt(retreatDir.x ** 2 + retreatDir.z ** 2);
            // Move far away
            const retreatPos: Vector3D = {
                x: this.entity.position.x + (retreatDir.x / len) * 300,
                y: 0,
                z: this.entity.position.z + (retreatDir.z / len) * 300,
            };
            movementSystem.setTargetPosition(this.entity, retreatPos);
            return;
        }

        switch (this.entity.aiType) {
            case 'aggressive':
                // Chase player
                if (distance > settings.attackRange * 0.5) {
                    movementSystem.setTargetPosition(this.entity, playerPosition);
                }
                this.entity.isFiring = distance < settings.attackRange;
                break;

            case 'defensive':
                // Retreat if too close
                if (distance < settings.attackRange * 0.4) {
                    const retreatDir = {
                        x: this.entity.position.x - playerPosition.x,
                        y: 0,
                        z: this.entity.position.z - playerPosition.z,
                    };
                    const len = Math.sqrt(retreatDir.x ** 2 + retreatDir.z ** 2);
                    const retreatPos: Vector3D = {
                        x: this.entity.position.x + (retreatDir.x / len) * 150,
                        y: 0,
                        z: this.entity.position.z + (retreatDir.z / len) * 150,
                    };
                    movementSystem.setTargetPosition(this.entity, retreatPos);
                }
                this.entity.isFiring = distance < settings.attackRange;
                break;

            case 'patrol':
            default:
                // Only engage if close
                if (distance < settings.attackRange) {
                    this.entity.isFiring = true;
                    // Stationary or very slow movement when attacking
                    // Stop trying to orbit, just turn and shoot
                    if (distance > settings.attackRange * 0.8) {
                        // Move closer slightly
                        movementSystem.setTargetPosition(this.entity, playerPosition);
                    } else {
                        // Stop to shoot
                        movementSystem.stopMovement(this.entity);
                    }
                } else {
                    this.entity.isFiring = false;
                }
                break;
        }
    }

    /**
     * Update patrol behavior
     */
    private updatePatrol(deltaTime: number): void {
        const now = performance.now();

        if (now > this.nextPatrolTime || !this.entity.isMoving) {
            this.setRandomPatrolPoint();
            this.nextPatrolTime = now + randomRange(3000, 8000);
        }

        this.entity.isFiring = false;
    }

    /**
     * Set random patrol point
     */
    private setRandomPatrolPoint(): void {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * this.patrolRadius;

        const patrolPoint: Vector3D = {
            x: this.patrolCenter.x + Math.cos(angle) * distance,
            y: 0,
            z: this.patrolCenter.z + Math.sin(angle) * distance,
        };

        movementSystem.setTargetPosition(this.entity, patrolPoint);
    }

    /**
     * Take damage
     */
    takeDamage(amount: number): boolean {
        // Apply to shield first
        if (this.entity.shield > 0) {
            const shieldDamage = Math.min(this.entity.shield, amount);
            this.entity.shield -= shieldDamage;
            amount -= shieldDamage;
        }

        // Then health
        this.entity.health -= amount;

        if (this.entity.health <= 0) {
            this.destroy();
            return true;
        }
        return false;
    }

    /**
     * Destroy this AI ship
     */
    destroy(): void {
        this.entity.isActive = false;
        this.mesh.visible = false;

        eventBus.emit(GameEvents.ENTITY_DESTROYED, {
            entity: this.entity,
            credits: this.entity.rewardCredits,
            experience: this.entity.rewardExperience,
        });
    }

    /**
     * Cleanup
     */
    dispose(): void {
        this.scene.remove(this.mesh);
        entityManager.removeEntity(this.entity.id);
    }
}
