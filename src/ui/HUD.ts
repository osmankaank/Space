// ================================================
// HUD Manager - UI Updates (LoL Style Redesign)
// ================================================
import { eventBus, GameEvents } from '../core/EventBus';
import { formatTime, formatNumber } from '../utils';
import type { PlayerEntity, TeamType } from '../types';

export class HUDManager {
    private elements: {
        loadingScreen: HTMLElement | null;
        loadingBar: HTMLElement | null;
        loadingText: HTMLElement | null;
        hud: HTMLElement | null;
        matchTimer: HTMLElement | null;
        earthTickets: HTMLElement | null;
        marsTickets: HTMLElement | null;

        // Vitals
        healthBar: HTMLElement | null;
        healthValue: HTMLElement | null;
        shieldBar: HTMLElement | null;
        shieldValue: HTMLElement | null;
        shipPortrait: HTMLElement | null;
        levelBadge: HTMLElement | null;

        // Stats
        statSpeed: HTMLElement | null;
        statDamage: HTMLElement | null;

        // Progress
        expBar: HTMLElement | null;
        expText: HTMLElement | null;

        // Currency
        creditsValue: HTMLElement | null;
        uridiumValue: HTMLElement | null;

        // Info
        targetDisplay: HTMLElement | null;
        killFeed: HTMLElement | null;
        notifications: HTMLElement | null;

        // Controls
        config1: HTMLElement | null;
        config2: HTMLElement | null;
        ammoSlots: NodeListOf<HTMLElement> | null;

        // Match End Modal
        matchEndModal: HTMLElement | null;
        resultTitle: HTMLElement | null;
        resultSubtitle: HTMLElement | null;
        earthFinal: HTMLElement | null;
        marsFinal: HTMLElement | null;
        btnReturnMenu: HTMLElement | null;
    };

    private minimapCanvas: HTMLCanvasElement | null = null;
    private minimapCtx: CanvasRenderingContext2D | null = null;
    private isInitialized = false;
    
    // Enhanced minimap state
    private minimapDragging = false;
    private minimapPosition = { x: window.innerWidth - 270, y: 20 };
    private minimapDragOffset = { x: 0, y: 0 };
    private minimapClickTarget: { x: number, z: number } | null = null;
    private minimapClickTime = 0;
    private portals: Array<{ x: number, z: number }> = [];

    // Config debounce
    private lastConfigNotificationTime = 0;

    constructor() {
        this.elements = {
            loadingScreen: null,
            loadingBar: null,
            loadingText: null,
            hud: null,
            matchTimer: null,
            earthTickets: null,
            marsTickets: null,
            healthBar: null,
            healthValue: null,
            shieldBar: null,
            shieldValue: null,
            shipPortrait: null,
            levelBadge: null,
            statSpeed: null,
            statDamage: null,
            expBar: null,
            expText: null,
            creditsValue: null,
            uridiumValue: null,
            targetDisplay: null,
            killFeed: null,
            notifications: null,
            config1: null,
            config2: null,
            ammoSlots: null,
            matchEndModal: null,
            resultTitle: null,
            resultSubtitle: null,
            earthFinal: null,
            marsFinal: null,
            btnReturnMenu: null,
        };
    }

    /**
     * Initialize HUD
     */
    init(): void {
        if (this.isInitialized) return;

        // Cache DOM elements
        this.cacheElements();

        // Setup minimap
        this.setupMinimap();

        // Setup event listeners
        this.setupEventListeners();

        this.isInitialized = true;
    }

