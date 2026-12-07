// Mouse and keyboard input: clicks fly the ship (the renderer maps page
// points into the game's 1280x720 field), WASD / arrows thrust by hand,
// M mutes, P pauses, Escape cancels the autopilot.
import { H, W } from './config.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';

export function createInput(canvas, toField, hooks) {
  const keys = new Set();
  const down = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    keys.add(k);
    if (k === 'm') hooks.onAction(ACTION_MUTE);
    if (k === 'p') hooks.onAction(ACTION_PAUSE);
    if (k === 'escape') hooks.onCancel();
  };
  const up = (e) => keys.delete(e.key.toLowerCase());
  const click = (e) => {
    const p = toField(e.clientX, e.clientY);
    if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) return;
    hooks.onClick(p.x, p.y);
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('click', click);
  window.addEventListener('blur', () => keys.clear());
  return { keys };
}
