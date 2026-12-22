/**
 * มองตาก็รู้ว่าใคร — Interactive Motion Graphic Presentation (Remotion Style)
 *
 * วิธีเพิ่มผู้เล่นหรือใส่ชื่อเฉลยเพิ่มเติม:
 * แก้ไข array ROUNDS ด้านล่างได้ทันที (ใส่ชื่อใน field `name` หากต้องการแสดงข้อความเพิ่มเติม)
 */
const ROUNDS = [
  {
    id: 1,
    eyesImage: './assets/eyes/eyes-1.jpg',
    revealImage: './assets/full/person-1.jpg',
    name: '',
    hint: 'สังเกตแววตาและรูปคิ้วให้ดี...'
  },
  {
    id: 2,
    eyesImage: './assets/eyes/eyes-2.jpg',
    revealImage: './assets/full/person-2.jpg',
    name: '',
    hint: 'ดวงตาคู่ที่สอง คุ้นหน้ากันไหมครับ?'
  },
  {
    id: 3,
    eyesImage: './assets/eyes/eyes-3.jpg',
    revealImage: './assets/full/person-3.jpg',
    name: '',
    hint: 'มองตากันชัดๆ คนนี้คือใครเอ่ย?'
  },
  {
    id: 4,
    eyesImage: './assets/eyes/eyes-4.jpg',
    revealImage: './assets/full/person-4.jpg',
    name: '',
    hint: 'ข้อสุดท้ายแล้ว! จำแววตานี้ได้ไหม?'
  }
];

/* ===== Remotion-style Spring Physics Helper ===== */
function computeSpring(tSec, { stiffness = 180, damping = 18, mass = 1 } = {}) {
  if (tSec <= 0) return 0;
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w0 * tSec) * (Math.cos(wd * tSec) + (zeta * w0 / wd) * Math.sin(wd * tSec));
  }
  return 1 - Math.exp(-w0 * tSec) * (1 + w0 * tSec);
}

function animateSpring(durationMs, config, onUpdate, onDone) {
  const start = performance.now();
  let rafId = null;
  let cancelled = false;

  function tick(now) {
    if (cancelled) return;
    const elapsedSec = (now - start) / 1000;
    const val = computeSpring(elapsedSec, config);
    onUpdate(val, elapsedSec);
    if (now - start < durationMs) {
      rafId = requestAnimationFrame(tick);
    } else {
      onUpdate(1, durationMs / 1000);
      if (onDone) onDone();
    }
  }
  rafId = requestAnimationFrame(tick);
  return () => {
    cancelled = true;
    if (rafId) cancelAnimationFrame(rafId);
  };
}

