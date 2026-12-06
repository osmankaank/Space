// ================================================
// Network Protocol - Shared Message Types
// Client-Authoritative Relay System
// ================================================

// ---- Relay Broadcast Types (Client → Server → Other Clients) ----

export interface PlayerStateBroadcast {
    position: { x: number; y: number; z: number };
    rotation: number;
    health: number;
    maxHealth: number;
    shield: number;
    maxShield: number;
    speed: number;
    team: 'earth' | 'mars' | 'neutral';
    shipType: string;
    sectorId: string;
    isMoving: boolean;
    isFiring: boolean;
    isActive: boolean;
    currentConfig: number;
    name: string;
    kills: number;
    deaths: number;
    credits: number;
}

export interface CombatHitBroadcast {
    targetClientId: string;
    damage: number;
    shieldDamage: number;
    projectileTeam: 'earth' | 'mars' | 'neutral';
    projectileVariant: number;
    hitPosition: { x: number; y: number; z: number };
}

export interface MobStateBroadcast {
    id: string;
    position: { x: number; y: number; z: number };
    rotation: number;
    health: number;
    maxHealth: number;
    shield: number;
    maxShield: number;
    difficulty: number;
    aiType: string;
    shipType?: string; // Added to support Faction War bots
    sectorId: string;
    team: 'earth' | 'mars' | 'neutral';
}

export interface LootStateBroadcast {
    id: string;
    position: { x: number; y: number; z: number };
    credits: number;
    uridium: number;
    sectorId: string;
    isBeingCollected: boolean;
}

export interface MatchStateBroadcast {
    isActive: boolean;
    matchTime: number;
    maxMatchTime: number;
    earthTickets: number;
    marsTickets: number;
    maxTickets: number;
}

export interface KillEventBroadcast {
    killerName: string;
    victimName: string;
    killerTeam: 'earth' | 'mars' | 'neutral';
    victimTeam: 'earth' | 'mars' | 'neutral';
    victimClientId: string;
}

export interface MobDamageBroadcast {
    mobId: string;
    damage: number;
    attackerName: string;
    projectileTeam: 'earth' | 'mars' | 'neutral';
    projectileVariant: number;
    hitPosition: { x: number; y: number; z: number };
}

export interface LootCollectBroadcast {
    lootId: string;
    collectorClientId: string;
}

export interface LootCollectedBroadcast {
    lootId: string;
    collectorClientId: string;
    credits: number;
    uridium: number;
}

export interface EffectBroadcast {
    effectType: 'explosion' | 'hit_spark';
    position: { x: number; y: number; z: number };
    scale?: number;
    team?: 'earth' | 'mars' | 'neutral';
}

export interface PlayerDeathBroadcast {
    position: { x: number; y: number; z: number };
    team: 'earth' | 'mars' | 'neutral';
    killerClientId: string;
    killerName: string;
}

export interface PlayerRespawnBroadcast {
    position: { x: number; y: number; z: number };
    sectorId: string;
}

export interface ProjectileSpawnBroadcast {
    ownerId: string;
    team: 'earth' | 'mars' | 'neutral';
    type: 'projectile' | 'rocket';
    variant: number;
    position: { x: number; y: number; z: number };
    direction: { x: number; y: number; z: number };
    speed: number;
    damage: number; // For visuals only if needed
}

export interface MatchEndBroadcast {
    matchResult: MatchResult;
}

