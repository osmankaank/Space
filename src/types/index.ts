// ================================================
// Types & Interfaces
// ================================================

export interface Vector2D {
    x: number;
    y: number;
}

export interface Vector3D {
    x: number;
    y: number;
    z: number;
}

// Team Types
export type TeamType = 'earth' | 'mars';

// Ship Configuration
export interface ShipConfig {
    speed: number;
    shieldStrength: number;
    damage: number;
    turnRate: number;
}

// Player Configuration Preset
export interface ConfigurationPreset {
    id: number;
    name: string;
    config: ShipConfig;
}

// Ammo Types
export interface AmmoType {
    id: number;
    name: string;
    multiplier: number;
    count: number;
    isInfinite: boolean;
}

// Rocket Types
export interface RocketType {
    id: number;
    name: string;
    damage: number;
    cooldown: number;
    count: number;
}

// Entity Base
export interface Entity {
    id: string;
    type: EntityType;
    position: Vector3D;
    rotation: number;
    isActive: boolean;
}

export type EntityType =
    | 'player'
    | 'enemy_ship'
    | 'ai_alien'
    | 'projectile'
    | 'rocket'
    | 'space_station'
    | 'warp_beacon'
    | 'asteroid'
    | 'pickup';

// Ship Entity
export interface ShipEntity extends Entity {
    team: TeamType;
    health: number;
    maxHealth: number;
    shield: number;
    maxShield: number;
    speed: number;
    currentConfig: number;
    targetPosition: Vector3D | null;
    lockedTarget: string | null;
    isMoving: boolean;
    isFiring: boolean;
}

// Player Entity
export interface PlayerEntity extends ShipEntity {
    name: string; // [NEW] Display name
    credits: number;
    uridium: number; // [NEW]
    experience: number;
    level: number;
    shipType: string; // [NEW]
    ammo: AmmoType[];
    rockets: RocketType[];
    selectedAmmo: number;
    configurations: ConfigurationPreset[];
}

// AI Entity
export interface AIEntity extends ShipEntity {
    aiType: 'patrol' | 'aggressive' | 'defensive';
    difficultyLevel: number;
    rewardCredits: number;
    rewardExperience: number;
}

// Projectile Entity
export interface ProjectileEntity extends Entity {
    ownerId: string;
    team: TeamType;
    variant: number; // 1=x1, 2=x2, 3=x3, 4=x4
    damage: number;
    speed: number;
    direction: Vector3D;
    lifetime: number;
    maxLifetime: number;
}

// Space Station Entity
export interface SpaceStationEntity extends Entity {
    controllingTeam: TeamType | null;
    captureProgress: number;
    capturingTeam: TeamType | null;
    ticketDrain: number;
}

// Warp Beacon Entity
export interface WarpBeaconEntity extends Entity {
    team: TeamType;
    ownerId: string;
    isActive: boolean;
    cooldown: number;
}

// Game State
export interface MatchState {
    isActive: boolean;
    isPaused: boolean;
    matchTime: number;
    maxMatchTime: number;
    earthTickets: number;
    marsTickets: number;
    maxTickets: number;
    winner: TeamType | null;
}



// Input State
export interface InputState {
    mousePosition: Vector2D;
    isMouseDown: boolean;
    isRightMouseDown: boolean;
    clickPosition: Vector3D | null;
    keys: Set<string>;
    lastClickTime: number;
}

// Camera State
export interface CameraState {
    position: Vector3D;
    zoom: number;
    rotation: number;
}



// Event Types
export type GameEventType =
    | 'ship_destroyed'
    | 'station_captured'
    | 'beacon_placed'
    | 'level_up'
    | 'match_start'
    | 'match_end'
    | 'config_changed'
    | 'damage_occurred';

export interface GameEvent {
    type: GameEventType;
    timestamp: number;
    data: Record<string, unknown>;
}

// Collision Layer
export type CollisionLayer =
    | 'player'
    | 'enemy'
    | 'projectile_friendly'
    | 'projectile_enemy'
    | 'environment'
    | 'pickup';
