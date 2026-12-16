/**
 * A tiny generative music-box orchestra.
 * Synthesises a dreamy, padded arrangement of "Jingle Bells" entirely with
 * the Web Audio API — no audio files, no network requests.
 */

const BPM = 108;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;

const E4 = 64;
const G4 = 67;
const C5 = 72;
const D5 = 74;
const E5 = 76;
const F5 = 77;
const G5 = 79;

const CHORDS = {
  C: { pad: [48, 55, 60, 64, 67], bass: 36, fifth: 43, tones: [72, 76, 79, 84] },
  F: { pad: [53, 57, 60, 64], bass: 41, fifth: 48, tones: [72, 77, 81, 84] },
  G: { pad: [55, 59, 62, 65], bass: 43, fifth: 50, tones: [74, 79, 83, 86] },
};

// 16 bars, 4/4.
const PROGRESSION = ['C', 'C', 'C', 'C', 'F', 'C', 'G', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C'];

// Each event: [beat in bar, midi note, duration in beats].
const MELODY = [
  [[0, E4, 1], [1, E4, 1], [2, E4, 1]],
  [[0, E4, 1], [1, E4, 1], [2, E4, 1]],
  [[0, E4, 1], [1, G4, 1], [2, C5, 1], [3, D5, 1]],
  [[0, E5, 2]],
  [[0, F5, 1], [1, F5, 1], [2, F5, 1], [3, F5, 1]],
  [[0, F5, 1], [1, E5, 1], [2, E5, 1], [3, E5, 1]],
  [[0, E5, 1], [1, D5, 1], [2, D5, 1], [3, E5, 1]],
  [[0, D5, 1], [1, G4, 1]],
  [[0, E4, 1], [1, E4, 1], [2, E4, 1]],
  [[0, E4, 1], [1, E4, 1], [2, E4, 1]],
  [[0, E4, 1], [1, G4, 1], [2, C5, 1], [3, D5, 1]],
  [[0, E5, 2]],
  [[0, F5, 1], [1, F5, 1], [2, F5, 1], [3, F5, 1]],
  [[0, F5, 1], [1, E5, 1], [2, E5, 1], [3, E5, 1]],
  [[0, G5, 1], [1, G5, 1], [2, F5, 1], [3, D5, 1]],
  [[0, C5, 3]],
];

const ARP_PATTERN = [0, 2, 1, 3, 2, 1, 3, 2];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class MusicEngine {
  constructor() {
    this.ctx = null;
    this.playing = false;
    this.timer = null;
    this.barIndex = 0;
    this.nextBarTime = 0;
    this.startTime = 0;
    this.dry = null;
    this.send = null;
    this.supported = Boolean(window.AudioContext || window.webkitAudioContext);
  }

  _init() {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctor();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0.8;

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -18;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 3;
    this.compressor.attack.value = 0.012;
    this.compressor.release.value = 0.28;

    this.master.connect(this.compressor);
    this.compressor.connect(ctx.destination);

    // Lush plate-ish reverb from a generated impulse response.
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this._makeImpulse(3.4, 2.7);
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.82;
    this.reverb.connect(this.wet);
    this.wet.connect(this.master);

    // Soft dotted-eighth echo for bells.
    this.delay = ctx.createDelay(1.0);
    this.delay.delayTime.value = BEAT * 0.75;
    this.delayFilter = ctx.createBiquadFilter();
    this.delayFilter.type = 'lowpass';
    this.delayFilter.frequency.value = 2400;
    this.delayFb = ctx.createGain();
    this.delayFb.gain.value = 0.26;
    this.delay.connect(this.delayFilter);
    this.delayFilter.connect(this.delayFb);
    this.delayFb.connect(this.delay);
    const delayOut = ctx.createGain();
    delayOut.gain.value = 0.5;
    this.delayFilter.connect(delayOut);
    delayOut.connect(this.reverb);

    this.noiseBuffer = this._makeNoiseBuffer(1.0);
  }

  _makeImpulse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buffer = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const white = Math.random() * 2 - 1;
        lp = lp * 0.74 + white * 0.26;
        const attack = 1 - Math.exp(-t * 80);
        data[i] = lp * Math.pow(1 - t, decay) * attack;
      }
    }
    return buffer;
  }

  _makeNoiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buffer = this.ctx.createBuffer(1, len, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  _panner(pan) {
    if (this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      return p;
    }
    return this.ctx.createGain();
  }

  async start() {
    if (!this.supported) throw new Error('Web Audio is not supported in this browser.');
    if (this.playing) return;
    if (!this.ctx) this._init();

    const ctx = this.ctx;
    await ctx.resume();
    if (this.playing) return;
    if (ctx.state !== 'running') throw new Error('Audio context could not start.');

    const now = ctx.currentTime;

    // Session buses, so stopping can cleanly silence every ringing tail.
    this.dry = ctx.createGain();
    this.send = ctx.createGain();
    this.dry.gain.value = 0.0001;
    this.send.gain.value = 0.0001;
    this.dry.connect(this.master);
    this.send.connect(this.reverb);

    this.dry.gain.exponentialRampToValueAtTime(0.82, now + 0.55);
    this.send.gain.exponentialRampToValueAtTime(0.72, now + 0.75);

    this.barIndex = 0;
    this.nextBarTime = now + 0.16;
    this.startTime = this.nextBarTime;
    this.playing = true;

    this.schedule();
    this.timer = setInterval(() => this.schedule(), 120);
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }

    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const dry = this.dry;
    const send = this.send;
    this.dry = null;
    this.send = null;

    for (const g of [dry, send]) {
      if (!g) continue;
      if (typeof g.gain.cancelAndHoldAtTime === 'function') {
        g.gain.cancelAndHoldAtTime(now);
      } else {
        g.gain.cancelScheduledValues(now);
      }
      g.gain.setTargetAtTime(0.0001, now, 0.13);
    }

    setTimeout(() => {
      try {
        dry?.disconnect();
        send?.disconnect();
      } catch (e) {
        /* already disconnected */
      }
    }, 950);

    setTimeout(() => {
      if (!this.playing && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    }, 1050);
  }

  async toggle() {
    if (this.playing) {
      this.stop();
      return false;
    }
    await this.start();
    return true;
  }

  /** 1 at the beat, decaying smoothly to 0 just before the next one. */
  getBeatPulse() {
    if (!this.playing || !this.ctx) return 0;
    const elapsed = this.ctx.currentTime - this.startTime;
    if (elapsed < 0) return 0;
    const phase = (elapsed / BEAT) % 1;
    return Math.pow(1 - phase, 3);
  }

  /* --------------------------- voices --------------------------- */

  _bell(midi, time, durBeats, vol, pan = 0, delaySend = 0.32) {
    const ctx = this.ctx;
    if (!ctx || !this.dry) return;
    const f = midiToFreq(midi);
    const life = Math.max(0.65, durBeats * BEAT + 0.75);

    const out = ctx.createGain();
    out.gain.value = 1;
    const panner = this._panner(pan);
    out.connect(panner);
    panner.connect(this.dry);
    panner.connect(this.send);
    if (delaySend > 0) {
      const dg = ctx.createGain();
      dg.gain.value = delaySend;
      panner.connect(dg);
      dg.connect(this.delay);
    }

    const partials = [
      { ratio: 1.0, gain: 0.62, decay: 1.0, type: 'sine' },
      { ratio: 2.005, gain: 0.2, decay: 0.56, type: 'sine' },
      { ratio: 3.01, gain: 0.1, decay: 0.34, type: 'sine' },
      { ratio: 4.16, gain: 0.055, decay: 0.22, type: 'sine' },
      { ratio: 1.0, gain: 0.14, decay: 0.82, type: 'triangle' },
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = p.type;
      osc.frequency.value = f * p.ratio;
      const g = ctx.createGain();
      const decay = life * p.decay;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * p.gain), time + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, time + decay);
      osc.connect(g);
      g.connect(out);
      osc.start(time);
      osc.stop(time + decay + 0.05);
    }
  }

  _pad(midiList, time, durBeats, vol) {
    const ctx = this.ctx;
    if (!ctx || !this.dry) return;
    const end = time + durBeats * BEAT;
    const release = end + 1.45;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 760;
    filter.Q.value = 0.4;

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, time);
    out.gain.linearRampToValueAtTime(vol, time + 0.85);
    out.gain.setValueAtTime(vol, Math.max(time + 0.9, end - 0.06));
    out.gain.exponentialRampToValueAtTime(0.0001, release);

    filter.connect(out);
    const panner = this._panner(-0.08);
    out.connect(panner);
    panner.connect(this.dry);
    panner.connect(this.send);

    for (const midi of midiList) {
      const f = midiToFreq(midi);
      for (const [type, detune, level] of [['sine', -3, 0.6], ['triangle', 4, 0.32]]) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = f;
        osc.detune.value = detune;
        const g = ctx.createGain();
        g.gain.value = level;
        osc.connect(g);
        g.connect(filter);
        osc.start(time);
        osc.stop(release + 0.08);
      }
    }
  }

  _bass(midi, time, durBeats, vol) {
    const ctx = this.ctx;
    if (!ctx || !this.dry) return;
    const f = midiToFreq(midi);
    const decay = Math.max(0.7, durBeats * BEAT * 1.15);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, time);
    out.gain.exponentialRampToValueAtTime(vol, time + 0.025);
    out.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    filter.connect(out);
    out.connect(this.dry);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = f;
    const g1 = ctx.createGain();
    g1.gain.value = 1.0;
    osc1.connect(g1);
    g1.connect(filter);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.16;
    osc2.connect(g2);
    g2.connect(filter);

    for (const osc of [osc1, osc2]) {
      osc.start(time);
      osc.stop(time + decay + 0.06);
    }
  }

  _shaker(time, vol, pan) {
    const ctx = this.ctx;
    if (!ctx || !this.dry) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 6800;
    bp.Q.value = 1.1;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vol, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);

    src.connect(bp);
    bp.connect(g);
    const panner = this._panner(pan);
    g.connect(panner);
    panner.connect(this.dry);
    panner.connect(this.send);

    src.start(time, Math.random() * 0.5, 0.1);
  }

  /* -------------------------- scheduler ------------------------- */

  schedule() {
    if (!this.playing || !this.ctx) return;
    const now = this.ctx.currentTime;
    const horizon = now + 1.85;
    let guard = 0;
    while (this.nextBarTime < horizon && guard < 4) {
      this._scheduleBar(this.barIndex, this.nextBarTime);
      this.barIndex = (this.barIndex + 1) % PROGRESSION.length;
      this.nextBarTime += BAR;
      guard++;
    }
  }

  _scheduleBar(barIdx, t) {
    const chord = CHORDS[PROGRESSION[barIdx]];

    this._pad(chord.pad, t, 4.0, 0.088);
    this._bass(chord.bass, t, 2.0, 0.19);
    this._bass(chord.fifth, t + 2 * BEAT, 1.5, 0.1);

    // Melody.
    for (const [beat, midi, dur] of MELODY[barIdx]) {
      const when = t + beat * BEAT;
      this._bell(midi, when, dur, 0.3, 0.04, 0.34);
      if (dur >= 2) {
        this._bell(midi + 12, when + 0.02, dur * 0.7, 0.055, 0.26, 0.45);
      }
    }

    // Sparkling arpeggio + sleigh-bell shaker on the off-beats.
    for (let i = 0; i < 8; i++) {
      const when = t + i * BEAT * 0.5 + (i % 2 ? 0.012 : 0);
      const note = chord.tones[ARP_PATTERN[i]];
      const vol = i === 0 ? 0.06 : i % 2 ? 0.042 : 0.05;
      this._bell(note, when, 0.45, vol, i % 2 ? 0.46 : -0.46, 0.5);
      if (i % 2 === 1) this._shaker(when, 0.017, i % 4 === 3 ? 0.3 : -0.3);
    }
  }
}
