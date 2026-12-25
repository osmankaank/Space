// ================================================
// Scene Manager: three.js scene, 45° follow camera, wheel zoom,
// smooth Supercruise scale, Hyperspace FOV/shake. Lights live in src/oyun/isik.ts.
// ================================================

import * as THREE from 'three';
import { Sarsinti, sarsintiAyari } from '../vfx/sarsinti';

const CAMERA_ANGLE = 37;
const BASE_FOV = 50;

export class SceneManager {
    public scene: THREE.Scene = null!;
    public camera: THREE.PerspectiveCamera = null!;
    public renderer: THREE.WebGLRenderer = null!;

    private isInitialized = false;
    private currentZoom = 450;
    private sinemaZoom: { bas: number; son: number; sure: number; t: number } | null = null;
    private targetZoom = 450;
    private minZoom = 60;
    private maxZoom = 450;
    private scScale = 1;
    private targetScScale = 1;
    private fovEk = 0;
    /** Vuruş ve patlama sarsıntısı; ayarı oyuncunun. */
    readonly sarsinti = new Sarsinti();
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
        this.sarsinti.carpan = sarsintiAyari() / 100;

        this.renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: false, // VfxPipeline kendi MSAA render target'ından blit eder — arka tampon MSAA gereksiz
            powerPreference: 'high-performance',
            stencil: false,
            depth: true,
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.pixelRatioCap));
        this.renderer.shadowMap.enabled = true;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.NoToneMapping;   // ton eşleme VfxPipeline'da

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

    get hedefZoom(): number { return this.targetZoom; }

    /** En uzak sınır değişir (gemi büyüdü); en uzaktaysa kamera da yeni sınıra çekilir. */
    enUzak(max: number): void {
        if (max === this.maxZoom) return;
        const uctaydi = this.targetZoom >= this.maxZoom - 1;
        this.maxZoom = max;
        this.setZoom(uctaydi ? max : this.targetZoom);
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

    /** Kamera `bas` yakınlığından `son`a `sure` sn'de yumuşakça gider; tekerlek çevrilince biter. */
    sinema(bas: number, son: number, sure: number): void {
        this.sinemaZoom = { bas, son, sure, t: 0 };
        this.setZoom(son);
    }

    followTarget(target: THREE.Vector3, dt = 1 / 60): void {
        const s = this.sinemaZoom;
        if (s) {
            s.t = Math.min(s.sure, s.t + dt);
            this.currentZoom = s.bas + (s.son - s.bas) * THREE.MathUtils.smootherstep(s.t, 0, s.sure);
            if (s.t >= s.sure) this.sinemaZoom = null;
        } else this.currentZoom += (this.targetZoom - this.currentZoom) * Math.min(1, dt * 8);
        this.scScale += (this.targetScScale - this.scScale) * Math.min(1, dt * 4);
        const wantFov = BASE_FOV + this.fovEk;
        if (Math.abs(this.camera.fov - wantFov) > 0.02) {
            this.camera.fov += (wantFov - this.camera.fov) * Math.min(1, dt * 10);
            this.camera.updateProjectionMatrix();
        }
        this.shakeT += dt * 42;
        this.placeCamera(target.x, target.z, this.sarsinti.adim(dt));
    }

    render(): void {
        this.renderer.render(this.scene, this.camera);
    }

    private placeCamera(x: number, z: number, s = { x: 0, z: 0 }): void {
        const angleRad = (CAMERA_ANGLE * Math.PI) / 180;
        const h = this.currentZoom * this.scScale;
        const surekli = this.shake > 0.01 ? this.shake * this.sarsinti.carpan * 0.015 : 0;   // sıçrama ve hızlı uçuş titremesi
        const sx = (Math.sin(this.shakeT * 1.3) * surekli + s.x * 0.022) * h;
        const sz = (Math.cos(this.shakeT * 1.7) * surekli + s.z * 0.022) * h;
        this.camera.position.set(x + sx, h, z + h * Math.tan(angleRad) * 1.25 + sz);
        this.camera.lookAt(x, 0, z);
    }

    private setZoom(zoom: number): void {
        this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    }

    private onWheel = (event: WheelEvent): void => {
        event.preventDefault();
        this.sinemaZoom = null;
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
