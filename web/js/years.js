// Which texts each year group studies: some quizzes are locked, and some show a "not studied yet" message first.
// The year comes from the student's class name ("10 En 7" is Year 10). Teachers, anyone signed out and
// classes with other names are never locked. This is guidance, not security: signing out opens everything.
// To see what a year group sees without its account: add ?year=10 or ?year=11 to the address.
const Years = {
  KEY: "gca-revise-year",   // {id, year, seen}: remembered on this device until sign-out, so locks work at once and offline
  FIRST_TEXT: "frankenstein",
  NOT_YET: { 10: ["macbeth", "inspector"] },   // Year 10: a message before the first quiz
  // The last year group to study Jekyll and Hyde takes its exams in summer 2027. Everyone after studies Frankenstein.
  LAST_JEKYLL_EXAM: 2027,

  // "11 En 8" gives 11; null for any other kind of name.
  yearOf(className) {
    const m = /^\s*(10|11)\s*En\b/i.exec(String(className || ""));
    return m ? Number(m[1]) : null;
  },

  // From the rows of my_classes(). Anyone who teaches a class has no year.
  yearFrom(classes) {
    if (!classes || classes.some((c) => c.role === "teacher")) return null;
    return classes.filter((c) => c.role === "student").map((c) => this.yearOf(c.class_name)).find(Boolean) || null;
  },

  // The texts a year group never studies. The lock follows the students, not the number: when today's
  // Year 10 become Year 11 (from 1 September), Jekyll and Hyde stays locked and Frankenstein stays open.
  lockedFor(year, date = new Date()) {
    if (year !== 10 && year !== 11) return [];
    const summer = date.getFullYear() + (date.getMonth() >= 8 ? 1 : 0);   // when this school year ends
    const exam = summer + (11 - year);
    return [exam <= this.LAST_JEKYLL_EXAM ? "frankenstein" : "jekyll-hyde"];
  },

  // The text a page address is a quiz for, or null. A text's own page and its set pages are not quizzes.
  quizText(parts) {
    if (parts[0] !== "text" || parts.length < 3) return null;
    if (parts[2] === "set" && parts.length === 4) return null;
    return parts[1];
  },

  // ---- This student ----
  saved() {
    const id = typeof Account !== "undefined" && Account.user && Account.user.id;
    if (!id) return null;
    try {
      const s = JSON.parse(localStorage.getItem(this.KEY));
      if (s && s.id === id) return s;
    } catch (e) { /* nothing remembered */ }
    return this.memory && this.memory.id === id ? this.memory : { id, year: null, seen: [] };
  },
  keep(s) {
    this.memory = s;
    try { localStorage.setItem(this.KEY, JSON.stringify(s)); } catch (e) { /* the memory copy is used */ }
  },
  clear() {
    this.memory = null;
    this.previewSeen = [];
    try { localStorage.removeItem(this.KEY); } catch (e) { /* nothing to clear */ }
  },
  previewSeen: [],

  year() {
    const s = this.saved();
    if (s && s.year) return s.year;
    const preview = Number(new URLSearchParams(location.search).get("year"));
    return preview === 10 || preview === 11 ? preview : null;
  },

  isLocked(textId) {
    return this.lockedFor(this.year()).includes(textId);
  },

  // Is a learned item (a Due today id) only from locked texts?
  itemLocked(id) {
    if (!this.year()) return false;
    const e = Data.entryFor(id);
    const round = String(id).startsWith("rd:") && Data.rounds.find((q) => "rd:" + q.id === id);
    const texts = round ? [round.text] : e ? (e.quote ? [e.quote.text] : e.word.texts || []) : [];
    return texts.length > 0 && texts.every((t) => this.isLocked(t));
  },

  needsWarning(textId) {
    if (!(this.NOT_YET[this.year()] || []).includes(textId)) return false;
    const s = this.saved();
    if ((s && s.year ? s.seen || [] : this.previewSeen).includes(textId)) return false;
    return !Data.setsFor(this.FIRST_TEXT).every((x) => Screens.setStatus(x).complete);
  },
  dismiss(textId) {
    const s = this.saved();
    if (s && s.year) this.keep({ ...s, seen: [...(s.seen || []), textId] });
    else this.previewSeen.push(textId);
  },

  // The screen to show instead of a quiz, or "" to let it start.
  gate(parts) {
    const id = this.quizText(parts);
    if (!id || !Data.texts.some((t) => t.id === id)) return "";
    if (this.isLocked(id)) return this.lockScreen(id);
    return this.needsWarning(id) ? this.warningScreen(id) : "";
  },

  card(textId, heading, body, pills) {
    const look = TEXT_LOOK[textId];
    return `
      ${Screens.pageHead(heading, Data.text(textId).name, look.colour, look.tint)}
      <main class="wrap" style="--accent:${look.colour};--tint:${look.tint}">
        <div class="card"><p>${body}</p><div class="pills">${pills}</div></div>
      </main>`;
  },
  lockScreen(id) {
    const name = esc(Data.text(id).name);
    return this.card(id, "These quizzes are locked",
      `Your year group doesn’t study ${name}, so its quizzes are locked for you. You can still look around it.`,
      `<a class="pill primary big" href="#/">Choose another text</a><a class="pill" href="#/text/${esc(id)}">Back to ${name}</a>`);
  },
  warningScreen(id) {
    const name = esc(Data.text(id).name), first = esc(Data.text(this.FIRST_TEXT).name);
    return this.card(id, "You haven’t studied this yet",
      `You haven’t studied <strong>${name}</strong> in class yet. You should complete <strong>${first}</strong> first.`,
      `<a class="pill primary big" href="#/text/${this.FIRST_TEXT}">Go to ${first}</a><button type="button" class="pill" data-year-anyway="${esc(id)}">Try ${name} anyway</button>`);
  },
  notice(id) {
    return `<div class="card year-lock" role="note" style="margin:12px 16px">
      <h2>Quizzes locked</h2><p class="level-hint">Your year group doesn’t study ${esc(Data.text(id).name)}. You can look around, but not play the quizzes.</p></div>`;
  },

  // ---- Keeping the page right when the class list arrives after the page has been drawn ----
  hashParts() {
    return location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  },
  // Called by Classes.refresh with my_classes().
  note(classes) {
    const s = this.saved();
    if (!s) return;
    const year = this.yearFrom(classes);
    if (year === s.year) return;
    this.keep({ ...s, year });
    setTimeout(() => this.recheck(true), 0);
  },
  // Redraw if a quiz that should not be open is open (or, when the year has just changed, the text lists).
  recheck(changed) {
    if (typeof route !== "function" || !Data.texts.length) return;
    const parts = this.hashParts();
    const review = typeof run !== "undefined" && run && run.review && run.phase !== "complete"
      && run.session.items.some((i) => this.itemLocked(i.id));
    const list = changed && (!parts.length || (parts[0] === "text" && !this.quizText(parts)));
    if (review || list || this.gate(parts)) route();
  },
  // Called when someone is found to be signed in.
  arrived() {
    this.recheck();
    if (typeof Classes !== "undefined") Classes.refresh();
  },
};

// The notice at the top of a locked text's page and its set pages.
if (typeof Screens !== "undefined") {
  const add = (html, id) => (!Data.text(id) || !Years.isLocked(id) ? html
    : /<main[^>]*>/.test(html) ? html.replace(/<main[^>]*>/, (m) => m + Years.notice(id)) : Years.notice(id) + html);
  const text = Screens.text;
  Screens.text = (id) => add(text.call(Screens, id), id);
  const overview = Screens.setOverview;
  Screens.setOverview = (setId) => add(overview.call(Screens, setId), Data.setById(setId).text);
}

document.addEventListener("click", (event) => {
  const anyway = event.target.closest("[data-year-anyway]");
  if (!anyway) return;
  Years.dismiss(anyway.dataset.yearAnyway);
  route();
});
