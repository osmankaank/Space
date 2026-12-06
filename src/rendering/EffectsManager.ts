// ================================================
// Effects Manager - Particles & Visual Effects
// ================================================

import * as THREE from 'three';
import type { Vector3D, TeamType } from '../types';
import { TEAM_COLORS } from '../constants';

interface ExplosionEffect {
    particles: THREE.Points;
    startTime: number;
    duration: number;
    position: THREE.Vector3;
}

// Engine Trail - Points that follow the ship
interface EngineTrail {
    entityId: string;
    parentObject: THREE.Object3D;
    offset: THREE.Vector3;
    color: THREE.Color;
    points: THREE.Vector3[];
    line: THREE.Line;
    maxPoints: number;
    updateTimer: number;
}

// Portal teleport effect - spark/electric style
interface TeleportEffect {
    sparks: THREE.Points;
    ring: THREE.Mesh;
    startTime: number;
    duration: number;
    center: THREE.Vector3;
}

// Loot collection effect
interface LootCollectionEffect {
    particles: THREE.Points;
    startTime: number;
    duration: number;
    startPos: THREE.Vector3;
    targetMesh: THREE.Object3D;
    particleProgress: number[];
}

export class EffectsManager {
    private parent: THREE.Object3D;
    private explosions: ExplosionEffect[] = [];
    private targetRing: THREE.Mesh | null = null;
    private moveIndicator: THREE.Mesh | null = null;
    private engineTrails: Map<string, EngineTrail> = new Map();
    private teleportEffects: TeleportEffect[] = [];
    private lootCollectionEffects: LootCollectionEffect[] = [];

    private isInitialized = false;

    constructor(parent: THREE.Object3D) {
        this.parent = parent;
    }

    /**
     * Update parent container
     */
    setParent(newParent: THREE.Object3D): void {
        // Reparent persistent effects that should follow between sectors
        if (this.targetRing) {
            this.parent.remove(this.targetRing);
            newParent.add(this.targetRing);
        }
        if (this.moveIndicator) {
            this.parent.remove(this.moveIndicator);
            newParent.add(this.moveIndicator);
        }
        
        // Short-lived effects like explosions can stay in the old parent and fade out
        // even if hidden, but we track them here for cleanup if needed.
        
        this.parent = newParent;
    }

    init(): void {
        if (this.isInitialized) return;
        this.createTargetRing();
        this.createMoveIndicator();
        this.isInitialized = true;
    }

    // =====================================
    // ENGINE TRAIL SYSTEM
    // =====================================

    addTrail(entityId: string, parentObject: THREE.Object3D, offset: THREE.Vector3, color: number): void {
        if (this.engineTrails.has(entityId)) return;

        console.log(`[EffectsManager] Adding engine trail for: ${entityId}`);

        const trailColor = new THREE.Color(color);
        const maxPoints = 25;
        const points: THREE.Vector3[] = [];

        // Initialize with current position
        const startPos = this.getWorldPosition(parentObject, offset);
        for (let i = 0; i < maxPoints; i++) {
            points.push(startPos.clone());
        }

        // Create line geometry
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        
        const material = new THREE.LineBasicMaterial({
            color: trailColor,
            transparent: true,
            opacity: 0.8,
            linewidth: 2,
        });

        const line = new THREE.Line(geometry, material);
        line.frustumCulled = false;
        this.parent.add(line);

        const trail: EngineTrail = {
            entityId,
            parentObject,
            offset,
            color: trailColor,
            points,
            line,
            maxPoints,
            updateTimer: 0,
        };

        this.engineTrails.set(entityId, trail);
    }

    removeTrail(entityId: string): void {
        const trail = this.engineTrails.get(entityId);
        if (trail) {
            this.parent.remove(trail.line);
            trail.line.geometry.dispose();
            (trail.line.material as THREE.Material).dispose();
            this.engineTrails.delete(entityId);
        }
    }

    private getWorldPosition(parent: THREE.Object3D, offset: THREE.Vector3): THREE.Vector3 {
        parent.updateMatrixWorld(true);
        const v = offset.clone();
        v.applyMatrix4(parent.matrixWorld);
        return v;
    }

    private updateEngineTrails(deltaTime: number): void {
        for (const trail of this.engineTrails.values()) {
            if (!trail.parentObject.visible) {
                trail.line.visible = false;
                continue;
            }
            trail.line.visible = true;

            trail.updateTimer += deltaTime;
            
            // Update every 0.02 seconds for smooth trail
            if (trail.updateTimer >= 0.02) {
                trail.updateTimer = 0;

                // Get current engine position
                const newPos = this.getWorldPosition(trail.parentObject, trail.offset);

                // Shift all points back
                for (let i = trail.points.length - 1; i > 0; i--) {
                    trail.points[i].copy(trail.points[i - 1]);
                }
                
                // Add new position at front
                trail.points[0].copy(newPos);

                // Update geometry
                const positions = trail.line.geometry.attributes.position.array as Float32Array;
                for (let i = 0; i < trail.points.length; i++) {
                    positions[i * 3] = trail.points[i].x;
                    positions[i * 3 + 1] = trail.points[i].y;
                    positions[i * 3 + 2] = trail.points[i].z;
                }
                trail.line.geometry.attributes.position.needsUpdate = true;
            }
        }
    }

