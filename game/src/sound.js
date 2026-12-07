// Every sound is synthesised with WebAudio: no audio files, no network.
// A soft blip for a survey, a chime for a discovery, a low clunk for docking,
// a scrape of noise for the debris belt, and a small arpeggio for the win.
export function createSound() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 1, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol = 0.5) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const g = ac.createGain();
    g.gain.value = vol;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();
  }

  return {
    setMuted(v) { muted = v; },
    isMuted() { return muted; },
    click() { tone(660, 0.06, 'triangle', 0.5); },
    survey() { tone(520, 0.12, 'sine', 0.7); tone(780, 0.14, 'sine', 0.6, 0.1); },
    discovered() { tone(523, 0.14, 'triangle', 0.8); tone(659, 0.14, 'triangle', 0.8, 0.11); tone(784, 0.22, 'triangle', 0.8, 0.22); },
    dock() { tone(180, 0.18, 'sine', 0.9); tone(120, 0.22, 'sine', 0.7, 0.08); },
    scrape() { noise(0.18, 0.6); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.8, i * 0.14)); },
    stranded() { tone(220, 0.5, 'sawtooth', 0.4, 0, 110); },
  };
}
