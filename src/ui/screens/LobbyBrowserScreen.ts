// ================================================
// Lobby Browser Screen - Browse & Join Rooms
// ================================================

import type { Screen } from './ScreenManager';
import { screenManager } from './ScreenManager';
import { networkClient } from '../../networking';
import type { RoomListItem } from '../../networking';

export class LobbyBrowserScreen implements Screen {
    readonly id = 'lobby-browser';
    private el: HTMLElement;
    private listContainer: HTMLElement | null = null;
    private refreshBtn: HTMLElement | null = null;
    private unsubs: (() => void)[] = [];
    private refreshInterval: number | null = null;

    constructor() {
        this.el = document.createElement('div');
        this.el.className = 'screen screen--lobby-browser';
        this.el.innerHTML = this.render();
        this.el.style.display = 'none';
        document.getElementById('screen-layer')?.appendChild(this.el);
        this.bind();
    }

    private render(): string {
        return `
            <div class="lb-container">
                <div class="lb-header">
                    <button class="lb-back" data-action="back">
                        <span>←</span> Back
                    </button>
                    <h2 class="lb-title">BROWSE ROOMS</h2>
                    <button class="lb-refresh" data-action="refresh">
                        <span class="lb-refresh-icon">↻</span> Refresh
                    </button>
                </div>

                <div class="lb-list" id="lb-room-list">
                    <div class="lb-empty">
                        <div class="lb-empty-icon">◈</div>
                        <div class="lb-empty-text">Searching for rooms...</div>
                    </div>
                </div>

                <div class="lb-footer">
                    <div class="lb-join-direct">
                        <input
                            type="text"
                            class="lb-code-input"
                            placeholder="Enter room code..."
                            maxlength="6"
                            spellcheck="false"
                        />
                        <button class="lb-join-btn" data-action="join-code">JOIN</button>
                    </div>
                </div>
            </div>
        `;
    }

    private bind(): void {
        this.listContainer = this.el.querySelector('#lb-room-list');
        this.refreshBtn = this.el.querySelector('.lb-refresh');

        this.el.addEventListener('click', (e) => {
            const btn = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
            if (!btn) return;

            const action = btn.dataset.action;

            switch (action) {
                case 'back':
                    screenManager.switchTo('main-menu');
                    break;
                case 'refresh':
                    this.refresh();
                    break;
                case 'join-code': {
                    const input = this.el.querySelector('.lb-code-input') as HTMLInputElement;
                    const code = input?.value.trim().toUpperCase();
                    if (code && code.length === 6) {
                        networkClient.joinRoom(code);
                    }
                    break;
                }
                case 'join-room': {
                    const code = btn.dataset.room;
                    if (code) networkClient.joinRoom(code);
                    break;
                }
            }
        });

        const codeInput = this.el.querySelector('.lb-code-input') as HTMLInputElement;
        codeInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const code = codeInput.value.trim().toUpperCase();
                if (code && code.length === 6) networkClient.joinRoom(code);
            }
        });

        this.unsubs.push(
            networkClient.onMessage('ROOM_LIST', () => {
                this.renderRoomList(networkClient.roomList);
            }),
            networkClient.onMessage('ROOM_JOINED', () => {
                screenManager.switchTo('room');
            }),
            networkClient.onMessage('ERROR', (msg: any) => {
                this.showError(msg.payload.message);
            })
        );
    }

    private refresh(): void {
        if (this.refreshBtn) {
            this.refreshBtn.classList.add('lb-spinning');
            setTimeout(() => this.refreshBtn?.classList.remove('lb-spinning'), 600);
        }
        networkClient.listRooms();
    }

    private renderRoomList(rooms: RoomListItem[]): void {
        if (!this.listContainer) return;

        if (rooms.length === 0) {
            this.listContainer.innerHTML = `
                <div class="lb-empty">
                    <div class="lb-empty-icon">◈</div>
                    <div class="lb-empty-text">No rooms available</div>
                    <div class="lb-empty-hint">Create one from the main menu</div>
                </div>
            `;
            return;
        }

        this.listContainer.innerHTML = rooms.map(room => `
            <div class="lb-room-card ${room.status !== 'waiting' ? 'lb-room-card--disabled' : ''}">
                <div class="lb-room-info">
                    <div class="lb-room-code">${room.code}</div>
                    <div class="lb-room-host">Host: ${this.escapeHtml(room.hostName)}</div>
                </div>
                <div class="lb-room-meta">
                    <div class="lb-room-players">
                        <span class="lb-player-count">${room.playerCount}</span>
                        <span class="lb-player-max">/ ${room.maxPlayers}</span>
                    </div>
                    <div class="lb-room-status lb-status--${room.status}">${this.statusLabel(room.status)}</div>
                </div>
                ${room.status === 'waiting' && room.playerCount < room.maxPlayers
                    ? `<button class="lb-room-join" data-action="join-room" data-room="${room.code}">JOIN</button>`
                    : `<div class="lb-room-join lb-room-join--disabled">${room.status === 'waiting' ? 'FULL' : 'IN GAME'}</div>`
                }
            </div>
        `).join('');
    }

    private statusLabel(status: string): string {
        switch (status) {
            case 'waiting': return 'Waiting';
            case 'countdown': return 'Starting';
            case 'in_game': return 'In Game';
            default: return status;
        }
    }

    private showError(msg: string): void {
        const existing = this.el.querySelector('.lb-error');
        existing?.remove();

        const err = document.createElement('div');
        err.className = 'lb-error';
        err.textContent = msg;
        this.el.querySelector('.lb-header')?.after(err);
        setTimeout(() => err.remove(), 3000);
    }

    private escapeHtml(str: string): string {
        const el = document.createElement('span');
        el.textContent = str;
        return el.innerHTML;
    }

    show(): void {
        this.el.style.display = 'flex';
        this.refresh();
        // Auto-refresh every 5 seconds
        this.refreshInterval = window.setInterval(() => this.refresh(), 5000);
    }

    hide(): void {
        this.el.style.display = 'none';
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    dispose(): void {
        this.unsubs.forEach(u => u());
        this.hide();
        this.el.remove();
    }
}
