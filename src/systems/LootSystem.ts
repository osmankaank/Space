// ================================================
// Loot System - Cargo Boxes & Rewards (REWRITTEN)
// ================================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Vector3D } from '../types';
import { eventBus, GameEvents } from '../core/EventBus';
import { randomInt } from '../utils';

export interface LootBox {
    id: string;
    position: Vector3D;
    mesh: THREE.Group;
    credits: number;
    uridium: number;
    ammo: { type: number; amount: number } | null;
    createdAt: number;
    lifetime: number;
    isBeingCollected: boolean;
    collectionStartTime: number | null;
    collectionDuration: number;
}

interface PendingCollection {
    lootId: string;
    targetPosition: Vector3D;
}

// Global model cache - loaded once
let BONUS_BOX_MODEL: THREE.Object3D | null = null;
let MODEL_LOAD_PROMISE: Promise<THREE.Object3D> | null = null;

// Standalone function to load model once
function loadBonusBoxModel(): Promise<THREE.Object3D> {
    if (BONUS_BOX_MODEL) {
        return Promise.resolve(BONUS_BOX_MODEL);
    }
    
    if (MODEL_LOAD_PROMISE) {
        return MODEL_LOAD_PROMISE;
    }
    
    const loader = new GLTFLoader();
    // Patch invalid texture references in some GLBs
    loader.register((parser: any) => {
        return {
            name: 'MissingTextureGuard',
            loadTexture(textureIndex: number) {
                const json = parser.json || {};
                const textures = json.textures || [];
                const images = json.images || [];

                const textureDef = textures[textureIndex];
                const sourceIndex = textureDef ? textureDef.source : undefined;
                const sourceDef = sourceIndex !== undefined ? images[sourceIndex] : undefined;

                if (!textureDef || sourceIndex === undefined || !sourceDef) {
                    const dummy = new THREE.Texture();
                    dummy.needsUpdate = true;
                    return Promise.resolve(dummy);
                }

                return null;
            },
        };
    });
    
    MODEL_LOAD_PROMISE = new Promise((resolve, reject) => {
        const path = '/assets/models/bonus_box.glb';
        console.log('[LootSystem] Starting to load bonus_box.glb...');
        
        loader.load(
            path,
            (gltf) => {
                console.log('[LootSystem] ✓ bonus_box.glb loaded successfully');
                console.log('[LootSystem] Scene:', gltf.scene);
                console.log('[LootSystem] Children count:', gltf.scene.children.length);
                
                // Store the entire scene as our model
                BONUS_BOX_MODEL = gltf.scene;
                BONUS_BOX_MODEL.scale.set(1, 1, 1);
                
                // Log what's inside
                gltf.scene.traverse((obj) => {
                    console.log('[LootSystem] Object:', obj.type, obj.name);
                    if ((obj as THREE.Mesh).isMesh) {
                        const mesh = obj as THREE.Mesh;
                        console.log('[LootSystem] Mesh material:', mesh.material);
                    }
                });
                
                resolve(BONUS_BOX_MODEL);
            },
            (progress) => {
                const pct = progress.total > 0 ? Math.round((progress.loaded / progress.total) * 100) : 0;
                console.log(`[LootSystem] Loading: ${pct}%`);
            },
            (error) => {
                console.error('[LootSystem] ✗ Failed to load bonus_box.glb:', error);
                reject(error);
            }
        );
    });
    
    return MODEL_LOAD_PROMISE;
}

export class LootSystem {
    private parent: THREE.Object3D;
    private lootBoxes: Map<string, LootBox> = new Map();
    private lootIdCounter = 0;
    private isInitialized = false;
    private pendingCollection: PendingCollection | null = null;
    private onCollectionStart: ((loot: LootBox, shipMesh: THREE.Object3D) => void) | null = null;

    constructor(parent: THREE.Object3D) {
        this.parent = parent;
    }

    /**
     * Update parent container
     */
    setParent(newParent: THREE.Object3D): void {
        // Move all existing loot boxes to new parent?
        // Actually it's better to clear them or leave them in the old parent (which will be hidden).
        // For consistent multi-sector behavior, it's safer to clear.
        this.clearAll();
        this.parent = newParent;
    }

    setOnCollectionStart(callback: (loot: LootBox, shipMesh: THREE.Object3D) => void): void {
        this.onCollectionStart = callback;
    }

