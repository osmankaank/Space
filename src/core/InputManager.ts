// ================================================
// Input Manager: turns mouse and keyboard into game events
// ================================================

import * as THREE from 'three';
import { eventBus, GameEvents } from './EventBus';
import type { Vector2D, Vector3D } from '../types';

type CursorCheckCallback = (worldPos: Vector3D) => 'enemy' | 'loot' | null;

export class InputManager {
    private mousePosition: Vector2D = { x: 0, y: 0 };
    private isMouseDown = false;
    private isRightMouseDown = false;
    private keys = new Set<string>();
    private canvas: HTMLCanvasElement = null!;
    private camera: THREE.Camera = null!;
    private raycaster = new THREE.Raycaster();
    private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    private isInitialized = false;

    // Hold-to-move: while the left button is down the target follows the cursor.
    private holdMoveInterval: number | null = null;
    private readonly HOLD_MOVE_RATE = 50; // ms between updates
    // The camera follows the ship, so the cursor's world point slides ahead while the button is down:
    // following it during an ordinary click (~100-200 ms) made the ship stop past the clicked point.
    private readonly HOLD_DELAY = 250;
    private mouseDownAt = 0;

    private cursorCheckCallback: CursorCheckCallback | null = null;
    private currentCursor = 'default';

    /** planeY: height the cursor ray hits. Ships drawn above y=0 must use their own height, or with the
     *  tilted camera the ship stops visibly past the clicked spot. */
    init(canvas: HTMLCanvasElement, camera: THREE.Camera, planeY = 0): void {
        if (this.isInitialized) return;
        this.groundPlane.constant = -planeY;
        this.canvas = canvas;
        this.camera = camera;

        canvas.addEventListener('mousedown', this.onMouseDown);
        // Window-level so UI overlays and dragging off the canvas still end the hold.
        window.addEventListener('mousemove', this.onMouseMove);
        window.addEventListener('mouseup', this.onMouseUp);
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        window.addEventListener('keydown', this.onKeyDown);
        window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
        // Pencere odağı kaçarken basılı tuşun keyup'ı gelmez; tuş "basılı"
        // takılır ve sonraki basışlar hiç olay üretmezdi (BOŞLUK ateş etmiyordu).
        window.addEventListener('blur', () => this.keys.clear());
        canvas.addEventListener('selectstart', (e) => e.preventDefault());
        this.isInitialized = true;
    }

    setCursorCheckCallback(callback: CursorCheckCallback): void {
        this.cursorCheckCallback = callback;
    }

    isKeyDown(key: string): boolean {
        return this.keys.has(key.toLowerCase());
    }

    isMouseButtonDown(button: 'left' | 'right' = 'left'): boolean {
        return button === 'left' ? this.isMouseDown : this.isRightMouseDown;
    }

    private readPosition(event: MouseEvent): void {
        const rect = this.canvas.getBoundingClientRect();
        this.mousePosition = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    private onMouseMove = (event: MouseEvent) => {
        this.readPosition(event);
        const worldPos = this.getWorldPosition(this.mousePosition);
        this.updateCursor(worldPos);
        if (this.isHolding()) {
            eventBus.emit(GameEvents.PLAYER_MOVE, { targetPosition: worldPos, continuous: true, ctrlKey: event.ctrlKey });
        }
    };

    private updateCursor(worldPos: Vector3D): void {
        if (!this.cursorCheckCallback) return;
        const hoverType = this.cursorCheckCallback(worldPos);
        const cursor = hoverType === 'enemy' ? 'crosshair' : hoverType === 'loot' ? 'grab' : 'default';
        if (cursor !== this.currentCursor) {
            this.currentCursor = cursor;
            this.canvas.style.cursor = cursor;
        }
    }

    /** Ctrl+left: force move. Left: context action (attack, loot, or move). Right: its own event. */
    private onMouseDown = (event: MouseEvent) => {
        this.readPosition(event);   // a tap or a refocusing click arrives without a move before it
        const worldPos = this.getWorldPosition(this.mousePosition);
        if (event.button === 0) {
            this.isMouseDown = true;
            this.mouseDownAt = performance.now();
            if (event.ctrlKey) {
                eventBus.emit(GameEvents.PLAYER_MOVE, { targetPosition: worldPos, continuous: false, ctrlKey: true });
            } else {
                eventBus.emit(GameEvents.INPUT_CLICK, {
                    screenPosition: { ...this.mousePosition },
                    worldPosition: worldPos,
                    shiftKey: event.shiftKey,
                    ctrlKey: false,
                });
            }
            // main.ts decides whether the held button moves the ship.
            this.startHoldToMove();
        } else if (event.button === 1) {
            event.preventDefault();   // tarayıcının kaydırma imleci çıkmasın
            eventBus.emit(GameEvents.INPUT_MIDDLE_CLICK, { worldPosition: worldPos });
        } else if (event.button === 2) {
            this.isRightMouseDown = true;
            eventBus.emit(GameEvents.INPUT_RIGHT_CLICK, { screenPosition: { ...this.mousePosition }, worldPosition: worldPos });
        }
    };

    private startHoldToMove(): void {
        this.stopHoldToMove();
        this.holdMoveInterval = window.setInterval(() => {
            if (!this.isMouseDown) return this.stopHoldToMove();
            if (!this.isHolding()) return;
            eventBus.emit(GameEvents.PLAYER_MOVE, {
                targetPosition: this.getWorldPosition(this.mousePosition),
                continuous: true,
                ctrlKey: this.keys.has('control'),
            });
        }, this.HOLD_MOVE_RATE);
    }

    /** Left button held past a click: the target follows the cursor. */
    private isHolding(): boolean {
        return this.isMouseDown && performance.now() - this.mouseDownAt >= this.HOLD_DELAY;
    }

    private stopHoldToMove(): void {
        if (this.holdMoveInterval !== null) {
            clearInterval(this.holdMoveInterval);
            this.holdMoveInterval = null;
        }
    }

    private onMouseUp = (event: MouseEvent) => {
        if (event.button === 0) {
            this.isMouseDown = false;
            this.stopHoldToMove();
        } else if (event.button === 2) {
            this.isRightMouseDown = false;
        }
    };

    private onKeyDown = (event: KeyboardEvent) => {
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
        const key = event.key.toLowerCase();
        if (!this.keys.has(key)) {
            this.keys.add(key);
            eventBus.emit(GameEvents.INPUT_KEY_DOWN, {
                key,
                code: event.code,
                shiftKey: event.shiftKey,
                ctrlKey: event.ctrlKey,
                altKey: event.altKey,
            });
        }
        if ([' ', 'tab', 'alt'].includes(key)) event.preventDefault();
    };

    /** Screen point → point on the y=0 game plane. */
    private getWorldPosition(screenPos: Vector2D): Vector3D {
        const ndc = new THREE.Vector2(
            (screenPos.x / this.canvas.clientWidth) * 2 - 1,
            -(screenPos.y / this.canvas.clientHeight) * 2 + 1
        );
        this.raycaster.setFromCamera(ndc, this.camera);
        const hit = new THREE.Vector3();
        this.raycaster.ray.intersectPlane(this.groundPlane, hit);
        return { x: hit.x, y: 0, z: hit.z };
    }
}

export const inputManager = new InputManager();
