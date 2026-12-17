// ================================================
// Event bus: carries input events to the game
// ================================================

type EventCallback<T = unknown> = (data: T) => void;

class EventBus {
    private events: Map<string, Set<EventCallback>> = new Map();

    on<T>(event: string, callback: EventCallback<T>): void {
        if (!this.events.has(event)) this.events.set(event, new Set());
        this.events.get(event)!.add(callback as EventCallback);
    }

    emit<T>(event: string, data?: T): void {
        this.events.get(event)?.forEach((callback) => {
            try {
                callback(data);
            } catch (error) {
                console.error(`Error in event handler for "${event}":`, error);
            }
        });
    }
}

export const eventBus = new EventBus();

export const GameEvents = {
    INPUT_CLICK: 'input:click',
    INPUT_RIGHT_CLICK: 'input:rightClick',
    INPUT_MIDDLE_CLICK: 'input:middleClick',
    INPUT_KEY_DOWN: 'input:keyDown',
    PLAYER_MOVE: 'player:move',
} as const;
