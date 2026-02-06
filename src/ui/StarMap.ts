// ================================================
// Star Map UI - Galaxy Navigation System
// ================================================

import { SECTOR_REGISTRY, type SectorConfig, type PortalConfig } from '../config/SectorConfig';
import { sectorManager } from '../world/SectorManager';
import { eventBus } from '../core/EventBus';

export class StarMap {
    private container: HTMLElement | null = null;
    private selectedSectorId: string | null = null;
    private isVisible: boolean = false;

    // Map configuration
    private readonly GRID_SIZE = 100; // pixels per grid unit

    constructor() { }

    /**
     * Initialize Star Map
     */
    init(): void {
        this.createDOM();
        this.bindEvents();
    }

    /**
     * Create DOM elements
     */
    private createDOM(): void {
        // Create container
        this.container = document.createElement('div');
        this.container.id = 'star-map-overlay';
        this.container.className = 'ui-modal hidden';
        
        const content = document.createElement('div');
        content.className = 'star-map-content';
        
        // Header
        const header = document.createElement('div');
        header.className = 'star-map-header';
        header.innerHTML = `
            <h2>GALAXY MAP</h2>
            <div class="map-controls">
                <button id="btn-close-map" class="ui-btn-close">×</button>
            </div>
        `;
        content.appendChild(header);

        // Map Viewport (Scrollable/Zoomable area)
        const viewport = document.createElement('div');
        viewport.className = 'map-viewport';
        viewport.id = 'map-viewport';
        content.appendChild(viewport);

        // Footer / Action Bar
        const footer = document.createElement('div');
        footer.className = 'star-map-footer';
        footer.innerHTML = `
            <div class="selected-sector-info">
                <h3 id="map-sector-name">-- SELECT SECTOR --</h3>
                <p id="map-sector-desc">No data available</p>
            </div>
            <div class="map-actions">
                <button id="btn-jump" class="ui-btn primary disabled">INITIATE JUMP</button>
            </div>
        `;
        content.appendChild(footer);

        this.container.appendChild(content);
        document.body.appendChild(this.container);

        // Render sectors
        this.renderMap();
    }

    /**
     * Bind event listeners
     */
    private bindEvents(): void {
        // Close button
        document.getElementById('btn-close-map')?.addEventListener('click', () => {
            this.hide();
        });

        // Jump button
        document.getElementById('btn-jump')?.addEventListener('click', () => {
            this.initiateJump();
        });

        // Toggle map key (M)
        window.addEventListener('keydown', (e) => {
            if (e.key.toLowerCase() === 'm' && !e.repeat) {
                this.toggle();
            }
        });
        
        // Open map button (from HUD) - Use document delegation
        document.addEventListener('click', (e) => {
            const target = e.target as HTMLElement;
            // Check button or any child of button
            if (target.id === 'btn-open-map' || target.closest('#btn-open-map')) {
                console.log('[StarMap] Open button clicked');
                this.toggle();
            }
        });
    }

    /**
     * Render the map nodes based on SectorConfig
     */
    private renderMap(): void {
        const viewport = document.getElementById('map-viewport');
        if (!viewport) return;

        // Simple 3-sector layout: Earth (left) - PvP (center) - Mars (right)
        const layout: Record<string, { x: number; y: number }> = {
            '1-1': { x: 150, y: 200 },  // Earth Base (left)
            '4-4': { x: 400, y: 200 },  // PVP Center (middle)
            '2-1': { x: 650, y: 200 },  // Mars Base (right)
        };

        // Draw connections first (lines)
        for (const [id, config] of Object.entries(SECTOR_REGISTRY)) {
            const startPos = layout[id];
            if (!startPos) continue;

            (config as SectorConfig).portals.forEach((portal: PortalConfig) => {
                const endPos = layout[portal.destinationSectorId];
                if (endPos) {
                    this.createConnectionLine(viewport, startPos, endPos);
                }
            });
        }

        // Draw nodes
        for (const [id, config] of Object.entries(SECTOR_REGISTRY)) {
            const pos = layout[id];
            if (!pos) continue;

            const typedConfig = config as SectorConfig; 

            const node = document.createElement('div');
            node.className = `map-sector-node ${typedConfig.owner}`;
            node.dataset.id = id;
            node.style.left = `${pos.x}px`;
            node.style.top = `${pos.y}px`;
            
            node.innerHTML = `
                <div class="node-icon"></div>
                <div class="node-label">${id}</div>
            `;

            node.addEventListener('click', () => this.selectSector(id));
            viewport.appendChild(node);
        }
    }

    /**
     * Draw a line between two points
     */
    private createConnectionLine(container: HTMLElement, start: { x: number; y: number }, end: { x: number; y: number }): void {
        const length = Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2));
        const angle = Math.atan2(end.y - start.y, end.x - start.x) * (180 / Math.PI);
        
        const line = document.createElement('div');
        line.className = 'map-connection';
        line.style.width = `${length}px`;
        line.style.left = `${start.x + 20}px`; // Offset to center of node
        line.style.top = `${start.y + 20}px`;
        line.style.transform = `rotate(${angle}deg)`;
        
        container.appendChild(line);
    }

    /**
     * Select a sector
     */
    private selectSector(sectorId: string): void {
        this.selectedSectorId = sectorId;
        const config = SECTOR_REGISTRY[sectorId];

        // Update UI
        document.querySelectorAll('.map-sector-node').forEach(n => n.classList.remove('selected'));
        const node = document.querySelector(`.map-sector-node[data-id="${sectorId}"]`);
        node?.classList.add('selected');

        const title = document.getElementById('map-sector-name');
        const desc = document.getElementById('map-sector-desc');
        const btn = document.getElementById('btn-jump');

        if (title) title.innerText = `${config.name} (${sectorId})`;
        if (desc) desc.innerText = config.description;
        
        // Enable jump if not current sector
        const currentSector = sectorManager.getActiveSectorId();
        if (btn) {
            if (currentSector === sectorId) {
                btn.classList.add('disabled');
                btn.innerText = 'ALREADY HERE';
            } else {
                btn.classList.remove('disabled');
                btn.innerText = 'INITIATE JUMP';
            }
        }
    }

    /**
     * Initiate jump to selected sector
     */
    private initiateJump(): void {
        if (!this.selectedSectorId) return;
        
        const currentSector = sectorManager.getActiveSectorId();
        if (currentSector === this.selectedSectorId) return;

        // Perform Jump
        sectorManager.transitionToSector(this.selectedSectorId);
        
        // Close map
        this.hide();
        
        // Notify
        eventBus.emit('ui:notification', { message: 'CPU Jump Initiated...', type: 'success' });
    }

    /**
     * Show map
     */
    show(): void {
        if (this.container) {
            this.container.classList.remove('hidden');
            this.isVisible = true;

            // Highlight current sector
            const current = sectorManager.getActiveSectorId();
            if (current) {
                const node = document.querySelector(`.map-sector-node[data-id="${current}"]`);
                node?.classList.add('current');
            }
        }
    }

    /**
     * Hide map
     */
    hide(): void {
        if (this.container) {
            this.container.classList.add('hidden');
            this.isVisible = false;
        }
    }

    /**
     * Toggle map visibility
     */
    toggle(): void {
        if (this.isVisible) this.hide();
        else this.show();
    }
}

export const starMap = new StarMap();