/* ===== Synthesized Studio Audio & Thrilling Game-Show Suspense BGM Engine ===== */
class StudioAudio {
  constructor() {
    this.sfxEnabled = true;
    this.bgmEnabled = true;
    this.bgmVolume = 0.72; // 0.15..1.0 slider (maps to punchy yet clean room gain)
    this.ctx = null;
    this.bgmBus = null;
    this.bgmFilter = null;
    this.noiseBuffer = null;
    this.bgmRunning = false;
    this.bgmWantsPlay = false;
    this.bgmUrgent = false;
    this.bgmStep = 0;
    this.nextNoteTime = 0;
    this.schedulerId = null;
    this.onBgmStateChange = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.setupBgmBus();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setupBgmBus() {
    const ctx = this.ctx;
    this.bgmFilter = ctx.createBiquadFilter();
    this.bgmFilter.type = 'lowpass';
    this.bgmFilter.frequency.value = 2400;
    this.bgmFilter.Q.value = 1.6;

    this.bgmBus = ctx.createGain();
    this.bgmBus.gain.value = 0.0001;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 12;
    comp.ratio.value = 4.5;
    comp.attack.value = 0.005;
    comp.release.value = 0.15;

    this.bgmFilter.connect(this.bgmBus);
    this.bgmBus.connect(comp);
    comp.connect(ctx.destination);

    // Pre-generate crisp noise buffer for clock-tick / snare / cinematic shimmer
    const len = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18));
    }
    this.noiseBuffer = buf;
  }

  targetGain() {
    const base = 0.56 * this.bgmVolume; // ~0.40 at default 72%, up to 0.56 at 100%
    return this.bgmUrgent ? Math.min(0.68, base * 1.18) : base;
  }

  setBgmVolume(norm) {
    this.bgmVolume = Math.max(0.1, Math.min(1, norm));
    if (this.ctx && this.bgmBus && this.bgmRunning) {
      const now = this.ctx.currentTime;
      this.bgmBus.gain.cancelScheduledValues(now);
      this.bgmBus.gain.setTargetAtTime(this.targetGain(), now, 0.08);
    }
  }

  setBgmUrgent(urgent) {
    this.bgmUrgent = urgent;
    if (this.ctx && this.bgmFilter && this.bgmBus) {
      const now = this.ctx.currentTime;
      this.bgmFilter.frequency.cancelScheduledValues(now);
      this.bgmFilter.frequency.setTargetAtTime(urgent ? 4400 : 2400, now, 0.2);
      if (this.bgmRunning) {
        this.bgmBus.gain.cancelScheduledValues(now);
        this.bgmBus.gain.setTargetAtTime(this.targetGain(), now, 0.18);
      }
    }
  }

  startSuspenseBgm() {
    this.bgmWantsPlay = true;
    if (!this.bgmEnabled) {
      this.stopSuspenseBgm({ keepIntent: true });
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.bgmRunning) {
      this.bgmRunning = true;
      this.bgmStep = 0;
      this.nextNoteTime = ctx.currentTime + 0.05;
      this.schedulerId = setInterval(() => this.scheduleBgmWindow(), 38);
    }

    const now = ctx.currentTime;
    this.bgmBus.gain.cancelScheduledValues(now);
    this.bgmBus.gain.setTargetAtTime(this.targetGain(), now, 0.28);
    this.setBgmUrgent(false);
    if (this.onBgmStateChange) this.onBgmStateChange(true);
  }

  stopSuspenseBgm({ keepIntent = false } = {}) {
    if (!keepIntent) this.bgmWantsPlay = false;
    if (this.schedulerId) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.ctx && this.bgmBus) {
      const now = this.ctx.currentTime;
      this.bgmBus.gain.cancelScheduledValues(now);
      this.bgmBus.gain.setTargetAtTime(0.0001, now, 0.12);
    }
    this.bgmRunning = false;
    this.bgmUrgent = false;
    if (this.onBgmStateChange) this.onBgmStateChange(false);
  }

  unlockIfNeeded() {
    if (!this.bgmWantsPlay || !this.bgmEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'running') {
      if (!this.bgmRunning) this.startSuspenseBgm();
    } else {
      ctx.resume().then(() => {
        if (this.bgmWantsPlay && this.bgmEnabled && !this.bgmRunning) {
          this.startSuspenseBgm();
        }
      }).catch(() => {});
    }
  }

  scheduleBgmWindow() {
    if (!this.ctx || !this.bgmRunning || this.ctx.state !== 'running') return;
    const stepDur = (60 / 122) / 4; // 122 BPM taut thriller pulse (~0.123s per 16th)
    const lookAhead = 0.14;
    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      this.triggerBgmStep(this.bgmStep, this.nextNoteTime, stepDur);
      this.nextNoteTime += stepDur;
      this.bgmStep = (this.bgmStep + 1) % 64; // 4-bar dramatic cycle
    }
  }

  triggerBgmStep(step, time, stepDur) {
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;

    // Dramatic C Harmonic Minor Thriller Progression:
    // Bar 0: Cm | Bar 1: AbMaj7 (dark drop) | Bar 2: Fm (tension) | Bar 3: G7b9 (razor-edge cliffhanger!)
    const bassRoots = [65.41, 51.91, 43.65, 49.0]; // C2, Ab1, F1, G1
    const bassOctave = [130.81, 103.83, 87.31, 98.0];
    const stringChords = [
      [130.81, 196.0, 233.08, 311.13], // Cm7
      [103.83, 155.56, 207.65, 261.63], // AbMaj7
      [174.61, 207.65, 261.63, 311.13], // Fm7
      [146.83, 196.0, 246.94, 293.66]  // G7 (leading tone B3!)
    ];
    // Tense staccato thriller motif (minor-2nd & harmonic-minor intervals)
    const motifNotes = [
      [523.25, 0, 622.25, 0, 587.33, 0, 493.88, 0], // C5 - Eb5 - D5 - B4
      [523.25, 0, 415.30, 0, 392.00, 0, 415.30, 0], // C5 - Ab4 - G4 - Ab4
      [523.25, 0, 622.25, 0, 698.46, 0, 622.25, 0], // C5 - Eb5 - F5 - Eb5
      [587.33, 493.88, 523.25, 493.88, 587.33, 622.25, 698.46, 783.99] // Rising cliffhanger!
    ];

    // 1. Dark Cinematic Thriller Strings Swell (per bar)
    if (beatStep === 0) {
      const chord = stringChords[bar];
      const padLen = stepDur * 16.4;
      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, time);
        osc.detune.setValueAtTime((idx - 1.5) * 6.5, time);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(bar === 3 ? 720 : 560, time);
        lp.frequency.linearRampToValueAtTime(bar === 3 ? 1650 : 980, time + padLen);
        g.gain.setValueAtTime(0.0001, time);
        g.gain.linearRampToValueAtTime(0.052, time + 0.35);
        g.gain.setValueAtTime(bar === 3 ? 0.068 : 0.048, time + padLen - 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, time + padLen);
        osc.connect(lp).connect(g).connect(this.bgmFilter);
        osc.start(time);
        osc.stop(time + padLen + 0.05);
      });
    }

    // 2. Heartbeat Taiko / Deep Thriller Kick (lub-dub tension pulse!)
    const isStrongKick = beatStep === 0 || beatStep === 8;
    const isHeartbeatKick = beatStep === 3 || beatStep === 11 || (this.bgmUrgent && (beatStep === 6 || beatStep === 14));
    if (isStrongKick || isHeartbeatKick) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const startFreq = isStrongKick ? 128 : 98;
      osc.frequency.setValueAtTime(startFreq, time);
      osc.frequency.exponentialRampToValueAtTime(38, time + 0.13);
      const peak = isStrongKick ? 0.42 : 0.25;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(peak, time + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, time + 0.22);
      osc.connect(g).connect(this.bgmFilter);
      osc.start(time);
      osc.stop(time + 0.24);
    }

    // 3. Driving 16th-Note Dark Synth Bass Pulse (Hans Zimmer / Quiz Thriller Engine)
    const bassHit = beatStep % 2 === 0 || (this.bgmUrgent && beatStep % 2 === 1) || (bar === 3 && beatStep >= 12);
    if (bassHit) {
      const freq = (beatStep % 4 === 2) ? bassOctave[bar] : bassRoots[bar];
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      lp.type = 'lowpass';
      const cutoffPeak = (beatStep % 4 === 0 ? 920 : 540) * (this.bgmUrgent ? 1.35 : 1);
      lp.frequency.setValueAtTime(cutoffPeak, time);
      lp.frequency.exponentialRampToValueAtTime(160, time + stepDur * 1.4);
      lp.Q.value = 3.2;

      const vel = beatStep % 4 === 0 ? 0.22 : 0.14;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vel, time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, time + stepDur * 1.5);
      osc.connect(lp).connect(g).connect(this.bgmFilter);
      osc.start(time);
      osc.stop(time + stepDur * 1.65);
    }

    // 4. Sharp Metallic Stopwatch Clock-Tick (live quiz countdown suspense!)
    const isClock = beatStep % 2 === 0 || (this.bgmUrgent && beatStep % 2 === 1);
    if (isClock && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      // Alternating tick-tock pitch
      bp.frequency.value = beatStep % 4 === 0 ? 3900 : 2750;
      bp.Q.value = 5.5;
      const g = this.ctx.createGain();
      const vol = beatStep % 4 === 0 ? 0.16 : (this.bgmUrgent ? 0.11 : 0.085);
      g.gain.setValueAtTime(vol, time);
      g.gain.exponentialRampToValueAtTime(0.0008, time + 0.042);
      src.connect(bp).connect(g).connect(this.bgmFilter);
      src.start(time);
      src.stop(time + 0.055);
    }

    // 5. Sharp Mysterious Thriller Bell / Staccato Motif + Ghost Echo
    if (beatStep % 2 === 0) {
      const noteFreq = motifNotes[bar][beatStep / 2];
      if (noteFreq > 0) {
        const playStab = (t0, vel) => {
          const osc = this.ctx.createOscillator();
          const osc2 = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc2.type = 'sine';
          osc.frequency.setValueAtTime(noteFreq, t0);
          osc2.frequency.setValueAtTime(noteFreq * 2, t0);
          const g2 = this.ctx.createGain();
          g2.gain.value = 0.28;

          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(vel, t0 + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.24);
          osc.connect(g);
          osc2.connect(g2).connect(g);
          g.connect(this.bgmFilter);
          osc.start(t0);
          osc2.start(t0);
          osc.stop(t0 + 0.26);
          osc2.stop(t0 + 0.26);
        };
        const accent = bar === 3 ? 0.145 : 0.12;
        playStab(time, accent);
        playStab(time + stepDur * 3, accent * 0.34);
      }
    }
  }

  playWhoosh() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playTick(urgent = false) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(urgent ? 1046 : 740, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(urgent ? 0.13 : 0.075, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playBuzzer() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.001, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.3);
    });
  }

  playRevealChord() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Dramatic triumphant C Major 9 reveal fanfare!
    const notes = [261.63, 523.25, 659.25, 783.99, 1046.5, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      const t0 = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.11, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.85);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.88);
    });
  }
}

