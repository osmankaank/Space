// ================================================
// Scene Manager: three.js scene, 45° follow camera, wheel zoom,
// smooth Supercruise scale, Hyperspace FOV/shake & RoomEnvironment IBL
// ================================================

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const CAMERA_ANGLE = 37;
const BASE_FOV = 50;

export class SceneManager {
    public scene: THREE.Scene = null!;
    public camera: THREE.PerspectiveCamera = null!;
    public renderer: THREE.WebGLRenderer = null!;

    private isInitialized = false;
    private currentZoom = 450;
    private targetZoom = 450;
    private minZoom = 60;
    private maxZoom = 450;
    private scScale = 1;
    private targetScScale = 1;
    private fovEk = 0;
    private shake = 0;
    private shakeT = 0;
    private pixelRatioCap = 2;
    private resizeListeners: ((w: number, h: number, dpr: number) => void)[] = [];

    init(canvas: HTMLCanvasElement): void {
        if (this.isInitialized) return;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x020204);

        // Far clip is large for the 60k-unit orbital star system & distant sky layer.
        this.camera = new THREE.PerspectiveCamera(BASE_FOV, window.innerWidth / window.innerHeight, 1, 260000);
        this.placeCamera(0, 0);

        this.renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: false, // VfxPipeline kendi MSAA render target'ından blit eder — arka tampon MSAA gereksiz
            powerPreference: 'high-performance',
            stencil: false,
            depth: true,
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.pixelRatioCap));
        this.renderer.shadowMap.enabled = false;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.25;

        // Neutral PBR studio IBL fallback until HDRI loads (metals/obsidian read richly immediately).
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();

        window.addEventListener('resize', this.onResize);
        canvas.addEventListener('wheel', this.onWheel, { passive: false });
        this.isInitialized = true;
    }

    onResizeChange(cb: (w: number, h: number, dpr: number) => void): void {
        this.resizeListeners.push(cb);
    }

    setPixelRatioCap(cap: number): void {
        this.pixelRatioCap = cap;
    }

    setZoomLimits(min: number, max: number, initial?: number): void {
        this.minZoom = min;
        this.maxZoom = max;
        if (initial !== undefined) this.currentZoom = Math.max(min, Math.min(max, initial));
        this.setZoom(initial ?? this.targetZoom);
    }

    /** Supercruise dynamic camera scale (1.0 in normal space, 1.4..2.4 in SC). Never alters user's 50-350 zoom. */
    setSupercruiseScale(mult: number): void {
        this.targetScScale = Math.max(1, Math.min(3.2, mult));
    }

    /** Hyperspace anticipation FOV breathe & arrival camera shake. */
    setEffects(fovOffset: number, shakeAmp: number): void {
        this.fovEk = fovOffset;
        this.shake = shakeAmp;
    }

    getEffectiveZoom(): number {
        return this.currentZoom * this.scScale;
    }

    followTarget(target: THREE.Vector3, dt = 1 / 60): void {
        const k = Math.min(1, dt * 8);
        this.currentZoom += (this.targetZoom - this.currentZoom) * k;
        this.scScale += (this.targetScScale - this.scScale) * Math.min(1, dt * 4);
        const wantFov = BASE_FOV + this.fovEk;
        if (Math.abs(this.camera.fov - wantFov) > 0.02) {
            this.camera.fov += (wantFov - this.camera.fov) * Math.min(1, dt * 10);
            this.camera.updateProjectionMatrix();
        }
        this.shakeT += dt * 42;
        this.placeCamera(target.x, target.z);
    }

    render(): void {
        this.renderer.render(this.scene, this.camera);
    }

    private placeCamera(x: number, z: number): void {
        const angleRad = (CAMERA_ANGLE * Math.PI) / 180;
        const h = this.currentZoom * this.scScale;
        const sx = this.shake > 0.01 ? Math.sin(this.shakeT * 1.3) * this.shake * h * 0.015 : 0;
        const sz = this.shake > 0.01 ? Math.cos(this.shakeT * 1.7) * this.shake * h * 0.015 : 0;
        this.camera.position.set(x + sx, h, z + h * Math.tan(angleRad) * 1.25 + sz);
        this.camera.lookAt(x, 0, z);
    }

    private setZoom(zoom: number): void {
        this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    }

    private onWheel = (event: WheelEvent): void => {
        event.preventDefault();
        const zoomSpeed = (this.maxZoom - this.minZoom) / 8;
        this.setZoom(this.targetZoom + (event.deltaY > 0 ? zoomSpeed : -zoomSpeed));
    };

    private onResize = (): void => {
        const w = window.innerWidth, h = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio, this.pixelRatioCap);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
        this.renderer.setPixelRatio(dpr);
        for (const cb of this.resizeListeners) cb(w, h, dpr);
    };
}

export const sceneManager = new SceneManager();
