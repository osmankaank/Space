// ================================================
// Sector Instance - Self-Contained Sector State
// ================================================
// Each sector is a persistent instance. Once loaded, it stays in memory
// for the game's lifetime. Only visibility and environment attachment toggle.

import * as THREE from 'three';
import type { Vector3D, TeamType, ShipEntity } from '../types';
import type { SectorConfig, PortalConfig, BaseStationConfig } from '@/config/SectorConfig';
import { SectorEnvironment } from './SectorEnvironment';
import { eventBus } from '../core/EventBus';
import { TEAM_COLORS } from '../constants';
import { modelLibrary } from '../rendering/ModelLibrary';
import { MODEL_MANIFEST } from '../constants/models';

/**
 * Runtime state for a portal
 */
interface PortalState {
    config: PortalConfig;
    mesh: THREE.Group;
    isActive: boolean;
}

/**
 * Runtime state for a base station
 */
interface BaseStationState {
    config: BaseStationConfig;
    mesh: THREE.Group;
    safeZoneIndicator: THREE.Mesh;
}

/**
 * Sector Instance - Persistent sector data
 * Each sector is loaded once and persists. Only visibility toggles.
 * - Environment (HDRI, starfield, nebula, lighting)
 * - Structures (portals, base stations)
 * - Entities (ships, NPCs, loot)
 * - Gameplay state
 */
export class SectorInstance {
    public readonly config: SectorConfig;
    public readonly id: string;
    
    // Three.js container - all sector objects go here
    private container: THREE.Group;
    
    // Sector-specific environment (COMPLETELY ISOLATED)
    private environment: SectorEnvironment;
    
    // Scene reference for environment attachment
    private scene: THREE.Scene | null = null;
    
    // Sector-specific state (isolated)
    private portals: Map<string, PortalState> = new Map();
    private baseStation: BaseStationState | null = null;
    
    // Entity tracking (sector-local only)
    private localEntities: Set<string> = new Set();
    
    // Sector-specific ship meshes (isolated from other sectors)
    private sectorShips: Map<string, THREE.Group> = new Map();
    
    // Lifecycle state
    private isLoaded: boolean = false;
    private isActive: boolean = false;

    constructor(config: SectorConfig) {
        this.config = config;
        this.id = config.id;
        this.container = new THREE.Group();
        this.container.name = `sector_${config.id}`;
        
        // Create sector-specific environment
        this.environment = new SectorEnvironment(config);
    }

    // ================================================
    // LIFECYCLE METHODS
    // ================================================

    /**
     * Load sector assets and create structures
     * Called when sector becomes potentially active
     */
    async load(scene: THREE.Scene): Promise<void> {
        if (this.isLoaded) return;

        console.log(`[SectorInstance] Loading sector ${this.id}: ${this.config.name}`);
        
        // Store scene reference
        this.scene = scene;

        // Load sector-specific environment (HDRI, starfield, nebula, lighting)
        await this.environment.load();

        // Add container to scene (initially hidden)
        this.container.visible = false;
        scene.add(this.container);

        // Create portals
        for (const portalConfig of this.config.portals) {
            await this.createPortal(portalConfig);
        }

        // Create base station if exists
        if (this.config.baseStation) {
            await this.createBaseStation(this.config.baseStation);
        }

        this.isLoaded = true;
        console.log(`[SectorInstance] Sector ${this.id} loaded successfully`);
    }

    /**
     * Activate sector - make it the current playable sector
     * This attaches the sector's environment to the scene
     */
    activate(): void {
        if (!this.isLoaded || !this.scene) {
            console.error(`[SectorInstance] Cannot activate unloaded sector ${this.id}`);
            return;
        }

        this.isActive = true;
        this.container.visible = true;
        
        // Attach this sector's environment (HDRI, lighting, starfield)
        this.environment.attach(this.scene);

        // Emit sector activation event
        eventBus.emit('sector:activated', {
            sectorId: this.id,
            config: this.config,
        });

        console.log(`[SectorInstance] Sector ${this.id} activated`);
    }

