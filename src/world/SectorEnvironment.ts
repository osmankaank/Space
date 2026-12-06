// ================================================
// Sector Environment - Isolated Per-Sector Rendering
// ================================================
// Each sector has its own complete environment:
// - HDRI/Skybox
// - Starfield
// - Nebula
// - Lighting
// - Particles
// Nothing is shared between sectors.

import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import type { SectorConfig, EnvironmentConfig, SectorAssetConfig } from '../config/SectorConfig';

/**
 * Manages all visual environment elements for a single sector
 * Each sector has its own complete SectorEnvironment instance
 */
export class SectorEnvironment {
    private readonly sectorId: string;
    private readonly config: EnvironmentConfig;
    private readonly assets: SectorAssetConfig;
    
    // Container for all environment objects - added/removed from scene
    private container: THREE.Group;
    
    // Skybox/Background
    private hdriTexture: THREE.Texture | null = null;
    private skyboxMesh: THREE.Mesh | null = null;
    
    // Lighting (sector-specific)
    private sunLight: THREE.DirectionalLight | null = null;
    private ambientLight: THREE.AmbientLight | null = null;
    
    // State
    private isLoaded: boolean = false;
    private isActive: boolean = false;

    constructor(sectorConfig: SectorConfig) {
        this.sectorId = sectorConfig.id;
        this.config = sectorConfig.environment;
        this.assets = sectorConfig.assets;
        
        this.container = new THREE.Group();
        this.container.name = `environment_${sectorConfig.id}`;
    }

    // ================================================
    // LIFECYCLE
    // ================================================

    /**
     * Load all environment assets for this sector
     */
    async load(): Promise<void> {
        if (this.isLoaded) return;

        console.log(`[SectorEnvironment] Loading environment for sector ${this.sectorId}`);

        // Create all elements
        await this.loadHDRI();
        this.createLighting();
        
        this.isLoaded = true;
        console.log(`[SectorEnvironment] Environment loaded for sector ${this.sectorId}`);
    }

    /**
     * Attach environment to scene
     */
    attach(scene: THREE.Scene): void {
        if (!this.isLoaded) {
            console.error(`[SectorEnvironment] Cannot attach unloaded environment ${this.sectorId}`);
            return;
        }

        // Add container to scene
        scene.add(this.container);

        // Add skybox mesh (HDRI dome or procedural)
        // We add this to the container so it's managed with other sector objects
        // and doesn't interfere with other sectors
        if (this.skyboxMesh) {
            // Check if it's already added to avoid errors
            if (this.skyboxMesh.parent !== this.container) {
                this.container.add(this.skyboxMesh);
            }
        }

        // Set scene environment for PBR light reflections (Metalness/Roughness)
        // But do NOT set scene.background, as we use the mesh for that
        if (this.hdriTexture) {
            scene.environment = this.hdriTexture;
        } 

        // Add lights to scene (they need to be in scene to affect objects, 
        // usually they work in container too but safest in scene)
        if (this.sunLight) {
            scene.add(this.sunLight);
        }
        if (this.ambientLight) {
            scene.add(this.ambientLight);
        }

        this.isActive = true;
        console.log(`[SectorEnvironment] Environment attached for sector ${this.sectorId}`);
    }

    /**
     * Detach environment from scene
     */
    detach(scene: THREE.Scene): void {
        if (!this.isActive) return;

        // Clear scene background/environment
        scene.background = null;
        scene.environment = null;

        // Remove container
        scene.remove(this.container);

        // Remove lights
        if (this.sunLight) {
            scene.remove(this.sunLight);
        }
        if (this.ambientLight) {
            scene.remove(this.ambientLight);
        }

        this.isActive = false;
        console.log(`[SectorEnvironment] Environment detached for sector ${this.sectorId}`);
    }

    /**
     * Dispose all resources
     */
    dispose(): void {
        console.log(`[SectorEnvironment] Disposing environment for sector ${this.sectorId}`);

        // Dispose HDRI
        if (this.hdriTexture) {
            this.hdriTexture.dispose();
            this.hdriTexture = null;
        }

        // Dispose skybox
        if (this.skyboxMesh) {
            this.disposeObject(this.skyboxMesh);
            this.skyboxMesh = null;
        }

        // Dispose lights
        if (this.sunLight) {
            this.sunLight.dispose();
            this.sunLight = null;
        }
        if (this.ambientLight) {
            this.ambientLight.dispose();
            this.ambientLight = null;
        }

        this.isLoaded = false;
        this.isActive = false;
    }

