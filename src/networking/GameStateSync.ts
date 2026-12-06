// ================================================
// Game State Sync — Client-Authoritative Multiplayer
// Each client is authoritative over their own player.
// Host client manages shared entities (mobs, loot, tickets).
// Server is a pure relay.
// ================================================

import * as THREE from 'three';
import type {
    RelayPayload, PlayerStateBroadcast, CombatHitBroadcast, ProjectileSpawnBroadcast, // Added
    MobStateBroadcast, LootStateBroadcast, MobDamageBroadcast,
    MatchStateBroadcast, KillEventBroadcast, EffectBroadcast,
    PlayerDeathBroadcast, PlayerRespawnBroadcast, MatchEndBroadcast,
    LootCollectBroadcast, LootCollectedBroadcast, MatchResult,
} from './NetworkProtocol';
import { networkClient } from './NetworkClient';
import { eventBus, GameEvents } from '../core/EventBus';
import { entityManager } from '../core/EntityManager';
import { shipFactory } from '../rendering/ShipFactory';
import { sectorManager } from '../world/SectorManager';
import { gameState } from '../core/GameState';
import { combatSystem } from '../systems/CombatSystem';
import type { ShipEntity, PlayerEntity, ProjectileEntity, TeamType, Vector3D } from '../types';

// ---- Interpolation Helpers ----

interface TimedSnapshot<T> {
    data: T;
    time: number;
}

interface RemotePlayer {
    clientId: string;
    entityId: string;
    mesh: THREE.Group;
    nameSprite: THREE.Sprite;
    team: TeamType;
    shipType: string;
    sectorId: string;
    snapshots: TimedSnapshot<PlayerStateBroadcast>[];
    lastState: PlayerStateBroadcast;
}

interface RemoteMob {
    entityId: string;
    mesh: THREE.Group;
    sectorId: string;
    snapshots: TimedSnapshot<MobStateBroadcast>[];
}

interface RemoteLoot {
    entityId: string;
    mesh: THREE.Group;
    sectorId: string;
    lastState: LootStateBroadcast;
}

// ============================================================
// GameStateSync — Client-Authoritative
// ============================================================

export class GameStateSync {
    private scene: THREE.Scene | null = null;
    private isActive = false;
    private _isHost = false;

    private static readonly INTERP_DELAY = 100;
    private static readonly SNAPSHOT_BUFFER_MAX = 20;

    // Remote entities
    private remotePlayers = new Map<string, RemotePlayer>();
    private remoteMobs = new Map<string, RemoteMob>();
    private remoteLoot = new Map<string, RemoteLoot>();

    // State tracking
    private myClientId = '';
    private lastBroadcastTime = 0;
    private broadcastInterval = 50; // 20Hz

    // Host-only: match timer
    private hostMatchTime = 0;
    private hostMatchDuration = 20 * 60;

    // Respawn
    private respawnTimer = 0;
    private RESPAWN_TIME = 5;
    private isRespawning = false;

    // Unsub handles
    private unsubs: (() => void)[] = [];

    // Reference to game systems
    private gameSystems: any = null;

    constructor() {}

    // ---- Lifecycle ----

    init(scene: THREE.Scene): void {
        this.scene = scene;

        this.unsubs.push(
            networkClient.onMessage('GAME_RELAY_BROADCAST', (msg: any) => {
                const { from, relay } = msg.payload;
                this.handleRelay(from, relay);
            }),
        );

        console.log('[GameStateSync] Initialized (client-authoritative mode)');
    }

    setGameSystems(systems: any): void {
        this.gameSystems = systems;
    }

    activate(isHost: boolean): void {
        this.isActive = true;
        this._isHost = isHost;
        this.myClientId = networkClient.playerId;
        this.lastBroadcastTime = 0;
        this.respawnTimer = 0;
        this.isRespawning = false;
        this.hostMatchTime = 0;

        // Set up combat interceptor for networked hits
        combatSystem.setHitInterceptor((projectile, target) => {
            return this.onCombatHit(projectile, target);
        });

        // Listen for local projectile spawns to broadcast
        eventBus.on(GameEvents.PROJECTILE_SPAWN, this.onLocalProjectileSpawn);
        eventBus.on(GameEvents.ROCKET_SPAWN, this.onLocalProjectileSpawn);

        console.log(`[GameStateSync] Activated — ${isHost ? 'HOST' : 'CLIENT'} mode`);
    }

    deactivate(): void {
        this.isActive = false;
        this._isHost = false;
        this.clearAllRemotes();
        this.myClientId = '';

        combatSystem.setHitInterceptor(null);
        
        eventBus.off(GameEvents.PROJECTILE_SPAWN, this.onLocalProjectileSpawn);
        eventBus.off(GameEvents.ROCKET_SPAWN, this.onLocalProjectileSpawn);

        console.log('[GameStateSync] Deactivated');
    }

    get active(): boolean { return this.isActive; }
    get isHostClient(): boolean { return this._isHost; }

    // ============================================================
    // FRAME UPDATE
    // ============================================================

