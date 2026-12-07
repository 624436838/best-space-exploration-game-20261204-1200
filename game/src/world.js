// Starlight Survey: the rules. One ship, one star map, six worlds to chart.
// Screens: title -> play -> won / stranded. The survey log records every
// discovery with the mission clock; the win needs all six worlds charted and a
// return to Harborlight Station.
import {
  ASTEROID_HIT_R, DOCK_R, DERELICT, FUEL_PER_PX, FUEL_THRUST_PER_S,
  H, PLANETS, SCAN_SECONDS, SCRAPE_COOLDOWN, SCRAPE_FUEL, SHIP_DRAG, SHIP_SPEED,
  STATION, THRUST_ACCEL, W,
} from './config.js';
import { createRandom, range } from './random.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_WON = 2;
export const SCREEN_STRANDED = 3;

export const EVENT_SURVEYED = 'surveyed';
export const EVENT_DOCKED = 'docked';
export const EVENT_SCRAPE = 'scrape';
export const EVENT_WON = 'won';
export const EVENT_STRANDED = 'stranded';

const TAU = Math.PI * 2;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Seeded decoration: stars and the debris belt that drifts between the worlds.
function buildBackdrop(rng) {
  const stars = [];
  for (let i = 0; i < 240; i++) {
    stars.push({ x: rng() * W, y: rng() * H, r: range(rng, 0.5, 1.8), tw: range(rng, 0, TAU), warm: rng() < 0.22 });
  }
  const asteroids = [];
  // A diagonal belt from upper-left to lower-right, kept clear of the planets
  // and the station so no world is blocked.
  let guard = 0;
  while (asteroids.length < 26 && guard++ < 400) {
    const t = rng();
    const x = 180 + t * 920 + range(rng, -70, 70);
    const y = 120 + t * 480 + range(rng, -60, 60);
    if (dist(x, y, STATION.x, STATION.y) < 90) continue;
    if (PLANETS.some((p) => dist(x, y, p.x, p.y) < p.r + 46)) continue;
    if (dist(x, y, DERELICT.x, DERELICT.y) < 70) continue;
    asteroids.push({ x, y, r: range(rng, 5, 12), rot: range(rng, 0, TAU), spin: range(rng, -0.3, 0.3), vx: range(rng, -4, 4), vy: range(rng, -3, 3) });
  }
  return { stars, asteroids };
}

export function createWorld(rng) {
  const backdrop = buildBackdrop(rng);
  const state = {
    screen: SCREEN_TITLE,
    time: 0,
    fuel: 100,
    crystals: 0,
    surveyed: 0,
    ship: { x: STATION.x + 52, y: STATION.y, vx: 0, vy: 0, angle: 0, thrusting: false },
    target: null, // {x, y, planet?, derelict?, station?} — autopilot destination
    planets: PLANETS.map((p) => ({ ...p, done: false })),
    derelict: { ...DERELICT, done: false },
    scanning: null, // {planet|derelict, t} while a survey runs
    scrapeCooldown: 0,
    docked: false,
    log: [],
    backdrop,
    won: null, // {time, fuel, crystals} filled on the win
    muted: false,
    hint: '',
    hintT: 0,
  };
  return state;
}