/* ===== Canvas Confetti Burst ===== */
class ConfettiBurst {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.running = false;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  fire() {
    const colors = ['#10d9a0', '#f5a623', '#ffb84d', '#38bdf8', '#f7f5f0', '#ff5a5f'];
    // Launch confetti from left & right celebratory cannons so the revealed face stays crystal clear
    const origins = [
      { x: window.innerWidth * 0.08, y: window.innerHeight * 0.72, baseAngle: -Math.PI * 0.33 },
      { x: window.innerWidth * 0.92, y: window.innerHeight * 0.72, baseAngle: -Math.PI * 0.67 }
    ];
    origins.forEach((origin) => {
      for (let i = 0; i < 36; i++) {
        const angle = origin.baseAngle + (Math.random() - 0.5) * 0.7;
        const speed = 7 + Math.random() * 8.5;
        this.particles.push({
          x: origin.x + (Math.random() - 0.5) * 24,
          y: origin.y + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: 7 + Math.random() * 5,
          h: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.25,
          color: colors[i % colors.length],
          life: 1,
          decay: 0.011 + Math.random() * 0.008
        });
      }
    });
    if (!this.running) {
      this.running = true;
      this.loop();
    }
  }

  loop() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16;
      p.vx *= 0.985;
      p.rot += p.vrot;
      p.life -= p.decay;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (this.particles.length > 0) {
      requestAnimationFrame(() => this.loop());
    } else {
      this.running = false;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }
}

/* ===== Build Slide Deck State ===== */
const slidesData = [
  { type: 'cover', title: 'หน้าปกเกม', shortLabel: 'INTRO' }
];
ROUNDS.forEach((r) => {
  slidesData.push({
    type: 'question',
    round: r,
    title: `ข้อที่ ${r.id} — มองตาแล้วทาย`,
    shortLabel: `Q${r.id}`
  });
  slidesData.push({
    type: 'reveal',
    round: r,
    title: `เฉลยข้อที่ ${r.id}`,
    shortLabel: `A${r.id}`
  });
});
slidesData.push({ type: 'finale', title: 'สรุปครบทุกข้อ', shortLabel: 'END' });

const audio = new StudioAudio();
const confetti = new ConfettiBurst(document.getElementById('confetti-canvas'));
const stageEl = document.getElementById('stage-viewport');
const backdropEl = document.getElementById('studio-backdrop');
const segmentsEl = document.getElementById('timeline-segments');
const sceneLabelEl = document.getElementById('scene-label');
const timecodeEl = document.getElementById('timecode-readout');
const prevBtn = document.getElementById('btn-prev');
const nextBtn = document.getElementById('btn-next');
const bgmBtn = document.getElementById('btn-bgm');
const bgmVolSlider = document.getElementById('bgm-volume');
const muteBtn = document.getElementById('btn-mute');
const gridBtn = document.getElementById('btn-grid');
const fsBtn = document.getElementById('btn-fullscreen');
const overviewModal = document.getElementById('overview-modal');
const overviewGrid = document.getElementById('overview-grid');
const closeOverviewBtn = document.getElementById('btn-close-overview');