    update(deltaTime: number): void {
        if (!this.isActive) return;

        const now = performance.now();
        const renderTime = now - GameStateSync.INTERP_DELAY;

        // Handle respawn timer
        if (this.isRespawning) {
            this.respawnTimer -= deltaTime;
            if (this.respawnTimer <= 0) {
                this.doRespawn();
            }
        }

        // Interpolate remote players
        for (const rp of this.remotePlayers.values()) {
            this.interpolateRemotePlayer(rp, renderTime, deltaTime);
        }

        // Interpolate remote mobs (non-host only — host has local mobs)
        if (!this._isHost) {
            for (const rm of this.remoteMobs.values()) {
                this.interpolateRemoteMob(rm, renderTime, deltaTime);
            }
        }

        // Animate remote loot (non-host only)
        if (!this._isHost) {
            const nowMs = Date.now();
            for (const rl of this.remoteLoot.values()) {
                rl.mesh.rotation.y += deltaTime * 1.5;
                rl.mesh.position.y = 5 + Math.sin(nowMs * 0.003) * 1.5;
            }
        }

        // Broadcast local state at 20Hz
        if (now - this.lastBroadcastTime >= this.broadcastInterval) {
            this.lastBroadcastTime = now;
            this.broadcastPlayerState();
            if (this._isHost) {
                this.broadcastHostState();
            }
        }

        // Host: update match timer
        if (this._isHost) {
            this.hostMatchTime += deltaTime;
            eventBus.emit(GameEvents.MATCH_TIMER_UPDATE, this.hostMatchDuration - this.hostMatchTime);
            if (this.hostMatchTime >= this.hostMatchDuration) {
                this.endMatch();
            }
        }
    }

    // ============================================================
    // BROADCASTING
    // ============================================================

    private broadcastPlayerState(): void {
        const players = entityManager.getEntitiesByType<PlayerEntity>('player');
        const localPlayer = players[0];
        if (!localPlayer) return;

        const activeSector = sectorManager.getActiveSector();

        const state: PlayerStateBroadcast = {
            position: { ...localPlayer.position },
            rotation: localPlayer.rotation,
            health: localPlayer.health,
            maxHealth: localPlayer.maxHealth,
            shield: localPlayer.shield,
            maxShield: localPlayer.maxShield,
            speed: localPlayer.speed,
            team: localPlayer.team,
            shipType: localPlayer.shipType,
            sectorId: activeSector?.id || '1-1',
            isMoving: localPlayer.isMoving,
            isFiring: localPlayer.isFiring,
            isActive: localPlayer.isActive,
            currentConfig: localPlayer.currentConfig,
            name: localPlayer.name || networkClient.playerName,
            kills: (localPlayer as any).kills || 0,
            deaths: (localPlayer as any).deaths || 0,
            credits: localPlayer.credits,
        };

        this.sendRelay({ sub: 'PLAYER_STATE', state });
    }

    private broadcastHostState(): void {
        const { mobSpawner, lootSystem, botSpawner } = this.gameSystems || {};

        // Broadcast mob states (BOTH Alien Mobs + Faction Bots)
        // Note: Previously only sent mobSpawner entities. Now we send both.
        const allMobs: MobStateBroadcast[] = [];

        // 1. Alien Mobs (from MobSpawner)
        if (mobSpawner) {
            const activeEnemies = mobSpawner.getActiveEnemies();
            
            activeEnemies.forEach((ai: any) => {
                // Use the entity's ACTUAL sectorId, not the host's current sector.
                // This fixes the bug where mobs from other sectors were hidden/shown incorrectly.
                // Fallback to '4-4' only if missing.
                const validSectorId = ai.entity.sectorId || '4-4';
                
                allMobs.push({
                    id: ai.entity.id,
                    position: { ...ai.entity.position },
                    rotation: ai.entity.rotation,
                    health: ai.entity.health,
                    maxHealth: ai.entity.maxHealth,
                    shield: ai.entity.shield,
                    maxShield: ai.entity.maxShield,
                    difficulty: ai.entity.difficultyLevel || 1,
                    aiType: ai.entity.aiType || 'patrol',
                    sectorId: validSectorId, // <--- Correct sector ID
                    team: 'neutral',
                    shipType: 'alien' // Marker for alien
                });
            });
        }

        // 2. Faction Bots (from BotSpawner)
        if (botSpawner) {
            const activeBots = botSpawner.getAllBotEntities(); // returns ShipEntity[]
            
            activeBots.forEach((bot: any) => {
                const validSectorId = bot.sectorId || '4-4';

                allMobs.push({
                    id: bot.id,
                    position: { ...bot.position },
                    rotation: bot.rotation,
                    health: bot.health,
                    maxHealth: bot.maxHealth,
                    shield: bot.shield,
                    maxShield: bot.maxShield,
                    difficulty: 5, // Bots are harder?
                    aiType: 'aggressive',
                    sectorId: validSectorId,
                    team: bot.team,
                    shipType: bot.shipType || 'phoenix'
                });
            });
        }

        if (allMobs.length > 0) {
            this.sendRelay({ sub: 'MOB_STATES', mobs: allMobs });
        }

        // Broadcast loot states
        if (lootSystem) {
            const lootBoxes = lootSystem.getLootBoxes();
            const activeSectorId = sectorManager.getActiveSector()?.id || '4-4';
            const loots: LootStateBroadcast[] = lootBoxes.map((l: any) => ({
                id: l.id,
                position: { ...l.position },
                credits: l.credits || 50,
                uridium: l.uridium || 0,
                sectorId: activeSectorId,
                isBeingCollected: l.isBeingCollected || false,
            }));

            this.sendRelay({ sub: 'LOOT_STATES', loots });
        }

        // Broadcast match state
        const ms = gameState.getMatchState();
        this.sendRelay({
            sub: 'MATCH_STATE',
            data: {
                isActive: ms.isActive,
                matchTime: this.hostMatchTime,
                maxMatchTime: this.hostMatchDuration,
                earthTickets: ms.earthTickets,
                marsTickets: ms.marsTickets,
                maxTickets: ms.maxTickets,
            },
        });
    }

    // ============================================================
    // RECEIVE RELAY MESSAGES
    // ============================================================

