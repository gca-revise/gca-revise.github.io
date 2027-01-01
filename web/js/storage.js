// Saving things in the student's own browser (nothing is sent anywhere).
// Every read and write is wrapped so the page still works if the browser blocks saving.
const Store = {
  KEY: "gca-revise-v1",

  // A copy kept in memory, so things still work for this visit if the browser refuses to save.
  memory: {},
  // True when the last save was refused (e.g. the browser's storage is full). The memory copy is then
  // the newest, so it is read instead of the older copy still in the browser.
  saveFailed: false,

  load() {
    if (this.saveFailed) return this.memory;
    try {
      const saved = JSON.parse(localStorage.getItem(this.KEY));
      // Anything other than a plain object (a damaged or tampered save) is treated as nothing saved.
      return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : this.memory;
    } catch (e) {
      return this.memory;
    }
  },

  // `fromSync` is true when the save comes from signing in (it is uploaded separately).
  save(state, fromSync) {
    this.memory = state;
    if (!fromSync && typeof Account !== "undefined") Account.queuePush(state);
    try {
      localStorage.setItem(this.KEY, JSON.stringify(state));
      this.saveFailed = false;
    } catch (e) {
      // Saving is a convenience; carry on without it (the memory copy keeps this visit going).
      this.saveFailed = true;
    }
  },

  // Forget everything saved on this device (learned words, counts, the chosen mode).
  reset() {
    this.memory = {};
    try {
      localStorage.removeItem(this.KEY);
    } catch (e) {
      // Nothing saved, nothing to clear.
    }
    if (typeof Account !== "undefined") Account.queuePush({});
  },

  // A game asks only about what is still to learn. Once all of it is learned, it becomes a revision round
  // ("free": endless, asks everything, nothing retires and no points).
  modeFor(items) {
    const learned = this.retiredIds();
    return items.length && items.every((item) => learned.has(item.id)) ? "free" : "learn";
  },

  // Is the "ding" for right answers on? (On unless the student turned it off.)
  getSound() {
    return this.load().sound !== false;
  },

  setSound(on) {
    const state = this.load();
    state.sound = !!on;
    this.save(state);
  },

  // Which lesson steps are saved as done where that cannot be worked out from learned items
  // (Match it): {setId: {match: true}}.
  lessonFlags() {
    return this.load().lessons || {};
  },

  setLessonFlag(setId, key) {
    const state = this.load();
    state.lessons = state.lessons || {};
    state.lessons[setId] = Object.assign({}, state.lessons[setId], { [key]: true });
    this.save(state);
  },

  // What was got wrong the last time each lesson step was finished: {setId: {step: [ids]}}.
  lessonWrong(setId) {
    const all = this.load().lessonWrong || {};
    return all[setId] || null;
  },

  setLessonWrong(setId, step, ids) {
    const state = this.load();
    state.lessonWrong = state.lessonWrong || {};
    state.lessonWrong[setId] = Object.assign({}, state.lessonWrong[setId], { [step]: ids });
    this.save(state);
  },

  // Active seconds spent in each set ({setId: seconds}; "other" for practice outside sets).
  addTime(key, seconds) {
    if (!key || !(seconds > 0)) return;
    const state = this.load();
    state.time = state.time || {};
    state.time[key] = Math.round((state.time[key] || 0) + seconds);
    // Also keep a per-week total ({Monday: seconds}, this week and the two before) for Class results.
    const wk = typeof Points !== "undefined" ? Points.weekKey() : "";
    if (wk) {
      const w = Object.assign({}, state.wtime);
      w[wk] = Math.round((Number(w[wk]) || 0) + seconds);
      const keep = Object.keys(w).sort().slice(-3);
      state.wtime = Object.fromEntries(keep.map((k) => [k, w[k]]));
    }
    this.save(state);
  },

  // Ids of words the student has learned (retired).
  retiredIds() {
    return new Set(this.load().retired || []);
  },

  // Ids of words whose latest answer was wrong and that are not learned yet.
  missedIds() {
    const state = this.load();
    const retired = new Set(state.retired || []);
    return new Set(Object.keys(state.stats || {}).filter((id) => state.stats[id].last === "w" && !retired.has(id)));
  },

  // Right multiple-choice answers so far for each word: {id: count}.
  choiceCounts() {
    const stats = this.load().stats || {};
    const counts = {};
    for (const id of Object.keys(stats)) {
      if (stats[id].choiceRight) counts[id] = stats[id].choiceRight;
    }
    return counts;
  },

  // Save one answer: right/wrong counts per word, and the word as learned if it just retired.
  // `choiceCount` (multiple choice only) is the word's total right multiple-choice answers.
  recordAnswer(id, correct, retiredNow, choiceCount) {
    const state = this.load();
    state.stats = state.stats || {};
    const entry = state.stats[id] || (state.stats[id] = { right: 0, wrong: 0 });
    if (correct) entry.right += 1;
    else entry.wrong += 1;
    entry.last = correct ? "r" : "w";   // the latest answer, so we know what to revisit
    if (choiceCount !== undefined) entry.choiceRight = choiceCount;
    if (retiredNow) {
      state.retired = Array.from(new Set([...(state.retired || []), id]));
      // Start the "Due today" clock: first review tomorrow (see review.js).
      if (typeof Review !== "undefined") Review.onLearned(id, state);
    }
    this.save(state);
  },
};