let currentIndex = 0;
let activeAnimations = [];
let activeTimerInterval = null;
let frameCounter = 0;
let lastFrameTime = performance.now();

/* ===== Render All Slides DOM ===== */
function buildDeckDOM() {
  stageEl.innerHTML = '';
  segmentsEl.innerHTML = '';
  segmentsEl.style.gridTemplateColumns = `repeat(${slidesData.length}, 1fr)`;
  overviewGrid.innerHTML = '';

  slidesData.forEach((slide, idx) => {
    const el = document.createElement('section');
    el.className = `slide slide-${slide.type}`;
    el.dataset.index = idx;

    if (slide.type === 'cover') {
      el.innerHTML = `
        <div class="cover-card" data-spring="card">
          <div class="eye-emblem" aria-hidden="true">
            <svg viewBox="0 0 140 80" fill="none">
              <defs>
                <linearGradient id="eyeGrad" x1="0" y1="0" x2="140" y2="80" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#FFB84D"/>
                  <stop offset="100%" stop-color="#10D9A0"/>
                </linearGradient>
              </defs>
              <path d="M10 40 C30 10, 110 10, 130 40 C110 70, 30 70, 10 40 Z"
                stroke="url(#eyeGrad)" stroke-width="3.2" fill="rgba(245,166,35,0.08)"/>
              <g class="eye-pupil-group">
                <circle cx="70" cy="40" r="17" stroke="url(#eyeGrad)" stroke-width="2.6" fill="rgba(16,217,160,0.16)"/>
                <circle cx="70" cy="40" r="8" fill="#F7F5F0"/>
                <circle cx="74" cy="36" r="2.6" fill="#070A10"/>
              </g>
            </svg>
          </div>
          <div class="cover-eyebrow" data-spring="item">INTERACTIVE MOTION GRAPHIC GAME</div>
          <h1 class="cover-title">
            <span class="mask-line"><span class="mask-inner" data-spring="title">มองตาก็รู้ว่าใคร</span></span>
          </h1>
          <p class="cover-subtitle" data-spring="item">
            ทายให้ถูกจากภาพดวงตาทั้ง 2 ข้าง แล้วเปิดสไลด์เฉลยด้วยภาพต้นฉบับทีละข้อ
          </p>
          <div class="cover-chips" data-spring="item">
            <div class="info-chip"><strong>${ROUNDS.length}</strong> รอบการทาย</div>
            <div class="info-chip">กด <strong>Space / →</strong> เพื่อไปสไลด์ถัดไป</div>
            <div class="info-chip">กด <strong>T</strong> จับเวลา • <strong>F</strong> เต็มจอ</div>
          </div>
          <button class="cta-primary" data-action="next" data-spring="item">
            <span>เริ่มเกมเลย</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </button>
        </div>
      `;
    } else if (slide.type === 'question') {
      const r = slide.round;
      el.innerHTML = `
        <div class="question-layout">
          <div class="slide-header">
            <div class="round-badge question" data-spring="item">
              <span>ROUND 0${r.id} / 0${ROUNDS.length}</span>
              <span>•</span>
              <span>EYE CLUE</span>
            </div>
            <h2 class="slide-heading">
              <span class="mask-line"><span class="mask-inner" data-spring="title">ข้อที่ ${r.id} : <span class="highlight-amber">มองตาก็รู้ว่าใคร?</span></span></span>
            </h2>
          </div>

          <div class="eye-stage-frame is-zoomed" data-spring="eyeFrame">
            <div class="vf-corner vf-tl"></div>
            <div class="vf-corner vf-tr"></div>
            <div class="vf-corner vf-bl"></div>
            <div class="vf-corner vf-br"></div>
            <div class="vf-tag" data-vf-tag>CAM-0${r.id} • ZOOM FOCUS • 60FPS</div>
            <div class="bgm-live-badge" data-bgm-badge>
              <span class="eq-bars" aria-hidden="true"><span></span><span></span><span></span></span>
              <span>SUSPENSE BGM</span>
            </div>
            <div class="eye-viewport-inner">
              <div class="eye-shutter-top"></div>
              <div class="eye-shutter-bottom"></div>
              <div class="scan-beam"></div>
              <img class="eye-photo" src="${r.eyesImage}" alt="ภาพดวงตาข้อที่ ${r.id}" draggable="false" />
            </div>
          </div>

          <div class="question-actions" data-spring="item">
            <button class="action-btn is-on" data-action="zoom">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M8 11h6"/></svg>
              <span class="zoom-label">คืนมุมมองปกติ (Z)</span>
            </button>
            <button class="action-btn timer-btn" data-action="timer">
              <span class="timer-ring-wrap">
                <svg class="timer-ring" viewBox="0 0 28 28">
                  <circle class="track" cx="14" cy="14" r="11"></circle>
                  <circle class="progress" cx="14" cy="14" r="11" stroke-dasharray="69.115" stroke-dashoffset="0"></circle>
                </svg>
                <span class="timer-text">จับเวลา 10 วิ (T)</span>
              </span>
            </button>
            <button class="action-btn reveal-cta" data-action="next">
              <span>เปิดภาพเฉลย</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </button>
          </div>
        </div>
      `;
    } else if (slide.type === 'reveal') {
      const r = slide.round;
      const isLastRound = r.id === ROUNDS.length;
      el.innerHTML = `
        <div class="reveal-layout">
          <div class="reveal-photo-stage">
            <div class="reveal-photo-card" data-spring="revealCard">
              <div class="reveal-photo-inner">
                <img class="reveal-photo-img" src="${r.revealImage}" alt="ภาพเฉลยข้อที่ ${r.id}" draggable="false" />
                <div class="reveal-shine"></div>
              </div>
            </div>
          </div>
          <div class="reveal-side-panel">
            <div class="round-badge reveal" data-spring="item">
              <span>REVEAL 0${r.id} / 0${ROUNDS.length}</span>
              <span>•</span>
              <span>ภาพต้นฉบับ</span>
            </div>
            <h2 class="reveal-title">
              <span class="mask-line"><span class="mask-inner" data-spring="title">เฉลยข้อที่ ${r.id}!</span></span>
            </h2>
            ${r.name ? `<div class="reveal-name-tag" data-spring="item">${r.name}</div>` : ''}
            <p class="reveal-subtitle" data-spring="item">
              ทายถูกกันไหมครับ? เทียบแววตาจากภาพคำใบ้กับภาพต้นฉบับด้านซ้ายได้เลย
            </p>
            <div class="eye-compare-box" data-spring="item">
              <div class="eye-compare-label">
                <span>CLUE STRIP #0${r.id}</span>
                <span class="match-pill">✓ MATCHED</span>
              </div>
              <img src="${r.eyesImage}" alt="เทียบดวงตาข้อที่ ${r.id}" draggable="false" />
            </div>
            <div class="reveal-nav-row" data-spring="item">
              <button class="action-btn" data-action="prev">← ดูภาพดวงตาอีกครั้ง</button>
              <button class="action-btn reveal-cta" data-action="next">
                <span>${isLastRound ? 'สรุปครบทุกข้อ' : `ไปต่อข้อที่ ${r.id + 1}`}</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </button>
            </div>
          </div>
        </div>
      `;
    } else if (slide.type === 'finale') {
      const cardsHtml = ROUNDS.map((r) => `
        <div class="finale-card" data-jump-round="${r.id}" data-spring="gallery">
          <div class="finale-card-num">ข้อที่ ${r.id}</div>
          <div class="finale-portrait">
            <img src="${r.revealImage}" alt="เฉลยข้อที่ ${r.id}" draggable="false" />
          </div>
          <div class="finale-eye-strip">
            <img src="${r.eyesImage}" alt="ดวงตาข้อที่ ${r.id}" draggable="false" />
          </div>
        </div>
      `).join('');

      el.innerHTML = `
        <div class="finale-layout">
          <div class="slide-header">
            <div class="round-badge reveal" data-spring="item">GAME COMPLETE • ALL ${ROUNDS.length} REVEALED</div>
            <h2 class="slide-heading">
              <span class="mask-line"><span class="mask-inner" data-spring="title">จบเกม <span class="highlight-amber">"มองตาก็รู้ว่าใคร"</span></span></span>
            </h2>
          </div>
          <div class="finale-grid">${cardsHtml}</div>
          <div class="question-actions" data-spring="item">
            <button class="cta-primary" data-action="restart">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              <span>เล่นใหม่อีกครั้ง</span>
            </button>
          </div>
        </div>
      `;
    }

    stageEl.appendChild(el);

    // Timeline segment
    const seg = document.createElement('button');
    seg.className = `timeline-seg seg-${slide.type}`;
    seg.title = `${idx + 1}. ${slide.title}`;
    seg.setAttribute('aria-label', slide.title);
    seg.addEventListener('click', () => goToSlide(idx));
    segmentsEl.appendChild(seg);

    // Overview modal item
    const ov = document.createElement('button');
    ov.className = 'overview-item';
    ov.dataset.index = idx;
    let thumbHtml = `<span>${slide.shortLabel}</span>`;
    let thumbClass = 'overview-thumb';
    if (slide.type === 'question') {
      thumbHtml = `<img src="${slide.round.eyesImage}" alt="${slide.title}" />`;
    } else if (slide.type === 'reveal') {
      thumbClass += ' is-portrait';
      thumbHtml = `<img src="${slide.round.revealImage}" alt="${slide.title}" />`;
    }
    ov.innerHTML = `
      <div class="${thumbClass}">${thumbHtml}</div>
      <div class="overview-label">${idx + 1}. ${slide.title}</div>
      <div class="overview-sub">${slide.shortLabel}</div>
    `;
    ov.addEventListener('click', () => {
      toggleOverview(false);
      goToSlide(idx);
    });
    overviewGrid.appendChild(ov);
  });

  // Wire slide button interactions via delegation
  stageEl.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-action]');
    if (actionBtn) {
      const act = actionBtn.dataset.action;
      if (act === 'next') nextSlide();
      else if (act === 'prev') prevSlide();
      else if (act === 'restart') goToSlide(0);
      else if (act === 'zoom') toggleZoomCurrent();
      else if (act === 'timer') toggleTimerCurrent();
      return;
    }
    const jumpCard = e.target.closest('[data-jump-round]');
    if (jumpCard) {
      const roundId = Number(jumpCard.dataset.jumpRound);
      const qIndex = slidesData.findIndex((s) => s.type === 'question' && s.round.id === roundId);
      if (qIndex >= 0) goToSlide(qIndex);
    }
  });
}