    private handleRelay(fromClientId: string, relay: RelayPayload): void {
        if (!this.isActive) return;

        switch (relay.sub) {
            case 'PLAYER_STATE':
                this.handleRemotePlayerState(fromClientId, relay.state);
                break;
            case 'COMBAT_HIT':
                this.handleCombatHitRelay(fromClientId, relay.data);
                break;
            case 'PROJECTILE_SPAWN':
                this.handleRemoteProjectileSpawn(relay.data);
                break;
            case 'MOB_STATES':
                if (!this._isHost) this.handleMobStates(relay.mobs);
                break;
            case 'MOB_DAMAGE':
                if (this._isHost) this.handleMobDamage(relay.data);
                break;
            case 'LOOT_STATES':
                if (!this._isHost) this.handleLootStates(relay.loots);
                break;
            case 'LOOT_COLLECT':
                if (this._isHost) this.handleLootCollect(fromClientId, relay.data);
                break;
            case 'LOOT_COLLECTED':
                this.handleLootCollected(relay.data);
                break;
            case 'MATCH_STATE':
                if (!this._isHost) this.handleMatchState(relay.data);
                break;
            case 'KILL_EVENT':
                this.handleKillEvent(relay.data);
                break;
            case 'EFFECT':
                this.handleEffect(relay.data);
                break;
            case 'PLAYER_DEATH':
                this.handlePlayerDeath(fromClientId, relay.data);
                break;
            case 'PLAYER_RESPAWN':
                this.handlePlayerRespawn(fromClientId, relay.data);
                break;
            case 'MATCH_END':
                this.handleMatchEnd(relay.data);
                break;
        }
    }

    // ============================================================
    // REMOTE PLAYER STATE
    // ============================================================

    private handleRemotePlayerState(clientId: string, state: PlayerStateBroadcast): void {
        const activeSector = sectorManager.getActiveSector();
        const localSectorId = activeSector?.id || '';

        const existing = this.remotePlayers.get(clientId);

        if (existing) {
            this.pushSnapshot(existing.snapshots, state);
            existing.sectorId = state.sectorId;
            existing.lastState = state;

            const visible = state.sectorId === localSectorId && state.isActive;
            
            // DEBUG: Log if visibility state changes or is unexpected
            if (existing.mesh.visible !== visible) {
                console.log(`[GameStateSync] remote ${state.name} visibility changed to ${visible}. Local: ${localSectorId}, Remote: ${state.sectorId}`);
            }
            
            existing.mesh.visible = visible;

            // FIX: Ensure mesh is attached to the CURRENT sector container
            // If the sector changed, the old parent might be disposed/removed
            const currentContainer = this.getParentContainer();
            if (visible && existing.mesh.parent !== currentContainer) {
                if (existing.mesh.parent) {
                    existing.mesh.parent.remove(existing.mesh);
                }
                currentContainer.add(existing.mesh);
            }

            // Update entity manager data
            const entity = entityManager.getEntity<ShipEntity>(existing.entityId);
            if (entity) {
                entity.sectorId = state.sectorId;
                entity.health = state.health;
                entity.maxHealth = state.maxHealth;
                entity.shield = state.shield;
                entity.maxShield = state.maxShield;
                entity.speed = state.speed;
                entity.isActive = state.isActive;
                entity.team = state.team as TeamType;
            }
        } else {
            this.createRemotePlayer(clientId, state);
        }
    }

    private createRemotePlayer(clientId: string, state: PlayerStateBroadcast): void {
        if (!this.scene) return;

        const safeShipType = state.shipType || 'phoenix'; // Logic fix for invisible ships
        const mesh = shipFactory.createShip(state.team as TeamType, safeShipType);
        mesh.position.set(state.position.x, 5, state.position.z);
        mesh.rotation.y = state.rotation;

        const activeSector = sectorManager.getActiveSector();
        mesh.visible = state.sectorId === (activeSector?.id || '') && state.isActive;

        const nameSprite = this.createNameLabel(state.name, state.team as TeamType);
        nameSprite.position.y = 25;
        mesh.add(nameSprite);

        this.getParentContainer().add(mesh);

        const entityId = `remote_${clientId}`;

        entityManager.registerEntity<ShipEntity>({
            id: entityId,
            type: 'enemy_ship',
            sectorId: state.sectorId,
            team: state.team as TeamType,
            health: state.health,
            maxHealth: state.maxHealth,
            shield: state.shield,
            maxShield: state.maxShield,
            speed: state.speed,
            position: { ...state.position },
            rotation: state.rotation,
            isActive: state.isActive,
            isMoving: state.isMoving,
            isFiring: state.isFiring,
            currentConfig: state.currentConfig,
            targetPosition: null,
            lockedTarget: null,
        });

        this.remotePlayers.set(clientId, {
            clientId,
            entityId,
            mesh,
            nameSprite,
            team: state.team as TeamType,
            shipType: state.shipType,
            sectorId: state.sectorId,
            snapshots: [{ data: state, time: performance.now() }],
            lastState: state,
        });

        console.log(`[GameStateSync] Remote player created: ${state.name} (${state.team})`);
    }

    private removeRemotePlayer(clientId: string): void {
        const rp = this.remotePlayers.get(clientId);
        if (!rp) return;

        rp.mesh.parent?.remove(rp.mesh);
        entityManager.removeEntity(rp.entityId);
        this.remotePlayers.delete(clientId);
    }

    // ============================================================
    // COMBAT HIT (received when someone hit me)
    // ============================================================

