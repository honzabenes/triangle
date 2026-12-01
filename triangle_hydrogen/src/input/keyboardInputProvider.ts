import { KEY_PRESETS, SYSTEM_KEYS } from '../config/keyBindings';
import type { KeyPreset, PlayerKeyBinding } from '../config/keyBindings';
import type { FrameInput } from '../domain/model/gameState';
import type { InputPresetId } from '../domain/model/types';
import type { IInputProvider, SystemAction } from '../engine/ports';

const PREVENT_DEFAULT_CODES = new Set<string>([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'Tab',
]);

export class KeyboardInputProvider implements IInputProvider {
  private readonly heldCodes = new Set<string>();
  private pendingActions: SystemAction[] = [];
  private activePresetId: InputPresetId = 'universal';

  constructor(private readonly onFocusLostCallback?: () => void) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  readFrameInput(): FrameInput {
    const bindings = this.getActivePreset().bindings;
    return {
      axes: [
        this.readBindingAxis(bindings[0]),
        this.readBindingAxis(bindings[1]),
        this.readBindingAxis(bindings[2]),
      ],
    };
  }

  drainActions(): SystemAction[] {
    const actions = this.pendingActions;
    this.pendingActions = [];
    return actions;
  }

  getHeldCodes(): ReadonlySet<string> {
    return this.heldCodes;
  }

  getActivePreset(): KeyPreset {
    return KEY_PRESETS[this.activePresetId];
  }

  togglePreset(): KeyPreset {
    this.activePresetId = this.activePresetId === 'universal' ? 'fullsize' : 'universal';
    return this.getActivePreset();
  }

  clearHeldKeys(): void {
    this.heldCodes.clear();
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }

  private readBindingAxis(binding: PlayerKeyBinding): { dx: number; dy: number } {
    const left = this.heldCodes.has(binding.left) ? 1 : 0;
    const right = this.heldCodes.has(binding.right) ? 1 : 0;
    const up = this.heldCodes.has(binding.up) ? 1 : 0;
    const down = this.heldCodes.has(binding.down) ? 1 : 0;
    return { dx: right - left, dy: down - up };
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (PREVENT_DEFAULT_CODES.has(event.code)) {
      event.preventDefault();
    }
    this.heldCodes.add(event.code);

    if (event.repeat) {
      return;
    }

    switch (event.code) {
      case SYSTEM_KEYS.startOrRestart:
        this.pendingActions.push('start_or_restart');
        break;
      case SYSTEM_KEYS.quickRestart:
        this.pendingActions.push('quick_restart');
        break;
      case SYSTEM_KEYS.pauseTogglePrimary:
      case SYSTEM_KEYS.pauseToggleSecondary:
        this.pendingActions.push('toggle_pause');
        break;
      case SYSTEM_KEYS.returnToLobby:
        this.pendingActions.push('return_to_lobby');
        break;
      case SYSTEM_KEYS.presetToggle:
        this.pendingActions.push('toggle_preset');
        break;
      case SYSTEM_KEYS.muteToggle:
        this.pendingActions.push('toggle_mute');
        break;
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.heldCodes.delete(event.code);
  };

  private readonly onWindowBlur = (): void => {
    this.heldCodes.clear();
    this.onFocusLostCallback?.();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') {
      this.heldCodes.clear();
      this.onFocusLostCallback?.();
    }
  };
}
