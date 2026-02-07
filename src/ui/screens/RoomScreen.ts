// ================================================
// Room Screen - Lobby with Teams, Ship Select, Chat
// ================================================

import type { Screen } from './ScreenManager';
import { screenManager } from './ScreenManager';
import { networkClient } from '../../networking';
import type { RoomState, RoomPlayer, ChatEntry } from '../../networking';
import { SHIP_TYPES } from '../../constants/ships';

const SHIP_ICONS: Record<string, string> = {
    phoenix:  '✦',
    fighter:  '⚔',
    valkyrie: '♦',
    titan:    '◆',
    spectre:  '◇',
};

export class RoomScreen implements Screen {
    readonly id = 'room';
    private el: HTMLElement;
    private unsubs: (() => void)[] = [];
    private countdownValue = 0;

    constructor() {
        this.el = document.createElement('div');
        this.el.className = 'screen screen--room';
        this.el.innerHTML = '<div class="rm-loading">Loading room...</div>';
        this.el.style.display = 'none';
        document.getElementById('screen-layer')?.appendChild(this.el);
        this.bindGlobal();
        this.bindUI();
    }

    private bindGlobal(): void {
        this.unsubs.push(
            networkClient.onMessage('ROOM_UPDATE', () => this.rebuild()),
            networkClient.onMessage('ROOM_CREATED', () => this.rebuild()),
            networkClient.onMessage('ROOM_JOINED', () => this.rebuild()),
            networkClient.onMessage('CHAT_BROADCAST', () => this.renderChat()),
            networkClient.onMessage('GAME_COUNTDOWN', (msg: any) => {
                this.countdownValue = msg.payload.seconds;
                this.renderCountdown();
            }),
            networkClient.onMessage('GAME_START', () => {
                screenManager.switchTo('loading');
            }),
            networkClient.onMessage('ROOM_LEFT', () => {
                screenManager.switchTo('main-menu');
            }),
            networkClient.onMessage('PLAYER_KICKED', () => {
                screenManager.switchTo('main-menu');
            }),
            networkClient.onMessage('ERROR', (msg: any) => {
                this.showToast(msg.payload.message, 'error');
            })
        );
    }

    private rebuild(): void {
        const room = networkClient.currentRoom;
        if (!room) return;

        this.el.innerHTML = this.renderRoom(room);
        this.bindInputEvents();
        this.renderChat();
    }