    private handleCombatHitRelay(fromClientId: string, data: CombatHitBroadcast): void {
        if (data.targetClientId !== this.myClientId) return;

        const players = entityManager.getEntitiesByType<PlayerEntity>('player');
        const localPlayer = players[0];
        if (!localPlayer || !localPlayer.isActive) return;

        let damage = data.damage;

        // Shield absorption
        if (localPlayer.shield > 0) {
            const shieldDmg = Math.min(localPlayer.shield, damage);
            localPlayer.shield -= shieldDmg;
            damage -= shieldDmg;
        }

        if (damage > 0) {
            localPlayer.health -= damage;
        }

        // Visual effects
        eventBus.emit(GameEvents.PROJECTILE_HIT, {
            projectile: { id: '', team: data.projectileTeam, position: data.hitPosition },
            target: { position: { ...localPlayer.position } },
            damage: data.damage,
        });

        eventBus.emit('damage_occurred', {
            targetId: localPlayer.id,
            position: { x: localPlayer.position.x, y: localPlayer.position.y + 2, z: localPlayer.position.z },
            amount: Math.round(data.damage),
            isCrit: false,
            type: 'damage',
        });

        // Death check
        if (localPlayer.health <= 0 && !this.isRespawning) {
            this.handleLocalPlayerDeath(fromClientId);
        }
    }

    // ============================================================
    // COMBAT INTERCEPTOR (called by CombatSystem)
    // ============================================================

    private onCombatHit(projectile: ProjectileEntity, target: ShipEntity): boolean {
        // Check if target is a remote player
        for (const [clientId, rp] of this.remotePlayers) {
            if (rp.entityId === target.id) {
                const hitData: CombatHitBroadcast = {
                    targetClientId: clientId,
                    damage: projectile.damage,
                    shieldDamage: 0,
                    projectileTeam: projectile.team,
                    projectileVariant: projectile.variant,
                    hitPosition: { ...target.position },
                };
                this.sendRelay({ sub: 'COMBAT_HIT', data: hitData });

                // Visual effects locally
                eventBus.emit(GameEvents.PROJECTILE_HIT, {
                    projectile,
                    target,
                    damage: projectile.damage,
                });

                eventBus.emit('damage_occurred', {
                    targetId: target.id,
                    position: { x: target.position.x, y: target.position.y + 2, z: target.position.z },
                    amount: Math.round(projectile.damage),
                    isCrit: Math.random() < 0.1,
                    type: 'damage',
                });

                eventBus.emit(GameEvents.PROJECTILE_DESTROYED, { id: projectile.id });
                entityManager.deactivateEntity(projectile.id);

                return false;
            }
        }

        // Check if target is a remote mob and we're not host
        if (!this._isHost && target.type === 'ai_alien') {
            for (const [, rm] of this.remoteMobs) {
                if (rm.entityId === target.id) {
                    const mobDmgData: MobDamageBroadcast = {
                        mobId: target.id,
                        damage: projectile.damage,
                        attackerName: networkClient.playerName,
                        projectileTeam: projectile.team,
                        projectileVariant: projectile.variant,
                        hitPosition: { ...target.position },
                    };
                    this.sendRelay({ sub: 'MOB_DAMAGE', data: mobDmgData });

                    // Visual effects
                    eventBus.emit(GameEvents.PROJECTILE_HIT, {
                        projectile,
                        target,
                        damage: projectile.damage,
                    });
                    eventBus.emit('damage_occurred', {
                        targetId: target.id,
                        position: { x: target.position.x, y: target.position.y + 2, z: target.position.z },
                        amount: Math.round(projectile.damage),
                        isCrit: Math.random() < 0.1,
                        type: 'damage',
                    });

                    eventBus.emit(GameEvents.PROJECTILE_DESTROYED, { id: projectile.id });
                    entityManager.deactivateEntity(projectile.id);
                    return false;
                }
            }
        }

        // Normal local hit (host's mobs, single-player entities, etc.)
        return true;
    }

    // ============================================================
    // PROJECTILE SYNC
    // ============================================================

    private onLocalProjectileSpawn = (data: { projectile: ProjectileEntity }): void => {
        if (!this.isActive) return;

        // Broadcast only if the projectile's owner is the LOCAL PLAYER
        const players = entityManager.getEntitiesByType<PlayerEntity>('player');
        const localPlayer = players.find(p => (p as any).isSelf) || players[0];

        // Check if I own this projectile (ownerId matches my local player entity ID)
        // OR if I am the host and I own this mob projectile (requires mob logic, simplied to player only for now)
        const isOwner = localPlayer && data.projectile.ownerId === localPlayer.id;

        if (isOwner && !data.projectile.isRemote) {
             const payload: ProjectileSpawnBroadcast = {
                 ownerId: this.myClientId, // Send NETWORK ID as owner to remote clients so they know who fired
                 team: data.projectile.team,
                 type: data.projectile.type as 'projectile' | 'rocket',
                 variant: data.projectile.variant,
                 position: data.projectile.position,
                 direction: data.projectile.direction,
                 speed: data.projectile.speed,
                 damage: data.projectile.damage
             };
             this.sendRelay({ sub: 'PROJECTILE_SPAWN', data: payload });
        }
    }

    private handleRemoteProjectileSpawn(data: ProjectileSpawnBroadcast): void {
        // Map network ID back to a remote entity ID check if needed, 
        // but for projectiles we just need visual properties.
        
        const entity = entityManager.createEntity<ProjectileEntity>(data.type, {
            ownerId: `remote_${data.ownerId}`, // Tag as remote
            team: data.team,
            variant: data.variant,
            damage: data.damage,
            speed: data.speed,
            direction: data.direction,
            position: { ...data.position },
            lifetime: 0,
            maxLifetime: data.type === 'rocket' ? 5000 : 3000, 
            isRemote: true
        });
        
        // Emitting event triggers GameEventManager -> ProjectileRenderer
        // ProjectileRenderer handles visual mesh creation
        const eventName = data.type === 'rocket' ? GameEvents.ROCKET_SPAWN : GameEvents.PROJECTILE_SPAWN;
        eventBus.emit(eventName, { projectile: entity });
    }

    // ============================================================
    // LOCAL PLAYER DEATH & RESPAWN
    // ============================================================

