// ================================================
// Loading Screen - Mission Briefing & Transition
// ================================================

import type { Screen } from './ScreenManager';
import { screenManager } from './ScreenManager';
import { networkClient } from '../../networking';
import type { MatchConfig } from '../../networking';
import { eventBus, GameEvents } from '../../core/EventBus';
import { gameState } from '../../core/GameState';

export class LoadingScreen implements Screen {
    readonly id = 'loading';
    private el: HTMLElement;
    private matchConfig: MatchConfig | null = null;
    private progressValue = 0;
    private progressTarget = 0;
    private progressInterval: number | null = null;
    private unsubs: (() => void)[] = [];

    constructor() {
        this.el = document.createElement('div');
        this.el.className = 'screen screen--loading';
        this.el.innerHTML = this.render();
        this.el.style.display = 'none';
        document.getElementById('screen-layer')?.appendChild(this.el);
        this.bind();
    }

    private render(): string {
        return `
            <div class="ld-container">
                <div class="ld-content">
                    <div class="ld-header">
                        <div class="ld-title">MISSION BRIEFING</div>
                        <div class="ld-mission-id">OP-${Date.now().toString(36).toUpperCase().slice(-6)}</div>
                    </div>

                    <div class="ld-briefing">
                        <div class="ld-teams-preview" id="ld-teams-preview">
                            <div class="ld-team-col ld-team-col--earth">
                                <div class="ld-team-name">EARTH</div>
                                <div class="ld-team-roster" id="ld-earth-roster"></div>
                            </div>
                            <div class="ld-versus">VS</div>
                            <div class="ld-team-col ld-team-col--mars">
                                <div class="ld-team-name">MARS</div>
                                <div class="ld-team-roster" id="ld-mars-roster"></div>
                            </div>
                        </div>

                        <div class="ld-objectives">
                            <div class="ld-obj-title">OBJECTIVE</div>
                            <div class="ld-obj-text">Reduce enemy tickets to zero. Destroy enemy ships and control strategic outposts to drain their reinforcements.</div>
                        </div>
                    </div>

                    <div class="ld-progress-section">
                        <div class="ld-progress-bar">
                            <div class="ld-progress-fill" id="ld-progress-fill"></div>
                        </div>
                        <div class="ld-progress-text" id="ld-progress-text">Preparing systems...</div>
                    </div>
                </div>
            </div>
        `;
    }

    private bind(): void {
        this.unsubs.push(
            networkClient.onMessage('GAME_START', (msg: any) => {
                this.matchConfig = msg.payload.matchConfig;
                this.updateTeamPreview();
            })
        );
    }

    private updateTeamPreview(): void {
        if (!this.matchConfig) return;

        const earthRoster = this.el.querySelector('#ld-earth-roster');
        const marsRoster = this.el.querySelector('#ld-mars-roster');

        if (earthRoster) {
            earthRoster.innerHTML = this.matchConfig.teams.earth.map(p =>
                `<div class="ld-roster-entry">${this.escapeHtml(p.name)} <span class="ld-roster-ship">${p.shipType.toUpperCase()}</span></div>`
            ).join('');
        }

        if (marsRoster) {
            marsRoster.innerHTML = this.matchConfig.teams.mars.map(p =>
                `<div class="ld-roster-entry">${this.escapeHtml(p.name)} <span class="ld-roster-ship">${p.shipType.toUpperCase()}</span></div>`
            ).join('');
        }
    }

    private animateProgress(): void {
        const steps = [
            { target: 20, text: 'Loading sector...', delay: 400 },
            { target: 40, text: 'Deploying forces...', delay: 800 },
            { target: 60, text: 'Calibrating weapons...', delay: 600 },
            { target: 80, text: 'Synchronizing...', delay: 500 },
            { target: 95, text: 'Standing by...', delay: 400 },
            { target: 100, text: 'Launching!', delay: 800 },
        ];

        let i = 0;
        const run = () => {
            if (i >= steps.length) {
                this.onLoadComplete();
                return;
            }

            const step = steps[i];
            i++;

            this.setProgress(step.target, step.text);
            this.progressInterval = window.setTimeout(run, step.delay);
        };

        this.progressInterval = window.setTimeout(run, 300);
    }

    private setProgress(percent: number, text: string): void {
        const fill = this.el.querySelector('#ld-progress-fill') as HTMLElement;
        const textEl = this.el.querySelector('#ld-progress-text');

        if (fill) fill.style.width = `${percent}%`;
        if (textEl) textEl.textContent = text;
    }

    private onLoadComplete(): void {
        // Emit game start event for main.ts to pick up
        const me = networkClient.getMyPlayer();
        const config = this.matchConfig;

        if (me && config) {
            gameState.startMatch();
            eventBus.emit(GameEvents.MATCH_START, {
                shipType: me.shipType,
                team: me.team,
                matchConfig: config,
            });
        }

        // Small delay then hide loading screen
        setTimeout(() => {
            screenManager.hideAll();
        }, 500);
    }

    private escapeHtml(str: string): string {
        const el = document.createElement('span');
        el.textContent = str;
        return el.innerHTML;
    }

    show(): void {
        this.el.style.display = 'flex';
        this.progressValue = 0;
        this.setProgress(0, 'Preparing systems...');

        // Get match config from network client
        const room = networkClient.currentRoom;
        if (room) {
            // Build match config from room state
            this.matchConfig = {
                sectorId: room.mapId || '4-4',
                teams: {
                    earth: room.players.filter(p => p.team === 'earth'),
                    mars: room.players.filter(p => p.team === 'mars'),
                },
                maxTickets: 1000,
                matchDuration: 20 * 60,
            };
            this.updateTeamPreview();
        }

        this.animateProgress();
    }

    hide(): void {
        this.el.style.display = 'none';
        if (this.progressInterval) {
            clearTimeout(this.progressInterval);
            this.progressInterval = null;
        }
    }

    dispose(): void {
        this.unsubs.forEach(u => u());
        this.hide();
        this.el.remove();
    }
}
