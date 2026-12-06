// ================================================
// Input Manager - Handles Mouse & Keyboard Input (UPDATED)
// ================================================

import * as THREE from 'three';
import { eventBus, GameEvents } from './EventBus';
import type { InputState, Vector2D, Vector3D } from '../types';

// Cursor check callback type
type CursorCheckCallback = (worldPos: Vector3D) => 'enemy' | 'loot' | null;

export class InputManager {
    private state: InputState;
    private canvas: HTMLCanvasElement;
    private camera: THREE.Camera;
    private raycaster: THREE.Raycaster;
    private groundPlane: THREE.Plane;
    private isInitialized = false;

    // Hold-to-move tracking
    private holdMoveInterval: number | null = null;
    private readonly HOLD_MOVE_RATE = 50; // ms between updates
    
    // Cursor change callback
    private cursorCheckCallback: CursorCheckCallback | null = null;
    private currentCursor: string = 'default';

    constructor() {
        this.state = {
            mousePosition: { x: 0, y: 0 },
            isMouseDown: false,
            isRightMouseDown: false,
            clickPosition: null,
            keys: new Set(),
            lastClickTime: 0,
        };
        this.raycaster = new THREE.Raycaster();
        this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        this.canvas = null!;
        this.camera = null!;
    }

    /**
     * Initialize input manager with canvas and camera
     */
    init(canvas: HTMLCanvasElement, camera: THREE.Camera): void {
        if (this.isInitialized) return;

        this.canvas = canvas;
        this.camera = camera;
        this.bindEvents();
        this.isInitialized = true;
    }

    /**
     * Bind event listeners
     */
    private bindEvents(): void {
        // Mouse events
        this.canvas.addEventListener('mousedown', this.onMouseDown);
        
        // Window-level events to handle UI overlays and drag-out
        window.addEventListener('mousemove', this.onMouseMove);
        window.addEventListener('mouseup', this.onMouseUp);
        
        this.canvas.addEventListener('contextmenu', this.onContextMenu);

        // Keyboard events
        window.addEventListener('keydown', this.onKeyDown);
        window.addEventListener('keyup', this.onKeyUp);
        // Pencere odağı kaçarken basılı tuşun keyup'ı gelmez; tuş "basılı"
        // takılır ve sonraki basışlar hiç olay üretmezdi (BOŞLUK ateş etmiyordu).
        window.addEventListener('blur', () => this.state.keys.clear());

        // Prevent default behaviors
        this.canvas.addEventListener('selectstart', this.preventDefault);
    }

    private preventDefault = (e: Event) => e.preventDefault();

    /**
     * Handle mouse move - also updates target when holding
     */
    private onMouseMove = (event: MouseEvent) => {
        const rect = this.canvas.getBoundingClientRect();
        this.state.mousePosition = {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
        };

        const worldPos = this.getWorldPosition(this.state.mousePosition);
        
        // Update cursor based on what's under mouse
        this.updateCursor(worldPos);

        // Continuous move update while holding left button (hold-to-move)
        // Works for both Normal (Movement) and Ctrl (Force Move)
        if (this.state.isMouseDown) {
            this.state.clickPosition = worldPos;

            eventBus.emit(GameEvents.PLAYER_MOVE, {
                targetPosition: worldPos,
                continuous: true,
                ctrlKey: event.ctrlKey // Pass key state
            });
        }
    };
    
    /**
     * Set cursor check callback (called from main.ts)
     */
    setCursorCheckCallback(callback: CursorCheckCallback): void {
        this.cursorCheckCallback = callback;
    }
    
    /**
     * Update cursor style based on what's under mouse
     */
    private updateCursor(worldPos: Vector3D): void {
        if (!this.cursorCheckCallback) return;
        
        const hoverType = this.cursorCheckCallback(worldPos);
        let newCursor = 'default';
        
        if (hoverType === 'enemy') {
            newCursor = 'crosshair';
        } else if (hoverType === 'loot') {
            newCursor = 'grab';
        }
        
        if (newCursor !== this.currentCursor) {
            this.currentCursor = newCursor;
            this.canvas.style.cursor = newCursor;
        }
    }

    /**
     * Handle mouse down
     */
    private onMouseDown = (event: MouseEvent) => {
        if (event.button === 0) {
            this.state.isMouseDown = true;
            this.state.lastClickTime = Date.now();

            const worldPos = this.getWorldPosition(this.state.mousePosition);
            this.state.clickPosition = worldPos;

            // Updated Control Scheme:
            // Ctrl+Click: Force Movement & Cancel Attack
            // Left Click: Context Action (Attack Enemy, Collect Loot, Move if Empty)
            if (event.ctrlKey) {
                 eventBus.emit(GameEvents.PLAYER_MOVE, {
                    targetPosition: worldPos,
                    continuous: false,
                    ctrlKey: true
                });
            } else {
                // Interact / Attack
                eventBus.emit(GameEvents.INPUT_CLICK, {
                    screenPosition: { ...this.state.mousePosition },
                    worldPosition: worldPos,
                    shiftKey: event.shiftKey,
                    ctrlKey: false, 
                });
            }
            
            // Always start hold-to-move monitoring
            // If we are attacking, this might cause us to "chase" the mouse cursor while firing,
            // which is acceptable behavior (kiting).
            // main.ts will decide whether to apply movement.
            this.startHoldToMove();
        } else if (event.button === 2) {
            this.state.isRightMouseDown = true;

            const worldPos = this.getWorldPosition(this.state.mousePosition);
            eventBus.emit(GameEvents.INPUT_RIGHT_CLICK, {
                screenPosition: { ...this.state.mousePosition },
                worldPosition: worldPos,
            });
        }
    };

