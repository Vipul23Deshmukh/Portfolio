export interface KeyboardInputState {
  keys: Set<string>
  jumpQueued: boolean
}

export function createKeyboardInputState(): KeyboardInputState {
  return { keys: new Set<string>(), jumpQueued: false }
}

export function clearKeyboardInputState(state: KeyboardInputState): void {
  state.keys.clear()
  state.jumpQueued = false
}
