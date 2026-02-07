// ================================================
// Scoreboard Screen - Post-Match Results
// ================================================

import type { Screen } from './ScreenManager';
import { screenManager } from './ScreenManager';
import { eventBus, GameEvents } from '../../core/EventBus';
import type { MatchResult, PlayerScore } from '../../networking';

export class ScoreboardScreen implements Screen {
    readonly id = 'scoreboard';
    private el: HTMLElement;
    private result: MatchResult | null = null;
    private unsubs: (() => void)[] = [];

    constructor() {
        this.el = document.createElement('div');
        this.el.className = 'screen screen--scoreboard';
        this.el.innerHTML = '';
        this.el.style.display = 'none';
        document.getElementById('screen-layer')?.appendChild(this.el);
        this.bind();
    }

    private bind(): void {
        // Listen for match end event
        const sub = eventBus.on(GameEvents.MATCH_END, (data: any) => {
            this.result = data as MatchResult;
            this.rebuild();
            screenManager.switchTo('scoreboard');
        });
        this.unsubs.push(() => sub.unsubscribe());
    }

    setResult(result: MatchResult): void {
        this.result = result;
        this.rebuild();
    }

    private rebuild(): void {
        if (!this.result) {
            this.el.innerHTML = '<div class="sb-empty">No match data</div>';
            return;
        }

        const r = this.result;
        const isVictory = r.winner !== 'draw'; // Simplified
        const winnerLabel = r.winner === 'earth' ? 'EARTH' : r.winner === 'mars' ? 'MARS' : 'DRAW';
        const earthPlayers = r.players.filter(p => p.team === 'earth').sort((a, b) => b.score - a.score);
        const marsPlayers = r.players.filter(p => p.team === 'mars').sort((a, b) => b.score - a.score);

        this.el.innerHTML = `
            <div class="sb-container">
                <div class="sb-header">
                    <div class="sb-result sb-result--${r.winner}">
                        ${r.winner === 'draw' ? 'DRAW' : `${winnerLabel} VICTORY`}
                    </div>
                    <div class="sb-score">
                        <span class="sb-score-earth">${r.earthTickets}</span>
                        <span class="sb-score-divider">—</span>
                        <span class="sb-score-mars">${r.marsTickets}</span>
                    </div>
                    <div class="sb-duration">${this.formatTime(r.duration)}</div>
                </div>

                <div class="sb-teams">
                    <div class="sb-team sb-team--earth">
                        <div class="sb-team-label">EARTH TEAM</div>
                        <table class="sb-table">
                            <thead>
                                <tr>
                                    <th class="sb-th-name">Player</th>
                                    <th>Ship</th>
                                    <th>K</th>
                                    <th>D</th>
                                    <th>DMG</th>
                                    <th>Score</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.renderPlayerRows(earthPlayers)}
                            </tbody>
                        </table>
                    </div>

                    <div class="sb-team sb-team--mars">
                        <div class="sb-team-label">MARS TEAM</div>
                        <table class="sb-table">
                            <thead>
                                <tr>
                                    <th class="sb-th-name">Player</th>
                                    <th>Ship</th>
                                    <th>K</th>
                                    <th>D</th>
                                    <th>DMG</th>
                                    <th>Score</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.renderPlayerRows(marsPlayers)}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div class="sb-actions">
                    <button class="sb-btn sb-btn--menu" data-action="menu">RETURN TO MENU</button>
                </div>
            </div>
        `;

        this.el.querySelector('[data-action="menu"]')?.addEventListener('click', () => {
            screenManager.switchTo('main-menu');
        });
    }

    private renderPlayerRows(players: PlayerScore[]): string {
        if (players.length === 0) {
            return `<tr><td colspan="6" class="sb-no-players">No players</td></tr>`;
        }

        return players.map(p => `
            <tr class="sb-player-row">
                <td class="sb-player-name">${this.escapeHtml(p.playerName)}</td>
                <td class="sb-player-ship">${p.shipType.toUpperCase()}</td>
                <td>${p.kills}</td>
                <td>${p.deaths}</td>
                <td>${this.formatNumber(p.damageDealt)}</td>
                <td class="sb-player-score">${p.score}</td>
            </tr>
        `).join('');
    }

    private formatTime(seconds: number): string {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    private formatNumber(n: number): string {
        if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
        if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
        return String(n);
    }

    private escapeHtml(str: string): string {
        const el = document.createElement('span');
        el.textContent = str;
        return el.innerHTML;
    }

    show(): void {
        this.el.style.display = 'flex';
    }

    hide(): void {
        this.el.style.display = 'none';
    }

    dispose(): void {
        this.unsubs.forEach(u => u());
        this.el.remove();
    }
}
