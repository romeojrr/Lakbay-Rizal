// FR-71 / SRS v2.3 §5.6: reduced motion is the player's choice in Settings (On or Off).
// Owner, 2026-11-27: Off by default, and no "Same as my device" option, so the game animates
// even where the device asks for less motion (e.g. Windows "Animation effects" off).
import { useProgress } from '../store/progress';

export function useReducedMotion(): boolean {
  return useProgress((s) => s.settings.reduceMotion === 'on');
}
