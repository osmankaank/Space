// ================================================
// Damage Number System
// ================================================

import { eventBus } from '../core/EventBus';
import * as THREE from 'three';

export interface DamageEvent {
    targetId: string;
    position: { x: number; y: number; z: number };
    amount: number;
    isCrit: boolean;
    type: 'damage' | 'heal' | 'shield';
}

export class DamageNumberSystem {
    private container: HTMLElement | null = null;
    private camera: THREE.Camera | null = null;
    private activeNumbers: {
        element: HTMLElement;
        position: THREE.Vector3;
        startTime: number;
    }[] = [];

    private isInitialized = false;

    constructor() { }

    init(camera: THREE.Camera): void {
        if (this.isInitialized) return;

        this.container = document.getElementById('damage-numbers');
        this.camera = camera;

        eventBus.on('damage_occurred', (data: DamageEvent) => this.spawnNumber(data));

        this.isInitialized = true;
    }

    update(): void {
        if (!this.camera || !this.container) return;

        const now = performance.now();
        const removeIndices: number[] = [];

        // Update positions
        this.activeNumbers.forEach((item, index) => {
            // Project world position to screen
            const vector = item.position.clone();
            // Upward drift animation is handled by CSS mostly, but we update screen pos here
            // We can add a slight Y offset based on time if we want logic-based drift
            // vector.y += (now - item.startTime) / 500; 

            vector.project(this.camera!);

            const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
            const y = (-(vector.y * 0.5) + 0.5) * window.innerHeight;

            // Hide if behind camera
            if (vector.z > 1) {
                item.element.style.display = 'none';
            } else {
                item.element.style.display = 'block';
                // Center the element
                item.element.style.left = `${x}px`;
                item.element.style.top = `${y}px`;
                // Use transform for smoother movement if needed, but absolute pos is fine for text
                item.element.style.transform = `translate(-50%, -50%)`;
            }

            // check timeout (animation duration)
            if (now - item.startTime > 1000) {
                removeIndices.push(index);
                item.element.remove();
            }
        });

        // Cleanup
        for (let i = removeIndices.length - 1; i >= 0; i--) {
            this.activeNumbers.splice(removeIndices[i], 1);
        }
    }

    private spawnNumber(data: DamageEvent): void {
        if (!this.container) return;

        const el = document.createElement('div');
        el.className = 'damage-number';
        if (data.isCrit) el.classList.add('crit');
        if (data.type === 'heal') el.classList.add('heal');

        el.textContent = Math.round(data.amount).toString();

        // Start hidden until update positions
        el.style.display = 'none';

        this.container.appendChild(el);

        this.activeNumbers.push({
            element: el,
            position: new THREE.Vector3(data.position.x, data.position.y, data.position.z),
            startTime: performance.now()
        });
    }
}

export const damageNumberSystem = new DamageNumberSystem();
