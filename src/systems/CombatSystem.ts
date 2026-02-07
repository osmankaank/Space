// ================================================
// Combat System - Weapons & Damage
// ================================================

import type { ShipEntity, PlayerEntity, ProjectileEntity, Vector3D, TeamType } from '../types';
import { eventBus, GameEvents } from '../core/EventBus';
import { entityManager } from '../core/EntityManager';
import { targetingSystem } from './TargetingSystem';
import { normalizeVector3D, distanceXZ } from '../utils';
import {
    LASER_SPEED,
    LASER_RANGE,
    LASER_COOLDOWN,
    ROCKET_SPEED,
    ROCKET_COOLDOWN,
    DEFAULT_AMMO
} from '../constants';

export class CombatSystem {
    private lastFireTime: number = 0;
    private lastRocketTime: number = 0;
    private selectedAmmoType: number = 1;
    private isInitialized = false;
    private isFiring = false;
    private hitInterceptor: ((projectile: ProjectileEntity, target: ShipEntity) => boolean) | null = null;

    constructor() { }

    /**
     * Initialize combat system
     */
    init(): void {
        if (this.isInitialized) return;

        // Listen for key events
        eventBus.on(GameEvents.INPUT_KEY_DOWN, this.handleKeyDown.bind(this));
        eventBus.on(GameEvents.INPUT_KEY_UP, this.handleKeyUp.bind(this));

        this.isInitialized = true;
    }

    /**
     * Handle key down
     */
    private handleKeyDown(data: { key: string; ctrlKey: boolean }): void {
        // Fire control (works in both modes — multiplayer sends via GameStateSync)
        if (data.key === ' ') {
            this.isFiring = true;
        }

        // Ammo type selection (works in both modes)
        if (data.key >= '1' && data.key <= '4') {
            this.selectAmmoType(parseInt(data.key));
        }

        // Rocket firing
        const players = entityManager.getEntitiesByType<PlayerEntity>('player');
        const player = players.find(p => (p as any).isSelf) || players[0];

        if (!player) return;

        if (data.key === 'q') {
            this.fireRocket(player, 1);
        }
        if (data.key === 'w') {
            this.fireRocket(player, 2);
        }
    }

    /**
     * Handle key up
     */
    private handleKeyUp(data: { key: string }): void {
        if (data.key === ' ') {
            this.isFiring = false;
        }
    }

    /**
     * Select ammo type
     */
    selectAmmoType(type: number): void {
        if (type >= 1 && type <= 4) {
            this.selectedAmmoType = type;
            eventBus.emit(GameEvents.PLAYER_AMMO_CHANGE, { ammoType: type });
        }
    }

    /**
     * Get selected ammo type
     */
    getSelectedAmmoType(): number {
        return this.selectedAmmoType;
    }



    /**
     * Set a hit interceptor for networked combat.
     * When set, the interceptor is called before applying damage.
     * Return true to apply damage normally, false to skip (interceptor handled it).
     */
    setHitInterceptor(fn: ((projectile: ProjectileEntity, target: ShipEntity) => boolean) | null): void {
        this.hitInterceptor = fn;
    }

    /**
     * Update combat system
     */
    update(player: PlayerEntity, deltaTime: number): void {
        const now = performance.now();

        // Auto-fire if button held and target locked
        if (this.isFiring && targetingSystem.hasTarget()) {
            if (targetingSystem.isTargetInRange(player.position)) {
                this.tryFireLaser(player, now);
            }
        }
    }

    /**
     * Try to fire laser
     */
    tryFireLaser(player: PlayerEntity, now: number): boolean {
        const cooldown = LASER_COOLDOWN * 1000; // Convert to ms

        if (now - this.lastFireTime < cooldown) {
            return false;
        }

        const target = targetingSystem.getLockedTarget();
        if (!target) return false;

        // Check ammo
        const ammoInfo = player.ammo.find(a => a.id === this.selectedAmmoType);
        if (!ammoInfo) return false;

        if (!ammoInfo.isInfinite && ammoInfo.count <= 0) {
            return false;
        }

        // Consume ammo
        if (!ammoInfo.isInfinite) {
            ammoInfo.count--;
        }

        // Calculate direction to target
        const direction: Vector3D = normalizeVector3D({
            x: target.position.x - player.position.x,
            y: 0,
            z: target.position.z - player.position.z,
        });

        // Create projectile
        const projectile = entityManager.createEntity<ProjectileEntity>('projectile', {
            ownerId: player.id,
            team: player.team,
            variant: this.selectedAmmoType,
            damage: player.configurations[player.currentConfig - 1].config.damage * ammoInfo.multiplier,
            speed: LASER_SPEED,
            direction,
            position: { ...player.position, y: 2 },
            lifetime: 0,
            maxLifetime: (LASER_RANGE / LASER_SPEED) * 1000,
        });

        eventBus.emit(GameEvents.PROJECTILE_SPAWN, { projectile });
        this.lastFireTime = now;

        return true;
    }

