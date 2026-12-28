// Switches for the redesign.
// The new look (question screens, home screen, worlds, tab bar) is on for everyone (9 Dec).
// ?new=off goes back to the old look on that device (?new=on turns it back on).
// Add ?theme=dark to try dark mode (?theme=light to go back).
// ?mockup=on is a trial of a more detailed look, to show people for advice (?mockup=off to leave).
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
    // ?mockup=on shows the trial look (mockup.js) on that device; ?mockup=off leaves it. Off for everyone else.
    this.mockup = this.remember("mockup", "gca-mockup") === "on" && this.isNew;
    root.toggle("mockup", this.mockup);
  },

  detailed() { return !!this.mockup; },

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