    // =====================================
    // TELEPORT EFFECT - Electric Spark Style
    // =====================================

    createTeleportEffect(position: Vector3D, duration: number = 3000): void {
        const center = new THREE.Vector3(position.x, 5, position.z); // Lowered from 30 to 5
        
        // Create spark particles that stay in center area (OPTIMIZED: 40 instead of 80)
        const sparkCount = 40;
        const sparkGeometry = new THREE.BufferGeometry();
        const sparkPositions = new Float32Array(sparkCount * 3);
        const sparkColors = new Float32Array(sparkCount * 3);
        const sparkSizes = new Float32Array(sparkCount);

        const color1 = new THREE.Color(0x00ffff); // Cyan
        const color2 = new THREE.Color(0xffffff); // White
        const color3 = new THREE.Color(0x8888ff); // Light blue

        for (let i = 0; i < sparkCount; i++) {
            const i3 = i * 3;
            
            // Random position within small radius of center
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.random() * 15;
            const height = (Math.random() - 0.5) * 20;
            
            sparkPositions[i3] = center.x + Math.cos(angle) * radius;
            sparkPositions[i3 + 1] = center.y + height;
            sparkPositions[i3 + 2] = center.z + Math.sin(angle) * radius;

            // Random bright color
            const colorChoice = Math.random();
            let color: THREE.Color;
            if (colorChoice < 0.4) color = color1;
            else if (colorChoice < 0.7) color = color2;
            else color = color3;
            
            sparkColors[i3] = color.r;
            sparkColors[i3 + 1] = color.g;
            sparkColors[i3 + 2] = color.b;
            
            sparkSizes[i] = 1 + Math.random() * 3;
        }

        sparkGeometry.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
        sparkGeometry.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));
        sparkGeometry.setAttribute('size', new THREE.BufferAttribute(sparkSizes, 1));

        const sparkMaterial = new THREE.PointsMaterial({
            size: 3,
            vertexColors: true,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        const sparks = new THREE.Points(sparkGeometry, sparkMaterial);
        this.parent.add(sparks);

        // No ring - just sparks
        this.teleportEffects.push({
            sparks,
            ring: null as any, // Keep interface compatible
            startTime: performance.now(),
            duration,
            center,
        });
    }

    private updateTeleportEffects(deltaTime: number): void {
        const now = performance.now();

        for (let i = this.teleportEffects.length - 1; i >= 0; i--) {
            const effect = this.teleportEffects[i];
            const elapsed = now - effect.startTime;
            const progress = elapsed / effect.duration;

            if (progress >= 1) {
                // Cleanup sparks
                this.parent.remove(effect.sparks);
                effect.sparks.geometry.dispose();
                (effect.sparks.material as THREE.Material).dispose();
                // Cleanup ring (if exists)
                if (effect.ring) {
                    this.parent.remove(effect.ring);
                    effect.ring.geometry.dispose();
                    (effect.ring.material as THREE.Material).dispose();
                }
                this.teleportEffects.splice(i, 1);
                continue;
            }

            // Animate sparks - jitter them around center like electric sparks
            const positions = effect.sparks.geometry.getAttribute('position') as THREE.BufferAttribute;
            const array = positions.array as Float32Array;
            const sparkCount = array.length / 3;

            for (let j = 0; j < sparkCount; j++) {
                const j3 = j * 3;
                
                // Random jitter around center (electric spark effect)
                const angle = Math.random() * Math.PI * 2;
                const radius = Math.random() * 20 * (1 - progress * 0.5); // Shrink over time
                const height = (Math.random() - 0.5) * 25 * (1 - progress * 0.3);
                
                array[j3] = effect.center.x + Math.cos(angle) * radius;
                array[j3 + 1] = effect.center.y + height;
                array[j3 + 2] = effect.center.z + Math.sin(angle) * radius;
            }
            positions.needsUpdate = true;

            // Pulse the ring scale (if exists)
            if (effect.ring) {
                const pulse = 1 + Math.sin(elapsed * 0.01) * 0.2;
                effect.ring.scale.set(pulse, pulse, 1);
            }
            
            // Fade out in last 30%
            const fadeProgress = Math.max(0, (progress - 0.7) / 0.3);
            (effect.sparks.material as THREE.PointsMaterial).opacity = 1 - fadeProgress;
            if (effect.ring) {
                (effect.ring.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - fadeProgress);
            }
        }
    }

    // =====================================
    // LOOT COLLECTION EFFECT
    // =====================================

    createLootCollectionEffect(lootPosition: Vector3D, shipMesh: THREE.Object3D, duration: number = 1500): void {
        const particleCount = 8; // Optimized from 15
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const particleProgress: number[] = [];

        const color = new THREE.Color(0xffd700);

        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            
            // Start near loot
            positions[i3] = lootPosition.x + (Math.random() - 0.5) * 8;
            positions[i3 + 1] = lootPosition.y + Math.random() * 5;
            positions[i3 + 2] = lootPosition.z + (Math.random() - 0.5) * 8;

            colors[i3] = color.r;
            colors[i3 + 1] = color.g;
            colors[i3 + 2] = color.b;

            // Stagger start times
            particleProgress.push(-Math.random() * 0.3);
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 2,
            vertexColors: true,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        const particles = new THREE.Points(geometry, material);
        this.parent.add(particles);

        this.lootCollectionEffects.push({
            particles,
            startTime: performance.now(),
            duration,
            startPos: new THREE.Vector3(lootPosition.x, lootPosition.y, lootPosition.z),
            targetMesh: shipMesh,
            particleProgress,
        });
    }

    private updateLootCollectionEffects(deltaTime: number): void {
        const now = performance.now();

        for (let i = this.lootCollectionEffects.length - 1; i >= 0; i--) {
            const effect = this.lootCollectionEffects[i];
            const elapsed = now - effect.startTime;
            const overallProgress = elapsed / effect.duration;

            if (overallProgress >= 1) {
                this.parent.remove(effect.particles);
                effect.particles.geometry.dispose();
                (effect.particles.material as THREE.Material).dispose();
                this.lootCollectionEffects.splice(i, 1);
                continue;
            }

            // Get ship position
            const shipPos = new THREE.Vector3();
            effect.targetMesh.getWorldPosition(shipPos);

            const positions = effect.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
            const posArray = positions.array as Float32Array;

            for (let j = 0; j < effect.particleProgress.length; j++) {
                effect.particleProgress[j] += deltaTime * 1.2;
                const t = Math.max(0, Math.min(1, effect.particleProgress[j]));

                const j3 = j * 3;
                const arcHeight = 10 * Math.sin(t * Math.PI);
                
                posArray[j3] = effect.startPos.x + (shipPos.x - effect.startPos.x) * t;
                posArray[j3 + 1] = effect.startPos.y + (shipPos.y - effect.startPos.y) * t + arcHeight;
                posArray[j3 + 2] = effect.startPos.z + (shipPos.z - effect.startPos.z) * t;
            }
            positions.needsUpdate = true;

            (effect.particles.material as THREE.PointsMaterial).opacity = 1 - overallProgress * 0.5;
        }
    }

    // =====================================
    // TARGET & MOVE INDICATORS
    // =====================================

    private createTargetRing(): void {
        const geometry = new THREE.RingGeometry(12, 15, 32);
        const material = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.7,
        });
        this.targetRing = new THREE.Mesh(geometry, material);
        this.targetRing.rotation.x = -Math.PI / 2;
        this.targetRing.visible = false;
        this.parent.add(this.targetRing);
    }

    private createMoveIndicator(): void {
        const geometry = new THREE.RingGeometry(3, 5, 16);
        const material = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.5,
        });
        this.moveIndicator = new THREE.Mesh(geometry, material);
        this.moveIndicator.rotation.x = -Math.PI / 2;
        this.moveIndicator.visible = false;
        this.parent.add(this.moveIndicator);
    }

    showTargetRing(position: Vector3D, team?: TeamType): void {
        if (!this.targetRing) return;
        this.targetRing.position.set(position.x, 1, position.z);
        this.targetRing.visible = true;
    }

    hideTargetRing(): void {
        if (this.targetRing) this.targetRing.visible = false;
    }

    showMoveIndicator(position: Vector3D): void {
        if (!this.moveIndicator) return;
        this.moveIndicator.position.set(position.x, 1, position.z);
        this.moveIndicator.visible = true;
        setTimeout(() => {
            if (this.moveIndicator) this.moveIndicator.visible = false;
        }, 1000);
    }

    // =====================================
    // EXPLOSIONS
    // =====================================

    createExplosion(position: Vector3D, size: number = 1, team?: TeamType): void {
        const particleCount = 15; // Optimized from 30
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);

        const baseColor = team
            ? new THREE.Color(TEAM_COLORS[team].primary)
            : new THREE.Color(0xff6600);

        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            positions[i3] = position.x;
            positions[i3 + 1] = position.y + 2;
            positions[i3 + 2] = position.z;

            const variation = 0.2 + Math.random() * 0.3;
            colors[i3] = baseColor.r + variation;
            colors[i3 + 1] = baseColor.g * variation;
            colors[i3 + 2] = 0;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 2 * size,
            vertexColors: true,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
        });

        const particles = new THREE.Points(geometry, material);
        this.parent.add(particles);

        this.explosions.push({
            particles,
            startTime: performance.now(),
            duration: 400,
            position: new THREE.Vector3(position.x, position.y + 2, position.z),
        });
    }

    createHitSpark(position: Vector3D, team?: TeamType): void {
        this.createExplosion(position, 0.4, team);
    }

    createShieldHit(position: Vector3D, team: TeamType): void {
        const geometry = new THREE.SphereGeometry(12, 16, 12);
        const material = new THREE.MeshBasicMaterial({
            color: TEAM_COLORS[team].primary,
            transparent: true,
            opacity: 0.4,
            wireframe: true,
        });

        const shield = new THREE.Mesh(geometry, material);
        shield.position.set(position.x, position.y + 5, position.z);
        this.parent.add(shield);

        const startTime = performance.now();
        const animate = () => {
            const elapsed = performance.now() - startTime;
            const progress = elapsed / 300;

            if (progress < 1) {
                shield.scale.setScalar(1 + progress * 0.5);
                material.opacity = 0.4 * (1 - progress);
                requestAnimationFrame(animate);
            } else {
                this.parent.remove(shield);
                geometry.dispose();
                material.dispose();
            }
        };
        animate();
    }

    // =====================================
    // UPDATE
    // =====================================

    update(deltaTime: number): void {
        const now = performance.now();

        // Update engine trails
        this.updateEngineTrails(deltaTime);

        // Update teleport effects
        this.updateTeleportEffects(deltaTime);

        // Update loot collection effects
        this.updateLootCollectionEffects(deltaTime);

        // Update explosions
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            const explosion = this.explosions[i];
            const elapsed = now - explosion.startTime;
            const progress = elapsed / explosion.duration;

            if (progress >= 1) {
                this.parent.remove(explosion.particles);
                explosion.particles.geometry.dispose();
                (explosion.particles.material as THREE.Material).dispose();
                this.explosions.splice(i, 1);
                continue;
            }

            const positions = explosion.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
            const array = positions.array as Float32Array;

            for (let j = 0; j < array.length; j += 3) {
                const dx = array[j] - explosion.position.x;
                const dy = array[j + 1] - explosion.position.y;
                const dz = array[j + 2] - explosion.position.z;

                const speed = 30 * deltaTime;
                const dir = new THREE.Vector3(dx, dy, dz);
                if (dir.lengthSq() < 0.01) {
                    dir.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
                }
                dir.normalize();

                array[j] += dir.x * speed * (1 + Math.random());
                array[j + 1] += dir.y * speed * 0.5;
                array[j + 2] += dir.z * speed * (1 + Math.random());
            }
            positions.needsUpdate = true;

            (explosion.particles.material as THREE.PointsMaterial).opacity = 1 - progress;
        }

        // Rotate target ring
        if (this.targetRing?.visible) {
            this.targetRing.rotation.z += deltaTime * 2;
        }

        // Pulse move indicator
        if (this.moveIndicator?.visible) {
            const scale = 1 + Math.sin(now * 0.01) * 0.2;
            this.moveIndicator.scale.setScalar(scale);
        }
    }

    // =====================================
    // CLEANUP
    // =====================================

    dispose(): void {
        for (const explosion of this.explosions) {
            this.parent.remove(explosion.particles);
            explosion.particles.geometry.dispose();
            (explosion.particles.material as THREE.Material).dispose();
        }
        this.explosions = [];

        for (const trail of this.engineTrails.values()) {
            this.parent.remove(trail.line);
            trail.line.geometry.dispose();
            (trail.line.material as THREE.Material).dispose();
        }
        this.engineTrails.clear();

        for (const effect of this.teleportEffects) {
            this.parent.remove(effect.sparks);
            effect.sparks.geometry.dispose();
            (effect.sparks.material as THREE.Material).dispose();
            this.parent.remove(effect.ring);
            effect.ring.geometry.dispose();
            (effect.ring.material as THREE.Material).dispose();
        }
        this.teleportEffects = [];

        for (const effect of this.lootCollectionEffects) {
            this.parent.remove(effect.particles);
            effect.particles.geometry.dispose();
            (effect.particles.material as THREE.Material).dispose();
        }
        this.lootCollectionEffects = [];

        if (this.targetRing) {
            this.parent.remove(this.targetRing);
            this.targetRing.geometry.dispose();
            (this.targetRing.material as THREE.Material).dispose();
        }

        if (this.moveIndicator) {
            this.parent.remove(this.moveIndicator);
            this.moveIndicator.geometry.dispose();
            (this.moveIndicator.material as THREE.Material).dispose();
        }
    }
}
