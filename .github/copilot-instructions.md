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

| Layer | Technology | Version | Notes |
|-------|-----------|---------|-------|
| **Language** | TypeScript | ^5.3 | Strict mode enabled |
| **Rendering** | Three.js | ^0.160 | 3D WebGL renderer |
| **Build** | Vite | ^5.0 | Dev server on port 3000 |
| **Architecture** | Modular Sector Instance system | — | No global spaghetti state |
| **Multiplayer** | WebSocket (ws) | ^8.16 | Server in `server/`, client in `src/networking/`. Client-authoritative: each client owns its player, host manages shared state (mobs, loot, tickets). Server is a pure relay + room manager |
| **Runtime** | Browser (ES2020+) | — | Server: Node.js |

### Commands

```bash
npm run dev      # Start dev server (localhost:3000)
npm run build    # TypeScript check + Vite production build
npm run preview  # Preview production build

# Server (from /server directory)
cd server && npm install
npm run dev      # Start WebSocket server (localhost:3001)
```

---

## 3. Project Structure

```
src/
├── main.ts                  # Entry point — Game class, init sequence, game loop
├── config/
│   └── SectorConfig.ts      # Data-driven sector definitions (SECTOR_REGISTRY)
├── constants/
│   ├── index.ts             # Game balance constants, team colors, AI settings
│   ├── models.ts            # MODEL_MANIFEST — GLB model path registry
│   └── ships.ts             # SHIP_TYPES — per-ship stats (HP, shield, speed, etc.)
├── core/
│   ├── EntityManager.ts     # Entity storage, spatial queries, lifecycle
│   ├── EventBus.ts          # Pub/sub event system (GameEvents constants)
│   ├── GameEventManager.ts  # Centralized event handler wiring
│   ├── GameState.ts         # Match state (tickets, timer, active/paused)
│   └── InputManager.ts      # Mouse/keyboard input, raycasting to world coords
├── entities/
│   ├── AIShip.ts            # PvE alien NPC with patrol/aggressive/defensive AI
│   ├── BotShip.ts           # Faction war bot with FSM (patrol → acquire → dogfight → retreat)
│   └── Player.ts            # Player ship, stats, engine trail, tilt effects
├── rendering/
│   ├── EffectsManager.ts    # Trails, explosions, loot collection, target ring VFX
│   ├── ModelLibrary.ts      # GLB loader with caching and async fallback pattern
│   ├── ProjectileRenderer.ts # InstancedMesh pools for lasers (500) and rockets (100)
│   ├── SceneManager.ts      # Three.js scene, camera, renderer, post-processing, zoom
│   ├── ShipFactory.ts       # Ship mesh creation with procedural fallbacks + GLB loading
│   └── SpaceEnvironment.ts  # Global starfield (3-layer parallax), sector grid, ambient particles
├── systems/
│   ├── BotSpawner.ts        # Faction war bot lifecycle (spawn, respawn, cleanup)
│   ├── CombatSystem.ts      # Weapon firing, projectile updates, damage calculation
│   ├── ConfigurationSystem.ts # DarkOrbit-style config preset swapping (Assault/Speed)
│   ├── DamageNumberSystem.ts # Floating damage text (HTML overlay, 3D→2D projection)
│   ├── EnemyHPBar.ts        # 3D billboard HP bars above enemies
│   ├── LobbySystem.ts       # Pre-match lobby (team/ship selection, lobby codes)
│   ├── LootSystem.ts        # Cargo box drops, timed collection, reward distribution
│   ├── MobSpawner.ts        # PvE alien spawning around player
│   ├── MovementSystem.ts    # Ship movement + rotation updates
│   ├── RadiationSystem.ts   # Map boundary enforcement (2500u safe zone, 2000 DPS)
│   ├── TargetingSystem.ts   # Click-to-lock targeting within LASER_RANGE
│   └── TicketManager.ts     # Faction war score tracking (kills/base damage → ticket drain)
├── types/
│   └── index.ts             # All TypeScript interfaces and type definitions
├── ui/
│   ├── HUD.ts               # Legacy/aux UI: loading screen, minimap, notifications, match end modal
│   ├── MainMenu.ts          # Legacy adapter — redirects to new ScreenManager
│   ├── StarMap.ts           # Galaxy map overlay for sector navigation
│   └── screens/             # New screen-based UI system
│       ├── ScreenManager.ts     # Screen lifecycle (show/hide/switchTo)
│       ├── MainMenuScreen.ts    # Main menu (Create Room, Browse, Join by Code)
│       ├── LobbyBrowserScreen.ts # Room browser with auto-refresh
│       ├── RoomScreen.ts        # Room lobby (teams, ship select, chat, ready/start)
│       ├── LoadingScreen.ts     # Mission briefing + loading transition
│       ├── ScoreboardScreen.ts  # Post-match results and stats
│       └── index.ts             # Barrel exports
├── networking/              # Multiplayer client layer
│   ├── NetworkProtocol.ts   # Shared message types — relay broadcasts (Client↔Server)
│   ├── NetworkClient.ts     # WebSocket client singleton with reconnection
│   ├── GameStateSync.ts     # Client-authoritative sync: relay broadcasts, interpolation, host shared state
│   └── index.ts             # Barrel exports
├── utils/
│   └── index.ts             # Utility functions (generateId, clamp, distance, format, etc.)
├── world/
│   ├── index.ts             # Barrel exports for sector system
│   ├── SectorEnvironment.ts # Per-sector HDRI skydome, lighting, visual isolation
│   ├── SectorInstance.ts    # Self-contained sector: portals, base, safe zones, entities
│   └── SectorManager.ts    # Sector lifecycle singleton (load, activate, transition, cleanup)
└── styles/
    ├── main.css             # Core game styles, HUD, menus, animations
    ├── screens.css          # All multiplayer screen styles (menu, lobby, room, loading, scoreboard)
    └── starmap.css          # Star map overlay styles

server/                      # WebSocket relay server (Node.js) — pure relay + room manager
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts             # Server entry point
    └── OrbitalServer.ts     # Room management, chat, relay broadcasting, game start logic

public/
└── assets/
    ├── hdri/                # HDRI environment maps per sector
    └── models/              # GLB 3D models (ships, portal, base, bonus_box)
```

