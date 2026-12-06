// ================================================
// Game Event Manager - Logic Handler
// ================================================
import { eventBus, GameEvents } from './EventBus';
import { gameState } from './GameState';
import { movementSystem } from '../systems/MovementSystem';
import { targetingSystem } from '../systems/TargetingSystem';
import { combatSystem } from '../systems/CombatSystem';
import { ticketManager } from '../systems/TicketManager';
import { hudManager } from '../ui/HUD';
import { screenManager } from '../ui/screens/ScreenManager';
import { sectorManager } from '../world/SectorManager';
import { networkClient } from '../networking/NetworkClient';
import { deathSystem } from '../systems/DeathSystem';
import type { Player } from '../entities/Player';
import type { ProjectileEntity, TeamType, ShipEntity } from '../types';
import type { GameStateSync } from '../networking/GameStateSync';

export class GameEventManager {
    private player: Player | null = null;
    private gameSystems: any = {}; // Reference to systems passed from Main
    private isFactionWarMode: boolean = false;
    private gameStateSync: GameStateSync | null = null;

    constructor() {}

    /**
     * Initialize event handlers
     */
    init(player: Player, systems: any): void {
        this.player = player;
        this.gameSystems = systems;
        this.gameStateSync = systems.gameStateSync || null;
        this.setupHandlers();
        console.log('[GameEventManager] Initialized handlers');
    }

    /**
     * Update references (e.g. if player entity is recreated)
     */
    updatePlayer(player: Player): void {
        this.player = player;
    }

