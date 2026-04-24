'use client';

// Web Audio API sound engine — all sounds synthesized, no audio files.
// Master volume cap: ~22% (well within the 25% target).

let _ctx: AudioContext | null = null;
let _raceAmbient: { src: AudioBufferSourceNode; gain: GainNode } | null = null;

const MASTER = 0.22;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!_ctx) {
    _ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }
  return _ctx;
}

function resume(): AudioContext | null {
  const c = getCtx();
  if (!c) return null;
  if (c.state === 'suspended') c.resume();
  return c;
}

/** White-noise buffer source (loops if you set .loop = true before starting). */
function makeNoise(ctx: AudioContext, duration: number): AudioBufferSourceNode {
  const len = Math.ceil(ctx.sampleRate * Math.max(duration, 0.05));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  return src;
}

// ── Coin ──────────────────────────────────────────────────────────────────────

/**
 * AM-modulated metallic spin — the characteristic "brrrr" flutter of a
 * coin tumbling through air. The modulation rate starts fast (rapid spin)
 * and decelerates toward landing, exactly like a real coin.
 */
export function playCoinSpin(duration = 1900): void {
  const ctx = resume();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = duration / 1000;

  // Master envelope
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, now);
  env.gain.linearRampToValueAtTime(MASTER * 0.72, now + 0.07);
  env.gain.setValueAtTime(MASTER * 0.72, now + dur * 0.72);
  env.gain.linearRampToValueAtTime(0, now + dur);
  env.connect(ctx.destination);

  // Metallic carrier — coin resonant frequency
  const carrier = ctx.createOscillator();
  carrier.type = 'sine';
  carrier.frequency.value = 920;

  // AM gain — DC offset keeps it audible at all times
  const amGain = ctx.createGain();
  amGain.gain.value = 0.5;

  // LFO: spin rate starts at ~7 Hz (fast flip) → 1 Hz (nearly landing)
  // This is what creates the "wrrrrr-r-r…" flutter everyone recognises
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(7, now);
  lfo.frequency.linearRampToValueAtTime(1.5, now + dur * 0.78);
  lfo.frequency.linearRampToValueAtTime(0.4, now + dur);

  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.46; // depth (0 = no flutter, 0.5 = fully on/off)

  lfo.connect(lfoDepth);
  lfoDepth.connect(amGain.gain);
  carrier.connect(amGain);
  amGain.connect(env);
  carrier.start(now); carrier.stop(now + dur + 0.1);
  lfo.start(now);     lfo.stop(now + dur + 0.1);

  // Second harmonic adds metallic shimmer
  const h2 = ctx.createOscillator();
  h2.type = 'sine';
  h2.frequency.value = 920 * 2;
  const h2g = ctx.createGain();
  h2g.gain.value = 0.18;
  h2.connect(h2g); h2g.connect(env);
  h2.start(now); h2.stop(now + dur + 0.1);

  // Initial "flick" transient — coin leaving the thumb
  const flick = makeNoise(ctx, 0.05);
  const flickHp = ctx.createBiquadFilter();
  flickHp.type = 'highpass';
  flickHp.frequency.value = 3800;
  const flickGain = ctx.createGain();
  flickGain.gain.setValueAtTime(MASTER * 0.55, now);
  flickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
  flick.connect(flickHp); flickHp.connect(flickGain);
  flickGain.connect(ctx.destination);
  flick.start(now); flick.stop(now + 0.06);
}

/**
 * Bright metallic "PING" when the coin lands and rings on the surface.
 */
export function playCoinLand(): void {
  const ctx = resume();
  if (!ctx) return;
  const now = ctx.currentTime;

  const out = ctx.createGain();
  out.gain.value = MASTER * 0.78;
  out.connect(ctx.destination);

  // Coin ringing partials — slightly inharmonic like a real coin
  [
    { freq: 1080, amp: 1.0,  decay: 0.5  },
    { freq: 2200, amp: 0.55, decay: 0.28 },
    { freq: 3350, amp: 0.25, decay: 0.16 },
  ].forEach(({ freq, amp, decay }) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.02, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.95, now + decay);
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + decay);
    osc.connect(g); g.connect(out);
    osc.start(now); osc.stop(now + decay + 0.05);
  });

  // Sharp impact click (coin hitting surface)
  const imp = makeNoise(ctx, 0.03);
  const impBp = ctx.createBiquadFilter();
  impBp.type = 'bandpass';
  impBp.frequency.value = 2800;
  impBp.Q.value = 2.5;
  const impGain = ctx.createGain();
  impGain.gain.setValueAtTime(MASTER * 0.65, now);
  impGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
  imp.connect(impBp); impBp.connect(impGain);
  impGain.connect(ctx.destination);
  imp.start(now); imp.stop(now + 0.04);
}