    async init(): Promise<void> {
        if (this.isInitialized) return;

        // Start loading model immediately
        try {
            await loadBonusBoxModel();
            console.log('[LootSystem] Model preloaded and ready');
        } catch (e) {
            console.error('[LootSystem] Failed to preload model:', e);
        }

        eventBus.on(GameEvents.ENTITY_DESTROYED, this.handleEntityDestroyed.bind(this));
        this.isInitialized = true;
    }

    private handleEntityDestroyed(data: { entity: { position: Vector3D; type: string } }): void {
        if (data.entity.type === 'ai_alien') {
            this.spawnLootBox(data.entity.position);
        }
    }

    async spawnLootBox(position: Vector3D): Promise<void> {
        const id = `loot-${++this.lootIdCounter}`;

        const credits = randomInt(20, 100);
        const uridium = Math.random() > 0.7 ? randomInt(1, 10) : 0;
        let ammo: { type: number; amount: number } | null = null;
        if (Math.random() > 0.6) {
            ammo = { type: randomInt(2, 4), amount: randomInt(5, 20) };
        }

        // Create container group
        const mesh = new THREE.Group();
        mesh.position.set(position.x, 5, position.z);
        this.parent.add(mesh);

        // Try to get the loaded model
        if (BONUS_BOX_MODEL) {
            // Clone the loaded model
            const clone = BONUS_BOX_MODEL.clone();
            mesh.add(clone);
            
            // Add golden glow effect
            const glowGeometry = new THREE.SphereGeometry(4, 16, 16);
            const glowMaterial = new THREE.MeshBasicMaterial({
                color: 0xffcc00,
                transparent: true,
                opacity: 0.3,
                side: THREE.BackSide,
            });
            const glow = new THREE.Mesh(glowGeometry, glowMaterial);
            glow.scale.set(1.2, 1.2, 1.2);
            mesh.add(glow);
            
            console.log(`[LootSystem] Spawned loot ${id} with loaded model`);
        } else {
            // Model still loading - add placeholder and replace when ready
            console.log(`[LootSystem] Model not ready, spawning ${id} with placeholder`);
            const placeholder = this.createGlowingBox();
            placeholder.name = 'temp_placeholder';
            mesh.add(placeholder);
            
            // Wait for model and replace
            loadBonusBoxModel().then((model) => {
                const ph = mesh.getObjectByName('temp_placeholder');
                if (ph) {
                    mesh.remove(ph);
                    // Dispose placeholder
                    if ((ph as THREE.Mesh).geometry) (ph as THREE.Mesh).geometry.dispose();
                    if ((ph as THREE.Mesh).material) {
                        const mat = (ph as THREE.Mesh).material;
                        if (Array.isArray(mat)) mat.forEach(m => m.dispose());
                        else (mat as THREE.Material).dispose();
                    }
                }
                const clone = model.clone();
                mesh.add(clone);
                
                // Add golden glow effect
                const glowGeometry = new THREE.SphereGeometry(4, 16, 16);
                const glowMaterial = new THREE.MeshBasicMaterial({
                    color: 0xffcc00,
                    transparent: true,
                    opacity: 0.3,
                    side: THREE.BackSide,
                });
                const glow = new THREE.Mesh(glowGeometry, glowMaterial);
                glow.scale.set(1.2, 1.2, 1.2);
                mesh.add(glow);
                
                console.log(`[LootSystem] Replaced placeholder for ${id}`);
            }).catch(() => {
                console.log(`[LootSystem] Keeping placeholder for ${id}`);
            });
        }

        const lootBox: LootBox = {
            id,
            position: { ...position, y: 5 },
            mesh,
            credits,
            uridium,
            ammo,
            createdAt: Date.now(),
            lifetime: 60000,
            isBeingCollected: false,
            collectionStartTime: null,
            collectionDuration: 1500,
        };

        this.lootBoxes.set(id, lootBox);
    }

    private createGlowingBox(): THREE.Mesh {
        // Simple glowing placeholder - will be replaced
        const geo = new THREE.BoxGeometry(5, 5, 5);
        const mat = new THREE.MeshStandardMaterial({
            color: 0xffaa00,
            emissive: 0xff8800,
            emissiveIntensity: 0.5,
            metalness: 0.8,
            roughness: 0.2,
        });
        return new THREE.Mesh(geo, mat);
    }