    private setupHandlers(): void {
        // ----------------------------------------------------------------
        // INPUT & MOVEMENT
        // ----------------------------------------------------------------
        
        // Handle player move command
        eventBus.on(GameEvents.PLAYER_MOVE, (data: { targetPosition: any; continuous?: boolean; ctrlKey?: boolean }) => {
            if (!this.player) return;
            // Dead players can't move
            if (deathSystem.isDead) return;

            const { lootSystem, effectsManager } = this.gameSystems;

            if (!data.ctrlKey) {
                // 1. Loot Box Priority
                const exactLootPos = lootSystem?.getLootPositionAt(data.targetPosition, 25);
                if (exactLootPos) {
                    movementSystem.setTargetPosition(this.player.entity, exactLootPos);
                    return;
                }

                // 2. Enemy Interaction
                if (targetingSystem.isNearEnemy(data.targetPosition, 30)) {
                    if (!this.player.entity.isMoving) return;
                }
            }

            movementSystem.setTargetPosition(this.player.entity, data.targetPosition);

            if (data.ctrlKey) {
                targetingSystem.unlockTarget();
            }

            if (!data.continuous) {
                effectsManager?.showMoveIndicator(data.targetPosition);
            }
        });

        // Handle Input Clicks (Targeting/Loot/Move)
        eventBus.on(GameEvents.INPUT_CLICK, (data: any) => {
            if (!this.player) return;
            // Dead players can't click
            if (deathSystem.isDead) return;

            const { lootSystem, effectsManager } = this.gameSystems;

            // 1. Try Target
            const target = targetingSystem.tryLockTarget(data.worldPosition);
            if (target) return;

            // 2. Try Loot
            const lootClick = lootSystem?.handleLootClick(data.worldPosition);
            if (lootClick) {
                movementSystem.setTargetPosition(this.player.entity, lootClick.targetPosition);
                effectsManager?.showMoveIndicator(lootClick.targetPosition);
                console.log(`[GameEvent] Moving to collect loot: ${lootClick.lootId}`);
                return;
            }
            
            // 3. Move (if not handled)
            if (!data.ctrlKey) {
                movementSystem.setTargetPosition(this.player.entity, data.worldPosition);
                effectsManager?.showMoveIndicator(data.worldPosition);
            }
        });

        // ----------------------------------------------------------------
        // COMBAT & ENTITIES
        // ----------------------------------------------------------------

        // Projectile Spawning
        eventBus.on(GameEvents.PROJECTILE_SPAWN, (data: { projectile: ProjectileEntity }) => {
            this.gameSystems.projectileRenderer?.addLaser(data.projectile);
        });

        eventBus.on(GameEvents.ROCKET_SPAWN, (data: { projectile: ProjectileEntity }) => {
            this.gameSystems.projectileRenderer?.addRocket(data.projectile);
        });

        // Projectile Destroyed
        eventBus.on(GameEvents.PROJECTILE_DESTROYED, (data: { id: string }) => {
            this.gameSystems.projectileRenderer?.removeLaser(data.id);
            this.gameSystems.projectileRenderer?.removeRocket(data.id);
        });

        // Projectile Hit
        eventBus.on(GameEvents.PROJECTILE_HIT, (data: { projectile: ProjectileEntity; target: ShipEntity }) => {
            const { effectsManager, projectileRenderer, enemyHPBarManager } = this.gameSystems;
            
            effectsManager?.createHitSpark(data.target.position, data.projectile.team);
            projectileRenderer?.removeLaser(data.projectile.id);
            if (enemyHPBarManager) {
                enemyHPBarManager.onEntityDamaged(data.target);
            }
        });

        // Entity Destroyed
        eventBus.on(GameEvents.ENTITY_DESTROYED, (data: any) => {
            const { effectsManager, enemyHPBarManager } = this.gameSystems;

            effectsManager?.createExplosion(data.entity.position, 1.5);

            // Award credits/XP only for kills (not when the local player dies)
            if (this.player && data.entity.id !== this.player.entity.id) {
                if (data.credits) this.player.addCredits(data.credits);
                if (data.experience) this.player.addExperience(data.experience);
            }

            if (data.entity.type === 'ai_alien') {
                eventBus.emit(GameEvents.UI_KILL_FEED, {
                    killer: 'You',
                    victim: 'Alien',
                    killerTeam: 'earth',
                });
            }

            enemyHPBarManager?.removeHPBar(data.entity.id);
        });

        // Loot Collected
        eventBus.on('loot:collected', (data: { credits: number; uridium: number; ammo: any }) => {
            if (!this.player) return;

            this.player.addCredits(data.credits);
            
            // Hacky manual uridium update since it's not on base entity yet
            if ((this.player as any).uridium === undefined) (this.player as any).uridium = 0;
            (this.player as any).uridium += data.uridium;

            eventBus.emit(GameEvents.CREDITS_CHANGE, {
                credits: (this.player as any).credits,
                uridium: (this.player as any).uridium
            });

            eventBus.emit(GameEvents.UI_NOTIFICATION, { message: `+${data.credits} C${data.uridium > 0 ? ` +${data.uridium} U` : ''}` });
        });

        // ----------------------------------------------------------------
        // UI FEEDBACK
        // ----------------------------------------------------------------

        // Target Lock Visuals
        eventBus.on(GameEvents.PLAYER_TARGET_LOCK, (data: { target: any }) => {
            this.gameSystems.effectsManager?.showTargetRing(data.target.position);
            if (this.player) this.player.entity.lockedTarget = data.target;
        });

        eventBus.on(GameEvents.PLAYER_TARGET_UNLOCK, () => {
            this.gameSystems.effectsManager?.hideTargetRing();
            if (this.player) this.player.entity.lockedTarget = null;
        });

        // Config Change Notification
        let lastConfigNotification = 0;
        eventBus.on(GameEvents.PLAYER_CONFIG_CHANGE, (data?: { configId: number }) => {
            if (data && this.player) {
                const now = Date.now();
                if (now - lastConfigNotification < 300) return;
                lastConfigNotification = now;
                const configName = this.player.entity.configurations[data.configId - 1]?.name;
                eventBus.emit(GameEvents.UI_NOTIFICATION, { message: `Config: ${configName || data.configId}` });
            }
        });

        // ----------------------------------------------------------------
        // SECTOR & WORLD
        // ----------------------------------------------------------------

        // Handle Portal Interaction
        eventBus.on('sector:portalAttempt', () => {
             if (this.player) {
                const nearbyPortal = sectorManager.getNearbyPortal(this.player.entity.position);
                console.log('[GameEvent] Portal attempt. Nearby:', nearbyPortal);
                
                if (nearbyPortal) {
                    this.gameSystems.effectsManager?.createTeleportEffect(nearbyPortal.position, 3000);
                    eventBus.emit(GameEvents.UI_NOTIFICATION, { message: 'Teleporting...', type: 'info' });
                    sectorManager.requestTransition(nearbyPortal);
                } else {
                    // Check if we are close but maybe not close enough?
                    // Debug helpers
                    eventBus.emit(GameEvents.UI_NOTIFICATION, { message: 'No portal detected nearby. Get closer!' });
                }
            }
        });
        
        // Handle Transition Complete
        eventBus.on('transition:complete', (data: { to: string; spawnPosition: any }) => {
            this.handleSectorSwitch(data.to, data.spawnPosition);
        });

        // Handle Sector Change (notification & spawners)
        eventBus.on('sector:activated', (data: { sectorId: string; config: any }) => {
            eventBus.emit(GameEvents.UI_NOTIFICATION, { message: `Entered: ${data.config.name}`, type: 'info' });
            this.updateSpawnersForSector(data.config);
        });

        // ----------------------------------------------------------------
        // GAME MODES
        // ----------------------------------------------------------------

        // Match Start - Spawn player at their team's base
        eventBus.on(GameEvents.MATCH_START, async (data: { shipType?: string; team?: TeamType; matchConfig?: any }) => {
            if (!this.player) return;

            // Show HUD even if payload is partial
            hudManager.showGame();

            const team = data.team ?? this.player.entity.team ?? 'earth';
            const shipType = data.shipType ?? this.player.entity.shipType;

            // Check if this is a multiplayer match (has matchConfig from server)
            const isMultiplayer = !!data.matchConfig && networkClient.isInGame;

            // Determine home sector based on team
            const homeSector = team === 'earth' ? '1-1' : '2-1';
            
            // Activate home sector immediately (instant spawn, no transition delay)
            if (sectorManager.getActiveSector()?.id !== homeSector) {
                console.log(`[GameEvent] Initial deployment to ${homeSector}`);
                await sectorManager.activateSector(homeSector);
            }

            // Update player team and ship
            this.player.entity.team = team;
            if (shipType) {
                this.player.setShipType(shipType);
            }

            // Spawn at base spawn point (from sector config)
            const activeSector = sectorManager.getActiveSector();
            const config = activeSector?.config;
            const spawnPoint = config?.spawnPoint || { x: 0, y: 0, z: 100 };
            this.player.respawn(spawnPoint);

            if (isMultiplayer) {
                // ---- Multiplayer Mode (Client-Authoritative) ----
                const isHost = networkClient.isHost();
                if (this.gameStateSync) {
                    this.gameStateSync.setGameSystems(this.gameSystems);
                    this.gameStateSync.activate(isHost);
                }
                if (isHost && config) {
                    // Host sets up spawners based on sector rules
                    this.updateSpawnersForSector(config);
                } else {
                    // Non-host disables local spawners (receives from host)
                    const { mobSpawner } = this.gameSystems;
                    mobSpawner?.setEnabled(false);
                    mobSpawner?.clearAllEnemies();
                }
                console.log(`[GameEvent] Multiplayer match started — ${isHost ? 'HOST' : 'CLIENT'} mode`);
            } else {
                // ---- Single-player Mode ----
                this.setFactionWarMode(false);
            }
            
            eventBus.emit(GameEvents.UI_NOTIFICATION, { message: `Welcome to ${team === 'earth' ? 'Earth' : 'Mars'} Base`, type: 'success' });
        });

        // Return to Menu
        eventBus.on('match:returnToMenu', () => {
            this.setFactionWarMode(false);
            if (this.gameStateSync) {
                this.gameStateSync.deactivate();
            }
            screenManager.switchTo('main-menu');
        });

        // ----------------------------------------------------------------
        // TEST BUTTONS - Spawn Bots Manually
        // ----------------------------------------------------------------
        eventBus.on('test:spawnBot', (data: { team: TeamType }) => {
            const { botSpawner } = this.gameSystems;
            if (!botSpawner) {
                console.warn('[GameEvent] BotSpawner not available');
                return;
            }

            // Spawn bot near player
            const playerPos = this.player?.entity.position || { x: 0, y: 0, z: 0 };
            const offset = 100 + Math.random() * 100;
            const angle = Math.random() * Math.PI * 2;
            
            const spawnPos = {
                x: playerPos.x + Math.cos(angle) * offset,
                y: 0,
                z: playerPos.z + Math.sin(angle) * offset
            };

            botSpawner.spawnSingleBot(data.team, spawnPos);
            console.log(`[GameEvent] Spawned ${data.team} bot at`, spawnPos);
        });
    }

