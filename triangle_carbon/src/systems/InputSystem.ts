import {
  INPUT_PRESETS,
  type PlayerKeyBinding,
  type PresetId,
  UTILITY_KEYS,
} from '../config/inputConfig';
import type { IInputSource, InputSnapshot } from '../core/types';
import { Vec2 } from '../math/Vec2';

export interface KeyboardEventTargetLike {
  addEventListener(
    type: 'keydown' | 'keyup',
    listener: (event: KeyboardEvent) => void,
  ): void;
  removeEventListener(
    type: 'keydown' | 'keyup',
    listener: (event: KeyboardEvent) => void,
  ): void;
}

export interface ActiveElementLike {
  readonly tagName: string;
}

function collectAllBoundCodes(): Set<string> {
  const codes = new Set<string>([
    ...UTILITY_KEYS.confirm,
    ...UTILITY_KEYS.pause,
    ...UTILITY_KEYS.togglePreset,
  ]);
  for (const preset of Object.values(INPUT_PRESETS)) {
    for (const binding of preset.players) {
      codes.add(binding.up);
      codes.add(binding.left);
      codes.add(binding.down);
      codes.add(binding.right);
    }
  }
  return codes;
}

function defaultGetActiveElement(): ActiveElementLike | null {
  return typeof document !== 'undefined' ? document.activeElement : null;
}

export class InputSystem implements IInputSource {
  private presetId: PresetId = 'primary';
  private readonly heldCodes = new Set<string>();
  private readonly justPressedCodes = new Set<string>();
  private readonly boundCodes = collectAllBoundCodes();
  private readonly target: KeyboardEventTargetLike;
  private readonly getActiveElement: () => ActiveElementLike | null;

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.isTextEntryFocused()) {
      return;
    }
    if (this.boundCodes.has(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      this.justPressedCodes.add(event.code);
    }
    this.heldCodes.add(event.code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.heldCodes.delete(event.code);
    if (this.isTextEntryFocused()) {
      return;
    }
    if (this.boundCodes.has(event.code)) {
      event.preventDefault();
    }
  };

  public constructor(
    target: KeyboardEventTargetLike,
    getActiveElement: () => ActiveElementLike | null = defaultGetActiveElement,
  ) {
    this.target = target;
    this.getActiveElement = getActiveElement;
    this.target.addEventListener('keydown', this.onKeyDown);
    this.target.addEventListener('keyup', this.onKeyUp);
  }

  public getPresetId(): PresetId {
    return this.presetId;
  }

  public setPresetId(id: PresetId): void {
    this.presetId = id;
    this.heldCodes.clear();
  }

  public clearState(): void {
    this.heldCodes.clear();
    this.justPressedCodes.clear();
  }

  public poll(): InputSnapshot {
    if (this.isTextEntryFocused()) {
      this.justPressedCodes.clear();
      return {
        moveAxes: [Vec2.zero(), Vec2.zero(), Vec2.zero()],
        confirmJustPressed: false,
        pauseJustPressed: false,
        togglePresetJustPressed: false,
      };
    }

    const preset = INPUT_PRESETS[this.presetId];
    const moveAxes: readonly [Vec2, Vec2, Vec2] = [
      this.readPlayerAxis(preset.players[0]),
      this.readPlayerAxis(preset.players[1]),
      this.readPlayerAxis(preset.players[2]),
    ];
    const confirmJustPressed = UTILITY_KEYS.confirm.some((c) =>
      this.justPressedCodes.has(c),
    );
    const pauseJustPressed = UTILITY_KEYS.pause.some((c) => this.justPressedCodes.has(c));
    const togglePresetJustPressed = UTILITY_KEYS.togglePreset.some((c) =>
      this.justPressedCodes.has(c),
    );
    this.justPressedCodes.clear();

    return {
      moveAxes,
      confirmJustPressed,
      pauseJustPressed,
      togglePresetJustPressed,
    };
  }

  public dispose(): void {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
  }

  private isTextEntryFocused(): boolean {
    const active = this.getActiveElement();
    if (!active) {
      return false;
    }
    if (
      typeof HTMLInputElement !== 'undefined' &&
      active instanceof HTMLInputElement
    ) {
      return true;
    }
    if (
      typeof HTMLTextAreaElement !== 'undefined' &&
      active instanceof HTMLTextAreaElement
    ) {
      return true;
    }
    const tag = active.tagName.toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA';
  }

  private readPlayerAxis(binding: PlayerKeyBinding): Vec2 {
    const dx =
      (this.heldCodes.has(binding.right) ? 1 : 0) -
      (this.heldCodes.has(binding.left) ? 1 : 0);
    const dy =
      (this.heldCodes.has(binding.down) ? 1 : 0) -
      (this.heldCodes.has(binding.up) ? 1 : 0);
    return Vec2.normalize({ x: dx, y: dy });
  }
}
