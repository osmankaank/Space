// ================================================
// Screen Manager - UI Screen Lifecycle
// ================================================

export interface Screen {
    readonly id: string;
    show(): void;
    hide(): void;
    dispose(): void;
    update?(): void;
}

class ScreenManager {
    private screens: Map<string, Screen> = new Map();
    private activeScreens: Set<string> = new Set();
    private container: HTMLElement | null = null;

    init(): void {
        this.container = document.getElementById('screen-layer');
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'screen-layer';
            document.body.appendChild(this.container);
        }
    }

    register(screen: Screen): void {
        this.screens.set(screen.id, screen);
    }

    show(screenId: string): void {
        const screen = this.screens.get(screenId);
        if (!screen) {
            console.warn(`[ScreenManager] Screen "${screenId}" not found`);
            return;
        }

        screen.show();
        this.activeScreens.add(screenId);
    }

    hide(screenId: string): void {
        const screen = this.screens.get(screenId);
        if (!screen) return;

        screen.hide();
        this.activeScreens.delete(screenId);
    }

    /** Hide all screens, then show target */
    switchTo(screenId: string): void {
        this.hideAll();
        this.show(screenId);
    }

    hideAll(): void {
        for (const id of this.activeScreens) {
            const screen = this.screens.get(id);
            screen?.hide();
        }
        this.activeScreens.clear();
    }

    isActive(screenId: string): boolean {
        return this.activeScreens.has(screenId);
    }

    getContainer(): HTMLElement {
        if (!this.container) this.init();
        return this.container!;
    }

    update(): void {
        for (const id of this.activeScreens) {
            this.screens.get(id)?.update?.();
        }
    }

    dispose(): void {
        this.screens.forEach(s => s.dispose());
        this.screens.clear();
        this.activeScreens.clear();
    }
}

export const screenManager = new ScreenManager();