    /**
     * Start hold-to-move interval
     */
    private startHoldToMove(): void {
        this.stopHoldToMove();

        this.holdMoveInterval = window.setInterval(() => {
            if (this.state.isMouseDown) {
                const worldPos = this.getWorldPosition(this.state.mousePosition);
                this.state.clickPosition = worldPos;
                
                // Get current key state (we can't easily get it here without storing it in state,
                // but let's assume if they were holding Ctrl initially, they might still be. 
                // A better way is to check the cached keys set)
                const isCtrlPressed = this.state.keys.has('control');

                eventBus.emit(GameEvents.PLAYER_MOVE, {
                    targetPosition: worldPos,
                    continuous: true,
                    ctrlKey: isCtrlPressed
                });
            } else {
                this.stopHoldToMove();
            }
        }, this.HOLD_MOVE_RATE);
    }

    /**
     * Stop hold-to-move interval
     */
    private stopHoldToMove(): void {
        if (this.holdMoveInterval !== null) {
            clearInterval(this.holdMoveInterval);
            this.holdMoveInterval = null;
        }
    }

    /**
     * Handle mouse up
     */
    private onMouseUp = (event: MouseEvent) => {
        if (event.button === 0) {
            this.state.isMouseDown = false;
            this.stopHoldToMove();
        } else if (event.button === 2) {
            this.state.isRightMouseDown = false;
        }
    };

    /**
     * Handle context menu (prevent default)
     */
    private onContextMenu = (event: MouseEvent) => {
        event.preventDefault();
    };

    /**
     * Handle key down
     */
    private onKeyDown = (event: KeyboardEvent) => {
        // Ignore if typing in input
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
            return;
        }

        const key = event.key.toLowerCase();

        if (!this.state.keys.has(key)) {
            this.state.keys.add(key);
            eventBus.emit(GameEvents.INPUT_KEY_DOWN, {
                key,
                code: event.code,
                shiftKey: event.shiftKey,
                ctrlKey: event.ctrlKey,
                altKey: event.altKey,
            });

            // Specific interactions
            if (key === 'j') {
                eventBus.emit('sector:portalAttempt', {});
            }
        }

        // Prevent default for game keys
        if (['space', ' ', 'tab', 'j'].includes(key)) {
            event.preventDefault();
        }
    };

    /**
     * Handle key up
     */
    private onKeyUp = (event: KeyboardEvent) => {
        const key = event.key.toLowerCase();
        this.state.keys.delete(key);

        eventBus.emit(GameEvents.INPUT_KEY_UP, {
            key,
            code: event.code,
        });
    };

    /**
     * Get world position from screen position
     */
    getWorldPosition(screenPos: Vector2D): Vector3D {
        // Normalized device coordinates
        const ndc = new THREE.Vector2(
            (screenPos.x / this.canvas.clientWidth) * 2 - 1,
            -(screenPos.y / this.canvas.clientHeight) * 2 + 1
        );

        this.raycaster.setFromCamera(ndc, this.camera);

        const intersectPoint = new THREE.Vector3();
        this.raycaster.ray.intersectPlane(this.groundPlane, intersectPoint);

        return {
            x: intersectPoint.x,
            y: 0,
            z: intersectPoint.z,
        };
    }

    /**
     * Check if key is currently pressed
     */
    isKeyDown(key: string): boolean {
        return this.state.keys.has(key.toLowerCase());
    }

    /**
     * Check if any of the keys is pressed
     */
    isAnyKeyDown(keys: string[]): boolean {
        return keys.some((k) => this.isKeyDown(k));
    }

    /**
     * Get current mouse position
     */
    getMousePosition(): Vector2D {
        return { ...this.state.mousePosition };
    }

    /**
     * Get current mouse world position
     */
    getMouseWorldPosition(): Vector3D {
        return this.getWorldPosition(this.state.mousePosition);
    }

    /**
     * Check if mouse button is down
     */
    isMouseButtonDown(button: 'left' | 'right' = 'left'): boolean {
        return button === 'left' ? this.state.isMouseDown : this.state.isRightMouseDown;
    }

    /**
     * Get input state
     */
    getState(): InputState {
        return { ...this.state };
    }

    /**
     * Cleanup
     */
    dispose(): void {
        this.stopHoldToMove();
        this.canvas.removeEventListener('mousemove', this.onMouseMove);
        this.canvas.removeEventListener('mousedown', this.onMouseDown);
        this.canvas.removeEventListener('mouseup', this.onMouseUp);
        this.canvas.removeEventListener('contextmenu', this.onContextMenu);
        window.removeEventListener('keydown', this.onKeyDown);
        window.removeEventListener('keyup', this.onKeyUp);
    }
}

// Singleton instance
export const inputManager = new InputManager();
