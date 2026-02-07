// ================================================
// Main Menu Manager (Legacy Adapter)
// Redirects to new ScreenManager-based MainMenuScreen
// ================================================

import { screenManager } from './screens/ScreenManager';

export class MainMenu {
    private isInitialized = false;

    constructor() { }

    init(): void {
        if (this.isInitialized) return;
        this.isInitialized = true;
    }

    show(): void {
        screenManager.switchTo('main-menu');
    }

    hide(): void {
        screenManager.hide('main-menu');
    }
}

export const mainMenu = new MainMenu();
