// ================================================
// Main Entry Point - Game Initialization
// ================================================

import * as THREE from 'three';

// Core
import { eventBus, GameEvents } from './core/EventBus';
import { inputManager } from './core/InputManager';
import { entityManager } from './core/EntityManager';
import { gameState } from './core/GameState';

// Rendering
import { sceneManager } from './rendering/SceneManager';
import { SpaceEnvironment } from './rendering/SpaceEnvironment';
import { ProjectileRenderer } from './rendering/ProjectileRenderer';
import { EffectsManager } from './rendering/EffectsManager';
import { modelLibrary } from './rendering/ModelLibrary';

// Systems
import { movementSystem } from './systems/MovementSystem';
import { targetingSystem } from './systems/TargetingSystem';
import { combatSystem } from './systems/CombatSystem';
import { configurationSystem } from './systems/ConfigurationSystem';
import { MobSpawner } from './systems/MobSpawner';
import { LootSystem } from './systems/LootSystem';
import { EnemyHPBarManager } from './systems/EnemyHPBar';
import { radiationSystem } from './systems/RadiationSystem';
import { damageNumberSystem } from './systems/DamageNumberSystem';
import { ticketManager } from './systems/TicketManager';
import { BotSpawner } from './systems/BotSpawner';
import { gameEventManager } from './core/GameEventManager';
import { deathSystem } from './systems/DeathSystem';

// World (New Modular Sector System)
import { sectorManager, getSectorConfig } from './world';

// Entities
import { Player } from './entities/Player';

// UI
import { hudManager } from './ui/HUD'; // Old system (for loading screen)
import { HUDCoordinator } from './ui/hud/core/HUDCoordinator';
import { 
  VitalsPanel, 
  StatsPanel, 
  WeaponsPanel, 
  EconomyPanel, 
  TargetDisplay, 
  MatchHeader,
  MinimapPanel,
  KillFeedPanel,
  NotificationPanel 
} from './ui/hud/components';
import { starMap } from './ui/StarMap';
import './styles/starmap.css';
import './styles/screens.css';

// Screens & Networking
import { screenManager, MainMenuScreen, LobbyBrowserScreen, RoomScreen, LoadingScreen, ScoreboardScreen, DeathScreen } from './ui/screens';
import { networkClient, GameStateSync } from './networking';

// Constants
import { WORLD_SIZE } from './constants';

// Types
import type { ProjectileEntity, TeamType, ShipEntity } from './types';

// Radar range for fog of war
const RADAR_RANGE = 600;

class Game {
    private isRunning = false;
    private lastTime = 0;

    private canvas: HTMLCanvasElement | null = null;
    private spaceEnvironment: SpaceEnvironment | null = null;
    private projectileRenderer: ProjectileRenderer | null = null;
    private effectsManager: EffectsManager | null = null;
    private player: Player | null = null;

    // New systems (no longer need local sectorManager reference - using singleton)
    private mobSpawner: MobSpawner | null = null;
    private lootSystem: LootSystem | null = null;
    private enemyHPBarManager: EnemyHPBarManager | null = null;
    private botSpawner: BotSpawner | null = null;
    
    // New HUD System
    private hudCoordinator: HUDCoordinator | null = null;

    // Multiplayer State Sync
    private gameStateSync: GameStateSync | null = null;

    // Death Screen reference
    private deathScreen: DeathScreen | null = null;

    // Player resources
    private uridium: number = 0;

    // Faction War Mode
    private isFactionWarMode: boolean = false;

    constructor() { }

