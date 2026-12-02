// Keyboard + mouse state for the game. One object, read every frame; the
// autopilot builds a fake one with the same shape for screenshots.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_BOMB = 'bomb';

const KEY_TO_ACTION = {
  Enter: ACTION_CONFIRM,
  Space: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyB: ACTION_BOMB,
};

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: canvas.width / 2, y: canvas.height / 2, down: false };
  const listeners = [];

  function onKeyDown(event) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }
  function onMouseDown(event) {
    if (event.button === 0) mouse.down = true;
  }
  function onMouseUp(event) {
    if (event.button === 0) mouse.down = false;
  }
  function onBlur() {
    keys.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  listeners.push(['keydown', onKeyDown], ['keyup', onKeyUp], ['blur', onBlur]);

  return {
    keys,
    mouse,
    /** Move axes from WASD or arrows, each -1, 0 or 1. */
    axes() {
      const x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const y = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      return { x, y };
    },
    firing() {
      return mouse.down || keys.has('Space');
    },
    /** Edge-triggered actions pressed since the last frame; call once a frame. */
    actions() {
      const out = new Set();
      for (const code of pressed) {
        const action = KEY_TO_ACTION[code];
        if (action) out.add(action);
      }
      pressed.clear();
      return out;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
    },
  };
}

/** A fake input the autopilot drives, same shape as the real one. */
export function createPilotInput() {
  const keys = new Set();
  const mouse = { x: 480, y: 300, down: false };
  return {
    keys,
    mouse,
    axes() {
      return { x: this._ax ?? 0, y: this._ay ?? 0 };
    },
    firing() {
      return mouse.down;
    },
    actions() {
      return new Set();
    },
  };
}
