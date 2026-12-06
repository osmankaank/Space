// ================================================
// Sector Configuration - Data-Driven Sector Definitions
// ================================================
// Only 3 sectors: 1-1 (Earth), 4-4 (PvP), 2-1 (Mars)

import type { Vector3D, TeamType } from '../types';

// ================================================
// ENUMS & TYPES
// ================================================

export type SectorOwner = 'earth' | 'mars' | 'neutral';
export type SectorRules = 'safe_zone' | 'pvp' | 'pve' | 'faction_war';

export interface SpawnConfig {
    enabled: boolean;
    type: 'alien' | 'bot' | 'mixed';
    maxCount: number;
    difficultyRange: [number, number];
    respawnDelay: number;
}

export interface PortalConfig {
    id: string;
    position: Vector3D;
    destinationSectorId: string;
    destinationPosition: Vector3D;
    teleportDuration: number;
}

export interface BaseStationConfig {
    position: Vector3D;
    safeZoneRadius: number;
    team: TeamType;
    healRate: number;
    shieldRegenRate: number;
}

export interface LootConfig {
    enabled: boolean;
    maxBoxes: number;
    spawnRate: number;
    types: ('credits' | 'uridium' | 'ammo' | 'cargo')[];
}

// ================================================
// SECTOR ASSET CONFIGURATION
// ================================================

export interface SectorAssetConfig {
    // HDRI/Skybox
    hdriPath: string;
    skyboxFallbackColor: number;
    hdriSize: number;           // Radius of the skydome
    hdriRotationSpeed: number;  // Radians per second
    hdriInitialRotation: number; // Radians
    
    // Models - sector-specific
    portalModel: string | null;  // null = use procedural
    baseStationModel: string | null;  // null = use procedural
    
    // Optional decorative objects
    asteroidField: boolean;
    nebulaCloud: boolean;
    spaceDust: boolean;
    hdriMirrored?: boolean; // Flip the skybox horizontally
}

export interface EnvironmentConfig {
    skyboxType: 'earth' | 'mars' | 'neutral' | 'pvp';
    ambientColor: number;
    fogDensity: number;
    starDensity: number;
    nebulaIntensity: number;
    
    // Light configuration per sector
    sunColor: number;
    sunIntensity: number;
    ambientLightColor: number;
    ambientLightIntensity: number;
    
    // Starfield colors
    starColors: {
        primary: number;
        secondary: number;
        accent: number;
    };
    
    // Nebula colors for this sector
    nebulaColors: number[];
}

export interface SectorConfig {
    id: string;
    name: string;
    description: string;
    owner: SectorOwner;
    rules: SectorRules;
    size: number;
    spawnPoint: Vector3D;
    bounds: {
        minX: number;
        maxX: number;
        minZ: number;
        maxZ: number;
    };
    baseStation: BaseStationConfig | null;
    portals: PortalConfig[];
    spawns: SpawnConfig;
    loot: LootConfig;
    environment: EnvironmentConfig;
    assets: SectorAssetConfig;
    flags: {
        allowPvP: boolean;
        allowPvE: boolean;
        allowTrading: boolean;
        respawnOnDeath: boolean;
        radiationDamage: boolean;
    };
}

// ================================================
// SECTOR REGISTRY - Only 3 Sectors
// ================================================