    /**
     * Handle Sector Switch Logic
     */
    private handleSectorSwitch(sectorId: string, spawnPosition: any): void {
        const { mobSpawner, lootSystem, enemyHPBarManager } = this.gameSystems;
        
        mobSpawner?.clearAllEnemies();
        lootSystem?.clearAll();
        enemyHPBarManager?.clearAll();

        if (this.player) {
            this.player.entity.position = { ...spawnPosition };
            this.player.mesh.position.set(spawnPosition.x, 5, spawnPosition.z);
            this.player.entity.sectorId = sectorId;
        }
        
        console.log(`[GameEventManager] Switched to sector ${sectorId}`);
    }

    /**
     * Update spawners based on sector rules
     */
    private updateSpawnersForSector(config: any): void {
        const { mobSpawner } = this.gameSystems;
        if (!mobSpawner) return;

        // Check if sector allows spawns
        if (config.rules === 'safe_zone' || !config.spawns?.enabled) {
            // Safe zones: disable mob spawner
            mobSpawner.setEnabled(false);
            mobSpawner.clearAllEnemies();
            console.log(`[GameEventManager] Disabled spawns in ${config.name} (safe zone)`);
        } else if (config.rules === 'pvp' || config.rules === 'faction_war') {
            // PvP zones: enable with more enemies
            mobSpawner.setEnabled(true);
            mobSpawner.setMaxEnemies(config.spawns?.maxCount || 30);
            console.log(`[GameEventManager] Enabled spawns in ${config.name} (PvP zone, max: ${config.spawns?.maxCount || 30})`);
        } else {
            // Normal zones: enable with default enemies
            mobSpawner.setEnabled(true);
            mobSpawner.setMaxEnemies(config.spawns?.maxCount || 10);
            console.log(`[GameEventManager] Enabled spawns in ${config.name} (normal zone, max: ${config.spawns?.maxCount || 10})`);
        }
    }

    /**
     * Set Faction War Mode state
     */
    private setFactionWarMode(enabled: boolean): void {
        this.isFactionWarMode = enabled;
        const { mobSpawner, botSpawner } = this.gameSystems;

        if (enabled) {
            mobSpawner?.setEnabled(false);
            mobSpawner?.clearAllEnemies();
            
            // Auto-spawn bots for the match
            botSpawner?.spawnBots();
        } else {
            botSpawner?.clearAllBots();
            mobSpawner?.setEnabled(true);
            ticketManager.reset();
        }
    }
}

// Export Singleton
export const gameEventManager = new GameEventManager();