    /**
     * Cache DOM elements
     */
    private cacheElements(): void {
        this.elements = {
            loadingScreen: document.getElementById('loading-screen'),
            loadingBar: document.querySelector('.loading-bar'),
            loadingText: document.querySelector('.loading-text'),
            hud: document.getElementById('hud'),
            matchTimer: document.getElementById('match-timer'),
            earthTickets: document.getElementById('earth-tickets'),
            marsTickets: document.getElementById('mars-tickets'),

            healthBar: document.getElementById('health-bar'),
            healthValue: document.getElementById('health-value'),
            shieldBar: document.getElementById('shield-bar'),
            shieldValue: document.getElementById('shield-value'),
            shipPortrait: document.getElementById('ship-portrait'),
            levelBadge: document.getElementById('level-badge'),

            statSpeed: document.getElementById('stat-speed'),
            statDamage: document.getElementById('stat-damage'),

            expBar: document.getElementById('exp-bar'),
            expText: document.getElementById('exp-text'),

            creditsValue: document.getElementById('credits-value'),
            uridiumValue: document.getElementById('uridium-value'),

            targetDisplay: document.getElementById('target-display'),
            killFeed: document.getElementById('kill-feed'),
            notifications: document.getElementById('notifications'),

            config1: document.getElementById('config-1'),
            config2: document.getElementById('config-2'),
            ammoSlots: document.querySelectorAll('.ammo-slot'),

            // Match End Modal
            matchEndModal: document.getElementById('match-end-modal'),
            resultTitle: document.getElementById('result-title'),
            resultSubtitle: document.getElementById('result-subtitle'),
            earthFinal: document.getElementById('earth-final'),
            marsFinal: document.getElementById('mars-final'),
            btnReturnMenu: document.getElementById('btn-return-menu'),
        };

        this.minimapCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
    }

