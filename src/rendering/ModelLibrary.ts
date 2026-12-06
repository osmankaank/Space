import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

class ModelLibrary {
    private static instance: ModelLibrary;
    private loader: GLTFLoader;
    private cache: Map<string, THREE.Group> = new Map();
    private loadingPromises: Map<string, Promise<THREE.Group>> = new Map();

    private constructor() {
        this.loader = new GLTFLoader();
    }

    public static getInstance(): ModelLibrary {
        if (!ModelLibrary.instance) {
            ModelLibrary.instance = new ModelLibrary();
        }
        return ModelLibrary.instance;
    }

    /**
     * Preload multiple models at once
     */
    public async preloadModels(paths: string[]): Promise<void> {
        console.log(`[ModelLibrary] Preloading ${paths.length} models...`);
        
        const promises = paths.map(path => this.loadModel(path).catch(err => {
            console.warn(`[ModelLibrary] Failed to preload: ${path}`, err);
            return null;
        }));
        
        await Promise.all(promises);
        console.log(`[ModelLibrary] Preloading complete. Cached: ${this.cache.size} models`);
    }

    /**
     * Check if a model is cached
     */
    public isModelCached(path: string): boolean {
        return this.cache.has(path);
    }

    /**
     * Loads a model or returns a container that will be populated when loaded.
     * Uses the fallback generator to show something while loading (or on error).
     */
    public createModelContainer(config: { path: string }, fallbackGenerator: () => THREE.Group): THREE.Group {
        const container = new THREE.Group();
        const path = config.path;

        console.log(`[ModelLibrary] Creating container for: ${path}`);

        // 1. If we have the model cached, use it immediately
        if (this.cache.has(path)) {
            console.log(`[ModelLibrary] ✓ Using cached model: ${path}`);
            const model = this.cache.get(path)!.clone();
            container.add(model);
            return container;
        }

        // 2. Add fallback initially
        const fallback = fallbackGenerator();
        fallback.name = 'fallback_model';
        container.add(fallback);
        console.log(`[ModelLibrary] Added fallback for: ${path}`);

        // 3. Load the real model
        this.loadModel(path).then((model) => {
            // Remove ALL children (fallback)
            while (container.children.length > 0) {
                const child = container.children[0];
                container.remove(child);
            }
            
            const clonedModel = model.clone();
            container.add(clonedModel);
            
            console.log(`[ModelLibrary] ✓ Replaced fallback with model: ${path}`);
        }).catch((err) => {
            console.error(`[ModelLibrary] ✗ Failed to load: ${path}`, err);
        });

        return container;
    }

    private async loadModel(path: string): Promise<THREE.Group> {
        // Double check cache in case multiple calls happened quickly
        if (this.cache.has(path)) {
            return this.cache.get(path)!;
        }

        // Deduplicate requests
        if (this.loadingPromises.has(path)) {
            return this.loadingPromises.get(path)!;
        }

        const promise = new Promise<THREE.Group>((resolve, reject) => {
            this.loader.load(
                path,
                (gltf: any) => {
                    const model = gltf.scene;
                    
                    // Setup standard properties
                    model.traverse((child: any) => {
                        if ((child as THREE.Mesh).isMesh) {
                            child.castShadow = true;
                            child.receiveShadow = true;
                            
                            // Ensure materials are handled correctly if needed
                            if (child.material) {
                                // Sometimes encoding issues happen, but in recent Three.js it's automatic often
                                (child.material as THREE.Material).needsUpdate = true;
                            }
                        }
                    });

                    this.cache.set(path, model);
                    resolve(model);
                },
                undefined, // progress
                (error: any) => {
                    reject(error);
                }
            );
        });

        this.loadingPromises.set(path, promise);
        
        try {
            return await promise;
        } catch (e) {
            this.loadingPromises.delete(path); // Allow retrying if it failed
            throw e;
        }
    }
}

export const modelLibrary = ModelLibrary.getInstance();
