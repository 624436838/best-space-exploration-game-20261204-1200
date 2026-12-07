// Staged screenshot scenes: ?shot=start|play|survey|won (with &seed=N) builds
// a real state of the game instead of running the loop, paints it twice, and
// sets window.__shotReady. Every scene is the game's own code and its own state.
import { createRandom } from './random.js';
import { SCREEN_PLAY, SCREEN_WON, addLog, createWorld, surveyedCount } from './world.js';

function surveyPlanet(state, id, atTime) {
  const p = state.planets.find((x) => x.id === id);
  p.done = true;
  state.crystals += p.yield;
  state.time = atTime;
  addLog(state, `${p.name} charted — ${p.resource} +${p.yield} (${p.blurb}).`);
  state.surveyed = surveyedCount(state);
}

export function stageShot(kind, seed) {
  const state = createWorld(createRandom(seed));
  if (kind === 'start') {
    // Title screen over the untouched map.
    return state;
  }
  state.screen = SCREEN_PLAY;
  if (kind === 'play') {
    // Mid-flight: two worlds charted, the ship en route to a third.
    state.time = 74;
    surveyPlanet(state, 'vireo', 31);
    surveyPlanet(state, 'tessell', 68);
    state.ship.x = 690;
    state.ship.y = 260;
    state.ship.vx = 200;
    state.ship.vy = 120;
    state.ship.angle = Math.atan2(120, 200);
    state.ship.thrusting = true;
    const morrow = state.planets.find((p) => p.id === 'morrow');
    state.target = { x: morrow.x - morrow.r - 30, y: morrow.y, planet: morrow };
    state.fuel = 71;
    state.hint = 'Flying to Morrow — ice world';
    state.hintT = 2.5;
    return state;
  }
  if (kind === 'survey') {
    // Mid-scan at Caldera: four worlds charted, the log full, the scan ring up.
    state.time = 188;
    surveyPlanet(state, 'vireo', 31);
    surveyPlanet(state, 'tessell', 68);
    surveyPlanet(state, 'morrow', 121);
    surveyPlanet(state, 'pelagos', 172);
    addLog(state, 'Hull scrape on belt debris — fuel −2.');
    const caldera = state.planets.find((p) => p.id === 'caldera');
    state.ship.x = caldera.x - caldera.r - 30;
    state.ship.y = caldera.y;
    state.ship.angle = 0;
    state.scanning = { target: { x: state.ship.x, y: state.ship.y, planet: caldera }, t: 0.8 };
    state.fuel = 46;
    return state;
  }
  if (kind === 'won') {
    // The win screen: every world charted, home at Harborlight.
    state.time = 264;
    for (const p of ['vireo', 'tessell', 'morrow', 'pelagos', 'sirocco', 'caldera']) surveyPlanet(state, p, 200);
    state.derelict.done = true;
    state.crystals += state.derelict.yield;
    addLog(state, `The Hollow Ark searched — Salvage +${state.derelict.yield} (a drifting ark, crew long gone).`);
    addLog(state, 'All six worlds charted. Return to Harborlight Station to complete the survey.');
    addLog(state, 'Docked at Harborlight Station — tanks refilled to 100%.');
    state.ship.x = 180;
    state.ship.y = 360;
    state.fuel = 100;
    state.screen = SCREEN_WON;
    state.won = { time: 264, fuel: 100, crystals: state.crystals };
    return state;
  }
  return state;
}