    private renderRoom(room: RoomState): string {
        const me = networkClient.getMyPlayer();
        const isHost = networkClient.isHost();
        const earthPlayers = room.players.filter(p => p.team === 'earth');
        const marsPlayers = room.players.filter(p => p.team === 'mars');
        const selectedShip = me?.shipType || 'phoenix';
        const allReady = room.players.filter(p => !p.isHost).every(p => p.isReady);
        const canStart = isHost && (room.players.length === 1 || allReady);

        return `
            <div class="rm-container">
                <!-- Header -->
                <div class="rm-header">
                    <button class="rm-back" data-action="leave">← Leave</button>
                    <div class="rm-room-info">
                        <span class="rm-room-label">ROOM</span>
                        <span class="rm-room-code" data-action="copy-code" title="Click to copy">${room.code}</span>
                    </div>
                    <div class="rm-player-count">${room.players.length} / ${room.maxPlayers}</div>
                </div>

                <!-- Countdown Overlay -->
                <div class="rm-countdown ${this.countdownValue > 0 ? '' : 'rm-hidden'}" id="rm-countdown">
                    <div class="rm-countdown-number">${this.countdownValue}</div>
                    <div class="rm-countdown-label">LAUNCHING</div>
                </div>

                <!-- Teams -->
                <div class="rm-teams">
                    <div class="rm-team rm-team--earth">
                        <div class="rm-team-header">
                            <span class="rm-team-dot rm-dot--earth"></span>
                            EARTH TEAM
                            <span class="rm-team-count">${earthPlayers.length}/5</span>
                        </div>
                        <div class="rm-team-slots">
                            ${this.renderTeamSlots(earthPlayers, 'earth', 5)}
                        </div>
                        ${me?.team !== 'earth' ? `<button class="rm-switch-btn rm-switch--earth" data-action="switch-earth">Switch to Earth</button>` : ''}
                    </div>

                    <div class="rm-vs">VS</div>

                    <div class="rm-team rm-team--mars">
                        <div class="rm-team-header">
                            <span class="rm-team-dot rm-dot--mars"></span>
                            MARS TEAM
                            <span class="rm-team-count">${marsPlayers.length}/5</span>
                        </div>
                        <div class="rm-team-slots">
                            ${this.renderTeamSlots(marsPlayers, 'mars', 5)}
                        </div>
                        ${me?.team !== 'mars' ? `<button class="rm-switch-btn rm-switch--mars" data-action="switch-mars">Switch to Mars</button>` : ''}
                    </div>
                </div>

                <!-- Ship Selection -->
                <div class="rm-ships">
                    <div class="rm-ships-label">SELECT SHIP</div>
                    <div class="rm-ship-grid">
                        ${Object.entries(SHIP_TYPES).map(([id, ship]) => `
                            <div class="rm-ship-card ${selectedShip === id ? 'rm-ship-card--selected' : ''}"
                                 data-action="select-ship" data-ship="${id}">
                                <div class="rm-ship-icon">${SHIP_ICONS[id] || '◈'}</div>
                                <div class="rm-ship-name">${ship.name}</div>
                                <div class="rm-ship-stats">
                                    <span>HP ${this.formatStat(ship.health)}</span>
                                    <span>SH ${this.formatStat(ship.maxShield)}</span>
                                    <span>SPD ${ship.speed}</span>
                                </div>
                                <div class="rm-ship-lasers">${ship.lasers} Laser${ship.lasers !== 1 ? 's' : ''}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- Bottom Section: Chat + Actions -->
                <div class="rm-bottom">
                    <div class="rm-chat">
                        <div class="rm-chat-label">TEAM CHAT</div>
                        <div class="rm-chat-messages" id="rm-chat-messages"></div>
                        <div class="rm-chat-input-row">
                            <input
                                type="text"
                                class="rm-chat-input"
                                placeholder="Type a message..."
                                maxlength="200"
                                spellcheck="false"
                            />
                            <button class="rm-chat-send" data-action="send-chat">Send</button>
                        </div>
                    </div>

                    <div class="rm-actions">
                        ${isHost
                            ? `<button class="rm-btn rm-btn--start ${canStart ? '' : 'rm-btn--disabled'}"
                                       data-action="start-game" ${canStart ? '' : 'disabled'}>
                                   START GAME
                               </button>`
                            : `<button class="rm-btn rm-btn--ready ${me?.isReady ? 'rm-btn--ready-active' : ''}"
                                       data-action="toggle-ready">
                                   ${me?.isReady ? '✓ READY' : 'READY UP'}
                               </button>`
                        }
                    </div>
                </div>

                <!-- Toast -->
                <div class="rm-toast rm-hidden" id="rm-toast"></div>
            </div>
        `;
    }

    private renderTeamSlots(players: RoomPlayer[], team: 'earth' | 'mars', maxSlots: number): string {
        const slots: string[] = [];
        const myId = networkClient.playerId;

        for (let i = 0; i < maxSlots; i++) {
            const player = players[i];
            if (player) {
                const isMe = player.id === myId;
                const shipIcon = SHIP_ICONS[player.shipType] || '◈';
                slots.push(`
                    <div class="rm-slot rm-slot--filled ${isMe ? 'rm-slot--self' : ''}">
                        <div class="rm-slot-info">
                            <span class="rm-slot-name">
                                ${player.isHost ? '<span class="rm-host-badge">★</span>' : ''}
                                ${this.escapeHtml(player.name)}
                            </span>
                            <span class="rm-slot-ship">${shipIcon} ${player.shipType.toUpperCase()}</span>
                        </div>
                        <div class="rm-slot-status ${player.isReady ? 'rm-slot--ready' : ''}">
                            ${player.isHost ? 'HOST' : (player.isReady ? 'READY' : 'NOT READY')}
                        </div>
                    </div>
                `);
            } else {
                slots.push(`
                    <div class="rm-slot rm-slot--empty">
                        <span class="rm-slot-empty-text">Open Slot</span>
                    </div>
                `);
            }
        }

        return slots.join('');
    }

    private renderChat(): void {
        const container = this.el.querySelector('#rm-chat-messages');
        if (!container) return;

        const history = networkClient.chatHistory;
        container.innerHTML = history.map(entry => `
            <div class="rm-chat-entry">
                <span class="rm-chat-name">${this.escapeHtml(entry.playerName)}:</span>
                <span class="rm-chat-text">${this.escapeHtml(entry.message)}</span>
            </div>
        `).join('');

        container.scrollTop = container.scrollHeight;
    }

    private renderCountdown(): void {
        const el = this.el.querySelector('#rm-countdown');
        if (!el) return;

        if (this.countdownValue > 0) {
            el.classList.remove('rm-hidden');
            const numEl = el.querySelector('.rm-countdown-number');
            if (numEl) numEl.textContent = String(this.countdownValue);
        } else {
            el.classList.add('rm-hidden');
        }
    }

    private bindUI(): void {
        this.el.addEventListener('click', (e) => {
            const btn = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
            if (!btn) return;

            const action = btn.dataset.action;

            switch (action) {
                case 'leave':
                    networkClient.leaveRoom();
                    break;
                case 'copy-code': {
                    const code = networkClient.currentRoom?.code;
                    if (code) {
                        navigator.clipboard.writeText(code).then(() => {
                            this.showToast('Room code copied!', 'success');
                        });
                    }
                    break;
                }
                case 'switch-earth':
                    networkClient.switchTeam('earth');
                    break;
                case 'switch-mars':
                    networkClient.switchTeam('mars');
                    break;
                case 'select-ship': {
                    const ship = btn.dataset.ship;
                    if (ship) networkClient.selectShip(ship);
                    break;
                }
                case 'toggle-ready':
                    networkClient.toggleReady();
                    break;
                case 'start-game':
                    networkClient.startGame();
                    break;
                case 'send-chat':
                    this.sendChatMessage();
                    break;
            }
        });
    }

    private bindInputEvents(): void {
        // Chat enter key
        const chatInput = this.el.querySelector('.rm-chat-input') as HTMLInputElement;
        chatInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.sendChatMessage();
        });
    }

    private sendChatMessage(): void {
        const input = this.el.querySelector('.rm-chat-input') as HTMLInputElement;
        if (!input) return;

        const msg = input.value.trim();
        if (msg) {
            networkClient.sendChat(msg);
            input.value = '';
        }
    }

    private showToast(message: string, type: 'success' | 'error' = 'success'): void {
        const toast = this.el.querySelector('#rm-toast');
        if (!toast) return;

        toast.textContent = message;
        toast.className = `rm-toast rm-toast--${type}`;

        setTimeout(() => {
            toast.classList.add('rm-hidden');
        }, 3000);
    }

    private formatStat(value: number): string {
        if (value >= 1000) return `${Math.round(value / 1000)}K`;
        return String(value);
    }

    private escapeHtml(str: string): string {
        const el = document.createElement('span');
        el.textContent = str;
        return el.innerHTML;
    }

    show(): void {
        this.el.style.display = 'flex';
        this.countdownValue = 0;
        this.rebuild();
    }

    hide(): void {
        this.el.style.display = 'none';
        this.countdownValue = 0;
    }

    dispose(): void {
        this.unsubs.forEach(u => u());
        this.el.remove();
    }
}