    /**
     * Deactivate sector - hide and detach environment
     * Container and all objects remain in memory.
     */
    deactivate(): void {
        this.isActive = false;
        this.container.visible = false;
        
        // Detach this sector's environment (HDRI, lights)
        if (this.scene) {
            this.environment.detach(this.scene);
        }

        eventBus.emit('sector:deactivated', {
            sectorId: this.id,
        });

        console.log(`[SectorInstance] Sector ${this.id} deactivated (persistent)`);
    }

    /**
     * Dispose sector — FULL cleanup, only for game shutdown.
     * Frees all GPU resources and removes from scene.
     */
    dispose(scene: THREE.Scene): void {
        console.log(`[SectorInstance] Disposing sector ${this.id}`);

        // Deactivate first if active
        if (this.isActive) {
            this.deactivate();
        }
        
        // Dispose sector environment (HDRI, starfield, nebula, lighting)
        this.environment.dispose();

        // Clear all entities
        this.clearAllEntities();
        
        // Dispose sector-specific ship meshes
        for (const [, ship] of this.sectorShips) {
            this.disposeObject(ship);
        }
        this.sectorShips.clear();

        // Dispose portals
        for (const [, portal] of this.portals) {
            this.disposeObject(portal.mesh);
        }
        this.portals.clear();

        // Dispose base station
        if (this.baseStation) {
            this.disposeObject(this.baseStation.mesh);
            this.disposeObject(this.baseStation.safeZoneIndicator);
            this.baseStation = null;
        }

        // Remove container from scene
        scene.remove(this.container);
        
        // Clear scene reference
        this.scene = null;

        this.isLoaded = false;
        this.isActive = false;
        
        console.log(`[SectorInstance] Sector ${this.id} disposed`);
    }

    // ================================================
    // STRUCTURE CREATION
    // ================================================

    /**
     * Create a portal structure
     */
    private async createPortal(config: PortalConfig): Promise<void> {
        const mesh = modelLibrary.createModelContainer(
            MODEL_MANIFEST.structures.portal,
            () => this.createProceduralPortal()
        );

        mesh.position.set(config.position.x, 0, config.position.z);
        mesh.userData = { portalConfig: config };

        this.container.add(mesh);

        this.portals.set(config.id, {
            config,
            mesh,
            isActive: true,
        });
    }

    /**
     * Create procedural portal mesh
     */
    private createProceduralPortal(): THREE.Group {
        const group = new THREE.Group();

        // Determine portal color based on destination
        const destSector = this.config.portals.find((p: PortalConfig) => p.id === 'current')?.destinationSectorId;
        let portalColor = 0x00ffff; // Default cyan

        // Main ring
        const torusGeom = new THREE.TorusGeometry(40, 5, 16, 32);
        const torusMaterial = new THREE.MeshStandardMaterial({
            color: 0x0088ff,
            emissive: 0x0044ff,
            emissiveIntensity: 0.8,
            metalness: 0.8,
            roughness: 0.2,
        });
        const torus = new THREE.Mesh(torusGeom, torusMaterial);
        torus.rotation.x = Math.PI / 2;
        torus.position.y = 30;
        group.add(torus);

        // Inner portal effect
        const portalGeom = new THREE.CircleGeometry(35, 32);
        const portalMaterial = new THREE.MeshBasicMaterial({
            color: portalColor,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide,
        });
        const portalDisc = new THREE.Mesh(portalGeom, portalMaterial);
        portalDisc.rotation.x = Math.PI / 2;
        portalDisc.position.y = 30;
        portalDisc.name = 'portal_disc';
        group.add(portalDisc);

        // Support pillars
        const pillarGeom = new THREE.CylinderGeometry(3, 4, 60, 8);
        const pillarMaterial = new THREE.MeshStandardMaterial({
            color: 0x444466,
            metalness: 0.7,
            roughness: 0.3,
        });

        const leftPillar = new THREE.Mesh(pillarGeom, pillarMaterial);
        leftPillar.position.set(-45, 30, 0);
        group.add(leftPillar);

        const rightPillar = new THREE.Mesh(pillarGeom, pillarMaterial);
        rightPillar.position.set(45, 30, 0);
        group.add(rightPillar);

        // Base platform
        const baseGeom = new THREE.CylinderGeometry(50, 55, 5, 16);
        const base = new THREE.Mesh(baseGeom, pillarMaterial);
        group.add(base);

        return group;
    }