export const SECTOR_REGISTRY: Record<string, SectorConfig> = {
    // ============================================
    // EARTH BASE (1-1) - 1 Portal to 4-4
    // ============================================
    '1-1': {
        id: '1-1',
        name: 'Earth Base',
        description: 'Primary Earth Federation starbase. Safe zone for Earth pilots.',
        owner: 'earth',
        rules: 'safe_zone',
        size: 4000,
        spawnPoint: { x: 0, y: 0, z: 100 },
        bounds: { minX: -2000, maxX: 2000, minZ: -2000, maxZ: 2000 },
        baseStation: {
            position: { x: 0, y: 0, z: 0 },
            safeZoneRadius: 400,
            team: 'earth',
            healRate: 50,
            shieldRegenRate: 30,
        },
        portals: [
            {
                id: 'portal-1-1-to-4-4',
                position: { x: 800, y: 0, z: 0 },
                destinationSectorId: '4-4',
                destinationPosition: { x: -800, y: 0, z: 0 },
                teleportDuration: 3,
            },
        ],
        spawns: {
            enabled: false,
            type: 'alien',
            maxCount: 0,
            difficultyRange: [1, 1],
            respawnDelay: 0,
        },
        loot: {
            enabled: false,
            maxBoxes: 0,
            spawnRate: 0,
            types: [],
        },
        environment: {
            skyboxType: 'earth',
            ambientColor: 0x1a2a4a,
            fogDensity: 0,
            starDensity: 1.0,
            nebulaIntensity: 0,
            sunColor: 0xffffee,
            sunIntensity: 1.2,
            ambientLightColor: 0x3366aa,
            ambientLightIntensity: 0.4,
            starColors: {
                primary: 0xffffff,
                secondary: 0x88aaff,
                accent: 0xaaddff,
            },
            nebulaColors: [0x2244aa, 0x3366cc, 0x00aacc],
        },
        assets: {
            hdriPath: '/assets/hdri/earth_sector.hdr',
            skyboxFallbackColor: 0x0a1525,
            hdriSize: 100000,
            hdriRotationSpeed: 0,
            hdriInitialRotation: Math.PI,
            portalModel: null,
            baseStationModel: null,
            asteroidField: false,
            nebulaCloud: false,
            spaceDust: false,
            hdriMirrored: true,
        },
        flags: {
            allowPvP: false,
            allowPvE: false,
            allowTrading: true,
            respawnOnDeath: true,
            radiationDamage: false,
        },
    },

    // ============================================
    // PVP ZONE (4-4) - 2 Portals (to 1-1 and 2-1)
    // ============================================
    '4-4': {
        id: '4-4',
        name: 'Battle Zone Alpha',
        description: 'Lawless space. All factions engage freely. High risk, high reward.',
        owner: 'neutral',
        rules: 'pvp',
        size: 6000,
        spawnPoint: { x: 0, y: 0, z: 0 },
        bounds: { minX: -3000, maxX: 3000, minZ: -3000, maxZ: 3000 },
        baseStation: null,
        portals: [
            {
                id: 'portal-4-4-to-1-1',
                position: { x: -900, y: 0, z: 0 },
                destinationSectorId: '1-1',
                destinationPosition: { x: 700, y: 0, z: 0 },
                teleportDuration: 3,
            },
            {
                id: 'portal-4-4-to-2-1',
                position: { x: 900, y: 0, z: 0 },
                destinationSectorId: '2-1',
                destinationPosition: { x: -700, y: 0, z: 0 },
                teleportDuration: 3,
            },
        ],
        spawns: {
            enabled: true,
            type: 'mixed',
            maxCount: 25,
            difficultyRange: [2, 5],
            respawnDelay: 3000,
        },
        loot: {
            enabled: true,
            maxBoxes: 20,
            spawnRate: 5,
            types: ['credits', 'uridium', 'ammo', 'cargo'],
        },
        environment: {
            skyboxType: 'pvp',
            ambientColor: 0x2a2a3a,
            fogDensity: 0,
            starDensity: 1.5,
            nebulaIntensity: 0,
            sunColor: 0xff8844,
            sunIntensity: 0.8,
            ambientLightColor: 0x442244,
            ambientLightIntensity: 0.3,
            starColors: {
                primary: 0xffccaa,
                secondary: 0xff6644,
                accent: 0xaa44ff,
            },
            nebulaColors: [0x6622aa, 0xaa2266, 0x442288, 0x882244],
        },
        assets: {
            hdriPath: '/assets/hdri/pvp_sector.hdr',
            skyboxFallbackColor: 0x150a1a,
            hdriSize: 100000,
            hdriRotationSpeed: 0,
            hdriInitialRotation: Math.PI / 2,
            portalModel: null,
            baseStationModel: null,
            asteroidField: false,
            nebulaCloud: false,
            spaceDust: false,
        },
        flags: {
            allowPvP: true,
            allowPvE: true,
            allowTrading: false,
            respawnOnDeath: false,
            radiationDamage: true,
        },
    },

    // ============================================
    // MARS BASE (2-1) - 1 Portal to 4-4
    // ============================================
    '2-1': {
        id: '2-1',
        name: 'Mars Base',
        description: 'Primary Mars Dominion starbase. Safe zone for Mars pilots.',
        owner: 'mars',
        rules: 'safe_zone',
        size: 4000,
        spawnPoint: { x: 0, y: 0, z: 100 },
        bounds: { minX: -2000, maxX: 2000, minZ: -2000, maxZ: 2000 },
        baseStation: {
            position: { x: 0, y: 0, z: 0 },
            safeZoneRadius: 400,
            team: 'mars',
            healRate: 50,
            shieldRegenRate: 30,
        },
        portals: [
            {
                id: 'portal-2-1-to-4-4',
                position: { x: -800, y: 0, z: 0 },
                destinationSectorId: '4-4',
                destinationPosition: { x: 800, y: 0, z: 0 },
                teleportDuration: 3,
            },
        ],
        spawns: {
            enabled: false,
            type: 'alien',
            maxCount: 0,
            difficultyRange: [1, 1],
            respawnDelay: 0,
        },
        loot: {
            enabled: false,
            maxBoxes: 0,
            spawnRate: 0,
            types: [],
        },
        environment: {
            skyboxType: 'mars',
            ambientColor: 0x4a1a1a,
            fogDensity: 0,
            starDensity: 0.8,
            nebulaIntensity: 0,
            sunColor: 0xff6644,
            sunIntensity: 1.0,
            ambientLightColor: 0x663322,
            ambientLightIntensity: 0.35,
            starColors: {
                primary: 0xffddcc,
                secondary: 0xff8866,
                accent: 0xffaa88,
            },
            nebulaColors: [0xaa4422, 0x882211, 0xcc6633],
        },
        assets: {
            hdriPath: '/assets/hdri/mars_sector.hdr',
            skyboxFallbackColor: 0x1a0a08,
            hdriSize: 100000,
            hdriRotationSpeed: 0,
            hdriInitialRotation: Math.PI,
            portalModel: null,
            baseStationModel: null,
            asteroidField: false,
            nebulaCloud: false,
            spaceDust: false,
        },
        flags: {
            allowPvP: false,
            allowPvE: false,
            allowTrading: true,
            respawnOnDeath: true,
            radiationDamage: false,
        },
    },
};

// ================================================
// HELPER FUNCTIONS
// ================================================

export function getSectorConfig(sectorId: string): SectorConfig | undefined {
    return SECTOR_REGISTRY[sectorId];
}

export function getSectorsByOwner(owner: SectorOwner): SectorConfig[] {
    return Object.values(SECTOR_REGISTRY).filter(s => s.owner === owner);
}

export function getSectorsByRules(rules: SectorRules): SectorConfig[] {
    return Object.values(SECTOR_REGISTRY).filter(s => s.rules === rules);
}

export function sectorAllowsPvP(sectorId: string): boolean {
    const config = getSectorConfig(sectorId);
    return config?.flags.allowPvP ?? false;
}

export function isPlayerInFriendlySector(sectorId: string, team: TeamType): boolean {
    const config = getSectorConfig(sectorId);
    if (!config) return false;
    if (config.owner === 'neutral') return false;
    return config.owner === team;
}

export function getAllSectorIds(): string[] {
    return Object.keys(SECTOR_REGISTRY);
}
