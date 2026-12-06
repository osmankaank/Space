// ================================================
// Bot Spawner System - Faction War Bot Management
// ================================================

import * as THREE from 'three';
import type { Vector3D, TeamType, ShipEntity } from '../types';
import { BotShip } from '../entities/BotShip';
import { randomRange, randomInt } from '../utils';
import { sectorManager } from '../world/SectorManager';

export interface BotSpawnerConfig {
    earthBotCount: number;
    marsBotCount: number;
    spawnRadius: number;
    earthSpawnCenter: Vector3D;
    marsSpawnCenter: Vector3D;
    sectorId: string;
}

const DEFAULT_CONFIG: BotSpawnerConfig = {
    earthBotCount: 3,
    marsBotCount: 3,
    spawnRadius: 200,
    earthSpawnCenter: { x: -500, y: 0, z: 0 },
    marsSpawnCenter: { x: 500, y: 0, z: 0 },
    sectorId: '4-4', // Default to PvP sector
};

// Bot name pools
const EARTH_NAMES = [
    'Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo',
    'Falcon', 'Ghost', 'Hawk', 'Iron', 'Jet',
    'Knight', 'Lightning', 'Maverick', 'Nova', 'Omega',
];

const MARS_NAMES = [
    'Crimson', 'Dust', 'Ember', 'Fury', 'Gryphon',
    'Hellfire', 'Inferno', 'Jackal', 'Kraken', 'Lancer',
    'Marauder', 'Nightmare', 'Outlaw', 'Phoenix', 'Raider',
];

const SHIP_TYPES = ['phoenix', 'fighter', 'spectre'];

export class BotSpawner {
    private config: BotSpawnerConfig;
    private earthBots: BotShip[] = [];
    private marsBots: BotShip[] = [];
    private isInitialized = false;

