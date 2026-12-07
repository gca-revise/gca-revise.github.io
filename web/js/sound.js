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

  // Play a world sound file (webm with m4a fallback), only if sound is on.
  playFile(name) {
    if (!this.enabled()) return;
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
