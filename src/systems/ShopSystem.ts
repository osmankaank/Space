// ================================================
// Shop System - In-Game Purchases
// ================================================

import { eventBus, GameEvents } from '../core/EventBus';
import type { PlayerEntity } from '../types';

// import { SHOP_ITEMS } from '../constants';
const SHOP_ITEMS: any[] = []; // Placeholder

export class ShopSystem {
    private isOpen = false;
    private playerCredits = 0;
    private playerUridium = 0;
    private shopContainer: HTMLElement | null = null;
    private itemsContainer: HTMLElement | null = null;
    private isInitialized = false;

    // Execution Context
    private player: PlayerEntity | null = null;
    private currentUridium: number = 0;

    constructor() { }

    /**
     * Initialize shop system
     */
    init(): void {
        if (this.isInitialized) return;

        this.shopContainer = document.getElementById('shop-modal');
        this.itemsContainer = document.getElementById('shop-items');

        // Listen for shop events
        eventBus.on(GameEvents.SHOP_OPEN, this.open.bind(this));
        eventBus.on(GameEvents.SHOP_CLOSE, this.close.bind(this));
        eventBus.on(GameEvents.CREDITS_CHANGE, this.handleCreditsChange.bind(this));

        // Setup close button
        document.getElementById('shop-close')?.addEventListener('click', () => {
            this.close();
        });

        // Setup shop button in HUD
        document.getElementById('btn-shop')?.addEventListener('click', () => {
            this.toggle();
        });

        // Keyboard shortcut
        eventBus.on(GameEvents.INPUT_KEY_DOWN, (data: { key: string }) => {
            if (data.key === 'b') {
                this.toggle();
            }
            if (data.key === 'escape' && this.isOpen) {
                this.close();
            }
        });

        this.renderShopItems();
        this.isInitialized = true;
    }

    /**
     * Update system with player reference
     */
    update(player: PlayerEntity, uridium: number): void {
        this.player = player;
        this.currentUridium = uridium;

        // Optimize: Only update UI if credits changed significantly or if shop is open
        if (this.isOpen) {
            // Check for external credit changes (like loot)
            if (Math.floor(player.credits) !== this.playerCredits) {
                this.handleCreditsChange({ credits: player.credits });
            }
            // Check for uridium changes
            if (uridium !== this.playerUridium) {
                this.playerUridium = uridium;
                this.updateCurrencyDisplay(this.playerCredits, this.playerUridium);
            }
        }
    }

