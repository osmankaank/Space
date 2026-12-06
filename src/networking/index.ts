// ================================================
// Networking - Barrel Exports
// ================================================

export { networkClient } from './NetworkClient';
export type { ConnectionStatus } from './NetworkClient';
export { GameStateSync } from './GameStateSync';
export type {
    ClientMessage,
    ServerMessage,
    RoomState,
    RoomPlayer,
    RoomListItem,
    ChatEntry,
    MatchConfig,
    PlayerScore,
    MatchResult,
    RelayPayload,
    PlayerStateBroadcast,
    CombatHitBroadcast,
    MobStateBroadcast,
    LootStateBroadcast,
    MatchStateBroadcast,
    KillEventBroadcast,
    MobDamageBroadcast,
    LootCollectBroadcast,
    LootCollectedBroadcast,
    EffectBroadcast,
    PlayerDeathBroadcast,
    PlayerRespawnBroadcast,
    MatchEndBroadcast,
} from './NetworkProtocol';
