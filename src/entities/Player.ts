// ================================================
// Player Entity - Player Ship Logic
// ================================================

import * as THREE from 'three';
import type { PlayerEntity, TeamType, Vector3D } from '../types';
import { entityManager } from '../core/EntityManager';
import { eventBus, GameEvents } from '../core/EventBus';
import { shipFactory } from '../rendering/ShipFactory';
import { movementSystem } from '../systems/MovementSystem';
import { configurationSystem } from '../systems/ConfigurationSystem';
import {
    DEFAULT_AMMO,
    DEFAULT_ROCKETS,
    DEFAULT_CONFIGURATIONS
} from '../constants';
import { SHIP_TYPES } from '../constants/ships';

// Engine trail configuration
const TRAIL_LENGTH = 3;
const TRAIL_UPDATE_INTERVAL = 0.016; // ~60fps

export class Player {
    public entity: PlayerEntity;
    public mesh: THREE.Group;
    private scene: THREE.Scene;
    private isInitialized = false;
    
    // Tilt effect
    private previousRotation: number = 0;
    private currentTilt: number = 0;
    
    // Engine trail system - built into Player
    private trailLine: THREE.Line | null = null;
    private trailPositions: THREE.Vector3[] = [];
    private trailUpdateTimer = 0;
    private lastPosition = new THREE.Vector3();


    constructor(scene: THREE.Scene, team: TeamType = 'earth', shipTypeId: string = 'phoenix') {
        this.scene = scene;

        // Load stats from constant or fallback
        const typeStats = SHIP_TYPES[shipTypeId] || SHIP_TYPES['phoenix'];

        // Create player entity
        this.entity = entityManager.createEntity<PlayerEntity>('player', {
            team,
            health: typeStats.health,
            maxHealth: typeStats.maxHealth,
            shield: typeStats.shield,
            maxShield: typeStats.maxShield,
            speed: typeStats.speed,
            shipType: shipTypeId,
            currentConfig: 1,
            targetPosition: null, // ... existing fields
            lockedTarget: null,
            isMoving: false,
            isFiring: false,
            credits: 1000000,
            uridium: 1000000, // Test Uridium
            experience: 0,
            level: 1,
            ammo: DEFAULT_AMMO.map(a => ({ ...a })),
            rockets: DEFAULT_ROCKETS.map(r => ({ ...r })),
            selectedAmmo: 1,
            configurations: DEFAULT_CONFIGURATIONS.map(c => ({
                ...c,
                config: { ...c.config },
            })),
            position: { x: 0, y: 0, z: 0 },
        });

        // Create visual mesh
        this.mesh = shipFactory.createShip(team, shipTypeId);
        this.scene.add(this.mesh);
    }

    /**
     * Change ship type
     */
    setShipType(typeId: string): void {
        const stats = SHIP_TYPES[typeId];
        if (!stats) return;

        this.entity.shipType = typeId;
        this.entity.maxHealth = stats.maxHealth;
        this.entity.health = stats.health; // Heal on switch?
        this.entity.maxShield = stats.maxShield;
        this.entity.shield = stats.shield;
        this.entity.speed = stats.speed;

        // Update mesh
        this.scene.remove(this.mesh);
        this.mesh = shipFactory.createShip(this.entity.team, typeId);
        this.scene.add(this.mesh);

        // Update physics/colliders if we had them size-based
    }

    /**
     * Initialize player
     */
    init(): void {
        if (this.isInitialized) return;

        // Apply initial configuration
        configurationSystem.applyConfiguration(this.entity);

        // Set up event listeners (movement is handled by main.ts now)
        // Listen for config requests (keyboard or UI) and swap this player's configuration
        eventBus.on(GameEvents.PLAYER_CONFIG_REQUEST, this.handleConfigChange.bind(this));
        eventBus.on(GameEvents.PLAYER_DAMAGE, this.handleDamage.bind(this));
        eventBus.on(GameEvents.PLAYER_AMMO_CHANGE, this.handleAmmoChange.bind(this));

        // Initialize engine trail
        this.initEngineTrail();

        this.isInitialized = true;
    }

