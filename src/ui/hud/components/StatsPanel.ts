// ============================================================================
// StatsPanel — DEPRECATED: Speed/Damage merged into VitalsPanel
// Kept for backward compatibility but creates no DOM.
// ============================================================================

import { HUDComponent } from '../core/HUDComponent';

/**
 * @deprecated Speed and Damage stats are now rendered by VitalsPanel.
 * This class is a no-op stub to prevent import errors.
 */
export class StatsPanel extends HUDComponent {
  init(): void { this.isInitialized = true; }
  subscribeEvents(): void {}
  render(): void {}
  dispose(): void {}
}
