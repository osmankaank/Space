// ================================================
// Ship Factory - Procedural Ship Generation
// ================================================

import * as THREE from 'three';
import type { TeamType } from '../types';
import { TEAM_COLORS } from '../constants';
import { MODEL_MANIFEST } from '../constants/models';
import { modelLibrary } from './ModelLibrary';

export interface ShipMesh {
    mesh: THREE.Group;
    type: 'fighter' | 'cruiser' | 'bomber';
    team: TeamType;
}

export class ShipFactory {
    private static instance: ShipFactory;
    private shipCache: Map<string, THREE.Group> = new Map();

    private constructor() { }

    static getInstance(): ShipFactory {
        if (!ShipFactory.instance) {
            ShipFactory.instance = new ShipFactory();
        }
        return ShipFactory.instance;
    }

    /**
     * Create a ship mesh for the given team
     */
    createShip(team: TeamType, shipType: string = 'phoenix'): THREE.Group {
        const modelConfig = (MODEL_MANIFEST.ships as any)[shipType];

        if (modelConfig) {
            return modelLibrary.createModelContainer(modelConfig, () => this.createProceduralShip(team, shipType));
        }

        const cacheKey = `${team}_${shipType}`;
        const cached = this.shipCache.get(cacheKey);

        if (cached) {
            return cached.clone();
        }

        const ship = this.createProceduralShip(team, shipType);

        this.shipCache.set(cacheKey, ship.clone());
        return ship;
    }

    private createProceduralShip(team: TeamType, shipType: string): THREE.Group {
        switch (shipType) {
            case 'phoenix':
                return this.createPhoenixShip(team);
            case 'fighter':
                return this.createFighterShip(team);
            case 'valkyrie':
            case 'cruiser':
                return this.createCruiserShip(team);
            case 'titan':
            case 'bomber':
                return this.createBomberShip(team);
            case 'spectre':
                return this.createSpectreShip(team);
            default:
                return this.createFighterShip(team);
        }
    }