export type RelayPayload =
    | { sub: 'PLAYER_STATE'; state: PlayerStateBroadcast }
    | { sub: 'COMBAT_HIT'; data: CombatHitBroadcast }
    | { sub: 'PROJECTILE_SPAWN'; data: ProjectileSpawnBroadcast } // Added
    | { sub: 'MOB_STATES'; mobs: MobStateBroadcast[] }
    | { sub: 'MOB_DAMAGE'; data: MobDamageBroadcast }
    | { sub: 'LOOT_STATES'; loots: LootStateBroadcast[] }
    | { sub: 'LOOT_COLLECT'; data: LootCollectBroadcast }
    | { sub: 'LOOT_COLLECTED'; data: LootCollectedBroadcast }
    | { sub: 'MATCH_STATE'; data: MatchStateBroadcast }
    | { sub: 'KILL_EVENT'; data: KillEventBroadcast }
    | { sub: 'EFFECT'; data: EffectBroadcast }
    | { sub: 'PLAYER_DEATH'; data: PlayerDeathBroadcast }
    | { sub: 'PLAYER_RESPAWN'; data: PlayerRespawnBroadcast }
    | { sub: 'MATCH_END'; data: MatchEndBroadcast };

// ---- Client → Server Messages ----

export type ClientMessage =
    | { type: 'SET_NAME'; payload: { name: string } }
    | { type: 'CREATE_ROOM'; payload: { maxPlayers?: number } }
    | { type: 'JOIN_ROOM'; payload: { roomCode: string } }
    | { type: 'LEAVE_ROOM' }
    | { type: 'LIST_ROOMS' }
    | { type: 'SWITCH_TEAM'; payload: { team: 'earth' | 'mars' } }
    | { type: 'SELECT_SHIP'; payload: { shipType: string } }
    | { type: 'TOGGLE_READY' }
    | { type: 'START_GAME' }
    | { type: 'CHAT_MESSAGE'; payload: { message: string } }
    | { type: 'KICK_PLAYER'; payload: { playerId: string } }
    | { type: 'GAME_RELAY'; payload: RelayPayload };

// ---- Server → Client Messages ----

export type ServerMessage =
    | { type: 'CONNECTED'; payload: { playerId: string } }
    | { type: 'ROOM_CREATED'; payload: { room: RoomState } }
    | { type: 'ROOM_JOINED'; payload: { room: RoomState; playerId: string } }
    | { type: 'ROOM_LEFT' }
    | { type: 'ROOM_LIST'; payload: { rooms: RoomListItem[] } }
    | { type: 'ROOM_UPDATE'; payload: { room: RoomState } }
    | { type: 'GAME_COUNTDOWN'; payload: { seconds: number } }
    | { type: 'GAME_START'; payload: { matchConfig: MatchConfig } }
    | { type: 'GAME_RELAY_BROADCAST'; payload: { from: string; relay: RelayPayload } }
    | { type: 'CHAT_BROADCAST'; payload: ChatEntry }
    | { type: 'PLAYER_KICKED'; payload: { reason: string } }
    | { type: 'ERROR'; payload: { code: string; message: string } };

// ---- Shared Data Structures ----

export interface RoomState {
    code: string;
    hostId: string;
    players: RoomPlayer[];
    maxPlayers: number;
    status: 'waiting' | 'countdown' | 'in_game';
    mapId: string;
}

export interface RoomPlayer {
    id: string;
    name: string;
    team: 'earth' | 'mars';
    shipType: string;
    isHost: boolean;
    isReady: boolean;
}

export interface RoomListItem {
    code: string;
    hostName: string;
    playerCount: number;
    maxPlayers: number;
    status: 'waiting' | 'countdown' | 'in_game';
}

export interface ChatEntry {
    playerId: string;
    playerName: string;
    message: string;
    timestamp: number;
}

export interface MatchConfig {
    sectorId: string;
    teams: {
        earth: RoomPlayer[];
        mars: RoomPlayer[];
    };
    maxTickets: number;
    matchDuration: number;
}

// ---- Post-Match Data ----

export interface PlayerScore {
    playerId: string;
    playerName: string;
    team: 'earth' | 'mars';
    shipType: string;
    kills: number;
    deaths: number;
    damageDealt: number;
    damageReceived: number;
    healing: number;
    score: number;
}

export interface MatchResult {
    winner: 'earth' | 'mars' | 'draw';
    earthTickets: number;
    marsTickets: number;
    duration: number;
    players: PlayerScore[];
}
