/* ==========================================================================
   assets/js/main.js
   2027 — A Magical New Year Surprise
   ==========================================================================

   PERSONALIZATION GUIDE (Zero coding experience needed!)
   --------------------------------------------------------------------------
   Edit the values inside CONFIG below to customize this greeting for anyone.
   Leave recipientName or senderName empty ('') if you don't want them shown.
   You can also pass ?to=Name&from=YourName in the URL for quick sharing!
   ========================================================================== */

const CONFIG = {
  // Optional: Name of the person receiving the surprise (e.g., 'Sarah')
  recipientName: '',

  // Optional: Your name (e.g., 'Alex')
  senderName: '',

  // Main opening screen text
  openingEyebrow: 'A LITTLE MAGIC FOR YOU',
  openingHeading: 'Ready for a magical moment?',
  openingHint: 'Touch the glowing flower ✨',

  // Stage 2 celebration headings
  year: '2027',
  celebrationHeading: ['Happy', 'New', 'Year!'],
  celebrationSubtitle: 'May your year sparkle with happiness ✨',

  // Stage 4 heartfelt New Year wish (each string is rendered as a paragraph)
  wishParagraphs: [
    'May 2027 be your beautiful year. ♡',
    'May every sunrise bring you hope, every little moment give you a reason to smile, and every dream bring you one step closer to coming true.',
    'May your days be filled with endless love, peaceful moments, genuine happiness, unexpected blessings, and beautiful memories.',
    'No matter what this year brings, may you always find a reason to smile and the courage to follow your dreams.',
    'Wishing you a magical and wonderful 2027.',
    'With warm wishes, always ♡'
  ],

  // Scratch reveal threshold (0.45 = 45% cleared automatically completes reveal)
  scratchThreshold: 0.45,

  // Background music settings
  music: {
    // Should music start softly after the first touch? (true / false)
    enabledByDefault: true,
    // Optional: put a royalty-free MP3 in assets/audio/ (e.g., 'assets/audio/music.mp3').
    // Leave empty ('') to use the built-in dreamy Web Audio piano & ambient music!
    musicUrl: ''
  }
};

/* ==========================================================================
   Application Controller
   ========================================================================== */

