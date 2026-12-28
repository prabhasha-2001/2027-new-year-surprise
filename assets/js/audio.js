/* ==========================================================================
   assets/js/audio.js
   Zero-cost Web Audio API Music & Sound Effects Engine
   - Dreamy romantic felt-piano / celesta + warm ambient pad loop
   - Algorithmic stereo convolution reverb (no external audio files required)
   - Optional support for a custom royalty-free audio file via CONFIG.musicUrl
   - Firework launches, explosions, flower burst, and reveal chime SFX
   - Graceful handling of browser autoplay restrictions & mute preferences
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY_ENABLED = 'ny2027_music_enabled';
  const STORAGE_KEY_VOLUME = 'ny2027_music_volume';

  // Helper: MIDI note number to frequency in Hz
  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function safeStorageGet(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeStorageSet(key, val) {
    try {
      global.localStorage.setItem(key, String(val));
    } catch (_) {
      // Storage may be blocked in private contexts — safe to ignore
    }
  }

  class SurpriseAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicBus = null;
      this.sfxBus = null;
      this.reverbSend = null;
      this.reverbNode = null;
      this.compressor = null;
      this.noiseBuffer = null;

      this.customAudioEl = null;
      this.customAudioActive = false;

      // Preferences
      const savedEnabled = safeStorageGet(STORAGE_KEY_ENABLED);
      this.enabled = savedEnabled === null ? true : savedEnabled === 'true';

      const savedVolume = parseFloat(safeStorageGet(STORAGE_KEY_VOLUME));
      this.volume = Number.isFinite(savedVolume)
        ? Math.max(0, Math.min(1, savedVolume))
        : 0.75;

      this.unlocked = false;
      this.musicRunning = false;
      this.stepTimer = null;
      this.chordIndex = 0;
      this.beatInChord = 0;
      this.lastLaunchTime = 0;
      this.lastExplosionTime = 0;
      this.lastScratchTick = 0;

      // Callback to update UI controls
      this.onStateChange = null;

      // Romantic F major / D minor progression (MIDI notes)
      // Lush, nostalgic, emotional New Year music-box / piano atmosphere
      this.progression = [
        // Fmaj9
        { pad: [53, 60, 64, 67], arp: [65, 69, 72, 76, 79, 76, 72, 69], melody: [81, null, 79, null, 76, null, null, null] },
        // C/E (warm lift)
        { pad: [52, 60, 64, 67], arp: [64, 67, 72, 76, 79, 76, 72, 67], melody: [79, null, null, 76, 74, null, 72, null] },
        // Dm9 (tender reflection)
        { pad: [50, 57, 60, 64], arp: [62, 65, 69, 72, 76, 72, 69, 65], melody: [77, null, 76, null, 74, null, 72, null] },
        // Bbmaj7 (dreamy glow)
        { pad: [46, 53, 57, 62], arp: [58, 62, 65, 69, 74, 69, 65, 62], melody: [74, null, 77, null, 79, null, null, null] },
        // Gm9 (gentle hope)
        { pad: [43, 50, 53, 58], arp: [62, 65, 67, 70, 74, 70, 67, 65], melody: [74, null, 72, null, 70, null, 74, null] },
        // C9sus4 -> resolve shimmer
        { pad: [48, 55, 58, 62], arp: [60, 65, 67, 70, 74, 72, 67, 64], melody: [76, null, null, 74, 72, null, 79, null] },
        // Fmaj7 (radiant home)
        { pad: [53, 57, 60, 64], arp: [65, 69, 72, 76, 81, 76, 72, 69], melody: [81, null, 84, null, 79, null, null, null] },
        // Am7 -> dreamy turnaround
        { pad: [45, 52, 55, 60], arp: [60, 64, 67, 72, 76, 72, 67, 64], melody: [79, null, 76, null, 72, null, 74, null] }
      ];
    }

    configure(options) {
      if (!options) return;
      if (typeof options.defaultEnabled === 'boolean' && safeStorageGet(STORAGE_KEY_ENABLED) === null) {
        this.enabled = options.defaultEnabled;
      }
      if (options.musicUrl) {
        this.setupCustomAudio(options.musicUrl);
      }
      this.emitState();
    }

    setupCustomAudio(url) {
      try {
        const audio = new Audio();
        audio.src = url;
        audio.loop = true;
        audio.preload = 'auto';
        audio.volume = this.volume * 0.55;
        audio.addEventListener('error', () => {
          this.customAudioActive = false;
        });
        this.customAudioEl = audio;
        this.customAudioActive = true;
      } catch (_) {
        this.customAudioActive = false;
      }
    }

    emitState() {
      if (typeof this.onStateChange === 'function') {
        this.onStateChange({
          enabled: this.enabled,
          playing: this.enabled && this.unlocked,
          volume: this.volume
        });
      }
    }

    initContext() {
      if (this.ctx) return true;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;

      try {
        this.ctx = new AudioCtx();

        // Gentle limiter/compressor prevents clipping during firework finales
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 5;
        this.compressor.attack.value = 0.01;
        this.compressor.release.value = 0.2;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.enabled ? this.volume : 0;

        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = 0.62;

        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = 0.85;

        // Lush procedural stereo reverb impulse
        this.reverbSend = this.ctx.createGain();
        this.reverbSend.gain.value = 0.55;

        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this.createReverbImpulse(3.2, 2.3);

        // Routing
        this.musicBus.connect(this.compressor);
        this.musicBus.connect(this.reverbSend);
        this.sfxBus.connect(this.compressor);
        this.sfxBus.connect(this.reverbSend);
        this.reverbSend.connect(this.reverbNode);
        this.reverbNode.connect(this.compressor);

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        // Pre-build reusable noise buffer for fireworks & sparkles
        this.noiseBuffer = this.createNoiseBuffer(1.8);

        return true;
      } catch (_) {
        this.ctx = null;
        return false;
      }
    }

    createReverbImpulse(seconds, decay) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * seconds);
      const impulse = this.ctx.createBuffer(2, length, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          const t = i / length;
          const env = Math.pow(1 - t, decay) * Math.min(1, i / (rate * 0.03));
          data[i] = (Math.random() * 2 - 1) * env;
        }
      }
      return impulse;
    }

    createNoiseBuffer(seconds) {
      const length = Math.floor(this.ctx.sampleRate * seconds);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    // Must be called from a direct user gesture (click / pointer / keydown)
    unlock() {
      if (!this.initContext()) {
        this.supported = false;
        this.emitState();
        return false;
      }
      this.supported = true;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      // Play a 1-sample silent buffer to reliably unlock audio on iOS Safari
      if (!this.unlocked) {
        try {
          const silent = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
          const src = this.ctx.createBufferSource();
          src.buffer = silent;
          src.connect(this.ctx.destination);
          src.start(0);
        } catch (_) {}
      }
      this.unlocked = true;
      if (this.enabled) {
        this.applyMasterGain(this.volume, 0.25);
        this.startMusic();
      }
      this.emitState();
      return true;
    }

    applyMasterGain(target, rampSec = 0.2) {
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(target, now + rampSec);
      }
      if (this.customAudioEl) {
        this.customAudioEl.volume = Math.max(0, Math.min(1, target * 0.55));
      }
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
      safeStorageSet(STORAGE_KEY_ENABLED, this.enabled);

      if (this.enabled) {
        if (!this.unlocked) {
          this.unlock();
        } else {
          if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
          this.applyMasterGain(this.volume, 0.35);
          this.startMusic();
        }
      } else {
        this.applyMasterGain(0, 0.25);
        this.stopMusic();
      }
      this.emitState();
      return this.enabled;
    }

    toggle() {
      return this.setEnabled(!this.enabled);
    }

    setVolume(value) {
      const clamped = Math.max(0, Math.min(1, value));
      this.volume = clamped;
      safeStorageSet(STORAGE_KEY_VOLUME, clamped.toFixed(2));
      if (this.enabled && this.unlocked) {
        this.applyMasterGain(clamped, 0.08);
      }
      this.emitState();
    }

    handleVisibilityChange(hidden) {
      if (!this.unlocked) return;
      if (hidden) {
        this.stopMusic();
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } else if (this.enabled) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        this.startMusic();
      }
    }

    /* ----------------------------------------------------------------------
       Dreamy Ambient Piano / Celesta + Pad Sequencer
       ---------------------------------------------------------------------- */

    startMusic() {
      if (this.musicRunning || !this.enabled || !this.unlocked) return;

      if (this.customAudioActive && this.customAudioEl) {
        this.customAudioEl.play().then(() => {
          this.musicRunning = true;
        }).catch(() => {
          // Fallback seamlessly to procedural Web Audio music
          this.customAudioActive = false;
          this.startProceduralLoop();
        });
        return;
      }

      this.startProceduralLoop();
    }

    startProceduralLoop() {
      if (!this.ctx || this.musicRunning) return;
      this.musicRunning = true;

      const stepMs = 430; // ~70 BPM eighth-note shimmer feel
      const tick = () => {
        if (!this.musicRunning || !this.enabled || !this.ctx) return;

        if (this.ctx.state === 'running') {
          const chord = this.progression[this.chordIndex];
          const now = this.ctx.currentTime + 0.03;

          // Warm orchestral pad at start of each bar
          if (this.beatInChord === 0) {
            this.playPadChord(chord.pad, now, (stepMs * 8) / 1000);
          }

          // Tender felt-piano / celesta arpeggio
          const arpNote = chord.arp[this.beatInChord];
          if (arpNote) {
            const softVel = this.beatInChord === 0 ? 0.14 : 0.085 + Math.random() * 0.035;
            this.playPianoNote(midiToFreq(arpNote), now, softVel, 2.2);
          }

          // Delicate upper melody / music-box sparkle
          const melodyNote = chord.melody[this.beatInChord];
          if (melodyNote) {
            this.playCelestaNote(midiToFreq(melodyNote), now, 0.065, 2.9);
          }

          this.beatInChord += 1;
          if (this.beatInChord >= 8) {
            this.beatInChord = 0;
            this.chordIndex = (this.chordIndex + 1) % this.progression.length;
          }
        }

        this.stepTimer = global.setTimeout(tick, stepMs);
      };

      tick();
    }

    stopMusic() {
      this.musicRunning = false;
      if (this.stepTimer) {
        global.clearTimeout(this.stepTimer);
        this.stepTimer = null;
      }
      if (this.customAudioEl) {
        try {
          this.customAudioEl.pause();
        } catch (_) {}
      }
    }

    playPadChord(midiNotes, startTime, duration) {
      const ctx = this.ctx;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, startTime);
      filter.frequency.linearRampToValueAtTime(920, startTime + duration * 0.45);
      filter.frequency.linearRampToValueAtTime(480, startTime + duration);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.055, startTime + 1.1);
      env.gain.setValueAtTime(0.048, startTime + duration * 0.72);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.9);

      filter.connect(env);
      env.connect(this.musicBus);

      midiNotes.forEach((midi, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        const freq = midiToFreq(midi);
        osc.frequency.setValueAtTime(freq, startTime);
        // Very subtle chorus warmth
        osc.detune.setValueAtTime((idx - 1.5) * 4.5, startTime);
        osc.connect(filter);
        osc.start(startTime);
        osc.stop(startTime + duration + 1.0);
      });
    }

    playPianoNote(freq, startTime, velocity, duration) {
      const ctx = this.ctx;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 4.2, startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.6), startTime + duration);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(velocity, startTime + 0.022);
      env.gain.exponentialRampToValueAtTime(velocity * 0.35, startTime + 0.35);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.22;

      osc1.connect(filter);
      osc2.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(env);
      env.connect(this.musicBus);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration + 0.08);
      osc2.stop(startTime + duration + 0.08);
    }

    playCelestaNote(freq, startTime, velocity, duration) {
      const ctx = this.ctx;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(velocity, startTime + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      const sparkle = ctx.createOscillator();
      sparkle.type = 'sine';
      sparkle.frequency.setValueAtTime(freq * 3, startTime);
      const sparkleGain = ctx.createGain();
      sparkleGain.gain.setValueAtTime(0.14, startTime);
      sparkleGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.35);

      osc.connect(env);
      sparkle.connect(sparkleGain);
      sparkleGain.connect(env);
      env.connect(this.musicBus);

      osc.start(startTime);
      sparkle.start(startTime);
      osc.stop(startTime + duration + 0.08);
      sparkle.stop(startTime + 0.45);
    }

    /* ----------------------------------------------------------------------
       Sound Effects
       ---------------------------------------------------------------------- */

    makePanner(pan) {
      if (this.ctx.createStereoPanner) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = Math.max(-0.8, Math.min(0.8, pan || 0));
        panner.connect(this.sfxBus);
        return panner;
      }
      return this.sfxBus;
    }

    playFlowerExplosion() {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const ctx = this.ctx;
      const now = ctx.currentTime;

      // 1. Warm golden sub-bloom
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(140, now);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.9);
      const subEnv = ctx.createGain();
      subEnv.gain.setValueAtTime(0.001, now);
      subEnv.gain.linearRampToValueAtTime(0.32, now + 0.03);
      subEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
      sub.connect(subEnv);
      subEnv.connect(this.sfxBus);
      sub.start(now);
      sub.stop(now + 1.05);

      // 2. Soft airy shimmer burst
      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(650, now);
        filter.frequency.exponentialRampToValueAtTime(2800, now + 0.45);
        filter.Q.value = 1.2;
        const nEnv = ctx.createGain();
        nEnv.gain.setValueAtTime(0.001, now);
        nEnv.gain.linearRampToValueAtTime(0.18, now + 0.04);
        nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
        noise.connect(filter);
        filter.connect(nEnv);
        nEnv.connect(this.sfxBus);
        noise.start(now);
        noise.stop(now + 1.0);
      }

      // 3. Ascending magical harp glissando (F major pentatonic)
      const sparkleNotes = [65, 69, 72, 74, 77, 81, 84, 86, 89, 93];
      sparkleNotes.forEach((midi, i) => {
        const t = now + 0.05 + i * 0.055;
        this.playCelestaNote(midiToFreq(midi), t, 0.11 - i * 0.005, 1.9);
      });
    }

    playFireworkLaunch(pan = 0) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running' || !this.noiseBuffer) return;
      const nowMs = performance.now();
      if (nowMs - this.lastLaunchTime < 650) return;
      this.lastLaunchTime = nowMs;

      const ctx = this.ctx;
      const now = ctx.currentTime;
      const dest = this.makePanner(pan);

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520 + Math.random() * 180, now);
      filter.frequency.exponentialRampToValueAtTime(1950 + Math.random() * 450, now + 0.42);
      filter.Q.value = 5.5;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.032, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

      src.connect(filter);
      filter.connect(env);
      env.connect(dest);
      src.start(now);
      src.stop(now + 0.5);
    }

    playFireworkExplosion(pan = 0, intensity = 1) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running' || !this.noiseBuffer) return;
      const nowMs = performance.now();
      if (nowMs - this.lastExplosionTime < 340) return;
      this.lastExplosionTime = nowMs;

      const ctx = this.ctx;
      const now = ctx.currentTime;
      const dest = this.makePanner(pan);
      const scale = Math.max(0.35, Math.min(1.2, intensity));

      // Distant soft thump
      const boom = ctx.createOscillator();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(95 + Math.random() * 25, now);
      boom.frequency.exponentialRampToValueAtTime(34, now + 0.36);

      const boomEnv = ctx.createGain();
      boomEnv.gain.setValueAtTime(0.0001, now);
      boomEnv.gain.linearRampToValueAtTime(0.14 * scale, now + 0.015);
      boomEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

      boom.connect(boomEnv);
      boomEnv.connect(dest);
      boom.start(now);
      boom.stop(now + 0.42);

      // Soft airy crackle burst
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400 * scale + 500, now);
      lp.frequency.exponentialRampToValueAtTime(220, now + 0.65);

      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime(0.11 * scale, now + 0.02);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

      src.connect(lp);
      lp.connect(nEnv);
      nEnv.connect(dest);
      src.start(now);
      src.stop(now + 0.76);

      // Occasional tiny sparkle twinkle ticks
      if (Math.random() < 0.65) {
        const pops = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < pops; i++) {
          const t = now + 0.08 + Math.random() * 0.45;
          const p = ctx.createOscillator();
          p.type = 'sine';
          p.frequency.setValueAtTime(2200 + Math.random() * 2400, t);
          const pe = ctx.createGain();
          pe.gain.setValueAtTime(0.0001, t);
          pe.gain.linearRampToValueAtTime(0.016 * scale, t + 0.005);
          pe.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
          p.connect(pe);
          pe.connect(dest);
          p.start(t);
          p.stop(t + 0.06);
        }
      }
    }

    playRevealChime() {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      // Luminous magical ascending chord cascade
      const chimeNotes = [69, 72, 76, 79, 81, 84, 88, 91, 93];
      chimeNotes.forEach((midi, idx) => {
        const t = now + idx * 0.065;
        this.playCelestaNote(midiToFreq(midi), t, 0.12 - idx * 0.006, 2.6);
      });
    }

    playScratchSparkle() {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const nowMs = performance.now();
      if (nowMs - this.lastScratchTick < 95) return;
      this.lastScratchTick = nowMs;

      const pentatonic = [81, 84, 86, 88, 91, 93];
      const note = pentatonic[Math.floor(Math.random() * pentatonic.length)];
      this.playCelestaNote(midiToFreq(note), this.ctx.currentTime, 0.018, 0.35);
    }

    reset() {
      this.chordIndex = 0;
      this.beatInChord = 0;
    }

    destroy() {
      this.stopMusic();
      if (this.customAudioEl) {
        try {
          this.customAudioEl.pause();
          this.customAudioEl.src = '';
        } catch (_) {}
        this.customAudioEl = null;
      }
      if (this.ctx && typeof this.ctx.close === 'function') {
        this.ctx.close().catch(() => {});
      }
      this.ctx = null;
      this.unlocked = false;
    }
  }

  global.SurpriseAudio = SurpriseAudio;
})(window);
