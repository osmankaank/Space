// ================================================
// Sector Manager - Controls Sector Lifecycle
// ================================================
// Manages sector loading, transitions, and player movement.
// Each sector is a completely isolated instance.

import * as THREE from 'three';
import { SectorInstance } from './SectorInstance';
import { getSectorConfig, getAllSectorIds, getSectorsByOwner, SECTOR_REGISTRY } from '@/config/SectorConfig';
import type { SectorConfig, PortalConfig, SectorOwner } from '@/config/SectorConfig';
import type { Vector3D, TeamType } from '../types';
import { eventBus } from '../core/EventBus';

/**
 * Sector transition data
 */
interface TransitionData {
    fromSector: string;
    toSector: string;
    portal: PortalConfig;
    playerPosition: Vector3D;
}

/**
 * Sector Manager - Singleton
 * Controls all sector instances and transitions
 */
class SectorManagerClass {
    // All loaded sector instances
    private sectors: Map<string, SectorInstance> = new Map();
    
    // Currently active sector
    private activeSectorId: string | null = null;
    
    // Three.js scene reference
    private scene: THREE.Scene | null = null;
    
    // Transition state
    private isTransitioning: boolean = false;
    private transitionCooldown: number = 0;
    
    // Preload adjacent sectors for smooth transitions
    private preloadedSectors: Set<string> = new Set();

    // ================================================
    // INITIALIZATION
    // ================================================

    /**
     * Initialize sector manager with scene
     */
    initialize(scene: THREE.Scene): void {
        this.scene = scene;
        this.setupEventListeners();
        console.log('[SectorManager] Initialized');
    }

    /**
     * Setup event listeners
     */
    private setupEventListeners(): void {
        // Listen for portal entry
        eventBus.on('portal:enter', (data: { entityId: string; portal: PortalConfig }) => {
            if (!this.isTransitioning) {
                this.requestTransition(data.portal);
            }
        });

        // Listen for direct sector change requests
        eventBus.on('sector:requestChange', (data: { sectorId: string }) => {
            this.transitionToSector(data.sectorId);
        });
    }

    // ================================================
    // SECTOR LIFECYCLE
    // ================================================

    /**
     * Load a specific sector
     */
    async loadSector(sectorId: string): Promise<SectorInstance | null> {
        if (!this.scene) {
            console.error('[SectorManager] Scene not initialized');
            return null;
        }

        // Already loaded
        if (this.sectors.has(sectorId)) {
            return this.sectors.get(sectorId)!;
        }

        // Get config
        const config = getSectorConfig(sectorId);
        if (!config) {
            console.error(`[SectorManager] Unknown sector: ${sectorId}`);
            return null;
        }

        // Create and load instance
        const instance = new SectorInstance(config);
        await instance.load(this.scene);
        
        this.sectors.set(sectorId, instance);
        console.log(`[SectorManager] Loaded sector ${sectorId}`);

        return instance;
    }

    /**
     * Unload a specific sector
     */
    unloadSector(sectorId: string): void {
        if (!this.scene) return;

        const instance = this.sectors.get(sectorId);
        if (!instance) return;

        // Can't unload active sector
        if (sectorId === this.activeSectorId) {
            console.warn(`[SectorManager] Cannot unload active sector ${sectorId}`);
            return;
        }

        instance.unload(this.scene);
        this.sectors.delete(sectorId);
        this.preloadedSectors.delete(sectorId);

        console.log(`[SectorManager] Unloaded sector ${sectorId}`);
    }

    /**
     * Activate a sector (make it the current playable sector)
     */
    async activateSector(sectorId: string): Promise<boolean> {
        // Load if not loaded
        let instance: SectorInstance | null = this.sectors.get(sectorId) ?? null;
        if (!instance) {
            instance = await this.loadSector(sectorId);
            if (!instance) return false;
        }

        // Deactivate current sector
        if (this.activeSectorId && this.activeSectorId !== sectorId) {
            const current = this.sectors.get(this.activeSectorId);
            current?.deactivate();
        }

        // Activate new sector
        instance.activate();
        this.activeSectorId = sectorId;

        // Preload adjacent sectors
        await this.preloadAdjacentSectors(sectorId);

        return true;
    }

    /**
     * Preload sectors connected via portals
     */
    private async preloadAdjacentSectors(sectorId: string): Promise<void> {
        const instance = this.sectors.get(sectorId);
        if (!instance) return;

        const portals = instance.getPortals();
        for (const portal of portals) {
            if (!this.sectors.has(portal.destinationSectorId)) {
                await this.loadSector(portal.destinationSectorId);
                this.preloadedSectors.add(portal.destinationSectorId);
            }
        }
    }

    // ================================================
    // TRANSITIONS
    // ================================================

