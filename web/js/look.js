// Switches for the redesign.
// The new question screens are now on by default (?new=off goes back to the old look).
// Add ?theme=dark to try dark mode (?theme=light to go back).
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
    this.isHome = this.remember("new", "gca-new-look") === "on";
    this.dark = this.isNew && this.remember("theme", "gca-theme") === "dark";
    const root = document.documentElement.classList;
    root.toggle("new-look", this.isNew);
    root.toggle("new-home", this.isHome);
    root.toggle("theme-dark", this.dark);
  },
};
Look.init();