(function () {
  'use strict';

  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  // DOM References
  const body = document.body;
  const announcer = document.getElementById('stage-announcer');
  const explosionFlash = document.getElementById('explosion-flash');

  // Audio UI
  const audioControl = document.getElementById('audio-control');
  const musicToggleBtn = document.getElementById('music-toggle-btn');
  const musicLabel = document.getElementById('music-label');
  const volumeToggleBtn = document.getElementById('volume-toggle-btn');
  const volumeSlider = document.getElementById('volume-slider');

  // Stage 1
  const stageOpening = document.getElementById('stage-opening');
  const openingEyebrow = document.getElementById('opening-eyebrow');
  const openingTitle = document.getElementById('opening-title');
  const openingHint = document.getElementById('opening-hint');
  const flowerStage = document.querySelector('.flower-stage');
  const flowerBtn = document.getElementById('flower-btn');
  const flowerCanvas = document.getElementById('flower-canvas');

  // Stage 2
  const stageCelebration = document.getElementById('stage-celebration');
  const yearDigitsEl = document.getElementById('year-digits');
  const hnyHeading = document.getElementById('hny-heading');
  const celebrationSubtitle = document.getElementById('celebration-subtitle');
  const swipePrompt = document.getElementById('swipe-prompt');

  // Stage 3 & 4
  const stageReveal = document.getElementById('stage-reveal');
  const wishRecipient = document.getElementById('wish-recipient');
  const wishCardTitle = document.getElementById('wish-card-title');
  const wishMessage = document.getElementById('wish-message');
  const wishSender = document.getElementById('wish-sender');
  const scratchOverlay = document.getElementById('scratch-overlay');
  const scratchCanvas = document.getElementById('scratch-canvas');
  const scratchSparkleCanvas = document.getElementById('scratch-sparkle-canvas');
  const scratchProgressBar = document.getElementById('scratch-progressbar');
  const scratchProgressFill = document.getElementById('scratch-progress-fill');
  const scratchProgressLabel = document.getElementById('scratch-progress-label');
  const revealSkipBtn = document.getElementById('reveal-skip-btn');
  const cardSparkleBurst = document.getElementById('card-sparkle-burst');
  const wishActions = document.getElementById('wish-actions');
  const replayBtn = document.getElementById('replay-btn');

  // Runtime state
  let currentStage = 'opening';
  let isTransitioning = false;
  let promptTimer = null;
  let stageTimer = null;
  let extraTimers = [];
  let swipeStartY = null;
  let swipeStartX = null;

  function scheduleTimer(fn, delay) {
    const id = window.setTimeout(() => {
      extraTimers = extraTimers.filter((t) => t !== id);
      fn();
    }, delay);
    extraTimers.push(id);
    return id;
  }

  // Resolve optional URL personalization (?to=...&from=...) safely
  const urlParams = new URLSearchParams(window.location.search);
  const sanitizeName = (raw) => (raw || '').trim().slice(0, 48);
  const recipientName = sanitizeName(urlParams.get('to')) || sanitizeName(CONFIG.recipientName);
  const senderName = sanitizeName(urlParams.get('from')) || sanitizeName(CONFIG.senderName);

  // Initialize Audio Engine
  const audio = new window.SurpriseAudio();
  audio.onStateChange = updateAudioUI;
  audio.configure({
    defaultEnabled: CONFIG.music.enabledByDefault,
    musicUrl: CONFIG.music.musicUrl
  });

  // Initialize Full-Screen Sky & Fireworks Engine
  const skyCanvas = document.getElementById('sky-canvas');
  const sky = new window.SkyEngine(skyCanvas, {
    reducedMotion,
    onLaunch: (pan) => audio.playFireworkLaunch(pan),
    onExplode: (pan, intensity) => audio.playFireworkExplosion(pan, intensity)
  });

  // Initialize Golden Particle Flower
  const flower = new window.GoldenFlower(flowerCanvas, { reducedMotion });

  // Initialize Scratch-to-Reveal Engine
  const scratch = new window.ScratchReveal({
    canvas: scratchCanvas,
    sparkleCanvas: scratchSparkleCanvas,
    overlayEl: scratchOverlay,
    threshold: CONFIG.scratchThreshold,
    reducedMotion,
    onProgress: updateScratchProgress,
    onReveal: handleWishRevealed,
    onScratchSound: () => audio.playScratchSparkle()
  });

  /* ------------------------------------------------------------------------
     Populate Personalized Content (XSS-safe textContent only)
     ------------------------------------------------------------------------ */

  function applyConfig() {
    openingEyebrow.textContent = CONFIG.openingEyebrow;
    openingTitle.textContent = recipientName
      ? `Ready for a magical moment, ${recipientName}?`
      : CONFIG.openingHeading;

    const hintSpan = openingHint.querySelector('.hint-shimmer');
    if (hintSpan) {
      hintSpan.textContent = CONFIG.openingHint.replace(/\s*✨\s*$/u, '');
    }

    // Year digits
    yearDigitsEl.textContent = '';
    String(CONFIG.year).split('').forEach((ch, idx) => {
      const span = document.createElement('span');
      span.className = 'digit';
      span.style.setProperty('--i', idx);
      span.textContent = ch;
      yearDigitsEl.appendChild(span);
    });
    const yearWrap = yearDigitsEl.parentElement;
    if (yearWrap) yearWrap.setAttribute('aria-label', CONFIG.year);

    // Celebration heading words
    hnyHeading.textContent = '';
    CONFIG.celebrationHeading.forEach((word) => {
      const span = document.createElement('span');
      span.textContent = word;
      hnyHeading.appendChild(span);
    });

    celebrationSubtitle.textContent = CONFIG.celebrationSubtitle;

    // Wish card title year
    const yearAccent = wishCardTitle.querySelector('.wish-year-accent');
    if (yearAccent) yearAccent.textContent = CONFIG.year;

    // Recipient
    if (recipientName) {
      wishRecipient.textContent = `Dearest ${recipientName},`;
      wishRecipient.hidden = false;
    } else {
      wishRecipient.hidden = true;
    }

    // Wish message paragraphs
    wishMessage.textContent = '';
    CONFIG.wishParagraphs.forEach((text, idx) => {
      const p = document.createElement('p');
      p.textContent = text;
      p.style.setProperty('--p', idx);
      if (idx === 0) p.classList.add('is-lead');
      if (idx === CONFIG.wishParagraphs.length - 1) p.classList.add('is-signoff');
      wishMessage.appendChild(p);
    });

    // Sender
    if (senderName) {
      wishSender.textContent = `— ${senderName}`;
      wishSender.hidden = false;
    } else {
      wishSender.hidden = true;
    }

    volumeSlider.value = Math.round(audio.volume * 100);
    updateAudioUI({
      enabled: audio.enabled,
      playing: audio.enabled && audio.unlocked,
      volume: audio.volume
    });
  }

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */

  function announce(msg) {
    if (announcer) announcer.textContent = msg;
  }

  function updateAudioUI(state) {
    const isOn = Boolean(state.enabled);
    musicToggleBtn.setAttribute('aria-pressed', String(isOn));
    musicToggleBtn.setAttribute('aria-label', isOn ? 'Turn music off' : 'Turn music on');
    musicLabel.textContent = isOn ? (state.playing ? 'Music On' : 'Music Ready') : 'Music Off';
    if (typeof state.volume === 'number') {
      volumeSlider.value = Math.round(state.volume * 100);
    }
  }

  function setStage(name) {
    currentStage = name;
    body.setAttribute('data-stage', name);

    const isOpening = name === 'opening';
    const isCelebration = name === 'celebration';
    const isRevealOrWish = name === 'reveal' || name === 'wish';

    stageOpening.classList.toggle('is-active', isOpening);
    stageOpening.setAttribute('aria-hidden', String(!isOpening));

    stageCelebration.classList.toggle('is-active', isCelebration);
    stageCelebration.setAttribute('aria-hidden', String(!isCelebration));

    stageReveal.classList.toggle('is-active', isRevealOrWish);
    stageReveal.setAttribute('aria-hidden', String(!isRevealOrWish));
  }

  function clearPendingTimers() {
    if (promptTimer) {
      window.clearTimeout(promptTimer);
      promptTimer = null;
    }
    if (stageTimer) {
      window.clearTimeout(stageTimer);
      stageTimer = null;
    }
    extraTimers.forEach((id) => window.clearTimeout(id));
    extraTimers = [];
  }

  /* ------------------------------------------------------------------------
     Stage 1 -> Stage 2: Touching the Glowing Flower
     ------------------------------------------------------------------------ */

  function handleFlowerActivate() {
    if (currentStage !== 'opening' || isTransitioning) return;
    isTransitioning = true;

    // Unlock audio on the very first user gesture
    audio.unlock();
    audio.playFlowerExplosion();

    // Locate flower center in viewport coordinates for seamless burst origin
    const rect = flowerBtn.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;

    flowerStage.classList.add('is-exploding');
    flower.triggerExplosion();

    // Soft golden light flash
    if (!reducedMotion) {
      explosionFlash.classList.add('is-flashing');
      window.setTimeout(() => explosionFlash.classList.remove('is-flashing'), 140);
    }

    // Launch main flower particle explosion + fireworks salvo
    window.setTimeout(() => {
      sky.explodeFlowerBurst(cx, cy);
      sky.setMode('celebration');
    }, 180);

    // Smooth cross-fade into Stage 2
    stageTimer = window.setTimeout(() => {
      flower.pause();
      setStage('celebration');
      announce(`Happy New Year ${CONFIG.year}! Swipe up to reveal your wish.`);
      isTransitioning = false;

      // Show "Swipe up to reveal your wish" prompt after main celebration lands
      promptTimer = window.setTimeout(() => {
        if (currentStage === 'celebration') {
          swipePrompt.classList.add('is-visible');
        }
      }, reducedMotion ? 700 : 3000);
    }, 620);
  }

  /* ------------------------------------------------------------------------
     Stage 2 -> Stage 3: Swipe Up / Prompt to Scratch-to-Reveal
     ------------------------------------------------------------------------ */

  function goToRevealStage() {
    if (currentStage !== 'celebration' || isTransitioning) return;
    isTransitioning = true;
    clearPendingTimers();

    audio.unlock();
    sky.setMode('reveal');
    setStage('reveal');
    announce('Something special is waiting for you. Swipe your finger across the card to clear the magic.');

    // Give layout a frame so scratch canvas measures its crisp rendered bounds
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        scratch.activate();
        isTransitioning = false;
      });
    });
  }

  // Natural swipe-up gesture on Stage 2
  function handleStage2TouchStart(e) {
    if (currentStage !== 'celebration' || !e.touches || e.touches.length === 0) return;
    swipeStartY = e.touches[0].clientY;
    swipeStartX = e.touches[0].clientX;
  }

  function handleStage2TouchEnd(e) {
    if (currentStage !== 'celebration' || swipeStartY === null || !e.changedTouches || e.changedTouches.length === 0) return;
    const endY = e.changedTouches[0].clientY;
    const endX = e.changedTouches[0].clientX;
    const dy = swipeStartY - endY;
    const dx = Math.abs(swipeStartX - endX);
    swipeStartY = null;
    swipeStartX = null;

    if (dy > 46 && dy > dx) {
      goToRevealStage();
    }
  }

  function handleStage2Wheel(e) {
    if (currentStage !== 'celebration') return;
    if (e.deltaY > 28) {
      goToRevealStage();
    }
  }

  /* ------------------------------------------------------------------------
     Stage 3 -> Stage 4: Scratch Progress & Reveal Celebration
     ------------------------------------------------------------------------ */

  function updateScratchProgress(normalized) {
    const pct = Math.round(normalized * 100);
    scratchProgressFill.style.width = `${pct}%`;
    scratchProgressBar.setAttribute('aria-valuenow', String(pct));
    if (pct === 0) {
      scratchProgressLabel.textContent = 'Clear the shimmer to unveil your message';
    } else if (pct < 100) {
      scratchProgressLabel.textContent = `Magic revealed: ${pct}%`;
    } else {
      scratchProgressLabel.textContent = 'Revealed ✨';
    }
  }

  function triggerCardSparkleBurst() {
    if (reducedMotion || !cardSparkleBurst) return;
    cardSparkleBurst.textContent = '';
    const colors = ['#fff9e2', '#f7df99', '#f5b4cc', '#c9b8ff', '#ffffff'];
    const count = window.innerWidth < 520 ? 22 : 34;

    for (let i = 0; i < count; i++) {
      const star = document.createElement('span');
      star.className = 'burst-star';
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const dist = 140 + Math.random() * 190;
      star.style.setProperty('--tx', `${Math.round(Math.cos(angle) * dist)}px`);
      star.style.setProperty('--ty', `${Math.round(Math.sin(angle) * dist)}px`);
      star.style.setProperty('--sz', `${4 + Math.random() * 6}px`);
      star.style.setProperty('--col', colors[i % colors.length]);
      star.style.setProperty('--dur', `${0.85 + Math.random() * 0.55}s`);
      cardSparkleBurst.appendChild(star);
    }

    scheduleTimer(() => {
      cardSparkleBurst.textContent = '';
    }, 1600);
  }

  function handleWishRevealed() {
    if (currentStage === 'wish') return;
    setStage('wish');
    stageReveal.classList.add('is-revealed');
    wishActions.setAttribute('aria-hidden', 'false');
    sky.setMode('wish');

    audio.playRevealChime();
    triggerCardSparkleBurst();

    // Launch a celebratory rose-gold heart & golden willow gently behind the card
    if (!reducedMotion) {
      scheduleTimer(() => {
        if (currentStage === 'wish') {
          sky.explodeAt(window.innerWidth * 0.22, window.innerHeight * 0.2, 'willow', ['#fff8df', '#f7df99', '#e8be63'], 0.9);
        }
      }, 260);
      scheduleTimer(() => {
        if (currentStage === 'wish') {
          sky.explodeAt(window.innerWidth * 0.78, window.innerHeight * 0.22, 'peony', ['#fff1f5', '#f9c2d5', '#f7df99'], 0.9);
        }
      }, 540);
    }

    announce('Your New Year 2027 wish is revealed.');
  }

  /* ------------------------------------------------------------------------
     Replay Complete Experience
     ------------------------------------------------------------------------ */

  function replayExperience() {
    clearPendingTimers();
    isTransitioning = false;

    // Scroll safely back to top
    window.scrollTo({ top: 0, behavior: 'instant' });

    // Reset Stage 1 flower
    flowerStage.classList.remove('is-exploding');
    flower.reset();
    flower.start();

    // Reset Stage 2 swipe prompt & re-trigger digit animations cleanly
    swipePrompt.classList.remove('is-visible');

    // Reset Stage 3 & 4 card & scratch overlay
    stageReveal.classList.remove('is-revealed');
    wishActions.setAttribute('aria-hidden', 'true');
    cardSparkleBurst.textContent = '';
    scratch.reset();

    // Reset sky & audio phrase position (keep user's mute/volume preference!)
    sky.reset();
    audio.reset();

    setStage('opening');
    announce('Replaying the 2027 magical surprise. Touch the glowing flower to begin.');
  }

  /* ------------------------------------------------------------------------
     Event Listeners
     ------------------------------------------------------------------------ */

  // Flower interactions (hover glow + click/touch)
  flowerBtn.addEventListener('pointerenter', () => flower.setHovered(true));
  flowerBtn.addEventListener('pointerleave', () => flower.setHovered(false));
  flowerBtn.addEventListener('focus', () => flower.setHovered(true));
  flowerBtn.addEventListener('blur', () => flower.setHovered(false));
  flowerBtn.addEventListener('click', handleFlowerActivate);

  // Stage 2 progression (swipe up, click prompt, wheel, arrow/enter key)
  swipePrompt.addEventListener('click', goToRevealStage);
  stageCelebration.addEventListener('touchstart', handleStage2TouchStart, { passive: true });
  stageCelebration.addEventListener('touchend', handleStage2TouchEnd, { passive: true });
  stageCelebration.addEventListener('wheel', handleStage2Wheel, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (currentStage === 'celebration' && (e.key === 'ArrowUp' || e.key === 'PageDown')) {
      e.preventDefault();
      goToRevealStage();
    }
  });

  // Accessible fallback reveal button on Stage 3
  revealSkipBtn.addEventListener('click', () => {
    audio.unlock();
    scratch.completeReveal();
  });

  // Replay button on Stage 4
  replayBtn.addEventListener('click', replayExperience);

  // Floating audio controls
  musicToggleBtn.addEventListener('click', () => {
    audio.toggle();
  });

  volumeToggleBtn.addEventListener('click', () => {
    const isOpen = audioControl.classList.toggle('is-volume-open');
    volumeToggleBtn.setAttribute('aria-expanded', String(isOpen));
  });

  volumeSlider.addEventListener('input', (e) => {
    const val = Number(e.target.value) / 100;
    audio.setVolume(val);
    if (val > 0 && !audio.enabled) {
      audio.setEnabled(true);
    }
  });

  // Close volume slider when clicking outside
  document.addEventListener('pointerdown', (e) => {
    if (!audioControl.contains(e.target) && audioControl.classList.contains('is-volume-open')) {
      audioControl.classList.remove('is-volume-open');
      volumeToggleBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // Performance: pause animations & music loop cleanly when tab is hidden
  document.addEventListener('visibilitychange', () => {
    const hidden = document.hidden;
    if (hidden) {
      sky.pause();
      flower.pause();
    } else {
      sky.start();
      if (currentStage === 'opening') {
        flower.start();
      }
    }
    audio.handleVisibilityChange(hidden);
  });

  // Clean up on page unload (preserve audio context if browser uses bfcache)
  window.addEventListener('pagehide', (e) => {
    clearPendingTimers();
    sky.pause();
    flower.pause();
    if (e.persisted) {
      audio.stopMusic();
    } else {
      audio.destroy();
    }
  });

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */

  applyConfig();
  sky.start();
  flower.start();
})();
