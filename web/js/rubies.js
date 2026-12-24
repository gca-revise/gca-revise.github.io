// Rubies: the rare currency. They buy things for the avatar (avatar.js) and nothing else.
//  - 1 for reaching the weekly points target, once a week.
//  - 5 as a welcome gift, once, the first time a student is signed in (the teacher's decision, 23 Dec).
//  - Sometimes 1 in a chest instead of points or a boost (chests.js).
// Saved with the student's progress as the gift, the weeks that paid, the chests that paid, and what was
// bought (with the price paid, so changing a price later never changes anyone's balance).
// The balance is always worked out from those and never saved as a number. That way, joining two
// devices cannot pay the same week twice.
const Rubies = {
  CHEST_CHANCE: 0.1,    // about 1 chest in 10 holds a ruby
  DRY_LIMIT: 15,        // after 14 chests in a row without one, the 15th always does
  WELCOME: 5,           // the one-off gift
  DEFAULT_TARGET: 100,  // for anyone who is not a student in a class

  // Prices, as "part:choice". Anything not listed is free: that is the starter kit.
  // Hair (the teacher's decision, 24 Dec): each student picks any one style for free, and every other style is 2.
  // The hijab and turban are always free and do not use up the pick, so nobody pays to cover their hair.
  // Every natural hair colour stays free, so everyone can look like themselves without paying.
  COST: {
    "hair:none": 2, "hair:short": 2, "hair:afro": 2, "hair:long": 2, "hair:curls": 2, "hair:canerows": 2, "hair:locs": 2,
    "hair:quiff": 2, "hair:bun": 2, "hair:puffs": 2, "hair:braids": 2,
    "hairColour:5": 5, "hairColour:6": 5, "hairColour:7": 5,
    "face:grin": 3, "face:calm": 3,
    "hat:laurel": 6, "hat:trilby": 6, "hat:top": 8, "hat:witch": 9, "hat:crown": 12,
    "outfit:shirt": 4, "outfit:inspector": 8, "outfit:victorian": 8, "outfit:tartan": 9, "outfit:arctic": 9,
    "scene:rose": 3, "scene:mint": 3, "scene:sky": 3, "scene:sun": 3,
    "scene:poppies": 7, "scene:desert": 7, "scene:fog": 7, "scene:castle": 9, "scene:storm": 9,
    // One colour covers clothes, hijab and turban: buy it once, wear it on any of them.
    "cloth:0": 3, "cloth:1": 3, "cloth:2": 3, "cloth:3": 3, "cloth:4": 3, "cloth:5": 3,
    "object:raven": 7, "object:ghost": 7, "object:daggers": 7, "object:portrait": 7, "object:stoneface": 7, "object:instruments": 7,
    "object:decanter": 5, "object:ring": 5, "object:photo": 5, "object:phone": 5, "object:paper": 5, "object:vial": 5,
    "object:cane": 5, "object:carew": 5, "object:will": 5, "object:goldcrown": 5, "object:candle": 5, "object:oak": 5,
    "object:book": 5, "object:locket": 5, "object:fire": 5, "object:boat": 5, "object:helmet": 5, "object:camera": 5,
  },

  fresh: false,   // the weekly ruby was won since the last screen that announced it
  shown: false,

  price(key) {
    return Object.prototype.hasOwnProperty.call(this.COST, key) ? this.COST[key] : 0;
  },

  // A saved record with anything damaged or unknown left out.
  clean(raw) {
    const r = raw && typeof raw === "object" ? raw : {};
    const list = (x, ok) => Array.from(new Set((Array.isArray(x) ? x : []).filter((v) => typeof v === "string" && ok.test(v))));
    const owned = {};
    for (const [key, paid] of Object.entries(r.owned && typeof r.owned === "object" ? r.owned : {})) {
      if (this.price(key)) owned[key] = Number.isInteger(paid) && paid >= 0 && paid <= 100 ? paid : this.price(key);
    }
    return {
      gift: Number.isInteger(r.gift) && r.gift > 0 ? Math.min(r.gift, 20) : 0,
      weeks: list(r.weeks, /^\d{4}-\d{2}-\d{2}$/),
      chests: list(r.chests, /^[a-z0-9]{1,16}$/),
      owned,
      dry: Number.isInteger(r.dry) && r.dry > 0 ? Math.min(r.dry, this.DRY_LIMIT) : 0,
    };
  },

  read() { return this.clean(Store.load().rubies); },

  write(rubies) {
    const state = Store.load();
    state.rubies = rubies;
    Store.save(state);
  },

  // Everything earned, less everything spent. Two devices offline could both spend the same rubies:
  // both things are kept, and the balance shows 0 rather than less than nothing.
  balance(r = this.read()) {
    const spent = Object.values(r.owned).reduce((a, n) => a + n, 0);
    return Math.max(0, r.gift + r.weeks.length + r.chests.length - spent);
  },

  owns(key, r = this.read()) {
    return !this.price(key) || Object.prototype.hasOwnProperty.call(r.owned, key);
  },

  // The hairstyles this student has. The first one is free, so until there is one, the free pick is still open.
  hairs(r = this.read()) {
    return Object.keys(r.owned).filter((k) => k.startsWith("hair:")).map((k) => k.slice(5));
  },
  pickOpen(r = this.read()) { return !this.hairs(r).length; },

  // What one thing costs this student, and what a list of things comes to (a look has only one hairstyle).
  costOf(key, r = this.read()) {
    return key.startsWith("hair:") && this.pickOpen(r) ? 0 : this.price(key);
  },
  total(keys, r = this.read()) { return keys.reduce((a, k) => a + this.costOf(k, r), 0); },

  // Buy a list of things in one go. False (and nothing changes) if there are not enough rubies.
  buy(keys) {
    const r = this.read();
    const want = Array.from(new Set(keys)).filter((k) => !this.owns(k, r));
    const paid = want.map((k) => [k, this.costOf(k, r)]);
    const cost = this.total(want, r);
    if (!want.length || cost > this.balance(r)) return false;
    paid.forEach(([k, price]) => { r.owned[k] = price; });
    this.write(r);
    return true;
  },

  // Joins two saved records (used when progress from two places is merged).
  merge(a, b) {
    const x = this.clean(a), y = this.clean(b);
    const owned = { ...x.owned };
    for (const [key, paid] of Object.entries(y.owned)) owned[key] = key in owned ? Math.min(owned[key], paid) : paid;
    // The run of chests without a ruby: from the side that has found more rubies, as it is the newer one.
    const gap = x.chests.length - y.chests.length;
    return {
      gift: Math.max(x.gift, y.gift),   // one gift each, however many devices
      weeks: Array.from(new Set([...x.weeks, ...y.weeks])).sort(),
      chests: Array.from(new Set([...x.chests, ...y.chests])),
      owned,
      dry: gap > 0 ? x.dry : gap < 0 ? y.dry : Math.max(x.dry, y.dry),
    };
  },

  // ---------- The weekly ruby ----------
  // This student's weekly target, or null while it is still loading (or the account's saved progress is).
  target() {
    if (typeof Account === "undefined" || !Account.user) return this.DEFAULT_TARGET;
    if (Account.syncedFor !== Account.user.id || typeof Classes === "undefined" || !Classes.mine) return null;
    const cls = Classes.mine.find((c) => c.role === "student");
    return (cls && Number(cls.weekly_target)) || this.DEFAULT_TARGET;
  },

  // The welcome gift, for anyone signed in who has not had it. Waits until the account's saved progress has
  // loaded, so it is never given twice. True if it was given now.
  welcome() {
    if (typeof Account === "undefined" || !Account.user || Account.syncedFor !== Account.user.id) return false;
    const r = this.read();
    if (r.gift) return false;
    r.gift = this.WELCOME;
    this.write(r);
    return true;
  },

  // Pay this week's ruby if the target has been reached and it has not been paid. True if it was paid now.
  check(target = this.target()) {
    if (!target || Points.weekly() < target) return false;
    const r = this.read(), week = Points.weekKey();
    if (r.weeks.includes(week)) return false;
    r.weeks.push(week);
    this.write(r);
    this.fresh = true;
    this.shown = false;
    return true;
  },

  // ---------- Chests ----------
  // Does this chest hold a ruby? Also keeps count of the chests in a row without one.
  chestHasRuby(random = Math.random, r = this.read()) {
    return random() < this.CHEST_CHANCE || r.dry + 1 >= this.DRY_LIMIT;
  },
  chestOpened(hadRuby) {
    const r = this.read();
    r.dry = hadRuby ? 0 : r.dry + 1;
    if (hadRuby) {
      let id;
      do id = Math.random().toString(36).slice(2, 12); while (!id || r.chests.includes(id));
      r.chests.push(id);
    }
    this.write(r);
  },

  // ---------- Showing them ----------
  count(n) { return `${n} ${n === 1 ? "ruby" : "rubies"}`; },
  purse() {
    const n = this.balance();
    return `<span class="ruby-purse" aria-label="${this.count(n)}">${AvatarArt.ruby()}<b>${n}</b></span>`;
  },

  // "You reached your target": on the first end-of-lesson screen after it happens.
  newsHtml() {
    if (!this.fresh) return "";
    this.shown = true;
    return `<section class="ruby-news" role="status">${AvatarArt.ruby()}<div><b>You won a ruby!</b><span>You reached your weekly target. <a href="#/avatar">Open your dressing room</a></span></div></section>`;
  },
  newsBox() { return `<div data-ruby-news>${this.newsHtml()}</div>`; },
};

// Once the news has been read and the student moves on, it is not shown again.
window.addEventListener("hashchange", () => { if (Rubies.shown) Rubies.fresh = Rubies.shown = false; });
