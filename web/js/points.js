// Points across the whole game: a weekly score (resets every Monday) and a lifetime score (never goes down).
// Saved on the student's own device with the rest of their progress.
//   +1 for a right answer at the first attempt, once per word per week (so easy words cannot be farmed)
//   +1 extra at each streak milestone (5, 10, 20, 50, 100, then every 50 up to 5,000)

//   a perfect Match them round earns +1 if it holds a word that has not earned a point this week
//   +20 once for each set, the first time every step of it is done (the typed steps included, so
//   multiple choice alone cannot earn it); the bonus is remembered for good and never repeats
//   nothing in "Revise everything"; a wrong answer never takes points away
//   "Due today" review answers earn points in the same way as "Learn the set"
const Points = {
  // Bonus for completing a set. Edit the number to make finishing a set worth more or less.
  SET_BONUS: 20,
  MODEL_BONUS: 15,

  // The Great Chain of Being: the 12 links of the weekly leagues, lowest first (league 1 = Rock ... 12 = God).
  // Students move up or down one link each Monday on how they did that week (see classes.js and the
  // database's league_move). Lifetime points never move anyone up or down.
  // The database must agree on how many links there are (league between 1 and 12).
  CHAIN: ["Rock", "Ant", "Beetle", "Serpent", "Eagle", "Farmer", "Knight", "Thane", "Prince", "King", "Angel", "God"],
  // Links 1 to SAFE_UP_TO have a safety net: reach the weekly target and you can't drop.
  SAFE_UP_TO: 6,

  // Which part of the chain a link is in, and its label colour (for the dark chain window).
  chainGroup(n) {
    if (n <= 3) return ["Earth", "#C9A27E"];
    if (n <= 5) return ["Beasts", "#6EE7A0"];
    if (n <= 10) return ["Mankind", "#93C5FD"];
    return ["Heaven", "#FDE68A"];
  },

  // The badge picture for a link (1 = Rock ... 12 = God), from web/badges/.
  badgeSrc(number) {
    const n = Math.min(Math.max(Number(number) || 1, 1), this.CHAIN.length);
    return `badges/${String(n).padStart(2, "0")}-${this.CHAIN[n - 1].toLowerCase()}.svg`;
  },

  // The Monday of the current week as "YYYY-MM-DD", using the device's own clock.
  weekKey(date = new Date()) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  },

  // The saved points, with the weekly part reset if a new week has started.
  // A damaged save (a number written as text, a list that is not a list) is read as zero or empty,
  // so a right answer never crashes the game.
  read() {
    const raw = Store.load().pts;
    const saved = raw && typeof raw === "object" ? raw : {};
    const num = (x) => {
      const n = typeof x === "number" || typeof x === "string" ? Number(x) : 0;
      return Number.isFinite(n) && n > 0 ? n : 0;
    };
    const list = (x) => (Array.isArray(x) ? x : []);
    const week = this.weekKey();
    const sameWeek = saved.week === week;
    return {
      life: num(saved.life),
      week,
      wk: sameWeek ? num(saved.wk) : 0,
      earned: sameWeek ? list(saved.earned) : [],
      sets: list(saved.sets),   // sets whose completion bonus has been paid (kept for good)
    };
  },

  // Do answers in this game mode earn points? "learn" (Learn the set) and "review" (Due today) do;
  // "free" (Revise everything) does not.
  counts(mode) {
    return mode === "learn" || mode === "review";
  },

  weekly() { return this.read().wk; },
  lifetime() { return this.read().life; },

  // Adds `n` points (and marks `ids` as having earned this week). Returns n.
  add(n, ids = [], setId = "") {
    const p = this.read();
    const state = Store.load();
    state.pts = {
      life: p.life + n, week: p.week, wk: p.wk + n, earned: Array.from(new Set([...p.earned, ...ids])),
      sets: setId ? Array.from(new Set([...p.sets, setId])) : p.sets,
    };
    Store.save(state);
    if (n > 0 && typeof Streak !== "undefined") Streak.mark();
    if (typeof Rubies !== "undefined") Rubies.check();   // the weekly target may just have been reached
    return n;
  },

  // The bonus for completing a set: paid once per set, ever. Returns the points won (0 if already paid).
  // The caller checks that every step of the set is done.
  setBonus(setId) {
    if (this.read().sets.includes(setId)) return 0;
    return this.add(this.SET_BONUS, [], setId);
  },

  // The extra bonus for a set that ends with a model paragraph: paid once per set, when the whole set is done.
  modelBonusPaid(setId) {
    return this.read().sets.includes(setId + ":model");
  },
  modelBonus(setId) {
    const key = setId + ":model";
    if (this.read().sets.includes(key)) return 0;
    return this.add(this.MODEL_BONUS, [], key);
  },

  // A right answer: 1 point if it was the first attempt and the word has not scored this week.
  // Plus 1 if the streak has just reached a milestone. Returns the points won.
  forAnswer(wordId, correct, firstAttempt, streak) {
    if (!correct) return 0;
    let n = 0;
    const ids = [];
    if (firstAttempt && !this.read().earned.includes(wordId)) {
      n += 1;
      ids.push(wordId);
    }
    if (Celebrate.MILESTONES.includes(streak)) n += 1;
    if (typeof Chest !== "undefined") n = Chest.boosted(n);   // a chest's points boost, if one is running
    return n ? this.add(n, ids) : 0;
  },

  // A perfect Match them round: 1 point if any of its words has not scored this week.
  // `clean` (no slips, no clue) adds a bonus point, but only when the round pays at all.
  forMatchRound(wordIds, streak, clean = false) {
    const earned = this.read().earned;
    const fresh = wordIds.filter((id) => !earned.includes(id));
    let n = fresh.length ? (clean ? 2 : 1) : 0;
    if (Celebrate.MILESTONES.includes(streak)) n += 1;
    if (typeof Chest !== "undefined") n = Chest.boosted(n);
    return n ? this.add(n, fresh) : 0;
  },

  // Joins two saved point records (used when progress from two places is merged).
  merge(a = {}, b = {}) {
    const newer = (a.week || "") === (b.week || "") ? null : ((a.week || "") > (b.week || "") ? a : b);
    const life = Math.max(a.life || 0, b.life || 0);
    const sets = Array.from(new Set([...(a.sets || []), ...(b.sets || [])]));
    if (newer) return { life, week: newer.week, wk: newer.wk || 0, earned: newer.earned || [], sets };
    return {
      sets, life, week: a.week || b.week || "", wk: Math.max(a.wk || 0, b.wk || 0),
      earned: Array.from(new Set([...(a.earned || []), ...(b.earned || [])])),
    };
  },
};
