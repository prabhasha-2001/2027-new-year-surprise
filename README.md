# 2027 — A Magical New Year Surprise ✨

A luxury, interactive, mobile-first New Year 2027 greeting website built with pure **HTML5, CSS3, Vanilla JavaScript, HTML Canvas, and the Web Audio API**.

- **100% Free & Static** — Zero backend, zero build tools, zero paid APIs, $0 hosting forever.
- **GitHub Pages Ready** — Uses relative asset paths and works directly from a GitHub repository.
- **WhatsApp & Messenger Friendly** — Includes Open Graph link preview metadata and optional URL name personalization (`?to=Name&from=YourName`).

---

## Experience Flow

1. **Stage 1 — Magical Opening Screen**: Deep midnight-purple starry sky with a glowing golden particle flower that responds to hover and touch.
2. **Stage 2 — Fireworks & 2027 Celebration**: Touching the flower triggers a golden explosion, animated champagne-gold **2027** typography, staggered **Happy New Year!** reveal, and multi-pattern Canvas fireworks (chrysanthemum, willow, peony, double ring, starburst, and rose-gold heart).
3. **Stage 3 — Interactive Scratch-to-Reveal**: A glassmorphism card veiled in shimmering plum-and-gold stardust. Swipe with your finger (or drag with a mouse) to physically erase the layer using `destination-out` compositing. Clearing ~45% automatically unveils the wish with golden sparkles and a magical chime.
4. **Stage 4 — Final New Year Wish Card**: Heartfelt staggered wish card with champagne-gold accents, optional recipient/sender names, and a **Watch Again ↻** button that replays the entire experience.

---

## Music & Sound Effects (Zero-Cost Audio)

The site includes a **built-in Web Audio API synthesizer** that creates:

- Dreamy looping **ambient felt-piano / celesta & warm orchestral pad** music with procedural stereo reverb.
- A golden **flower explosion** shimmer burst with ascending harp glissando.
- Soft stereo-panned **firework launch & explosion** sound effects.
- A sparkling **reveal chime** when the scratch overlay clears.
- Gentle crystalline sparkle ticks while scratching.

All audio starts only after the recipient's first interaction, respects browser autoplay rules, includes a floating **Music ON/OFF** toggle + volume slider, and remembers the user's preference.

### Optional: Use Your Own Royalty-Free MP3

If you prefer a custom CC0 / royalty-free music track:

1. Place your `.mp3` file inside `assets/audio/` (for example, `assets/audio/music.mp3`).
2. Open `assets/js/main.js` and set `musicUrl: 'assets/audio/music.mp3'` inside `CONFIG.music`.

If the file is missing or blocked, the site automatically falls back to the built-in Web Audio soundtrack.

---

## Easy Personalization

Open **`assets/js/main.js`** and edit the `CONFIG` block at the very top:

- `recipientName` — Optional recipient name (leave `''` for none)
- `senderName` — Optional sender name (leave `''` for none)
- `openingEyebrow`, `openingHeading`, `openingHint` — Opening screen copy
- `year`, `celebrationHeading`, `celebrationSubtitle` — Stage 2 celebration copy
- `wishParagraphs` — Array of paragraphs displayed on the final wish card
- `scratchThreshold` — Portion of the veil to clear before auto-reveal (`0.45` = 45%)
- `music.enabledByDefault` — Whether music starts automatically after the first tap
- `music.musicUrl` — Optional path to a royalty-free MP3 file

### Quick URL Personalization (No Code Edits!)

You can also personalize any link directly when sharing:

```text
https://YOUR-USERNAME.github.io/YOUR-REPO/?to=Sarah&from=Alex
```

Both `?to=` and `?from=` are optional and safely rendered as plain text.

---

## Project Structure

```text
/
├── index.html
├── README.md
└── assets/
    ├── css/
    │   └── style.css
    ├── js/
    │   ├── main.js
    │   ├── fireworks.js
    │   ├── reveal.js
    │   └── audio.js
    ├── audio/
    │   └── .gitkeep
    └── images/
        └── .gitkeep
```

---

## Free Deployment on GitHub Pages ($0/month)

Follow these exact steps to publish your surprise online:

### 1. Create a GitHub Repository
1. Go to [https://github.com](https://github.com) and sign in (or create a free account).
2. Click the **+** icon in the top-right corner and select **New repository**.
3. Give it a name (for example: `happy-new-year-2027`).
4. Set visibility to **Public** (required for free GitHub Pages).
5. Leave *Initialize with README* unchecked, then click **Create repository**.

### 2. Upload the Project Files
**Option A — Browser Upload (Easiest):**
1. On your new repository page, click **uploading an existing file**.
2. Drag and drop `index.html`, `README.md`, and the entire `assets` folder into the upload area.
3. Click **Commit changes**.

**Option B — Git CLI:**
```bash
git init
git add .
git commit -m "Initial 2027 New Year surprise website"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

### 3. Enable GitHub Pages
1. Open your repository on GitHub and click **Settings**.
2. In the left sidebar, click **Pages**.
3. Under **Build and deployment → Source**, select **Deploy from a branch**.
4. Under **Branch**, select **`main`** and folder **`/ (root)`**.
5. Click **Save**.

### 4. Get Your Live HTTPS URL
1. Wait 1–2 minutes and refresh the **Settings → Pages** screen.
2. GitHub will display your free live HTTPS link:
   ```text
   https://YOUR-USERNAME.github.io/YOUR-REPO/
   ```
3. Open the link on your phone to double-check the animations, scratch card, and sound.

### 5. Share on WhatsApp or Messenger
1. Copy your published HTTPS URL (optionally adding `?to=Name&from=YourName`).
2. Paste it into WhatsApp or Messenger and wait a moment for the preview card to load.
3. Send it with a short teaser like: *"I made a little magic for you for 2027 ✨ Open this when you have a quiet minute!"*

---

## Accessibility & Performance

- Respects `prefers-reduced-motion` for sensitive users.
- Includes a keyboard-accessible flow and a **Tap to reveal wish** alternative for users who cannot swipe.
- Uses `requestAnimationFrame`, DPR caps, particle pool limits, and pauses rendering & audio when the tab is hidden.
- Supports Chrome, Safari (iOS & macOS), Edge, and Firefox across phones, tablets, and desktops.

Made with love ♡
