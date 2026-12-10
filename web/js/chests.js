// Chests and buzzes (hidden behind ?mix=on, see plan-mixed-lessons.md).
//  - A chest is won for finishing a lesson for the first time (and one more for finishing a set).
//    Tap it to open: 1 to 10 bonus points, or a points boost (x1.5 or x2) for 5 or 10 minutes.
//    Nothing is bought; chests are only earned. Later, avatars could be another prize.
//  - Haptic feedback: a short buzz on phones that support it (answers, chests).
// Chests and the boost are kept on this device only (localStorage), not in the saved progress.

const Haptic = {
  // Only in the mixed lessons for now, and only if the device can buzz. Settings could switch it off later.
  enabled() {
    try {
      return typeof Mix !== "undefined" && Mix.enabled() && !!navigator.vibrate && this.wanted();
    } catch (e) {
      return false;
    }
  },
  // The person's choice (the Settings switch). On unless they turned it off.
  wanted() {
    try { return localStorage.getItem("gca-haptic") !== "off"; } catch (e) { return true; }
  },
  setWanted(on) {
    try { localStorage.setItem("gca-haptic", on ? "on" : "off"); } catch (e) { /* ignore */ }
  },
  // The switch on the Settings screen (shown only while mixed lessons are on).
  buttonHtml() {
    if (typeof Mix === "undefined" || !Mix.enabled()) return "";
    const on = this.wanted();
    const note = navigator.vibrate ? "" : `<p class="hint">This device cannot vibrate (iPhones and most computers cannot), so this switch changes nothing here.</p>`;
    return `<button type="button" class="switch-row" data-haptic-toggle role="switch" aria-checked="${on}">
      <span>Vibration</span><span class="switch" aria-hidden="true"><span></span></span>
      <span class="switch-word">${on ? "On" : "Off"}</span></button>${note}`;
  },
  buzz(pattern) {
    if (!this.enabled()) return;
    try { navigator.vibrate(pattern); } catch (e) { /* a nice extra only */ }
  },
  right() { this.buzz(18); },
  wrong() { this.buzz([45, 60, 45]); },
  milestone() { this.buzz([20, 40, 20, 40, 60]); },
  chest() { this.buzz([25, 40, 25, 40, 90]); },
};

const Chest = {
  COUNT_KEY: "gca-chests",
  BOOST_KEY: "gca-boost",

  // What is in a chest. random() gives a number from 0 up to (not including) 1.
  // About 7 in 10 are points (1 to 10); the rest are a boost.
  roll(random = Math.random) {
    if (random() < 0.7) return { type: "points", n: 1 + Math.floor(random() * 10) };
    return { type: "boost", minutes: random() < 0.5 ? 5 : 10, mult: random() < 0.5 ? 1.5 : 2 };
  },

  // Unopened chests.
  count() {
    try { return Math.max(0, Number(localStorage.getItem(this.COUNT_KEY)) || 0); } catch (e) { return 0; }
  },
  setCount(n) {
    try { localStorage.setItem(this.COUNT_KEY, String(Math.max(0, n))); } catch (e) { /* ignore */ }
  },
  add(n = 1) {
    this.setCount(this.count() + n);
  },

  // The boost that is running now: {mult, until} (until = a time in milliseconds), or null.
  boost(now = Date.now()) {
    try {
      const b = JSON.parse(localStorage.getItem(this.BOOST_KEY) || "null");
      return b && b.until > now && b.mult > 1 ? b : null;
    } catch (e) { return null; }
  },
  // Start a boost, or lengthen / strengthen one that is already running.
  startBoost(minutes, mult, now = Date.now()) {
    const old = this.boost(now);
    const next = { mult: Math.max(mult, old ? old.mult : 1), until: Math.max(now, old ? old.until : 0) + minutes * 60000 };
    try { localStorage.setItem(this.BOOST_KEY, JSON.stringify(next)); } catch (e) { /* ignore */ }
    return next;
  },
  // Points after the boost (rounded up, so a single point is never lost). No boost: unchanged.
  boosted(n, now = Date.now()) {
    const b = this.boost(now);
    return b && n > 0 ? Math.ceil(n * b.mult) : n;
  },

  // Open one chest: take it from the pile, give the prize, say what it was.
  open(random = Math.random) {
    if (this.count() < 1) return null;
    this.setCount(this.count() - 1);
    const prize = this.roll(random);
    if (prize.type === "points") Points.add(prize.n, []);
    else this.startBoost(prize.minutes, prize.mult);
    return prize;
  },

  prizeText(prize) {
    return prize.type === "points"
      ? `<span class="celebrate-num">+${prize.n}</span> bonus ${prize.n === 1 ? "point" : "points"}!`
      : `<span class="celebrate-num">×${prize.mult}</span> points for ${prize.minutes} minutes!`;
  },

  // The little pill shown while a boost runs: "x2 boost, 4 min left".
  boostPill(now = Date.now()) {
    const b = this.boost(now);
    if (!b) return "";
    const left = Math.max(1, Math.ceil((b.until - now) / 60000));
    return `<div class="boost-pill" role="status">⚡ ×${b.mult} points · ${left} min left</div>`;
  },

  chestSvg() {
    return `<svg class="chest-svg" viewBox="0 0 120 100" aria-hidden="true">
      <ellipse cx="60" cy="94" rx="44" ry="5" fill="rgba(0,0,0,.18)"/>
      <rect x="14" y="44" width="92" height="46" rx="6" fill="#8A5A2B" stroke="#4E2F12" stroke-width="3"/>
      <rect x="54" y="44" width="12" height="46" fill="#F5C242" stroke="#4E2F12" stroke-width="2"/>
      <g class="chest-lid"><path d="M14 44 Q14 14 60 14 Q106 14 106 44 Z" fill="#A66B33" stroke="#4E2F12" stroke-width="3"/>
      <rect x="54" y="14" width="12" height="30" fill="#F5C242" stroke="#4E2F12" stroke-width="2"/>
      <circle cx="60" cy="48" r="7" fill="#F5C242" stroke="#4E2F12" stroke-width="2.5"/></g>
    </svg>`;
  },

  // The card on the end-of-lesson screen: tap the chest to open it.
  cardHtml() {
    const n = this.count();
    if (!n) return "";
    return `<section class="chest-card" data-chest-card>
      <button type="button" class="chest-btn" data-chest-open aria-label="Open your chest">${this.chestSvg()}</button>
      <div class="chest-text"><b>${n === 1 ? "You won a chest!" : `You have ${n} chests!`}</b><span>Tap it to open.</span></div>
    </section>`;
  },
};

