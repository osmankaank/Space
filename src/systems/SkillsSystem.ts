// ================================================
// Skills System - Progression Logic
// ================================================

import { eventBus, GameEvents } from '../core/EventBus';
import type { PlayerEntity } from '../types';

// import { SKILL_TREE } from '../constants';
const SKILL_TREE: any[] = []; // Placeholder

export class SkillsSystem {
    private isInitialized = false;
    private unlockedSkills: Set<string> = new Set();
    private skillPoints: number = 0;

    // Reference to player entity (assigned during update or init)
    private player: PlayerEntity | null = null;

    constructor() { }

    /**
     * Initialize system
     */
    init(): void {
        if (this.isInitialized) return;

        // Listen for events
        eventBus.on('ui:skill_attempt_unlock', this.handleUnlockAttempt.bind(this));
        eventBus.on(GameEvents.ENTITY_DESTROYED, this.handleEntityDestroyed.bind(this)); // For XP -> SP?

        // Initial state logic if needed
        this.isInitialized = true;
    }

    /**
     * Set player reference
     */
    setPlayer(player: PlayerEntity): void {
        this.player = player;
    }

    /**
     * Handle unlock attempt
     */
    private handleUnlockAttempt(data: { skillId: string }): void {
        if (!this.player) return;

        const skill = SKILL_TREE.find((s: any) => s.id === data.skillId);
        if (!skill) return;

        // Check if already unlocked
        if (this.unlockedSkills.has(skill.id)) {
            return;
        }

        // Check prerequisites
        const hasPrereqs = skill.prerequisites.every((prereqId: any) => this.unlockedSkills.has(prereqId));
        if (!hasPrereqs) {
            eventBus.emit(GameEvents.UI_NOTIFICATION, { message: 'Prerequisites not met!', type: 'error' });
            return;
        }

        // Check cost (Using a mock SP count for now, or assume Player has SP)
        // We'll add 'skillPoints' to Player or GameState. Let's assume GameState has it or it's local.
        // For this task, I'll store SP locally in this system or on Player.
        // PlayerEntity has 'experience'. We can convert XP to Level to SP.
        // For simplicity, let's say Player has SP.

        // Let's deduce from a local var for now to make it "work" blindly or assume infinite for testing? 
        // No, user wants it working.
        // I will interpret 'skillPoints' from valid level calculation.
        const currentLevel = this.calculateLevel(this.player.experience);
        const totalSP = currentLevel * 1; // 1 SP per level
        const usedSP = Array.from(this.unlockedSkills).reduce((acc, id) => {
            const s = SKILL_TREE.find((n: any) => n.id === id);
            return acc + (s ? s.cost : 0);
        }, 0);

        const availableSP = totalSP - usedSP;

        if (availableSP < skill.cost) {
            eventBus.emit(GameEvents.UI_NOTIFICATION, { message: 'Not enough Skill Points!', type: 'error' });
            return;
        }

        // Unlock
        this.unlockSkill(skill);
    }

    /**
     * Unlock a skill and apply effects
     */
    private unlockSkill(skill: any): void {
        if (!this.player) return;

        this.unlockedSkills.add(skill.id);

        // Apple Effect
        this.applySkillEffect(skill);

        // Notify UI
        eventBus.emit(GameEvents.UI_NOTIFICATION, { message: `Unlocked: ${skill.name}`, type: 'success' });
        // Refresh UI state (would need a specific event to refresh tree)
        // We can emit a generic UI update or specific one
        this.updateUI();
    }

    /**
     * Apply skill stats
     */
    private applySkillEffect(skill: any): void {
        if (!this.player) return;

        if (skill.effect.type === 'stat_bonus') {
            const amount = skill.effect.amount || 0;
            switch (skill.effect.statType) {
                case 'health':
                    this.player.maxHealth *= (1 + amount / 100);
                    this.player.health = this.player.maxHealth; // Heal on upgrade?
                    break;
                case 'shield':
                    this.player.maxShield *= (1 + amount / 100);
                    break;
                case 'damage':
                    this.player.configurations.forEach(c => {
                        if (c.config) c.config.damage *= (1 + amount / 100);
                    });
                    break;
                case 'speed':
                    this.player.configurations.forEach(c => {
                        if (c.config) c.config.speed *= (1 + amount / 100);
                    });
                    break;
            }
        }
    }

    /**
     * Calculate level from XP
     */
    private calculateLevel(xp: number): number {
        return Math.floor(Math.sqrt(xp / 100)) + 1;
    }

    private handleEntityDestroyed(data: any): void {
        // Maybe update SP check?
        this.updateUI();
    }

    private updateUI(): void {
        if (!this.player) return;

        const level = this.calculateLevel(this.player.experience);
        const totalSP = level;
        const usedSP = Array.from(this.unlockedSkills).reduce((acc, id) => {
            const s = SKILL_TREE.find((n: any) => n.id === id);
            return acc + (s ? s.cost : 0);
        }, 0);

        // Send data to HUD (HUD needs to listen to this or we access HUD direct?)
        // Better to emit event
        // We'll need to add a listener in HUD for this.
    }

    /**
     * Update loop
     */
    update(player: PlayerEntity): void {
        this.player = player;
        // Periodic updates?
    }

    dispose(): void {
        eventBus.clearEvent('ui:skill_attempt_unlock');
    }
}

export const skillsSystem = new SkillsSystem();
