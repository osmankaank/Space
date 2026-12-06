// ================================================
// Orbital Command — Game Server
// ================================================

import { WebSocketServer, WebSocket } from 'ws';

// ---- Protocol Types (mirrored from client) ----

interface RoomPlayer {
    id: string;
    name: string;
    team: 'earth' | 'mars';
    shipType: string;
    isHost: boolean;
    isReady: boolean;
}

interface RoomState {
    code: string;
    hostId: string;
    players: RoomPlayer[];
    maxPlayers: number;
    status: 'waiting' | 'countdown' | 'in_game';
    mapId: string;
}

interface RoomListItem {
    code: string;
    hostName: string;
    playerCount: number;
    maxPlayers: number;
    status: 'waiting' | 'countdown' | 'in_game';
}

interface ChatEntry {
    playerId: string;
    playerName: string;
    message: string;
    timestamp: number;
}

interface MatchConfig {
    sectorId: string;
    teams: {
        earth: RoomPlayer[];
        mars: RoomPlayer[];
    };
    maxTickets: number;
    matchDuration: number;
}

// ---- Connected Client ----

interface ConnectedClient {
    id: string;
    name: string;
    ws: WebSocket;
    roomCode: string | null;
}

// ---- Server ----

export class OrbitalServer {
    private wss: WebSocketServer | null = null;
    private clients: Map<string, ConnectedClient> = new Map();
    private rooms: Map<string, RoomState> = new Map();
    private countdownTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();

    private idCounter = 0;

    constructor(private port: number = 3001) {}

    start(): void {
        this.wss = new WebSocketServer({ port: this.port });

        this.wss.on('error', (e: NodeJS.ErrnoException) => {
            console.error(e.code === 'EADDRINUSE'
                ? `[Server] Port ${this.port} dolu — baska bir sunucu zaten calisiyor.`
                : `[Server] Sunucu hatasi: ${e.message}`);
        });

        this.wss.on('connection', (ws) => {
            const clientId = this.generateId();
            const client: ConnectedClient = {
                id: clientId,
                name: `Pilot-${clientId.slice(0, 4)}`,
                ws,
                roomCode: null,
            };

            this.clients.set(clientId, client);
            this.sendTo(ws, { type: 'CONNECTED', payload: { playerId: clientId } });

            console.log(`[+] Client connected: ${clientId} (${this.clients.size} online)`);

            ws.on('message', (data) => {
                try {
                    const msg = JSON.parse(data.toString());
                    this.handleMessage(client, msg);
                } catch (e) {
                    console.error(`[!] Bad message from ${clientId}:`, e);
                }
            });

            ws.on('close', () => {
                this.handleDisconnect(client);
                this.clients.delete(clientId);
                console.log(`[-] Client disconnected: ${clientId} (${this.clients.size} online)`);
            });

            ws.on('error', (err) => {
                console.error(`[!] Client ${clientId} error:`, err.message);
            });
        });

        console.log(`\n  ◈ ORBITAL COMMAND SERVER ◈`);
        console.log(`  Listening on ws://localhost:${this.port}`);
        console.log(`  Ready for connections.\n`);
    }

    stop(): void {
        this.countdownTimers.forEach(t => clearTimeout(t));
        this.countdownTimers.clear();
        this.wss?.close();
    }

    // ---- Message Router ----

    private handleMessage(client: ConnectedClient, msg: any): void {
        switch (msg.type) {
            case 'SET_NAME':
                this.handleSetName(client, msg.payload?.name);
                break;
            case 'CREATE_ROOM':
                this.handleCreateRoom(client, msg.payload?.maxPlayers);
                break;
            case 'JOIN_ROOM':
                this.handleJoinRoom(client, msg.payload?.roomCode);
                break;
            case 'LEAVE_ROOM':
                this.handleLeaveRoom(client);
                break;
            case 'LIST_ROOMS':
                this.handleListRooms(client);
                break;
            case 'SWITCH_TEAM':
                this.handleSwitchTeam(client, msg.payload?.team);
                break;
            case 'SELECT_SHIP':
                this.handleSelectShip(client, msg.payload?.shipType);
                break;
            case 'TOGGLE_READY':
                this.handleToggleReady(client);
                break;
            case 'START_GAME':
                this.handleStartGame(client);
                break;
            case 'CHAT_MESSAGE':
                this.handleChat(client, msg.payload?.message);
                break;
            case 'KICK_PLAYER':
                this.handleKickPlayer(client, msg.payload?.playerId);
                break;
            case 'GAME_RELAY':
                this.handleGameRelay(client, msg.payload);
                break;
            default:
                this.sendError(client.ws, 'UNKNOWN_MSG', `Unknown message type: ${msg.type}`);
        }
    }

