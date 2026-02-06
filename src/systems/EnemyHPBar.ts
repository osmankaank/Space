// ================================================
// Enemy HP Bar System - Visual Health Indicators
// ================================================

import * as THREE from 'three';
import type { AIEntity, ShipEntity, TeamType } from '../types';
import { TEAM_COLORS } from '../constants';

interface HPBar {
    entityId: string;
    group: THREE.Group;
    background: THREE.Mesh;
    fill: THREE.Mesh;
    lastDamageTime: number;
}

export class EnemyHPBarManager {
    private parent: THREE.Object3D;
    private hpBars: Map<string, HPBar> = new Map();
    private camera: THREE.Camera;

    // HP bars only visible for a few seconds after taking damage
    private readonly VISIBILITY_DURATION = 5000; // 5 seconds
    private readonly BAR_WIDTH = 20;
    private readonly BAR_HEIGHT = 2;
    private readonly BAR_OFFSET_Y = 25;

    constructor(parent: THREE.Object3D, camera: THREE.Camera) {
        this.parent = parent;
        this.camera = camera;
    }

    /**
     * Update parent container
     */
    setParent(newParent: THREE.Object3D): void {
        this.clearAll();
        this.parent = newParent;
    }

    /**
     * Create or update HP bar for an entity
     */
    showHPBar(entity: ShipEntity): void {
        let hpBar = this.hpBars.get(entity.id);

        if (!hpBar) {
            // Create new HP bar
            hpBar = this.createHPBar(entity);
            this.hpBars.set(entity.id, hpBar);
            this.parent.add(hpBar.group);
        }

        // Update damage time
        hpBar.lastDamageTime = Date.now();

        // Update fill
        this.updateHPBarFill(hpBar, entity);
    }

    /**
     * Create HP bar meshes
     */
    private createHPBar(entity: ShipEntity): HPBar {
        const group = new THREE.Group();

        // Background (dark)
        const bgGeom = new THREE.PlaneGeometry(this.BAR_WIDTH + 2, this.BAR_HEIGHT + 1);
        const bgMaterial = new THREE.MeshBasicMaterial({
            color: 0x111111,
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide,
        });
        const background = new THREE.Mesh(bgGeom, bgMaterial);
        group.add(background);

        // Fill (colored based on health)
        const fillGeom = new THREE.PlaneGeometry(this.BAR_WIDTH, this.BAR_HEIGHT);
        const fillMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
        });
        const fill = new THREE.Mesh(fillGeom, fillMaterial);
        fill.position.z = 0.1;
        group.add(fill);

        // Border
        const borderGeom = new THREE.EdgesGeometry(bgGeom);
        const borderMaterial = new THREE.LineBasicMaterial({
            color: 0x444444,
        });
        const border = new THREE.LineSegments(borderGeom, borderMaterial);
        group.add(border);

        return {
            entityId: entity.id,
            group,
            background,
            fill,
            lastDamageTime: Date.now(),
        };
    }

    /**
     * Update HP bar fill based on health
     */
    private updateHPBarFill(hpBar: HPBar, entity: ShipEntity): void {
        const healthPercent = Math.max(0, entity.health / entity.maxHealth);

        // Scale fill
        hpBar.fill.scale.x = healthPercent;
        hpBar.fill.position.x = (healthPercent - 1) * (this.BAR_WIDTH / 2);

        // Color based on health
        const material = hpBar.fill.material as THREE.MeshBasicMaterial;
        if (healthPercent > 0.6) {
            material.color.setHex(0x00ff00); // Green
        } else if (healthPercent > 0.3) {
            material.color.setHex(0xffff00); // Yellow
        } else {
            material.color.setHex(0xff0000); // Red
        }
    }

    /**
     * Update all HP bars (position, visibility)
     */
    update(entities: ShipEntity[]): void {
        const now = Date.now();

        // Update existing HP bars
        for (const [entityId, hpBar] of this.hpBars) {
            // Find corresponding entity
            const entity = entities.find(e => e.id === entityId);

            if (!entity || !entity.isActive) {
                // Entity no longer exists
                this.removeHPBar(entityId);
                continue;
            }

            // Check visibility timeout
            const timeSinceDamage = now - hpBar.lastDamageTime;
            if (timeSinceDamage > this.VISIBILITY_DURATION) {
                hpBar.group.visible = false;
                continue;
            }

            // Show and position
            hpBar.group.visible = true;
            hpBar.group.position.set(
                entity.position.x,
                entity.position.y + this.BAR_OFFSET_Y,
                entity.position.z
            );

            // Make bar face camera (billboarding)
            hpBar.group.lookAt(this.camera.position);

            // Fade out near end of visibility
            const fadeStart = this.VISIBILITY_DURATION * 0.7;
            if (timeSinceDamage > fadeStart) {
                const fadeProgress = (timeSinceDamage - fadeStart) / (this.VISIBILITY_DURATION - fadeStart);
                const opacity = 1 - fadeProgress;
                (hpBar.background.material as THREE.MeshBasicMaterial).opacity = 0.8 * opacity;
                (hpBar.fill.material as THREE.MeshBasicMaterial).opacity = 0.9 * opacity;
            }
        }
    }

    /**
     * Remove HP bar for entity
     */
    removeHPBar(entityId: string): void {
        const hpBar = this.hpBars.get(entityId);
        if (hpBar) {
            this.parent.remove(hpBar.group);
            hpBar.group.traverse((child) => {
                if (child instanceof THREE.Mesh) {
                    child.geometry.dispose();
                    (child.material as THREE.Material).dispose();
                }
            });
            this.hpBars.delete(entityId);
        }
    }

    /**
     * Trigger HP bar to show (called when enemy takes damage)
     */
    onEntityDamaged(entity: ShipEntity): void {
        this.showHPBar(entity);
    }

    /**
     * Clear all HP bars
     */
    clearAll(): void {
        for (const entityId of this.hpBars.keys()) {
            this.removeHPBar(entityId);
        }
    }

    /**
     * Cleanup
     */
    dispose(): void {
        this.clearAll();
    }
}