/* ===== Spring Entrance Choreography per Slide ===== */
function cancelAnimations() {
  activeAnimations.forEach((stop) => stop());
  activeAnimations = [];
}

function clearActiveTimer() {
  if (activeTimerInterval) {
    clearInterval(activeTimerInterval);
    activeTimerInterval = null;
  }
  document.querySelectorAll('.timer-btn').forEach((btn) => {
    btn.classList.remove('is-on', 'timer-urgent');
    const txt = btn.querySelector('.timer-text');
    const prog = btn.querySelector('.progress');
    if (txt) txt.textContent = 'จับเวลา 10 วิ (T)';
    if (prog) prog.style.strokeDashoffset = '0';
  });
}

function playSlideChoreography(slideEl, slideMeta) {
  cancelAnimations();

  // Staggered titles
  const titles = slideEl.querySelectorAll('[data-spring="title"]');
  titles.forEach((node) => {
    node.style.transform = 'translateY(115%)';
    node.style.opacity = '0';
    activeAnimations.push(
      animateSpring(900, { stiffness: 170, damping: 18 }, (v) => {
        node.style.transform = `translateY(${(1 - v) * 115}%)`;
        node.style.opacity = Math.min(1, v * 1.4).toFixed(3);
      })
    );
  });

  // Cover card spring
  const card = slideEl.querySelector('[data-spring="card"]');
  if (card) {
    card.style.transform = 'scale(0.92) translateY(24px)';
    card.style.opacity = '0';
    activeAnimations.push(
      animateSpring(950, { stiffness: 150, damping: 16 }, (v) => {
        const s = 0.92 + 0.08 * v;
        const y = (1 - v) * 24;
        card.style.transform = `scale(${s.toFixed(4)}) translateY(${y.toFixed(2)}px)`;
        card.style.opacity = Math.min(1, v * 1.5).toFixed(3);
      })
    );
  }

  // Eye frame iris-shutter + spring (always opens zoomed-in first!)
  const eyeFrame = slideEl.querySelector('[data-spring="eyeFrame"]');
  if (eyeFrame) {
    eyeFrame.classList.add('is-zoomed');
    const zoomBtn = slideEl.querySelector('[data-action="zoom"]');
    if (zoomBtn) {
      zoomBtn.classList.add('is-on');
      const lbl = zoomBtn.querySelector('.zoom-label');
      if (lbl) lbl.textContent = 'คืนมุมมองปกติ (Z)';
    }
    const vfTag = eyeFrame.querySelector('[data-vf-tag]');
    if (vfTag && slideMeta.round) {
      vfTag.textContent = `CAM-0${slideMeta.round.id} • ZOOM FOCUS • 60FPS`;
    }
    const shutterTop = eyeFrame.querySelector('.eye-shutter-top');
    const shutterBot = eyeFrame.querySelector('.eye-shutter-bottom');

    eyeFrame.style.transform = 'scale(0.91) translateY(20px)';
    eyeFrame.style.opacity = '0';
    activeAnimations.push(
      animateSpring(950, { stiffness: 165, damping: 16 }, (v) => {
        const s = 0.91 + 0.09 * v;
        const y = (1 - v) * 20;
        eyeFrame.style.transform = `scale(${s.toFixed(4)}) translateY(${y.toFixed(2)}px)`;
        eyeFrame.style.opacity = Math.min(1, v * 1.6).toFixed(3);
      })
    );

    if (shutterTop && shutterBot) {
      shutterTop.style.transform = 'translateY(0%)';
      shutterBot.style.transform = 'translateY(0%)';
      const delayId = setTimeout(() => {
        activeAnimations.push(
          animateSpring(780, { stiffness: 150, damping: 20 }, (v) => {
            const pct = Math.min(105, v * 105);
            shutterTop.style.transform = `translateY(${-pct.toFixed(2)}%)`;
            shutterBot.style.transform = `translateY(${pct.toFixed(2)}%)`;
          })
        );
      }, 170);
      activeAnimations.push(() => clearTimeout(delayId));
    }
  }

  // Reveal photo card dramatic spring scale-in
  const revealCard = slideEl.querySelector('[data-spring="revealCard"]');
  if (revealCard) {
    revealCard.style.transform = 'scale(0.84) rotate(-2deg)';
    revealCard.style.opacity = '0';
    activeAnimations.push(
      animateSpring(1050, { stiffness: 145, damping: 14 }, (v) => {
        const s = 0.84 + 0.16 * v;
        const r = (1 - v) * -2;
        revealCard.style.transform = `scale(${s.toFixed(4)}) rotate(${r.toFixed(2)}deg)`;
        revealCard.style.opacity = Math.min(1, v * 1.5).toFixed(3);
      })
    );
  }

  // Secondary items stagger
  const items = slideEl.querySelectorAll('[data-spring="item"]');
  items.forEach((node, idx) => {
    node.style.opacity = '0';
    node.style.transform = 'translateY(16px)';
    const delayId = setTimeout(() => {
      activeAnimations.push(
        animateSpring(760, { stiffness: 170, damping: 19 }, (v) => {
          node.style.transform = `translateY(${((1 - v) * 16).toFixed(2)}px)`;
          node.style.opacity = Math.min(1, v * 1.4).toFixed(3);
        })
      );
    }, 90 + idx * 75);
    activeAnimations.push(() => clearTimeout(delayId));
  });

  // Finale gallery cards stagger
  const galleryCards = slideEl.querySelectorAll('[data-spring="gallery"]');
  galleryCards.forEach((node, idx) => {
    node.style.opacity = '0';
    node.style.transform = 'translateY(28px) scale(0.94)';
    const delayId = setTimeout(() => {
      activeAnimations.push(
        animateSpring(860, { stiffness: 160, damping: 16 }, (v) => {
          const s = 0.94 + 0.06 * v;
          const y = (1 - v) * 28;
          node.style.transform = `translateY(${y.toFixed(2)}px) scale(${s.toFixed(4)})`;
          node.style.opacity = Math.min(1, v * 1.5).toFixed(3);
        })
      );
    }, 100 + idx * 90);
    activeAnimations.push(() => clearTimeout(delayId));
  });

  // Effects for Reveal & Finale
  if (slideMeta.type === 'reveal') {
    audio.playRevealChord();
    confetti.fire();
  } else if (slideMeta.type === 'finale') {
    audio.playRevealChord();
    confetti.fire();
  } else {
    audio.playWhoosh();
  }
}