    private handleLocalPlayerDeath(killerClientId: string): void {
        const players = entityManager.getEntitiesByType<PlayerEntity>('player');
        const localPlayer = players[0];
        if (!localPlayer) return;

        localPlayer.isActive = false;
        localPlayer.health = 0;
        this.isRespawning = true;
        this.respawnTimer = this.RESPAWN_TIME;

        const killerName = this.getRemotePlayerName(killerClientId) || 'Unknown';

        // Broadcast death
        this.sendRelay({
            sub: 'PLAYER_DEATH',
            data: {
                position: { ...localPlayer.position },
                team: localPlayer.team,
                killerClientId,
                killerName,
            },
        });

        // Kill event for kill feed
        this.sendRelay({
            sub: 'KILL_EVENT',
            data: {
                killerName,
                victimName: networkClient.playerName,
                killerTeam: this.getRemotePlayerTeam(killerClientId) || 'neutral',
                victimTeam: localPlayer.team,
                victimClientId: this.myClientId,
            },
        });

        // Local kill feed
        eventBus.emit(GameEvents.UI_KILL_FEED, {
            killer: killerName,
            victim: networkClient.playerName,
            killerTeam: this.getRemotePlayerTeam(killerClientId) || 'neutral',
        });

        // Explosion effect
        this.sendRelay({
            sub: 'EFFECT',
            data: {
                effectType: 'explosion' as const,
                position: { ...localPlayer.position },
                scale: 1.5,
            },
        });

        // Local effects
        eventBus.emit(GameEvents.ENTITY_DESTROYED, {
            entity: localPlayer,
            credits: 0,
            experience: 0,
        });
        eventBus.emit(GameEvents.UI_NOTIFICATION, {
            message: `Destroyed by ${killerName}! Respawning in ${this.RESPAWN_TIME}s...`,
            type: 'error',
        });

        // Host deducts tickets
        if (this._isHost) {
            gameState.modifyTickets(localPlayer.team, -5);
        }

        // Increment deaths
        (localPlayer as any).deaths = ((localPlayer as any).deaths || 0) + 1;
    }

    private doRespawn(): void {
        this.isRespawning = false;
        this.respawnTimer = 0;

        const players = entityManager.getEntitiesByType<PlayerEntity>('player');
        const localPlayer = players[0];
        if (!localPlayer) return;

        const team = localPlayer.team;
        const homeSector = team === 'earth' ? '1-1' : '2-1';

        sectorManager.activateSector(homeSector);

        const spawnPos = { x: 0, y: 0, z: 100 };
        localPlayer.position = { ...spawnPos };
        localPlayer.health = localPlayer.maxHealth;
        localPlayer.shield = localPlayer.maxShield;
        localPlayer.isActive = true;
        localPlayer.targetPosition = null;
        localPlayer.isMoving = false;

        this.sendRelay({
            sub: 'PLAYER_RESPAWN',
            data: { position: spawnPos, sectorId: homeSector },
        });

        eventBus.emit(GameEvents.PLAYER_RESPAWN, { position: spawnPos });
        eventBus.emit(GameEvents.UI_NOTIFICATION, { message: 'Respawned!', type: 'info' });
    }

    // ============================================================
    // MOB STATES (non-host receives)
    // ============================================================

    private handleMobStates(mobs: MobStateBroadcast[]): void {
        const seen = new Set<string>();
        const activeSector = sectorManager.getActiveSector()?.id || '';

        for (const ms of mobs) {
            seen.add(ms.id);

            const existing = this.remoteMobs.get(ms.id);
            if (existing) {
                this.pushSnapshot(existing.snapshots, ms);
                existing.sectorId = ms.sectorId;

                const entity = entityManager.getEntity<ShipEntity>(ms.id);
                if (entity) {
                    entity.sectorId = ms.sectorId;
                    entity.health = ms.health;
                    entity.maxHealth = ms.maxHealth;
                    entity.shield = ms.shield;
                    entity.maxShield = ms.maxShield;
                    entity.isActive = true;
                }

                const visible = ms.sectorId === activeSector;
                existing.mesh.visible = visible;

                const currentContainer = this.getParentContainer();
                if (visible && existing.mesh.parent !== currentContainer) {
                    if (existing.mesh.parent) existing.mesh.parent.remove(existing.mesh);
                    currentContainer.add(existing.mesh);
                }
            } else {
                // Create it even if sector doesn't match (it will be hidden by visibility check)
                this.createRemoteMob(ms);
                
                // Ensure visibility is correct immediately upon creation
                const created = this.remoteMobs.get(ms.id);
                if (created) {
                    const visible = ms.sectorId === activeSector;
                    created.mesh.visible = visible;
                }
            }
        }

        for (const [id] of this.remoteMobs) {
            if (!seen.has(id)) {
                this.removeRemoteMob(id);
            }
        }
    }

