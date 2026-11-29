// Daily streak: how many days in a row the student has earned at least one point.
// Saved as `streak` in the saved state: { last: "YYYY-MM-DD", n: days in a row up to `last`, best: longest ever }.
// Uses the device's own clock, like the weekly points.
const Streak = {
  // Banners at these lengths (plus every 50 days after 100).
  MILESTONES: [2, 3, 5, 7, 10, 14, 21, 30, 50, 75, 100],

  dayKey(date = new Date()) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  },

  // The day before a "YYYY-MM-DD" key.
  dayBefore(key) {
    const [y, m, d] = key.split("-").map(Number);
    return this.dayKey(new Date(y, m - 1, d - 1));
  },

  // Tidies a saved streak (it may come from another device or a tampered save).
  clean(s) {
    s = s && typeof s === "object" ? s : {};
    const ok = (k) => typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k);
    const num = (x) => (Number.isInteger(x) && x > 0 && x < 100000 ? x : 0);
    return ok(s.last) ? { last: s.last, n: Math.max(1, num(s.n)), best: Math.max(num(s.best), num(s.n), 1) } : { last: "", n: 0, best: num(s.best) };
  },

  // Days in a row that still count: today's, or yesterday's if nothing has been done yet today.
  current(today = this.dayKey()) {
    const s = this.clean(Store.load().streak);
    return s.last === today || s.last === this.dayBefore(today) ? s.n : 0;
  },

  best() { return this.clean(Store.load().streak).best; },

  // Has the streak already been kept going today?
  doneToday(today = this.dayKey()) {
    return this.clean(Store.load().streak).last === today;
  },

  // Called whenever points are earned. Only the first call of the day changes anything.
  // Returns the new streak length if it went up today, otherwise 0.
  mark(today = this.dayKey()) {
    const state = Store.load();
    const s = this.clean(state.streak);
    if (s.last === today) return 0;
    const n = s.last === this.dayBefore(today) ? s.n + 1 : 1;
    state.streak = { last: today, n, best: Math.max(s.best, n) };
    Store.save(state);
    if (this.isMilestone(n) && typeof Celebrate !== "undefined") {
      Celebrate.display(`<span class="celebrate-num">${n}</span> days in a row!`, Math.min(n * 5, 100));
    }
    return n;
  },

  isMilestone(n) {
    return this.MILESTONES.includes(n) || (n > 100 && n % 50 === 0);
  },

  // Joins two saved streaks (sign-in merge): the one that reaches the later day wins; on the same day the longer one.
  merge(a, b) {
    const x = this.clean(a), y = this.clean(b);
    const best = Math.max(x.best, y.best);
    if (!x.last && !y.last) return best ? { last: "", n: 0, best } : undefined;
    const win = x.last === y.last ? (x.n >= y.n ? x : y) : (x.last > y.last ? x : y);
    return { last: win.last, n: win.n, best: Math.max(best, win.n) };
  },
};
