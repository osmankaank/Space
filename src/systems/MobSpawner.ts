// ================================================
// Mob Spawner System - Dynamic Enemy Population
// ================================================

import * as THREE from 'three';
import type { Vector3D } from '../types';
import { AIShip } from '../entities/AIShip';
import { randomRange, randomInt } from '../utils';
import type { EffectsManager } from '../rendering/EffectsManager';

export interface SpawnerConfig {
    maxEnemies: number;
    spawnDelay: { min: number; max: number }; // ms
    spawnRadius: { min: number; max: number };
    difficultyRange: { min: number; max: number };
}

const DEFAULT_CONFIG: SpawnerConfig = {
    maxEnemies: 20,
    spawnDelay: { min: 2000, max: 5000 },
    spawnRadius: { min: 300, max: 800 },
    difficultyRange: { min: 1, max: 3 },
};

export class MobSpawner {
    private scene: THREE.Scene;
    private config: SpawnerConfig;
    private enemies: AIShip[] = [];
    private nextSpawnTime: number = 0;
    private spawnCenter: Vector3D = { x: 0, y: 0, z: 0 };
    private isEnabled: boolean = true;
    private isInitialized = false;
    private effectsManager: EffectsManager | null = null;

    constructor(scene: THREE.Scene, config?: Partial<SpawnerConfig>) {
        this.scene = scene;
        this.config = { ...DEFAULT_CONFIG, ...config };
    }

    /**
     * Set effects manager for enemy trails
     */
    setEffectsManager(effectsManager: EffectsManager): void {
        this.effectsManager = effectsManager;
    }

    /**
     * Initialize spawner
     */
    init(): void {
        if (this.isInitialized) return;
        this.nextSpawnTime = Date.now() + 1000; // Initial delay
        this.isInitialized = true;
    }

    /**
     * Set spawn center point
     */
    setSpawnCenter(center: Vector3D): void {
        this.spawnCenter = { ...center };
    }

    /**
     * Enable/disable spawning
     */
    setEnabled(enabled: boolean): void {
        this.isEnabled = enabled;
    }

    /**
     * Update spawner each frame
     */
    update(deltaTime: number, playerPosition: Vector3D): void {
        if (!this.isEnabled) return;

        const now = Date.now();

        // Spawn new enemies if below population
        const activeEnemies = this.getActiveEnemyCount();

        if (activeEnemies < this.config.maxEnemies && now >= this.nextSpawnTime) {
            this.spawnEnemy(playerPosition);

            // Set next spawn time with random delay
            const delay = randomRange(
                this.config.spawnDelay.min,
                this.config.spawnDelay.max
            );
            this.nextSpawnTime = now + delay;
        }

        // Update all active enemies
        for (const enemy of this.enemies) {
            if (enemy.entity.isActive) {
                enemy.update(deltaTime, playerPosition);
            }
        }

        // Cleanup destroyed enemies periodically
        this.cleanupDeadEnemies();
    }

    /**
     * Spawn a new enemy
     */
    private spawnEnemy(playerPosition: Vector3D): AIShip | null {
        // Calculate spawn position (around player but not too close)
        const angle = Math.random() * Math.PI * 2;
        const distance = randomRange(
            this.config.spawnRadius.min,
            this.config.spawnRadius.max
        );

        const spawnPos: Vector3D = {
            x: playerPosition.x + Math.cos(angle) * distance,
            y: 0,
            z: playerPosition.z + Math.sin(angle) * distance,
        };

        // Random difficulty
        const difficulty = randomInt(
            this.config.difficultyRange.min,
            this.config.difficultyRange.max
        );

        // Random AI type
        const aiTypes: Array<'patrol' | 'aggressive' | 'defensive'> = [
            'patrol', 'patrol', 'aggressive', 'defensive'
        ];
        const aiType = aiTypes[randomInt(0, aiTypes.length - 1)];

        // Create enemy
        const enemy = new AIShip(this.scene, spawnPos, difficulty, aiType);
        enemy.init();

        // Add plasma trail to enemy
        if (this.effectsManager) {
            this.effectsManager.addTrail(
                enemy.entity.id,
                enemy.mesh,
                new THREE.Vector3(0, 2, 6), // Behind ship (positive Z since ship faces -Z)
                0xff4444 // Red for enemies
            );
        }

        this.enemies.push(enemy);

        return enemy;
    }

    /**
     * Get count of active enemies
     */
    getActiveEnemyCount(): number {
        return this.enemies.filter(e => e.entity.isActive).length;
    }

    /**
     * Get all active enemies
     */
    getActiveEnemies(): AIShip[] {
        return this.enemies.filter(e => e.entity.isActive);
    }

    /**
     * Get enemies within radar range
     */
    getEnemiesInRadarRange(playerPosition: Vector3D, radarRange: number): AIShip[] {
        return this.enemies.filter(enemy => {
            if (!enemy.entity.isActive) return false;

            const dx = enemy.entity.position.x - playerPosition.x;
            const dz = enemy.entity.position.z - playerPosition.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            return distance <= radarRange;
        });
    }

    /**
     * Cleanup dead enemies (remove from array)
     */
    private cleanupDeadEnemies(): void {
        // Only cleanup occasionally to avoid overhead
        if (Math.random() > 0.05) return;

        this.enemies = this.enemies.filter(enemy => {
            if (!enemy.entity.isActive) {
                // Remove trail
                if (this.effectsManager) {
                    this.effectsManager.removeTrail(enemy.entity.id);
                }
                enemy.dispose();
                return false;
            }
            return true;
        });
    }

    /**
     * Clear all enemies
     */
    clearAllEnemies(): void {
        for (const enemy of this.enemies) {
            // Remove trail
            if (this.effectsManager) {
                this.effectsManager.removeTrail(enemy.entity.id);
            }
            enemy.dispose();
        }
        this.enemies = [];
    }

    /**
     * Set max enemies
     */
    setMaxEnemies(max: number): void {
        this.config.maxEnemies = max;
    }

    /**
     * Get configuration
     */
    getConfig(): SpawnerConfig {
        return { ...this.config };
    }

    /**
     * Cleanup
     */
    dispose(): void {
        this.clearAllEnemies();
    }
}
