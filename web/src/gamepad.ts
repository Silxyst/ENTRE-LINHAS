export interface GamepadCallbacks {
  onConfirm: () => void;
  onCancel: () => void;
  onInteract: () => void;
  onPhone: () => void;
  onToggleAutoPlay: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onNavigate: (direction: -1 | 1) => void;
}

const DEADZONE = 0.55;
const NAV_REPEAT_MS = 220;

export function startGamepadBridge(callbacks: GamepadCallbacks): () => void {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return () => {};
  }

  let rafId = 0;
  let disposed = false;
  const prevButtons = new Map<number, boolean[]>();
  let lastNavAt = 0;

  const poll = (): void => {
    if (disposed) return;

    try {
      const pads = navigator.getGamepads();
      for (let i = 0; i < pads.length; i++) {
        const pad = pads[i];
        if (!pad || !pad.connected) continue;

        const prev = prevButtons.get(i) ?? [];
        const pressed = (idx: number): boolean => Boolean(pad.buttons[idx]?.pressed);
        const justPressed = (idx: number): boolean => pressed(idx) && !prev[idx];

        if (justPressed(0)) callbacks.onConfirm();
        else if (justPressed(1)) callbacks.onCancel();
        else if (justPressed(2)) callbacks.onInteract();
        else if (justPressed(3)) callbacks.onPhone();
        else if (justPressed(4)) callbacks.onToggleAutoPlay();
        else if (justPressed(5)) callbacks.onOpenHistory();
        else if (justPressed(9)) callbacks.onOpenSettings();

        const axisY = pad.axes[1] ?? 0;
        const upHeld = pressed(12) || axisY < -DEADZONE;
        const downHeld = pressed(13) || axisY > DEADZONE;
        const now = performance.now();

        if ((upHeld || downHeld) && now - lastNavAt >= NAV_REPEAT_MS) {
          lastNavAt = now;
          callbacks.onNavigate(upHeld ? -1 : 1);
        }

        prevButtons.set(
          i,
          pad.buttons.map((b) => Boolean(b.pressed)),
        );
      }
    } catch {
      // Ignore browser gamepad permission errors
    }

    rafId = window.requestAnimationFrame(poll);
  };

  rafId = window.requestAnimationFrame(poll);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
  };
}
