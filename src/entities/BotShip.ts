// ================================================
// Bot Ship Entity - Faction War AI Pilots
// ================================================

import * as THREE from 'three';
import type { AIEntity, Vector3D, TeamType, ShipEntity } from '../types';
import { entityManager } from '../core/EntityManager';
import { eventBus, GameEvents } from '../core/EventBus';
import { shipFactory } from '../rendering/ShipFactory';
import { movementSystem } from '../systems/MovementSystem';
import { randomRange, distanceXZ, angleXZ } from '../utils';
import { SHIP_TYPES } from '../constants/ships';

// Bot AI States (Dogfight FSM)
export type BotState = 'PATROL' | 'ACQUIRE' | 'DOGFIGHT' | 'RETREAT';

// Bot configuration
const BOT_CONFIG = {
    SENSOR_RANGE: 500,        // Detection range
    COMBAT_DISTANCE: 150,     // Ideal fighting distance
    RETREAT_THRESHOLD: 0.2,   // HP % to trigger retreat
    LOCK_ON_TIME: 1.0,        // Seconds to lock on
    FIRE_RATE: 0.3,           // Seconds between shots
    PATROL_RADIUS: 300,       // Patrol area size
    PATROL_CHANGE_TIME: 5000, // Ms between patrol point changes
};

// Engine trail configuration
const TRAIL_LENGTH = 3;
const TRAIL_UPDATE_INTERVAL = 0.016;

export class BotShip {
    public entity: AIEntity;
    public mesh: THREE.Group;
    public botName: string;
    private parent: THREE.Object3D;

    // FSM State
    private currentState: BotState = 'PATROL';
    private stateTimer: number = 0;
    private lockOnProgress: number = 0;
    private lastFireTime: number = 0;
    private currentTarget: ShipEntity | null = null;

    // Patrol behavior
    private patrolCenter: Vector3D;
    private patrolRadius: number;
    private nextPatrolTime: number = 0;

    // Engine trail
    private trailLine: THREE.Line | null = null;
    private trailPositions: THREE.Vector3[] = [];
    private trailUpdateTimer = 0;

    // Name label
    private nameSprite: THREE.Sprite | null = null;

    private isInitialized = false;

    constructor(
        parent: THREE.Object3D,
        position: Vector3D,
        team: TeamType,
        shipTypeId: string = 'phoenix',
        botName?: string,
        sectorId?: string // [NEW] Link to sector
    ) {
        this.parent = parent;
        this.patrolCenter = { ...position };
        this.patrolRadius = BOT_CONFIG.PATROL_RADIUS;

        // Generate bot name
        const teamPrefix = team === 'earth' ? 'Earth' : 'Mars';
        this.botName = botName || `${teamPrefix} Pilot [BOT]`;

        // Load stats from ship type
        const typeStats = SHIP_TYPES[shipTypeId] || SHIP_TYPES['phoenix'];

        // Create bot entity (using AIEntity type for compatibility)
        this.entity = entityManager.createEntity<AIEntity>('ai_alien', {
            id: undefined, // Let entityManager generate it
            type: 'ai_alien',
            sectorId: sectorId || '4-4', // Default to 4-4 if unknown
            position: { ...position },
            team,
            health: typeStats.health,
            maxHealth: typeStats.maxHealth,
            shield: typeStats.shield,
            maxShield: typeStats.maxShield,
            speed: typeStats.speed * 0.85, // Slightly slower than player
            currentConfig: 1,
            targetPosition: null,
            lockedTarget: null,
            isMoving: false,
            isFiring: false,
            aiType: 'aggressive', // Bots are always aggressive
            difficultyLevel: 2,
            rewardCredits: 100,
            rewardExperience: 50,
        });

        // Create visual mesh using player ship models with team colors
        this.mesh = shipFactory.createShip(team, shipTypeId);
        this.mesh.position.set(position.x, 5, position.z);
        this.parent.add(this.mesh);

        // Create name label
        this.createNameLabel();
    }

