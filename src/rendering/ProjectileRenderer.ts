// ================================================
// Projectile Renderer - InstancedMesh Optimization
// ================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ProjectileEntity } from '../types';
import { MAX_PROJECTILES } from '../constants';

export class ProjectileRenderer {
    private parent: THREE.Object3D;
    private laserInstancedMesh: THREE.InstancedMesh | null = null;
    private rocketInstancedMesh: THREE.InstancedMesh | null = null;

    private laserDummy: THREE.Object3D;
    private rocketDummy: THREE.Object3D;

    private activeLasers: Map<string, number> = new Map();
    private activeRockets: Map<string, number> = new Map();

    private laserIndex = 0;
    private rocketIndex = 0;

    private isInitialized = false;

    constructor(parent: THREE.Object3D) {
        this.parent = parent;
        this.laserDummy = new THREE.Object3D();
        this.rocketDummy = new THREE.Object3D();
    }

    /**
     * Update parent container
     */
    setParent(newParent: THREE.Object3D): void {
        if (this.laserInstancedMesh) {
            this.parent.remove(this.laserInstancedMesh);
            newParent.add(this.laserInstancedMesh);
        }
        if (this.rocketInstancedMesh) {
            this.parent.remove(this.rocketInstancedMesh);
            newParent.add(this.rocketInstancedMesh);
        }
        this.parent = newParent;
    }

    /**
     * Initialize the projectile renderer
     */
    init(): void {
        if (this.isInitialized) return;

        this.createLaserInstancedMesh();
        this.createRocketInstancedMesh();

        this.isInitialized = true;
    }

