// Mascots: Macbeth and Lady Macbeth say their own quotes, react to each answer and dance at the end of a lesson.
//
//  - Students see them in the texts listed in LIVE. ?mascots=on shows every text's characters on that device,
//    ?mascots=off hides them all.
//  - Their clothes follow the play: the act of the quote picks the outfit (WARDROBE). The drawings are in mascot-puppets.js.
//  - "Who said it?" never shows the speaker until it has been answered.
//  - They only ever say the real quote: invented lines could be learned by mistake.
const Mascots = {
  LIVE: ["macbeth"],
  WHO: { "macbeth|Macbeth": "macbeth", "macbeth|Lady Macbeth": "ladyMacbeth" },
  NAMES: { macbeth: "Macbeth", ladyMacbeth: "Lady Macbeth" },
  // What each character wears in Acts 1 and 2, in Act 3, and in Acts 4 and 5.
  WARDROBE: { macbeth: ["soldier", "king", "tyrant"], ladyMacbeth: ["noble", "queen", "sleep"] },
  LASTS: { right: 2.2, wrong: 3.2 },   // seconds, then back to standing
  puppets: new WeakMap(),
  loaded: {},   // outfit: its pictures, once every one has arrived
  frame: null,

  on(text) {
    const choice = typeof Look !== "undefined" ? Look.remember("mascots", "gca-mascots") : "";
    return choice === "on" || (this.LIVE.includes(text) && choice !== "off");
  },

  // The character who says this quote, or "" if they have no drawing yet.
  speakerOf(q) {
    return (q && this.WHO[`${q.text}|${(q.speaker || "").trim()}`]) || "";
  },

  // The outfit for an act. With no act they are dressed as king and queen.
  outfit(name, act) {
    const n = Number(act) || 3;
    return this.WARDROBE[name][n < 3 ? 0 : n < 4 ? 1 : 2];
  },

  // The character for this moment of a quote question, or "".
  forRun(run) {
    if (run.subject !== "quote" || run.kind === "match" || run.phase === "complete" || !run.session || !run.session.current) return "";
    if (run.game === "who" && run.phase === "question") return "";
    return this.speakerOf(run.session.current.quote);
  },

  moodFor(run) {
    if (run.phase === "question" || !run.last) return "idle";
    return run.last.correct ? "right" : "wrong";
  },

  // An empty stand for the character; wake() puts the puppet on it once it is on the page.
  html(name, mood, act, label = true) {
    return `<div class="mascot" data-mascot="${name}" data-outfit="${this.outfit(name, act)}" data-mood="${mood}" aria-hidden="true"><div class="mascot-art"></div>${label ? `<span class="mascot-name">${this.NAMES[name]}</span>` : ""}</div>`;
  },

  // Add the characters to a finished screen.
  decorate(html, run) {
    if (run.mix && run.mix.done) {
      if (run.textId !== "macbeth" || !this.on("macbeth") || !run.mix.queue.length) return html;
      // They dance in the clothes of the last quote in the lesson.
      const last = run.mix.queue.filter((q) => q.item && q.item.quote && q.item.quote.act).pop();
      const act = last && last.item.quote.act;
      return html.replace(/<div class="done-head">/, (m) => `<div class="mascot-duo">${this.html("macbeth", "dance", act, false)}${this.html("ladyMacbeth", "dance", act, false)}</div>${m}`);
    }
    const name = this.forRun(run);
    if (!name || !this.on(run.session.current.quote.text)) return html;
    const row = (box) => `<div class="mascot-row">${this.html(name, this.moodFor(run), run.session.current.quote.act)}${box}</div>`;
    return run.phase === "question"
      ? html.replace(/<section class="q-card">[\s\S]*?<\/section>/, row)
      : html.replace(/<div class="fb-quote[^"]*">[\s\S]*?<\/div>/, row);
  },

  still() {
    return typeof Look !== "undefined" && Look.reduceMotion ? Look.reduceMotion() : false;
  },

  // Start moving whatever is on the page. The loop stops by itself when no character is left.
  wake() {
    if (this.frame) return;
    let before = 0;
    const step = (ms) => {
      const all = document.querySelectorAll("[data-mascot]"), still = this.still();
      all.forEach((el) => this.draw(el, ms / 1000, Math.min(0.05, (ms - before) / 1000 || 0.016), still));
      before = ms;
      this.frame = all.length && !still ? requestAnimationFrame(step) : null;
    };
    this.frame = requestAnimationFrame(step);
  },

  // Show a character only when all its pieces are here, so nobody sees a pair of eyes without a head.
  reveal(el, outfit) {
    if (this.loaded[outfit]) { el.classList.add("is-ready"); return; }
    const pictures = Puppets.pictures(outfit).map((src) => Object.assign(new Image(), { src }));
    Promise.all(pictures.map((i) => i.decode())).then(() => {
      this.loaded[outfit] = pictures;
      el.classList.add("is-ready");
    }).catch(() => { /* no internet: the question works without the character */ });
  },

  draw(el, t, dt, still) {
    let p = this.puppets.get(el);
    if (!p) {
      p = new Puppets.Puppet(el.querySelector(".mascot-art"), el.dataset.outfit, { calm: still });
      p.began = t;
      p.set(el.dataset.mood);
      this.puppets.set(el, p);
      this.reveal(el, el.dataset.outfit);
    }
    if (!still && t - p.began > (this.LASTS[p.mood] || Infinity)) p.set("idle");
    p.step(t, dt);
  },
};

(function () {
  if (typeof Screens === "undefined") return;   // the rule checks page has no screens
  const otherRun = Screens.run;
  Screens.run = (run) => {
    const html = Mascots.decorate(otherRun(run), run);
    if (html.includes("data-mascot")) Mascots.wake();
    return html;
  };
})();
