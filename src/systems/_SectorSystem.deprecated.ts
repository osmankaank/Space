// ================================================
// Sector System - Multi-Map Universe (DarkOrbit Style)
// ================================================

import * as THREE from 'three';
import type { Vector3D, TeamType } from '../types';
import { eventBus, GameEvents } from '../core/EventBus';
import { TEAM_COLORS } from '../constants';
import { modelLibrary } from '../rendering/ModelLibrary';
import { MODEL_MANIFEST } from '../constants/models';

export type SectorType = 'earth_base' | 'mars_base' | 'pvp_zone';

export interface Sector {
    id: string;
    name: string;
    type: SectorType;
    size: number;
    isSafeZone: boolean;
    spawnPoint: Vector3D;
    portals: Portal[];
    baseStation: BaseStation | null;
}

export interface Portal {
    id: string;
    position: Vector3D;
    destinationSector: string;
    destinationPosition: Vector3D;
}

export interface BaseStation {
    position: Vector3D;
    safeZoneRadius: number;
    team: TeamType;
}

// Teleport state
interface TeleportState {
    isActive: boolean;
    portal: Portal | null;
    countdown: number;
    startTime: number;
}

// Sector definitions
const SECTORS: Record<string, Sector> = {
    'sector-1-1': {
        id: 'sector-1-1',
        name: 'Earth Base (1-1)',
        type: 'earth_base',
        size: 4000,
        isSafeZone: false,
        spawnPoint: { x: 0, y: 0, z: 100 },
        portals: [
            {
                id: 'portal-1-1-to-4-4',
                position: { x: 800, y: 0, z: 0 },
                destinationSector: 'sector-4-4',
                destinationPosition: { x: -800, y: 0, z: 0 },
            },
        ],
        baseStation: {
            position: { x: 0, y: 0, z: 0 },
            safeZoneRadius: 300,
            team: 'earth',
        },
    },
    'sector-2-1': {
        id: 'sector-2-1',
        name: 'Mars Base (2-1)',
        type: 'mars_base',
        size: 4000,
        isSafeZone: false,
        spawnPoint: { x: 0, y: 0, z: 100 },
        portals: [
            {
                id: 'portal-2-1-to-4-4',
                position: { x: -800, y: 0, z: 0 },
                destinationSector: 'sector-4-4',
                destinationPosition: { x: 800, y: 0, z: 0 },
            },
        ],
        baseStation: {
            position: { x: 0, y: 0, z: 0 },
            safeZoneRadius: 300,
            team: 'mars',
        },
    },
    'sector-4-4': {
        id: 'sector-4-4',
        name: 'PVP Zone (4-4)',
        type: 'pvp_zone',
        size: 6000,
        isSafeZone: false,
        spawnPoint: { x: 0, y: 0, z: 0 },
        portals: [
            {
                id: 'portal-4-4-to-1-1',
                position: { x: -900, y: 0, z: 0 },
                destinationSector: 'sector-1-1',
                destinationPosition: { x: 700, y: 0, z: 0 },
            },
            {
                id: 'portal-4-4-to-2-1',
                position: { x: 900, y: 0, z: 0 },
                destinationSector: 'sector-2-1',
                destinationPosition: { x: -700, y: 0, z: 0 },
            },
        ],
        baseStation: null,
    },
};

export class SectorManager {
    private currentSectorId: string = 'sector-1-1';
    private scene: THREE.Scene;
    private portalMeshes: Map<string, THREE.Group> = new Map();
    private baseStationMesh: THREE.Group | null = null;
    private safeZoneIndicator: THREE.Mesh | null = null;

    // Teleport state
    private teleportState: TeleportState = {
        isActive: false,
        portal: null,
        countdown: 0,
        startTime: 0,
    };

    // Callback for teleport effects
    private onTeleportStart: ((position: Vector3D) => void) | null = null;
    private onTeleportComplete: ((sectorId: string, position: Vector3D) => void) | null = null;

    private isInitialized = false;

    constructor(scene: THREE.Scene) {
        this.scene = scene;
    }

    /**
     * Set teleport callbacks
     */
    setTeleportCallbacks(
        onStart: (position: Vector3D) => void,
        onComplete: (sectorId: string, position: Vector3D) => void
    ): void {
        this.onTeleportStart = onStart;
        this.onTeleportComplete = onComplete;
    }