    /**
     * Fire rocket
     */
    fireRocket(player: PlayerEntity, rocketType: number = 1): boolean {
        const now = performance.now();
        const cooldown = ROCKET_COOLDOWN * 1000;

        if (now - this.lastRocketTime < cooldown) {
            return false;
        }

        const rocket = player.rockets.find(r => r.id === rocketType);
        if (!rocket || rocket.count <= 0) {
            return false;
        }

        const target = targetingSystem.getLockedTarget();
        if (!target) return false;

        rocket.count--;

        const direction: Vector3D = normalizeVector3D({
            x: target.position.x - player.position.x,
            y: 0,
            z: target.position.z - player.position.z,
        });

        const projectile = entityManager.createEntity<ProjectileEntity>('rocket', {
            ownerId: player.id,
            team: player.team,
            variant: 0, // Rockets don't use ammo variants
            damage: rocket.damage,
            speed: ROCKET_SPEED,
            direction,
            position: { ...player.position, y: 2 },
            lifetime: 0,
            maxLifetime: 5000,
        });

        eventBus.emit(GameEvents.ROCKET_SPAWN, { projectile });
        this.lastRocketTime = now;

        return true;
    }

    /**
     * Update all projectiles
     */
    updateProjectiles(deltaTime: number): void {
        const projectiles = [
            ...entityManager.getEntitiesByType<ProjectileEntity>('projectile'),
            ...entityManager.getEntitiesByType<ProjectileEntity>('rocket'),
        ];

        for (const projectile of projectiles) {
            if (!projectile.isActive) continue;

            // Update lifetime
            projectile.lifetime += deltaTime * 1000;
            if (projectile.lifetime >= projectile.maxLifetime) {
                eventBus.emit(GameEvents.PROJECTILE_DESTROYED, { id: projectile.id });
                entityManager.deactivateEntity(projectile.id);
                continue;
            }

            // Move projectile
            const moveAmount = projectile.speed * deltaTime;
            projectile.position.x += projectile.direction.x * moveAmount;
            projectile.position.z += projectile.direction.z * moveAmount;

            // Check collisions (Client-Authoritative: Only check collisions for projectiles we own)
            // Or if we are host and it's a mob projectile
            // We identify ownership via ownerId matching the local player or if we are host managing mobs
            this.checkProjectileCollisions(projectile);
        }
    }

