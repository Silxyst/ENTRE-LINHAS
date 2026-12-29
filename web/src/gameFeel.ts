export type HapticKind = 'tap' | 'success' | 'error' | 'unlock';

const HAPTIC_PATTERNS: Record<HapticKind, number | number[]> = {
  tap: 12,
  success: [18, 28, 26],
  error: [35, 30, 35],
  unlock: [15, 25, 40],
};

export function hapticPulse(kind: HapticKind, reducedMotion = false): void {
  if (reducedMotion) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(HAPTIC_PATTERNS[kind]);
  } catch {
    // Ignore vibration errors in restricted browser contexts
  }
}