    // ---- Handlers ----

    private handleSetName(client: ConnectedClient, name: string): void {
        if (!name || typeof name !== 'string') return;
        client.name = name.trim().slice(0, 20);

        // Update name in room if in one
        if (client.roomCode) {
            const room = this.rooms.get(client.roomCode);
            if (room) {
                const player = room.players.find(p => p.id === client.id);
                if (player) {
                    player.name = client.name;
                    this.broadcastRoomUpdate(room);
                }
            }
        }
    }

    private handleCreateRoom(client: ConnectedClient, maxPlayers?: number): void {
        // Leave existing room first
        if (client.roomCode) {
            this.handleLeaveRoom(client);
        }

        const max = Math.min(Math.max(maxPlayers || 10, 2), 10);
        const code = this.generateRoomCode();

        const room: RoomState = {
            code,
            hostId: client.id,
            players: [{
                id: client.id,
                name: client.name,
                team: 'earth',
                shipType: 'phoenix',
                isHost: true,
                isReady: false,
            }],
            maxPlayers: max,
            status: 'waiting',
            mapId: '4-4',
        };

        this.rooms.set(code, room);
        client.roomCode = code;

        this.sendTo(client.ws, { type: 'ROOM_CREATED', payload: { room } });
        console.log(`[Room] Created ${code} by ${client.name}`);
    }

    private handleJoinRoom(client: ConnectedClient, roomCode: string): void {
        if (!roomCode || typeof roomCode !== 'string') {
            this.sendError(client.ws, 'INVALID_CODE', 'Invalid room code');
            return;
        }

        const code = roomCode.toUpperCase();
        const room = this.rooms.get(code);

        if (!room) {
            this.sendError(client.ws, 'ROOM_NOT_FOUND', 'Room not found');
            return;
        }

        if (room.status !== 'waiting') {
            this.sendError(client.ws, 'GAME_IN_PROGRESS', 'Game already in progress');
            return;
        }

        if (room.players.length >= room.maxPlayers) {
            this.sendError(client.ws, 'ROOM_FULL', 'Room is full');
            return;
        }

        if (room.players.find(p => p.id === client.id)) {
            this.sendError(client.ws, 'ALREADY_IN_ROOM', 'Already in this room');
            return;
        }

        // Leave existing room first
        if (client.roomCode) {
            this.handleLeaveRoom(client);
        }

        // Auto-assign team (balance teams)
        const earthCount = room.players.filter(p => p.team === 'earth').length;
        const marsCount = room.players.filter(p => p.team === 'mars').length;
        const team = earthCount <= marsCount ? 'earth' : 'mars';

        room.players.push({
            id: client.id,
            name: client.name,
            team,
            shipType: 'phoenix',
            isHost: false,
            isReady: false,
        });

        client.roomCode = code;

        this.sendTo(client.ws, { type: 'ROOM_JOINED', payload: { room, playerId: client.id } });
        this.broadcastRoomUpdate(room);

        console.log(`[Room] ${client.name} joined ${code} (${room.players.length}/${room.maxPlayers})`);
    }

    private handleLeaveRoom(client: ConnectedClient): void {
        if (!client.roomCode) return;

        const room = this.rooms.get(client.roomCode);
        if (!room) {
            client.roomCode = null;
            return;
        }

        // Remove player
        room.players = room.players.filter(p => p.id !== client.id);
        client.roomCode = null;

        this.sendTo(client.ws, { type: 'ROOM_LEFT' });

        if (room.players.length === 0) {
            // Room is empty — destroy
            this.rooms.delete(room.code);
            this.cancelCountdown(room.code);
            console.log(`[Room] Destroyed ${room.code} (empty)`);
        } else {
            // Transfer host if needed
            if (room.hostId === client.id) {
                room.hostId = room.players[0].id;
                room.players[0].isHost = true;
            }

            // Cancel countdown if in countdown
            if (room.status === 'countdown') {
                room.status = 'waiting';
                this.cancelCountdown(room.code);
                // Un-ready all
                room.players.forEach(p => p.isReady = false);
            }

            this.broadcastRoomUpdate(room);
        }

        console.log(`[Room] ${client.name} left ${room.code}`);
    }