// ── Dice ──────────────────────────────────────────────────────────────────────

/**
 * A single sharp plastic/wood dice clack.
 * vol is the final output level — do NOT multiply by MASTER again here.
 */
function scheduleImpactClick(ctx: AudioContext, when: number, vol: number): void {
  const n = makeNoise(ctx, 0.025);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 2200 + Math.random() * 1800; // bright, plastic: 2200–4000 Hz
  f.Q.value = 6 + Math.random() * 4;               // sharp resonance = snappy "clack"
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.022); // very fast decay
  n.connect(f); f.connect(g);
  g.connect(ctx.destination);
  n.start(when); n.stop(when + 0.028);
}

/** Sharp plastic clacking — matches the 1.1 s tumble phase. */
export function playDiceRoll(): void {
  const ctx = resume();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 1.1;

  const clicks = 14 + Math.floor(Math.random() * 6);
  for (let i = 0; i < clicks; i++) {
    const progress = Math.pow(i / clicks, 0.55); // denser at start
    const jitter   = Math.random() * 0.03;
    // vol is the final level — no second MASTER multiply needed
    const vol = MASTER * (0.5 + Math.random() * 0.35);
    scheduleImpactClick(ctx, now + progress * dur * 0.9 + jitter, vol);
  }

  // Rolling rumble on the table surface
  const rumble = makeNoise(ctx, dur + 0.1);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 700;
  bp.Q.value = 0.9;
  const rg = ctx.createGain();
  rg.gain.setValueAtTime(0, now);
  rg.gain.linearRampToValueAtTime(MASTER * 0.22, now + 0.08);
  rg.gain.setValueAtTime(MASTER * 0.22, now + dur * 0.65);
  rg.gain.linearRampToValueAtTime(0, now + dur);
  rumble.connect(bp); bp.connect(rg);
  rg.connect(ctx.destination);
  rumble.start(now); rumble.stop(now + dur + 0.1);
}

/** Three diminishing clacks as the dice land and stop. */
export function playDiceSettle(): void {
  const ctx = resume();
  if (!ctx) return;
  const now = ctx.currentTime;

  scheduleImpactClick(ctx, now,        MASTER * 0.65);
  scheduleImpactClick(ctx, now + 0.06, MASTER * 0.38);
  scheduleImpactClick(ctx, now + 0.11, MASTER * 0.18);
}

// ── Spin Wheel ────────────────────────────────────────────────────────────────

/**
 * Whooshing spin + segment ticks that decelerate to match the
 * easeOut(1-(1-t)^4) curve used by the wheel canvas animation.
 */
export function playWheelSpin(duration = 5000, numSegments = 5): void {
  const ctx = resume();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = duration / 1000;

  // Swoosh noise: bright at start, dims as it slows
  const swoosh = makeNoise(ctx, dur + 0.2);
  const swBpf = ctx.createBiquadFilter();
  swBpf.type = 'bandpass';
  swBpf.frequency.setValueAtTime(2200, now);
  swBpf.frequency.linearRampToValueAtTime(700, now + dur);
  swBpf.Q.value = 1.2;
  const swg = ctx.createGain();
  swg.gain.setValueAtTime(0, now);
  swg.gain.linearRampToValueAtTime(MASTER * 0.22, now + 0.25);
  swg.gain.setValueAtTime(MASTER * 0.22, now + dur * 0.55);
  swg.gain.linearRampToValueAtTime(0, now + dur);
  swoosh.connect(swBpf);
  swBpf.connect(swg);
  swg.connect(ctx.destination);
  swoosh.start(now);
  swoosh.stop(now + dur + 0.2);

  // Ticks: scheduled where the wheel crosses a segment boundary.
  // Wheel rotates totalDeg degrees with easeOut(1-(1-t)^4).
  // Boundary at k*segDeg → t = 1 - (1 - k*segDeg/totalDeg)^0.25
  const totalDeg = 360 * 7; // conservative (actual varies)
  const segDeg   = 360 / numSegments;
  const maxTicks = Math.floor(totalDeg / segDeg);

  for (let k = 1; k <= maxTicks; k++) {
    const progress = (k * segDeg) / totalDeg;
    if (progress >= 1) break;
    const t       = 1 - Math.pow(1 - progress, 0.25);
    const tickAt  = now + t * dur;
    const vol     = Math.max(0.04, 0.28 * (1 - progress * 0.5));
    const freq    = 1300 - progress * 500;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(vol * MASTER, tickAt);
    tg.gain.exponentialRampToValueAtTime(0.001, tickAt + 0.022);
    osc.connect(tg);
    tg.connect(ctx.destination);
    osc.start(tickAt);
    osc.stop(tickAt + 0.028);
  }
}

