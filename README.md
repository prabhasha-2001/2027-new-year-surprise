# 2027 — A Magical New Year Surprise ✨

A luxury, interactive, mobile-first New Year 2027 greeting website built with pure **HTML5, CSS3, Vanilla JavaScript, HTML Canvas, and the Web Audio API**.

- **100% Free & Static** — Zero backend, zero build tools, zero paid APIs, $0 hosting forever.
- **GitHub Pages Live URL**: [`https://prabhasha-2001.github.io/2027-new-year-surprise/`](https://prabhasha-2001.github.io/2027-new-year-surprise/)
- **Repository**: [`https://github.com/prabhasha-2001/2027-new-year-surprise`](https://github.com/prabhasha-2001/2027-new-year-surprise)
- **WhatsApp & Messenger Friendly** — Open Graph and Twitter Card link preview metadata + instant URL name personalization (`?to=Name&from=YourName`).

---

## Experience Flow

1. **Stage 1 — Magical Opening Screen**: Deep midnight-purple starry sky with a glowing golden particle flower that responds to hover and touch.
2. **Stage 2 — Fireworks & 2027 Celebration**: Touching the flower triggers a golden explosion, animated champagne-gold **2027** typography, staggered **Happy New Year!** reveal, and multi-pattern Canvas fireworks (chrysanthemum, willow, peony, double ring, starburst, and rose-gold heart).
3. **Stage 3 — Interactive Scratch-to-Reveal**: A compact, viewport-friendly glassmorphism card veiled in shimmering plum-and-gold stardust. Swipe with your finger (or drag with a mouse) to erase the layer using `destination-out` compositing. Clearing ~45% automatically unveils the wish with golden sparkles and a magical chime.
4. **Stage 4 — Final New Year Wish Card**: Heartfelt staggered wish card with champagne-gold accents, optional recipient/sender names, and a **Watch Again ↻** button that replays the entire experience cleanly.

---

## Music & Sound Effects (Zero-Cost Audio)

The site includes a **built-in Web Audio API synthesizer** with zero external audio dependencies:

- Dreamy looping **ambient felt-piano / celesta & warm orchestral pad** music with procedural stereo reverb.
- A golden **flower explosion** shimmer burst with ascending harp glissando.
- Soft stereo-panned **firework launch & explosion** sound effects.
- A sparkling **reveal chime** when the scratch overlay clears.
- Gentle crystalline sparkle ticks while scratching.

All audio starts only after the recipient's first interaction, uses a silent-buffer unlock for iOS Safari reliability, includes a floating **Music ON/OFF** toggle + volume slider, remembers the user's preference, and cleans up resources safely on `pagehide`.

### Optional: Use Your Own Royalty-Free MP3

1. Place your `.mp3` file inside `assets/audio/` (for example, `assets/audio/music.mp3`).
2. Open `assets/js/main.js` and set `musicUrl: 'assets/audio/music.mp3'` inside `CONFIG.music`.

If the file is missing or blocked, the site automatically falls back to the built-in Web Audio soundtrack.

---

## Easy Personalization

### Option A — Quick URL Personalization (No Code Edits!)

Add `?to=` and `?from=` to your live link when sharing on WhatsApp or Messenger:

```text
https://prabhasha-2001.github.io/2027-new-year-surprise/?to=Sarah&from=Prabhasha
```

- Both parameters are optional.
- Spaces can be written as `%20` (for example: `?to=Best%20Friend`).
- Special characters are safely rendered using `textContent` (XSS-safe — no HTML injection possible).

### Option B — Edit Default Text in Code

Open **`assets/js/main.js`** and edit the `CONFIG` block at the very top:

- `recipientName` — Default recipient name (leave `''` for none)
- `senderName` — Default sender name (leave `''` for none)
- `openingEyebrow`, `openingHeading`, `openingHint` — Opening screen copy
- `year`, `celebrationHeading`, `celebrationSubtitle` — Stage 2 celebration copy
- `wishParagraphs` — Array of paragraphs displayed on the final wish card
- `scratchThreshold` — Portion of the veil to clear before auto-reveal (`0.45` = 45%)
- `music.enabledByDefault` — Whether music starts automatically after the first tap
- `music.musicUrl` — Optional path to a royalty-free MP3 file

---

## Project Structure

```text
/
├── index.html          # Semantic markup, SEO / Open Graph meta, <noscript> fallback
├── README.md           # Documentation & GitHub Pages deployment guide
└── assets/
    ├── css/
    │   └── style.css   # Mobile-first glassmorphism design & responsive rules
    ├── js/
    │   ├── audio.js    # Web Audio API music & SFX synthesizer
    │   ├── fireworks.js# Starfield, golden flower & multi-pattern fireworks
    │   ├── reveal.js   # Scratch-to-reveal canvas with 64×64 progress sampler
    │   └── main.js     # CONFIG, stage transitions, gestures & replay logic
    ├── audio/
    │   └── .gitkeep
    └── images/
        └── .gitkeep
```

---

## Verified Responsiveness & Testing

Tested in **Google Chrome (Headless)** across all 11 target viewports with personalized names (`?to=Maya&from=Alex`):

- Small phones: `320×568`, `360×800`, `375×812`
- Standard & large phones: `390×844`, `414×896`, `430×932`
- Tablets & laptops: `768×1024`, `1024×768`, `1280×800`
- Desktop monitors: `1440×900`, `1920×1080`

Checks verified: zero console errors, zero failed local asset requests, zero horizontal overflow, no overlapping audio controls or clipped Stage 3 scratch controls, smooth mouse-drag scratching with `64×64` downsampled progress tracking, clean Replay reset, music mute/unmute toggle, and XSS-safe URL parameter handling.

> **Browser note**: Automated testing ran in Google Chrome. Edge, Firefox, iOS Safari, and Android Chrome compatibility optimizations (safe-area insets, `touch-action: none` + `touchmove` prevention, iOS silent-buffer audio unlock, `100dvh` viewport units) are implemented, and opening the live link on a physical phone is recommended for final feel checks.

---

## GitHub Pages Deployment ($0/month)

This repository is already set up for GitHub Pages on branch **`main`**:

1. Open your repository: [`https://github.com/prabhasha-2001/2027-new-year-surprise`](https://github.com/prabhasha-2001/2027-new-year-surprise)
2. Click **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. After 1–2 minutes, visit your live HTTPS URL:
   ```text
   https://prabhasha-2001.github.io/2027-new-year-surprise/
   ```
6. Paste the URL into WhatsApp or Messenger (optionally adding `?to=Name&from=YourName`).

---

## Beginner-Friendly Git Workflow

To save future edits to GitHub safely, run these one at a time inside the project folder:

1. **Check what changed**:
   ```bash
   git status
   ```
2. **Stage the files you want to save**:
   ```bash
   git add index.html assets/ README.md
   ```
3. **Create a saved snapshot (commit)** with a short message:
   ```bash
   git commit -m "chore: personalize greeting message"
   ```
4. **Upload your commit to GitHub**:
   ```bash
   git push origin main
   ```

GitHub Pages automatically republishes your updated live website within 1–2 minutes after each push.

---

## Accessibility & Performance

- Valid ARIA roles (`role="img"` on the scratch canvas, `aria-live` stage announcements, accessible button labels, visible focus rings).
- Respects `prefers-reduced-motion`.
- Includes a keyboard-friendly flow and a **Tap to reveal wish** alternative for users who cannot swipe.
- Uses `requestAnimationFrame`, DPR caps, particle pool limits, a `64×64` offscreen canvas for fast scratch progress checks, and pauses rendering & audio when the tab is hidden.

Made with love ♡