function syncBgmIndicators(isPlaying) {
  if (bgmBtn) {
    bgmBtn.classList.toggle('is-playing', isPlaying);
  }
  document.querySelectorAll('[data-bgm-badge]').forEach((badge) => {
    badge.classList.toggle('is-visible', isPlaying);
  });
}

audio.onBgmStateChange = syncBgmIndicators;

/* ===== Navigation & State Sync ===== */
function goToSlide(index, { silent = false } = {}) {
  const clamped = Math.max(0, Math.min(slidesData.length - 1, index));
  currentIndex = clamped;
  clearActiveTimer();

  const slideNodes = stageEl.querySelectorAll('.slide');
  slideNodes.forEach((node, idx) => {
    node.classList.toggle('is-active', idx === clamped);
  });

  const meta = slidesData[clamped];
  backdropEl.dataset.mode = meta.type === 'reveal' || meta.type === 'finale' ? 'reveal' : 'question';

  // Update timeline segments
  segmentsEl.querySelectorAll('.timeline-seg').forEach((seg, idx) => {
    seg.classList.toggle('is-current', idx === clamped);
    seg.classList.toggle('is-past', idx < clamped);
  });

  // Update overview highlight
  overviewGrid.querySelectorAll('.overview-item').forEach((ov, idx) => {
    ov.classList.toggle('is-current', idx === clamped);
  });

  const paddedIdx = String(clamped + 1).padStart(2, '0');
  const paddedTot = String(slidesData.length).padStart(2, '0');
  sceneLabelEl.innerHTML = `<strong>${meta.shortLabel}</strong> — ${meta.title}`;
  timecodeEl.innerHTML = `${paddedIdx} <span>/ ${paddedTot}</span>`;

  prevBtn.disabled = clamped === 0;
  nextBtn.disabled = clamped === slidesData.length - 1;

  frameCounter = 0;
  const activeSlideEl = slideNodes[clamped];

  // Control suspense BGM automatically per slide type
  if (meta.type === 'question') {
    if (!silent) {
      audio.startSuspenseBgm();
    } else {
      audio.bgmWantsPlay = true;
      syncBgmIndicators(audio.bgmEnabled);
    }
  } else {
    audio.stopSuspenseBgm();
  }

  if (silent) {
    const prevSfx = audio.sfxEnabled;
    audio.sfxEnabled = false;
    playSlideChoreography(activeSlideEl, meta);
    audio.sfxEnabled = prevSfx;
  } else {
    playSlideChoreography(activeSlideEl, meta);
  }
}

