// ================================================
// Entity Manager - ECS-style Entity Management
// ================================================

import type { Entity, EntityType, Vector3D } from '../types';
import { generateId } from '../utils';

export class EntityManager {
    private entities: Map<string, Entity> = new Map();
    private entitiesByType: Map<EntityType, Set<string>> = new Map();
    private isInitialized = false;

    constructor() {
        // Initialize type sets
        const types: EntityType[] = [
            'player', 'enemy_ship', 'ai_alien', 'projectile',
            'rocket', 'space_station', 'warp_beacon', 'asteroid', 'pickup'
        ];
        types.forEach(type => {
            this.entitiesByType.set(type, new Set());
        });
    }

    /**
     * Initialize entity manager
     */
    init(): void {
        if (this.isInitialized) return;
        this.isInitialized = true;
    }

    /**
     * Create a new entity
     */
    createEntity<T extends Entity>(type: EntityType, data: Partial<T>): T {
        const id = generateId();
        const entity: T = {
            id,
            type,
            position: { x: 0, y: 0, z: 0 },
            rotation: 0,
            isActive: true,
            ...data,
        } as T;

        this.entities.set(id, entity);
        this.entitiesByType.get(type)?.add(id);

        return entity;
    }

    /**
     * Register an entity with a specific ID (for network-synced entities)
     */
    registerEntity<T extends Entity>(entity: T): T {
        this.entities.set(entity.id, entity);
        if (!this.entitiesByType.has(entity.type)) {
            this.entitiesByType.set(entity.type, new Set());
        }
        this.entitiesByType.get(entity.type)!.add(entity.id);
        return entity;
    }

    /**
     * Get entity by ID
     */
    getEntity<T extends Entity>(id: string): T | undefined {
        return this.entities.get(id) as T | undefined;
    }

    /**
     * Get all entities of a type (active only)
     */
    getEntitiesByType<T extends Entity>(type: EntityType): T[] {
        const ids = this.entitiesByType.get(type);
        if (!ids) return [];

        return Array.from(ids)
            .map(id => this.entities.get(id) as T)
            .filter(e => e && e.isActive);
    }

    /**
     * Get all entities of a type including inactive ones.
     * Used when you need to find a dead entity (e.g. player during respawn).
     */
    getEntitiesByTypeAll<T extends Entity>(type: EntityType): T[] {
        const ids = this.entitiesByType.get(type);
        if (!ids) return [];

        return Array.from(ids)
            .map(id => this.entities.get(id) as T)
            .filter(e => !!e);
    }

    /**
     * Get all active entities
     */
    getAllActiveEntities(): Entity[] {
        return Array.from(this.entities.values()).filter(e => e.isActive);
    }

    /**
     * Update entity
     */
    updateEntity<T extends Entity>(id: string, updates: Partial<T>): T | undefined {
        const entity = this.entities.get(id);
        if (!entity) return undefined;

        Object.assign(entity, updates);
        return entity as T;
    }

    /**
     * Set entity position
     */
    setPosition(id: string, position: Vector3D): void {
        const entity = this.entities.get(id);
        if (entity) {
            entity.position = { ...position };
        }
    }

    /**
     * Set entity rotation
     */
    setRotation(id: string, rotation: number): void {
        const entity = this.entities.get(id);
        if (entity) {
            entity.rotation = rotation;
        }
    }

    /**
     * Deactivate entity
     */
    deactivateEntity(id: string): void {
        const entity = this.entities.get(id);
        if (entity) {
            entity.isActive = false;
        }
    }

    /**
     * Activate entity
     */
    activateEntity(id: string): void {
        const entity = this.entities.get(id);
        if (entity) {
            entity.isActive = true;
        }
    }

    /**
     * Remove entity permanently
     */
    removeEntity(id: string): void {
        const entity = this.entities.get(id);
        if (entity) {
            this.entitiesByType.get(entity.type)?.delete(id);
            this.entities.delete(id);
        }
    }

    /**
     * Remove all entities of a type
     */
    removeEntitiesByType(type: EntityType): void {
        const ids = this.entitiesByType.get(type);
        if (ids) {
            ids.forEach(id => this.entities.delete(id));
            ids.clear();
        }
    }

    /**
     * Get entities in radius
     */
    getEntitiesInRadius(position: Vector3D, radius: number, types?: EntityType[]): Entity[] {
        const entities = types
            ? types.flatMap(t => this.getEntitiesByType(t))
            : this.getAllActiveEntities();

        return entities.filter(entity => {
            const dx = entity.position.x - position.x;
            const dz = entity.position.z - position.z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            return distance <= radius;
        });
    }

    /**
     * Find nearest entity of type
     */
    findNearestEntity(position: Vector3D, type: EntityType, maxDistance?: number): Entity | undefined {
        const entities = this.getEntitiesByType(type);
        let nearest: Entity | undefined;
        let nearestDistance = maxDistance ?? Infinity;

        for (const entity of entities) {
            const dx = entity.position.x - position.x;
            const dz = entity.position.z - position.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearest = entity;
            }
        }

        return nearest;
    }

    /**
     * Get entity count
     */
    getEntityCount(type?: EntityType): number {
        if (type) {
            return this.entitiesByType.get(type)?.size ?? 0;
        }
        return this.entities.size;
    }

    /**
     * Clear all entities
     */
    clear(): void {
        this.entities.clear();
        this.entitiesByType.forEach(set => set.clear());
    }

    /**
     * Cleanup inactive entities.
     * Player entities are NEVER cleaned up — they persist for respawn.
     */
    cleanup(): void {
        for (const [id, entity] of this.entities) {
            if (!entity.isActive && entity.type !== 'player') {
                this.removeEntity(id);
            }
        }
    }
}

// Singleton instance
export const entityManager = new EntityManager();