    /**
     * Setup minimap canvas
     */
    private setupMinimap(): void {
        if (this.minimapCanvas) {
            // Set canvas size to include header (250x250 + 30px header)
            this.minimapCanvas.width = 250;
            this.minimapCanvas.height = 280; // 250 + 30 for header
            
            this.minimapCtx = this.minimapCanvas.getContext('2d');
            
            // Make canvas draggable and interactive - DarkOrbit clean style
            this.minimapCanvas.style.cursor = 'move';
            this.minimapCanvas.style.position = 'absolute';
            this.minimapCanvas.style.left = this.minimapPosition.x + 'px';
            this.minimapCanvas.style.top = this.minimapPosition.y + 'px';
            this.minimapCanvas.style.zIndex = '100';
            this.minimapCanvas.style.border = '1px solid rgba(60, 90, 120, 0.8)';
            this.minimapCanvas.style.borderRadius = '4px';
            this.minimapCanvas.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.5)';
            this.minimapCanvas.style.background = 'rgba(10, 15, 25, 0.95)';
            
            // Event listeners for dragging
            this.minimapCanvas.addEventListener('mousedown', this.onMinimapMouseDown.bind(this));
            window.addEventListener('mousemove', this.onMinimapMouseMove.bind(this));
            window.addEventListener('mouseup', this.onMinimapMouseUp.bind(this));
        }
    }

    /**
     * Setup event listeners
     */
    private setupEventListeners(): void {
        // Main updates
        eventBus.on(GameEvents.UI_UPDATE_HUD, this.handleHUDUpdate.bind(this)); // Generic update triggers stats refresh
        eventBus.on('ui:update_stats', (player: PlayerEntity) => this.updatePlayerStats(player));

        eventBus.on(GameEvents.TICKETS_UPDATE, this.handleTicketsUpdate.bind(this));
        eventBus.on(GameEvents.CREDITS_CHANGE, this.handleCreditsChange.bind(this));
        eventBus.on(GameEvents.PLAYER_TARGET_LOCK, this.handleTargetLock.bind(this));
        eventBus.on(GameEvents.PLAYER_TARGET_UNLOCK, this.handleTargetUnlock.bind(this));
        eventBus.on(GameEvents.PLAYER_CONFIG_CHANGE, this.handleConfigChange.bind(this));
        eventBus.on(GameEvents.PLAYER_AMMO_CHANGE, this.handleAmmoChange.bind(this));
        eventBus.on(GameEvents.UI_KILL_FEED, this.handleKillFeed.bind(this));
        eventBus.on(GameEvents.UI_NOTIFICATION, this.handleNotification.bind(this));

        // Match end event
        eventBus.on('tickets:matchEnd', this.handleMatchEnd.bind(this));

        // Ammo clicks
        this.elements.ammoSlots?.forEach((slot, index) => {
            slot.addEventListener('click', () => {
                eventBus.emit(GameEvents.PLAYER_AMMO_CHANGE, { ammoType: index + 1 });
            });
        });

        // Join Lobby code modal
        document.getElementById('join-close')?.addEventListener('click', () => this.hideModal('join-modal'));

        // Return to menu button
        this.elements.btnReturnMenu?.addEventListener('click', () => {
            this.hideMatchEndModal();
            eventBus.emit('match:returnToMenu', {});
        });

        // Setup Minimap
        this.setupMinimap();
    }

    updateLoading(progress: number, text?: string): void {
        if (this.elements.loadingBar) {
            this.elements.loadingBar.style.width = `${progress}%`;
        }
        if (this.elements.loadingText && text) {
            this.elements.loadingText.textContent = text;
        }
    }

    showGame(): void {
        if (this.elements.loadingScreen) {
            this.elements.loadingScreen.classList.add('hidden');
        }
        if (this.elements.hud) {
            this.elements.hud.classList.remove('hidden');
        }
        // Also hide main menu and lobby if open (handled by MainMenu/LobbySystem usually, but safe to force)
        document.getElementById('main-menu')?.classList.add('hidden');
        document.getElementById('lobby-screen')?.classList.add('hidden');
    }

    /**
     * Update player stats display
     */
    updatePlayerStats(player: PlayerEntity): void {
        if (!player) return;

        // Health & Shield
        const healthPercent = Math.max(0, Math.min(100, (player.health / player.maxHealth) * 100));
        const shieldPercent = Math.max(0, Math.min(100, (player.shield / player.maxShield) * 100));

        if (this.elements.healthBar) this.elements.healthBar.style.width = `${healthPercent}%`;
        if (this.elements.healthValue) this.elements.healthValue.textContent = Math.ceil(player.health).toString();

        if (this.elements.shieldBar) this.elements.shieldBar.style.width = `${shieldPercent}%`;
        if (this.elements.shieldValue) this.elements.shieldValue.textContent = Math.ceil(player.shield).toString();

        // Level
        if (this.elements.levelBadge) this.elements.levelBadge.textContent = player.level.toString();

        // Stats (Speed / Damage)
        // Note: Damage might need calculation from config + boosters
        const damage = player.configurations[player.currentConfig - 1]?.config.damage || 0;

        if (this.elements.statSpeed) this.elements.statSpeed.textContent = Math.round(player.speed).toString();
        if (this.elements.statDamage) this.elements.statDamage.textContent = Math.round(damage).toString();

        // XP Bar
        // Assuming maxXP grows with level, e.g. level * 1000
        const maxXP = player.level * 1000;
        const xpPercent = Math.min(100, (player.experience / maxXP) * 100);

        if (this.elements.expBar) this.elements.expBar.style.width = `${xpPercent}%`;
        if (this.elements.expText) this.elements.expText.textContent = `${Math.floor(player.experience)} / ${maxXP} XP`;

        // Uridium (if tracked)
        // Assuming we pass it via event or it's on player entity (not currently TS standard but we'll safeguard)
        if ((player as any).uridium !== undefined) {
            if (this.elements.uridiumValue) this.elements.uridiumValue.textContent = formatNumber((player as any).uridium);
        }

        // Ammo visibility check
        this.updateAmmoVisibility(player);
    }

    /**
     * Update active ammo slot visibility based on inventory
     */
    private updateAmmoVisibility(player: PlayerEntity): void {
        if (!this.elements.ammoSlots) return;

        this.elements.ammoSlots.forEach((slot, index) => {
            // Check if player has this ammo type
            // AmmoType 1 (x1) is index 0
            const ammoId = index + 1;
            const ammoType = player.ammo.find(a => a.id === ammoId);

            if (ammoType) {
                slot.style.opacity = '1';
                slot.style.visibility = 'visible'; // Force visible

                // Specific fix for x2 (index 1) - Blue color
                if (index === 1) {
                    slot.style.color = '#00bfff'; // Deep Sky Blue
                    slot.style.textShadow = '0 0 5px #00bfff';
                }

                const countSpan = slot.querySelector('.ammo-count');
                if (countSpan) {
                    countSpan.textContent = ammoType.isInfinite ? '∞' : formatNumber(ammoType.count);

                    // Also color the count
                    if (index === 1) (countSpan as HTMLElement).style.color = '#00bfff';
                }

                // Highlight selected
                const isActive = player.selectedAmmo === ammoId;

                // Define colors per ammo index
                const ammoColors = ['#00ff00', '#00bfff', '#ff00ff', '#ffa500'];
                const hColor = ammoColors[index] || '#ffffff';

                if (isActive) {
                    slot.classList.add('active');
                    slot.style.borderColor = hColor; // Dynamic color
                    slot.style.boxShadow = `0 0 10px ${hColor}, inset 0 0 10px rgba(255,255,255,0.2)`;
                    slot.style.transform = 'scale(1.1)';
                } else {
                    slot.classList.remove('active');
                    slot.style.borderColor = 'transparent';
                    slot.style.boxShadow = 'none';
                    slot.style.transform = 'scale(1)';
                }
            } else {
                slot.style.opacity = '0.3';
            }
        });
    }

    updateTimer(remainingSeconds: number): void {
        if (this.elements.matchTimer) {
            this.elements.matchTimer.textContent = formatTime(remainingSeconds);
        }
    }

    private handleHUDUpdate(_data: { health?: number; shield?: number }): void {
        // Triggered by main loop or events
        // Usually we get full player update via 'ui:update_stats'
    }

    private handleTicketsUpdate(data: { earthTickets: number; marsTickets: number }): void {
        if (this.elements.earthTickets) this.elements.earthTickets.textContent = data.earthTickets.toString();
        if (this.elements.marsTickets) this.elements.marsTickets.textContent = data.marsTickets.toString();
    }

    private handleCreditsChange(data: { credits?: number; uridium?: number }): void {
        if (data.uridium !== undefined) {
            if (this.elements.uridiumValue) this.elements.uridiumValue.textContent = formatNumber(data.uridium);
        }
    }

    private handleTargetLock(data: { target: { type: string, health?: number, maxHealth?: number } }): void {
        if (this.elements.targetDisplay) {
            this.elements.targetDisplay.innerHTML = `
                <div class="target-locked-frame">
                    <span class="target-name">${data.target.type.toUpperCase()}</span>
                </div>
            `;
            this.elements.targetDisplay.classList.add('locked');
        }
    }

    private handleTargetUnlock(): void {
        if (this.elements.targetDisplay) {
            this.elements.targetDisplay.innerHTML = '<span class="no-target">NO TARGET</span>';
            this.elements.targetDisplay.classList.remove('locked');
        }
    }

    private handleConfigChange(data?: { configId: number }): void {
        if (!data) return;

        this.elements.config1?.classList.toggle('active', data.configId === 1);
        this.elements.config2?.classList.toggle('active', data.configId === 2);

        // Debounce notification
        const now = Date.now();
        if (now - this.lastConfigNotificationTime > 2000) {
            this.handleNotification({ message: `Config ${data.configId} Active`, type: 'info' });
            this.lastConfigNotificationTime = now;
        }
    }

    private handleAmmoChange(data: { ammoType: number }): void {
        this.elements.ammoSlots?.forEach((slot, index) => {
            slot.classList.toggle('active', index + 1 === data.ammoType);
        });
    }

    private handleKillFeed(data: { killer: string; victim: string; killerTeam: TeamType }): void {
        if (!this.elements.killFeed) return;

        const entry = document.createElement('div');
        entry.className = 'kill-entry';
        entry.innerHTML = `
            <span class="killer ${data.killerTeam}-color">${data.killer}</span>
            <span>→</span>
            <span class="victim">${data.victim}</span>
        `;
        this.elements.killFeed.prepend(entry);

        while (this.elements.killFeed.children.length > 5) {
            this.elements.killFeed.lastChild?.remove();
        }
        setTimeout(() => entry.remove(), 5000);
    }

    private handleNotification(data: { message: string; type?: string }): void {
        if (!this.elements.notifications) return;

        // Avoid duplicate consecutive messages
        const first = this.elements.notifications.firstElementChild as HTMLElement | null;
        if (first && first.textContent === data.message) {
            // Already showing same message at top — skip
            return;
        }

        const notification = document.createElement('div');
        notification.className = `notification ${data.type || ''}`;
        notification.textContent = data.message;

        // Prepend for log style (newest top)
        this.elements.notifications.prepend(notification);

        // Max log size
        if (this.elements.notifications.children.length > 8) {
            this.elements.notifications.lastChild?.remove();
        }

        // Auto-remove after 4 seconds
        setTimeout(() => {
            notification.classList.add('fade-out');
            setTimeout(() => notification.remove(), 300); // Wait for transition
        }, 4000);
    }

    updateMinimap(
        playerPosition: { x: number; z: number },
        entities: { x: number; z: number; team: TeamType; type: string }[],
        worldSize: number
    ): void {
        if (!this.minimapCtx || !this.minimapCanvas) return;

        const ctx = this.minimapCtx;
        const mapWidth = this.minimapCanvas.width;
        const mapHeight = 250; // Map area height (excluding header)
        const headerHeight = 30;
        
        // Use full world size - map edges = game edges
        const WORLD_SIZE = worldSize || 10000;
        const scale = mapWidth / WORLD_SIZE;
        const centerOffset = WORLD_SIZE / 2;

        // Clear canvas
        ctx.clearRect(0, 0, mapWidth, mapHeight + headerHeight);
        
        // Draw header bar - DarkOrbit style gradient
        const gradient = ctx.createLinearGradient(0, 0, 0, headerHeight);
        gradient.addColorStop(0, 'rgba(40, 60, 80, 0.95)');
        gradient.addColorStop(1, 'rgba(20, 35, 50, 0.95)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, mapWidth, headerHeight);
        
        // Header text with sector info
        ctx.fillStyle = '#a0c0d0';
        ctx.font = 'bold 11px Arial';
        ctx.textAlign = 'left';
        ctx.fillText('4-2', 8, 18);
        
        // Coordinates display (player position in world)
        ctx.textAlign = 'right';
        ctx.fillStyle = '#80a0b0';
        ctx.font = '11px Arial';
        const coordX = Math.floor(playerPosition.x + centerOffset);
        const coordZ = Math.floor(playerPosition.z + centerOffset);
        ctx.fillText(`${coordX}/${coordZ}`, mapWidth - 8, 18);
        
        // Translate for map area
        ctx.save();
        ctx.translate(0, headerHeight);

        // Space background - dark nebula style like DarkOrbit
        const bgGradient = ctx.createRadialGradient(mapWidth/2, mapHeight/2, 0, mapWidth/2, mapHeight/2, mapWidth * 0.7);
        bgGradient.addColorStop(0, '#1a2535');
        bgGradient.addColorStop(0.5, '#0f1820');
        bgGradient.addColorStop(1, '#080c12');
        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, mapWidth, mapHeight);
        
        // Add subtle nebula color spots
        this.drawNebulaSpots(ctx, mapWidth, mapHeight);

        // Grid lines - subtle DarkOrbit style
        ctx.strokeStyle = 'rgba(60, 90, 120, 0.25)';
        ctx.lineWidth = 1;
        const gridCells = 4; // 4x4 grid like DarkOrbit
        const cellWidth = mapWidth / gridCells;
        const cellHeight = mapHeight / gridCells;
        
        for (let i = 1; i < gridCells; i++) {
            // Vertical lines
            ctx.beginPath();
            ctx.moveTo(i * cellWidth, 0);
            ctx.lineTo(i * cellWidth, mapHeight);
            ctx.stroke();
            
            // Horizontal lines
            ctx.beginPath();
            ctx.moveTo(0, i * cellHeight);
            ctx.lineTo(mapWidth, i * cellHeight);
            ctx.stroke();
        }
        
        // Map border - clean edge matching game boundaries
        ctx.strokeStyle = 'rgba(80, 120, 160, 0.6)';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, mapWidth - 2, mapHeight - 2);

        // Draw portals (always visible) - DarkOrbit style circles
        for (const portal of this.portals) {
            const px = (portal.x + centerOffset) * scale;
            const py = (portal.z + centerOffset) * scale;
            
            if (px >= 0 && px <= mapWidth && py >= 0 && py <= mapHeight) {
                // Portal - concentric circles like DarkOrbit
                ctx.beginPath();
                ctx.arc(px, py, 8, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(100, 180, 220, 0.8)';
                ctx.lineWidth = 2;
                ctx.stroke();
                
                ctx.beginPath();
                ctx.arc(px, py, 4, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(100, 180, 220, 0.6)';
                ctx.fill();
            }
        }

        // Draw click target path - clean line
        if (this.minimapClickTarget && Date.now() - this.minimapClickTime < 5000) {
            const tx = (this.minimapClickTarget.x + centerOffset) * scale;
            const ty = (this.minimapClickTarget.z + centerOffset) * scale;
            const px = (playerPosition.x + centerOffset) * scale;
            const py = (playerPosition.z + centerOffset) * scale;
            
            // Draw subtle line from player to target
            ctx.strokeStyle = 'rgba(255, 200, 100, 0.4)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            
            // Target marker - small X
            ctx.strokeStyle = 'rgba(255, 200, 100, 0.8)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(tx - 4, ty - 4);
            ctx.lineTo(tx + 4, ty + 4);
            ctx.moveTo(tx + 4, ty - 4);
            ctx.lineTo(tx - 4, ty + 4);
            ctx.stroke();
        }

        // Draw entities - DarkOrbit clean style
        for (const entity of entities) {
            const x = (entity.x + centerOffset) * scale;
            const y = (entity.z + centerOffset) * scale;

            if (x < 0 || x > mapWidth || y < 0 || y > mapHeight) continue;

            if (entity.type === 'player') {
                // Player - white dot with subtle glow like DarkOrbit
                ctx.beginPath();
                ctx.arc(x, y, 4, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                
                // Subtle outer ring
                ctx.beginPath();
                ctx.arc(x, y, 6, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.lineWidth = 1;
                ctx.stroke();
            } else if (entity.type === 'ai_alien' || entity.type === 'enemy') {
                // Enemy ships - red dots
                ctx.beginPath();
                ctx.arc(x, y, 2.5, 0, Math.PI * 2);
                ctx.fillStyle = '#e05050';
                ctx.fill();
            } else if (entity.type === 'loot') {
                // Loot - small yellow square
                ctx.fillStyle = '#d4a020';
                ctx.fillRect(x - 2, y - 2, 4, 4);
            }
        }

        ctx.restore();
    }
    
    /**
     * Draw subtle nebula color spots on minimap background
     */
    private drawNebulaSpots(ctx: CanvasRenderingContext2D, width: number, height: number): void {
        // Orange/gold nebula spot (like DarkOrbit reference image)
        const spot1 = ctx.createRadialGradient(width * 0.3, height * 0.4, 0, width * 0.3, height * 0.4, width * 0.3);
        spot1.addColorStop(0, 'rgba(180, 120, 40, 0.15)');
        spot1.addColorStop(0.5, 'rgba(120, 80, 30, 0.08)');
        spot1.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = spot1;
        ctx.fillRect(0, 0, width, height);
        
        // Blue nebula spot
        const spot2 = ctx.createRadialGradient(width * 0.7, height * 0.6, 0, width * 0.7, height * 0.6, width * 0.25);
        spot2.addColorStop(0, 'rgba(40, 100, 150, 0.12)');
        spot2.addColorStop(0.5, 'rgba(30, 70, 100, 0.06)');
        spot2.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = spot2;
        ctx.fillRect(0, 0, width, height);
        
        // Small bright star/point
        ctx.beginPath();
        ctx.arc(width * 0.25, height * 0.35, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(200, 220, 255, 0.4)';
        ctx.fill();
    }

    /**
     * Minimap mouse handlers
     */
    private onMinimapMouseDown(e: MouseEvent): void {
        if (!this.minimapCanvas) return;
        
        const rect = this.minimapCanvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // Check if clicking in header area (top 30px) for dragging
        if (y < 30) {
            this.minimapDragging = true;
            this.minimapDragOffset.x = e.clientX - this.minimapPosition.x;
            this.minimapDragOffset.y = e.clientY - this.minimapPosition.y;
            e.preventDefault();
        } else {
            // Click on map to move
            this.handleMinimapClick(x, y - 30); // Offset for header
        }
    }
    
    private onMinimapMouseMove(e: MouseEvent): void {
        if (this.minimapDragging && this.minimapCanvas) {
            this.minimapPosition.x = e.clientX - this.minimapDragOffset.x;
            this.minimapPosition.y = e.clientY - this.minimapDragOffset.y;
            
            // Keep within bounds
            this.minimapPosition.x = Math.max(0, Math.min(window.innerWidth - 250, this.minimapPosition.x));
            this.minimapPosition.y = Math.max(0, Math.min(window.innerHeight - 280, this.minimapPosition.y));
            
            this.minimapCanvas.style.left = this.minimapPosition.x + 'px';
            this.minimapCanvas.style.top = this.minimapPosition.y + 'px';
        }
    }
    
    private onMinimapMouseUp(): void {
        this.minimapDragging = false;
    }
    
    private handleMinimapClick(x: number, y: number): void {
        const size = this.minimapCanvas!.width;
        const VIEWPORT_SIZE = 3000;
        const scale = VIEWPORT_SIZE / size;
        const centerOffset = VIEWPORT_SIZE / 2;

        const worldX = (x * scale) - centerOffset;
        const worldZ = (y * scale) - centerOffset;
        
        // Store click target for visual feedback
        this.minimapClickTarget = { x: worldX, z: worldZ };
        this.minimapClickTime = Date.now();

        eventBus.emit(GameEvents.PLAYER_MOVE, {
            targetPosition: { x: worldX, y: 0, z: worldZ }
        });
    }
    
    /**
     * Set portal positions for minimap
     */
    setMinimapPortals(portals: Array<{ x: number, z: number }>): void {
        this.portals = portals;
    }

    hideModal(modalId: string): void {
        document.getElementById(modalId)?.classList.add('hidden');
    }

    showNotification(message: string, type?: string): void {
        this.handleNotification({ message, type });
    }

    /**
     * Handle match end event
     */
    private handleMatchEnd(data: { winner: TeamType; earthTickets: number; marsTickets: number }): void {
        this.showMatchEndModal(data.winner, data.earthTickets, data.marsTickets);
    }

    /**
     * Show match end modal with victory/defeat
     */
    showMatchEndModal(winner: TeamType, earthTickets: number, marsTickets: number, playerTeam: TeamType = 'earth'): void {
        if (!this.elements.matchEndModal) return;

        const isVictory = winner === playerTeam;

        // Update title
        if (this.elements.resultTitle) {
            this.elements.resultTitle.textContent = isVictory ? 'VICTORY' : 'DEFEAT';
            this.elements.resultTitle.className = `result-title ${isVictory ? 'victory' : 'defeat'}`;
        }

        // Update subtitle
        if (this.elements.resultSubtitle) {
            this.elements.resultSubtitle.textContent = `${winner === 'earth' ? 'Earth' : 'Mars'} Team Wins!`;
        }

        // Update final scores
        if (this.elements.earthFinal) {
            this.elements.earthFinal.textContent = earthTickets.toString();
        }
        if (this.elements.marsFinal) {
            this.elements.marsFinal.textContent = marsTickets.toString();
        }

        // Show the modal
        this.elements.matchEndModal.classList.remove('hidden');
    }

    /**
     * Hide match end modal
     */
    hideMatchEndModal(): void {
        if (this.elements.matchEndModal) {
            this.elements.matchEndModal.classList.add('hidden');
        }
    }

    /**
     * Create test buttons for spawning bots
     */
    private createTestButtons(): void {
        // Create container
        const container = document.createElement('div');
        container.id = 'test-buttons';
        container.style.cssText = `
            position: fixed;
            top: 100px;
            left: 20px;
            z-index: 1000;
            display: flex;
            flex-direction: column;
            gap: 10px;
        `;

        // Blue Bot Button (Earth)
        const blueBtn = document.createElement('button');
        blueBtn.id = 'spawn-blue-bot';
        blueBtn.textContent = '+ Blue Bot (Earth)';
        blueBtn.style.cssText = `
            padding: 10px 20px;
            background: linear-gradient(180deg, #0066cc 0%, #003366 100%);
            color: white;
            border: 2px solid #00aaff;
            border-radius: 8px;
            cursor: pointer;
            font-weight: bold;
            font-size: 14px;
            text-shadow: 0 1px 2px rgba(0,0,0,0.5);
            box-shadow: 0 2px 10px rgba(0,100,200,0.4);
            transition: all 0.2s ease;
        `;
        blueBtn.addEventListener('mouseenter', () => {
            blueBtn.style.transform = 'scale(1.05)';
            blueBtn.style.boxShadow = '0 4px 20px rgba(0,150,255,0.6)';
        });
        blueBtn.addEventListener('mouseleave', () => {
            blueBtn.style.transform = 'scale(1)';
            blueBtn.style.boxShadow = '0 2px 10px rgba(0,100,200,0.4)';
        });
        blueBtn.addEventListener('click', () => {
            eventBus.emit('test:spawnBot', { team: 'earth' });
            this.showNotification('Spawned Blue Bot!', 'info');
        });

        // Red Bot Button (Mars)
        const redBtn = document.createElement('button');
        redBtn.id = 'spawn-red-bot';
        redBtn.textContent = '+ Red Bot (Mars)';
        redBtn.style.cssText = `
            padding: 10px 20px;
            background: linear-gradient(180deg, #cc3300 0%, #661100 100%);
            color: white;
            border: 2px solid #ff4444;
            border-radius: 8px;
            cursor: pointer;
            font-weight: bold;
            font-size: 14px;
            text-shadow: 0 1px 2px rgba(0,0,0,0.5);
            box-shadow: 0 2px 10px rgba(200,50,0,0.4);
            transition: all 0.2s ease;
        `;
        redBtn.addEventListener('mouseenter', () => {
            redBtn.style.transform = 'scale(1.05)';
            redBtn.style.boxShadow = '0 4px 20px rgba(255,100,0,0.6)';
        });
        redBtn.addEventListener('mouseleave', () => {
            redBtn.style.transform = 'scale(1)';
            redBtn.style.boxShadow = '0 2px 10px rgba(200,50,0,0.4)';
        });
        redBtn.addEventListener('click', () => {
            eventBus.emit('test:spawnBot', { team: 'mars' });
            this.showNotification('Spawned Red Bot!', 'warning');
        });

        container.appendChild(blueBtn);
        container.appendChild(redBtn);
        document.body.appendChild(container);
    }

    dispose(): void {
        // Cleanup listeners if any
        eventBus.clearEvent(GameEvents.PLAYER_DAMAGE);
        eventBus.clearEvent(GameEvents.UI_UPDATE_HUD);
        
        // Remove test buttons
        const testButtons = document.getElementById('test-buttons');
        if (testButtons) testButtons.remove();
    }
}

export const hudManager = new HUDManager();

