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

/* ===== Synthesized Studio Audio & Suspense BGM Engine (Web Audio API) ===== */
class StudioAudio {
  constructor() {
    this.sfxEnabled = true;
    this.bgmEnabled = true;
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
    this.bgmFilter.frequency.value = 1650;
    this.bgmFilter.Q.value = 1.1;

    this.bgmBus = ctx.createGain();
    this.bgmBus.gain.value = 0.0001;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;

    this.bgmFilter.connect(this.bgmBus);
    this.bgmBus.connect(comp);
    comp.connect(ctx.destination);

    // Pre-generate soft noise buffer for subtle studio tick/shaker
    const len = Math.floor(ctx.sampleRate * 0.08);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
    }
    this.noiseBuffer = buf;
  }

  setBgmUrgent(urgent) {
    this.bgmUrgent = urgent;
    if (this.ctx && this.bgmFilter) {
      const now = this.ctx.currentTime;
      this.bgmFilter.frequency.cancelScheduledValues(now);
      this.bgmFilter.frequency.setTargetAtTime(urgent ? 2900 : 1650, now, 0.22);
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
      this.nextNoteTime = ctx.currentTime + 0.06;
      this.schedulerId = setInterval(() => this.scheduleBgmWindow(), 45);
    }

    const now = ctx.currentTime;
    this.bgmBus.gain.cancelScheduledValues(now);
    this.bgmBus.gain.setTargetAtTime(0.22, now, 0.35);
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
      this.bgmBus.gain.setTargetAtTime(0.0001, now, 0.14);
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
    const stepDur = (60 / 106) / 4; // 106 BPM sixteenth-note grid (~0.1415s)
    const lookAhead = 0.14;
    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      this.triggerBgmStep(this.bgmStep, this.nextNoteTime, stepDur);
      this.nextNoteTime += stepDur;
      this.bgmStep = (this.bgmStep + 1) % 64; // 4-bar suspense cycle
    }
  }

  triggerBgmStep(step, time, stepDur) {
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;

    // D Minor cinematic quiz-show progression: Dm -> BbMaj7 -> Gm7 -> A7
    const bassRoots = [73.42, 58.27, 49.0, 55.0]; // D2, Bb1, G1, A1
    const padChords = [
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [116.54, 174.61, 220.0, 293.66], // BbMaj7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [164.81, 220.0, 277.18, 329.63]  // A7 tension
    ];
    const arpPatterns = [
      [293.66, 440.0, 349.23, 329.63, 293.66, 440.0, 392.0, 349.23],
      [293.66, 440.0, 349.23, 293.66, 233.08, 349.23, 329.63, 293.66],
      [293.66, 392.0, 349.23, 293.66, 233.08, 349.23, 293.66, 261.63],
      [277.18, 329.63, 440.0, 392.0, 349.23, 329.63, 277.18, 329.63]
    ];

    // 1. Lush low atmospheric tension pad on downbeat of each bar
    if (beatStep === 0) {
      const chord = padChords[bar];
      const padLen = stepDur * 16.5;
      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, time);
        osc.detune.setValueAtTime((idx - 1.5) * 4.5, time);
        g.gain.setValueAtTime(0.0001, time);
        g.gain.linearRampToValueAtTime(0.055, time + 0.38);
        g.gain.setValueAtTime(0.048, time + padLen - 0.45);
        g.gain.exponentialRampToValueAtTime(0.0001, time + padLen);
        osc.connect(g).connect(this.bgmFilter);
        osc.start(time);
        osc.stop(time + padLen + 0.05);
      });
    }

    // 2. Heartbeat sub-bass pulse (beats 1, 2-and, 3, and extra drive when timer active)
    const isBassHit = beatStep === 0 || beatStep === 6 || beatStep === 8 || (this.bgmUrgent && beatStep === 14);
    if (isBassHit) {
      const root = bassRoots[bar];
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(root, time);
      osc.frequency.exponentialRampToValueAtTime(root * 0.96, time + 0.22);
      const peak = beatStep === 0 ? 0.28 : 0.19;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(peak, time + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, time + 0.28);
      osc.connect(g).connect(this.bgmFilter);
      osc.start(time);
      osc.stop(time + 0.3);
    }

    // 3. Mysterious pluck / marimba ostinato on 8th notes + soft echo
    if (beatStep % 2 === 0) {
      const noteFreq = arpPatterns[bar][beatStep / 2];
      const playPluck = (startTime, vel, freqMul = 1) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq * freqMul, startTime);
        g.gain.setValueAtTime(0.0001, startTime);
        g.gain.linearRampToValueAtTime(vel, startTime + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0006, startTime + 0.26);
        osc.connect(g).connect(this.bgmFilter);
        osc.start(startTime);
        osc.stop(startTime + 0.28);
      };
      const accent = beatStep % 4 === 0 ? 0.115 : 0.075;
      playPluck(time, accent);
      // Soft stereo-like delayed ghost echo
      playPluck(time + stepDur * 3, accent * 0.35, 2);
    }

    // 4. Subtle studio clock-tick / shaker pulse
    const isTick = beatStep % 2 === 0 || (this.bgmUrgent && beatStep % 2 === 1);
    if (isTick && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = beatStep % 4 === 0 ? 3400 : 4800;
      hp.Q.value = 3.2;
      const g = this.ctx.createGain();
      const vol = beatStep % 4 === 0 ? 0.075 : (this.bgmUrgent ? 0.055 : 0.036);
      g.gain.setValueAtTime(vol, time);
      g.gain.exponentialRampToValueAtTime(0.0008, time + 0.045);
      src.connect(hp).connect(g).connect(this.bgmFilter);
      src.start(time);
      src.stop(time + 0.06);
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
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.04);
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
    osc.frequency.setValueAtTime(urgent ? 980 : 660, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(urgent ? 0.09 : 0.05, now + 0.01);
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
      gain.gain.linearRampToValueAtTime(0.06, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.26);
    });
  }

  playRevealChord() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.08, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.65);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.68);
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

          <div class="eye-stage-frame" data-spring="eyeFrame">
            <div class="vf-corner vf-tl"></div>
            <div class="vf-corner vf-tr"></div>
            <div class="vf-corner vf-bl"></div>
            <div class="vf-corner vf-br"></div>
            <div class="vf-tag">CAM-0${r.id} • EYES FOCUS • 60FPS</div>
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
            <button class="action-btn" data-action="zoom">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
              <span class="zoom-label">ซูมดวงตา (Z)</span>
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

  // Eye frame iris-shutter + spring
  const eyeFrame = slideEl.querySelector('[data-spring="eyeFrame"]');
  if (eyeFrame) {
    eyeFrame.classList.remove('is-zoomed');
    const zoomBtn = slideEl.querySelector('[data-action="zoom"]');
    if (zoomBtn) {
      zoomBtn.classList.remove('is-on');
      const lbl = zoomBtn.querySelector('.zoom-label');
      if (lbl) lbl.textContent = 'ซูมดวงตา (Z)';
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
    if (label) label.textContent = audio.bgmEnabled ? 'เพลงคลอ' : 'ปิดเพลง';
    const currentMeta = slidesData[currentIndex];
    if (audio.bgmEnabled && currentMeta && currentMeta.type === 'question') {
      audio.startSuspenseBgm();
    } else {
      audio.stopSuspenseBgm({ keepIntent: currentMeta && currentMeta.type === 'question' });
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