    /**
     * Initialize the game
     */
    async init(): Promise<void> {
        console.log('🚀 Initializing Space Shooter...');

        // Get canvas
        this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
        if (!this.canvas) {
            throw new Error('Canvas not found');
        }

        // Update loading progress
        hudManager.init();
        hudManager.updateLoading(10, 'Initializing renderer...');
        
        // Initialize new HUD system
        console.log('⚡ Initializing modular HUD system...');
        this.hudCoordinator = new HUDCoordinator(eventBus);
        this.hudCoordinator.registerComponent(new VitalsPanel(eventBus), 'VitalsPanel');
        this.hudCoordinator.registerComponent(new StatsPanel(eventBus), 'StatsPanel');
        this.hudCoordinator.registerComponent(new WeaponsPanel(eventBus), 'WeaponsPanel');
        this.hudCoordinator.registerComponent(new EconomyPanel(eventBus), 'EconomyPanel');
        this.hudCoordinator.registerComponent(new TargetDisplay(eventBus), 'TargetDisplay');
        this.hudCoordinator.registerComponent(new MatchHeader(eventBus), 'MatchHeader');
        this.hudCoordinator.registerComponent(new MinimapPanel(eventBus), 'MinimapPanel');
        this.hudCoordinator.registerComponent(new KillFeedPanel(eventBus), 'KillFeedPanel');
        this.hudCoordinator.registerComponent(new NotificationPanel(eventBus), 'NotificationPanel');
        this.hudCoordinator.init();
        console.log('✅ HUD system initialized:', this.hudCoordinator.getStats());

        // Initialize scene manager
        sceneManager.init(this.canvas);
        hudManager.updateLoading(15, 'Preloading models...');

        // Note: SpaceEnvironment is now handled per-sector by SectorInstance/SectorEnvironment
        // We do not initialize a global one here anymore.
        
        // Preload all models
        await modelLibrary.preloadModels([
            '/assets/models/phoenix.glb',
            '/assets/models/portal.glb',
            '/assets/models/base.glb',
            '/assets/models/bonus_box.glb',
        ]);
        
        // Apply high-quality anisotropic filtering to all textures
        sceneManager.applyAnisotropyToScene();
        
        hudManager.updateLoading(30, 'Creating space environment...');

        // Initialize space environment
        this.spaceEnvironment = new SpaceEnvironment(sceneManager.scene);
        this.spaceEnvironment.init();
        hudManager.updateLoading(40, 'Loading sector...');

        // Initialize new modular sector manager (singleton)
        sectorManager.initialize(sceneManager.scene);
        // Load ALL sectors at startup (persistent — never unloaded)
        await sectorManager.loadAllSectors();
        // Activate PvP zone for lobby background
        await sectorManager.activateSector('4-4'); 
        hudManager.updateLoading(50, 'Setting up game systems...');

        // Initialize projectile renderer
        this.projectileRenderer = new ProjectileRenderer(sceneManager.scene);
        this.projectileRenderer.init();

        // Initialize effects manager
        this.effectsManager = new EffectsManager(sceneManager.scene);
        this.effectsManager.init();

        // Initialize enemy HP bar manager
        this.enemyHPBarManager = new EnemyHPBarManager(sceneManager.scene, sceneManager.camera);
        hudManager.updateLoading(60, 'Initializing input...');

        // Initialize input manager
        inputManager.init(this.canvas, sceneManager.camera);
        
        // Initialize Star Map
        starMap.init();
        
        // Set up cursor change callback (will be fully configured after lootSystem is ready)
        hudManager.updateLoading(65, 'Setting up game logic...');

        // Initialize core systems
        entityManager.init();
        gameState.init();
        movementSystem.init();
        targetingSystem.init();
        combatSystem.init();
        configurationSystem.init();
        radiationSystem.init();
        damageNumberSystem.init(sceneManager.camera);

        // Initialize Screen System
        screenManager.init();
        screenManager.register(new MainMenuScreen());
        screenManager.register(new LobbyBrowserScreen());
        screenManager.register(new RoomScreen());
        screenManager.register(new LoadingScreen());
        screenManager.register(new ScoreboardScreen());
        this.deathScreen = new DeathScreen();
        screenManager.register(this.deathScreen);

        // Initialize loot system
        this.lootSystem = new LootSystem(sceneManager.scene);
        this.lootSystem.init();

        // Initialize multiplayer state sync
        this.gameStateSync = new GameStateSync();
        this.gameStateSync.init(sceneManager.scene);

        // Set loot collection callback for particle effects
        this.lootSystem.setOnCollectionStart((loot, shipMesh) => {
            if (this.effectsManager && this.player) {
                this.effectsManager.createLootCollectionEffect(
                    loot.position,
                    this.player.mesh,
                    loot.collectionDuration
                );
            }
        });

        hudManager.updateLoading(75, 'Loading player ship...');

        // Create player
        this.player = new Player(sceneManager.scene, 'earth');
        this.player.init();
        this.player.entity.position = { x: 0, y: 0, z: 100 };
        
        // Player trail is now handled internally by Player class
        console.log('[Main] Player created with built-in engine trail');

        // Initialize Death System (after player and DeathScreen exist)
        deathSystem.init(this.player, this.deathScreen!);

        // Set up cursor change callback now that lootSystem exists
        inputManager.setCursorCheckCallback((worldPos) => {
            // Check enemies first (priority)
            if (targetingSystem.isNearEnemy(worldPos, 30)) {
                return 'enemy';
            }
            // Then check loot
            if (this.lootSystem?.isNearLoot(worldPos, 15)) {
                return 'loot';
            }
            return null;
        });

        hudManager.updateLoading(85, 'Spawning enemies...');

        // Initialize mob spawner (for PvE mode)
        this.mobSpawner = new MobSpawner(sceneManager.scene, {
            maxEnemies: 20,
            spawnDelay: { min: 2000, max: 5000 },
            spawnRadius: { min: 300, max: 800 },
            difficultyRange: { min: 1, max: 3 },
        });
        this.mobSpawner.init();

        // Initialize bot spawner (for Faction War mode - disabled by default)
        this.botSpawner = new BotSpawner({
            earthBotCount: 3,
            marsBotCount: 3,
            spawnRadius: 200,
            earthSpawnCenter: { x: -400, y: 0, z: 0 },
            marsSpawnCenter: { x: 400, y: 0, z: 0 },
            sectorId: '4-4' // War happens in PvP sector
        });
        // Don't init() by default - only when user starts faction war

        // Initialize ticket manager
        ticketManager.init();
        // Connect effects manager for enemy trails
        if (this.effectsManager) {
            this.mobSpawner.setEffectsManager(this.effectsManager);
        }

        hudManager.updateLoading(95, 'Setting up events...');

        // Setup event handlers via GameEventManager (Cleaned up spaghetti code)
        gameEventManager.init(this.player!, {
            mobSpawner: this.mobSpawner,
            botSpawner: this.botSpawner,
            lootSystem: this.lootSystem,
            effectsManager: this.effectsManager,
            projectileRenderer: this.projectileRenderer,
            enemyHPBarManager: this.enemyHPBarManager,
            gameStateSync: this.gameStateSync,
        });

        // Start the game
        hudManager.updateLoading(100, 'Ready!');

        // Short delay before showing game
        await new Promise(resolve => setTimeout(resolve, 500));

        // Start Flow: Hide Loading -> Connect to Server -> Show Main Menu
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) loadingScreen.classList.add('hidden');