    /**
     * Create floating name label above the bot
     */
    private createNameLabel(): void {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d')!;
        canvas.width = 256;
        canvas.height = 64;

        // Style based on team
        const color = this.entity.team === 'earth' ? '#00FFFF' : '#FF6644';
        const bgColor = this.entity.team === 'earth' ? 'rgba(0,100,150,0.5)' : 'rgba(150,50,0,0.5)';

        context.fillStyle = bgColor;
        context.roundRect(0, 16, 256, 40, 8);
        context.fill();

        context.font = 'bold 20px Arial';
        context.textAlign = 'center';
        context.fillStyle = color;
        context.fillText(this.botName, 128, 44);

        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({ 
            map: texture, 
            transparent: true,
            depthTest: false 
        });
        
        this.nameSprite = new THREE.Sprite(material);
        this.nameSprite.scale.set(40, 10, 1);
        this.nameSprite.position.y = 25;
        this.mesh.add(this.nameSprite);
    }

    /**
     * Initialize bot ship
     */
    init(): void {
        if (this.isInitialized) return;

        // Initialize engine trail
        this.initEngineTrail();

        // Set initial patrol point
        this.setRandomPatrolPoint();

        this.isInitialized = true;
    }

    /**
     * Initialize engine trail effect
     */
    private initEngineTrail(): void {
        const startPos = new THREE.Vector3(
            this.entity.position.x,
            5,
            this.entity.position.z
        );

        this.trailPositions = [];
        for (let i = 0; i < TRAIL_LENGTH; i++) {
            this.trailPositions.push(startPos.clone());
        }

        const geometry = new THREE.BufferGeometry().setFromPoints(this.trailPositions);

        // Trail color based on team
        const trailColor = this.entity.team === 'earth' ? 0x00ffff : 0xff4444;

        const material = new THREE.LineBasicMaterial({
            color: trailColor,
            transparent: true,
            opacity: 0.9,
            linewidth: 3,
        });

        this.trailLine = new THREE.Line(geometry, material);
        this.trailLine.frustumCulled = false;
        this.parent.add(this.trailLine);
    }

    /**
     * Update engine trail
     */
    private updateEngineTrail(deltaTime: number): void {
        if (!this.trailLine) return;

        this.trailUpdateTimer += deltaTime;

        if (this.trailUpdateTimer >= TRAIL_UPDATE_INTERVAL) {
            this.trailUpdateTimer = 0;

            const currentPos = new THREE.Vector3(
                this.mesh.position.x,
                this.mesh.position.y,
                this.mesh.position.z
            );

            const engineOffset = 8;
            const totalRotation = this.entity.rotation;
            const behindAngle = totalRotation + Math.PI;

            const engineX = currentPos.x + Math.sin(behindAngle) * engineOffset;
            const engineZ = currentPos.z + Math.cos(behindAngle) * engineOffset;

            const enginePos = new THREE.Vector3(engineX, currentPos.y, engineZ);

            for (let i = this.trailPositions.length - 1; i > 0; i--) {
                this.trailPositions[i].copy(this.trailPositions[i - 1]);
            }

            this.trailPositions[0].copy(enginePos);

            const positions = this.trailLine.geometry.attributes.position.array as Float32Array;
            for (let i = 0; i < this.trailPositions.length; i++) {
                positions[i * 3] = this.trailPositions[i].x;
                positions[i * 3 + 1] = this.trailPositions[i].y;
                positions[i * 3 + 2] = this.trailPositions[i].z;
            }
            this.trailLine.geometry.attributes.position.needsUpdate = true;
        }
    }