// ── Duck Race ─────────────────────────────────────────────────────────────────

/**
 * Countdown beep. Pass 3/2/1 for the numbers; 0 for the "GO!" chord.
 */
export function playCountdownBeep(n: number): void {
  const ctx = resume();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (n === 0) {
    // "GO!" — quick ascending major chord
    [440, 550, 660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      const t = now + i * 0.065;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(MASTER * 0.45, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  } else {
    // 3 = low, 2 = mid, 1 = high
    const freqs: Record<number, number> = { 3: 300, 2: 420, 1: 540 };
    const freq = freqs[n] ?? 420;
    const osc  = ctx.createOscillator();
    osc.type   = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(MASTER * 0.42, now + 0.018);
    g.gain.setValueAtTime(MASTER * 0.42, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }
}

/** Water-ambience loop that plays throughout the race. */
export function startRaceAmbient(): void {
  const ctx = resume();
  if (!ctx || _raceAmbient) return;

  const src = makeNoise(ctx, 2);
  src.loop = true;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 750;
  bp.Q.value = 0.7;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(MASTER * 0.16, ctx.currentTime + 1.0);

  src.connect(bp);
  bp.connect(gain);
  gain.connect(ctx.destination);
  src.start(ctx.currentTime);

  _raceAmbient = { src, gain };
}

/** Fade out and stop the race ambient. */
export function stopRaceAmbient(): void {
  if (!_raceAmbient || !_ctx) return;
  const { src, gain } = _raceAmbient;
  const now = _ctx.currentTime;
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + 0.6);
  src.stop(now + 0.65);
  _raceAmbient = null;
}

/** Sound when a duck crosses the finish line. */
export function playDuckFinish(place: number): void {
  const ctx = resume();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (place === 1) {
    // Winner fanfare: C E G C ascending
    [523, 659, 784, 1047].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      const t = now + i * 0.09;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(MASTER * 0.38, t + 0.03);
      g.gain.setValueAtTime(MASTER * 0.38, t + 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  } else {
    const freq = place === 2 ? 440 : place === 3 ? 370 : 280;
    const vol  = place <= 3 ? MASTER * 0.28 : MASTER * 0.12;
    const osc  = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }
}

// ── Card Draw ─────────────────────────────────────────────────────────────────

/** Paper-shuffle sound — multiple quick swipes. */
export function playCardShuffle(): void {
  const ctx = resume();
  if (!ctx) return;
  const now = ctx.currentTime;

  for (let i = 0; i < 5; i++) {
    const t = now + i * 0.072 + Math.random() * 0.018;
    const n = makeNoise(ctx, 0.07);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800 + Math.random() * 1200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(MASTER * 0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    n.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    n.start(t);
    n.stop(t + 0.08);
  }
}

/** Card-flip whoosh synced to the 550 ms CSS rotateY transition. */
export function playCardFlip(): void {
  const ctx = resume();
  if (!ctx) return;
  const now = ctx.currentTime;

  const n = makeNoise(ctx, 0.14);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(3200, now);
  bp.frequency.linearRampToValueAtTime(1400, now + 0.12);
  bp.Q.value = 1.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(MASTER * 0.28, now + 0.028);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  n.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  n.start(now);
  n.stop(now + 0.14);
}

// ── Homepage menu chime ───────────────────────────────────────────────────────

/**
 * Cute two-note ascending chime — plays when clicking a game card.
 * Think Nintendo menu-select / item-pickup energy.
 */
export function playMenuSelect(): void {
  const ctx = resume();
  if (!ctx) return;
  const now = ctx.currentTime;

  [880, 1320].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    const t = now + i * 0.075;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(MASTER * 0.32, t + 0.008);
    g.gain.setValueAtTime(MASTER * 0.32, t + 0.045);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.15);
  });
}

// ── Winner Modal ──────────────────────────────────────────────────────────────

/** Cheerful C-major ascending arpeggio when the winner modal opens. */
export function playWinnerFanfare(): void {
  const ctx = resume();
  if (!ctx) return;
  const now = ctx.currentTime;

  [523, 659, 784, 1047].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    const t = now + i * 0.115;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(MASTER * 0.32, t + 0.035);
    g.gain.setValueAtTime(MASTER * 0.32, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.42);
  });
}
