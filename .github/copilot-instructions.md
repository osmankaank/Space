# Orbital Command — Workspace Instructions

> **This document is the single source of truth for the project.**
> Every AI agent, contributor, and future developer should read this before touching the codebase.

---

## 1. Project Identity

| Field | Value |
|-------|-------|
| **Name** | Orbital Command |
| **Genre** | Web-based Real-Time Tactical Space Shooter |
| **Concept** | Multiplayer hybrid of **DarkOrbit** (isometric flight, lock-on combat, config switching) and **Squad/Battlefield** (team-based objective warfare) |
| **Status** | Active Development — Single-player functional, multiplayer WebSocket relay with client-authoritative simulation |
| **Stats** | All ships set to 100 HP (dev mode balance) |

### Core Game Loop

- **Session:** 20–30 minute matches.
- **Teams:** Earth (Blue) vs. Mars (Red).
- **Victory:** Reduce enemy Tickets to 0 by destroying ships and damaging strategic Outposts.
- **Map:** Sector-based system with portals connecting zones.

| Sector | ID | Owner | Rules | Role |
|--------|-----|-------|-------|------|
| Earth Base | `1-1` | `earth` | `safe_zone` | Earth spawn, healing, portal to PvP |
| Battle Zone Alpha | `4-4` | `neutral` | `pvp` | Central combat arena, lobby bg, connects bases |
| Mars Base | `2-1` | `mars` | `safe_zone` | Mars spawn, healing, portal to PvP |

---

## 2. Technology Stack
| Layer | Tech | Notes |
|-------|------|-------|
| **Lang** | TypeScript ^5.3 | Strict mode. |
| **3D** | Three.js ^0.160 | WebGL, ACESFilmic. |
| **Net** | WebSocket (`ws`) | **Client-Authoritative.** Server is a relay + room manager. |
| **Data** | JSON/Constants | No database. In-memory state. |

## 3. Project Structure (Map)
```
Space/
├── public/assets/           # Models (.glb) & HDRIs
├── server/src/              # WebSocket Server
│   ├── OrbitalServer.ts
│   └── index.ts
├── src/
│   ├── config/
│   │   └── SectorConfig.ts
│   ├── constants/           # Game Balance & Configs
│   │   ├── index.ts
│   │   ├── models.ts
│   │   └── ships.ts
│   ├── core/                # Core Engines
│   │   ├── EntityManager.ts
│   │   ├── EventBus.ts
│   │   ├── GameEventManager.ts
│   │   ├── GameState.ts
│   │   └── InputManager.ts
│   ├── entities/            # Game Objects
│   │   ├── AIShip.ts
│   │   ├── BotShip.ts
│   │   └── Player.ts
│   ├── networking/          # Client Netcode
│   │   ├── GameStateSync.ts
│   │   ├── NetworkClient.ts
│   │   ├── NetworkProtocol.ts
│   │   └── index.ts
│   ├── rendering/           # THREE.js Visuals
│   │   ├── EffectsManager.ts
│   │   ├── ModelLibrary.ts
│   │   ├── ProjectileRenderer.ts
│   │   ├── SceneManager.ts
│   │   ├── ShipFactory.ts
│   │   └── SpaceEnvironment.ts
│   ├── systems/             # Logic Systems (Singletons)
│   │   ├── BotSpawner.ts
│   │   ├── CombatSystem.ts
│   │   ├── ConfigurationSystem.ts
│   │   ├── DamageNumberSystem.ts
│   │   ├── DeathSystem.ts
│   │   ├── EnemyHPBar.ts
│   │   ├── LobbySystem.ts
│   │   ├── LootSystem.ts
│   │   ├── MobSpawner.ts
│   │   ├── MovementSystem.ts
│   │   ├── RadiationSystem.ts
│   │   ├── TargetingSystem.ts
│   │   └── TicketManager.ts
│   ├── ui/                  # User Interface
│   │   ├── hud/             # Modular In-Game HUD
│   │   │   └── ...          # (components/, core/, styles/)
│   │   ├── screens/         # Menus & Lobbies
│   │   │   ├── LoadingScreen.ts
│   │   │   ├── LobbyBrowserScreen.ts
│   │   │   ├── MainMenuScreen.ts
│   │   │   ├── DeathScreen.ts
│   │   │   ├── RoomScreen.ts
│   │   │   ├── ScoreboardScreen.ts
│   │   │   ├── ScreenManager.ts
│   │   │   └── index.ts
│   │   ├── HUD.ts           # Legacy/Container
│   │   └── StarMap.ts
│   ├── world/               # Map Management
│   │   ├── SectorEnvironment.ts
│   │   ├── SectorInstance.ts
│   │   ├── SectorManager.ts
│   │   └── index.ts
│   ├── types/
│   ├── utils/
│   └── main.ts              # Entry Point
├── index.html
├── package.json
└── vite.config.ts
```