    /**
     * Create base station structure
     */
    private async createBaseStation(config: BaseStationConfig): Promise<void> {
        const mesh = modelLibrary.createModelContainer(
            MODEL_MANIFEST.structures.base,
            () => this.createProceduralBaseStation(config.team)
        );

        mesh.position.set(config.position.x, 0, config.position.z);
        this.container.add(mesh);

        // Safe zone indicator
        const color = TEAM_COLORS[config.team];
        const safeZoneGeom = new THREE.RingGeometry(config.safeZoneRadius - 5, config.safeZoneRadius, 64);
        const safeZoneMaterial = new THREE.MeshBasicMaterial({
            color: color.primary,
            transparent: true,
            opacity: 0.2,
            side: THREE.DoubleSide,
        });
        const safeZoneIndicator = new THREE.Mesh(safeZoneGeom, safeZoneMaterial);
        safeZoneIndicator.rotation.x = -Math.PI / 2;
        safeZoneIndicator.position.set(config.position.x, 1, config.position.z);
        this.container.add(safeZoneIndicator);

        this.baseStation = {
            config,
            mesh,
            safeZoneIndicator,
        };
    }

    /**
     * Create procedural base station mesh
     */
    private createProceduralBaseStation(team: TeamType): THREE.Group {
        const group = new THREE.Group();
        const color = TEAM_COLORS[team];

        // Main structure
        const mainGeom = new THREE.CylinderGeometry(80, 100, 60, 6);
        const mainMaterial = new THREE.MeshStandardMaterial({
            color: color.secondary,
            metalness: 0.7,
            roughness: 0.3,
        });
        const main = new THREE.Mesh(mainGeom, mainMaterial);
        main.position.y = 30;
        group.add(main);

        // Central tower
        const towerGeom = new THREE.CylinderGeometry(20, 25, 100, 8);
        const towerMaterial = new THREE.MeshStandardMaterial({
            color: color.primary,
            metalness: 0.8,
            roughness: 0.2,
            emissive: color.glow,
            emissiveIntensity: 0.2,
        });
        const tower = new THREE.Mesh(towerGeom, towerMaterial);
        tower.position.y = 80;
        group.add(tower);

        // Docking rings
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            const ringGeom = new THREE.TorusGeometry(30, 3, 8, 16);
            const ring = new THREE.Mesh(ringGeom, towerMaterial);
            ring.position.set(
                Math.cos(angle) * 120,
                40,
                Math.sin(angle) * 120
            );
            ring.rotation.x = Math.PI / 2;
            group.add(ring);
        }