---

## 4. Architecture Patterns

### 4.1 Singleton Services

Most systems use module-level singleton instantiation:

```typescript
// Pattern used by ~16 modules
class CombatSystem { /* ... */ }
export const combatSystem = new CombatSystem();
```

Some use the static `getInstance()` pattern: `ModelLibrary`, `ShipFactory`, `TicketManager`.

**Non-singleton** classes (instantiated in `main.ts`): `SpaceEnvironment`, `ProjectileRenderer`, `EffectsManager`, `MobSpawner`, `LootSystem`, `EnemyHPBarManager`, `BotSpawner`, `Player`.

### 4.2 Event-Driven Communication

All inter-system communication flows through the central `EventBus`. Systems **never call each other directly** for state changes — they emit events and subscribe to them.

```
Input → EventBus → GameEventManager → (routes to correct system)
```

The `GameEventManager` is the centralized event handler registry, replacing scattered listeners that used to live in `main.ts`.

**Key event categories** (defined in `GameEvents` object):

| Category | Example Events |
|----------|---------------|
| Input | `input:click`, `input:rightClick`, `input:keyDown`, `input:keyUp` |
| Player | `player:move`, `player:fire`, `player:targetLock`, `player:damage`, `player:death` |
| Combat | `combat:projectileSpawn`, `combat:projectileHit`, `combat:entityDestroyed` |
| Match | `match:start`, `match:end`, `match:ticketsUpdate` |
| Sector | `portal:enter`, `sector:requestChange`, `transition:complete`, `sector:activated` |
| Economy | `economy:creditsChange`, `loot:collected` |
| UI | `ui:notification`, `ui:killFeed`, `ui:updateHud` |
| Multiplayer | `mp:connected`, `mp:disconnected`, `mp:roomJoined`, `mp:gameStart` |
| Debug | `debug:spawn_bot` |

