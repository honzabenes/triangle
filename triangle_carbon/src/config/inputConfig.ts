export type PresetId = 'primary' | 'fullsize';

export interface KeyLabels {
  readonly up: string;
  readonly left: string;
  readonly down: string;
  readonly right: string;
}

export interface PlayerKeyBinding {
  readonly up: string;
  readonly left: string;
  readonly down: string;
  readonly right: string;
  readonly labels: KeyLabels;
}

export interface InputPreset {
  readonly id: PresetId;
  readonly title: string;
  readonly subtitle: string;
  readonly players: readonly [PlayerKeyBinding, PlayerKeyBinding, PlayerKeyBinding];
}

export const INPUT_PRESETS: Record<PresetId, InputPreset> = {
  primary: {
    id: 'primary',
    title: 'Primary (Laptop / TKL)',
    subtitle: 'WASD  •  TFGH  •  Arrow Keys',
    players: [
      {
        up: 'KeyW',
        left: 'KeyA',
        down: 'KeyS',
        right: 'KeyD',
        labels: { up: 'W', left: 'A', down: 'S', right: 'D' },
      },
      {
        up: 'KeyT',
        left: 'KeyF',
        down: 'KeyG',
        right: 'KeyH',
        labels: { up: 'T', left: 'F', down: 'G', right: 'H' },
      },
      {
        up: 'ArrowUp',
        left: 'ArrowLeft',
        down: 'ArrowDown',
        right: 'ArrowRight',
        labels: { up: '↑', left: '←', down: '↓', right: '→' },
      },
    ],
  },
  fullsize: {
    id: 'fullsize',
    title: 'Full-Size (Numpad)',
    subtitle: 'WASD  •  IJKL  •  Numpad 8/4/5/6',
    players: [
      {
        up: 'KeyW',
        left: 'KeyA',
        down: 'KeyS',
        right: 'KeyD',
        labels: { up: 'W', left: 'A', down: 'S', right: 'D' },
      },
      {
        up: 'KeyI',
        left: 'KeyJ',
        down: 'KeyK',
        right: 'KeyL',
        labels: { up: 'I', left: 'J', down: 'K', right: 'L' },
      },
      {
        up: 'Numpad8',
        left: 'Numpad4',
        down: 'Numpad5',
        right: 'Numpad6',
        labels: { up: 'N8', left: 'N4', down: 'N5', right: 'N6' },
      },
    ],
  },
};

export const UTILITY_KEYS = {
  confirm: ['Space', 'Enter', 'NumpadEnter'] as readonly string[],
  pause: ['Escape', 'KeyP'] as readonly string[],
  togglePreset: ['Tab'] as readonly string[],
} as const;

export const PRESET_ORDER: readonly PresetId[] = ['primary', 'fullsize'];
