// Starlight Survey: everything the eye sees, painted in 2D on one canvas.
// The star map, the worlds, the ship, the HUD (fuel, crystals, surveyed count),
// the survey log, and the title / win / stranded screens.
import { H, PALETTE, PLANETS, SCAN_SECONDS, STATION, W } from './config.js';
import { SCREEN_PLAY, SCREEN_STRANDED, SCREEN_TITLE, SCREEN_WON } from './world.js';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  // Map a page point to the game's 1280x720 field, as the input code does.
  function toField(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const s = Math.min(r.width / W, r.height / H);
    return {
      x: (clientX - r.left - (r.width - W * s) / 2) / s,
      y: (clientY - r.top - (r.height - H * s) / 2) / s,
    };
  }

  function drawBackground(state, now) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, PALETTE.spaceTop);
    g.addColorStop(1, PALETTE.spaceBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Nebulae: three soft coloured washes.
    for (const [x, y, r, c] of [[240, 180, 260, PALETTE.nebulaA], [980, 520, 300, PALETTE.nebulaB], [880, 120, 220, PALETTE.nebulaC]]) {
      const ng = ctx.createRadialGradient(x, y, 0, x, y, r);
      ng.addColorStop(0, c);
      ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const s of state.backdrop.stars) {
      const a = 0.45 + 0.55 * Math.abs(Math.sin(now / 900 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.warm ? '#ffe9c4' : '#cfe0ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPlanet(p, now) {
    // Atmosphere glow.
    const glow = ctx.createRadialGradient(p.x, p.y, p.r * 0.7, p.x, p.y, p.r * 1.5);
    glow.addColorStop(0, p.light + '44');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - p.r * 1.6, p.y - p.r * 1.6, p.r * 3.2, p.r * 3.2);
    // Body with a light-side shade.
    const g = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.2, p.x, p.y, p.r);
    g.addColorStop(0, p.light);
    g.addColorStop(0.55, p.base);
    g.addColorStop(1, p.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.fill();
    // Surface marks: bands and craters, placed by a cheap hash of the planet id.
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.clip();
    let h = 0;
    for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    ctx.fillStyle = p.dark;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 3; i++) {
      const yy = p.y - p.r * 0.5 + i * p.r * 0.5 + ((h >> (i * 4)) % 9);
      ctx.beginPath();
      ctx.ellipse(p.x, yy, p.r * 0.95, p.r * 0.16, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = p.light;
    for (let i = 0; i < 4; i++) {
      const cx = p.x - p.r * 0.6 + ((h >> (i * 5 + 2)) % 100) / 100 * p.r * 1.2;
      const cy = p.y - p.r * 0.6 + ((h >> (i * 3 + 7)) % 100) / 100 * p.r * 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 3 + ((h >> i) % 4), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    // Orbit ring; gold when charted, faint while waiting.
    ctx.strokeStyle = p.done ? PALETTE.gold : 'rgba(220, 232, 255, 0.25)';
    ctx.lineWidth = p.done ? 2 : 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 12, 0, TAU);
    ctx.stroke();
    // Label.
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name, p.x, p.y - p.r - 22);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(p.done ? `✓ charted · ${p.resource} +${p.yield}` : `${p.kind} — ${p.resource}`, p.x, p.y + p.r + 22);
    void now;
  }

  function drawStation(state, now) {
    const { x, y } = STATION;
    const pulse = 0.6 + 0.4 * Math.sin(now / 500);
    ctx.strokeStyle = `rgba(255, 210, 122, ${0.35 + 0.3 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, TAU);
    ctx.stroke();
    // A small ring station: hub, spokes, docking arms.
    ctx.fillStyle = '#c8d6f2';
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#5a6b8f';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#9fb2d8';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + now / 9000;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
      ctx.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26);
      ctx.stroke();
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 28, y + Math.sin(a) * 28, 3, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(STATION.name, x, y - 40);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(state.surveyed === PLANETS.length ? 'Return here to finish the chart' : 'Dock here to refuel', x, y + 48);
  }

  function drawDerelict(state) {
    const d = state.derelict;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(-0.5);
    ctx.fillStyle = d.done ? '#6b7a94' : '#8b98b3';
    ctx.fillRect(-26, -7, 52, 14);
    ctx.fillStyle = '#4a566e';
    ctx.fillRect(-32, -4, 10, 8);
    ctx.fillRect(22, -4, 10, 8);
    ctx.fillStyle = d.done ? '#556' : '#ffd27a';
    ctx.beginPath();
    ctx.arc(8, 0, 3, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d.name, d.x, d.y - 26);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(d.done ? `✓ searched · Salvage +${d.yield}` : 'Derelict — worth a look', d.x, d.y + 30);
  }

  function drawAsteroids(state) {
    ctx.fillStyle = '#7c8698';
    ctx.strokeStyle = '#aab4c6';
    ctx.lineWidth = 1;
    for (const a of state.backdrop.asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      ctx.beginPath();
      ctx.moveTo(-a.r, -a.r * 0.4);
      ctx.lineTo(-a.r * 0.3, -a.r);
      ctx.lineTo(a.r * 0.8, -a.r * 0.5);
      ctx.lineTo(a.r, a.r * 0.4);
      ctx.lineTo(a.r * 0.2, a.r);
      ctx.lineTo(-a.r * 0.7, a.r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawShip(state) {
    const s = state.ship;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    // Engine flame while thrusting.
    if (s.thrusting) {
      ctx.fillStyle = '#ffb35c';
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-24 - Math.random() * 6, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fill();
    }
    // The Kestrel: a dart hull with swept wings, drawn in code.
    ctx.fillStyle = '#e8eefc';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -9);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-2, -4);
    ctx.lineTo(-2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7fd4ff';
    ctx.beginPath();
    ctx.arc(5, 0, 3, 0, TAU);
    ctx.fill();
    ctx.restore();
    // Route line to the autopilot destination.
    if (state.target && state.screen === SCREEN_PLAY) {
      ctx.strokeStyle = PALETTE.route;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(state.target.x, state.target.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(state.target.x, state.target.y, 7, 0, TAU);
      ctx.stroke();
    }
    // Scan progress ring.
    if (state.scanning) {
      const body = state.scanning.target.planet ?? state.scanning.target.derelict;
      const frac = Math.min(1, state.scanning.t / SCAN_SECONDS);
      ctx.strokeStyle = 'rgba(220,232,255,0.3)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(body.x, body.y, body.r + 22, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(body.x, body.y, body.r + 22, -Math.PI / 2, -Math.PI / 2 + frac * TAU);
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Scanning ${body.name}… ${Math.round(frac * 100)}%`, body.x, body.y - body.r - 52);
    }
  }

  function bar(x, y, w, h, frac, colour) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
    ctx.strokeStyle = 'rgba(220,232,255,0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  }

  function drawHud(state) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, W, 46);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(0, 46.5);
    ctx.lineTo(W, 46.5);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText('✦ STARLIGHT SURVEY', 16, 24);
    // Fuel gauge.
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('FUEL', 250, 24);
    bar(292, 15, 150, 16, state.fuel / 100, state.fuel < 25 ? PALETTE.fuelLow : PALETTE.fuel);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`${Math.round(state.fuel)}%`, 450, 24);
    // Resource figure.
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('RESOURCES', 500, 24);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(`◆ ${state.crystals}`, 585, 24);
    // Surveyed count.
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('CHARTED', 690, 24);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(`${state.surveyed} / ${PLANETS.length} worlds`, 755, 24);
    // Mission clock.
    const m = Math.floor(state.time / 60);
    const s = Math.floor(state.time % 60);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`MISSION ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`, W - 16, 24);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Survey log, bottom-left.
    const lx = 16, ly = H - 178, lw = 400, lh = 162;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(lx, ly, lw, lh);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(lx + 0.5, ly + 0.5, lw, lh);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('SURVEY LOG', lx + 12, ly + 20);
    ctx.font = '12.5px system-ui, sans-serif';
    const entries = state.log.slice(-6);
    entries.forEach((e, i) => {
      ctx.fillStyle = PALETTE.dim;
      ctx.fillText(e.t, lx + 12, ly + 44 + i * 20);
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(e.text, lx + 58, ly + 44 + i * 20, lw - 70);
    });
    if (entries.length === 0) {
      ctx.fillStyle = PALETTE.dim;
      ctx.fillText('Nothing found yet — click a world to fly there.', lx + 12, ly + 44);
    }

    // Hint line, bottom centre.
    const hint = state.hintT > 0 ? state.hint : 'Click a world to fly and survey it · Click Harborlight to dock and refuel · WASD steers by hand · M mutes';
    ctx.fillStyle = 'rgba(8,14,34,0.7)';
    const hw = ctx.measureText(hint).width + 24;
    ctx.fillRect((W - hw) / 2, H - 30, hw, 22);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hint, W / 2, H - 14);
    ctx.textAlign = 'left';
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '700 52px system-ui, sans-serif';
    ctx.fillText(title, W / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '18px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, W / 2, 300 + i * 30));
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Click anywhere to continue', W / 2, 300 + lines.length * 30 + 26);
    ctx.textAlign = 'left';
  }

  function draw(state, now) {
    drawBackground(state, now);
    drawAsteroids(state);
    for (const p of state.planets) drawPlanet(p, now);
    drawDerelict(state);
    drawStation(state, now);
    if (state.screen !== SCREEN_TITLE) drawShip(state);
    if (state.screen === SCREEN_PLAY || state.screen === SCREEN_WON || state.screen === SCREEN_STRANDED) drawHud(state);
    if (state.screen === SCREEN_TITLE) {
      overlay('STARLIGHT SURVEY', [
        'Pilot the survey ship Kestrel across the Veridia Reach.',
        'Chart all six worlds, gather their resources, watch your fuel,',
        'and bring the chart home to Harborlight Station.',
      ], PALETTE.gold);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.dim;
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText('Click a world to fly there · WASD steers by hand · Dock at Harborlight to refuel', W / 2, 452);
      ctx.textAlign = 'left';
    } else if (state.screen === SCREEN_WON) {
      const w = state.won;
      const m = Math.floor(w.time / 60);
      const s = Math.floor(w.time % 60);
      overlay('CHART COMPLETE ✦', [
        `All six worlds of the Veridia Reach, charted in ${m}:${String(s).padStart(2, '0')}.`,
        `Resources gathered: ◆ ${w.crystals}   ·   Fuel remaining: ${Math.round(w.fuel)}%`,
        'The Kestrel is home. The Reach is yours.',
      ], PALETTE.gold);
    } else if (state.screen === SCREEN_STRANDED) {
      overlay('OUT OF FUEL', [
        'The Kestrel drifts among the stars, tanks dry.',
        'A rescue tug will find you — but the chart stays unfinished.',
        'Click to try the run again.',
      ], PALETTE.fuelLow);
    }
  }

  return { draw, toField };
}
