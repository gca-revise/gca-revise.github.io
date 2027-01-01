// Switches for the redesign.
// The new look (question screens, home screen, worlds, tab bar) is on for everyone (9 Dec).
// ?new=off goes back to the old look on that device (?new=on turns it back on).
// Add ?theme=dark to try dark mode (?theme=light to go back).
// ?mockup=off switches off the picture look on that device (see init for the other values).
// The choice is remembered on this device, so it stays on while you move around the app.
const Look = {
  remember(param, key) {
    const value = new URLSearchParams(location.search).get(param);
    try {
      if (value) localStorage.setItem(key, value);
      return localStorage.getItem(key) || "";
    } catch (e) {
      return value || "";
    }
  },
  init() {
    this.isNew = this.remember("new", "gca-new-look") !== "off";
    this.isHome = this.isNew;
    this.dark = this.isNew && this.remember("theme", "gca-theme") === "dark";
    const root = document.documentElement.classList;
    root.toggle("new-look", this.isNew);
    root.toggle("new-home", this.isHome);
    root.toggle("theme-dark", this.dark);
    root.toggle("reduce-motion", this.reduceMotion());
    // The picture look (mockup.js, mockup.css): on for everyone. NEW_PICTURES: false switches it off for everyone;
    // ?mockup=off switches it off on one device. ?mockup=on also shows the avatar and text-page trials there,
    // and ?mockup=live goes back to what students see.
    const choice = this.remember("mockup", "gca-mockup");
    this.mockup = this.isNew && choice !== "off" && (this.NEW_PICTURES || choice === "on");
    this.trialOn = this.isNew && choice === "on";
    root.toggle("mockup", this.mockup);
    root.toggle("mockup-trial", this.trialOn);
  },

  NEW_PICTURES: true,
  detailed() { return !!this.mockup; },
  trial() { return !!this.trialOn; },

  setDark(on) {
    try { localStorage.setItem("gca-theme", on ? "dark" : "light"); } catch (e) {}
    this.dark = this.isNew && !!on;
    document.documentElement.classList.toggle("theme-dark", this.dark);
  },

  reduceMotion() {
    try {
      const saved = localStorage.getItem("gca-reduce-motion");
      if (saved === "on") return true;
      if (saved === "off") return false;
    } catch (e) {}
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  },

  setReduceMotion(on) {
    try { localStorage.setItem("gca-reduce-motion", on ? "on" : "off"); } catch (e) {}
    document.documentElement.classList.toggle("reduce-motion", !!on);
  },
};
Look.init();