        // Connect to multiplayer server
        networkClient.connect();

        // Show new main menu screen
        screenManager.switchTo('main-menu');

        // Note: gameState.startMatch() will be called by LobbySystem later
        // We start the loop so background rendering works
        this.isRunning = true;
        this.lastTime = performance.now();

        console.log('🎮 Game started!');

        // Start game loop
        this.gameLoop();
    }
    
    // setupEventHandlers removed - migrated to GameEventManager
    
    /**
     * End faction war mode and cleanup
     */
    private endFactionWar(): void {
        this.isFactionWarMode = false;
        
        // Clear bots
        this.botSpawner?.clearAllBots();
        
        // Re-enable mob spawner for normal gameplay
        this.mobSpawner?.setEnabled(true);
        
        // Reset ticket manager
        ticketManager.reset();
        
        console.log('[Main] Faction War ended');
    }

    /**
     * Switch to a different sector (called after transition:complete event)
     */
    private switchSector(sectorId: string, spawnPosition: { x: number; y: number; z: number }): void {
        // Clear current entities (sector-specific cleanup)
        this.mobSpawner?.clearAllEnemies();
        this.lootSystem?.clearAll();
        this.enemyHPBarManager?.clearAll();

        // Move player to spawn position
        if (this.player) {
            this.player.entity.position = { ...spawnPosition };
            this.player.mesh.position.set(spawnPosition.x, 5, spawnPosition.z);
        }

        console.log(`[Main] Switched to sector ${sectorId}`);
    }

    /**
     * Main game loop
     */
    private gameLoop(): void {
        if (!this.isRunning) return;

        const now = performance.now();
        const deltaTime = Math.min((now - this.lastTime) / 1000, 0.1);
        this.lastTime = now;

        // Check multiplayer mode
        const isMultiplayer = this.gameStateSync?.active || false;
        const isHost = isMultiplayer && (this.gameStateSync?.isHostClient || false);

        // Update game state (host manages match timer in multiplayer)
        if (!isMultiplayer || isHost) {
            gameState.updateTime(deltaTime);
        }

        // Multiplayer: sync state
        if (isMultiplayer && this.gameStateSync) {
            this.gameStateSync.update(deltaTime);
        }

        // Update death system (respawn timer)
        deathSystem.update(deltaTime);

        // Update player
        if (this.player) {
            this.player.update(deltaTime);

            // Camera follow
            sceneManager.followTarget(this.player.getThreePosition());

            // Combat always runs locally (client-authoritative)
            combatSystem.update(this.player.entity, deltaTime);

            // Safe zone healing (always local — only if alive)
            if (this.player.entity.isActive && sectorManager.isInSafeZone(this.player.entity.position)) {
                const healRates = sectorManager.getHealingRate(this.player.entity.position, this.player.entity.team);
                if (healRates.health > 0 || healRates.shield > 0) {
                    this.player.entity.health = Math.min(
                        this.player.entity.maxHealth,
                        this.player.entity.health + healRates.health * deltaTime
                    );
                    this.player.entity.shield = Math.min(
                        this.player.entity.maxShield,
                        this.player.entity.shield + healRates.shield * deltaTime
                    );
                }
            }

            // Update HUD - New event-driven system
            eventBus.emit(GameEvents.PLAYER_STATS, this.player.entity);
            if (!isMultiplayer || isHost) {
                eventBus.emit(GameEvents.MATCH_TIMER_UPDATE, gameState.getRemainingTime());
            }
            
            // Update HUD coordinator (batched rendering)
            if (this.hudCoordinator) {
                this.hudCoordinator.update(deltaTime);
            }

            // Update radiation (map bounds) — always local
            radiationSystem.update(this.player.entity, deltaTime);
        }

        // Update targeting system
        targetingSystem.update();

        // Update effects (Trails)
        if (this.effectsManager) {
            this.effectsManager.update(deltaTime);
        }

        // Update target ring position
        const lockedTarget = targetingSystem.getLockedTarget();
        if (lockedTarget && this.effectsManager) {
            this.effectsManager.showTargetRing(lockedTarget.position);
        }

        // ---- AI & spawners ----
        if (!isMultiplayer) {
            const playerPos = this.player?.getPosition();

            // Always update bots if they exist (for test spawning)
            if (this.botSpawner && this.player) {
                const allShips: ShipEntity[] = [
                    this.player.entity,
                    ...this.botSpawner.getAllBotEntities(),
                ];
                this.botSpawner.update(deltaTime, allShips);
            }

            // PvE Mode - Also update mob spawner when not in faction war
            if (!this.isFactionWarMode && playerPos && this.mobSpawner) {
                this.mobSpawner.update(deltaTime, playerPos);
            }
        } else if (isHost) {
            // Host runs mob spawner in multiplayer
            const playerPos = this.player?.getPosition();
            if (playerPos && this.mobSpawner) {
                this.mobSpawner.update(deltaTime, playerPos);
            }
        }

        // Projectiles always run locally (client-authoritative)
        combatSystem.updateProjectiles(deltaTime);

        // Update projectile renderer (works for both modes — entities come from entityManager)
        const projectiles = [
            ...entityManager.getEntitiesByType<ProjectileEntity>('projectile'),
            ...entityManager.getEntitiesByType<ProjectileEntity>('rocket'),
        ];
        this.projectileRenderer?.updateAll(projectiles);

        // Remove deactivated projectiles
        for (const p of projectiles) {
            if (!p.isActive) {
                this.projectileRenderer?.removeLaser(p.id);
            }
        }

        // Update loot system (single-player and host)
        if (!isMultiplayer || isHost) {
            this.lootSystem?.update(deltaTime);

            // Check loot collection (DarkOrbit style)
            if (this.player && this.lootSystem) {
                this.lootSystem.checkCollection(this.player.entity.position, this.player.mesh);
            }
        }

        // Update damage numbers
        damageNumberSystem.update();

        // Update enemy HP bars
        if (this.enemyHPBarManager) {
            // Combine bots and enemies for HP bars
            const allEnemies: ShipEntity[] = [];
            
            if (isMultiplayer) {
                // In multiplayer, get entities from entityManager (synced by GameStateSync)
                allEnemies.push(...entityManager.getEntitiesByType<ShipEntity>('ai_alien'));
                allEnemies.push(...entityManager.getEntitiesByType<ShipEntity>('enemy_ship'));
            } else {
                if (this.botSpawner) {
                    allEnemies.push(...this.botSpawner.getAllBotEntities());
                }
                if (!this.isFactionWarMode && this.mobSpawner) {
                    allEnemies.push(...this.mobSpawner.getActiveEnemies().map(e => e.entity));
                }
            }
            
            this.enemyHPBarManager.update(allEnemies);
        }

        // Update sector system (portal animations, etc.)
        sectorManager.update(deltaTime);

        // Update space environment
        this.spaceEnvironment?.update(deltaTime, this.player?.getThreePosition());

        // Update scene manager (HDRI slow rotation, etc.)
        sceneManager.update(deltaTime);

        // Update effects
        this.effectsManager?.update(deltaTime);

        // Feed minimap component with entity data
        if (this.player && this.hudCoordinator) {
            const minimap = this.hudCoordinator.getComponent<MinimapPanel>('MinimapPanel');
            if (minimap) {
                // Gather portals from active sector
                const activeSector = sectorManager.getActiveSector();
                const portalPositions = activeSector
                    ? activeSector.getPortals().map(p => ({ x: p.position.x, z: p.position.z }))
                    : [];

                // Gather entities for minimap
                const lootBoxes = (!isMultiplayer && this.lootSystem) ? this.lootSystem.getLootBoxes() : [];
                let minimapEntities: { x: number; z: number; team: TeamType; type: string }[] = [
                    { x: this.player.entity.position.x, z: this.player.entity.position.z, team: this.player.entity.team, type: 'player' },
                    ...lootBoxes.map(l => ({ x: l.position.x, z: l.position.z, team: 'earth' as TeamType, type: 'loot' })),
                ];

                const currentSectorId = sectorManager.getActiveSectorId();

                if (isMultiplayer) {
                    // Add remote players and mobs from entity manager - Filtered by Sector!
                    const remoteShips = entityManager.getEntitiesByType<ShipEntity>('enemy_ship')
                        .filter(e => e.sectorId === currentSectorId);
                    
                    minimapEntities.push(
                        ...remoteShips.map(s => ({ x: s.position.x, z: s.position.z, team: s.team, type: 'bot' }))
                    );
                    
                    const remoteMobs = entityManager.getEntitiesByType<ShipEntity>('ai_alien')
                         .filter(e => e.sectorId === currentSectorId);

                    minimapEntities.push(
                        ...remoteMobs.map(s => ({ x: s.position.x, z: s.position.z, team: 'mars' as TeamType, type: 'ai_alien' }))
                    );
                } else if (this.isFactionWarMode && this.botSpawner) {
                    const activeBots = this.botSpawner.getAllActiveBots()
                         .filter(b => b.entity.sectorId === currentSectorId);
                    
                    minimapEntities.push(
                        ...activeBots.map(b => ({ x: b.entity.position.x, z: b.entity.position.z, team: b.entity.team, type: 'bot' }))
                    );
                } else if (this.mobSpawner) {
                    // MobSpawner enemies are always in current sector (single player logic)
                    // But we can filter to be safe if we change that later.
                    minimapEntities.push(
                        ...this.mobSpawner.getEnemiesInRadarRange(this.player.entity.position, RADAR_RANGE)
                            .filter(ai => ai.entity.sectorId === currentSectorId)
                            .map(ai => ({ x: ai.entity.position.x, z: ai.entity.position.z, team: 'mars' as TeamType, type: 'ai_alien' }))
                    );
                }

                minimap.setData(this.player.entity.position, minimapEntities, WORLD_SIZE, portalPositions);
            }
        }

        // Cleanup inactive entities periodically
        if (Math.random() < 0.01) {
            entityManager.cleanup();
        }

        // Render
        sceneManager.render();

        // Continue loop
        requestAnimationFrame(() => this.gameLoop());
    }

    /**
     * Stop the game
     */
    stop(): void {
        this.isRunning = false;
    }

    /**
     * Cleanup
     */
    dispose(): void {
        this.stop();

        this.player?.dispose();
        this.mobSpawner?.dispose();
        this.botSpawner?.dispose();
        this.gameStateSync?.dispose();
        deathSystem.dispose();
        sectorManager.dispose();
        combatSystem.dispose();
        configurationSystem.dispose();
        
        // Dispose new HUD coordinator
        if (this.hudCoordinator) {
            this.hudCoordinator.dispose();
            this.hudCoordinator = null;
        }
        
        // Dispose old HUD manager
        hudManager.dispose();
    }
}

// Start the game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
    game.init().catch(console.error);

    // Expose for debugging
    (window as any).game = game;
});
