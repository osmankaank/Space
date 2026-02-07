// ============================================================================
// MinimapPanel — Canvas-based radar minimap
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';
import { GameEvents } from '@/core/EventBus';
import type { TeamType } from '@/types';

interface MinimapEntity {
  x: number;
  z: number;
  team: TeamType;
  type: string;
}

export class MinimapPanel extends HUDComponent {
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private sectorLabel!: HTMLElement;
  private coordsLabel!: HTMLElement;

  private playerPos = { x: 0, z: 0 };
  private entities: MinimapEntity[] = [];
  private portals: Array<{ x: number; z: number }> = [];
  private worldSize = 10000;
  private clickTarget: { x: number; z: number } | null = null;
  private clickTime = 0;

  private readonly MAP_SIZE = 180;
  private readonly HEADER_H = 24;

  init(): void {
    this.container = document.createElement('div');
    this.container.className = 'hud-minimap';

    this.container.innerHTML = `
      <div class="minimap-header">
        <span class="minimap-sector">4-4</span>
        <span class="minimap-coords">0 / 0</span>
      </div>
      <canvas class="minimap-canvas" width="${this.MAP_SIZE}" height="${this.MAP_SIZE}"></canvas>
    `;

    const hud = document.getElementById('hud');
    if (hud) hud.appendChild(this.container);

    this.canvas = this.container.querySelector('.minimap-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.sectorLabel = this.container.querySelector('.minimap-sector') as HTMLElement;
    this.coordsLabel = this.container.querySelector('.minimap-coords') as HTMLElement;

    // Click on map → move command
    this.canvas.addEventListener('click', this.onMapClick.bind(this));
    this.canvas.style.cursor = 'crosshair';

    this.isInitialized = true;
  }

  subscribeEvents(): void {
    // Sector change updates label
    this.eventBus.on('sector:activated', (data: { config?: { id?: string } }) => {
      if (data.config?.id) {
        this.sectorLabel.textContent = data.config.id;
      }
    });
  }

  /**
   * Called from main.ts game loop with fresh data each frame.
   */
  setData(
    playerPos: { x: number; z: number },
    entities: MinimapEntity[],
    worldSize: number,
    portals: Array<{ x: number; z: number }>
  ): void {
    this.playerPos = playerPos;
    this.entities = entities;
    this.worldSize = worldSize;
    this.portals = portals;
  }

  /** Canvas rendering runs every frame via update(), not via dirty-flag render(). */
  update(_dt: number): void {
    if (!this.isInitialized || !this.ctx) return;
    this.drawMap();
  }

  render(): void { /* canvas drawn in update() */ }

  /* ------------------------------------------------------------------ */

  private drawMap(): void {
    const ctx = this.ctx;
    const s = this.MAP_SIZE;
    const scale = s / this.worldSize;
    const half = this.worldSize / 2;

    // Update coords text
    const cx = Math.floor(this.playerPos.x + half);
    const cz = Math.floor(this.playerPos.z + half);
    this.coordsLabel.textContent = `${cx} / ${cz}`;

    // Clear
    ctx.clearRect(0, 0, s, s);

    // Background
    const bg = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.7);
    bg.addColorStop(0, '#111828');
    bg.addColorStop(1, '#070b14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);

    // Subtle nebula spots
    this.drawNebula(ctx, s);

    // Grid 4×4
    ctx.strokeStyle = 'rgba(128,176,255,0.08)';
    ctx.lineWidth = 1;
    const cell = s / 4;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, s);
      ctx.moveTo(0, i * cell); ctx.lineTo(s, i * cell);
      ctx.stroke();
    }

    // Border
    ctx.strokeStyle = 'rgba(128,176,255,0.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, s - 1, s - 1);

    // Portals
    for (const p of this.portals) {
      const px = (p.x + half) * scale;
      const py = (p.z + half) * scale;
      if (px < 0 || px > s || py < 0 || py > s) continue;

      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(128,176,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(128,176,255,0.4)';
      ctx.fill();
    }

    // Click target line
    if (this.clickTarget && Date.now() - this.clickTime < 4000) {
      const tx = (this.clickTarget.x + half) * scale;
      const ty = (this.clickTarget.z + half) * scale;
      const ppx = (this.playerPos.x + half) * scale;
      const ppy = (this.playerPos.z + half) * scale;

      ctx.strokeStyle = 'rgba(251,191,36,0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ppx, ppy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      // X marker
      ctx.strokeStyle = 'rgba(251,191,36,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx - 3, ty - 3); ctx.lineTo(tx + 3, ty + 3);
      ctx.moveTo(tx + 3, ty - 3); ctx.lineTo(tx - 3, ty + 3);
      ctx.stroke();
    }

    // Entities
    for (const e of this.entities) {
      const x = (e.x + half) * scale;
      const y = (e.z + half) * scale;
      if (x < 0 || x > s || y < 0 || y > s) continue;

      if (e.type === 'player') {
        // Player — white dot + ring
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (e.type === 'loot') {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(x - 2, y - 2, 4, 4);
      } else {
        // Enemies / bots / aliens
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fillStyle = e.team === 'earth' ? '#3b82f6' : '#ef4444';
        ctx.fill();
      }
    }
  }

  private drawNebula(ctx: CanvasRenderingContext2D, s: number): void {
    const s1 = ctx.createRadialGradient(s * 0.3, s * 0.4, 0, s * 0.3, s * 0.4, s * 0.28);
    s1.addColorStop(0, 'rgba(128,176,255,0.06)');
    s1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = s1;
    ctx.fillRect(0, 0, s, s);

    const s2 = ctx.createRadialGradient(s * 0.7, s * 0.6, 0, s * 0.7, s * 0.6, s * 0.22);
    s2.addColorStop(0, 'rgba(167,139,250,0.05)');
    s2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = s2;
    ctx.fillRect(0, 0, s, s);
  }

  private onMapClick(e: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const scale = this.worldSize / this.MAP_SIZE;
    const half = this.worldSize / 2;
    const wx = x * scale - half;
    const wz = y * scale - half;

    this.clickTarget = { x: wx, z: wz };
    this.clickTime = Date.now();

    this.eventBus.emit(GameEvents.PLAYER_MOVE, {
      targetPosition: { x: wx, y: 0, z: wz },
    });
  }

  dispose(): void {
    this.container?.parentElement?.removeChild(this.container);
  }
}