    private handleListRooms(client: ConnectedClient): void {
        const rooms: RoomListItem[] = [];

        this.rooms.forEach(room => {
            rooms.push({
                code: room.code,
                hostName: room.players.find(p => p.isHost)?.name || 'Unknown',
                playerCount: room.players.length,
                maxPlayers: room.maxPlayers,
                status: room.status,
            });
        });

        this.sendTo(client.ws, { type: 'ROOM_LIST', payload: { rooms } });
    }

    private handleSwitchTeam(client: ConnectedClient, team: 'earth' | 'mars'): void {
        if (!client.roomCode || !team) return;
        if (team !== 'earth' && team !== 'mars') return;

        const room = this.rooms.get(client.roomCode);
        if (!room || room.status !== 'waiting') return;

        const player = room.players.find(p => p.id === client.id);
        if (!player) return;

        // Check team capacity (max 5 per team)
        const teamCount = room.players.filter(p => p.team === team).length;
        if (teamCount >= 5) {
            this.sendError(client.ws, 'TEAM_FULL', 'Team is full (max 5)');
            return;
        }

        player.team = team;
        player.isReady = false; // Un-ready when switching
        this.broadcastRoomUpdate(room);
    }

    private handleSelectShip(client: ConnectedClient, shipType: string): void {
        if (!client.roomCode || !shipType) return;

        const validShips = ['phoenix', 'fighter', 'valkyrie', 'titan', 'spectre'];
        if (!validShips.includes(shipType)) {
            this.sendError(client.ws, 'INVALID_SHIP', 'Invalid ship type');
            return;
        }

        const room = this.rooms.get(client.roomCode);
        if (!room || room.status !== 'waiting') return;

        const player = room.players.find(p => p.id === client.id);
        if (!player) return;

        player.shipType = shipType;
        this.broadcastRoomUpdate(room);
    }

    private handleToggleReady(client: ConnectedClient): void {
        if (!client.roomCode) return;

        const room = this.rooms.get(client.roomCode);
        if (!room || room.status !== 'waiting') return;

        const player = room.players.find(p => p.id === client.id);
        if (!player) return;

        player.isReady = !player.isReady;
        this.broadcastRoomUpdate(room);
    }

    private handleStartGame(client: ConnectedClient): void {
        if (!client.roomCode) return;

        const room = this.rooms.get(client.roomCode);
        if (!room) return;

        // Only host can start
        if (room.hostId !== client.id) {
            this.sendError(client.ws, 'NOT_HOST', 'Only the host can start the game');
            return;
        }

        if (room.status !== 'waiting') {
            this.sendError(client.ws, 'ALREADY_STARTED', 'Game already starting or in progress');
            return;
        }

        // Check all non-host players are ready
        const nonHostPlayers = room.players.filter(p => !p.isHost);
        if (nonHostPlayers.length > 0 && !nonHostPlayers.every(p => p.isReady)) {
            this.sendError(client.ws, 'NOT_ALL_READY', 'Not all players are ready');
            return;
        }

        // Need at least 1 player on each team (or allow single player)
        const earthTeam = room.players.filter(p => p.team === 'earth');
        const marsTeam = room.players.filter(p => p.team === 'mars');

        // Start countdown
        room.status = 'countdown';
        this.broadcastRoomUpdate(room);
        this.startCountdown(room);

        console.log(`[Room] Game starting in ${room.code} (${earthTeam.length}v${marsTeam.length})`);
    }

    private handleChat(client: ConnectedClient, message: string): void {
        if (!client.roomCode || !message || typeof message !== 'string') return;

        const room = this.rooms.get(client.roomCode);
        if (!room) return;

        const entry: ChatEntry = {
            playerId: client.id,
            playerName: client.name,
            message: message.trim().slice(0, 200),
            timestamp: Date.now(),
        };

        this.broadcastToRoom(room, { type: 'CHAT_BROADCAST', payload: entry });
    }

