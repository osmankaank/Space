// ================================================
// Death System - Death & Respawn Lifecycle
// ================================================
// Single source of truth for the death-respawn cycle.
// Event Flow:
//   CombatSystem → ENTITY_DESTROYED → DeathSystem → PLAYER_DEATH
//       → DeathScreen (5s timer) → PLAYER_RESPAWN → Player alive
//
// Responsibilities:
//   1. Detect local player death (ENTITY_DESTROYED where entity = self)
//   2. Freeze player (hide mesh, stop input, deactivate entity)
//   3. Show DeathScreen overlay with countdown
//   4. After timer: teleport to team base, restore HP, respawn
//   5. Expose `isDead` flag for guard checks across systems

import { eventBus, GameEvents } from '../core/EventBus';
import { sectorManager } from '../world/SectorManager';
import { targetingSystem } from './TargetingSystem';
import { SECTOR_REGISTRY } from '../config/SectorConfig';
import type { Player } from '../entities/Player';
import type { ShipEntity, TeamType } from '../types';
import type { DeathScreen } from '../ui/screens/DeathScreen';

// Config
const RESPAWN_TIME = 5; // seconds

export class DeathSystem {
    // ---- State ----
    private _isDead: boolean = false;
    private respawnTimer: number = 0;
    private killerName: string = 'Unknown';

    // ---- References ----
    private player: Player | null = null;
    private deathScreen: DeathScreen | null = null;
    private isInitialized: boolean = false;

    constructor() {}

    // ================================================
    // PUBLIC API
    // ================================================

    /** Is the local player currently dead? */
    get isDead(): boolean {
        return this._isDead;
    }

    /**
     * Initialize system — call once after Player and DeathScreen exist.
     */
    init(player: Player, deathScreen: DeathScreen): void {
        if (this.isInitialized) return;

        this.player = player;
        this.deathScreen = deathScreen;

        // Listen for entity destruction (CombatSystem emits this)
        eventBus.on(GameEvents.ENTITY_DESTROYED, this.onEntityDestroyed.bind(this));

        this.isInitialized = true;
        console.log('[DeathSystem] Initialized');
    }

    /**
     * Update player reference (e.g. after ship change)
     */
    updatePlayer(player: Player): void {
        this.player = player;
    }

    /**
     * Frame update — tick the respawn timer.
     * Called from main game loop.
     */
    update(deltaTime: number): void {
        if (!this._isDead) return;

        this.respawnTimer -= deltaTime;

        // Update UI
        this.deathScreen?.updateTimer(this.respawnTimer);

        if (this.respawnTimer <= 0) {
            this.executeRespawn();
        }
    }

    // ================================================
    // DEATH HANDLING
    // ================================================

    /**
     * Listener for ENTITY_DESTROYED — filters for local player only.
     */
    private onEntityDestroyed(data: {
        entity: ShipEntity;
        destroyedBy?: string;
        credits?: number;
        experience?: number;
    }): void {
        if (!this.player) return;
        // Only handle the local player's death
        if (data.entity.id !== this.player.entity.id) return;
        // Prevent double-death
        if (this._isDead) return;

        this.handleDeath(data.destroyedBy || 'Unknown');
    }

    /**
     * Trigger player death externally (e.g. from GameStateSync in multiplayer).
     */
    triggerDeath(killerName?: string): void {
        if (this._isDead || !this.player) return;
        this.handleDeath(killerName || 'Unknown');
    }

    /**
     * Core death handler — freezes the player and starts the respawn timer.
     */
    private handleDeath(killerName: string): void {
        if (!this.player) return;

        this._isDead = true;
        this.killerName = killerName;
        this.respawnTimer = RESPAWN_TIME;

        const entity = this.player.entity;

        // 1. Deactivate entity (blocks movement via MovementSystem guard)
        entity.isActive = false;
        entity.health = 0;
        entity.targetPosition = null;
        entity.isMoving = false;
        entity.isFiring = false;

        // 2. Hide visuals
        this.player.mesh.visible = false;

        // 3. Unlock targeting
        targetingSystem.unlockTarget();
        entity.lockedTarget = null;

        // 4. Determine respawn info
        const baseName = entity.team === 'earth' ? 'Earth Base' : 'Mars Base';

        // 5. Show DeathScreen
        this.deathScreen?.setContext(this.killerName, baseName, RESPAWN_TIME);
        this.deathScreen?.show();

        // 6. Emit PLAYER_DEATH for other systems (tickets, kill feed, etc.)
        eventBus.emit(GameEvents.PLAYER_DEATH, {
            entity,
            team: entity.team,
            playerName: entity.name || 'Player',
            killerName: this.killerName,
        });

        console.log(`[DeathSystem] Player destroyed by ${this.killerName}. Respawning in ${RESPAWN_TIME}s.`);
    }

    // ================================================
    // RESPAWN HANDLING
    // ================================================

    /**
     * Execute the respawn — teleport player to team base and restore state.
     */
    private async executeRespawn(): Promise<void> {
        if (!this.player) return;

        const entity = this.player.entity;
        const team: TeamType = entity.team;

        // Determine home sector
        const homeSectorId = team === 'earth' ? '1-1' : '2-1';
        const homeConfig = SECTOR_REGISTRY[homeSectorId];
        const spawnPoint = homeConfig?.spawnPoint || { x: 0, y: 0, z: 0 };

        // Switch to home sector if not already there
        const currentSector = sectorManager.getActiveSectorId();
        if (currentSector !== homeSectorId) {
            await sectorManager.activateSector(homeSectorId);
        }

        // Respawn player (restores HP, shield, position, visibility, isActive)
        this.player.respawn(spawnPoint);
        entity.sectorId = homeSectorId;

        // Clear death state
        this._isDead = false;
        this.respawnTimer = 0;

        // Hide DeathScreen
        this.deathScreen?.hide();

        // Emit respawn event
        eventBus.emit(GameEvents.PLAYER_RESPAWN, {
            position: spawnPoint,
            sectorId: homeSectorId,
        });

        eventBus.emit(GameEvents.UI_NOTIFICATION, {
            message: `Deployed at ${homeConfig?.name || 'Base'}`,
            type: 'success',
        });

        console.log(`[DeathSystem] Respawned at ${homeConfig?.name} (${homeSectorId})`);
    }

    // ================================================
    // CLEANUP
    // ================================================

    dispose(): void {
        this._isDead = false;
        this.respawnTimer = 0;
        this.player = null;
        this.deathScreen = null;
    }
}

// Singleton export
export const deathSystem = new DeathSystem();
