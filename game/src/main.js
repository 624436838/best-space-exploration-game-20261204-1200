// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, won
// and stranded. A pause (P) freezes the world but keeps painting it.
//
// ?seed=N fixes the starfield and debris. ?shot=start|play|survey|won (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { EVENT_DOCKED, EVENT_SCRAPE, EVENT_STRANDED, EVENT_SURVEYED, EVENT_WON, SCREEN_PLAY, clickAt, createWorld, driftBackdrop, update } from './world.js';
import { createRenderer } from './render.js';
import { ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
const STEP = 1 / 60;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const sound = createSound();

let state;
let paused = false;
if (shot) {
  state = stageShot(shot, seed);
} else {
  state = createWorld(createRandom(seed));
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}
function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let best = readBest();

function onEvent(result) {
  if (!result) return;
  if (result.event === EVENT_SURVEYED) {
    sound.survey();
    sound.discovered();
  } else if (result.event === EVENT_DOCKED) {
    sound.dock();
  } else if (result.event === EVENT_SCRAPE) {
    sound.scrape();
  } else if (result.event === EVENT_WON) {
    sound.win();
    if (state.crystals > best) {
      best = state.crystals;
      saveBest(best);
    }
  } else if (result.event === EVENT_STRANDED) {
    sound.stranded();
  } else if (result.event === 'restart') {
    state = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
    paused = false;
  }
}

const input = createInput(canvas, renderer.toField, {
  onClick(x, y) {
    if (paused) return;
    sound.click();
    onEvent(clickAt(state, x, y));
  },
  onAction(action) {
    if (action === ACTION_MUTE) {
      state.muted = !state.muted;
      sound.setMuted(state.muted);
    } else if (action === ACTION_PAUSE && state.screen === SCREEN_PLAY) {
      paused = !paused;
    }
  },
  onCancel() {
    state.target = null;
    state.scanning = null;
  },
});

function announce() {
  const lines = [];
  if (state.screen === SCREEN_PLAY) {
    lines.push(`Fuel ${Math.round(state.fuel)} percent. Resources ${state.crystals}. ${state.surveyed} of 6 worlds charted.`);
    const last = state.log[state.log.length - 1];
    if (last) lines.push(last.text);
  } else if (state.screen === 2) lines.push('Chart complete. All six worlds charted.');
  else if (state.screen === 3) lines.push('Out of fuel. The Kestrel drifts.');
  else lines.push('Starlight Survey. Click anywhere to launch.');
  status.textContent = lines.join(' ');
}

// Debug / playtest handle: the state the driver reads, nothing the player sees.
window.__starlight = {
  get state() { return state; },
  get best() { return best; },
  get paused() { return paused; },
};

if (shot) {
  // A staged scene: paint twice (fonts, gradients settled) and signal readiness.
  renderer.draw(state, 1200);
  renderer.draw(state, 1200);
  announce();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (!paused) {
      acc += elapsed;
      while (acc >= STEP) {
        acc -= STEP;
        onEvent(update(state, STEP, input.keys));
        driftBackdrop(state, STEP);
      }
    }
    renderer.draw(state, now);
    announce();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