## 4. Architecture Rules (CRITICAL)

### 4.1 Design Patterns
- **Singletons:** Logic lives in singletons (`CombatSystem`, `LootSystem`). State lives in `Entity` objects.
- **Event-Driven:** Systems **NEVER** call each other directly.
  - *Wrong:* `combatSystem.applyDamage()`
  - *Right:* `EventBus.emit(GameEvents.PLAYER_DAMAGE, ...)`
- **ECS-Lite:** Entities are **Plain Objects** (Interfaces) with inline data.
  - Do not use heavy classes for entities. Use `EntityManager` for queries.

### 4.2 Sector Persistence
- **Persistent Sectors:** All sectors are loaded once at startup via `sectorManager.loadAllSectors()` and **never unloaded** during gameplay.
- **Visibility Toggle:** Only the active sector's container is visible; others are hidden but remain in the scene graph.
- **Environment Switching:** `SectorEnvironment.attach()`/`detach()` swaps HDRI, lighting. No disposal.
- **Continuous Simulation:** All sectors run `update()` every frame (portal animations, safe-zone pulses) regardless of which sector the player is in.
- **Transition:** Portals trigger `sector:requestChange`. No sector unloading occurs.

### 4.3 Multiplayer Architecture
- **Client-Authoritative:** The client calculates its own position/hits.
- **Relay:** The server broadcasts generic "Action" packets to other clients.
- **Interpolation:** `GameStateSync` handles smoothing remote entities.

### 4.4 Death Cycle (Death → Respawn)
- **Owner:** `DeathSystem` singleton is the single source of truth for death/respawn state.
- **Flow:** `CombatSystem` (HP ≤ 0 → `ENTITY_DESTROYED`) → `DeathSystem.onEntityDestroyed()` → freeze player (hide mesh, deactivate) → show `DeathScreen` (5 s timer) → respawn at team base → emit `PLAYER_RESPAWN`.
- **Guards:** `deathSystem.isDead` checked by `CombatSystem.update()`, `GameEventManager` (move/click), `Player.update()`. `MovementSystem` uses `!isActive` guard.
- **Entity Safety:** `EntityManager.cleanup()` skips player entities (`type !== 'player'`) so dead players are never garbage-collected.
- **UI:** `DeathScreen` (vignette overlay, killer name, countdown bar) managed via `ScreenManager`.

## 5. Coding Standards & Safety
- **Imports:** Alias `@/` = `src/`. Use `import type` for interfaces.
- **Files:** PascalCase (`CombatSystem.ts`). One class per file.
- **No Globals:** No global `window.game` or mutable global vars. Use Singletons.

### ⛔ What NOT To Do
- **Do not** attach event listeners in `main.ts`. Use `GameEventManager`.
- **Do not** create geometries/materials inside update loops. Reuse or Pool them.
- **Do not** store unused or unnecessary files in the repo. Keep it clean.

## 6. Glossary (Domain Terms)
- **Configuration (Config):** A ship loadout mode (Speed vs Shield). **NOT** system settings.
- **Uridium:** Premium currency.
- **Portal:** Jump gate between sectors (Requires 'J' key).
- **Ticket:** Team life resource.

---
*Last updated: 2026-02-08*
