// A short "ding" for a right answer, made in the browser (no sound file to download).
// The Sound button (at the foot of every screen) turns it on or off; the choice is kept on this device.
const Sound = {
  context: null,

  enabled() {
    return Store.getSound();
  },

  // Browsers only allow sound after a tap or key press, so the sound system starts on first use.
  audio() {
    if (!this.context) {
      const Maker = window.AudioContext || window.webkitAudioContext;
      if (!Maker) return null;
      this.context = new Maker();
    }
    if (this.context.state === "suspended") this.context.resume();
    return this.context;
  },

  // Two quick rising notes, soft enough for a classroom.
  ding() {
    if (!this.enabled()) return;
    try {
      const ctx = this.audio();
      if (!ctx) return;
      const start = ctx.currentTime;
      [[880, 0], [1318.5, 0.1]].forEach(([pitch, delay]) => {
        const tone = ctx.createOscillator();
        const volume = ctx.createGain();
        tone.type = "sine";
        tone.frequency.value = pitch;
        volume.gain.setValueAtTime(0.0001, start + delay);
        volume.gain.exponentialRampToValueAtTime(0.12, start + delay + 0.02);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + delay + 0.45);
        tone.connect(volume).connect(ctx.destination);
        tone.start(start + delay);
        tone.stop(start + delay + 0.5);
      });
    } catch (e) {
      // Sound is a nice extra; carry on without it.
    }
  },

  // A gentle, low two-note tone for a wrong answer, soft enough for a classroom.
  miss() {
    if (!this.enabled()) return;
    try {
      const ctx = this.audio();
      if (!ctx) return;
      const start = ctx.currentTime;
      [[260, 0], [196, 0.1]].forEach(([pitch, delay]) => {
        const tone = ctx.createOscillator();
        const volume = ctx.createGain();
        tone.type = "sine";
        tone.frequency.value = pitch;
        volume.gain.setValueAtTime(0.0001, start + delay);
        volume.gain.exponentialRampToValueAtTime(0.09, start + delay + 0.02);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + delay + 0.25);
        tone.connect(volume).connect(ctx.destination);
        tone.start(start + delay);
        tone.stop(start + delay + 0.3);
      });
    } catch (e) {
      // Sound is a nice extra; carry on without it.
    }
  },

  // A longer rising run of notes for a streak milestone.
  cheer() {
    if (!this.enabled()) return;
    try {
      const ctx = this.audio();
      if (!ctx) return;
      const start = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((pitch, i) => {
        const delay = i * 0.09;
        const tone = ctx.createOscillator();
        const volume = ctx.createGain();
        tone.type = "triangle";
        tone.frequency.value = pitch;
        volume.gain.setValueAtTime(0.0001, start + delay);
        volume.gain.exponentialRampToValueAtTime(0.12, start + delay + 0.02);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + delay + (i === 3 ? 0.9 : 0.35));
        tone.connect(volume).connect(ctx.destination);
        tone.start(start + delay);
        tone.stop(start + delay + 1);
      });
    } catch (e) {
      // Sound is a nice extra; carry on without it.
    }
  },

  // Matching pairs: each pair you get right is a higher note (a major scale), so the round
  // "fills up" as you go. `count` = how many pairs are matched so far (1, 2, 3 ...).
  pair(count) {
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
    this.tones([[scale[Math.min(scale.length - 1, Math.max(0, count - 1))], 0, 0.32]], "triangle", 0.13);
  },

  // The last pair of a round: a bright rising flourish that lands on a held chord.
  roundWin() {
    this.tones([[659.25, 0, 0.3], [783.99, 0.08, 0.3], [1046.5, 0.16, 0.3],
      [1318.5, 0.26, 0.9], [1046.5, 0.26, 0.9], [783.99, 0.26, 0.9]], "triangle", 0.1);
  },

  // A front door bell: a sharp, fast ringing, twice. Returns whether it rang. On its own it stays silent if
  // Sound is off, or if the student has not yet tapped or clicked the page (the browser would hold the ring
  // and play it late). `asked` is a tap on the bell itself, which always rings.
  bell(asked) {
    if (!asked && (!this.enabled() || (navigator.userActivation && !navigator.userActivation.hasBeenActive))) return false;
    const strikes = [0, 0.5].flatMap((from) => Array.from({ length: 7 }, (_, i) => from + i * 0.05));
    this.tones(strikes.flatMap((at) => [[1480, at, 0.14], [2217, at, 0.09]]), "triangle", 0.18, asked);
    return true;
  },

  // Plays a list of [pitch, delay, length] notes.
  tones(list, type, gain, asked) {
    if (!asked && !this.enabled()) return;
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
        tone.stop(start + delay + length + 0.05);
      });
    } catch (e) {
      // Sound is a nice extra; carry on without it.
    }
  },

  // The thunder of the Macbeth page, for the lightning over Frankenstein's garret. Same rules as bell().
  thunder(asked) {
    if (!asked && (!this.enabled() || (navigator.userActivation && !navigator.userActivation.hasBeenActive))) return false;
    this.playFile("thunder", asked);
    return true;
  },

  // Play a world sound file (webm with m4a fallback), only if sound is on.
  playFile(name, asked) {
    if (!asked && !this.enabled()) return;
    try {
      const a = new Audio();
      const ext = a.canPlayType("audio/webm; codecs=opus") ? "webm" : "m4a";
      a.src = `audio/${name}.${ext}`;
      a.volume = 0.55;
      a.play().catch(() => {});
    } catch (e) {
      // Sound is a nice extra; carry on without it.
    }
  },

  // The on/off switch shown on the Settings screen.
  buttonHtml() {
    const on = this.enabled();
    return `<button type="button" class="switch-row" data-sound role="switch" aria-checked="${on}">
      <span>Sound effects</span><span class="switch" aria-hidden="true"><span></span></span>
      <span class="switch-word">${on ? "On" : "Off"}</span></button>`;
  },

  draw() {
    const btn = document.querySelector("[data-sound]");
    if (btn) btn.outerHTML = this.buttonHtml();
  },

  toggle() {
    Store.setSound(!this.enabled());
    this.draw();
    this.ding();  // plays only if sound was just turned on, so the student hears what it sounds like
  },
};
