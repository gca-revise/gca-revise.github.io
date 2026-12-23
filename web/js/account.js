// Optional sign-in (school email + a password the teacher hands out), so progress follows a
// student from computer to computer. Accounts are made by the teacher with make_accounts.py;
// nobody can sign up on the site.
// On for everyone (switched on 28 Nov 2026). Signing in is optional: without it, progress is
// saved on the device as before.
// The key below is the public (publishable) one; it is safe to keep in the repo.
const Account = {
  URL: "https://flfywjedhwbvdiukvkoo.supabase.co",
  KEY: "sb_publishable_Sc4qcjCbhrzajryE78W8eA_EZ0dI7NS",
  MIN_PASSWORD: 10,

  client: null,
  user: null,
  message: "",
  pushTimer: null,
  syncedFor: "",        // the account whose saved progress has been joined with this device's (see pullAndMerge)
  pulling: null,
  leaveAnyway: false,   // set when a sign-out could not save: the next tap signs out regardless

  // Whose progress is on this device (the account id), or "" if it was made without signing in.
  OWNER_KEY: "gca-revise-owner",
  owner() {
    try { return localStorage.getItem(this.OWNER_KEY) || ""; } catch (e) { return ""; }
  },
  setOwner(id) {
    try {
      if (id) localStorage.setItem(this.OWNER_KEY, id);
      else localStorage.removeItem(this.OWNER_KEY);
    } catch (e) { /* saving is blocked: nothing is kept on this device anyway */ }
  },
  // The progress on this device that may be joined to account `id`: work done without signing in, or
  // that person's own. Someone else's (their session ended without signing out) is never mixed in.
  localFor(id, owner = this.owner()) {
    return owner && owner !== id ? {} : Store.load();
  },

  // Redraw after progress has loaded, but never in the middle of a question.
  redraw() {
    if (typeof route !== "function") return;
    const busy = typeof run !== "undefined" && run && run.phase;
    if (busy && !this.mustChange() && !(typeof Privacy !== "undefined" && Privacy.mustAgree())) return;
    // Don't wipe a new password that is being typed.
    if (this.mustChange() && document.querySelector('[data-account-form="starter"]')) return;
    route();
  },

  // Accounts made by launch_accounts.py start with a password sent by email, and are marked so that it
  // must be changed at the first sign-in. The mark is on the account, so it follows the person.
  mustChange(user = this.user) {
    return !!(user && user.user_metadata && user.user_metadata.new_password_needed === true);
  },

  // The password may already have been changed on another device: ask the server for the latest account.
  async refreshUser() {
    try {
      const { data, error } = await this.client.auth.getUser();
      if (!error && data && data.user && this.user && data.user.id === this.user.id) this.user = data.user;
    } catch (e) { /* no internet: ask again next time */ }
  },

  init() {
    this.enabled = true;
    if (!this.enabled || !window.supabase) return;
    this.client = window.supabase.createClient(this.URL, this.KEY);
    this.client.auth.onAuthStateChange((event, session) => {
      const was = this.user && this.user.id;
      this.user = session ? session.user : null;
      if (this.user && this.user.id !== was) {
        // Defer: calling the database from inside this callback can freeze the sign-in library.
        setTimeout(() => {
          this.pullAndMerge();
          if (typeof Years !== "undefined") Years.arrived();
        }, 0);
      } else if (!this.user) {
        this.draw();
      }
    });
  },

  // Joins two saved states: nothing learned on either device is lost.
  merge(a, b) {
    const out = { ...a, ...b, stats: {} };
    out.retired = Array.from(new Set([...(a.retired || []), ...(b.retired || [])]));
    // Lesson steps saved as done (Match it) from either side are kept.
    const lessons = {};
    for (const side of [a.lessons || {}, b.lessons || {}]) {
      for (const [setId, flags] of Object.entries(side)) lessons[setId] = Object.assign({}, lessons[setId], flags);
    }
    if (Object.keys(lessons).length) out.lessons = lessons;
    if (a.pts || b.pts) out.pts = Points.merge(a.pts, b.pts);
    if ((a.streak || b.streak) && typeof Streak !== "undefined") out.streak = Streak.merge(a.streak, b.streak);
    // "Due today" review dates from either side are kept.
    if ((a.review || b.review) && typeof Review !== "undefined") out.review = Review.merge(a.review, b.review);
    if ((a.rubies || b.rubies) && typeof Rubies !== "undefined") out.rubies = Rubies.merge(a.rubies, b.rubies);
    if ((a.avatar || b.avatar) && typeof Avatar !== "undefined") out.avatar = Avatar.merge(a.avatar, b.avatar);
    // Time per set: keep the larger figure from either side.
    if (a.time || b.time) {
      out.time = {};
      for (const k of new Set([...Object.keys(a.time || {}), ...Object.keys(b.time || {})])) {
        out.time[k] = Math.max((a.time || {})[k] || 0, (b.time || {})[k] || 0);
      }
    }
    // Time per week: keep the larger figure from either side, for the last three weeks.
    if (a.wtime || b.wtime) {
      const w = {};
      for (const k of new Set([...Object.keys(a.wtime || {}), ...Object.keys(b.wtime || {})])) {
        w[k] = Math.max(Number((a.wtime || {})[k]) || 0, Number((b.wtime || {})[k]) || 0);
      }
      out.wtime = Object.fromEntries(Object.keys(w).sort().slice(-3).map((k) => [k, w[k]]));
    }
    for (const id of new Set([...Object.keys(a.stats || {}), ...Object.keys(b.stats || {})])) {
      const x = (a.stats || {})[id] || {};
      const y = (b.stats || {})[id] || {};
      const entry = { right: Math.max(x.right || 0, y.right || 0), wrong: Math.max(x.wrong || 0, y.wrong || 0) };
      // The latest answer ("Got wrong last time"): taken from the side that has answered it more often.
      const tries = (s) => (s.right || 0) + (s.wrong || 0);
      const last = tries(x) >= tries(y) ? x.last || y.last : y.last || x.last;
      if (last) entry.last = last;
      const choice = Math.max(x.choiceRight || 0, y.choiceRight || 0);
      if (choice) entry.choiceRight = choice;
      out.stats[id] = entry;
    }
    return out;
  },

  // Until this has worked once, nothing is uploaded: this device's copy could be missing what the
  // account already holds, and would overwrite it.
  pullAndMerge() {
    if (!this.pulling) this.pulling = this.pullNow().catch(() => {}).finally(() => { this.pulling = null; });
    return this.pulling;
  },

  async pullNow() {
    const id = this.user.id;
    if (this.mustChange()) {
      await this.refreshUser();
      if (!this.user || this.user.id !== id) return;
      if (!this.mustChange() && document.querySelector('[data-account-form="starter"]') && typeof route === "function") route();
    }
    const { data, error } = await this.client.from("user_progress").select("state").eq("user_id", id).maybeSingle();
    if (!this.user || this.user.id !== id) return;   // signed out (or changed) while loading
    if (error) {
      this.message = "Signed in, but could not load your saved progress. Try refreshing the page.";
      this.redraw();
      return;
    }
    const merged = this.merge(this.localFor(id), (data && data.state) || {});
    Store.save(merged, true);
    this.setOwner(id);
    this.syncedFor = id;
    await this.push(merged);
    this.message = "";
    this.redraw();
  },

  // Upload the progress. Resolves to true only if the database really took it (the library reports a
  // failure in its answer; it does not throw an error).
  async push(state) {
    if (!this.user || this.syncedFor !== this.user.id) return false;
    try {
      const { error } = await this.client.from("user_progress").upsert({ user_id: this.user.id, state, updated_at: new Date().toISOString() });
      return !error;
    } catch (e) {
      return false;
    }
  },

  // Called by Store.save after each save; waits a moment so a quick run of answers is one upload.
  // It uploads whatever is saved when the wait is over, so it never sends an older copy.
  queuePush() {
    if (!this.user) return;
    clearTimeout(this.pushTimer);
    this.pushTimer = setTimeout(() => {
      if (this.user && this.syncedFor !== this.user.id) this.pullAndMerge();   // e.g. the page opened with no internet
      else this.push(Store.load());
    }, 1500);
  },

  // Turn the sign-in library's errors into plain English (its own text is never shown).
  explain(error) {
    const code = (error && (error.code || "")) + " " + ((error && error.message) || "");
    const text = code.toLowerCase();
    if (error && error.status === 429 || text.includes("rate") || text.includes("too many")) {
      return "Too many tries. Wait a few minutes, then try again.";
    }
    if (text.includes("invalid") && text.includes("credential")) {
      return "That email and password do not match. Check them, or ask your teacher.";
    }
    if (text.includes("same_password") || text.includes("different from the old")) {
      return "That is the password you already have. Choose a new one.";
    }
    if (text.includes("weak") || text.includes("password should")) {
      return `Choose a stronger password: at least ${this.MIN_PASSWORD} characters, with capital letters, small letters and a number.`;
    }
    if (text.includes("fetch") || text.includes("network")) {
      return "Could not reach the server. Check the internet connection and try again.";
    }
    return "That did not work. Please try again, or ask your teacher.";
  },

  async signIn(email, password) {
    if (!email || !password) {
      this.say("Type your school email and your password.");
      return;
    }
    this.say("Signing in...");
    const { error } = await this.client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      this.say(this.explain(error));
      return;
    }
    // The sign-in watcher (in init) loads and merges the progress, then redraws the page.
    this.message = "";
    location.hash = "#/";
  },

  async changePassword(password, again) {
    if (password.length < this.MIN_PASSWORD || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      this.say(`Your new password needs at least ${this.MIN_PASSWORD} characters, with capital letters, small letters and a number.`);
      return;
    }
    if (password !== again) {
      this.say("The two passwords are not the same. Type them again.");
      return;
    }
    this.say("Saving your new password...");
    const starter = this.mustChange();
    const { data, error } = await this.client.auth.updateUser(starter ? { password, data: { new_password_needed: false } } : { password });
    if (starter) {
      if (error) await this.refreshUser();       // already changed on another device?
      else if (data && data.user) this.user = data.user;
      if (!this.mustChange()) {
        this.message = "";
        location.hash = "#/";
        if (typeof route === "function") route();
        return;
      }
    }
    this.say(error ? this.explain(error) : "Done. Use your new password next time you sign in.");
    if (!error) document.querySelectorAll("[data-account-form] input[type=password]").forEach((box) => { box.value = ""; });
  },

  // Signing out uploads the latest progress, then clears this computer's copy,
  // so the next person on a shared computer does not start with it.
  // If the upload fails (no internet), nothing is cleared: the student is told, and a second tap signs out anyway.
  async signOut() {
    clearTimeout(this.pushTimer);
    if (this.user && this.syncedFor !== this.user.id) await this.pullAndMerge();
    const saved = await this.push(Store.load());
    if (!saved && !this.leaveAnyway) {
      this.leaveAnyway = true;
      this.message = "Not signed out yet: your latest progress could not be saved. Check the internet and try again. If you sign out now, anything since your last save will be lost.";
      if (typeof route === "function") route();
      return;
    }
    this.leaveAnyway = false;
    await this.client.auth.signOut({ scope: "local" });
    this.user = null;
    this.syncedFor = "";
    if (typeof Classes !== "undefined") Classes.clear();
    if (typeof Chest !== "undefined") Chest.clear();
    if (typeof Avatar !== "undefined") Avatar.clear();
    if (typeof Years !== "undefined") Years.clear();
    Store.reset();
    this.setOwner("");
    this.message = saved ? "Signed out. Your progress is safe in your account."
      : "Signed out. Your account has everything up to your last save.";
    location.hash = "#/settings";
    if (typeof route === "function") route();
  },

  // Show a line on the sign-in screen without redrawing it (keeps what was typed).
  say(text) {
    this.message = text;
    const line = document.querySelector("[data-account-msg]");
    if (line) line.textContent = text;
  },

  // Redraw the home or Settings screen if showing (sign-in state changed).
  draw() {
    if (["", "#", "#/", "#/settings"].includes(location.hash) && typeof route === "function") route();
  },

  // Shown after the first sign-in with a starter password, until a new one is saved.
  newPasswordScreen() {
    return `
      <header class="page-head" style="--accent:#222C69;--tint:#E3E7F6">
        <div class="wrap head-inner">
          <div class="head-top">
            <span class="brand-link">
              <img class="crest-small" src="img/crest.png" alt="School crest">
              <span class="head-brand">GCA Revise</span>
            </span>
          </div>
          <h1>Choose your own password</h1>
          <p class="sub">The one you were sent only works for getting started.</p>
        </div>
      </header>
      <main class="wrap">
        <section class="card backup-card">
          <form class="account-form" data-account-form="starter">
            <label>New password<input class="account-input" type="password" name="password" autocomplete="new-password" required></label>
            <label>Type it again<input class="account-input" type="password" name="again" autocomplete="new-password" required></label>
            <button type="submit" class="pill primary">Save my password</button>
          </form>
          <p class="backup-msg" data-account-msg role="status">${esc(this.message)}</p>
          <p class="backup-note">At least ${this.MIN_PASSWORD} characters, with capital letters, small letters and a number. Don't share it with anyone.</p>
          <div class="pills"><button type="button" class="pill" data-signout>Sign out instead</button></div>
        </section>
      </main>`;
  },

  // The "#/account" screen: sign in, or (once signed in) change password and sign out.
  screen() {
    const head = (title, sub) => `
      <header class="page-head" style="--accent:#222C69;--tint:#E3E7F6">
        <div class="wrap head-inner">
          <div class="head-top">
            <a class="back" href="#/settings" aria-label="Back to settings">${backIcon}</a>
            <a class="brand-link" href="#/" aria-label="GCA Revise home">
              <img class="crest-small" src="img/crest.png" alt="School crest">
              <span class="head-brand">GCA Revise</span>
            </a>
          </div>
          <h1>${title}</h1>
          <p class="sub">${sub}</p>
        </div>
      </header>`;
    const msg = `<p class="backup-msg" data-account-msg role="status">${esc(this.message)}</p>`;
    if (!this.enabled || !this.client) {
      return head("Sign in", "Not available yet.") + `<main class="wrap"><section class="card backup-card"><p>Sign-in is not switched on yet. Your progress is saved on this computer.</p></section></main>`;
    }
    if (this.user) {
      return head("Your account", "Your progress is saved to your account.") + `
      <main class="wrap">
        <section class="card backup-card">
          <h2>Signed in</h2>
          <p>Signed in as <strong>${esc(this.user.email || "")}</strong>.</p>
          <div class="pills"><button type="button" class="pill primary" data-signout>Sign out</button></div>
          <p class="backup-note">On a shared computer, always sign out when you finish.</p>
          ${this.leaveAnyway ? msg : ""}
        </section>
        <section class="card backup-card">
          <h2>Change my password</h2>
          <form class="account-form" data-account-form="change">
            <label>New password<input class="account-input" type="password" name="password" autocomplete="new-password" required></label>
            <label>Type it again<input class="account-input" type="password" name="again" autocomplete="new-password" required></label>
            <button type="submit" class="pill primary">Save new password</button>
          </form>
          <p class="backup-note">At least ${this.MIN_PASSWORD} characters, with capital letters, small letters and a number.</p>
          ${this.leaveAnyway ? "" : msg}
        </section>
      </main>`;
    }
    return head("Sign in", "Save your progress, whichever computer you use.") + `
      <main class="wrap">
        <section class="card backup-card">
          <form class="account-form" data-account-form="signin">
            <label>School email<input class="account-input" type="email" name="email" autocomplete="username" required></label>
            <label>Password<input class="account-input" type="password" name="password" autocomplete="current-password" required></label>
            <button type="submit" class="pill primary">Sign in</button>
          </form>
          ${msg}
          <p class="backup-note">Your teacher gives you your password. Forgotten it? Ask your teacher for a new one.</p>
          <p class="backup-note">Before you sign in, read how we look after your information: <a href="#/privacy">privacy statement</a>.</p>
        </section>
      </main>`;
  },
};

Account.init();

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-signout]")) Account.signOut();
});

// Coming back to a page left open for a while: fetch what was done on other devices first, so this
// page's older copy is not saved over it.
Account.hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { Account.hiddenAt = Date.now(); return; }
  if (Account.user && Account.hiddenAt && Date.now() - Account.hiddenAt > 10 * 60 * 1000) Account.pullAndMerge();
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest("[data-account-form]");
  if (!form) return;
  event.preventDefault();
  const f = form.elements;
  if (form.dataset.accountForm === "signin") Account.signIn(f.email.value, f.password.value);
  else Account.changePassword(f.password.value, f.again.value);
});