function nextSlide() {
  if (currentIndex < slidesData.length - 1) goToSlide(currentIndex + 1);
}

function prevSlide() {
  if (currentIndex > 0) goToSlide(currentIndex - 1);
}

/* ===== Question Interactive Controls ===== */
function toggleZoomCurrent() {
  const activeSlide = stageEl.querySelector('.slide.is-active');
  if (!activeSlide) return;
  const frame = activeSlide.querySelector('.eye-stage-frame');
  const btn = activeSlide.querySelector('[data-action="zoom"]');
  if (!frame || !btn) return;
  const zoomed = frame.classList.toggle('is-zoomed');
  btn.classList.toggle('is-on', zoomed);
  const lbl = btn.querySelector('.zoom-label');
  if (lbl) lbl.textContent = zoomed ? 'คืนมุมมองปกติ (Z)' : 'ซูมดวงตา (Z)';
  const vfTag = frame.querySelector('[data-vf-tag]');
  const meta = slidesData[currentIndex];
  if (vfTag && meta && meta.round) {
    vfTag.textContent = zoomed
      ? `CAM-0${meta.round.id} • ZOOM FOCUS • 60FPS`
      : `CAM-0${meta.round.id} • EYES FOCUS • 60FPS`;
  }
  audio.playTick(false);
}

function toggleTimerCurrent() {
  const activeSlide = stageEl.querySelector('.slide.is-active');
  if (!activeSlide) return;
  const btn = activeSlide.querySelector('.timer-btn');
  if (!btn) return;

  if (activeTimerInterval) {
    clearActiveTimer();
    audio.setBgmUrgent(false);
    return;
  }

  const totalSec = 10;
  const circumference = 2 * Math.PI * 11;
  const start = performance.now();
  let lastWholeSec = totalSec;

  btn.classList.add('is-on');
  audio.setBgmUrgent(true);
  const txt = btn.querySelector('.timer-text');
  const prog = btn.querySelector('.progress');
  if (txt) txt.textContent = `เหลือ ${totalSec} วิ`;
  audio.playTick(false);

  activeTimerInterval = setInterval(() => {
    const elapsed = (performance.now() - start) / 1000;
    const remaining = Math.max(0, totalSec - elapsed);
    const whole = Math.ceil(remaining);
    const ratio = elapsed / totalSec;

    if (prog) {
      prog.style.strokeDashoffset = (circumference * Math.min(1, ratio)).toFixed(2);
    }

    if (whole !== lastWholeSec && whole > 0) {
      lastWholeSec = whole;
      if (txt) txt.textContent = `เหลือ ${whole} วิ`;
      const urgent = whole <= 3;
      btn.classList.toggle('timer-urgent', urgent);
      audio.playTick(urgent);
    }

    if (remaining <= 0) {
      clearInterval(activeTimerInterval);
      activeTimerInterval = null;
      btn.classList.add('timer-urgent');
      if (txt) txt.textContent = 'หมดเวลา! เฉลยเลย';
      audio.playBuzzer();
    }
  }, 50);
}

