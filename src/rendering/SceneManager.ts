// ================================================
// Scene Manager - Three.js Setup (UPDATED)
// ================================================

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { CAMERA_ANGLE } from '../constants';

// Camera zoom settings
const MIN_ZOOM = 50;  // Closest to ship
const MAX_ZOOM = 350;  // Default far view
const DEFAULT_ZOOM = 200; // Closer default

export class SceneManager {
    public scene: THREE.Scene;
    public camera: THREE.PerspectiveCamera;
    public renderer: THREE.WebGLRenderer;
    public composer: EffectComposer | null = null;
    public envMapIntensity: number = 0.8; // HDRI brightness control
    public hdriRotation: number = 0; // HDRI rotation in radians

    // HDRI Configurable properties
    public hdriSize: number = 15000;
    public hdriInitialRotation: number = 3;
    public hdriPosition: THREE.Vector3 = new THREE.Vector3(0, 0, 0);

    private canvas: HTMLCanvasElement;
    private clock: THREE.Clock;
    private isInitialized = false;
    private hdriTexture: THREE.Texture | null = null;
    private pmremGenerator: THREE.PMREMGenerator | null = null;
    private hdriRotationSpeed = 0.001; // Very slow rotation (radians/sec)
    
    // Skydome for rotating HDRI background
    private skydome: THREE.Mesh | null = null;

    // Zoom state
    private currentZoom: number = DEFAULT_ZOOM;
    private targetZoom: number = DEFAULT_ZOOM;
    private minZoom: number = MIN_ZOOM;
    private maxZoom: number = MAX_ZOOM;
    private postQuality: 'low' | 'high' = 'high';
    private lightingRig: 'default' | 'none' = 'default';
    private pixelRatioCap = 2;

    constructor() {
        this.scene = null!;
        this.camera = null!;
        this.renderer = null!;
        this.canvas = null!;
        this.clock = new THREE.Clock();
    }

