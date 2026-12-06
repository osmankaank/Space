// ================================================
// Network Client - WebSocket Connection Manager
// ================================================

import type {
    ClientMessage,
    ServerMessage,
    RoomState,
    RoomListItem,
    ChatEntry,
    MatchConfig,
    RelayPayload,
} from './NetworkProtocol';
import { eventBus, GameEvents } from '../core/EventBus';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

type MessageHandler = (msg: ServerMessage) => void;

class NetworkClient {
    private ws: WebSocket | null = null;
    private _status: ConnectionStatus = 'disconnected';
    private _playerId: string = '';
    private _playerName: string = '';
    private _currentRoom: RoomState | null = null;
    private _roomList: RoomListItem[] = [];
    private _chatHistory: ChatEntry[] = [];

    // Game state
    private _isInGame = false;

    private handlers: Map<string, Set<MessageHandler>> = new Map();
    private reconnectAttempts = 0;
    private maxReconnectAttempts = 5;
    private reconnectDelay = 2000;
    private reconnectTimer: number | null = null;
    private serverUrl = '';

    // Status change callbacks
    private statusListeners: Set<(status: ConnectionStatus) => void> = new Set();

    constructor() {
        // Load saved player name
        this._playerName = localStorage.getItem('orbital_player_name') || '';
    }

    // ---- Getters ----

    get status(): ConnectionStatus { return this._status; }
    get playerId(): string { return this._playerId; }
    get playerName(): string { return this._playerName; }
    get currentRoom(): RoomState | null { return this._currentRoom; }
    get roomList(): RoomListItem[] { return this._roomList; }
    get chatHistory(): ChatEntry[] { return this._chatHistory; }
    get isConnected(): boolean { return this._status === 'connected'; }
    get isInRoom(): boolean { return this._currentRoom !== null; }
    get isInGame(): boolean { return this._isInGame; }

    // ---- Connection ----

    connect(url?: string): void {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) return;

        this.serverUrl = url || `ws://${window.location.hostname}:3001`;
        this.setStatus('connecting');

        try {
            this.ws = new WebSocket(this.serverUrl);

            this.ws.onopen = () => {
                this.reconnectAttempts = 0;
                this.setStatus('connected');

                // Send name if we have one
                if (this._playerName) {
                    this.send({ type: 'SET_NAME', payload: { name: this._playerName } });
                }

                console.log('[Network] Connected to server');
            };

            this.ws.onmessage = (event) => {
                try {
                    const msg: ServerMessage = JSON.parse(event.data);
                    this.handleMessage(msg);
                } catch (e) {
                    console.error('[Network] Failed to parse message:', e);
                }
            };

            this.ws.onclose = (event) => {
                console.log(`[Network] Disconnected (code: ${event.code})`);
                this.setStatus('disconnected');
                this.ws = null;

                if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
                    this.scheduleReconnect();
                }
            };

