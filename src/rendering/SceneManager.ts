// ================================================
// Scene Manager: three.js scene, 45° follow camera, wheel zoom
// ================================================

import * as THREE from 'three';

const CAMERA_ANGLE = 45;

export class SceneManager {
    public scene: THREE.Scene = null!;
    public camera: THREE.PerspectiveCamera = null!;
    public renderer: THREE.WebGLRenderer = null!;

    private isInitialized = false;
    private currentZoom = 200;
    private targetZoom = 200;
    private minZoom = 50;
    private maxZoom = 350;
    private pixelRatioCap = 2;

    init(canvas: HTMLCanvasElement): void {
        if (this.isInitialized) return;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x020204);

        // Far clip is large for the distant sky layer.
        this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 1, 200000);
        this.placeCamera(0, 0);

        // No post-processing chain: the driver's MSAA does the antialiasing.
        this.renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: true,
            powerPreference: 'high-performance',
            stencil: false,
            depth: true,
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.pixelRatioCap));
        this.renderer.shadowMap.enabled = false;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.4;

        window.addEventListener('resize', this.onResize);
        canvas.addEventListener('wheel', this.onWheel, { passive: false });
        this.isInitialized = true;
    }

    /** Caps the device pixel ratio; 2× on a HiDPI screen is the biggest cost on a weak GPU. Call before init(). */
    setPixelRatioCap(cap: number): void {
        this.pixelRatioCap = cap;
    }

    setZoomLimits(min: number, max: number, initial?: number): void {
        this.minZoom = min;
        this.maxZoom = max;
        if (initial !== undefined) this.currentZoom = Math.max(min, Math.min(max, initial));
        this.setZoom(initial ?? this.targetZoom);
    }

    /** Locked to the target at a fixed offset; only the zoom eases. */
    followTarget(target: THREE.Vector3): void {
        this.currentZoom += (this.targetZoom - this.currentZoom) * 0.1;
        this.placeCamera(target.x, target.z);
    }

    render(): void {
        this.renderer.render(this.scene, this.camera);
    }

    private placeCamera(x: number, z: number): void {
        const angleRad = (CAMERA_ANGLE * Math.PI) / 180;
        this.camera.position.set(x, this.currentZoom, z + this.currentZoom * Math.tan(angleRad) * 0.8);
        this.camera.lookAt(x, 0, z);
    }

    private setZoom(zoom: number): void {
        this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    }

    private onWheel = (event: WheelEvent): void => {
        event.preventDefault();
        // Speed scales with the range, so the default limits keep their original 50/tick.
        const zoomSpeed = (this.maxZoom - this.minZoom) / 6;
        this.setZoom(this.targetZoom + (event.deltaY > 0 ? zoomSpeed : -zoomSpeed));
    };

    private onResize = (): void => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.pixelRatioCap));
    };
}

export const sceneManager = new SceneManager();
