// ============================================================================
// HUDComponent - Abstract base class for all HUD components
// ============================================================================

/**
 * Abstract base class for HUD components.
 * Provides lifecycle management, dirty-flag rendering, and event subscription patterns.
 */
export abstract class HUDComponent {
  protected container!: HTMLElement;
  protected isDirty: boolean = false;
  protected isInitialized: boolean = false;
  protected eventBus: any; // eventBus singleton instance

  constructor(eventBus: any) {
    this.eventBus = eventBus;
  }

  /**
   * Initialize the component - create DOM elements and set up initial state.
   * Called once during HUD setup.
   */
  abstract init(): void;

  /**
   * Render the component - update DOM based on cached state.
   * Only called when isDirty flag is set.
   */
  abstract render(): void;

  /**
   * Subscribe to relevant EventBus events.
   * Called automatically after init().
   */
  abstract subscribeEvents(): void;

  /**
   * Clean up resources, remove event listeners, and remove DOM elements.
   */
  abstract dispose(): void;

  /**
   * Optional per-frame update logic (e.g., for canvas rendering).
   * Only override if the component needs frame-by-frame updates.
   * @param deltaTime - Time elapsed since last frame (in seconds)
   */
  update(deltaTime: number): void {
    // Override in subclasses if needed (e.g., Minimap canvas updates)
  }

  /**
   * Mark this component as needing a render update.
   * Will be processed in the next batch update cycle.
   */
  protected markDirty(): void {
    this.isDirty = true;
  }

  /**
   * Check if component needs rendering.
   */
  isDirtyFlag(): boolean {
    return this.isDirty;
  }

  /**
   * Clear the dirty flag after rendering.
   * Called by HUDCoordinator after render().
   */
  clearDirty(): void {
    this.isDirty = false;
  }

  /**
   * Show the component.
   */
  show(): void {
    if (this.container) {
      this.container.style.display = '';
    }
  }

  /**
   * Hide the component.
   */
  hide(): void {
    if (this.container) {
      this.container.style.display = 'none';
    }
  }

  /**
   * Check if component is initialized.
   */
  isReady(): boolean {
    return this.isInitialized;
  }
}