    /**
     * Create Phoenix (Starters Ship - Reliable, Balanced)
     */
    private createPhoenixShip(team: TeamType): THREE.Group {
        const ship = new THREE.Group();
        const colors = TEAM_COLORS[team];

        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: 0x556677, // Grey-blue
            metalness: 0.6,
            roughness: 0.4,
        });

        const accentMaterial = new THREE.MeshStandardMaterial({
            color: colors.primary,
            metalness: 0.7,
            roughness: 0.3,
            emissive: colors.glow,
            emissiveIntensity: 0.2,
        });

        // 1. Central Fuselage
        const fuselageGeom = new THREE.BoxGeometry(6, 4, 18);
        const fuselage = new THREE.Mesh(fuselageGeom, bodyMaterial);
        ship.add(fuselage);

        // 2. Cockpit (Bubble)
        const cockpitGeom = new THREE.BoxGeometry(4, 2, 8);
        const cockpit = new THREE.Mesh(cockpitGeom, new THREE.MeshStandardMaterial({
            color: 0x88ccff,
            metalness: 0.9,
            roughness: 0.1,
            transparent: true,
            opacity: 0.7
        }));
        cockpit.position.set(0, 2, -2);
        ship.add(cockpit);

        // 3. Wings (V-Shape swept forward)
        const wingGeom = new THREE.BoxGeometry(12, 1, 8);

        // Left Wing
        const leftWing = new THREE.Mesh(wingGeom, accentMaterial);
        leftWing.position.set(-8, 0, 2);
        leftWing.rotation.y = -Math.PI / 6; // Sweep forward
        leftWing.rotation.z = 0.1; // Dihedral
        ship.add(leftWing);

        // Right Wing
        const rightWing = new THREE.Mesh(wingGeom, accentMaterial);
        rightWing.position.set(8, 0, 2);
        rightWing.rotation.y = Math.PI / 6;
        rightWing.rotation.z = -0.1;
        ship.add(rightWing);

        // 4. Engines (Rear mounted)
        const engineGeom = new THREE.CylinderGeometry(2, 1.5, 6, 8);
        const engineMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });

        [-4, 4].forEach(x => {
            const engine = new THREE.Mesh(engineGeom, engineMaterial);
            engine.rotation.x = Math.PI / 2;
            engine.position.set(x, 0, 10);
            ship.add(engine);

            // Glow
            const glow = new THREE.Mesh(
                new THREE.CircleGeometry(1.5, 8),
                new THREE.MeshBasicMaterial({ color: colors.primary })
            );
            glow.position.set(x, 0, 13.1);
            glow.rotation.x = Math.PI / 2; // Face back? No, face forward relative to engine?
            // Engine rotated X=90. Circle default XY.
            // Current engine axis Z. Circle needs to face Z.
            // Circle default is facing Z? No, XY plane.
            // Parent is Ship. Ship Z is Back.
            // We want glow facing Back (Positive Z).
            // Circle default normal is +Z. So it should be fine without rotation?
            // No, Circle default is in XY plane, normal Z.
            // engine is rotated X=90, so its axis is Z.
            // glow is added to Ship (not engine).
            // So glow at 0,0,13.1 facing Z is correct.
            ship.add(glow);
        });

        // 5. Vertical Stabilizers
        const finGeom = new THREE.BoxGeometry(1, 6, 6);
        const leftFin = new THREE.Mesh(finGeom, accentMaterial);
        leftFin.position.set(-5, 3, 8);
        leftFin.rotation.z = 0.2;
        leftFin.rotation.z = 0.2;
        // skew removed
        ship.add(leftFin);

        const rightFin = new THREE.Mesh(finGeom, accentMaterial);
        rightFin.position.set(5, 3, 8);
        rightFin.rotation.z = -0.2;
        ship.add(rightFin);

        ship.rotation.y = Math.PI; // Face forward logic
        ship.scale.set(0.6, 0.6, 0.6);

        return ship;
    }

    /**
     * Create Spectre (High Speed/Damage, Low Defense)
     */
    private createSpectreShip(team: TeamType): THREE.Group {
        const ship = new THREE.Group();
        const colors = TEAM_COLORS[team];

        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: 0x222222, // Darker stealth look
            metalness: 0.8,
            roughness: 0.2,
        });

        const accentMaterial = new THREE.MeshStandardMaterial({
            color: colors.primary,
            metalness: 0.9,
            roughness: 0.1,
            emissive: colors.glow,
            emissiveIntensity: 0.5,
        });

        // Sharp, needle-like body
        const bodyGeom = new THREE.ConeGeometry(3, 30, 4);
        const body = new THREE.Mesh(bodyGeom, bodyMaterial);
        body.rotation.x = Math.PI / 2;
        body.rotation.y = Math.PI / 4; // Diamond profile
        ship.add(body);

        // Forward swept wings
        const wingGeom = new THREE.BufferGeometry();
        const wingVerts = new Float32Array([
            0, 0, 5, // Root front
            15, 0, -10, // Tip
            0, 0, -5, // Root back
        ]);
        wingGeom.setAttribute('position', new THREE.BufferAttribute(wingVerts, 3));
        wingGeom.computeVertexNormals();

        // Left Wing
        const leftWing = new THREE.Mesh(wingGeom, accentMaterial);
        leftWing.scale.set(1, 1, 1);
        leftWing.position.set(-2, 0, 0);
        ship.add(leftWing);

        // Right Wing (mirrored)
        const rightWing = new THREE.Mesh(wingGeom, accentMaterial);
        rightWing.scale.set(-1, 1, 1);
        rightWing.position.set(2, 0, 0);
        ship.add(rightWing);

        // Engines (Quad layout for speed)
        const engineGeom = new THREE.BoxGeometry(1, 1, 8);
        const engineMaterial = new THREE.MeshStandardMaterial({ color: 0x444444 });

        const engineWrapper = new THREE.Group();

        [-4, -2, 2, 4].forEach(x => {
            const engine = new THREE.Mesh(engineGeom, engineMaterial);
            engine.position.set(x, 0, 12);
            engineWrapper.add(engine);

            // Glow
            const glow = new THREE.Mesh(
                new THREE.PlaneGeometry(1, 1),
                new THREE.MeshBasicMaterial({ color: colors.primary, side: THREE.DoubleSide })
            );
            glow.position.set(x, 0, 16.1);
            engineWrapper.add(glow);
        });
        ship.add(engineWrapper);

        ship.scale.set(0.6, 0.6, 0.6); // Compact
        ship.rotation.y = Math.PI;

        return ship;
    }

    /**
     * Create a fighter-class ship (fast, agile)
     */
    private createFighterShip(team: TeamType): THREE.Group {
        const ship = new THREE.Group();
        const colors = TEAM_COLORS[team];

        // Main body material
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: colors.secondary,
            metalness: 0.7,
            roughness: 0.3,
        });

        const accentMaterial = new THREE.MeshStandardMaterial({
            color: colors.primary,
            metalness: 0.8,
            roughness: 0.2,
            emissive: colors.glow,
            emissiveIntensity: 0.2,
        });

        // Cockpit (front cone)
        const cockpitGeom = new THREE.ConeGeometry(4, 20, 6);
        const cockpit = new THREE.Mesh(cockpitGeom, bodyMaterial);
        cockpit.rotation.x = Math.PI / 2;
        cockpit.position.z = -15;
        ship.add(cockpit);

        // Main body (elongated box)
        const bodyGeom = new THREE.BoxGeometry(8, 4, 25);
        const body = new THREE.Mesh(bodyGeom, bodyMaterial);
        ship.add(body);

        // Wings (angled planes)
        const wingGeom = new THREE.BoxGeometry(25, 1, 12);

        // Left wing
        const leftWing = new THREE.Mesh(wingGeom, accentMaterial);
        leftWing.position.set(-14, 0, 3);
        leftWing.rotation.z = -0.1;
        ship.add(leftWing);

        // Right wing
        const rightWing = new THREE.Mesh(wingGeom, accentMaterial);
        rightWing.position.set(14, 0, 3);
        rightWing.rotation.z = 0.1;
        ship.add(rightWing);

        // Engine pods
        const engineGeom = new THREE.CylinderGeometry(2, 3, 10, 8);
        const engineMaterial = new THREE.MeshStandardMaterial({
            color: 0x333344,
            metalness: 0.9,
            roughness: 0.1,
        });

        // Left engine
        const leftEngine = new THREE.Mesh(engineGeom, engineMaterial);
        leftEngine.rotation.x = Math.PI / 2;
        leftEngine.position.set(-8, 0, 15);
        ship.add(leftEngine);

        // Right engine
        const rightEngine = new THREE.Mesh(engineGeom, engineMaterial);
        rightEngine.rotation.x = Math.PI / 2;
        rightEngine.position.set(8, 0, 15);
        ship.add(rightEngine);

        // Engine glow
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: team === 'earth' ? 0x00aaff : 0xff4400,
            transparent: true,
            opacity: 0.8,
        });
        const glowGeom = new THREE.CircleGeometry(2.5, 12);

        const leftGlow = new THREE.Mesh(glowGeom, glowMaterial);
        leftGlow.rotation.x = Math.PI / 2;
        leftGlow.position.set(-8, 0, 20);
        ship.add(leftGlow);

        const rightGlow = new THREE.Mesh(glowGeom, glowMaterial);
        rightGlow.rotation.x = Math.PI / 2;
        rightGlow.position.set(8, 0, 20);
        ship.add(rightGlow);

        // Cockpit glass
        const glassGeom = new THREE.SphereGeometry(3, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2);
        const glassMaterial = new THREE.MeshStandardMaterial({
            color: 0x88ccff,
            metalness: 0.1,
            roughness: 0.1,
            transparent: true,
            opacity: 0.5,
        });
        const glass = new THREE.Mesh(glassGeom, glassMaterial);
        glass.rotation.x = -Math.PI / 2;
        glass.position.set(0, 2.5, -8);
        ship.add(glass);

        // Scale and rotate to face forward
        ship.scale.set(0.5, 0.5, 0.5);
        ship.rotation.y = Math.PI;

        return ship;
    }

    /**
     * Create a cruiser-class ship (balanced)
     */
    private createCruiserShip(team: TeamType): THREE.Group {
        const ship = new THREE.Group();
        const colors = TEAM_COLORS[team];

        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: colors.secondary,
            metalness: 0.6,
            roughness: 0.4,
        });

        const accentMaterial = new THREE.MeshStandardMaterial({
            color: colors.primary,
            metalness: 0.7,
            roughness: 0.3,
            emissive: colors.glow,
            emissiveIntensity: 0.15,
        });

        // Main hull
        const hullGeom = new THREE.BoxGeometry(15, 6, 40);
        const hull = new THREE.Mesh(hullGeom, bodyMaterial);
        ship.add(hull);

        // Front section
        const frontGeom = new THREE.ConeGeometry(7.5, 20, 4);
        const front = new THREE.Mesh(frontGeom, bodyMaterial);
        front.rotation.x = Math.PI / 2;
        front.rotation.y = Math.PI / 4;
        front.position.z = -30;
        ship.add(front);

        // Side panels
        const panelGeom = new THREE.BoxGeometry(5, 8, 30);

        const leftPanel = new THREE.Mesh(panelGeom, accentMaterial);
        leftPanel.position.set(-10, 0, 0);
        ship.add(leftPanel);

        const rightPanel = new THREE.Mesh(panelGeom, accentMaterial);
        rightPanel.position.set(10, 0, 0);
        ship.add(rightPanel);

        // Engine array
        const engineGlowMaterial = new THREE.MeshBasicMaterial({
            color: team === 'earth' ? 0x00aaff : 0xff4400,
            transparent: true,
            opacity: 0.9,
        });

        for (let i = -1; i <= 1; i++) {
            const engineGlow = new THREE.Mesh(
                new THREE.CircleGeometry(3, 12),
                engineGlowMaterial
            );
            engineGlow.rotation.x = Math.PI / 2;
            engineGlow.position.set(i * 6, 0, 22);
            ship.add(engineGlow);
        }

        ship.scale.set(0.4, 0.4, 0.4);
        ship.rotation.y = Math.PI;

        return ship;
    }

    /**
     * Create a bomber-class ship (heavy, slow)
     */
    private createBomberShip(team: TeamType): THREE.Group {
        const ship = new THREE.Group();
        const colors = TEAM_COLORS[team];

        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: colors.dark,
            metalness: 0.5,
            roughness: 0.5,
        });

        const accentMaterial = new THREE.MeshStandardMaterial({
            color: colors.primary,
            metalness: 0.6,
            roughness: 0.4,
            emissive: colors.glow,
            emissiveIntensity: 0.1,
        });

        // Heavy hull
        const hullGeom = new THREE.BoxGeometry(20, 10, 35);
        const hull = new THREE.Mesh(hullGeom, bodyMaterial);
        ship.add(hull);

        // Front
        const frontGeom = new THREE.BoxGeometry(15, 8, 15);
        const front = new THREE.Mesh(frontGeom, bodyMaterial);
        front.position.z = -25;
        ship.add(front);

        // Wing platforms
        const wingGeom = new THREE.BoxGeometry(40, 3, 20);
        const wings = new THREE.Mesh(wingGeom, accentMaterial);
        wings.position.y = -2;
        ship.add(wings);

        // Weapon pods
        const podGeom = new THREE.CylinderGeometry(3, 3, 15, 8);
        const podMaterial = new THREE.MeshStandardMaterial({
            color: 0x444455,
            metalness: 0.8,
            roughness: 0.2,
        });

        const leftPod = new THREE.Mesh(podGeom, podMaterial);
        leftPod.rotation.x = Math.PI / 2;
        leftPod.position.set(-18, -2, -10);
        ship.add(leftPod);

        const rightPod = new THREE.Mesh(podGeom, podMaterial);
        rightPod.rotation.x = Math.PI / 2;
        rightPod.position.set(18, -2, -10);
        ship.add(rightPod);

        // Large engines
        const engineGlowMaterial = new THREE.MeshBasicMaterial({
            color: team === 'earth' ? 0x00aaff : 0xff4400,
            transparent: true,
            opacity: 0.9,
        });

        for (let i = -1; i <= 1; i += 2) {
            const engineGlow = new THREE.Mesh(
                new THREE.CircleGeometry(4, 12),
                engineGlowMaterial
            );
            engineGlow.rotation.x = Math.PI / 2;
            engineGlow.position.set(i * 8, 0, 20);
            ship.add(engineGlow);
        }

        ship.scale.set(0.35, 0.35, 0.35);
        ship.rotation.y = Math.PI;

        return ship;
    }

    /**
     * Create an alien AI ship
     */
    createAlienShip(difficulty: number = 1): THREE.Group {
        const ship = new THREE.Group();

        // Alien green/purple color scheme
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: 0x4a0080,
            metalness: 0.4,
            roughness: 0.6,
            emissive: 0x2a0050,
            emissiveIntensity: 0.3,
        });

        const accentMaterial = new THREE.MeshStandardMaterial({
            color: 0x00ff88,
            metalness: 0.3,
            roughness: 0.5,
            emissive: 0x00ff88,
            emissiveIntensity: 0.5,
        });

        // Organic-looking main body
        const bodyGeom = new THREE.SphereGeometry(8, 8, 6);
        bodyGeom.scale(1, 0.5, 1.5);
        const body = new THREE.Mesh(bodyGeom, bodyMaterial);
        ship.add(body);

        // Core
        const coreGeom = new THREE.SphereGeometry(4, 12, 8);
        const core = new THREE.Mesh(coreGeom, accentMaterial);
        core.position.y = 2;
        ship.add(core);

        // Tentacle-like appendages
        const tentacleGeom = new THREE.CylinderGeometry(1, 0.3, 12, 6);

        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            const tentacle = new THREE.Mesh(tentacleGeom, bodyMaterial);
            tentacle.position.set(
                Math.cos(angle) * 10,
                -2,
                Math.sin(angle) * 10
            );
            tentacle.rotation.z = Math.cos(angle) * 0.5;
            tentacle.rotation.x = Math.sin(angle) * 0.5;
            ship.add(tentacle);
        }

        // Scale based on difficulty
        const scale = 0.5 + difficulty * 0.1;
        ship.scale.set(scale, scale, scale);

        return ship;
    }

    /**
     * Clear cache
     */
    clearCache(): void {
        this.shipCache.clear();
    }
}

export const shipFactory = ShipFactory.getInstance();