    /**
     * Main update loop - Dogfight FSM
     */
    update(deltaTime: number, enemies: ShipEntity[]): void {
        if (!this.entity.isActive) return;

        this.stateTimer += deltaTime;

        // Find nearest enemy
        const nearestEnemy = this.findNearestEnemy(enemies);

        // FSM State Machine
        switch (this.currentState) {
            case 'PATROL':
                this.updatePatrolState(deltaTime, nearestEnemy);
                break;
            case 'ACQUIRE':
                this.updateAcquireState(deltaTime, nearestEnemy);
                break;
            case 'DOGFIGHT':
                this.updateDogfightState(deltaTime, nearestEnemy);
                break;
            case 'RETREAT':
                this.updateRetreatState(deltaTime, nearestEnemy);
                break;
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

        // Update engine trail
        this.updateEngineTrail(deltaTime);

        // Shield regeneration
        this.regenerateShield(deltaTime);
    }

    /**
     * Find nearest enemy ship
     */
    private findNearestEnemy(enemies: ShipEntity[]): ShipEntity | null {
        let nearest: ShipEntity | null = null;
        let nearestDist = Infinity;

        for (const enemy of enemies) {
            if (!enemy.isActive || enemy.team === this.entity.team) continue;

            const dist = distanceXZ(this.entity.position, enemy.position);
            if (dist < nearestDist) {
                nearestDist = dist;
                nearest = enemy;
            }
        }

        return nearest;
    }

    /**
     * PATROL State - Fly between random waypoints
     */
    private updatePatrolState(deltaTime: number, nearestEnemy: ShipEntity | null): void {
        const now = performance.now();

        // Check for enemies in sensor range
        if (nearestEnemy) {
            const dist = distanceXZ(this.entity.position, nearestEnemy.position);
            if (dist < BOT_CONFIG.SENSOR_RANGE) {
                this.transitionTo('ACQUIRE');
                this.currentTarget = nearestEnemy;
                return;
            }
        }

        // Continue patrolling
        if (now > this.nextPatrolTime || !this.entity.isMoving) {
            this.setRandomPatrolPoint();
            this.nextPatrolTime = now + randomRange(3000, BOT_CONFIG.PATROL_CHANGE_TIME);
        }

        this.entity.isFiring = false;
    }

    /**
     * ACQUIRE State - Chase and lock onto target
     */
    private updateAcquireState(deltaTime: number, nearestEnemy: ShipEntity | null): void {
        if (!this.currentTarget || !this.currentTarget.isActive) {
            this.transitionTo('PATROL');
            return;
        }

        const dist = distanceXZ(this.entity.position, this.currentTarget.position);

        // Lost target?
        if (dist > BOT_CONFIG.SENSOR_RANGE * 1.5) {
            this.transitionTo('PATROL');
            this.currentTarget = null;
            this.lockOnProgress = 0;
            return;
        }

        // Chase the target
        movementSystem.setTargetPosition(this.entity, this.currentTarget.position);

        // Progress lock-on
        this.lockOnProgress += deltaTime;

        if (this.lockOnProgress >= BOT_CONFIG.LOCK_ON_TIME) {
            this.transitionTo('DOGFIGHT');
            this.entity.lockedTarget = this.currentTarget.id;
        }
    }

    /**
     * DOGFIGHT State - Combat engagement
     */
    private updateDogfightState(deltaTime: number, nearestEnemy: ShipEntity | null): void {
        if (!this.currentTarget || !this.currentTarget.isActive) {
            this.transitionTo('PATROL');
            this.currentTarget = null;
            return;
        }

        // Check retreat condition
        const hpPercent = this.entity.health / this.entity.maxHealth;
        if (hpPercent < BOT_CONFIG.RETREAT_THRESHOLD) {
            this.transitionTo('RETREAT');
            return;
        }

        const dist = distanceXZ(this.entity.position, this.currentTarget.position);

        // Maintain combat distance (don't ram)
        if (dist > BOT_CONFIG.COMBAT_DISTANCE * 1.2) {
            // Too far - close in
            movementSystem.setTargetPosition(this.entity, this.currentTarget.position);
        } else if (dist < BOT_CONFIG.COMBAT_DISTANCE * 0.5) {
            // Too close - back off
            const retreatDir = {
                x: this.entity.position.x - this.currentTarget.position.x,
                y: 0,
                z: this.entity.position.z - this.currentTarget.position.z,
            };
            const len = Math.sqrt(retreatDir.x ** 2 + retreatDir.z ** 2);
            const retreatPos: Vector3D = {
                x: this.entity.position.x + (retreatDir.x / len) * 100,
                y: 0,
                z: this.entity.position.z + (retreatDir.z / len) * 100,
            };
            movementSystem.setTargetPosition(this.entity, retreatPos);
        } else {
            // Good distance - strafe/orbit
            const angle = angleXZ(this.entity.position, this.currentTarget.position);
            const orbitAngle = angle + Math.PI / 2;
            const orbitPos: Vector3D = {
                x: this.entity.position.x + Math.sin(orbitAngle) * 50,
                y: 0,
                z: this.entity.position.z + Math.cos(orbitAngle) * 50,
            };
            movementSystem.setTargetPosition(this.entity, orbitPos);
        }

        // Face target
        this.entity.rotation = angleXZ(this.entity.position, this.currentTarget.position);

        // Fire!
        const now = performance.now() / 1000;
        if (now - this.lastFireTime >= BOT_CONFIG.FIRE_RATE) {
            this.entity.isFiring = true;
            this.lastFireTime = now;
        }
    }

    /**
     * RETREAT State - Flee to safety
     */
    private updateRetreatState(deltaTime: number, nearestEnemy: ShipEntity | null): void {
        this.entity.isFiring = false;
        this.currentTarget = null;

        // Flee away from enemies
        if (nearestEnemy) {
            const retreatDir = {
                x: this.entity.position.x - nearestEnemy.position.x,
                y: 0,
                z: this.entity.position.z - nearestEnemy.position.z,
            };
            const len = Math.sqrt(retreatDir.x ** 2 + retreatDir.z ** 2);
            const retreatPos: Vector3D = {
                x: this.entity.position.x + (retreatDir.x / len) * 500,
                y: 0,
                z: this.entity.position.z + (retreatDir.z / len) * 500,
            };
            movementSystem.setTargetPosition(this.entity, retreatPos);
        }

        // Heal up and return to fight
        const hpPercent = this.entity.health / this.entity.maxHealth;
        if (hpPercent > 0.5) {
            this.transitionTo('PATROL');
        }
    }

    /**
     * Transition to new state
     */
    private transitionTo(newState: BotState): void {
        this.currentState = newState;
        this.stateTimer = 0;
        this.lockOnProgress = 0;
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
     * Regenerate shield over time
     */
    private regenerateShield(deltaTime: number): void {
        if (this.entity.shield < this.entity.maxShield) {
            const regenRate = 2;
            this.entity.shield = Math.min(
                this.entity.maxShield,
                this.entity.shield + regenRate * deltaTime
            );
        }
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
     * Destroy this bot ship
     */
    destroy(): void {
        this.entity.isActive = false;
        this.mesh.visible = false;

        if (this.trailLine) {
            this.trailLine.visible = false;
        }

        eventBus.emit(GameEvents.ENTITY_DESTROYED, {
            entity: this.entity,
            credits: this.entity.rewardCredits,
            experience: this.entity.rewardExperience,
        });

        // Emit bot death for ticket system
        eventBus.emit('bot:destroyed', {
            team: this.entity.team,
            botName: this.botName,
        });
    }

    /**
     * Get current state
     */
    getState(): BotState {
        return this.currentState;
    }

    /**
     * Cleanup
     */
    dispose(): void {
        if (this.trailLine) {
            this.parent.remove(this.trailLine);
            this.trailLine.geometry.dispose();
            (this.trailLine.material as THREE.Material).dispose();
        }

        this.parent.remove(this.mesh);
        entityManager.removeEntity(this.entity.id);
    }
}