    private createRemoteMob(ms: MobStateBroadcast): void {
        console.log(`[GameStateSync] Creating remote mob ${ms.id} [${ms.team}] in sector ${ms.sectorId}`);
        
        // Determine mesh based on team/type
        let mesh: THREE.Group;
        
        if (ms.team === 'neutral' || ms.shipType === 'alien') {
            mesh = shipFactory.createAlienShip(ms.difficulty);
        } else {
            // It's a faction bot
            const shipType = ms.shipType || 'phoenix';
            mesh = shipFactory.createShip(ms.team, shipType);
        }

        mesh.position.set(ms.position.x, 5, ms.position.z);
        mesh.rotation.y = ms.rotation;

        this.getParentContainer().add(mesh); // Adds to active sector container

        this.remoteMobs.set(ms.id, {
            entityId: ms.id,
            mesh,
            sectorId: ms.sectorId,
            snapshots: [{ data: ms, time: performance.now() }],
        });

        // Register in Entity Manager
        entityManager.registerEntity<ShipEntity>({
            id: ms.id,
            sectorId: ms.sectorId,
            type: ms.team === 'neutral' ? 'ai_alien' : 'enemy_ship', // Correct type for targeting
            team: ms.team,
            health: ms.health,
            maxHealth: ms.maxHealth,
            shield: ms.shield,
            maxShield: ms.maxShield,
            speed: ms.speed || 75, // Add speed if missing (was missing in broadcast type but entities have it)
            position: { ...ms.position },
            rotation: ms.rotation,
            isActive: true, // Always start active
            isMoving: false,
            isFiring: false,
            currentConfig: 1,
            targetPosition: null,
            lockedTarget: null,
        } as any);
        
        // Ensure immediate visibility check
        const activeSector = sectorManager.getActiveSector()?.id;
        mesh.visible = (ms.sectorId === activeSector);
    }

    private removeRemoteMob(id: string): void {
        const rm = this.remoteMobs.get(id);
        if (!rm) return;
        rm.mesh.parent?.remove(rm.mesh);
        entityManager.removeEntity(id);
        this.remoteMobs.delete(id);
    }

    // ============================================================
    // MOB DAMAGE (host receives from non-host)
    // ============================================================

    private handleMobDamage(data: MobDamageBroadcast): void {
        if (!this._isHost) return;

        const { mobSpawner } = this.gameSystems || {};
        if (!mobSpawner) return;

        const activeEnemies = mobSpawner.getActiveEnemies();
        const enemy = activeEnemies.find((e: any) => e.entity.id === data.mobId);
        if (!enemy || !enemy.entity.isActive) return;

        // Apply damage via combat system
        combatSystem.applyDamage(enemy.entity, data.damage);
    }

    // ============================================================
    // LOOT STATES (non-host receives)
    // ============================================================

    private handleLootStates(loots: LootStateBroadcast[]): void {
        const seen = new Set<string>();
        const activeSector = sectorManager.getActiveSector()?.id || '';

        for (const ls of loots) {
            seen.add(ls.id);

            if (!this.remoteLoot.has(ls.id) && ls.sectorId === activeSector) {
                this.createRemoteLoot(ls);
            } else {
                const existing = this.remoteLoot.get(ls.id);
                if (existing) {
                    // Update parenting if sector changed
                    const currentContainer = this.getParentContainer();
                    if (existing.mesh.parent !== currentContainer && ls.sectorId === activeSector) {
                        if (existing.mesh.parent) existing.mesh.parent.remove(existing.mesh);
                        currentContainer.add(existing.mesh);
                    }
                    
                    existing.lastState = ls;
                    existing.mesh.visible = ls.sectorId === activeSector;
                }
            }
        }

        for (const [id] of this.remoteLoot) {
            if (!seen.has(id)) {
                this.removeRemoteLoot(id);
            }
        }
    }

    private createRemoteLoot(ls: LootStateBroadcast): void {
        const mesh = new THREE.Group();
        mesh.position.set(ls.position.x, 5, ls.position.z);

        const boxGeo = new THREE.BoxGeometry(5, 5, 5);
        const boxMat = new THREE.MeshStandardMaterial({
            color: 0xffaa00, emissive: 0xff8800, emissiveIntensity: 0.5,
            metalness: 0.8, roughness: 0.2,
        });
        mesh.add(new THREE.Mesh(boxGeo, boxMat));

        const glowGeo = new THREE.SphereGeometry(4, 16, 16);
        const glowMat = new THREE.MeshBasicMaterial({
            color: 0xffcc00, transparent: true, opacity: 0.3, side: THREE.BackSide,
        });
        mesh.add(new THREE.Mesh(glowGeo, glowMat));

        this.getParentContainer().add(mesh);

        this.remoteLoot.set(ls.id, {
            entityId: ls.id,
            mesh,
            sectorId: ls.sectorId,
            lastState: ls,
        });
    }

    private removeRemoteLoot(id: string): void {
        const rl = this.remoteLoot.get(id);
        if (!rl) return;
        rl.mesh.parent?.remove(rl.mesh);
        this.remoteLoot.delete(id);
    }

    // ============================================================
    // LOOT COLLECTION
    // ============================================================

    private handleLootCollect(_fromClientId: string, data: LootCollectBroadcast): void {
        if (!this._isHost) return;

        const { lootSystem } = this.gameSystems || {};
        if (!lootSystem) return;

        const lootBoxes = lootSystem.getLootBoxes();
        const loot = lootBoxes.find((l: any) => l.id === data.lootId);
        if (!loot || loot.isBeingCollected) return;

        const credits = loot.credits || 50;
        const uridium = loot.uridium || 0;
        lootSystem.clearAll(); // Remove collected loot

        this.sendRelay({
            sub: 'LOOT_COLLECTED',
            data: {
                lootId: data.lootId,
                collectorClientId: data.collectorClientId,
                credits,
                uridium,
            },
        });
    }

    private handleLootCollected(data: LootCollectedBroadcast): void {
        this.removeRemoteLoot(data.lootId);

        if (data.collectorClientId === this.myClientId) {
            const players = entityManager.getEntitiesByType<PlayerEntity>('player');
            const localPlayer = players[0];
            if (localPlayer) {
                localPlayer.credits += data.credits;
                eventBus.emit(GameEvents.CREDITS_CHANGE, {
                    credits: localPlayer.credits,
                    uridium: 0,
                });
                eventBus.emit(GameEvents.UI_NOTIFICATION, {
                    message: `+${data.credits} C${data.uridium > 0 ? ` +${data.uridium} U` : ''}`,
                });
            }
        }
    }

    // ============================================================
    // MATCH STATE (non-host receives)
    // ============================================================

