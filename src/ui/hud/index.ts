// ============================================================================
// HUD System 2.0 - Main barrel export
// ============================================================================

// Core system
export { HUDComponent } from './core/HUDComponent';
export { DOMBatcher } from './core/DOMBatcher';
export { HUDCoordinator } from './core/HUDCoordinator';

// Components
export {
  EconomyPanel,
  WeaponsPanel,
  StatsPanel,
  VitalsPanel,
  TargetDisplay,
  MatchHeader,
} from './components';

// Integration helpers
export { initializeHUD, updateHUD, disposeHUD } from '../hud-integration-demo';