        return group;
    }

    // ================================================
    // ENTITY MANAGEMENT (Sector-Local)
    // ================================================

    /**
     * Register an entity as belonging to this sector
     */
    registerEntity(entityId: string): void {
        this.localEntities.add(entityId);
    }

    /**
     * Unregister an entity from this sector
     */
    unregisterEntity(entityId: string): void {
        this.localEntities.delete(entityId);
    }

    /**
     * Get all entity IDs in this sector
     */
    getLocalEntityIds(): string[] {
        return Array.from(this.localEntities);
    }

    /**
     * Clear all entities from this sector
     */
    clearAllEntities(): void {
        // Emit event for each entity to be cleaned up
        for (const entityId of this.localEntities) {
            eventBus.emit('sector:entityRemoved', { entityId, sectorId: this.id });
        }
        this.localEntities.clear();
    }

    // ================================================
    // GAMEPLAY QUERIES
    // ================================================

    /**
     * Check if position is in safe zone
     */
    isInSafeZone(position: Vector3D): boolean {
        if (!this.baseStation) return false;

        const station = this.baseStation.config;
        const dx = position.x - station.position.x;
        const dz = position.z - station.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        return distance < station.safeZoneRadius;
    }

    /**
     * Get safe zone team
     */
    getSafeZoneTeam(): TeamType | null {
        return this.baseStation?.config.team ?? null;
    }

    /**
     * Get nearby portal
     */
    getNearbyPortal(position: Vector3D, maxDistance: number = 60): PortalConfig | null {
        for (const [, portal] of this.portals) {
            if (!portal.isActive) continue;

            const dx = position.x - portal.config.position.x;
            const dz = position.z - portal.config.position.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            if (distance < maxDistance) {
                return portal.config;
            }
        }
        return null;
    }

    /**
     * Get all portals
     */
    getPortals(): PortalConfig[] {
        return Array.from(this.portals.values()).map(p => p.config);
    }

    /**
     * Check if position is within sector bounds
     */
    isInBounds(position: Vector3D): boolean {
        const { bounds } = this.config;
        return (
            position.x >= bounds.minX &&
            position.x <= bounds.maxX &&
            position.z >= bounds.minZ &&
            position.z <= bounds.maxZ
        );
    }

    /**
     * Check if PvP is allowed at position
     */
    isPvPAllowed(position: Vector3D): boolean {
        // Safe zones override sector PvP flag
        if (this.isInSafeZone(position)) {
            return false;
        }
        return this.config.flags.allowPvP;
    }

    /**
     * Get healing rate if in safe zone and friendly
     */
    getHealingRate(position: Vector3D, team: TeamType): { health: number; shield: number } {
        if (!this.isInSafeZone(position)) {
            return { health: 0, shield: 0 };
        }

        const stationTeam = this.getSafeZoneTeam();
        if (stationTeam !== team) {
            return { health: 0, shield: 0 };
        }

        const config = this.baseStation!.config;
        return {
            health: config.healRate,
            shield: config.shieldRegenRate,
        };
    }

    // ================================================
    // UPDATE LOOP
    // ================================================

    /**
     * Update sector (animations, effects, environment)
     * Runs for ALL sectors, not just the active one.
     * Environment visual updates are gated by isActive.
     */
    update(deltaTime: number): void {
        // Environment updates only for active (visible) sector
        if (this.isActive) {
            this.environment.update(deltaTime);
        }

        // Portal & structure animations run for ALL sectors (persistent simulation)
        for (const [, portal] of this.portals) {
            const disc = portal.mesh.getObjectByName('portal_disc');
            if (disc) {
                disc.rotation.z += deltaTime * 2;
            }
        }

        // Pulse safe zone
        if (this.baseStation) {
            const material = this.baseStation.safeZoneIndicator.material as THREE.MeshBasicMaterial;
            material.opacity = 0.15 + Math.sin(Date.now() * 0.002) * 0.05;
        }
    }
    
    // ================================================
    // SECTOR-SPECIFIC SHIP MANAGEMENT
    // ================================================
    
    /**
     * Add a ship mesh to this sector
     * Ships are sector-specific and not shared between sectors
     */
    addShipToSector(entityId: string, mesh: THREE.Group): void {
        this.sectorShips.set(entityId, mesh);
        this.container.add(mesh);
        this.localEntities.add(entityId);
    }
    
    /**
     * Remove a ship mesh from this sector
     */
    removeShipFromSector(entityId: string): THREE.Group | null {
        const mesh = this.sectorShips.get(entityId);
        if (mesh) {
            this.container.remove(mesh);
            this.sectorShips.delete(entityId);
            this.localEntities.delete(entityId);
            return mesh;
        }
        return null;
    }
    
    /**
     * Get a ship mesh from this sector
     */
    getShipMesh(entityId: string): THREE.Group | null {
        return this.sectorShips.get(entityId) || null;
    }
    
    /**
     * Get the sector's container group
     */
    getContainer(): THREE.Group {
        return this.container;
    }
    
    /**
     * Get the sector's environment
     */
    getEnvironment(): SectorEnvironment {
        return this.environment;
    }

    // ================================================
    // UTILITY
    // ================================================

    /**
     * Dispose a Three.js object and its children
     */
    private disposeObject(obj: THREE.Object3D): void {
        obj.traverse((child) => {
            if (child instanceof THREE.Mesh) {
                child.geometry?.dispose();
                if (Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material?.dispose();
                }
            }
        });
        obj.parent?.remove(obj);
    }

    /**
     * Get debug info
     */
    getDebugInfo(): object {
        return {
            id: this.id,
            name: this.config.name,
            isLoaded: this.isLoaded,
            isActive: this.isActive,
            entityCount: this.localEntities.size,
            portalCount: this.portals.size,
            hasBaseStation: this.baseStation !== null,
            shipCount: this.sectorShips.size,
            environment: this.environment.getDebugInfo(),
        };
    }
}
