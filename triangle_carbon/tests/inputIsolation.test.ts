import { describe, expect, it } from 'vitest';
import {
  type ActiveElementLike,
  InputSystem,
  type KeyboardEventTargetLike,
} from '../src/systems/InputSystem';

function createFakeKeyboardTarget(): {
  target: KeyboardEventTargetLike;
  dispatch: (type: 'keydown' | 'keyup', code: string) => { prevented: boolean };
} {
  const listeners = new Map<'keydown' | 'keyup', Set<(e: KeyboardEvent) => void>>([
    ['keydown', new Set()],
    ['keyup', new Set()],
  ]);

  const target: KeyboardEventTargetLike = {
    addEventListener: (type, listener) => {
      listeners.get(type)?.add(listener);
    },
    removeEventListener: (type, listener) => {
      listeners.get(type)?.delete(listener);
    },
  };

  const dispatch = (type: 'keydown' | 'keyup', code: string): { prevented: boolean } => {
    let prevented = false;
    const fakeEvent = {
      code,
      repeat: false,
      preventDefault: () => {
        prevented = true;
      },
    } as unknown as KeyboardEvent;
    for (const listener of listeners.get(type) ?? []) {
      listener(fakeEvent);
    }
    return { prevented };
  };

  return { target, dispatch };
}

describe('InputSystem text-input isolation guard', () => {
  it('completely ignores game hotkeys while INPUT or TEXTAREA is focused', () => {
    const { target, dispatch } = createFakeKeyboardTarget();
    let active: ActiveElementLike | null = { tagName: 'INPUT' };
    const input = new InputSystem(target, () => active);

    for (const code of ['KeyW', 'KeyT', 'KeyI', 'ArrowUp', 'Space', 'Tab', 'Enter']) {
      const result = dispatch('keydown', code);
      expect(result.prevented).toBe(false);
    }

    const whileInput = input.poll();
    expect(whileInput.moveAxes[0]).toEqual({ x: 0, y: 0 });
    expect(whileInput.moveAxes[1]).toEqual({ x: 0, y: 0 });
    expect(whileInput.moveAxes[2]).toEqual({ x: 0, y: 0 });
    expect(whileInput.confirmJustPressed).toBe(false);
    expect(whileInput.togglePresetJustPressed).toBe(false);

    active = { tagName: 'TEXTAREA' };
    expect(dispatch('keydown', 'Space').prevented).toBe(false);
    expect(input.poll().confirmJustPressed).toBe(false);

    // Once input is blurred, hotkeys work normally again
    active = { tagName: 'BODY' };
    expect(dispatch('keydown', 'KeyW').prevented).toBe(true);
    expect(dispatch('keydown', 'Space').prevented).toBe(true);
    expect(dispatch('keydown', 'Tab').prevented).toBe(true);

    const afterBlur = input.poll();
    expect(afterBlur.moveAxes[0].y).toBeLessThan(0);
    expect(afterBlur.confirmJustPressed).toBe(true);
    expect(afterBlur.togglePresetJustPressed).toBe(true);

    input.dispose();
  });
});