    private handleKickPlayer(client: ConnectedClient, playerId: string): void {
        if (!client.roomCode || !playerId) return;

        const room = this.rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id) return;
        if (playerId === client.id) return; // Can't kick yourself

        const target = this.clients.get(playerId);
        if (!target || target.roomCode !== room.code) return;

        // Remove from room
        room.players = room.players.filter(p => p.id !== playerId);
        target.roomCode = null;

        this.sendTo(target.ws, { type: 'PLAYER_KICKED', payload: { reason: 'Kicked by host' } });
        this.broadcastRoomUpdate(room);

        console.log(`[Room] ${target.name} kicked from ${room.code} by ${client.name}`);
    }

    // ---- Game Relay (Client-Authoritative) ----

    private handleGameRelay(client: ConnectedClient, payload: any): void {
        if (!client.roomCode) return;
        const room = this.rooms.get(client.roomCode);
        if (!room || room.status !== 'in_game') return;

        // Broadcast to ALL other players in the room
        for (const player of room.players) {
            if (player.id === client.id) continue;
            const targetClient = this.clients.get(player.id);
            if (targetClient && targetClient.ws.readyState === WebSocket.OPEN) {
                this.sendTo(targetClient.ws, {
                    type: 'GAME_RELAY_BROADCAST',
                    payload: {
                        from: client.id,
                        relay: payload,
                    },
                });
            }
        }
    }

    // ---- Countdown ----

    private startCountdown(room: RoomState): void {
        let seconds = 5;

        this.broadcastToRoom(room, { type: 'GAME_COUNTDOWN', payload: { seconds } });

        const tick = () => {
            seconds--;

            if (seconds <= 0) {
                this.cancelCountdown(room.code);
                this.launchGame(room);
                return;
            }

            this.broadcastToRoom(room, { type: 'GAME_COUNTDOWN', payload: { seconds } });
            this.countdownTimers.set(room.code, setTimeout(tick, 1000));
        };

        this.countdownTimers.set(room.code, setTimeout(tick, 1000));
    }

    private cancelCountdown(code: string): void {
        const timer = this.countdownTimers.get(code);
        if (timer) {
            clearTimeout(timer);
            this.countdownTimers.delete(code);
        }
    }

    private launchGame(room: RoomState): void {
        room.status = 'in_game';

        const earthTeam = room.players.filter(p => p.team === 'earth');
        const marsTeam = room.players.filter(p => p.team === 'mars');

        const matchConfig: MatchConfig = {
            sectorId: room.mapId,
            teams: {
                earth: earthTeam,
                mars: marsTeam,
            },
            maxTickets: 1000,
            matchDuration: 20 * 60,
        };

        this.broadcastToRoom(room, { type: 'GAME_START', payload: { matchConfig } });

        console.log(`[Room] Game launched in ${room.code} (client-authoritative)`);
    }

    // ---- Disconnect Handler ----

    private handleDisconnect(client: ConnectedClient): void {
        if (client.roomCode) {
            this.handleLeaveRoom(client);
        }
    }

    // ---- Broadcasting ----

    private broadcastToRoom(room: RoomState, msg: any): void {
        for (const player of room.players) {
            const client = this.clients.get(player.id);
            if (client && client.ws.readyState === WebSocket.OPEN) {
                this.sendTo(client.ws, msg);
            }
        }
    }

    private broadcastRoomUpdate(room: RoomState): void {
        this.broadcastToRoom(room, { type: 'ROOM_UPDATE', payload: { room } });
    }

    private sendTo(ws: WebSocket, msg: any): void {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(msg));
        }
    }

    private sendError(ws: WebSocket, code: string, message: string): void {
        this.sendTo(ws, { type: 'ERROR', payload: { code, message } });
    }

    // ---- Utilities ----

    private generateId(): string {
        return `p${++this.idCounter}-${Date.now().toString(36)}`;
    }

    private generateRoomCode(): string {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No 0/O/1/I confusion
        let code = '';
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        // Ensure unique
        if (this.rooms.has(code)) return this.generateRoomCode();
        return code;
    }
}