    constructor(config?: Partial<BotSpawnerConfig>) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }

    /**
     * Initialize bot spawner
     */
    init(): void {
        if (this.isInitialized) return;
        
        // Listen for debug spawn events
        // @ts-ignore - dynamic event
        eventBus.on('debug:spawn_bot', (data: { team: TeamType, position: Vector3D }) => {
            this.spawnSingleBot(data.team, data.position);
        });

        this.isInitialized = true;
    }

    /**
     * Spawn all bots for a match
     */
    spawnBots(): void {
        this.clearAllBots();

        // Ensure sector is loaded before spawning
        const sector = sectorManager.getSector(this.config.sectorId);
        if (!sector) {
            console.warn(`[BotSpawner] Target sector ${this.config.sectorId} not active/loaded. Bots might not be visible.`);
            // We might want to load it? Or assume it's loaded if Faction War starts.
        }

        console.log(`[BotSpawner] Spawning bots in sector ${this.config.sectorId}`);

        // Spawn Earth bots
        for (let i = 0; i < this.config.earthBotCount; i++) {
            this.spawnBot('earth', i);
        }

        // Spawn Mars bots
        for (let i = 0; i < this.config.marsBotCount; i++) {
            this.spawnBot('mars', i);
        }

        console.log(`[BotSpawner] Spawned ${this.earthBots.length} Earth bots and ${this.marsBots.length} Mars bots`);
    }

    /**
     * Spawn a single bot at specific position (for test buttons)
     */
    spawnSingleBot(team: TeamType, position: Vector3D): BotShip | null {
        const sector = sectorManager.getSector(this.config.sectorId);
        if (!sector) {
            console.error('[BotSpawner] Cannot spawn bot - sector not found');
            return null;
        }

        // Random ship type
        const shipType = SHIP_TYPES[randomInt(0, SHIP_TYPES.length - 1)];

        // Generate name
        const names = team === 'earth' ? EARTH_NAMES : MARS_NAMES;
        const totalBots = this.earthBots.length + this.marsBots.length;
        const teamPrefix = team === 'earth' ? 'Earth' : 'Mars';
        const name = `${teamPrefix} ${names[totalBots % names.length]} [BOT]`;

        const bot = new BotShip(
            sector.getContainer(), 
            position, 
            team, 
            shipType, 
            name, 
            this.config.sectorId
        );
        bot.init();

        if (team === 'earth') {
            this.earthBots.push(bot);
        } else {
            this.marsBots.push(bot);
        }

        console.log(`[BotSpawner] Spawned single ${team} bot: ${name}`);
        return bot;
    }

    /**
     * Spawn a single bot
     */
    private spawnBot(team: TeamType, index: number): BotShip | null {
        const sector = sectorManager.getSector(this.config.sectorId);
        if (!sector) return null;

        const spawnCenter = team === 'earth' 
            ? this.config.earthSpawnCenter 
            : this.config.marsSpawnCenter;

        const angle = Math.random() * Math.PI * 2;
        const distance = randomRange(50, this.config.spawnRadius);

        const spawnPos: Vector3D = {
            x: spawnCenter.x + Math.cos(angle) * distance,
            y: 0,
            z: spawnCenter.z + Math.sin(angle) * distance,
        };

        // Random ship type
        const shipType = SHIP_TYPES[randomInt(0, SHIP_TYPES.length - 1)];

        // Generate name
        const names = team === 'earth' ? EARTH_NAMES : MARS_NAMES;
        const teamPrefix = team === 'earth' ? 'Earth' : 'Mars';
        const name = `${teamPrefix} ${names[index % names.length]} [BOT]`;

        const bot = new BotShip(
            sector.getContainer(), 
            spawnPos, 
            team, 
            shipType, 
            name, 
            this.config.sectorId
        );
        bot.init();

        if (team === 'earth') {
            this.earthBots.push(bot);
        } else {
            this.marsBots.push(bot);
        }

        return bot;
    }

    /**
     * Respawn a dead bot
     */
    respawnBot(team: TeamType): BotShip | null {
        const bots = team === 'earth' ? this.earthBots : this.marsBots;
        const deadBot = bots.find(b => !b.entity.isActive);

        if (deadBot) {
            // Reposition and reset
            const spawnCenter = team === 'earth' 
                ? this.config.earthSpawnCenter 
                : this.config.marsSpawnCenter;

            const angle = Math.random() * Math.PI * 2;
            const distance = randomRange(50, this.config.spawnRadius);

            deadBot.entity.position = {
                x: spawnCenter.x + Math.cos(angle) * distance,
                y: 0,
                z: spawnCenter.z + Math.sin(angle) * distance,
            };
            deadBot.entity.health = deadBot.entity.maxHealth;
            deadBot.entity.shield = deadBot.entity.maxShield;
            deadBot.entity.isActive = true;
            deadBot.mesh.visible = true;

            return deadBot;
        }

        return null;
    }

    /**
     * Update all bots
     */
    update(deltaTime: number, allShips: ShipEntity[]): void {
        // Update Earth bots
        for (const bot of this.earthBots) {
            if (bot.entity.isActive) {
                bot.update(deltaTime, allShips);
            }
        }

        // Update Mars bots
        for (const bot of this.marsBots) {
            if (bot.entity.isActive) {
                bot.update(deltaTime, allShips);
            }
        }
    }

    /**
     * Get all active bots
     */
    getAllActiveBots(): BotShip[] {
        return [
            ...this.earthBots.filter(b => b.entity.isActive),
            ...this.marsBots.filter(b => b.entity.isActive),
        ];
    }

    /**
     * Get bots by team
     */
    getBotsByTeam(team: TeamType): BotShip[] {
        return team === 'earth' ? this.earthBots : this.marsBots;
    }

    /**
     * Get active bots by team
     */
    getActiveBotsByTeam(team: TeamType): BotShip[] {
        const bots = team === 'earth' ? this.earthBots : this.marsBots;
        return bots.filter(b => b.entity.isActive);
    }

    /**
     * Get all bot entities for combat targeting
     */
    getAllBotEntities(): ShipEntity[] {
        return [
            ...this.earthBots.map(b => b.entity),
            ...this.marsBots.map(b => b.entity),
        ].filter(e => e.isActive);
    }

    /**
     * Get bot by entity ID
     */
    getBotById(id: string): BotShip | undefined {
        return [...this.earthBots, ...this.marsBots].find(b => b.entity.id === id);
    }

    /**
     * Clear all bots
     */
    clearAllBots(): void {
        for (const bot of this.earthBots) {
            bot.dispose();
        }
        for (const bot of this.marsBots) {
            bot.dispose();
        }

        this.earthBots = [];
        this.marsBots = [];
    }

    /**
     * Set spawn configuration
     */
    setConfig(config: Partial<BotSpawnerConfig>): void {
        this.config = { ...this.config, ...config };
    }

    /**
     * Get bots in range of position
     */
    getBotsInRange(position: Vector3D, range: number): BotShip[] {
        const allBots = [...this.earthBots, ...this.marsBots];
        return allBots.filter(bot => {
            if (!bot.entity.isActive) return false;
            const dx = bot.entity.position.x - position.x;
            const dz = bot.entity.position.z - position.z;
            const dist = Math.sqrt(dx * dx + dz * dz);
            return dist <= range;
        });
    }

    /**
     * Cleanup
     */
    dispose(): void {
        this.clearAllBots();
    }
}