    /**
     * Initialize the engine trail effect
     */
    private initEngineTrail(): void {
        console.log('[Player] Initializing engine trail...');
        
        // Start position
        const startPos = new THREE.Vector3(
            this.entity.position.x,
            5,
            this.entity.position.z
        );
        
        // Initialize positions array
        this.trailPositions = [];
        for (let i = 0; i < TRAIL_LENGTH; i++) {
            this.trailPositions.push(startPos.clone());
        }
        this.lastPosition.copy(startPos);

        // Create geometry from positions
        const geometry = new THREE.BufferGeometry().setFromPoints(this.trailPositions);
        
        // Trail color based on team
        const trailColor = this.entity.team === 'mars' ? 0xff4444 : 0x00ffff;
        
        const material = new THREE.LineBasicMaterial({
            color: trailColor,
            transparent: true,
            opacity: 0.9,
            linewidth: 3, // Note: linewidth > 1 only works on some systems
        });

        this.trailLine = new THREE.Line(geometry, material);
        this.trailLine.frustumCulled = false;
        this.scene.add(this.trailLine);
        
        console.log('[Player] Engine trail created with color:', trailColor.toString(16));
    }

    /**
     * Update engine trail - called every frame
     */
    private updateEngineTrail(deltaTime: number): void {
        if (!this.trailLine) return;

        this.trailUpdateTimer += deltaTime;
        
        if (this.trailUpdateTimer >= TRAIL_UPDATE_INTERVAL) {
            this.trailUpdateTimer = 0;

            // Get current ship position (actual mesh world position)
            const currentPos = new THREE.Vector3(
                this.mesh.position.x,
                this.mesh.position.y,
                this.mesh.position.z
            );

            // Calculate engine position behind the ship
            // Ship faces direction based on rotation.y
            // Engine is behind the ship, so we go opposite to facing direction
            const engineOffset = 8; // Distance behind ship
            const engineHeight = 0; // Relative to ship
            
            // Ship's forward direction (after rotation.y = PI applied in factory, then entity rotation)
            // Base ship faces -Z after PI rotation, then rotates by entity.rotation
            const totalRotation = this.entity.rotation;
            
            // Behind ship = opposite of forward = add PI
            const behindAngle = totalRotation + Math.PI;
            
            const engineX = currentPos.x + Math.sin(behindAngle) * engineOffset;
            const engineZ = currentPos.z + Math.cos(behindAngle) * engineOffset;
            
            const enginePos = new THREE.Vector3(engineX, currentPos.y + engineHeight, engineZ);

            // Shift all positions back
            for (let i = this.trailPositions.length - 1; i > 0; i--) {
                this.trailPositions[i].copy(this.trailPositions[i - 1]);
            }
            
            // Add new position at front
            this.trailPositions[0].copy(enginePos);

            // Update geometry buffer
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
     * Handle configuration change
     */
    private handleConfigChange(): void {
        configurationSystem.swapConfiguration(this.entity);
    }

    private handleAmmoChange(data: { ammoType: number }): void {
        this.entity.selectedAmmo = data.ammoType;
    }

    /**
     * Handle damage
     */
    private handleDamage(data: { target: PlayerEntity; damage: number }): void {
        if (data.target.id === this.entity.id) {
            // Update HUD
            eventBus.emit(GameEvents.UI_UPDATE_HUD, {
                health: this.entity.health,
                shield: this.entity.shield,
            });
        }
    }

    /**
     * Update player each frame
     */
    update(deltaTime: number): void {
        // Dead players don't update
        if (!this.entity.isActive) return;

        // Update movement
        movementSystem.updateShip(this.entity, deltaTime);

        // Sync mesh position with entity
        this.mesh.position.set(
            this.entity.position.x,
            this.entity.position.y + 5, // Slight elevation
            this.entity.position.z
        );

        // Sync mesh rotation
        this.mesh.rotation.y = this.entity.rotation;

        // Apply Bank/Tilt effect (DarkOrbit style)
        this.applyTiltEffect(deltaTime);

        // Update engine trail
        this.updateEngineTrail(deltaTime);

        // Shield regeneration
        this.regenerateShield(deltaTime);
    }

    /**
     * Apply tilt effect based on turning
     * When locked on target: tilt towards turn direction (combat mode)
     * When moving freely: tilt opposite to turn direction (flight mode - like banking)
     */
    private applyTiltEffect(deltaTime: number): void {
        // Calculate rotation velocity
        let delta = this.entity.rotation - this.previousRotation;
        
        // Handle wrap-around
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;

        const maxTilt = 0.6; // Max bank angle in radians
        const tiltFactor = 30.0; // How much to tilt per radian of turn
        
        // Check if we have a locked target
        const hasLockedTarget = this.entity.lockedTarget !== null;
        
        // Calculate target tilt
        // When locked (combat): tilt WITH turn direction
        // When not locked (flight): tilt OPPOSITE to turn direction (realistic banking)
        let targetTilt = hasLockedTarget ? delta * tiltFactor : -delta * tiltFactor;
        
        // Clamp and smooth
        targetTilt = Math.max(-maxTilt, Math.min(maxTilt, targetTilt));
        this.currentTilt += (targetTilt - this.currentTilt) * deltaTime * 5; // Smooth transition

        this.mesh.rotation.z = this.currentTilt;
        this.previousRotation = this.entity.rotation;
    }

    /**
     * Regenerate shield over time
     */
    private regenerateShield(deltaTime: number): void {
        if (this.entity.shield < this.entity.maxShield) {
            const regenRate = 2; // Per second
            this.entity.shield = Math.min(
                this.entity.maxShield,
                this.entity.shield + regenRate * deltaTime
            );
        }
    }

    /**
     * Add credits
     */
    addCredits(amount: number): void {
        this.entity.credits += amount;
        eventBus.emit(GameEvents.CREDITS_CHANGE, { credits: this.entity.credits });
    }

    /**
     * Add experience
     */
    addExperience(amount: number): void {
        this.entity.experience += amount;
        this.checkLevelUp();
    }

    /**
     * Check for level up
     */
    private checkLevelUp(): void {
        const xpNeeded = this.getXpForNextLevel();

        while (this.entity.experience >= xpNeeded && this.entity.level < 20) {
            this.entity.experience -= xpNeeded;
            this.entity.level++;

            eventBus.emit(GameEvents.PLAYER_LEVEL_UP, {
                level: this.entity.level,
            });
        }
    }

    /**
     * Get XP needed for next level
     */
    getXpForNextLevel(): number {
        return Math.floor(100 * Math.pow(1.5, this.entity.level - 1));
    }

    /**
     * Kill this player — hides mesh & trail, deactivates entity.
     * Called by DeathSystem; visual death only.
     */
    die(): void {
        this.entity.isActive = false;
        this.entity.health = 0;
        this.entity.targetPosition = null;
        this.entity.isMoving = false;
        this.entity.isFiring = false;
        this.entity.lockedTarget = null;
        this.mesh.visible = false;

        // Hide engine trail
        if (this.trailLine) {
            this.trailLine.visible = false;
        }
    }

    /**
     * Respawn player
     */
    respawn(position: Vector3D): void {
        this.entity.health = this.entity.maxHealth;
        this.entity.shield = this.entity.maxShield;
        this.entity.position = { ...position };
        this.entity.isActive = true;
        this.entity.targetPosition = null;
        this.entity.isMoving = false;

        this.mesh.visible = true;

        // Restore engine trail
        if (this.trailLine) {
            this.trailLine.visible = true;
            // Reset trail positions to spawn point to prevent ghost trail
            const spawnVec = new THREE.Vector3(position.x, position.y + 5, position.z);
            for (let i = 0; i < this.trailPositions.length; i++) {
                this.trailPositions[i].copy(spawnVec);
            }
        }

        eventBus.emit(GameEvents.PLAYER_RESPAWN, { position });
    }

    /**
     * Get player position
     */
    getPosition(): Vector3D {
        return { ...this.entity.position };
    }

    /**
     * Get Three.js position
     */
    getThreePosition(): THREE.Vector3 {
        return new THREE.Vector3(
            this.entity.position.x,
            this.entity.position.y,
            this.entity.position.z
        );
    }

    /**
     * Cleanup
     */
    dispose(): void {
        // Remove trail
        if (this.trailLine) {
            this.scene.remove(this.trailLine);
            this.trailLine.geometry.dispose();
            (this.trailLine.material as THREE.Material).dispose();
            this.trailLine = null;
        }

        this.scene.remove(this.mesh);
        entityManager.removeEntity(this.entity.id);
    }
}
