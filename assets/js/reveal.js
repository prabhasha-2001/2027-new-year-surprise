/* ==========================================================================
   assets/js/reveal.js
   Interactive Scratch-to-Reveal Canvas (Stage 3)
   - Gorgeous cosmic velvet-gold frosted layer painted onto HTML Canvas
   - Smooth interpolated destination-out erasing for touch, mouse & stylus
   - Sparkling golden brush-tip particles on a dedicated overlay canvas
   - Accurate DPR-aware coordinates & touch-action: none scroll lock
   - Fast throttled coverage sampling (~45% threshold auto-reveals)
   ========================================================================== */

(function (global) {
  'use strict';

  class ScratchReveal {
    constructor(options) {
      this.canvas = options.canvas;
      this.sparkleCanvas = options.sparkleCanvas;
      this.overlayEl = options.overlayEl;
      this.onProgress = options.onProgress || null;
      this.onReveal = options.onReveal || null;
      this.onScratchSound = options.onScratchSound || null;
      this.threshold = typeof options.threshold === 'number' ? options.threshold : 0.45;
      this.reducedMotion = Boolean(options.reducedMotion);

      this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
      this.sCtx = this.sparkleCanvas ? this.sparkleCanvas.getContext('2d') : null;

      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.isDrawing = false;
      this.lastPoint = null;
      this.revealed = false;
      this.active = false;
      this.lastCheckTime = 0;
      this.strokeCount = 0;
      this.sparkles = [];
      this.sparkleRaf = null;
      this.lastSparkleTime = 0;
      this.maxProgress = 0;

      // Tiny offscreen canvas for fast, low-memory scratch progress sampling
      this.sampleSize = 64;
      this.sampleCanvas = document.createElement('canvas');
      this.sampleCanvas.width = this.sampleSize;
      this.sampleCanvas.height = this.sampleSize;
      this.sampleCtx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });

      this.onPointerDown = this.handlePointerDown.bind(this);
      this.onPointerMove = this.handlePointerMove.bind(this);
      this.onPointerUp = this.handlePointerUp.bind(this);
      this.onTouchBlock = (e) => {
        if (this.active && !this.revealed) e.preventDefault();
      };
      this.onResize = this.handleResize.bind(this);

      this.bindEvents();
    }

    bindEvents() {
      this.canvas.addEventListener('pointerdown', this.onPointerDown);
      this.canvas.addEventListener('pointermove', this.onPointerMove);
      this.canvas.addEventListener('pointerup', this.onPointerUp);
      this.canvas.addEventListener('pointercancel', this.onPointerUp);
      this.canvas.addEventListener('pointerleave', this.onPointerUp);
      // Extra scroll-lock safety for older iOS Safari builds
      this.canvas.addEventListener('touchstart', this.onTouchBlock, { passive: false });
      this.canvas.addEventListener('touchmove', this.onTouchBlock, { passive: false });
      global.addEventListener('resize', this.onResize, { passive: true });
    }

    activate() {
      this.active = true;
      this.setupCanvas();
    }

    reset() {
      this.revealed = false;
      this.isDrawing = false;
      this.lastPoint = null;
      this.maxProgress = 0;
      this.strokeCount = 0;
      this.sparkles = [];
      if (this.overlayEl) {
        this.overlayEl.classList.remove('is-cleared');
      }
      if (this.onProgress) {
        this.onProgress(0);
      }
      if (this.active) {
        this.setupCanvas();
      }
    }

    handleResize() {
      if (!this.active || this.revealed) return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      // Only repaint if dimensions changed meaningfully (prevents accidental mobile URL-bar wipes)
      if (Math.abs(rect.width - this.width) > 24 || Math.abs(rect.height - this.height) > 60) {
        this.maxProgress = 0;
        if (this.onProgress) this.onProgress(0);
        this.setupCanvas();
      }
    }

    setupCanvas() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      this.width = Math.round(rect.width);
      this.height = Math.round(rect.height);
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);

      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      if (this.sparkleCanvas && this.sCtx) {
        this.sparkleCanvas.width = Math.round(this.width * this.dpr);
        this.sparkleCanvas.height = Math.round(this.height * this.dpr);
        this.sCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      }

      this.paintMagicalLayer();
    }

    paintMagicalLayer() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;

      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);

      // Rich deep plum/indigo satin base with champagne sheen
      const baseGrad = ctx.createLinearGradient(0, 0, w, h);
      baseGrad.addColorStop(0, '#2e1a58');
      baseGrad.addColorStop(0.28, '#1f1240');
      baseGrad.addColorStop(0.55, '#462666');
      baseGrad.addColorStop(0.82, '#221445');
      baseGrad.addColorStop(1, '#3b2059');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);

      // Diagonal champagne-gold shimmer ribbon across veil
      const sheen = ctx.createLinearGradient(0, h * 0.12, w, h * 0.88);
      sheen.addColorStop(0, 'rgba(244, 216, 140, 0)');
      sheen.addColorStop(0.32, 'rgba(244, 216, 140, 0.22)');
      sheen.addColorStop(0.5, 'rgba(255, 245, 214, 0.34)');
      sheen.addColorStop(0.68, 'rgba(245, 180, 204, 0.22)');
      sheen.addColorStop(1, 'rgba(244, 216, 140, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);

      // Soft rose & lavender radial nebula clouds
      const roseGlow = ctx.createRadialGradient(w * 0.22, h * 0.26, 8, w * 0.22, h * 0.26, w * 0.65);
      roseGlow.addColorStop(0, 'rgba(245, 180, 204, 0.22)');
      roseGlow.addColorStop(1, 'rgba(245, 180, 204, 0)');
      ctx.fillStyle = roseGlow;
      ctx.fillRect(0, 0, w, h);

      const goldGlow = ctx.createRadialGradient(w * 0.78, h * 0.72, 10, w * 0.78, h * 0.72, w * 0.65);
      goldGlow.addColorStop(0, 'rgba(244, 216, 140, 0.24)');
      goldGlow.addColorStop(1, 'rgba(244, 216, 140, 0)');
      ctx.fillStyle = goldGlow;
      ctx.fillRect(0, 0, w, h);

      // Delicate inner hairline frame
      ctx.strokeStyle = 'rgba(244, 216, 140, 0.35)';
      ctx.lineWidth = 1;
      this.roundRect(ctx, 18, 18, w - 36, h - 36, 18);
      ctx.stroke();

      // Scatter shimmering gold dust stars across the veil
      for (let i = 0; i < 110; i++) {
        const sx = Math.random() * w;
        const sy = Math.random() * h;
        const sr = 0.6 + Math.random() * 1.9;
        ctx.fillStyle = i % 5 === 0
          ? 'rgba(249, 198, 218, 0.75)'
          : 'rgba(255, 243, 204, 0.78)';
        ctx.globalAlpha = 0.22 + Math.random() * 0.72;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Central four-point magical sparkle emblem
      this.drawStarEmblem(ctx, w * 0.5, h * 0.43, 22, '#fff1c2');
      this.drawStarEmblem(ctx, w * 0.5 - 40, h * 0.40, 7, '#f5b4cc');
      this.drawStarEmblem(ctx, w * 0.5 + 42, h * 0.46, 8, '#f4d88c');

      // Inviting shimmering text prompt directly on the scratch veil
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = '#fff6db';
      ctx.font = '500 22px "Cormorant Garamond", Georgia, serif';
      ctx.shadowColor = 'rgba(244, 216, 140, 0.5)';
      ctx.shadowBlur = 14;
      ctx.fillText('Swipe away the magic', w * 0.5, h * 0.55);

      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(244, 216, 140, 0.85)';
      ctx.font = '500 11px "DM Sans", sans-serif';
      ctx.fillText('✨  SCRATCH HERE  ✨', w * 0.5, h * 0.61);

      // Prepare for smooth erasing
      ctx.globalCompositeOperation = 'destination-out';
    }

    drawStarEmblem(ctx, cx, cy, r, color) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
      ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
      ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
      ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    getLocalCoords(event) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
      };
    }

    handlePointerDown(event) {
      if (!this.active || this.revealed) return;
      event.preventDefault();
      try {
        this.canvas.setPointerCapture(event.pointerId);
      } catch (_) {}
      this.isDrawing = true;
      const pt = this.getLocalCoords(event);
      this.lastPoint = pt;
      this.eraseAt(pt.x, pt.y);
      this.spawnBrushSparkles(pt.x, pt.y, 6);
      if (this.onScratchSound) this.onScratchSound();
    }

    handlePointerMove(event) {
      if (!this.isDrawing || !this.active || this.revealed) return;
      event.preventDefault();
      const pt = this.getLocalCoords(event);
      const from = this.lastPoint || pt;
      this.eraseStroke(from, pt);
      this.lastPoint = pt;
      this.strokeCount += 1;

      if (this.strokeCount % 2 === 0) {
        this.spawnBrushSparkles(pt.x, pt.y, 3);
      }
      if (this.onScratchSound) this.onScratchSound();

      const now = performance.now();
      if (now - this.lastCheckTime > 120) {
        this.lastCheckTime = now;
        this.checkProgress();
      }
    }

    handlePointerUp(event) {
      if (!this.isDrawing) return;
      this.isDrawing = false;
      this.lastPoint = null;
      if (event && event.pointerId !== undefined) {
        try {
          if (this.canvas.hasPointerCapture(event.pointerId)) {
            this.canvas.releasePointerCapture(event.pointerId);
          }
        } catch (_) {}
      }
      if (!this.revealed) {
        this.checkProgress();
      }
    }

    eraseAt(x, y) {
      const ctx = this.ctx;
      const radius = Math.max(28, Math.min(42, this.width * 0.088));
      ctx.globalCompositeOperation = 'destination-out';
      const grad = ctx.createRadialGradient(x, y, radius * 0.35, x, y, radius);
      grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      grad.addColorStop(0.75, 'rgba(0, 0, 0, 0.92)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    eraseStroke(from, to) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.hypot(dx, dy);
      const step = 10;
      const steps = Math.max(1, Math.ceil(dist / step));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        this.eraseAt(from.x + dx * t, from.y + dy * t);
      }
    }

    checkProgress() {
      if (this.revealed || this.width < 10 || this.height < 10 || !this.sampleCtx) return;

      let img;
      try {
        // Downsample onto a tiny 64×64 canvas instead of reading a multi-MB Retina buffer
        this.sampleCtx.clearRect(0, 0, this.sampleSize, this.sampleSize);
        this.sampleCtx.drawImage(this.canvas, 0, 0, this.sampleSize, this.sampleSize);
        img = this.sampleCtx.getImageData(0, 0, this.sampleSize, this.sampleSize);
      } catch (_) {
        return;
      }

      const data = img.data;
      const total = this.sampleSize * this.sampleSize;
      let transparent = 0;

      for (let i = 3; i < data.length; i += 4) {
        if (data[i] < 110) transparent += 1;
      }

      if (total === 0) return;
      const ratio = transparent / total;
      if (ratio > this.maxProgress) {
        this.maxProgress = ratio;
      }

      if (this.onProgress) {
        this.onProgress(Math.min(1, this.maxProgress / this.threshold));
      }

      if (this.maxProgress >= this.threshold) {
        this.completeReveal();
      }
    }

    completeReveal() {
      if (this.revealed) return;
      this.revealed = true;
      this.isDrawing = false;
      if (this.onProgress) this.onProgress(1);
      if (this.overlayEl) {
        this.overlayEl.classList.add('is-cleared');
      }
      if (this.onReveal) {
        this.onReveal();
      }
    }

    /* Brush-tip golden sparkle feedback */
    spawnBrushSparkles(x, y, count) {
      if (!this.sCtx || this.reducedMotion) return;
      const colors = ['#fff9e2', '#f7df99', '#f5b4cc', '#c9b8ff'];
      for (let i = 0; i < count; i++) {
        this.sparkles.push({
          x: x + (Math.random() - 0.5) * 26,
          y: y + (Math.random() - 0.5) * 26,
          vx: (Math.random() - 0.5) * 75,
          vy: (Math.random() - 0.5) * 75 - 24,
          r: 1.2 + Math.random() * 2.4,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          color: colors[i % colors.length]
        });
      }
      if (this.sparkles.length > 90) {
        this.sparkles.splice(0, this.sparkles.length - 90);
      }
      if (!this.sparkleRaf) {
        this.lastSparkleTime = performance.now();
        const step = (now) => {
          const dt = Math.min(0.05, (now - this.lastSparkleTime) / 1000);
          this.lastSparkleTime = now;
          this.updateAndDrawSparkles(dt);
          if (this.sparkles.length > 0) {
            this.sparkleRaf = global.requestAnimationFrame(step);
          } else {
            this.sparkleRaf = null;
          }
        };
        this.sparkleRaf = global.requestAnimationFrame(step);
      }
    }

    updateAndDrawSparkles(dt) {
      const ctx = this.sCtx;
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 65 * dt;
        s.life -= dt;
        if (s.life <= 0) {
          this.sparkles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    destroy() {
      this.canvas.removeEventListener('pointerdown', this.onPointerDown);
      this.canvas.removeEventListener('pointermove', this.onPointerMove);
      this.canvas.removeEventListener('pointerup', this.onPointerUp);
      this.canvas.removeEventListener('pointercancel', this.onPointerUp);
      this.canvas.removeEventListener('pointerleave', this.onPointerUp);
      this.canvas.removeEventListener('touchstart', this.onTouchBlock);
      this.canvas.removeEventListener('touchmove', this.onTouchBlock);
      global.removeEventListener('resize', this.onResize);
      if (this.sparkleRaf) {
        global.cancelAnimationFrame(this.sparkleRaf);
        this.sparkleRaf = null;
      }
    }
  }

  global.ScratchReveal = ScratchReveal;
})(window);