    /**
     * Initialize sector manager
     */
    init(): void {
        if (this.isInitialized) return;

        // Listen for portal interaction key
        eventBus.on(GameEvents.INPUT_KEY_DOWN, this.handleKeyDown.bind(this));

        this.isInitialized = true;
    }

    /**
     * Handle key down for portal interaction
     */
    private handleKeyDown(data: { key: string }): void {
        if (data.key === 'j') {
            eventBus.emit('sector:portalAttempt');
        }
    }

    /**
     * Attempt to use a portal - starts countdown
     */
    attemptTeleport(playerPosition: Vector3D): boolean {
        // Already teleporting?
        if (this.teleportState.isActive) {
            console.log('[SectorManager] Already teleporting...');
            return false;
        }

        const nearbyPortal = this.getNearbyPortal(playerPosition, 60);

        if (!nearbyPortal) {
            console.log('[SectorManager] No portal nearby');
            return false;
        }

        // Start teleport countdown
        this.teleportState = {
            isActive: true,
            portal: nearbyPortal,
            countdown: 3,
            startTime: performance.now(),
        };

        console.log('[SectorManager] ===== TELEPORT INITIATED =====');
        console.log('[SectorManager] Countdown: 3...');

        // Trigger teleport effect at portal center
        if (this.onTeleportStart) {
            this.onTeleportStart(nearbyPortal.position);
        }

        return true;
    }

    /**
     * Cancel teleport (e.g., player moved away)
     */
    cancelTeleport(): void {
        if (this.teleportState.isActive) {
            console.log('[SectorManager] Teleport cancelled!');
            this.teleportState = {
                isActive: false,
                portal: null,
                countdown: 0,
                startTime: 0,
            };
        }
    }

    /**
     * Check if teleport is in progress
     */
    isTeleporting(): boolean {
        return this.teleportState.isActive;
    }

    /**
     * Get teleport countdown
     */
    getTeleportCountdown(): number {
        return this.teleportState.countdown;
    }

    /**
     * Get current sector
     */
    getCurrentSector(): Sector {
        return SECTORS[this.currentSectorId];
    }

    /**
     * Get sector by ID
     */
    getSector(id: string): Sector | undefined {
        return SECTORS[id];
    }

    /**
     * Load a sector
     */
    loadSector(sectorId: string): void {
        const sector = SECTORS[sectorId];
        if (!sector) {
            console.error(`Sector ${sectorId} not found`);
            return;
        }

        // Clear existing sector objects
        this.clearSectorObjects();

        this.currentSectorId = sectorId;

        // Create portals
        for (const portal of sector.portals) {
            this.createPortalMesh(portal);
        }

        // Create base station if exists
        if (sector.baseStation) {
            this.createBaseStationMesh(sector.baseStation);
        }

        // Emit sector change event
        eventBus.emit('sector:changed', { sector });
    }

    /**
     * Clear sector-specific objects
     */
    private clearSectorObjects(): void {
        // Remove portal meshes
        for (const mesh of this.portalMeshes.values()) {
            this.scene.remove(mesh);
        }
        this.portalMeshes.clear();

        // Remove base station
        if (this.baseStationMesh) {
            this.scene.remove(this.baseStationMesh);
            this.baseStationMesh = null;
        }

        // Remove safe zone indicator
        if (this.safeZoneIndicator) {
            this.scene.remove(this.safeZoneIndicator);
            this.safeZoneIndicator = null;
        }
    }

    /**
     * Create portal mesh (Jump Gate)
     */
    private createPortalMesh(portal: Portal): void {
        // Use ModelLibrary which pre-caches models
        const group = modelLibrary.createModelContainer(
            MODEL_MANIFEST.structures.portal,
            () => this.createProceduralPortal()
        );

        group.position.set(portal.position.x, 0, portal.position.z);
        group.userData = { portal };

        this.scene.add(group);
        this.portalMeshes.set(portal.id, group);
    }

