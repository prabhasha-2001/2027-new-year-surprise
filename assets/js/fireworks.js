/* ==========================================================================
   assets/js/fireworks.js
   1. SkyEngine: full-screen twinkling starfield, golden dust motes,
      flower disintegration burst, and realistic multi-pattern fireworks
      (chrysanthemum, willow, peony, ring, double-ring, rose-gold heart).
   2. GoldenFlower: interactive glowing golden particle flower canvas
      with delicate layered petals, pulsating core, orbiting sparkles,
      pointer reactivity, and smooth petal-expansion explosion sequence.
   ========================================================================== */

(function (global) {
  'use strict';

  const PALETTES = [
    // Champagne Gold (signature)
    ['#fff8df', '#f7df99', '#e8be63', '#f5d280'],
    // Rose Gold & Blush
    ['#fff1f5', '#f9c2d5', '#f094b7', '#f7df99'],
    // Royal Lavender & Gold
    ['#f7f3ff', '#c9b8ff', '#a78bfa', '#f5d98e'],
    // Warm White & Antique Gold
    ['#ffffff', '#fff2cc', '#ffd984', '#e0ac52'],
    // Sunset Rose & Champagne
    ['#ffeef2', '#f7b2c4', '#d8a0ff', '#fff0bf']
  ];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /* ========================================================================
     1. SkyEngine (Stars, Gold Dust & Fireworks)
     ======================================================================== */

  class SkyEngine {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.reducedMotion = Boolean(options.reducedMotion);
      this.onLaunch = options.onLaunch || null;
      this.onExplode = options.onExplode || null;

      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.isMobile = false;

      this.stars = [];
      this.motes = [];
      this.rockets = [];
      this.particles = [];
      this.shockwaves = [];

      // Modes: 'opening' | 'celebration' | 'reveal' | 'wish'
      this.mode = 'opening';
      this.running = false;
      this.rafId = null;
      this.lastTime = 0;
      this.launchTimer = 0;
      this.burstQueue = [];
      this.pendingTimers = [];
      this.maxParticles = 950;

      this.handleResize = this.resize.bind(this);
      this.resize();
      global.addEventListener('resize', this.handleResize, { passive: true });
    }

    resize() {
      const w = global.innerWidth;
      const h = global.innerHeight;
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.width = w;
      this.height = h;
      this.isMobile = w < 640;
      this.maxParticles = this.isMobile ? 540 : 980;

      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this.seedStars();
      this.seedMotes();
    }

    seedStars() {
      const count = this.reducedMotion
        ? (this.isMobile ? 55 : 95)
        : (this.isMobile ? 85 : 155);
      this.stars = [];
      const tints = ['#fff9eb', '#fff0c7', '#e7ddff', '#ffdce8', '#ffffff'];
      for (let i = 0; i < count; i++) {
        this.stars.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: rand(0.55, 2.0),
          alpha: rand(0.22, 0.92),
          twinkleSpeed: rand(0.6, 2.2),
          phase: rand(0, Math.PI * 2),
          color: pick(tints)
        });
      }
    }

    seedMotes() {
      const count = this.reducedMotion ? 10 : (this.isMobile ? 22 : 38);
      this.motes = [];
      for (let i = 0; i < count; i++) {
        this.motes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: rand(1.0, 2.8),
          vy: rand(-10, -24),
          vx: rand(-7, 7),
          phase: rand(0, Math.PI * 2),
          alpha: rand(0.18, 0.62),
          color: Math.random() < 0.7 ? '#f7df99' : '#f8c3d7'
        });
      }
    }

    setMode(mode) {
      this.mode = mode;
      if (mode === 'celebration') {
        this.launchTimer = 0.25;
      } else if (mode === 'reveal') {
        this.launchTimer = 3.2;
      } else if (mode === 'wish') {
        this.launchTimer = 2.0;
      }
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTime = performance.now();
      const loop = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
        this.lastTime = now;
        this.update(dt, now * 0.001);
        this.render(now * 0.001);
        this.rafId = global.requestAnimationFrame(loop);
      };
      this.rafId = global.requestAnimationFrame(loop);
    }

    clearPendingTimers() {
      for (let i = 0; i < this.pendingTimers.length; i++) {
        global.clearTimeout(this.pendingTimers[i]);
      }
      this.pendingTimers = [];
    }

    pause() {
      this.running = false;
      this.clearPendingTimers();
      if (this.rafId) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    reset() {
      this.clearPendingTimers();
      this.rockets = [];
      this.particles = [];
      this.shockwaves = [];
      this.burstQueue = [];
      this.mode = 'opening';
    }

    /* Dramatic golden explosion centered on the touched flower */
    explodeFlowerBurst(cx, cy) {
      const originX = typeof cx === 'number' ? cx : this.width * 0.5;
      const originY = typeof cy === 'number' ? cy : this.height * 0.5;

      // Soft expanding golden shockwave rings
      this.shockwaves.push({ x: originX, y: originY, r: 16, maxR: Math.max(this.width, this.height) * 0.45, alpha: 0.9, color: '#fff3c4' });
      this.shockwaves.push({ x: originX, y: originY, r: 8, maxR: Math.max(this.width, this.height) * 0.3, alpha: 0.7, color: '#f5b4cc' });

      const mainCount = this.isMobile ? 115 : 190;
      const palette = ['#fff9e2', '#f7df99', '#eab95a', '#f7b8cf', '#c9b8ff'];

      for (let i = 0; i < mainCount; i++) {
        const angle = (i / mainCount) * Math.PI * 2 + rand(-0.08, 0.08);
        const speed = rand(140, this.isMobile ? 420 : 620);
        this.spawnParticle({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: rand(1.6, 3.8),
          color: palette[i % palette.length],
          life: rand(1.3, 2.5),
          drag: 0.962,
          gravity: rand(55, 115),
          twinkle: Math.random() < 0.55,
          trail: true
        });
      }

      // Queue celebratory opening fireworks salvo (lush layered sky!)
      const salvoOffsets = [
        { delay: 0.14, x: 0.22, y: 0.26, pattern: 'willow', scale: 1.18 },
        { delay: 0.36, x: 0.78, y: 0.24, pattern: 'chrysanthemum', scale: 1.16 },
        { delay: 0.68, x: 0.50, y: 0.19, pattern: 'heart', scale: 1.08 },
        { delay: 1.02, x: 0.16, y: 0.38, pattern: 'doubleRing', scale: 1.06 },
        { delay: 1.32, x: 0.82, y: 0.36, pattern: 'starburst', scale: 1.12 },
        { delay: 1.65, x: 0.32, y: 0.22, pattern: 'peony', scale: 1.15 }
      ];
      salvoOffsets.forEach((b) => {
        this.burstQueue.push({
          delay: b.delay,
          x: this.width * b.x,
          y: this.height * b.y,
          pattern: b.pattern,
          scale: b.scale
        });
      });
    }

    spawnRocket(targetX, targetY) {
      const startX = typeof targetX === 'number'
        ? targetX + rand(-50, 50)
        : rand(this.width * 0.12, this.width * 0.88);
      const goalY = typeof targetY === 'number'
        ? targetY
        : rand(this.height * 0.12, this.height * 0.46);
      const startY = this.height + 16;
      const dist = startY - goalY;
      const gravity = 280;
      const vy = -Math.sqrt(2 * gravity * dist) * rand(0.98, 1.04);
      const vx = ((typeof targetX === 'number' ? targetX : startX) - startX) * 0.65 + rand(-28, 28);
      const palette = pick(PALETTES);

      this.rockets.push({
        x: startX,
        y: startY,
        vx,
        vy,
        gravity,
        goalY,
        color: palette[0],
        palette,
        trail: [],
        pattern: this.pickPattern(),
        scale: rand(0.82, 1.18)
      });

      if (this.onLaunch && this.mode === 'celebration') {
        const pan = (startX / this.width) * 2 - 1;
        this.onLaunch(pan);
      }
    }

    pickPattern() {
      const r = Math.random();
      if (r < 0.28) return 'chrysanthemum';
      if (r < 0.50) return 'willow';
      if (r < 0.68) return 'peony';
      if (r < 0.84) return 'doubleRing';
      if (r < 0.94) return 'starburst';
      return 'heart';
    }

    explodeAt(x, y, pattern, palette, scale = 1) {
      const pal = palette || pick(PALETTES);
      const pat = pattern || this.pickPattern();
      const densityFactor = this.isMobile ? 0.62 : 1;

      this.shockwaves.push({
        x,
        y,
        r: 4,
        maxR: 62 * scale,
        alpha: 0.42,
        color: pal[0]
      });

      if (pat === 'heart') {
        const count = Math.round(78 * densityFactor);
        const rosePal = ['#fff0f5', '#f9a8c4', '#f472a4', '#f7df99'];
        for (let i = 0; i < count; i++) {
          const t = (i / count) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          const speed = (10.5 + rand(-0.6, 0.7)) * scale;
          this.spawnParticle({
            x,
            y,
            vx: hx * speed,
            vy: hy * speed,
            r: rand(1.6, 2.7),
            color: rosePal[i % rosePal.length],
            life: rand(1.5, 2.2),
            drag: 0.96,
            gravity: 48,
            twinkle: true,
            trail: true
          });
        }
      } else if (pat === 'doubleRing') {
        const outer = Math.round(52 * densityFactor);
        const inner = Math.round(30 * densityFactor);
        for (let i = 0; i < outer; i++) {
          const a = (i / outer) * Math.PI * 2;
          const spd = 210 * scale + rand(-10, 10);
          this.spawnParticle({
            x, y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            r: rand(1.5, 2.4),
            color: pal[0],
            life: rand(1.3, 1.8),
            drag: 0.955,
            gravity: 65,
            twinkle: true,
            trail: true
          });
        }
        for (let i = 0; i < inner; i++) {
          const a = (i / inner) * Math.PI * 2 + 0.1;
          const spd = 115 * scale + rand(-8, 8);
          this.spawnParticle({
            x, y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            r: rand(1.4, 2.3),
            color: pal[2] || pal[1],
            life: rand(1.1, 1.6),
            drag: 0.955,
            gravity: 58,
            twinkle: false,
            trail: true
          });
        }
      } else if (pat === 'willow') {
        const count = Math.round(72 * densityFactor);
        const goldPal = ['#fff8e0', '#f7df99', '#e3b256', '#c99337'];
        for (let i = 0; i < count; i++) {
          const a = rand(0, Math.PI * 2);
          const spd = rand(85, 235) * scale;
          this.spawnParticle({
            x, y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            r: rand(1.3, 2.2),
            color: pick(goldPal),
            life: rand(1.9, 2.9),
            drag: 0.968,
            gravity: 138,
            twinkle: true,
            trail: true
          });
        }
      } else if (pat === 'starburst') {
        const arms = 6;
        const perArm = Math.round(13 * densityFactor);
        for (let arm = 0; arm < arms; arm++) {
          const baseA = (arm / arms) * Math.PI * 2 + rand(-0.1, 0.1);
          for (let j = 1; j <= perArm; j++) {
            const spd = (j / perArm) * 260 * scale;
            this.spawnParticle({
              x, y,
              vx: Math.cos(baseA + rand(-0.07, 0.07)) * spd,
              vy: Math.sin(baseA + rand(-0.07, 0.07)) * spd,
              r: rand(1.5, 2.6),
              color: j % 2 === 0 ? pal[0] : pal[1],
              life: rand(1.1, 1.7),
              drag: 0.958,
              gravity: 78,
              twinkle: true,
              trail: true
            });
          }
        }
      } else {
        // Chrysanthemum / Peony
        const count = Math.round((pat === 'chrysanthemum' ? 84 : 68) * densityFactor);
        for (let i = 0; i < count; i++) {
          const a = rand(0, Math.PI * 2);
          const spd = (pat === 'chrysanthemum' ? rand(120, 265) : rand(65, 225)) * scale;
          this.spawnParticle({
            x, y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            r: rand(1.2, 2.8),
            color: pick(pal),
            life: rand(1.15, 2.05),
            drag: 0.96,
            gravity: pat === 'chrysanthemum' ? 86 : 62,
            twinkle: pat === 'peony' || Math.random() < 0.4,
            trail: pat === 'chrysanthemum'
          });
        }
      }

      if (this.onExplode) {
        const pan = (x / this.width) * 2 - 1;
        const intensity = this.mode === 'celebration' ? scale : scale * 0.4;
        this.onExplode(pan, intensity);
      }
    }

    spawnParticle(cfg) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      this.particles.push({
        x: cfg.x,
        y: cfg.y,
        px: cfg.x,
        py: cfg.y,
        vx: cfg.vx,
        vy: cfg.vy,
        r: cfg.r,
        color: cfg.color,
        life: cfg.life,
        maxLife: cfg.life,
        drag: cfg.drag,
        gravity: cfg.gravity,
        twinkle: cfg.twinkle,
        trail: cfg.trail,
        phase: rand(0, Math.PI * 2)
      });
    }

    update(dt, time) {
      // Gentle floating gold dust motes
      if (!this.reducedMotion) {
        for (let i = 0; i < this.motes.length; i++) {
          const m = this.motes[i];
          m.y += m.vy * dt;
          m.x += (m.vx + Math.sin(time * 0.8 + m.phase) * 9) * dt;
          if (m.y < -12) {
            m.y = this.height + 12;
            m.x = Math.random() * this.width;
          }
          if (m.x < -12) m.x = this.width + 12;
          if (m.x > this.width + 12) m.x = -12;
        }
      }

      // Process queued burst salvo
      for (let i = this.burstQueue.length - 1; i >= 0; i--) {
        const b = this.burstQueue[i];
        b.delay -= dt;
        if (b.delay <= 0) {
          this.explodeAt(b.x, b.y, b.pattern, pick(PALETTES), b.scale || rand(0.96, 1.22));
          this.burstQueue.splice(i, 1);
        }
      }

      // Automatic rhythmic fireworks per stage
      if (!this.reducedMotion && this.mode !== 'opening') {
        this.launchTimer -= dt;
        if (this.launchTimer <= 0) {
          if (this.mode === 'celebration') {
            this.spawnRocket();
            if (Math.random() < 0.34) {
              const id = global.setTimeout(() => {
                this.pendingTimers = this.pendingTimers.filter((t) => t !== id);
                if (this.running && this.mode === 'celebration') this.spawnRocket();
              }, rand(180, 380));
              this.pendingTimers.push(id);
            }
            this.launchTimer = rand(0.85, 1.7);
          } else if (this.mode === 'reveal') {
            this.spawnRocket();
            this.launchTimer = rand(3.6, 5.4);
          } else if (this.mode === 'wish') {
            this.spawnRocket();
            this.launchTimer = rand(2.2, 3.8);
          }
        }
      } else if (this.reducedMotion && this.mode === 'celebration') {
        this.launchTimer -= dt;
        if (this.launchTimer <= 0) {
          this.explodeAt(rand(this.width * 0.2, this.width * 0.8), rand(this.height * 0.16, this.height * 0.38), 'peony', pick(PALETTES), 0.72);
          this.launchTimer = 4.2;
        }
      }

      // Update rockets
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += r.gravity * dt;

        if (r.vy >= -22 || r.y <= r.goalY) {
          this.explodeAt(r.x, r.y, r.pattern, r.palette, r.scale);
          this.rockets.splice(i, 1);
        }
      }

      // Update particles
      const dragPow = dt * 60;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.px = p.x;
        p.py = p.y;
        const damp = Math.pow(p.drag, dragPow);
        p.vx *= damp;
        p.vy *= damp;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      // Update shockwave rings
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const s = this.shockwaves[i];
        s.r += (s.maxR - s.r) * Math.min(1, dt * 5.2);
        s.alpha -= dt * 1.45;
        if (s.alpha <= 0) {
          this.shockwaves.splice(i, 1);
        }
      }
    }

    render(time) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // 1. Twinkling stars
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const tw = this.reducedMotion ? 0.85 : 0.45 + 0.55 * Math.sin(time * s.twinkleSpeed + s.phase);
        ctx.globalAlpha = s.alpha * tw;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Floating golden motes
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        const pulse = this.reducedMotion ? 0.7 : 0.45 + 0.55 * Math.sin(time * 1.4 + m.phase);
        ctx.globalAlpha = m.alpha * pulse;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Shockwave rings & warm burst flash halo
      for (let i = 0; i < this.shockwaves.length; i++) {
        const s = this.shockwaves[i];
        const glowR = s.r * 1.45;
        const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, glowR);
        glow.addColorStop(0, s.color);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = Math.max(0, s.alpha * 0.34);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(s.x, s.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 4. Rising rockets
      for (let i = 0; i < this.rockets.length; i++) {
        const r = this.rockets[i];
        if (r.trail.length > 1) {
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          for (let j = 1; j < r.trail.length; j++) {
            ctx.globalAlpha = (j / r.trail.length) * 0.65;
            ctx.beginPath();
            ctx.moveTo(r.trail[j - 1].x, r.trail[j - 1].y);
            ctx.lineTo(r.trail[j].x, r.trail[j].y);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#fff9e6';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Firework & flower-burst particles (brighter luminous trails)
      ctx.lineCap = 'round';
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const ratio = Math.max(0, p.life / p.maxLife);
        const flicker = p.twinkle ? 0.65 + 0.35 * Math.sin(time * 24 + p.phase) : 1;
        const alpha = Math.pow(ratio, 0.92) * flicker;

        ctx.globalAlpha = Math.min(1, alpha);
        if (p.trail) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.2, p.r * (0.72 + 0.45 * ratio));
          ctx.beginPath();
          ctx.moveTo(p.px, p.py);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.0, p.r * (0.62 + 0.55 * ratio)), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      ctx.globalAlpha = 1;
    }

    destroy() {
      this.pause();
      global.removeEventListener('resize', this.handleResize);
    }
  }

  /* ========================================================================
     2. GoldenFlower (Interactive Magical Firework Flower)
     ======================================================================== */

  class GoldenFlower {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.reducedMotion = Boolean(options.reducedMotion);

      this.size = 520;
      this.cx = this.size / 2;
      this.cy = this.size / 2;

      this.points = [];
      this.orbiters = [];
      this.hovered = false;
      this.hoverAmount = 0;
      this.exploding = false;
      this.explodeProgress = 0;
      this.running = false;
      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;

      this.generateFlowerGeometry();
      this.render(0);
    }

    generateFlowerGeometry() {
      this.points = [];
      this.orbiters = [];

      const layers = [
        // Outer sweeping luminous petals (champagne + faint rose tips)
        { petals: 12, radius: 168, innerR: 28, width: 0.42, perPetal: 24, speed: 0.08, hueSet: ['#f7df99', '#eab95a', '#f7b9cf'] },
        // Mid layered golden lotus petals
        { petals: 10, radius: 122, innerR: 22, width: 0.46, perPetal: 20, speed: -0.11, hueSet: ['#fff3c8', '#f5d47a', '#e3af4f'] },
        // Inner delicate crown petals
        { petals: 8, radius: 78, innerR: 12, width: 0.52, perPetal: 15, speed: 0.14, hueSet: ['#fffbef', '#fff0b8', '#f7d680'] }
      ];

      layers.forEach((layer, layerIdx) => {
        for (let p = 0; p < layer.petals; p++) {
          const baseAngle = (p / layer.petals) * Math.PI * 2 + layerIdx * 0.25;
          // Outline each petal symmetrically with starlight beads
          for (let i = 0; i <= layer.perPetal; i++) {
            const t = i / layer.perPetal; // 0 (center) -> 1 (tip)
            const r = layer.innerR + (layer.radius - layer.innerR) * Math.pow(t, 0.86);
            const curveSpread = Math.sin(t * Math.PI) * layer.width * (1 - t * 0.15);

            // Both petal edges + subtle spine sparkles
            const sides = i === layer.perPetal ? [0] : [-1, 1];
            sides.forEach((side) => {
              const angle = baseAngle + side * curveSpread;
              const isTip = t > 0.84;
              this.points.push({
                baseR: r + rand(-2, 2),
                baseAngle: angle,
                layerIdx,
                layerSpeed: layer.speed,
                size: isTip ? rand(1.9, 3.2) : rand(1.0, 2.2),
                color: isTip ? layer.hueSet[layerIdx === 0 ? 2 : 0] : layer.hueSet[Math.floor(Math.random() * 2)],
                alpha: isTip ? 0.95 : rand(0.42, 0.88),
                phase: rand(0, Math.PI * 2),
                explodeVel: rand(1.0, 1.9),
                explodeSpin: rand(-0.9, 0.9)
              });
            });

            // Delicate inner vein dot
            if (i % 4 === 0 && t > 0.15 && t < 0.88) {
              this.points.push({
                baseR: r,
                baseAngle: baseAngle,
                layerIdx,
                layerSpeed: layer.speed,
                size: rand(0.9, 1.6),
                color: '#fff6d8',
                alpha: rand(0.35, 0.65),
                phase: rand(0, Math.PI * 2),
                explodeVel: rand(0.75, 1.4),
                explodeSpin: rand(-0.6, 0.6)
              });
            }
          }
        }
      });

      // Golden phyllotaxis heart core
      const coreCount = 58;
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < coreCount; i++) {
        const r = Math.sqrt(i / coreCount) * 32;
        const a = i * goldenAngle;
        this.points.push({
          baseR: r,
          baseAngle: a,
          layerIdx: 3,
          layerSpeed: -0.2,
          size: rand(1.4, 2.8),
          color: i < 18 ? '#ffffff' : '#ffeaa3',
          alpha: rand(0.65, 1),
          phase: rand(0, Math.PI * 2),
          explodeVel: rand(1.3, 2.4),
          explodeSpin: rand(-1.2, 1.2)
        });
      }

      // Orbiting firefly sparkles surrounding the flower
      for (let i = 0; i < 28; i++) {
        this.orbiters.push({
          orbitR: rand(178, 232),
          angle: rand(0, Math.PI * 2),
          speed: rand(0.18, 0.48) * (Math.random() < 0.5 ? 1 : -1),
          size: rand(1.2, 2.9),
          color: Math.random() < 0.72 ? '#fff0bd' : '#f7b9cf',
          phase: rand(0, Math.PI * 2)
        });
      }
    }

    setHovered(flag) {
      this.hovered = Boolean(flag);
    }

    triggerExplosion() {
      if (this.exploding) return;
      this.exploding = true;
      this.explodeProgress = 0;
    }

    reset() {
      this.exploding = false;
      this.explodeProgress = 0;
      this.hovered = false;
      this.hoverAmount = 0;
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTime = performance.now();
      const loop = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
        this.lastTime = now;
        this.elapsed += dt;

        // Smooth hover interpolation
        const targetHover = this.hovered ? 1 : 0;
        this.hoverAmount += (targetHover - this.hoverAmount) * Math.min(1, dt * 6);

        if (this.exploding) {
          this.explodeProgress = Math.min(1, this.explodeProgress + dt * 1.45);
        }

        this.render(this.elapsed);
        this.rafId = global.requestAnimationFrame(loop);
      };
      this.rafId = global.requestAnimationFrame(loop);
    }

    pause() {
      this.running = false;
      if (this.rafId) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    render(t) {
      const ctx = this.ctx;
      const cx = this.cx;
      const cy = this.cy;
      ctx.clearRect(0, 0, this.size, this.size);

      const motion = this.reducedMotion ? 0.15 : 1;
      const breath = 1 + Math.sin(t * 1.65) * 0.032 * motion + this.hoverAmount * 0.06;
      const ep = this.explodeProgress;
      const epEase = 1 - Math.pow(1 - ep, 3);
      const fadeOut = this.exploding ? Math.max(0, 1 - ep * 1.12) : 1;

      if (fadeOut <= 0.005) return;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Soft luminous center bloom
      const glowR = (96 + Math.sin(t * 2.1) * 10 * motion + this.hoverAmount * 28) * (1 + epEase * 1.8);
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, glowR);
      grad.addColorStop(0, `rgba(255, 250, 224, ${(0.58 + this.hoverAmount * 0.25) * fadeOut})`);
      grad.addColorStop(0.32, `rgba(247, 214, 128, ${(0.34 + this.hoverAmount * 0.18) * fadeOut})`);
      grad.addColorStop(0.65, `rgba(245, 180, 204, ${(0.14) * fadeOut})`);
      grad.addColorStop(1, 'rgba(245, 180, 204, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Draw all delicate light-petal particles
      for (let i = 0; i < this.points.length; i++) {
        const pt = this.points[i];
        const rot = pt.layerSpeed * t * motion + epEase * pt.explodeSpin * 0.85;
        const r = pt.baseR * breath + epEase * (170 * pt.explodeVel);
        const angle = pt.baseAngle + rot;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;

        const twinkle = this.reducedMotion ? 0.9 : 0.62 + 0.38 * Math.sin(t * 2.8 + pt.phase);
        const boost = 1 + this.hoverAmount * 0.32 + epEase * 0.55;
        ctx.globalAlpha = Math.min(1, pt.alpha * twinkle * boost * fadeOut);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(x, y, pt.size * (1 + epEase * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw orbiting sparkles around flower
      for (let i = 0; i < this.orbiters.length; i++) {
        const o = this.orbiters[i];
        const angle = o.angle + o.speed * t * motion;
        const r = o.orbitR + Math.sin(t * 1.4 + o.phase) * 7 * motion + epEase * 120;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        const tw = 0.35 + 0.65 * Math.sin(t * 3.1 + o.phase);

        ctx.globalAlpha = tw * 0.85 * fadeOut;
        ctx.fillStyle = o.color;
        ctx.beginPath();
        ctx.arc(x, y, o.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }

  global.SkyEngine = SkyEngine;
  global.GoldenFlower = GoldenFlower;
})(window);