    private handleMatchState(data: MatchStateBroadcast): void {
        eventBus.emit(GameEvents.TICKETS_UPDATE, {
            earthTickets: data.earthTickets,
            marsTickets: data.marsTickets,
            maxTickets: data.maxTickets,
        });
        eventBus.emit(GameEvents.MATCH_TIMER_UPDATE, data.maxMatchTime - data.matchTime);
    }

    // ============================================================
    // KILL EVENT
    // ============================================================

    private handleKillEvent(data: KillEventBroadcast): void {
        eventBus.emit(GameEvents.UI_KILL_FEED, {
            killer: data.killerName,
            victim: data.victimName,
            killerTeam: data.killerTeam,
        });
    }

    // ============================================================
    // EFFECTS
    // ============================================================

    private handleEffect(data: EffectBroadcast): void {
        if (data.effectType === 'explosion') {
            eventBus.emit(GameEvents.ENTITY_DESTROYED, {
                entity: { position: data.position, type: 'ai_alien', id: '', isActive: false },
                credits: 0,
                experience: 0,
            });
        } else if (data.effectType === 'hit_spark') {
            eventBus.emit(GameEvents.PROJECTILE_HIT, {
                projectile: { id: '', team: data.team || 'neutral', position: data.position },
                target: { position: data.position },
                damage: 0,
            });
        }
    }

    // ============================================================
    // PLAYER DEATH (remote player died)
    // ============================================================

    private handlePlayerDeath(fromClientId: string, data: PlayerDeathBroadcast): void {
        // Show explosion at death position
        eventBus.emit(GameEvents.ENTITY_DESTROYED, {
            entity: { position: data.position, type: 'enemy_ship', id: `remote_${fromClientId}`, isActive: false },
            credits: 0,
            experience: 0,
        });

        // Host deducts tickets
        if (this._isHost) {
            gameState.modifyTickets(data.team as TeamType, -5);

            const ms = gameState.getMatchState();
            if (ms.earthTickets <= 0 || ms.marsTickets <= 0) {
                this.endMatch();
            }
        }

        // If the killer is us, increment kills
        if (data.killerClientId === this.myClientId) {
            const players = entityManager.getEntitiesByType<PlayerEntity>('player');
            const localPlayer = players[0];
            if (localPlayer) {
                (localPlayer as any).kills = ((localPlayer as any).kills || 0) + 1;
            }
        }
    }

    // ============================================================
    // PLAYER RESPAWN (remote player respawned)
    // ============================================================

    private handlePlayerRespawn(fromClientId: string, data: PlayerRespawnBroadcast): void {
        const rp = this.remotePlayers.get(fromClientId);
        if (!rp) return;

        rp.sectorId = data.sectorId;
        rp.mesh.position.set(data.position.x, 5, data.position.z);

        const entity = entityManager.getEntity<ShipEntity>(rp.entityId);
        if (entity) {
            entity.position = { ...data.position };
            entity.isActive = true;
            entity.health = entity.maxHealth;
            entity.shield = entity.maxShield;
        }
    }

    // ============================================================
    // MATCH END
    // ============================================================

    private endMatch(): void {
        if (!this._isHost) return;

        const ms = gameState.getMatchState();
        const winner: 'earth' | 'mars' | 'draw' =
            ms.earthTickets <= 0 ? 'mars' :
            ms.marsTickets <= 0 ? 'earth' :
            ms.earthTickets > ms.marsTickets ? 'earth' :
            ms.earthTickets < ms.marsTickets ? 'mars' : 'draw';

        const result: MatchResult = {
            winner,
            earthTickets: ms.earthTickets,
            marsTickets: ms.marsTickets,
            duration: this.hostMatchTime,
            players: this.buildMatchResults(),
        };

        this.sendRelay({ sub: 'MATCH_END', data: { matchResult: result } });
        this.handleMatchEnd({ matchResult: result });
    }

    private handleMatchEnd(data: MatchEndBroadcast): void {
        eventBus.emit(GameEvents.MATCH_END, data.matchResult);
        this.deactivate();
    }

    private buildMatchResults(): MatchResult['players'] {
        const results: MatchResult['players'] = [];

        const players = entityManager.getEntitiesByType<PlayerEntity>('player');
        const localPlayer = players[0];
        if (localPlayer) {
            results.push({
                playerId: this.myClientId,
                playerName: networkClient.playerName,
                team: localPlayer.team as 'earth' | 'mars',
                shipType: localPlayer.shipType,
                kills: (localPlayer as any).kills || 0,
                deaths: (localPlayer as any).deaths || 0,
                damageDealt: 0,
                damageReceived: 0,
                healing: 0,
                score: ((localPlayer as any).kills || 0) * 100,
            });
        }

        for (const [clientId, rp] of this.remotePlayers) {
            const lastState = rp.lastState;
            results.push({
                playerId: clientId,
                playerName: lastState.name,
                team: lastState.team as 'earth' | 'mars',
                shipType: lastState.shipType,
                kills: lastState.kills || 0,
                deaths: lastState.deaths || 0,
                damageDealt: 0,
                damageReceived: 0,
                healing: 0,
                score: (lastState.kills || 0) * 100,
            });
        }

        return results;
    }

    // ============================================================
    // INTERPOLATION
    // ============================================================