    /**
     * Render shop items to UI
     */
    private renderShopItems(): void {
        if (!this.itemsContainer) return;

        this.itemsContainer.innerHTML = '';

        // Define categories and their display names
        const categories: Record<string, string> = {
            'ammo': 'AMMUNITION & ROCKETS',
            'weapons': 'WEAPONS & BOOSTERS',
            'shields': 'SHIELD GENERATORS',
            'engines': 'ENGINES & SPEED'
        };

        // Group items
        const groupedItems: Record<string, any[]> = {};
        for (const item of SHOP_ITEMS) {
            if (!groupedItems[item.category]) groupedItems[item.category] = [];
            groupedItems[item.category].push(item);
        }

        // Render each category
        for (const [catKey, catName] of Object.entries(categories)) {
            const items = groupedItems[catKey] || [];
            if (items.length === 0) continue;

            // Category Header
            const header = document.createElement('div');
            header.className = 'shop-category-header';
            header.style.width = '100%';
            header.style.padding = '10px';
            header.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
            header.style.marginTop = '10px';
            header.style.marginBottom = '10px';
            header.style.color = '#88ccff';
            header.style.fontWeight = 'bold';
            header.style.borderLeft = '4px solid #88ccff';
            header.textContent = catName;
            this.itemsContainer.appendChild(header);

            // Items Grid for this category
            const grid = document.createElement('div');
            grid.className = 'shop-category-grid';
            grid.style.display = 'grid';
            grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(200px, 1fr))';
            grid.style.gap = '10px';
            grid.style.marginBottom = '20px';

            for (const item of items) {
                const itemElement = document.createElement('div');
                itemElement.className = 'shop-item';
                itemElement.dataset.itemId = item.id;
                // Add some inline style for the card look if CSS is missing
                itemElement.style.background = 'rgba(0,0,0,0.6)';
                itemElement.style.border = '1px solid rgba(255,255,255,0.1)';
                itemElement.style.padding = '10px';
                itemElement.style.display = 'flex';
                itemElement.style.flexDirection = 'column';
                itemElement.style.justifyContent = 'space-between';

                const currencySymbol = '¢'; // Constants imply credits mostly, need check?
                // Actually constants SHOP_ITEMS has prices but not currency field? 
                // Ah, Types/index.ts ShopItem has price, but NO currency field.
                // Assuming all Credits for now or check price?
                // Wait, previous file content had currency: 'credits' | 'uridium'.
                // Did I view an old version or did constants change?
                // Constants file (lines 76-94) does NOT have currency field!
                // It just has price.
                // So I will assume everything is CREDITS for now, or check ID/price range?
                // I'll assume 'credits' symbol.

                itemElement.innerHTML = `
                    <div class="shop-item-icon" style="font-size: 2em; text-align: center; margin-bottom: 10px;">${item.icon}</div>
                    <div class="shop-item-info">
                        <h4 style="margin: 0; color: #fff;">${item.name}</h4>
                        <p style="font-size: 0.8em; color: #aaa;">${item.description}</p>
                    </div>
                    <div class="shop-item-price credits" style="margin-top: 10px; font-weight: bold; color: #ffd700;">
                        <span>${item.price}</span>
                        <span class="currency-symbol">¢</span>
                    </div>
                    <button class="shop-buy-btn" data-item="${item.id}" style="margin-top: 10px; padding: 5px; background: #2ecc71; border: none; color: white; cursor: pointer;">BUY</button>
                `;

                // Buy button click
                const buyBtn = itemElement.querySelector('.shop-buy-btn');
                buyBtn?.addEventListener('click', () => {
                    this.purchaseItem(item.id);
                });

                grid.appendChild(itemElement);
            }
            this.itemsContainer.appendChild(grid);
        }
    }

    /**
     * Update currency display
     */
    updateCurrencyDisplay(credits: number, uridium: number): void {
        this.playerCredits = credits;
        this.playerUridium = uridium;

        const creditsEl = document.querySelector('.shop-credits-value');
        const uridiumEl = document.querySelector('.shop-uridium-value');

        // Note: HUD might have its own display, so we check if these exist inside the modal
        // or if we are targeting the HUD? 
        // The modal HTML has .shop-credits, .shop-credits-value is not in index.html, it's <span id="shop-credits">
        const shopCreditsEl = document.getElementById('shop-credits');
        if (shopCreditsEl) shopCreditsEl.textContent = credits.toString();

        // Note: Uridium display might be missing in index.html inside shop modal, assuming credits for now.

        // Update buy button states
        this.itemsContainer?.querySelectorAll('.shop-item').forEach(el => {
            const itemId = (el as HTMLElement).dataset.itemId;
            const item = SHOP_ITEMS.find((i: any) => i.id === itemId);
            const buyBtn = el.querySelector('.shop-buy-btn') as HTMLButtonElement;

            if (item && buyBtn) {
                // For now, assume everything is credits as constants lack currency field
                const canAfford = credits >= item.price;

                buyBtn.disabled = !canAfford;
                buyBtn.classList.toggle('disabled', !canAfford);
            }
        });
    }

    /**
     * Handle credits change event
     */
    private handleCreditsChange(data: { credits: number }): void {
        this.playerCredits = data.credits;
        this.updateCurrencyDisplay(this.playerCredits, this.playerUridium);
    }

    /**
     * Purchase an item
     */
    purchaseItem(itemId: string): boolean {
        // If we have player ref, process directly
        if (this.player) {
            return this.processPurchase(this.player, itemId, this.currentUridium);
        }

        // Fallback or error if no player (shouldn't happen if update is called)
        console.warn('ShopSystem: purchase attempted but player not linked');
        return false;
    }

    /**
     * Process purchase (called from game with player reference)
     */
    processPurchase(player: PlayerEntity, itemId: string, uridium: number): boolean {
        const item = SHOP_ITEMS.find(i => i.id === itemId);
        if (!item) return false;

        // Check currency (Assume Credits for all items as constants lack currency field)
        if (player.credits < item.price) {
            eventBus.emit(GameEvents.UI_NOTIFICATION, {
                message: 'Not enough credits!',
                type: 'error'
            });
            return false;
        }
        player.credits -= item.price;

        // Apply effect (Data Driven)
        this.applyShopEffect(player, item.effect);

        // Notify success
        eventBus.emit(GameEvents.UI_NOTIFICATION, {
            message: `Purchased: ${item.name}`,
            type: 'success'
        });
        eventBus.emit(GameEvents.CREDITS_CHANGE, { credits: player.credits });

        return true;
    }

    /**
     * Apply shop item effect
     */
    private applyShopEffect(player: PlayerEntity, effect: any): void {
        switch (effect.type) {
            case 'ammo':
                if (effect.ammoType && effect.ammoAmount) {
                    const ammo = player.ammo.find(a => a.id === effect.ammoType);
                    if (ammo) ammo.count += effect.ammoAmount;

                    // Also handle rockets if needed, but ammoType usually refers to laser ammo
                    // If ammoType is 5 (rockets from constant), handle separately?
                    // Constants used id 5 for rockets. My Player ammo array only has 1-4.
                    // Rockets are in player.rockets.
                    if (effect.ammoType === 5) {
                        // Default rocket id 1
                        const rocket = player.rockets.find(r => r.id === 1);
                        if (rocket) rocket.count += effect.ammoAmount;
                    }
                }
                break;
            case 'stat_boost':
                // Simple stat application.
                // Assuming permanent boost to base stats OR current values
                // For shield boost:
                if (effect.statType === 'shield' && effect.statAmount) {
                    // Increase Max Shield by %? Or flat? Description says +20%.
                    // Logic: player.maxShield *= (1 + amount/100)
                    const multiplier = 1 + (effect.statAmount / 100);
                    player.maxShield = Math.floor(player.maxShield * multiplier);
                    player.shield = player.maxShield; // Restore
                }
                else if (effect.statType === 'speed' && effect.statAmount) {
                    const multiplier = 1 + (effect.statAmount / 100);
                    player.speed = Math.floor(player.speed * multiplier);
                    player.configurations.forEach(c => c.config.speed = Math.floor(c.config.speed * multiplier));
                }
                else if (effect.statType === 'damage' && effect.statAmount) {
                    const multiplier = 1 + (effect.statAmount / 100);
                    player.configurations.forEach(c => c.config.damage = Math.floor(c.config.damage * multiplier));
                }
                break;
        }
    }

    /**
     * Toggle shop open/close
     */
    toggle(): void {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }

    /**
     * Open shop
     */
    open(): void {
        if (this.shopContainer) {
            this.shopContainer.classList.remove('hidden');
            this.isOpen = true;
            // Refresh currency on open
            if (this.player) {
                this.updateCurrencyDisplay(this.player.credits, this.currentUridium);
            }
        }
    }

    /**
     * Close shop
     */
    close(): void {
        if (this.shopContainer) {
            this.shopContainer.classList.add('hidden');
            this.isOpen = false;
        }
    }

    /**
     * Get shop items
     */
    getItems(): any[] {
        return [...SHOP_ITEMS];
    }

    /**
     * Check if shop is open
     */
    getIsOpen(): boolean {
        return this.isOpen;
    }

    /**
     * Cleanup
     */
    dispose(): void {
        eventBus.clearEvent(GameEvents.SHOP_OPEN);
        eventBus.clearEvent(GameEvents.SHOP_CLOSE);
    }
}

// Singleton instance
export const shopSystem = new ShopSystem();
