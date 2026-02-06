// ============================================================================
// HUDCoordinator - Central registry and lifecycle manager for HUD components
// ============================================================================

import { HUDComponent } from './HUDComponent';
import { DOMBatcher } from './DOMBatcher';

/**
 * HUDCoordinator manages the lifecycle of all HUD components.
 * It handles registration, initialization, batched rendering, and disposal.
 * 
 * Usage:
 *   const coordinator = new HUDCoordinator(eventBus);
 *   coordinator.registerComponent(new VitalsPanel(eventBus));
 *   coordinator.init();
 *   // In game loop:
 *   coordinator.update(deltaTime);
 */
export class HUDCoordinator {
  private components: Map<string, HUDComponent> = new Map();
  private batcher: DOMBatcher;
  private eventBus: any; // eventBus singleton instance
  private isInitialized: boolean = false;

  constructor(eventBus: any) {
    this.eventBus = eventBus;
    this.batcher = new DOMBatcher();
  }

  /**
   * Register a HUD component with the coordinator.
   * Must be called before init().
   * @param component - HUD component instance
   * @param name - Optional name for the component (defaults to constructor name)
   */
  registerComponent(component: HUDComponent, name?: string): void {
    if (this.isInitialized) {
      console.warn('HUDCoordinator: Cannot register components after initialization');
      return;
    }

    const componentName = name || component.constructor.name;
    
    if (this.components.has(componentName)) {
      console.warn(`HUDCoordinator: Component "${componentName}" already registered`);
      return;
    }

    this.components.set(componentName, component);
  }

  /**
   * Initialize all registered components.
   * Calls init() and subscribeEvents() on each component.
   */
  init(): void {
    if (this.isInitialized) {
      console.warn('HUDCoordinator: Already initialized');
      return;
    }

    console.log(`HUDCoordinator: Initializing ${this.components.size} components...`);

    for (const [name, component] of this.components) {
      try {
        component.init();
        component.subscribeEvents();
        console.log(`HUDCoordinator: ✓ ${name} initialized`);
      } catch (error) {
        console.error(`HUDCoordinator: Failed to initialize ${name}:`, error);
      }
    }

    this.isInitialized = true;
    console.log('HUDCoordinator: Initialization complete');
  }

  /**
   * Update all components and flush batched DOM updates.
   * Call this once per frame from the main game loop.
   * @param deltaTime - Time elapsed since last frame (in seconds)
   */
  update(deltaTime: number): void {
    if (!this.isInitialized) {
      return;
    }

    // Update components that need per-frame logic (e.g., Minimap canvas)
    for (const component of this.components.values()) {
      if (component.isReady()) {
        component.update(deltaTime);
      }
    }

    // Render all dirty components and batch DOM writes
    this.renderDirtyComponents();

    // Flush batched DOM updates
    this.batcher.flush();
  }

  /**
   * Render all components that have been marked dirty.
   */
  private renderDirtyComponents(): void {
    for (const [name, component] of this.components) {
      if (component.isDirtyFlag()) {
        try {
          // Queue the render operation
          this.batcher.queueWrite(() => {
            component.render();
            component.clearDirty();
          });
        } catch (error) {
          console.error(`HUDCoordinator: Error rendering ${name}:`, error);
          component.clearDirty(); // Clear flag to prevent infinite error loop
        }
      }
    }
  }

  /**
   * Get a registered component by name.
   * @param name - Component name (constructor name)
   */
  getComponent<T extends HUDComponent>(name: string): T | undefined {
    return this.components.get(name) as T | undefined;
  }

  /**
   * Show all HUD components.
   */
  showAll(): void {
    for (const component of this.components.values()) {
      component.show();
    }
  }

  /**
   * Hide all HUD components.
   */
  hideAll(): void {
    for (const component of this.components.values()) {
      component.hide();
    }
  }

  /**
   * Dispose all components and clean up resources.
   */
  dispose(): void {
    console.log('HUDCoordinator: Disposing all components...');

    for (const [name, component] of this.components) {
      try {
        component.dispose();
        console.log(`HUDCoordinator: ✓ ${name} disposed`);
      } catch (error) {
        console.error(`HUDCoordinator: Error disposing ${name}:`, error);
      }
    }

    this.components.clear();
    this.batcher.clear();
    this.isInitialized = false;
  }

  /**
   * Get statistics about the HUD system.
   */
  getStats(): {
    componentCount: number;
    pendingWrites: number;
    components: string[];
  } {
    return {
      componentCount: this.components.size,
      pendingWrites: this.batcher.getPendingCount(),
      components: Array.from(this.components.keys()),
    };
  }
}