    /**
     * Initialize the scene
     */
    init(canvas: HTMLCanvasElement): void {
        if (this.isInitialized) return;

        this.canvas = canvas;

        // Create scene - NO background color (stars will be behind)
        this.scene = new THREE.Scene();
        // Use null/transparent to let starfield show through clearly
        this.scene.background = new THREE.Color(0x020204);

        // Create camera (isometric-style perspective)
        const aspect = window.innerWidth / window.innerHeight;
        // Far clip increased to support large HDRI domes
        this.camera = new THREE.PerspectiveCamera(50, aspect, 1, 200000);
        this.setupCamera();

        // Create renderer (OPTIMIZED)
        const low = this.postQuality === 'low';
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            // 'low': no composer, so the driver's own MSAA does the antialiasing.
            antialias: low,
            powerPreference: 'high-performance',
            stencil: false, // Disable stencil buffer
            depth: true,
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.pixelRatioCap));
        this.renderer.shadowMap.enabled = false;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.4; // Brighter exposure for clear visuals
        // Performance optimizations
        this.renderer.info.autoReset = false;

        // Setup basic lighting (sector-specific lighting is handled by SectorEnvironment)
        this.setupLighting();

        // NOTE: HDRI is no longer loaded here - each sector has its own environment
        // See SectorEnvironment.ts for sector-specific HDRI loading

        // Setup post-processing (skipped entirely on 'low')
        if (!low) this.setupPostProcessing();

        // Handle resize
        window.addEventListener('resize', this.onResize.bind(this));

        // Handle scroll wheel for zoom
        this.canvas.addEventListener('wheel', this.onWheel.bind(this), { passive: false });

        this.isInitialized = true;
        
        // Note: HDRI is now loaded by SectorEnvironment for each sector
        // The scene will start with a dark background until a sector is activated
    }

    /**
     * Setup camera for 2.5D isometric view
     */
    private setupCamera(): void {
        const angleRad = (CAMERA_ANGLE * Math.PI) / 180;
        this.camera.position.set(0, this.currentZoom, this.currentZoom * Math.tan(angleRad) * 0.8);
        this.camera.lookAt(0, 0, 0);
    }

    /**
     * Handle scroll wheel for zoom
     */
    private onWheel(event: WheelEvent): void {
        event.preventDefault();

        // Speed scales with the range, so the default limits keep their original 50/tick.
        const zoomSpeed = (this.maxZoom - this.minZoom) / 6;
        const delta = event.deltaY > 0 ? zoomSpeed : -zoomSpeed;

        this.setZoom(this.targetZoom + delta);
    }

    /**
     * 'low' skips the whole post-processing chain (offscreen MSAA target, bloom,
     * SMAA, output pass) and antialiases with the driver instead. Must be called
     * before init().
     */
    setPostQuality(q: 'low' | 'high'): void {
        this.postQuality = q;
    }

    /**
     * Cap the device pixel ratio. On a HiDPI display the default cap of 2 renders
     * four times the pixels, which is the single biggest cost on a weak GPU.
     * Must be called before init().
     */
    setPixelRatioCap(cap: number): void {
        this.pixelRatioCap = cap;
    }

    /**
     * 'none' skips the built-in light rig so a scene can provide its own
     * (e.g. a star system lit by a single point light). Call before init().
     */
    setLightingRig(rig: 'default' | 'none'): void {
        this.lightingRig = rig;
    }

    /**
     * Widen or narrow the zoom range (large worlds need a much farther camera).
     */
    setZoomLimits(min: number, max: number, initial?: number): void {
        this.minZoom = min;
        this.maxZoom = max;
        if (initial !== undefined) {
            this.currentZoom = Math.max(min, Math.min(max, initial));
        }
        this.setZoom(initial ?? this.targetZoom);
    }

    /**
     * Get current zoom level
     */
    getZoom(): number {
        return this.currentZoom;
    }

    /**
     * Set zoom level
     */
    setZoom(zoom: number): void {
        this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    }

    /**
     * Update HDRI brightness
     */
    setHDRIIntensity(intensity: number): void {
        this.envMapIntensity = intensity;
        if (this.hdriTexture) {
            // Update all materials that use environment map
            this.scene.traverse((obj) => {
                if ((obj as THREE.Mesh).isMesh) {
                    const mesh = obj as THREE.Mesh;
                    if (mesh.material && (mesh.material as any).envMapIntensity !== undefined) {
                        (mesh.material as any).envMapIntensity = intensity;
                    }
                }
            });
        }
    }

    /**
     * Rotate HDRI skydome
     */
    setHDRIRotation(rotation: number): void {
        this.hdriRotation = rotation;
        
        // Rotate the skydome mesh
        if (this.skydome) {
            this.skydome.rotation.y = rotation;
        }
    }

    /**
     * Apply maximum anisotropy filtering to all textures in scene for crisp, sharp appearance
     * Prevents texture shimmering and improves detail at oblique angles
     */
    applyAnisotropyToScene(): void {
        const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
        
        this.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                const mesh = obj as THREE.Mesh;
                const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                
                for (const material of materials) {
                    // Apply anisotropy to all texture maps
                    const textures = [
                        (material as any).map,           // Diffuse/Albedo
                        (material as any).normalMap,     // Normal
                        (material as any).roughnessMap,  // Roughness
                        (material as any).metalnessMap,  // Metalness
                        (material as any).aoMap,         // Ambient Occlusion
                        (material as any).displacementMap, // Displacement
                        (material as any).emissiveMap,   // Emissive
                    ];
                    
                    for (const texture of textures) {
                        if (texture && texture.isTexture) {
                            texture.anisotropy = maxAnisotropy;
                            // Use linear filters for better anisotropic results
                            texture.minFilter = THREE.LinearMipmapLinearFilter;
                            texture.magFilter = THREE.LinearFilter;
                            texture.generateMipmaps = true;
                        }
                    }
                }
            }
        });
        
        console.log(`[SceneManager] Applied ${maxAnisotropy}x anisotropic filtering to all textures`);
    }

    /**
     * Setup post-processing effects with MSAA and high-quality bloom
     */
    private setupPostProcessing(): void {
        // Create WebGLRenderTarget with MSAA (Multi-Sampling Anti-Aliasing)
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        const msaaRenderTarget = new THREE.WebGLRenderTarget(width, height, {
            samples: 4, // 4x MSAA for smooth anti-aliasing
            type: THREE.HalfFloatType, // Use half-float for better precision and performance
            format: THREE.RGBAFormat,
            colorSpace: THREE.SRGBColorSpace,
        });

        // Create composer with MSAA render target
        this.composer = new EffectComposer(this.renderer, msaaRenderTarget);

        // Main render pass
        const renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(renderPass);

        // Smooth, refined UnrealBloom effect (single-phase, soft glow)
        const bloomPass = new UnrealBloomPass(
            new THREE.Vector2(width, height),
            0.3,     // strength - reduced from 0.5 to avoid "nested squares" artifact
            0.4,     // radius - moderate radius for cleaner bloom
            0.85     // threshold - higher threshold to only bloom very bright objects
        );
        this.composer.addPass(bloomPass);

        // SMAA (Subpixel Morphological Anti-Aliasing) for maximum edge smoothness
        const smaaPass = new SMAAPass(width, height);
        this.composer.addPass(smaaPass);

        // Output pass for proper color space
        const outputPass = new OutputPass();
        this.composer.addPass(outputPass);
    }

    /**
     * Setup scene lighting - DarkOrbit style clean, bright illumination
     */
    private setupLighting(): void {
        if (this.lightingRig === 'none') return;
        const low = this.postQuality === 'low';

        // 'low' keeps ambient down so surfaces actually have light and shadow
        // sides; the old values (1.8 / 1.2 / 2.5) flattened everything.
        const ambientLight = new THREE.AmbientLight(0x8090b0, low ? 0.9 : 1.8);
        this.scene.add(ambientLight);

        const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444488, low ? 1.1 : 1.2);
        hemiLight.position.set(0, 1000, 0);
        this.scene.add(hemiLight);

        // Main directional light (sun-like) - strong key light
        const mainLight = new THREE.DirectionalLight(0xffffff, low ? 3.0 : 2.5);
        mainLight.position.set(900, 1400, 700);
        this.scene.add(mainLight);

        if (this.postQuality === 'low') {
            const fill = new THREE.DirectionalLight(0xaabbff, 1.05);
            fill.position.set(-800, 900, -600);
            this.scene.add(fill);
            return;
        }

        // POWERFUL AREA LIGHT from above - makes objects sharp and visible
        const areaLight = new THREE.PointLight(0xffffff, 3.0, 8000);
        areaLight.position.set(0, 3000, 0); // High above the play area
        this.scene.add(areaLight);

        // Secondary fill light for soft shadows
        const fillLight = new THREE.DirectionalLight(0xaabbff, 1.2);
        fillLight.position.set(-500, 800, -500);
        this.scene.add(fillLight);

        // Rim light from behind for edge definition
        const rimLight = new THREE.DirectionalLight(0xffffff, 1.0);
        rimLight.position.set(0, 500, -1000);
        this.scene.add(rimLight);

        // Soft bottom fill to prevent dark undersides
        const bottomLight = new THREE.DirectionalLight(0x8899bb, 0.6);
        bottomLight.position.set(0, -500, 0);
        this.scene.add(bottomLight);
    }

    /**
     * Update camera to follow target position with dynamic zoom
     */
    followTarget(targetPosition: THREE.Vector3, smooth: boolean = true): void {
        // Smooth zoom interpolation
        this.currentZoom += (this.targetZoom - this.currentZoom) * 0.1;

        const angleRad = (CAMERA_ANGLE * Math.PI) / 180;
        
        // Camera position directly follows target with fixed offset
        // NO lerping, NO velocity-based offset - camera is locked to player position
        this.camera.position.set(
            targetPosition.x,
            this.currentZoom,
            targetPosition.z + this.currentZoom * Math.tan(angleRad) * 0.8
        );

        // Look at target directly
        const lookTarget = new THREE.Vector3(targetPosition.x, 0, targetPosition.z);
        this.camera.lookAt(lookTarget);
    }

    /**
     * Handle window resize
     */
    private onResize(): void {
        const width = window.innerWidth;
        const height = window.innerHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.pixelRatioCap));
        
        if (this.composer) {
            this.composer.setSize(width, height);
        }
    }

    /**
     * Add object to scene
     */
    add(object: THREE.Object3D): void {
        this.scene.add(object);
    }

    /**
     * Remove object from scene
     */
    remove(object: THREE.Object3D): void {
        this.scene.remove(object);
    }

    /**
     * Get delta time
     */
    getDeltaTime(): number {
        return this.clock.getDelta();
    }

    /**
     * Get elapsed time
     */
    getElapsedTime(): number {
        return this.clock.getElapsedTime();
    }

    /**
     * Render the scene
     */
    render(): void {
        if (this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.camera);
        }
    }

    /**
     * Update scene-specific animations
     * NOTE: HDRI rotation is now handled per-sector by SectorEnvironment
     */
    update(_deltaTime: number): void {
        // Global HDRI rotation removed - each sector handles its own environment
        // Individual sector updates are handled by SectorManager
    }

    /**
     * Cleanup
     */
    dispose(): void {
        window.removeEventListener('resize', this.onResize.bind(this));
        this.canvas.removeEventListener('wheel', this.onWheel.bind(this));
        if (this.composer) {
            this.composer.dispose();
        }
        this.renderer.dispose();
        this.scene.clear();
    }
}

// Singleton instance
export const sceneManager = new SceneManager();