    /**
     * Check projectile collisions with entities
     */
    private checkProjectileCollisions(projectile: ProjectileEntity): void {
        // Optimization: Don't check collisions for remote projectiles (visuals only)
        // We can check if the projectile owner is the local player
        // Note: For now we rely on the hitInterceptor to handle networking, 
        // but we should ideally skip the check entirely for remote projectiles to save CPU.
        // However, we'll keep it simple: The interceptor only fires if we detect a hit.
        // If we want to strictly block collision logic for remote projectiles:
        const players = entityManager.getEntitiesByType<PlayerEntity>('player');
        const localPlayer = players.find(p => (p as any).isSelf) || players[0];
        
        // If I am not the owner, and I'm not the host managing this mob projectile... logic needed.
        // For strictly player-vs-player:
        if (localPlayer && projectile.ownerId !== localPlayer.id) {
            // Check if it's a mob projectile and I am host? 
            // Simplified: Only calculate hits for my own projectiles.
            // If I am host, I own mob projectiles (their ownerId might be 'mob_123')
            // This requires knowing if 'mob_123' is my responsibility.
            // For now, let's just let it run. The interceptor in GameStateSync prevents 
            // duplicate network events, but local damage application might be duplicated if we aren't careful.
            
            // FIX: If it is a remote player's projectile, SKIP collision.
            if (projectile.ownerId.startsWith('remote_') || (projectile.ownerId !== localPlayer.id && !projectile.ownerId.startsWith('mob_'))) {
                 return;
            }
        }

        const hitRadius = projectile.type === 'rocket' ? 15 : 8;

        // Get all potential targets (players, bots, aliens)
        // We check team alignment inside to prevent friendly fire
        const targetTypes = ['player', 'ai_alien', 'enemy_ship'];

        for (const type of targetTypes) {
            const entities = entityManager.getEntitiesByType<ShipEntity>(type as any);

            for (const entity of entities) {
                if (!entity.isActive) continue;
                
                // Prevent self-damage
                if (entity.id === projectile.ownerId) continue;
                
                // Prevent friendly fire (same team)
                // Note: Aliens are 'neutral' so this check passes (team !== neutral is true, but team === neutral is false)
                if (entity.team === projectile.team && entity.team !== 'neutral') continue;

                const distance = distanceXZ(projectile.position, entity.position);
                if (distance < hitRadius) {
                    this.handleProjectileHit(projectile, entity);
                    return;
                }
            }
        }
    }

    /**
     * Handle projectile hitting a target
     */
    private handleProjectileHit(projectile: ProjectileEntity, target: ShipEntity): void {
        // Check interceptor (used by GameStateSync for networked combat)
        if (this.hitInterceptor && !this.hitInterceptor(projectile, target)) {
            return; // Interceptor handled it (sent network relay, deactivated projectile)
        }

        // Apply damage
        let damage = projectile.damage;

        // Damage shield first
        if (target.shield > 0) {
            const shieldDamage = Math.min(target.shield, damage);
            target.shield -= shieldDamage;
            damage -= shieldDamage;
        }

        // Then damage health
        if (damage > 0) {
            target.health -= damage;
        }

        eventBus.emit(GameEvents.PROJECTILE_HIT, {
            projectile,
            target,
            damage: projectile.damage,
        });

        // Floating Text Event
        eventBus.emit('damage_occurred', {
            targetId: target.id,
            position: { x: target.position.x, y: target.position.y + 2, z: target.position.z },
            amount: Math.round(projectile.damage),
            isCrit: Math.random() < 0.1, // Mock crit
            type: 'damage'
        });

        // Check if destroyed
        if (target.health <= 0) {
            target.isActive = false;

            // Extract rewards (safely cast)
            const credits = (target as any).rewardCredits || 0;
            const experience = (target as any).rewardExperience || 0;

            eventBus.emit(GameEvents.ENTITY_DESTROYED, {
                entity: target,
                destroyedBy: projectile.ownerId,
                credits,
                experience
            });
        }

        // Deactivate projectile
        eventBus.emit(GameEvents.PROJECTILE_DESTROYED, { id: projectile.id });
        entityManager.deactivateEntity(projectile.id);
    }

    /**
     * Apply damage to entity
     */
    applyDamage(target: ShipEntity, damage: number): void {
        if (target.shield > 0) {
            const shieldDamage = Math.min(target.shield, damage);
            target.shield -= shieldDamage;
            damage -= shieldDamage;
        }

        if (damage > 0) {
            target.health -= damage;
        }

        eventBus.emit(GameEvents.PLAYER_DAMAGE, { target, damage });

        if (target.health <= 0) {
            eventBus.emit(GameEvents.PLAYER_DEATH, { entity: target });
        }
    }

    /**
     * Check if currently firing
     */
    getIsFiring(): boolean {
        return this.isFiring;
    }

    /**
     * Get rocket cooldown remaining
     */
    getRocketCooldown(): number {
        const elapsed = performance.now() - this.lastRocketTime;
        const remaining = ROCKET_COOLDOWN * 1000 - elapsed;
        return Math.max(0, remaining);
    }

    /**
     * Cleanup
     */
    dispose(): void {
        this.isFiring = false;
        eventBus.clearEvent(GameEvents.INPUT_KEY_DOWN);
        eventBus.clearEvent(GameEvents.INPUT_KEY_UP);
    }
}

// Singleton instance
export const combatSystem = new CombatSystem();