### 4.3 Sector Instance System

Each sector is fully self-contained:

```
SectorManager (singleton)
  └── SectorInstance (per sector)
       ├── THREE.Group (scene container)
       ├── SectorEnvironment (HDRI, lighting)
       ├── Portal meshes (connections to other sectors)
       ├── Base station + safe zone ring
       └── Local entity registry
```

**Only one sector is active at a time.** Transitions use portal proximity detection → cooldown → sector swap → spawn repositioning. Adjacent sectors can be preloaded.

### 4.4 Entity System

Lightweight ECS-inspired design. Entities are **typed interfaces** with all data inline (no separate component system):

```
Entity (base: id, type, position, rotation, isActive)
  ├── ShipEntity (team, health, shield, speed, targeting, movement)
  │    ├── PlayerEntity (credits, XP, level, ammo, rockets, configs)
  │    └── AIEntity (aiType, difficulty, rewards)
  └── ProjectileEntity (owner, team, damage, direction, lifetime)
```

`EntityManager` stores all entities with type-indexed lookups and spatial queries.

### 4.5 Rendering Architecture

```
SceneManager
  ├── Scene + Camera (2.5D isometric at 45°)
  ├── WebGLRenderer (ACESFilmic, SRGBColorSpace)
  ├── Post-Processing (Bloom → SMAA → Output)
  └── 7-light setup (ambient, hemisphere, directional ×4, point)

ModelLibrary (async GLB loading with Map cache)
  └── ShipFactory (procedural fallback → async GLB replacement)

ProjectileRenderer (InstancedMesh pools — 500 lasers, 100 rockets)
EffectsManager (trails, explosions, hit sparks, loot arcs)
SpaceEnvironment (global parallax starfield, grid, ambient particles)
```

---

## 5. Game Balance Reference

### Ship Stats

| Ship | HP | Shield | Speed | Lasers | Cost |
|------|-----|--------|-------|--------|------|
| Phoenix | 4,000 | 4,000 | 300 | 1 | Free (starter) |
| Fighter | 8,000 | 6,000 | 340 | 3 | 15,000 credits |
| Valkyrie | 16,000 | 10,000 | 360 | 6 | 40,000 credits |
| Titan | 256,000 | 200,000 | 300 | 15 | 80,000 uridium |
| Spectre | 180,000 | 100,000 | 380 | 10 | 30,000 uridium |

### Combat Constants

| Parameter | Value |
|-----------|-------|
| Laser speed | 800 u/s |
| Laser range | 500 u |
| Laser cooldown | 0.15s |
| Rocket speed | 400 u/s |
| Rocket cooldown | 5s |
| Standard rocket damage | 100 |
| Heavy torpedo damage | 250 |
| Shield regen (player/bot) | 2/s |

### Ammo Types

| Ammo | Multiplier | Rounds | Color |
|------|-----------|--------|-------|
| x1 Laser | 1× | ∞ | Green |
| x2 Laser | 2× | 500 | Blue |
| x3 Laser | 3× | 200 | Pink |
| x4 Burst | 4× | 100 | Orange |

### Configuration Presets

| Preset | Speed | Shield | Damage | Turn Rate |
|--------|-------|--------|--------|-----------|
| Assault | 0.9× | 1.2× | 1.3× | 0.9× |
| Speed | 1.4× | 0.8× | 0.9× | 1.3× |

---

## 6. Controls

| Input | Action |
|-------|--------|
| **Left Click** | Context-sensitive: Lock target → Collect loot → Move |
| **Hold Left Click** | Continuous move-to-cursor |
| **Ctrl+Click** | Force-move (bypasses targeting/loot) |
| **Right Click** | No action (reserved) |
| **Scroll Wheel** | Zoom in/out (50–350 units) |
| **Space** | Fire lasers at locked target |
| **1–4** | Select ammo type |
| **Q** | Fire standard rocket |
| **W** | Fire heavy torpedo |
| **C** | Swap configuration preset |
| **J** | Attempt portal jump |
| **M** | Toggle star map |

---