    /**
     * Request a sector transition via portal
     */
    async requestTransition(portal: PortalConfig): Promise<void> {
        if (this.isTransitioning || this.transitionCooldown > 0) {
            return;
        }

        this.isTransitioning = true;
        
        // Emit transition start (for UI animations)
        // Pass duration so UI knows how long to animate
        eventBus.emit('transition:start', { 
            destination: portal.destinationSectorId,
            duration: portal.teleportDuration 
        });

        // Wait for teleport duration (portal animation)
        const delay = (portal.teleportDuration || 3) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));

        try {
            await this.transitionToSector(portal.destinationSectorId, portal.destinationPosition);
        } finally {
            this.isTransitioning = false;
            this.transitionCooldown = 3; // 3 second cooldown
        }
    }

    /**
     * Transition to a new sector
     */
    async transitionToSector(sectorId: string, spawnPosition?: Vector3D): Promise<boolean> {
        console.log(`[SectorManager] Transitioning to sector ${sectorId}`);

        // Emit pre-transition event
        const oldSectorId = this.activeSectorId;
        eventBus.emit('transition:preparing', {
            from: oldSectorId,
            to: sectorId,
        });

        // Activate the new sector
        const success = await this.activateSector(sectorId);
        if (!success) {
            eventBus.emit('transition:failed', { sectorId });
            return false;
        }

        // Get spawn position
        const config = getSectorConfig(sectorId)!;
        const spawn = spawnPosition || config.spawnPoint;

        // Emit transition complete
        eventBus.emit('transition:complete', {
            from: oldSectorId,
            to: sectorId,
            spawnPosition: spawn,
            config: config,
        });

        // Cleanup old preloaded sectors that are no longer adjacent
        this.cleanupDistantSectors();

        return true;
    }

    /**
     * Cleanup sectors that are not adjacent to current
     */
    private cleanupDistantSectors(): void {
        if (!this.activeSectorId) return;

        const active = this.sectors.get(this.activeSectorId);
        if (!active) return;

        // Get list of adjacent sector IDs
        const adjacentIds = new Set(
            active.getPortals().map(p => p.destinationSectorId)
        );
        adjacentIds.add(this.activeSectorId);

        // Unload sectors that aren't current or adjacent
        for (const [sectorId] of this.sectors) {
            if (!adjacentIds.has(sectorId)) {
                this.unloadSector(sectorId);
            }
        }
    }

    // ================================================
    // QUERIES
    // ================================================

    /**
     * Get currently active sector instance
     */
    getActiveSector(): SectorInstance | null {
        if (!this.activeSectorId) return null;
        return this.sectors.get(this.activeSectorId) || null;
    }

    /**
     * Get active sector ID
     */
    getActiveSectorId(): string | null {
        return this.activeSectorId;
    }

    /**
     * Get active sector config
     */
    getActiveSectorConfig(): SectorConfig | null {
        if (!this.activeSectorId) return null;
        return getSectorConfig(this.activeSectorId) ?? null;
    }

    /**
     * Get sector instance by ID
     */
    getSector(sectorId: string): SectorInstance | null {
        return this.sectors.get(sectorId) || null;
    }

    /**
     * Check if position is in safe zone
     */
    isInSafeZone(position: Vector3D): boolean {
        const active = this.getActiveSector();
        return active?.isInSafeZone(position) ?? false;
    }

    /**
     * Check if PvP is allowed at position
     */
    isPvPAllowed(position: Vector3D): boolean {
        const active = this.getActiveSector();
        return active?.isPvPAllowed(position) ?? false;
    }

    /**
     * Get healing rates at position
     */
    getHealingRate(position: Vector3D, team: TeamType): { health: number; shield: number } {
        const active = this.getActiveSector();
        return active?.getHealingRate(position, team) ?? { health: 0, shield: 0 };
    }

    /**
     * Get nearby portal
     */
    getNearbyPortal(position: Vector3D): PortalConfig | null {
        const active = this.getActiveSector();
        return active?.getNearbyPortal(position) ?? null;
    }

    /**
     * Get spawn sector for team
     */
    getTeamSpawnSector(team: TeamType): string {
        const owner: SectorOwner = team === 'earth' ? 'earth' : team === 'mars' ? 'mars' : 'neutral';
        const sectors = getSectorsByOwner(owner);
        
        // Return first sector for that faction, or neutral fallback
        if (sectors.length > 0) {
            return sectors[0].id;
        }
        
        // Fallback to a default sector
        return '4-4';
    }

    // ================================================
    // UPDATE LOOP
    // ================================================

    /**
     * Update sector manager
     */
    update(deltaTime: number): void {
        // Update cooldown
        if (this.transitionCooldown > 0) {
            this.transitionCooldown -= deltaTime;
        }

        // Update active sector
        const active = this.getActiveSector();
        active?.update(deltaTime);
    }

    // ================================================
    // CLEANUP
    // ================================================

    /**
     * Dispose all sectors
     */
    dispose(): void {
        if (!this.scene) return;

        for (const [sectorId, instance] of this.sectors) {
            instance.unload(this.scene);
        }

        this.sectors.clear();
        this.preloadedSectors.clear();
        this.activeSectorId = null;
        this.scene = null;

        console.log('[SectorManager] Disposed');
    }

    // ================================================
    // DEBUG
    // ================================================

    /**
     * Get debug info
     */
    getDebugInfo(): object {
        return {
            activeSector: this.activeSectorId,
            loadedSectors: Array.from(this.sectors.keys()),
            preloadedSectors: Array.from(this.preloadedSectors),
            isTransitioning: this.isTransitioning,
            transitionCooldown: this.transitionCooldown,
        };
    }

    /**
     * Get all sector configs for map display
     */
    getAllSectorConfigs(): SectorConfig[] {
        return Object.values(SECTOR_REGISTRY);
    }
}

// Export singleton
export const sectorManager = new SectorManagerClass();