    private interpolateRemotePlayer(rp: RemotePlayer, renderTime: number, deltaTime: number): void {
        if (!rp.mesh.visible) return;

        const snapshots = rp.snapshots;
        if (snapshots.length === 0) return;

        let from: TimedSnapshot<PlayerStateBroadcast> | null = null;
        let to: TimedSnapshot<PlayerStateBroadcast> | null = null;
        let fromIdx = -1;

        for (let i = 0; i < snapshots.length - 1; i++) {
            if (snapshots[i].time <= renderTime && snapshots[i + 1].time >= renderTime) {
                from = snapshots[i];
                to = snapshots[i + 1];
                fromIdx = i;
                break;
            }
        }

        if (from && to) {
            const span = to.time - from.time;
            const t = span > 0 ? Math.min(1, (renderTime - from.time) / span) : 1;

            rp.mesh.position.x = from.data.position.x + (to.data.position.x - from.data.position.x) * t;
            rp.mesh.position.y = 5;
            rp.mesh.position.z = from.data.position.z + (to.data.position.z - from.data.position.z) * t;
            rp.mesh.rotation.y = this.lerpAngle(from.data.rotation, to.data.rotation, t);

            if (fromIdx > 0) snapshots.splice(0, fromIdx);
        } else {
            const latest = snapshots[snapshots.length - 1];
            const age = renderTime - latest.time;
            if (Math.abs(age) < 500) {
                const k = 1 - Math.pow(0.005, deltaTime);
                rp.mesh.position.x += (latest.data.position.x - rp.mesh.position.x) * k;
                rp.mesh.position.z += (latest.data.position.z - rp.mesh.position.z) * k;
                rp.mesh.rotation.y = this.lerpAngle(rp.mesh.rotation.y, latest.data.rotation, k);
            }
        }

        // Sync EntityManager
        const entity = entityManager.getEntity<ShipEntity>(rp.entityId);
        if (entity) {
            entity.position.x = rp.mesh.position.x;
            entity.position.y = rp.mesh.position.y;
            entity.position.z = rp.mesh.position.z;
            entity.rotation = rp.mesh.rotation.y;
        }
    }

    private interpolateRemoteMob(rm: RemoteMob, renderTime: number, deltaTime: number): void {
        const snapshots = rm.snapshots;
        if (snapshots.length === 0) return;

        let from: TimedSnapshot<MobStateBroadcast> | null = null;
        let to: TimedSnapshot<MobStateBroadcast> | null = null;
        let fromIdx = -1;

        for (let i = 0; i < snapshots.length - 1; i++) {
            if (snapshots[i].time <= renderTime && snapshots[i + 1].time >= renderTime) {
                from = snapshots[i];
                to = snapshots[i + 1];
                fromIdx = i;
                break;
            }
        }

        if (from && to) {
            const span = to.time - from.time;
            const t = span > 0 ? Math.min(1, (renderTime - from.time) / span) : 1;

            rm.mesh.position.x = from.data.position.x + (to.data.position.x - from.data.position.x) * t;
            rm.mesh.position.y = 5;
            rm.mesh.position.z = from.data.position.z + (to.data.position.z - from.data.position.z) * t;
            rm.mesh.rotation.y = this.lerpAngle(from.data.rotation, to.data.rotation, t);

            if (fromIdx > 0) snapshots.splice(0, fromIdx);
        } else {
            const latest = snapshots[snapshots.length - 1];
            const k = 1 - Math.pow(0.005, deltaTime);
            rm.mesh.position.x += (latest.data.position.x - rm.mesh.position.x) * k;
            rm.mesh.position.z += (latest.data.position.z - rm.mesh.position.z) * k;
            rm.mesh.rotation.y = this.lerpAngle(rm.mesh.rotation.y, latest.data.rotation, k);
        }

        const entity = entityManager.getEntity<ShipEntity>(rm.entityId);
        if (entity) {
            entity.position.x = rm.mesh.position.x;
            entity.position.y = rm.mesh.position.y;
            entity.position.z = rm.mesh.position.z;
            entity.rotation = rm.mesh.rotation.y;
        }
    }

    // ============================================================
    // HELPERS
    // ============================================================

    private sendRelay(relay: RelayPayload): void {
        networkClient.sendRelay(relay);
    }

    private pushSnapshot<T>(buffer: TimedSnapshot<T>[], data: T): void {
        buffer.push({ data, time: performance.now() });
        if (buffer.length > GameStateSync.SNAPSHOT_BUFFER_MAX) {
            buffer.shift();
        }
    }

    private lerpAngle(a: number, b: number, t: number): number {
        let d = b - a;
        while (d > Math.PI)  d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        return a + d * t;
    }

    private getParentContainer(): THREE.Object3D {
        const sector = sectorManager.getActiveSector();
        return sector?.getContainer() || this.scene!;
    }

    private createNameLabel(name: string, team: TeamType): THREE.Sprite {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d')!;
        canvas.width = 256;
        canvas.height = 64;

        const color = team === 'earth' ? '#00FFFF' : '#FF6644';
        const bgColor = team === 'earth' ? 'rgba(0,100,150,0.5)' : 'rgba(150,50,0,0.5)';

        ctx.fillStyle = bgColor;
        ctx.roundRect(0, 16, 256, 40, 8);
        ctx.fill();

        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.fillText(name, 128, 44);

        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
        const sprite = new THREE.Sprite(material);
        sprite.scale.set(40, 10, 1);
        return sprite;
    }

    private getRemotePlayerName(clientId: string): string | null {
        const rp = this.remotePlayers.get(clientId);
        return rp ? rp.lastState.name : null;
    }

    private getRemotePlayerTeam(clientId: string): TeamType | null {
        const rp = this.remotePlayers.get(clientId);
        return rp ? rp.team : null;
    }

    private clearAllRemotes(): void {
        for (const [id] of this.remotePlayers) this.removeRemotePlayer(id);
        for (const [id] of this.remoteMobs) this.removeRemoteMob(id);
        for (const [id] of this.remoteLoot) this.removeRemoteLoot(id);
    }

    dispose(): void {
        this.deactivate();
        this.unsubs.forEach(u => u());
        this.unsubs = [];
    }
}