/* ===== Overview Modal & HUD Buttons ===== */
function toggleOverview(force) {
  const nextState = typeof force === 'boolean' ? force : !overviewModal.classList.contains('open');
  overviewModal.classList.toggle('open', nextState);
  gridBtn.classList.toggle('active', nextState);
}

prevBtn.addEventListener('click', prevSlide);
nextBtn.addEventListener('click', nextSlide);

if (bgmBtn) {
  bgmBtn.addEventListener('click', () => {
    audio.bgmEnabled = !audio.bgmEnabled;
    bgmBtn.classList.toggle('active', audio.bgmEnabled);
    const label = bgmBtn.querySelector('.btn-text');
    if (label) label.textContent = audio.bgmEnabled ? 'เพลงระทึก' : 'ปิดเพลง';
    const currentMeta = slidesData[currentIndex];
    if (audio.bgmEnabled && currentMeta && currentMeta.type === 'question') {
      audio.startSuspenseBgm();
    } else {
      audio.stopSuspenseBgm({ keepIntent: currentMeta && currentMeta.type === 'question' });
    }
  });
}

if (bgmVolSlider) {
  bgmVolSlider.addEventListener('input', (e) => {
    const val = Number(e.target.value) / 100;
    audio.setBgmVolume(val);
    if (!audio.bgmEnabled && bgmBtn) {
      bgmBtn.click();
    }
  });
}

muteBtn.addEventListener('click', () => {
  audio.sfxEnabled = !audio.sfxEnabled;
  muteBtn.classList.toggle('active', audio.sfxEnabled);
  const label = muteBtn.querySelector('.btn-text');
  if (label) label.textContent = audio.sfxEnabled ? 'เสียงเปิด' : 'เสียงปิด';
});

// Resume BGM automatically on first user interaction if landed directly on a question slide
['pointerdown', 'keydown'].forEach((ev) => {
  window.addEventListener(ev, () => audio.unlockIfNeeded(), { passive: true });
});

gridBtn.addEventListener('click', () => toggleOverview());
closeOverviewBtn.addEventListener('click', () => toggleOverview(false));

fsBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
});

/* ===== Keyboard & Touch Swipe Controls ===== */
window.addEventListener('keydown', (e) => {
  if (overviewModal.classList.contains('open')) {
    if (e.key === 'Escape' || e.key.toLowerCase() === 'g') {
      e.preventDefault();
      toggleOverview(false);
    }
    return;
  }

  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter' || e.key === 'PageDown') {
    e.preventDefault();
    nextSlide();
  } else if (e.key === 'ArrowLeft' || e.key === 'Backspace' || e.key === 'PageUp') {
    e.preventDefault();
    prevSlide();
  } else if (e.key.toLowerCase() === 'z') {
    toggleZoomCurrent();
  } else if (e.key.toLowerCase() === 't') {
    toggleTimerCurrent();
  } else if (e.key.toLowerCase() === 'm') {
    muteBtn.click();
  } else if (e.key.toLowerCase() === 'b') {
    if (bgmBtn) bgmBtn.click();
  } else if (e.key.toLowerCase() === 'f') {
    fsBtn.click();
  } else if (e.key.toLowerCase() === 'g') {
    toggleOverview();
  } else if (e.key >= '1' && e.key <= '9') {
    const target = Number(e.key) - 1;
    if (target < slidesData.length) goToSlide(target);
  } else if (e.key === '0') {
    goToSlide(slidesData.length - 1);
  }
});

let touchStartX = null;
stageEl.addEventListener('touchstart', (e) => {
  touchStartX = e.changedTouches[0].clientX;
}, { passive: true });

stageEl.addEventListener('touchend', (e) => {
  if (touchStartX === null) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  touchStartX = null;
  if (Math.abs(dx) > 48) {
    if (dx < 0) nextSlide();
    else prevSlide();
  }
}, { passive: true });

/* ===== Live 60fps Frame Counter (Remotion Feel) ===== */
const frameReadoutEl = document.getElementById('frame-readout');
function tickFrameCounter(now) {
  const dt = now - lastFrameTime;
  if (dt >= 16) {
    frameCounter += Math.round(dt / 16.666);
    lastFrameTime = now;
    if (frameReadoutEl) {
      const f = String(frameCounter % 60).padStart(2, '0');
      const s = String(Math.floor(frameCounter / 60) % 60).padStart(2, '0');
      const m = String(Math.floor(frameCounter / 3600)).padStart(2, '0');
      frameReadoutEl.textContent = `${m}:${s}:${f} • 60fps`;
    }
  }
  requestAnimationFrame(tickFrameCounter);
}

/* ===== Initialize ===== */
buildDeckDOM();
muteBtn.classList.add('active');
if (bgmBtn) bgmBtn.classList.add('active');

// Optional URL hash support (?slide=2 or #slide-2) for easy testing/deep-linking
const urlParams = new URLSearchParams(window.location.search);
const initialSlide = Number(urlParams.get('slide'));
if (Number.isInteger(initialSlide) && initialSlide >= 1 && initialSlide <= slidesData.length) {
  goToSlide(initialSlide - 1, { silent: true });
} else {
  goToSlide(0, { silent: true });
}
requestAnimationFrame(tickFrameCounter);
