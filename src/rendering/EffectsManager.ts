// ================================================
// Effects: hit sparks and the "move here" ring under a click
// ================================================

import * as THREE from 'three';
import type { Vector3D } from '../types';

interface Spark {
    particles: THREE.Points;
    startTime: number;
    duration: number;
    position: THREE.Vector3;
}

export class EffectsManager {
    private sparks: Spark[] = [];
    private moveIndicator: THREE.Mesh | null = null;

    constructor(private parent: THREE.Object3D) { }

    init(): void {
        if (this.moveIndicator) return;
        this.moveIndicator = new THREE.Mesh(
            new THREE.RingGeometry(3, 5, 16),
            new THREE.MeshBasicMaterial({ color: 0x00ff00, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
        );
        this.moveIndicator.rotation.x = -Math.PI / 2;
        this.moveIndicator.visible = false;
        this.parent.add(this.moveIndicator);
    }

    showMoveIndicator(position: Vector3D): void {
        if (!this.moveIndicator) return;
        this.moveIndicator.position.set(position.x, position.y, position.z);
        this.moveIndicator.visible = true;
        setTimeout(() => {
            if (this.moveIndicator) this.moveIndicator.visible = false;
        }, 1000);
    }

    createHitSpark(position: Vector3D): void {
        const count = 15;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const base = new THREE.Color(0xff6600);
        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            positions[i3] = position.x;
            positions[i3 + 1] = position.y + 2;
            positions[i3 + 2] = position.z;
            const variation = 0.2 + Math.random() * 0.3;
            colors[i3] = base.r + variation;
            colors[i3 + 1] = base.g * variation;
            colors[i3 + 2] = 0;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const particles = new THREE.Points(geometry, new THREE.PointsMaterial({
            size: 0.8, vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending,
        }));
        this.parent.add(particles);
        this.sparks.push({
            particles,
            startTime: performance.now(),
            duration: 400,
            position: new THREE.Vector3(position.x, position.y + 2, position.z),
        });
    }

    update(deltaTime: number): void {
        const now = performance.now();
        for (let i = this.sparks.length - 1; i >= 0; i--) {
            const spark = this.sparks[i];
            const progress = (now - spark.startTime) / spark.duration;
            if (progress >= 1) {
                this.parent.remove(spark.particles);
                spark.particles.geometry.dispose();
                (spark.particles.material as THREE.Material).dispose();
                this.sparks.splice(i, 1);
                continue;
            }
            const positions = spark.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
            const array = positions.array as Float32Array;
            const speed = 30 * deltaTime;
            const dir = new THREE.Vector3();
            for (let j = 0; j < array.length; j += 3) {
                dir.set(array[j] - spark.position.x, array[j + 1] - spark.position.y, array[j + 2] - spark.position.z);
                if (dir.lengthSq() < 0.01) dir.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
                dir.normalize();
                array[j] += dir.x * speed * (1 + Math.random());
                array[j + 1] += dir.y * speed * 0.5;
                array[j + 2] += dir.z * speed * (1 + Math.random());
            }
            positions.needsUpdate = true;
            (spark.particles.material as THREE.PointsMaterial).opacity = 1 - progress;
        }
        if (this.moveIndicator?.visible) this.moveIndicator.scale.setScalar(1 + Math.sin(now * 0.01) * 0.2);
    }
}
