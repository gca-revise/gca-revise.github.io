// Install prompt: asks students to install GCA Revise as an app, without nagging.
//
// Rules:
//  - Never shown inside the installed app (the page can tell: display-mode "standalone").
//  - Chrome / Edge / Android only offer the install signal when the app is NOT installed, so the
//    button simply never appears for someone who already has it (and returns if they uninstall).
//  - iPhone / iPad Safari gives no signal at all, so there we show a how-to on the Me screen only.
//  - The Me-screen card is always there (outside the installed app): an Install button where the browser
//    offers it, otherwise a short how-to for the browser menu or Safari's Share button.
//  - The banner on the home screen shows every time the site opens until the app is installed;
//    "Not now" hides it for that visit only.
//  - Nothing about installing is stored on the device except that one-visit flag.
const Install = {
  BANNER_KEY: "gca-install-banner", // set for this visit only (sessionStorage) when the student taps Not now
  deferred: null,                   // the browser's "can install" signal, held back until a tap

  hiddenThisVisit() { try { return !!sessionStorage.getItem(this.BANNER_KEY); } catch (e) { return false; } },
  hideForThisVisit() { try { sessionStorage.setItem(this.BANNER_KEY, "1"); } catch (e) { /* private mode */ } },

  // Only "running inside the installed app" counts as installed. Nothing is remembered on the device,
  // so uninstalling the app brings the prompts back (the browser stops offering install while it is installed).
  isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches)
      || window.navigator.standalone === true;
  },
  isIOS() {
    const ua = navigator.userAgent || "";
    return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  },
  installed() { return this.isStandalone(); },

  // "prompt" = one tap installs; "ios" = Share-button how-to; "menu" = browser menu how-to; "" = inside the app.
  mode() {
    if (this.installed()) return "";
    if (this.deferred) return "prompt";
    if (this.isIOS()) return "ios";
    return "menu";
  },

  // The card on the Me screen.
  cardHtml() {
    const mode = this.mode();
    if (!mode) return "";
    const body = mode === "prompt"
      ? `<p>Install GCA Revise on this device. It opens like any other app, with no browser bars, and works even with a weak signal.</p>
         <div class="pills"><button type="button" class="pill primary" data-install-now>Install GCA Revise</button></div>`
      : mode === "ios"
      ? `<p>Add GCA Revise to your Home Screen so it opens like an app. In Safari, tap the <strong>Share</strong> button (the square with an arrow), then <strong>Add to Home Screen</strong>.</p>`
      : `<p>Put GCA Revise on your device so it opens like an app. In your browser, open the menu (the three dots), then tap <strong>Install app</strong> or <strong>Add to Home screen</strong>. If you don't see either, you may already have it installed.</p>`;
    return `<section class="card backup-card" data-install-card><h2>Get the app</h2>${body}</section>`;
  },

  // A bar at the bottom of the home screen, every time the site opens until the app is installed.
  // "Not now" hides it for this visit only. (Not on iPhone, which cannot be prompted.)
  bannerWanted() {
    return !this.installed() && !!this.deferred && !this.hiddenThisVisit();
  },
  syncBanner(onHome) {
    const old = document.getElementById("install-banner");
    if (old) old.remove();
    if (!onHome || !this.bannerWanted()) return;
    const bar = document.createElement("div");
    bar.id = "install-banner";
    bar.className = "card"; // borrows the card look, including dark mode
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Install the app");
    bar.innerHTML = `<span>Install GCA Revise as an app?</span>
      <button type="button" class="pill primary" data-install-now>Install</button>
      <button type="button" class="pill" data-install-not-now>Not now</button>`;
    document.body.appendChild(bar);
  },

  async install() {
    const event = this.deferred;
    if (!event) return;
    this.hideForThisVisit();
    this.deferred = null;
    try {
      event.prompt();
      await event.userChoice;
    } catch (e) { /* the browser refused; nothing to do */ }
    this.refresh();
  },

  refresh() {
    const bar = document.getElementById("install-banner");
    if (bar) bar.remove();
    if (["#/settings"].includes(location.hash) && typeof route === "function") route();
  },

  init() {
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault(); // keep it for our own button
      this.deferred = event;
      this.refresh();
      if (["", "#", "#/"].includes(location.hash) && typeof route === "function") route();
    });
    window.addEventListener("appinstalled", () => {
      this.deferred = null;
      this.refresh();
    });
    try { localStorage.removeItem("gca-install-card"); } catch (e) { /* an older version saved "installed" here; it is no longer used */ }
    document.addEventListener("click", (event) => {
      if (event.target.closest("[data-install-now]")) this.install();
      else if (event.target.closest("[data-install-not-now]")) { this.hideForThisVisit(); this.refresh(); }
    });
  },
};
Install.init();