    // ================================================
    // HDRI / SKYBOX
    // ================================================

    /**
     * Load HDRI texture or create fallback skybox
     */
    private async loadHDRI(): Promise<void> {
        try {
            const loader = new RGBELoader();
            
            // Try to load HDRI
            const texture = await new Promise<THREE.Texture>((resolve, reject) => {
                loader.load(
                    this.assets.hdriPath,
                    (texture) => {
                        texture.mapping = THREE.EquirectangularReflectionMapping;
                        texture.needsUpdate = true;
                        resolve(texture);
                    },
                    undefined,
                    (error) => {
                        // HDRI not found, use fallback
                        console.warn(`[SectorEnvironment] Failed to load HDRI: ${this.assets.hdriPath}`);
                        reject(new Error('HDRI not found'));
                    }
                );
            });

            // Store texture but check for config to apply as big dome
            this.hdriTexture = texture;
            
            // Create a very large sphere dome for the HDRI
            // This allows us to rotate it and control size independently
            const size = this.assets.hdriSize || 100000;
            const geometry = new THREE.SphereGeometry(size, 64, 64);
            
            // Invert the geometry so we see the inside
            // Using side: BackSide on material is easier, doing that there.
            
            const material = new THREE.MeshBasicMaterial({
                map: texture,
                side: THREE.BackSide,
                depthWrite: false, // Ensure it renders behind everything
                fog: false,        // Skybox should not be affected by fog
                toneMapped: false, // Prevent tone mapping on HDRI
            });
            
            this.skyboxMesh = new THREE.Mesh(geometry, material);
            this.skyboxMesh.name = `hdri_dome_${this.sectorId}`;
            
            // Apply initial rotation if configured
            if (this.assets.hdriInitialRotation !== undefined) {
                this.skyboxMesh.rotation.y = this.assets.hdriInitialRotation;
            }
            
            // Mirror the skybox if configured
            if (this.assets.hdriMirrored) {
                this.skyboxMesh.scale.x = -1;
            }

            console.log(`[SectorEnvironment] HDRI loaded as dome for sector ${this.sectorId} (Size: ${size})`);
        } catch {
            console.warn(`[SectorEnvironment] HDRI not found for sector ${this.sectorId}`);
        }
    }

    // ================================================
    // LIGHTING
    // ================================================

    /**
     * Create sector-specific lighting
     */
    private createLighting(): void {
        // Directional sun light
        this.sunLight = new THREE.DirectionalLight(
            this.config.sunColor,
            this.config.sunIntensity
        );
        this.sunLight.position.set(1000, 2000, 1000);
        this.sunLight.castShadow = false;
        this.sunLight.name = `sun_${this.sectorId}`;

        // Ambient light
        this.ambientLight = new THREE.AmbientLight(
            this.config.ambientLightColor,
            this.config.ambientLightIntensity
        );
        this.ambientLight.name = `ambient_${this.sectorId}`;
    }

    /**
     * Update environment animations
     */
    update(deltaTime: number): void {
        if (!this.isActive) return;

        // Rotate Skybox Event
        if (this.skyboxMesh && this.assets.hdriRotationSpeed) {
            this.skyboxMesh.rotation.y += this.assets.hdriRotationSpeed * deltaTime;
        }
    }

    // ================================================
    // UTILITY
    // ================================================

    /**
     * Dispose a Three.js object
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
            } else if (child instanceof THREE.Points) {
                child.geometry?.dispose();
                (child.material as THREE.Material)?.dispose();
            }
        });
        obj.parent?.remove(obj);
    }

    /**
     * Get debug info
     */
    getDebugInfo(): object {
        return {
            sectorId: this.sectorId,
            isLoaded: this.isLoaded,
            isActive: this.isActive,
            hasHDRI: this.hdriTexture !== null,
        };
    }
}