function clock(state) {
  const m = Math.floor(state.time / 60);
  const s = Math.floor(state.time % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function addLog(state, text) {
  state.log.push({ t: clock(state), text });
  if (state.log.length > 40) state.log.shift();
}

export function surveyedCount(state) {
  return state.planets.filter((p) => p.done).length;
}

function nearestPlanet(state, x, y, maxD) {
  let best = null;
  let bestD = maxD;
  for (const p of state.planets) {
    const d = dist(x, y, p.x, p.y);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
}

// Click handling: a planet or the station becomes the autopilot destination;
// empty space is a plain fly-to point. Clicking while docked undocks the ship.
export function clickAt(state, x, y) {
  if (state.screen === SCREEN_TITLE) {
    state.screen = SCREEN_PLAY;
    addLog(state, 'Launch from Harborlight Station. Chart all six worlds, then come home.');
    return { event: null };
  }
  if (state.screen === SCREEN_WON || state.screen === SCREEN_STRANDED) {
    return { event: 'restart' };
  }
  state.docked = false;
  state.scanning = null;
  const planet = nearestPlanet(state, x, y, 90);
  if (planet) {
    const d = dist(state.ship.x, state.ship.y, planet.x, planet.y);
    const a = Math.atan2(state.ship.y - planet.y, state.ship.x - planet.x);
    const orbit = planet.r + 30;
    state.target = { x: planet.x + Math.cos(a) * orbit, y: planet.y + Math.sin(a) * orbit, planet };
    state.hint = `Flying to ${planet.name} — ${planet.kind.toLowerCase()}`;
    state.hintT = 2.5;
    return { event: null };
  }
  if (dist(x, y, DERELICT.x, DERELICT.y) < 70) {
    state.target = { x: DERELICT.x, y: DERELICT.y - 34, derelict: state.derelict };
    state.hint = 'Flying to the Hollow Ark';
    state.hintT = 2.5;
    return { event: null };
  }
  if (dist(x, y, STATION.x, STATION.y) < 70) {
    state.target = { x: STATION.x + 52, y: STATION.y, station: true };
    state.hint = 'Flying home to Harborlight Station';
    state.hintT = 2.5;
    return { event: null };
  }
  state.target = { x: Math.max(20, Math.min(W - 20, x)), y: Math.max(20, Math.min(H - 20, y)) };
  return { event: null };
}

function finishSurvey(state, target) {
  const body = target.planet ?? target.derelict;
  body.done = true;
  state.crystals += body.yield;
  if (target.planet) {
    state.surveyed = surveyedCount(state);
    addLog(state, `${body.name} charted — ${body.resource} +${body.yield} (${body.blurb}).`);
    if (state.surveyed === PLANETS.length) {
      addLog(state, 'All six worlds charted. Return to Harborlight Station to complete the survey.');
    }
  } else {
    addLog(state, `The Hollow Ark searched — ${body.resource} +${body.yield} (${body.blurb}).`);
  }
  return { event: EVENT_SURVEYED, body };
}

function dock(state) {
  state.docked = true;
  state.target = null;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.fuel = 100;
  addLog(state, 'Docked at Harborlight Station — tanks refilled to 100%.');
  if (state.surveyed === PLANETS.length) {
    state.won = { time: state.time, fuel: state.fuel, crystals: state.crystals };
    state.screen = SCREEN_WON;
    return { event: EVENT_WON };
  }
  return { event: EVENT_DOCKED };
}

export function update(state, dt, keys) {
  if (state.screen !== SCREEN_PLAY) return { event: null };
  state.time += dt;
  if (state.hintT > 0) state.hintT -= dt;
  if (state.scrapeCooldown > 0) state.scrapeCooldown -= dt;
  const ship = state.ship;

  // Manual thrust cancels the autopilot and steers directly.
  const tx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
  const ty = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0);
  ship.thrusting = false;
  if (tx !== 0 || ty !== 0) {
    state.target = null;
    state.scanning = null;
    const len = Math.hypot(tx, ty);
    ship.vx += (tx / len) * THRUST_ACCEL * dt;
    ship.vy += (ty / len) * THRUST_ACCEL * dt;
    ship.thrusting = true;
    state.fuel = Math.max(0, state.fuel - FUEL_THRUST_PER_S * dt);
  } else if (state.target && !state.scanning) {
    const dx = state.target.x - ship.x;
    const dy = state.target.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) {
      if (state.target.station) return dock(state);
      ship.vx = 0;
      ship.vy = 0;
      const body = state.target.planet ?? state.target.derelict;
      if (body && !body.done) {
        state.scanning = { target: state.target, t: 0 };
      } else {
        state.target = null;
      }
    } else {
      const step = Math.min(SHIP_SPEED * dt, d);
      const nx = ship.x + (dx / d) * step;
      const ny = ship.y + (dy / d) * step;
      const moved = dist(ship.x, ship.y, nx, ny);
      ship.x = nx;
      ship.y = ny;
      ship.vx = (dx / d) * SHIP_SPEED;
      ship.vy = (dy / d) * SHIP_SPEED;
      ship.thrusting = true;
      state.fuel = Math.max(0, state.fuel - FUEL_PER_PX * moved);
    }
  } else if (!state.scanning) {
    // Coasting: gentle drag, drift to a stop.
    ship.vx *= Math.pow(SHIP_DRAG, dt * 10);
    ship.vy *= Math.pow(SHIP_DRAG, dt * 10);
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
  }

  // Keep the ship on the map.
  ship.x = Math.max(14, Math.min(W - 14, ship.x));
  ship.y = Math.max(14, Math.min(H - 14, ship.y));
  if (ship.vx !== 0 || ship.vy !== 0) ship.angle = Math.atan2(ship.vy, ship.vx);

  // A survey in progress.
  if (state.scanning) {
    state.scanning.t += dt;
    if (state.scanning.t >= SCAN_SECONDS) {
      const done = finishSurvey(state, state.scanning.target);
      state.scanning = null;
      state.target = null;
      return done;
    }
    return { event: null };
  }

  // Debris belt: a scrape costs fuel and knocks the ship aside.
  if (state.scrapeCooldown <= 0) {
    for (const a of state.backdrop.asteroids) {
      if (dist(ship.x, ship.y, a.x, a.y) < a.r + ASTEROID_HIT_R) {
        const ang = Math.atan2(ship.y - a.y, ship.x - a.x);
        ship.x += Math.cos(ang) * 22;
        ship.y += Math.sin(ang) * 22;
        ship.vx = Math.cos(ang) * 120;
        ship.vy = Math.sin(ang) * 120;
        state.fuel = Math.max(0, state.fuel - SCRAPE_FUEL);
        state.scrapeCooldown = SCRAPE_COOLDOWN;
        addLog(state, 'Hull scrape on belt debris — fuel −2.');
        return { event: EVENT_SCRAPE };
      }
    }
  }

  // Out of fuel, away from home: stranded.
  if (state.fuel <= 0 && !state.docked) {
    state.screen = SCREEN_STRANDED;
    addLog(state, 'Fuel exhausted. The Kestrel drifts, waiting for rescue.');
    return { event: EVENT_STRANDED };
  }
  return { event: null };
}

// Drift the debris slowly so the belt feels alive (visual only).
export function driftBackdrop(state, dt) {
  for (const a of state.backdrop.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < 140) a.x = 1100;
    if (a.x > 1120) a.x = 160;
    if (a.y < 80) a.y = 600;
    if (a.y > 620) a.y = 100;
  }
}
