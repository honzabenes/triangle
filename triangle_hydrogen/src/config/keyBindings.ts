import type { InputPresetId, PlayerId } from '../domain/model/types';

export interface PlayerKeyBinding {
  readonly playerId: PlayerId;
  readonly name: string;
  readonly up: string;
  readonly left: string;
  readonly down: string;
  readonly right: string;
}

export interface KeyPreset {
  readonly id: InputPresetId;
  readonly label: string;
  readonly bindings: readonly [PlayerKeyBinding, PlayerKeyBinding, PlayerKeyBinding];
}

export const KEY_PRESETS: Record<InputPresetId, KeyPreset> = {
  universal: {
    id: 'universal',
    label: 'Universal (WASD / IJKL / Arrows)',
    bindings: [
      { playerId: 0, name: 'P1', up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD' },
      { playerId: 1, name: 'P2', up: 'KeyI', left: 'KeyJ', down: 'KeyK', right: 'KeyL' },
      { playerId: 2, name: 'P3', up: 'ArrowUp', left: 'ArrowLeft', down: 'ArrowDown', right: 'ArrowRight' },
    ],
  },
  fullsize: {
    id: 'fullsize',
    label: 'Full-Size (WASD / IJKL / Numpad)',
    bindings: [
      { playerId: 0, name: 'P1', up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD' },
      { playerId: 1, name: 'P2', up: 'KeyI', left: 'KeyJ', down: 'KeyK', right: 'KeyL' },
      { playerId: 2, name: 'P3', up: 'Numpad8', left: 'Numpad4', down: 'Numpad5', right: 'Numpad6' },
    ],
  },
};

export const SYSTEM_KEYS = {
  startOrRestart: 'Space',
  quickRestart: 'KeyR',
  pauseTogglePrimary: 'Escape',
  pauseToggleSecondary: 'KeyP',
  returnToLobby: 'Backspace',
  muteToggle: 'KeyM',
  presetToggle: 'Tab',
} as const;

const CODE_DISPLAY_LABELS: Record<string, string> = {
  ArrowUp: '↑',
  ArrowLeft: '←',
  ArrowDown: '↓',
  ArrowRight: '→',
  Numpad8: 'Num8',
  Numpad4: 'Num4',
  Numpad5: 'Num5',
  Numpad6: 'Num6',
  Space: 'Space',
};

/** Returns a short human-readable label for a physical KeyboardEvent.code. */
export function formatKeyLabel(code: string): string {
  if (code in CODE_DISPLAY_LABELS) {
    return CODE_DISPLAY_LABELS[code];
  }
  if (code.startsWith('Key')) {
    return code.slice(3);
  }
  return code;
}