    /**
     * Create instanced mesh for lasers
     */
    private createLaserInstancedMesh(): void {
        // Laser geometry - THICK 0.6 radius as requested
        const geometry = new THREE.CylinderGeometry(0.6, 0.6, 6, 8);
        geometry.rotateX(Math.PI / 2); // Point forward

        // Material with emissive glow effect
        const material = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true, // Transparent for bloom/glow
            opacity: 1.0,
            blending: THREE.AdditiveBlending, // Key for glow look
            depthWrite: false, // Prevent self-occlusion artifacts with additive blending
        });

        // Note: Actual color is set via instanceColor

        this.laserInstancedMesh = new THREE.InstancedMesh(
            geometry,
            material,
            MAX_PROJECTILES
        );
        this.laserInstancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.laserInstancedMesh.frustumCulled = false;

        // Hide all instances initially
        for (let i = 0; i < MAX_PROJECTILES; i++) {
            this.laserDummy.position.set(0, -10000, 0);
            this.laserDummy.updateMatrix();
            this.laserInstancedMesh.setMatrixAt(i, this.laserDummy.matrix);
        }
        this.laserInstancedMesh.instanceMatrix.needsUpdate = true;

        this.parent.add(this.laserInstancedMesh);
    }

    /**
     * Create instanced mesh for rockets
     */
    /**
     * Create instanced mesh for rockets
     */
    private createRocketInstancedMesh(): void {
        // Rocket geometry - detailed body (cylinder + nose + fins)
        const body = new THREE.CylinderGeometry(0.7, 0.7, 4.2, 10);
        body.translate(0, 0, -0.4);

        const nose = new THREE.ConeGeometry(0.8, 1.6, 12);
        nose.translate(0, 0, 2.2);

        const fin1 = new THREE.BoxGeometry(0.2, 1.0, 1.0);
        fin1.translate(0.9, 0, -1.2);
        const fin2 = fin1.clone();
        fin2.rotateZ(Math.PI / 2);

        const fin3 = fin1.clone();
        fin3.translate(-1.8, 0, 0);
        const fin4 = fin2.clone();
        fin4.translate(-1.8, 0, 0);

        const geometry = mergeGeometries(
            [body, nose, fin1, fin2, fin3, fin4],
            true
        );
        if (!geometry) {
            throw new Error('Failed to build rocket geometry');
        }
        geometry.rotateX(-Math.PI / 2); // Point forward

        const material = new THREE.MeshBasicMaterial({
            color: 0xff7a1a,
        });

        this.rocketInstancedMesh = new THREE.InstancedMesh(
            geometry,
            material,
            100 // Fewer rockets
        );
        this.rocketInstancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.rocketInstancedMesh.frustumCulled = false;

        // Hide all instances initially
        for (let i = 0; i < 100; i++) {
            this.rocketDummy.position.set(0, -10000, 0);
            this.rocketDummy.updateMatrix();
            this.rocketInstancedMesh.setMatrixAt(i, this.rocketDummy.matrix);
        }
        this.rocketInstancedMesh.instanceMatrix.needsUpdate = true;

        this.parent.add(this.rocketInstancedMesh);
    }

    /**
     * Add a laser projectile
     */
    /**
     * Add a laser projectile
     */
    addLaser(projectile: ProjectileEntity): void {
        if (!this.laserInstancedMesh) return;

        const index = this.laserIndex % MAX_PROJECTILES;
        this.activeLasers.set(projectile.id, index);
        this.laserIndex++;

        // Set color based on ammo variant
        let colorHex = 0xffff00; // Default
        switch (projectile.variant) {
            case 1: colorHex = 0x00ff00; break; // Green (x1)
            case 2: colorHex = 0x0000ff; break; // Blue (x2)
            case 3: colorHex = 0xff00ff; break; // Pink (x3)
            case 4: colorHex = 0xffa500; break; // Orange (x4)
            default:
                // Fallback to team color (direct hex values)
                colorHex = projectile.team === 'earth' ? 0x3498db : 0xe74c3c;
        }

        const color = new THREE.Color(colorHex);
        this.laserInstancedMesh.setColorAt(index, color);
        if (this.laserInstancedMesh.instanceColor) {
            this.laserInstancedMesh.instanceColor.needsUpdate = true;
        }

        this.updateLaserPosition(projectile);
    }

    /**
     * Add a rocket projectile
     */
    addRocket(projectile: ProjectileEntity): void {
        if (!this.rocketInstancedMesh) return;

        const index = this.rocketIndex % 100;
        this.activeRockets.set(projectile.id, index);
        this.rocketIndex++;

        this.updateRocketPosition(projectile);
    }

    /**
     * Update laser position
     */
    /**
     * Update laser position
     */
    updateLaserPosition(projectile: ProjectileEntity): void {
        if (!this.laserInstancedMesh) return;

        const index = this.activeLasers.get(projectile.id);
        if (index === undefined) return;

        // Scale based on variant (x4 is thicker)
        let scale = 1;
        if (projectile.variant === 4) scale = 4.0; // Thick x4 (0.1base * 4 = 0.4)
        else if (projectile.variant === 3) scale = 2.5;
        else if (projectile.variant === 2) scale = 1.5;

        this.laserDummy.scale.set(scale, scale, 1);

        this.laserDummy.position.set(
            projectile.position.x,
            projectile.position.y + 2,
            projectile.position.z
        );

        // Rotate to face direction of travel
        const angle = Math.atan2(projectile.direction.x, projectile.direction.z);
        this.laserDummy.rotation.y = angle;

        this.laserDummy.updateMatrix();
        this.laserInstancedMesh.setMatrixAt(index, this.laserDummy.matrix);
        this.laserInstancedMesh.instanceMatrix.needsUpdate = true;
    }

    /**
     * Update rocket position
     */
    updateRocketPosition(projectile: ProjectileEntity): void {
        if (!this.rocketInstancedMesh) return;

        const index = this.activeRockets.get(projectile.id);
        if (index === undefined) return;

        this.rocketDummy.position.set(
            projectile.position.x,
            projectile.position.y + 2,
            projectile.position.z
        );

        const angle = Math.atan2(projectile.direction.x, projectile.direction.z);
        this.rocketDummy.rotation.y = angle;

        this.rocketDummy.updateMatrix();
        this.rocketInstancedMesh.setMatrixAt(index, this.rocketDummy.matrix);
        this.rocketInstancedMesh.instanceMatrix.needsUpdate = true;
    }

    /**
     * Remove a laser
     */
    removeLaser(id: string): void {
        if (!this.laserInstancedMesh) return;

        const index = this.activeLasers.get(id);
        if (index === undefined) return;

        // Move off-screen
        this.laserDummy.position.set(0, -10000, 0);
        this.laserDummy.updateMatrix();
        this.laserInstancedMesh.setMatrixAt(index, this.laserDummy.matrix);
        this.laserInstancedMesh.instanceMatrix.needsUpdate = true;

        this.activeLasers.delete(id);
    }

    /**
     * Remove a rocket
     */
    removeRocket(id: string): void {
        if (!this.rocketInstancedMesh) return;

        const index = this.activeRockets.get(id);
        if (index === undefined) return;

        this.rocketDummy.position.set(0, -10000, 0);
        this.rocketDummy.updateMatrix();
        this.rocketInstancedMesh.setMatrixAt(index, this.rocketDummy.matrix);
        this.rocketInstancedMesh.instanceMatrix.needsUpdate = true;

        this.activeRockets.delete(id);
    }

    /**
     * Update all projectiles
     */
    updateAll(projectiles: ProjectileEntity[]): void {
        for (const projectile of projectiles) {
            if (projectile.type === 'projectile') {
                this.updateLaserPosition(projectile);
            } else if (projectile.type === 'rocket') {
                this.updateRocketPosition(projectile);
            }
        }
    }

    /**
     * Get active laser count
     */
    getActiveLaserCount(): number {
        return this.activeLasers.size;
    }

    /**
     * Get active rocket count
     */
    getActiveRocketCount(): number {
        return this.activeRockets.size;
    }

    /**
     * Cleanup
     */
    /**
     * Cleanup
     */
    dispose(): void {
        if (this.laserInstancedMesh) {
            this.laserInstancedMesh.geometry.dispose();
            (this.laserInstancedMesh.material as THREE.Material).dispose();
            this.parent.remove(this.laserInstancedMesh);
        }
        if (this.rocketInstancedMesh) {
            this.rocketInstancedMesh.geometry.dispose();
            (this.rocketInstancedMesh.material as THREE.Material).dispose();
            this.parent.remove(this.rocketInstancedMesh);
        }
        this.activeLasers.clear();
        this.activeRockets.clear();
    }
}