## 7. Development Rules

### Code Conventions

1. **One class per file**, PascalCase filenames (`CombatSystem.ts`, `SceneManager.ts`).
2. **Barrel exports** via `index.ts` in `types/`, `constants/`, `utils/`, `world/`.
3. **Type-only imports:** Always use `import type { ... }` for interfaces/types.
4. **Path alias:** `@/` maps to `src/` — configured in both `tsconfig.json` and `vite.config.ts`.
5. **Header comments:** Every file starts with a `// ====` banner block with module name.
6. **No circular dependencies.** Dependency flow: `types/constants → core → entities/systems/rendering → ui → main.ts`.

### Architecture Rules

1. **Never add global mutable state.** All state lives in singletons with clear ownership.
2. **Systems communicate only via EventBus.** No direct method calls between systems for state changes.
3. **Sectors are isolated.** Each `SectorInstance` owns its scene children. No cross-sector entity leaks.
4. **Rendering is separate from logic.** Game systems operate on `Entity` interfaces. Rendering reads positions from entities.
5. **New systems** should follow the singleton pattern with `init()`, `update(deltaTime)`, and `dispose()` lifecycle methods.
6. **New entities** should extend the `Entity` or `ShipEntity` interface and be registered with `EntityManager`.

### What NOT To Do

- **Do NOT** scatter event listeners in `main.ts` — add them to `GameEventManager`.
- **Do NOT** create global `THREE.js` objects outside `SceneManager` or `SectorInstance`.
- **Do NOT** import from `dist/` or reference build artifacts.
- **Do NOT** add unused exports — the codebase was recently cleaned of dead code.
- **Do NOT** modify game logic when asked for refactoring — behavior must be preserved.

---

## 8. Glossary

| Term | Meaning |
|------|---------|
| **Sector** | A self-contained game zone with its own environment, portals, and rules |
| **Portal** | A gateway mesh connecting two sectors; player presses `J` near it to transition |
| **Safe Zone** | Area near a team's base where PvP is disabled and health/shield regeneration applies |
| **Tickets** | Team score resource; reaches 0 = defeat |
| **Configuration** | DarkOrbit-style loadout preset that adjusts speed/damage/shield ratios |
| **Uridium** | Premium currency (alongside credits) |
| **Mob** | PvE alien NPC spawned by `MobSpawner` |
| **Bot** | Faction war AI pilot spawned by `BotSpawner` (uses player ship models) |
| **ScreenManager** | UI screen lifecycle manager — switches between Menu, Lobby, Room, Loading, Scoreboard |
| **NetworkClient** | WebSocket client singleton — manages server connection, room state, chat |
| **HDRI** | High Dynamic Range Image used as a skybox/environment map per sector |
| **InstancedMesh** | Three.js optimization for rendering many identical objects (projectiles) |
| **FSM** | Finite State Machine — used by `BotShip` AI (patrol → acquire → dogfight → retreat) |

---

## 9. Known Technical Debt

| Item | Location | Issue |
|------|----------|-------|
| InputManager `dispose()` | `core/InputManager.ts` | Uses `.bind(this)` in `removeEventListener` — handlers are never actually removed |
| Linear spatial queries | `core/EntityManager.ts` | `getEntitiesInRadius()` is O(n) — needs spatial partitioning for scale |
| Hardcoded safe zone size | `systems/RadiationSystem.ts` | Uses hardcoded `2500` instead of reading from `SectorConfig` |
| Single-player mock lobby | `systems/LobbySystem.ts` | Now a thin adapter over NetworkClient; full mock lobby removed |
| Asset paths | `constants/models.ts` | Some model paths reference files that may not exist in `/assets/models/` |
| Chunk size | Production build | Bundle is 781 KB — consider code-splitting with dynamic `import()` |
| No delta compression | `networking/` | Full relay broadcast every tick (20 Hz × N clients) — consider delta encoding |
| Deprecated server files | `server/src/game/` | `GameRoom.ts` and `ServerTypes.ts` are emptied stubs — can be deleted entirely |

---

*Last updated: 2025-06-18*