// Sounds for chests (made in the browser, like the others).
Object.assign(Sound, {
  notes(list, type, gain, tail) {
    if (!this.enabled()) return;
    try {
      const ctx = this.audio();
      if (!ctx) return;
      const start = ctx.currentTime;
      list.forEach(([pitch, delay, length]) => {
        const tone = ctx.createOscillator();
        const volume = ctx.createGain();
        tone.type = type;
        tone.frequency.value = pitch;
        volume.gain.setValueAtTime(0.0001, start + delay);
        volume.gain.exponentialRampToValueAtTime(gain, start + delay + 0.015);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + delay + length);
        tone.connect(volume).connect(ctx.destination);
        tone.start(start + delay);
        tone.stop(start + delay + length + (tail || 0.05));
      });
    } catch (e) { /* a nice extra only */ }
  },
  // The chest rattles, then bursts open with a sparkle.
  chestRattle() {
    this.notes([[180, 0, 0.07], [150, 0.09, 0.07], [190, 0.18, 0.07], [160, 0.27, 0.07], [200, 0.36, 0.07]], "square", 0.05);
  },
  chestOpen() {
    this.notes([[523.25, 0, 0.3], [659.25, 0.08, 0.3], [783.99, 0.16, 0.3], [1046.5, 0.24, 0.35], [1318.5, 0.34, 0.35], [1568, 0.44, 0.8]], "triangle", 0.12);
  },
});

// Tap the chest to open it.
document.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-chest-open]");
  if (!btn || btn.dataset.busy) return;
  const card = btn.closest("[data-chest-card]");
  btn.dataset.busy = "1";
  btn.classList.add("opening");
  Sound.chestRattle();
  Haptic.chest();
  setTimeout(() => {
    const prize = Chest.open();
    if (!prize) { btn.dataset.busy = ""; return; }
    Sound.chestOpen();
    Haptic.chest();
    btn.classList.add("opened");
    Celebrate.display(Chest.prizeText(prize), 40);
    const line = document.querySelector(".points-line");
    if (line) line.innerHTML = `Points this week: <b>${Points.weekly()}</b> · Lifetime: <b>${Points.lifetime()}</b>`;
    if (card) {
      const text = card.querySelector(".chest-text");
      if (text) text.innerHTML = `<b>${prize.type === "points" ? `+${prize.n} bonus ${prize.n === 1 ? "point" : "points"}` : `×${prize.mult} points for ${prize.minutes} minutes`}</b><span>${Chest.count() ? `${Chest.count()} more to open.` : "Nice one!"}</span>`;
      // Another chest waiting? Close the lid again after a moment so it can be tapped.
      if (Chest.count()) {
        setTimeout(() => { btn.classList.remove("opening", "opened"); btn.dataset.busy = ""; }, 1800);
      }
    }
  }, 700);
});

// The Vibration switch on the Settings screen.
document.addEventListener("click", (event) => {
  if (!event.target.closest("[data-haptic-toggle]")) return;
  Haptic.setWanted(!Haptic.wanted());
  if (typeof route === "function") route();
  Haptic.buzz(40);   // a short buzz so they can feel it when it is switched on
});
