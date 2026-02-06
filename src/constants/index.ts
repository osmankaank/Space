// ================================================
// Game Constants
// ================================================

import type { AmmoType, RocketType, ConfigurationPreset } from '../types';

// World Constants
export const WORLD_SIZE = 10000;
export const SECTOR_SIZE = 2000;
export const SPAWN_DISTANCE = 500;

// Game Balance
export const MAX_TICKETS = 1000;
export const MATCH_DURATION = 20 * 60; // 20 minutes in seconds
export const TICKET_DRAIN_RATE = 1; // per second per station
export const KILL_TICKET_COST = 5;

// Ship Stats
export const BASE_HEALTH = 100;
export const BASE_SHIELD = 100;
export const BASE_SPEED = 150;
export const BASE_DAMAGE = 10;
export const BASE_TURN_RATE = 3;

// Combat
export const LASER_SPEED = 800;
export const LASER_RANGE = 500;
export const LASER_COOLDOWN = 0.15; // seconds
export const ROCKET_SPEED = 400;
export const ROCKET_COOLDOWN = 5; // seconds

// Progression
export const BASE_XP_REQUIREMENT = 100;
export const XP_MULTIPLIER = 1.5;
export const MAX_LEVEL = 20;

// Default Ammo Types
export const DEFAULT_AMMO: AmmoType[] = [
    { id: 1, name: 'x1 Laser', multiplier: 1, count: Infinity, isInfinite: true },
    { id: 2, name: 'x2 Laser', multiplier: 2, count: 500, isInfinite: false },
    { id: 3, name: 'x3 Laser', multiplier: 3, count: 200, isInfinite: false },
    { id: 4, name: 'x4 Burst', multiplier: 4, count: 100, isInfinite: false },
];

// Default Rockets
export const DEFAULT_ROCKETS: RocketType[] = [
    { id: 1, name: 'Standard Rocket', damage: 100, cooldown: 5, count: 10 },
    { id: 2, name: 'Heavy Torpedo', damage: 250, cooldown: 10, count: 5 },
];

// Configuration Presets
export const DEFAULT_CONFIGURATIONS: ConfigurationPreset[] = [
    {
        id: 1,
        name: 'Assault',
        config: {
            speed: BASE_SPEED * 0.9,
            shieldStrength: BASE_SHIELD * 1.2,
            damage: BASE_DAMAGE * 1.3,
            turnRate: BASE_TURN_RATE * 0.9,
        },
    },
    {
        id: 2,
        name: 'Speed',
        config: {
            speed: BASE_SPEED * 1.4,
            shieldStrength: BASE_SHIELD * 0.8,
            damage: BASE_DAMAGE * 0.9,
            turnRate: BASE_TURN_RATE * 1.3,
        },
    },
];

// Team Color Definition
export interface TeamColorSet {
    primary: number;
    secondary: number;
    accent: number;
    glow: number;
    dark: number;
}

// Colors - typed for proper indexing
export const TEAM_COLORS: Record<'earth' | 'mars', TeamColorSet> = {
    earth: {
        primary: 0x3498db,
        secondary: 0x2980b9,
        accent: 0x5dade2,
        glow: 0x3498db,
        dark: 0x1a5276,
    },
    mars: {
        primary: 0xe74c3c,
        secondary: 0xc0392b,
        accent: 0xec7063,
        glow: 0xe74c3c,
        dark: 0x922b21,
    },
};

// AI Settings
export const AI_SETTINGS = {
    patrol: {
        detectionRange: 400,
        attackRange: 300,
        retreatHealth: 0.2,
        accuracy: 0.6,
    },
    aggressive: {
        detectionRange: 600,
        attackRange: 400,
        retreatHealth: 0.1,
        accuracy: 0.8,
    },
    defensive: {
        detectionRange: 300,
        attackRange: 250,
        retreatHealth: 0.4,
        accuracy: 0.7,
    },
};

// Rendering
export const MAX_STARS = 5000;
export const MAX_PROJECTILES = 500;
export const MAX_PARTICLES = 1000;
export const CAMERA_HEIGHT = 800;
export const CAMERA_ANGLE = 45;