    private createProceduralPortal(): THREE.Group {
        const group = new THREE.Group();

        // Main ring (torus)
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

        // Inner portal effect (disc)
        const portalGeom = new THREE.CircleGeometry(35, 32);
        const portalMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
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
     * Create base station mesh
     */
    private createBaseStationMesh(station: BaseStation): void {
        // Use ModelLibrary which pre-caches models
        const group = modelLibrary.createModelContainer(
            MODEL_MANIFEST.structures.base,
            () => this.createProceduralBaseStation(station.team)
        );

        group.position.set(station.position.x, 0, station.position.z);
        this.scene.add(group);
        this.baseStationMesh = group;

        const color = TEAM_COLORS[station.team];

        // Safe zone indicator (subtle circle on ground)
        const safeZoneGeom = new THREE.RingGeometry(station.safeZoneRadius - 5, station.safeZoneRadius, 64);
        const safeZoneMaterial = new THREE.MeshBasicMaterial({
            color: color.primary,
            transparent: true,
            opacity: 0.2,
            side: THREE.DoubleSide,
        });
        this.safeZoneIndicator = new THREE.Mesh(safeZoneGeom, safeZoneMaterial);
        this.safeZoneIndicator.rotation.x = -Math.PI / 2;
        this.safeZoneIndicator.position.set(station.position.x, 1, station.position.z);
        this.scene.add(this.safeZoneIndicator);
    }

    private createProceduralBaseStation(team: TeamType): THREE.Group {
        const group = new THREE.Group();
        const color = TEAM_COLORS[team];

        // Main structure (large hexagonal cylinder)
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

    /**
     * Get all portals in current sector
     */
    getPortals(): Portal[] {
        const sector = this.getCurrentSector();
        return sector.portals;
    }

    /**
     * Check if player is near a portal
     */
    getNearbyPortal(playerPosition: Vector3D, maxDistance: number = 60): Portal | null {
        const sector = this.getCurrentSector();

        for (const portal of sector.portals) {
            const dx = playerPosition.x - portal.position.x;
            const dz = playerPosition.z - portal.position.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            if (distance < maxDistance) {
                return portal;
            }
        }

        return null;
    }

    /**
     * Check if player is in safe zone
     */
    isInSafeZone(playerPosition: Vector3D): boolean {
        const sector = this.getCurrentSector();

        if (!sector.baseStation) return false;

        const station = sector.baseStation;
        const dx = playerPosition.x - station.position.x;
        const dz = playerPosition.z - station.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        return distance < station.safeZoneRadius;
    }

    /**
     * Get safe zone team (for healing)
     */
    getSafeZoneTeam(playerPosition: Vector3D): TeamType | null {
        const sector = this.getCurrentSector();

        if (!sector.baseStation) return null;
        if (!this.isInSafeZone(playerPosition)) return null;

        return sector.baseStation.team;
    }

    /**
     * Update portal animations and teleport countdown
     */
    update(deltaTime: number, playerPosition?: Vector3D): void {
        // Rotate portal effects
        for (const mesh of this.portalMeshes.values()) {
            const portalDisc = mesh.getObjectByName('portal_disc');
            if (portalDisc) {
                portalDisc.rotation.z += deltaTime * 2;
            }
        }

        // Pulse safe zone indicator
        if (this.safeZoneIndicator) {
            const material = this.safeZoneIndicator.material as THREE.MeshBasicMaterial;
            material.opacity = 0.15 + Math.sin(Date.now() * 0.002) * 0.05;
        }

        // Update teleport countdown
        if (this.teleportState.isActive && this.teleportState.portal) {
            const elapsed = (performance.now() - this.teleportState.startTime) / 1000;
            const newCountdown = Math.ceil(3 - elapsed);

            // Log countdown changes
            if (newCountdown !== this.teleportState.countdown && newCountdown > 0) {
                this.teleportState.countdown = newCountdown;
                console.log(`[SectorManager] Countdown: ${newCountdown}...`);
            }

            // Check if player moved away from portal
            if (playerPosition) {
                const portal = this.teleportState.portal;
                const dx = playerPosition.x - portal.position.x;
                const dz = playerPosition.z - portal.position.z;
                const distance = Math.sqrt(dx * dx + dz * dz);

                if (distance > 80) {
                    this.cancelTeleport();
                    return;
                }
            }

            // Teleport complete!
            if (elapsed >= 3) {
                const portal = this.teleportState.portal;
                console.log('[SectorManager] ===== TELEPORT COMPLETE =====');
                console.log(`[SectorManager] Destination: ${portal.destinationSector}`);

                // Reset state
                this.teleportState = {
                    isActive: false,
                    portal: null,
                    countdown: 0,
                    startTime: 0,
                };

                // Trigger callback
                if (this.onTeleportComplete) {
                    this.onTeleportComplete(portal.destinationSector, portal.destinationPosition);
                }
            }
        }
    }

    /**
     * Cleanup
     */
    dispose(): void {
        this.clearSectorObjects();
        eventBus.clearEvent('sector:portalAttempt');
    }
}