    handleLootClick(clickPosition: Vector3D): { lootId: string; targetPosition: Vector3D } | null {
        const clickRadius = 25; // Slightly larger click detection for better UX

        for (const [id, loot] of this.lootBoxes) {
            if (loot.isBeingCollected) continue;

            const dx = clickPosition.x - loot.position.x;
            const dz = clickPosition.z - loot.position.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            if (distance < clickRadius) {
                this.pendingCollection = {
                    lootId: id,
                    targetPosition: { x: loot.position.x, y: 0, z: loot.position.z },
                };
                // Return EXACT loot position
                return { lootId: id, targetPosition: { x: loot.position.x, y: 0, z: loot.position.z } };
            }
        }

        return null;
    }

    checkCollection(playerPosition: Vector3D, playerMesh: THREE.Object3D): void {
        if (!this.pendingCollection) return;

        const loot = this.lootBoxes.get(this.pendingCollection.lootId);
        if (!loot) {
            this.pendingCollection = null;
            return;
        }

        const dx = playerPosition.x - loot.position.x;
        const dz = playerPosition.z - loot.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance < 15 && !loot.isBeingCollected) {
            loot.isBeingCollected = true;
            loot.collectionStartTime = Date.now();

            if (this.onCollectionStart) {
                this.onCollectionStart(loot, playerMesh);
            }
        }
    }

    cancelPendingCollection(): void {
        this.pendingCollection = null;
    }

    getPendingCollection(): PendingCollection | null {
        return this.pendingCollection;
    }

    private collectLoot(loot: LootBox): void {
        this.parent.remove(loot.mesh);
        this.lootBoxes.delete(loot.id);

        if (this.pendingCollection?.lootId === loot.id) {
            this.pendingCollection = null;
        }

        eventBus.emit('loot:collected', {
            credits: loot.credits,
            uridium: loot.uridium,
            ammo: loot.ammo,
        });

        console.log(`[LootSystem] Collected: ${loot.id} (+${loot.credits} credits)`);
    }

    update(deltaTime: number): void {
        const now = Date.now();

        for (const loot of this.lootBoxes.values()) {
            // Rotate and bob
            loot.mesh.rotation.y += deltaTime * 1.5;
            loot.mesh.position.y = 5 + Math.sin(now * 0.003) * 1.5;

            // Check collection completion
            if (loot.isBeingCollected && loot.collectionStartTime) {
                const elapsed = now - loot.collectionStartTime;

                if (elapsed >= loot.collectionDuration) {
                    this.collectLoot(loot);
                    continue;
                }

                // Shrink during collection
                const progress = elapsed / loot.collectionDuration;
                const scale = 1 - progress * 0.5;
                loot.mesh.scale.setScalar(scale);
            }

            // Remove expired loot
            if (now - loot.createdAt > loot.lifetime) {
                this.parent.remove(loot.mesh);
                this.lootBoxes.delete(loot.id);
            }
        }
    }

    getLootBoxes(): LootBox[] {
        return Array.from(this.lootBoxes.values());
    }

    /**
     * Check if a position is near any loot box (for cursor hover)
     */
    isNearLoot(position: Vector3D, radius: number = 25): boolean {
        for (const loot of this.lootBoxes.values()) {
            if (loot.isBeingCollected) continue;
            const dx = position.x - loot.position.x;
            const dz = position.z - loot.position.z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            if (distance < radius) return true;
        }
        return false;
    }

    /**
     * Get the center position of a loot box near the given coordinates
     */
    getLootPositionAt(position: Vector3D, radius: number = 25): Vector3D | null {
        for (const loot of this.lootBoxes.values()) {
            if (loot.isBeingCollected) continue;
            const dx = position.x - loot.position.x;
            const dz = position.z - loot.position.z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            if (distance < radius) {
                return { x: loot.position.x, y: 0, z: loot.position.z };
            }
        }
        return null;
    }

    clearAll(): void {
        for (const loot of this.lootBoxes.values()) {
            this.parent.remove(loot.mesh);
        }
        this.lootBoxes.clear();
        this.pendingCollection = null;
    }

    dispose(): void {
        this.clearAll();
        eventBus.off(GameEvents.ENTITY_DESTROYED, this.handleEntityDestroyed.bind(this));
    }
}