            this.ws.onerror = () => {
                this.setStatus('error');
            };
        } catch (e) {
            console.error('[Network] Connection failed:', e);
            this.setStatus('error');
        }
    }

    disconnect(): void {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        this.reconnectAttempts = this.maxReconnectAttempts; // prevent reconnect

        if (this.ws) {
            this.ws.close(1000, 'Client disconnect');
            this.ws = null;
        }

        this._currentRoom = null;
        this._chatHistory = [];
        this._isInGame = false;
        this.setStatus('disconnected');
    }

    private scheduleReconnect(): void {
        this.reconnectAttempts++;
        const delay = this.reconnectDelay * Math.pow(1.5, this.reconnectAttempts - 1);
        console.log(`[Network] Reconnecting in ${Math.round(delay)}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

        this.reconnectTimer = window.setTimeout(() => {
            this.connect(this.serverUrl);
        }, delay);
    }

    // ---- Send Messages ----

    private send(msg: ClientMessage): void {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            console.warn('[Network] Cannot send — not connected');
            return;
        }
        this.ws.send(JSON.stringify(msg));
    }

    // ---- Public API ----

    setName(name: string): void {
        this._playerName = name;
        localStorage.setItem('orbital_player_name', name);
        if (this.isConnected) {
            this.send({ type: 'SET_NAME', payload: { name } });
        }
    }

    createRoom(maxPlayers: number = 10): void {
        this.send({ type: 'CREATE_ROOM', payload: { maxPlayers } });
    }

    joinRoom(code: string): void {
        this.send({ type: 'JOIN_ROOM', payload: { roomCode: code.toUpperCase() } });
    }

    leaveRoom(): void {
        this.send({ type: 'LEAVE_ROOM' });
        this._currentRoom = null;
        this._chatHistory = [];
    }

    listRooms(): void {
        this.send({ type: 'LIST_ROOMS' });
    }

    switchTeam(team: 'earth' | 'mars'): void {
        this.send({ type: 'SWITCH_TEAM', payload: { team } });
    }

    selectShip(shipType: string): void {
        this.send({ type: 'SELECT_SHIP', payload: { shipType } });
    }

    toggleReady(): void {
        this.send({ type: 'TOGGLE_READY' });
    }

    startGame(): void {
        this.send({ type: 'START_GAME' });
    }

    sendChat(message: string): void {
        if (message.trim()) {
            this.send({ type: 'CHAT_MESSAGE', payload: { message: message.trim() } });
        }
    }

    kickPlayer(playerId: string): void {
        this.send({ type: 'KICK_PLAYER', payload: { playerId } });
    }

    sendRelay(payload: RelayPayload): void {
        this.send({ type: 'GAME_RELAY', payload });
    }

    // ---- Handle Incoming Messages ----

    private handleMessage(msg: ServerMessage): void {
        switch (msg.type) {
            case 'CONNECTED':
                this._playerId = msg.payload.playerId;
                console.log(`[Network] Assigned ID: ${this._playerId}`);
                break;

            case 'ROOM_CREATED':
                this._currentRoom = msg.payload.room;
                this._chatHistory = [];
                break;

            case 'ROOM_JOINED':
                this._currentRoom = msg.payload.room;
                this._chatHistory = [];
                break;

            case 'ROOM_LEFT':
                this._currentRoom = null;
                this._chatHistory = [];
                break;

            case 'ROOM_LIST':
                this._roomList = msg.payload.rooms;
                break;

            case 'ROOM_UPDATE':
                this._currentRoom = msg.payload.room;
                break;

            case 'CHAT_BROADCAST':
                this._chatHistory.push(msg.payload);
                // Cap chat history
                if (this._chatHistory.length > 100) {
                    this._chatHistory.shift();
                }
                break;

            case 'GAME_COUNTDOWN':
                // Handled by subscribers
                break;

            case 'GAME_START':
                if (this._currentRoom) {
                    this._currentRoom.status = 'in_game';
                }
                this._isInGame = true;
                break;

            case 'GAME_RELAY_BROADCAST':
                // Handled by subscribers (GameStateSync)
                break;

            case 'PLAYER_KICKED':
                this._currentRoom = null;
                this._chatHistory = [];
                break;

            case 'ERROR':
                console.warn(`[Network] Server error: ${msg.payload.code} — ${msg.payload.message}`);
                break;
        }

        // Notify all handlers
        this.notifyHandlers(msg);
    }

    // ---- Event System ----

    onMessage(type: string, handler: MessageHandler): () => void {
        if (!this.handlers.has(type)) {
            this.handlers.set(type, new Set());
        }
        this.handlers.get(type)!.add(handler);

        return () => {
            this.handlers.get(type)?.delete(handler);
        };
    }

    onAnyMessage(handler: MessageHandler): () => void {
        return this.onMessage('*', handler);
    }

    private notifyHandlers(msg: ServerMessage): void {
        // Specific type handlers
        this.handlers.get(msg.type)?.forEach(h => h(msg));
        // Wildcard handlers
        this.handlers.get('*')?.forEach(h => h(msg));
    }

    onStatusChange(listener: (status: ConnectionStatus) => void): () => void {
        this.statusListeners.add(listener);
        return () => this.statusListeners.delete(listener);
    }

    private setStatus(status: ConnectionStatus): void {
        this._status = status;
        this.statusListeners.forEach(l => l(status));
    }

    // ---- Helpers ----

    getMyPlayer(): import('./NetworkProtocol').RoomPlayer | undefined {
        return this._currentRoom?.players.find(p => p.id === this._playerId);
    }

    isHost(): boolean {
        return this._currentRoom?.hostId === this._playerId;
    }

    dispose(): void {
        this.disconnect();
        this.handlers.clear();
        this.statusListeners.clear();
    }
}

// Singleton
export const networkClient = new NetworkClient();
