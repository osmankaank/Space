// ================================================
// Space Environment - Multi-Layer Parallax Starfield (UPDATED)
// ================================================

import * as THREE from 'three';
import { WORLD_SIZE, SECTOR_SIZE } from '../constants';

interface StarLayer {
    points: THREE.Points;
    speed: number;
}

export class SpaceEnvironment {
    private starLayers: StarLayer[] = [];
    private nebulaParticles: THREE.Points | null = null;
    private nebulaClouds: THREE.Mesh[] = [];
    private sectorGrid: THREE.Group | null = null;
    private scene: THREE.Scene;
    private isInitialized = false;

    constructor(scene: THREE.Scene) {
        this.scene = scene;
    }

    /**
     * Initialize the space environment
     */
    init(): void {
        if (this.isInitialized) return;

        this.createMultiLayerStarfield();
        // Nebula clouds removed - they looked like colored squares
        this.createSectorGrid();
        this.createAmbientParticles();

        this.isInitialized = true;
    }

    /**
     * Create multi-layer parallax starfield (3 layers at different speeds)
     */
    private createMultiLayerStarfield(): void {
        const layerConfigs = [
            { count: 800, size: 0.8, speed: 0.001, distance: 3 },  // Far layer - slow, smaller, fewer
            { count: 500, size: 1.2, speed: 0.003, distance: 2 },    // Mid layer - medium
            { count: 300, size: 1.5, speed: 0.005, distance: 1.2 },   // Near layer - fast
        ];

        for (const config of layerConfigs) {
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(config.count * 3);
            const colors = new Float32Array(config.count * 3);

            for (let i = 0; i < config.count; i++) {
                const i3 = i * 3;

                // Spherical distribution
                const radius = WORLD_SIZE * config.distance;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(Math.random() * 2 - 1);

                positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
                positions[i3 + 1] = -Math.abs(radius * Math.cos(phi)) - 500; // Below ship
                positions[i3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

                // Star colors
                const colorType = Math.random();
                if (colorType < 0.6) {
                    // White/blue
                    colors[i3] = 0.9;
                    colors[i3 + 1] = 0.95;
                    colors[i3 + 2] = 1;
                } else if (colorType < 0.8) {
                    // Blue
                    colors[i3] = 0.5;
                    colors[i3 + 1] = 0.7;
                    colors[i3 + 2] = 1;
                } else if (colorType < 0.9) {
                    // Orange
                    colors[i3] = 1;
                    colors[i3 + 1] = 0.7;
                    colors[i3 + 2] = 0.4;
                } else {
                    // Red
                    colors[i3] = 1;
                    colors[i3 + 1] = 0.4;
                    colors[i3 + 2] = 0.3;
                }
            }

            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

            const material = new THREE.PointsMaterial({
                size: config.size,
                sizeAttenuation: true,
                vertexColors: true,
                transparent: true,
                opacity: 0.5, // Reduced from 0.9
                blending: THREE.AdditiveBlending,
            });

            const points = new THREE.Points(geometry, material);
            this.scene.add(points);

            this.starLayers.push({ points, speed: config.speed });
        }
    }

    /**
     * Create sector grid lines
     */
    private createSectorGrid(): void {
        this.sectorGrid = new THREE.Group();

        const gridMaterial = new THREE.LineBasicMaterial({
            color: 0x1a1a30,
            transparent: true,
            opacity: 0.3,
        });

        const halfWorld = WORLD_SIZE / 2;
        const numSectors = Math.ceil(WORLD_SIZE / SECTOR_SIZE);

        for (let i = -numSectors / 2; i <= numSectors / 2; i++) {
            const pos = i * SECTOR_SIZE;

            const xLineGeometry = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(pos, 0, -halfWorld),
                new THREE.Vector3(pos, 0, halfWorld),
            ]);
            const xLine = new THREE.Line(xLineGeometry, gridMaterial);
            this.sectorGrid.add(xLine);

            const zLineGeometry = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(-halfWorld, 0, pos),
                new THREE.Vector3(halfWorld, 0, pos),
            ]);
            const zLine = new THREE.Line(zLineGeometry, gridMaterial);
            this.sectorGrid.add(zLine);
        }

        // No ground plane - removed to prevent darkening of objects below Y=0
        this.scene.add(this.sectorGrid);
    }

    /**
     * Create ambient floating particles
     */
    private createAmbientParticles(): void {
        const particleCount = 300;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            positions[i3] = (Math.random() - 0.5) * WORLD_SIZE;
            positions[i3 + 1] = Math.random() * 100 + 5;
            positions[i3 + 2] = (Math.random() - 0.5) * WORLD_SIZE;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            size: 1.5,
            color: 0x555577,
            transparent: true,
            opacity: 0.5,
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);
    }

    /**
     * Update environment with parallax effect
     */
    update(deltaTime: number, _playerPosition?: THREE.Vector3): void {
        // Rotate star layers at different speeds (parallax)
        for (const layer of this.starLayers) {
            layer.points.rotation.y += deltaTime * layer.speed;
        }

        // Nebula slow rotation
        if (this.nebulaParticles) {
            this.nebulaParticles.rotation.y += deltaTime * 0.0005;
        }

        // Nebula clouds subtle pulsing
        for (const cloud of this.nebulaClouds) {
            const scale = 1 + Math.sin(Date.now() * 0.0005) * 0.05;
            cloud.scale.setScalar(scale);
        }
    }

    /**
     * Cleanup
     */
    dispose(): void {
        for (const layer of this.starLayers) {
            layer.points.geometry.dispose();
            (layer.points.material as THREE.Material).dispose();
            this.scene.remove(layer.points);
        }
        this.starLayers = [];

        if (this.nebulaParticles) {
            this.nebulaParticles.geometry.dispose();
            (this.nebulaParticles.material as THREE.Material).dispose();
            this.scene.remove(this.nebulaParticles);
        }

        for (const cloud of this.nebulaClouds) {
            cloud.geometry.dispose();
            (cloud.material as THREE.Material).dispose();
            this.scene.remove(cloud);
        }
        this.nebulaClouds = [];

        if (this.sectorGrid) {
            this.scene.remove(this.sectorGrid);
        }
    }
}
