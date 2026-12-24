// Essay planner: an exam-style question, then the student (1) picks three quotes that fit it, (2) for each one
// writes a point, names the technique and taps a key word, and (3) sees the finished plan.
// The questions come from essay-questions.csv and essay-quotes.csv (built into data/plans.json).
// Each question is the last step of its theme set ("Plan an essay"); #/text/<text>/plan lists them all.
// Students see only questions the teacher has approved. ?planner=on shows the unapproved ones on that
// device as well, for checking (?planner=off stops that). The step itself earns no points (finishing the set still pays its bonus), and what the student types
// is never saved or sent anywhere: it is gone when they leave the page (they can copy the plan first).
const Planner = {
  NEEDED: 3,      // quotes in a finished plan
  FITS_SHOWN: 4,  // quotes that fit, out of those in the data (a different mix each time)
  MIN_WORDS: 5,   // the shortest point that counts as a sentence
  state: null,

  // The small "Beta" tag beside the step's name (the user is still judging the planner, 22 Dec). "" removes it.
  BETA: `<span class="beta-tag">Beta</span>`,

  preview() {
    return typeof Look !== "undefined" && Look.remember("planner", "gca-planner") === "on";
  },
  plansFor(textId) {
    return Data.plans.filter((p) => p.text === textId && (p.approved || this.preview()));
  },
  quote(id) {
    return Data.quotes.find((q) => q.id === id);
  },

  // ---- The rules (no screen involved) ----

  start(plan) {
    const fits = Engine.shuffle(plan.fits).slice(0, this.FITS_SHOWN);
    this.state = {
      plan, step: "pick", cards: Engine.shuffle(fits.concat(plan.others)),
      picked: [], good: [], rejected: [], msg: "",
      at: 0, point: "", compared: false, pointDone: false, options: [], wrongTech: [], tech: false, wrongKeys: [], key: "",
      answers: [],
    };
    return this.state;
  },

  toggle(id) {
    const s = this.state;
    if (s.step !== "pick" || s.good.includes(id) || s.rejected.includes(id)) return;
    s.msg = "";
    if (s.picked.includes(id)) s.picked = s.picked.filter((x) => x !== id);
    else if (s.good.length + s.picked.length < this.NEEDED) s.picked.push(id);
    else s.msg = `You only need ${this.NEEDED}. Tap one you have chosen to swap it.`;
  },

  checkPicks() {
    const s = this.state;
    const short = this.NEEDED - s.good.length - s.picked.length;
    if (short > 0) {
      s.msg = `Choose ${short} more quote${short === 1 ? "" : "s"} first.`;
      return;
    }
    const isFit = (id) => s.plan.fits.some((f) => f.quote === id);
    const bad = s.picked.filter((id) => !isFit(id));
    s.good.push(...s.picked.filter(isFit));
    s.rejected.push(...bad);
    s.picked = [];
    s.msg = bad.length
      ? `${bad.length === 1 ? "One quote suits" : `${bad.length} quotes suit`} a different question better. Read why, then choose ${bad.length} more.`
      : "All three fit the question. Next, work out what you would say about each one.";
  },

  // The chosen quotes in the order they come in the text, which is a sensible order for an essay.
  beginWork() {
    const s = this.state;
    const place = (id) => Data.quotes.findIndex((q) => q.id === id);
    s.good.sort((a, b) => place(a) - place(b));
    s.step = "work";
    s.at = 0;
    this.openQuote();
  },
  current() {
    return this.state.plan.fits.find((f) => f.quote === this.state.good[this.state.at]);
  },
  openQuote() {
    const fit = this.current();
    Object.assign(this.state, { point: "", compared: false, pointDone: false, options: Engine.shuffle([fit.technique, ...fit.wrong]), wrongTech: [], tech: false, wrongKeys: [], key: "", msg: "" });
  },

  // The student writes a point, then sees an example to compare it with, and can change theirs before moving on.
  // There is no marking: the site cannot judge a sentence, so it asks the student to.
  savePoint(text) {
    const s = this.state;
    s.point = String(text).replace(/\s+/g, " ").trim();
    if (s.point.split(" ").filter(Boolean).length < this.MIN_WORDS) {
      s.msg = "Write your point as a full sentence first.";
      return;
    }
    s.msg = "";
    if (s.compared) s.pointDone = true;
    else s.compared = true;
  },

  chooseTechnique(name) {
    const s = this.state;
    if (s.tech || !s.pointDone) return;
    if (name === this.current().technique) { s.tech = true; s.msg = ""; }
    else if (!s.wrongTech.includes(name)) { s.wrongTech.push(name); s.msg = `Not ${name.toLowerCase()} here. Try again.`; }
  },

  bare(word) {
    return word.toLowerCase().replace(/’/g, "'").replace(/^[^a-z]+|[^a-z]+$/g, "");
  },
  chooseKey(index) {
    const s = this.state;
    if (!s.tech || s.key) return;
    const word = this.quote(this.current().quote).quote.split(/\s+/)[index];
    if (this.current().keys.some((k) => this.bare(k) === this.bare(word))) {
      s.key = word.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "");
      s.answers[s.at] = { point: s.point, quote: this.current().quote, technique: this.current().technique, key: s.key, shows: this.current().shows };
      s.msg = "";
    } else {
      if (!s.wrongKeys.includes(index)) s.wrongKeys.push(index);
      s.msg = "You could say more about a different word. Try again.";
    }
  },
  next() {
    const s = this.state;
    if (!s.key) return;
    if (s.at + 1 < s.good.length) { s.at += 1; this.openQuote(); }
    else { s.step = "done"; s.msg = ""; }
  },

  // The finished plan as plain text, for the Copy button.
  asText() {
    const s = this.state;
    return [s.plan.question, `Argument: ${s.plan.argument}`, ...s.answers.map((a, i) => {
      const q = this.quote(a.quote);
      return [`Paragraph ${i + 1}`, `Point: ${a.point}`, `Quote: “${q.quote}” (${this.source(q)})`,
        `Technique: ${a.technique}`, `Key word: ${a.key}`, `What it shows: ${a.shows}`].join("\n");
    })].join("\n\n");
  },

  // ---- The screens ----

  // The planner as the last step of a theme set (see startLessonStep in app.js).
  stepScreen(run) {
    const look = TEXT_LOOK[run.textId];
    return `
      ${Screens.pageHead("Essay planner", Data.setById(run.lesson.setId).name, look.colour, look.tint, `#/text/${run.textId}/set/${run.lesson.setId}`)}
      <main class="wrap planner" style="--accent:${look.colour};--tint:${look.tint}">${this.body()}</main>`;
  },
  // Is the planner being played inside a set (rather than from the list of questions)?
  inSet() {
    return typeof run !== "undefined" && !!run && run.kind === "plan" ? `#/text/${run.textId}/set/${run.lesson.setId}` : "";
  },

  // A list of every question, for checking them (not linked from the students' screens).
  listScreen(textId) {
    const plans = this.plansFor(textId);
    if (!plans.length) return Screens.notFound();
    const look = TEXT_LOOK[textId];
    return `
      ${Screens.pageHead("Essay planner", Data.text(textId).name, look.colour, look.tint)}
      <main class="wrap planner" style="--accent:${look.colour};--tint:${look.tint}">
        <section class="model-box plan-box">
          <h2 class="plan-h">Choose a question</h2>
          <div class="plan-list">${plans.map((p) => `
            <a class="plan-card" href="#/text/${textId}/plan/${p.id}">${esc(p.question)}${p.approved ? "" : `<span class="plan-src">Preview: students can’t see this yet</span>`}</a>`).join("")}
          </div>
          <div class="model-actions"><a class="pill" href="#/text/${textId}">Back to ${esc(Data.text(textId).name)}</a></div>
        </section>
      </main>`;
  },

  screen(textId, planId) {
    const plan = this.plansFor(textId).find((p) => p.id === planId);
    if (!plan) return Screens.notFound();
    const look = TEXT_LOOK[textId];
    this.start(plan);
    return `
      ${Screens.pageHead("Essay planner", Data.text(textId).name, look.colour, look.tint)}
      <main class="wrap planner" style="--accent:${look.colour};--tint:${look.tint}">${this.body()}</main>`;
  },

  source(q) {
    return [Data.quoteWho(q), Data.quoteWhere(q)].filter(Boolean).join(", ");
  },

  body() {
    const s = this.state;
    const inner = s.step === "pick" ? this.pickBody() : s.step === "work" ? this.workBody() : this.doneBody();
    return `${this.questionBar()}<section class="model-box plan-box">${inner}</section>`;
  },

  // The question, large, with its topic underlined. It stays at the top of the screen while the student scrolls.
  questionBar() {
    const p = this.state.plan;
    const [before, after] = p.question.split(p.topic);
    return `
      <div class="plan-question">
        <span class="plan-question-label">The question</span>${this.BETA}
        <p>${esc(before)}<u>${esc(p.topic)}</u>${esc(after)}</p>
      </div>`;
  },

  pickBody() {
    const s = this.state;
    const ready = s.good.length === this.NEEDED;
    const cards = s.cards.map(({ quote: id, why_not: why }) => {
      const q = this.quote(id);
      const good = s.good.includes(id), bad = s.rejected.includes(id), on = s.picked.includes(id);
      return `
        <button type="button" class="plan-card${good ? " ok" : bad ? " bad" : on ? " on" : ""}" data-plan-pick="${esc(id)}"
          aria-pressed="${good || on}"${good || bad || ready ? " disabled" : ""}>
          <span class="plan-quote">“${esc(q.quote)}”</span>
          <span class="plan-src">${esc(this.source(q))}</span>
          ${good ? `<span class="plan-why">Fits the question</span>` : ""}
          ${bad ? `<span class="plan-why">${esc(why)}</span>` : ""}
        </button>`;
    }).join("");
    return `
      <p class="model-title">Step 1 of 2</p>
      <h2 class="plan-h">Pick three quotes that fit the question</h2>
      <div class="plan-list">${cards}</div>
      <p class="model-result" role="status">${esc(s.msg)}</p>
      <div class="model-actions">
        ${ready ? `<button type="button" class="check-btn" data-plan-work>Next step</button>`
          : `<button type="button" class="check-btn" data-plan-check>Check my quotes</button>`}
        <a class="pill" href="${this.inSet() || `#/text/${s.plan.text}/plan`}">${this.inSet() ? "Back to the set" : "All questions"}</a>
      </div>`;
  },

  workBody() {
    const s = this.state;
    const fit = this.current();
    const q = this.quote(fit.quote);
    if (!s.pointDone) return this.pointBody(fit, q);
    const words = q.quote.split(/\s+/).map((w, i) => {
      if (!s.tech) return esc(w);
      if (s.key) return this.bare(w) === this.bare(s.key) ? `<mark>${esc(w)}</mark>` : esc(w);
      return `<button type="button" class="plan-word${s.wrongKeys.includes(i) ? " bad" : ""}" data-plan-key="${i}"${s.wrongKeys.includes(i) ? " disabled" : ""}>${esc(w)}</button>`;
    }).join(" ");
    const options = s.options.map((name) => {
      const right = s.tech && name === fit.technique, wrong = s.wrongTech.includes(name);
      return `<button type="button" class="build-tile${right ? " ok" : wrong ? " bad" : ""}" data-plan-tech="${esc(name)}"${s.tech || wrong ? " disabled" : ""}>${esc(name)}</button>`;
    }).join("");
    return `
      <p class="model-title">Step 2 of 2: quote ${s.at + 1} of ${s.good.length}</p>
      <h2 class="plan-h">${s.key ? "What you could say" : s.tech ? "Tap a key word you could write about" : `Which technique is ${esc(AUTHOR[s.plan.text] || "the writer")} using?`}</h2>
      <p class="plan-big">“${words}”</p>
      <p class="plan-src">${esc(this.source(q))}</p>
      <p class="plan-shows"><b>Your point:</b> ${esc(s.point)}</p>
      <div class="build-bank">${options}</div>
      ${s.key ? `<p class="plan-shows">${esc(fit.shows)}</p>` : ""}
      <p class="model-result" role="status">${esc(s.msg)}</p>
      <div class="model-actions">
        ${s.key ? `<button type="button" class="check-btn" data-plan-next>${s.at + 1 < s.good.length ? "Next quote" : "See my plan"}</button>` : ""}
      </div>`;
  },

  pointBody(fit, q) {
    const s = this.state;
    return `
      <p class="model-title">Step 2 of 2: quote ${s.at + 1} of ${s.good.length}</p>
      <h2 class="plan-h">${s.compared ? "Compare your point with an example" : "Write a point for this paragraph"}</h2>
      <p class="plan-big">“${esc(q.quote)}”</p>
      <p class="plan-src">${esc(this.source(q))}</p>
      <label class="plan-shows" for="plan-point">${s.compared ? "<b>Your point</b> (you can still change it)"
        : `What does this quote tell you about <b>${esc(s.plan.topic)}</b>? Answer the question in one sentence, and explain your idea with <b>because</b>, <b>but</b> or <b>so</b>. Leave the quote and technique for later.`}</label>
      <textarea id="plan-point" rows="3" maxlength="500" placeholder="${esc(AUTHOR_START(s.plan.text))}">${esc(s.point)}</textarea>
      ${s.compared ? `
        <p class="plan-shows plan-example"><b>Example:</b> ${esc(fit.point)}</p>
        <p class="plan-shows">Yours can be different. Check that it answers the question and that the quote proves it.</p>` : ""}
      <p class="model-result" role="status">${esc(s.msg)}</p>
      <div class="model-actions"><button type="button" class="check-btn" data-plan-point>${s.compared ? "Use my point" : "Compare with an example"}</button></div>`;
  },

  doneBody() {
    const s = this.state;
    const model = Data.models.find((m) => m.set === s.plan.set && !m.core);
    const rows = s.answers.map((a, i) => {
      const q = this.quote(a.quote);
      return `
        <li class="plan-row">
          <span class="model-label">Paragraph ${i + 1}</span>
          <span><b>Your point:</b> ${esc(a.point)}</span>
          <span class="plan-quote">“${esc(q.quote)}”</span>
          <span class="plan-src">${esc(this.source(q))}</span>
          <span><b>Technique:</b> ${esc(a.technique)}</span>
          <span><b>Key word:</b> ${esc(a.key)}</span>
          <span><b>What it shows:</b> ${esc(a.shows)}</span>
        </li>`;
    }).join("");
    return `
      <h2 class="plan-h" tabindex="-1">Your plan</h2>
      <p class="model-title">An argument you could make</p>
      <p class="plan-shows">${esc(s.plan.argument)}</p>
      <ol class="plan-rows">${rows}</ol>
      <p class="plan-shows"><b>Now try it:</b> choose one paragraph from your plan and write it on paper. Your plan isn’t saved here, so copy it first if you want to keep it.</p>
      <p class="model-result" role="status">${esc(s.msg)}</p>
      <div class="model-actions">
        ${this.inSet() ? `<button type="button" class="check-btn" data-plan-finish>Finish this step</button>`
          : `<a class="pill primary" href="#/text/${s.plan.text}/plan">Plan another question</a>`}
        <button type="button" class="pill" data-plan-copy>Copy my plan</button>
        <button type="button" class="pill" data-plan-again>Try this one again</button>
        ${model && !this.inSet() ? `<a class="pill" href="#/text/${s.plan.text}/model/${model.id}">Complete a model paragraph</a>` : ""}
      </div>`;
  },

  // Redraws only the planner itself, keeping the keyboard's place on the page.
  draw(top = false) {
    const main = app.querySelector("main.planner");
    if (!main) return;
    const was = document.activeElement;
    const attr = was && [...was.attributes].find((a) => a.name.startsWith("data-plan-"));
    main.innerHTML = this.body();
    const same = attr && [...main.querySelectorAll(`[${attr.name}]`)].find((el) => el.getAttribute(attr.name) === attr.value && !el.disabled);
    const target = (!top && same) || main.querySelector(".check-btn") || main.querySelector("button:not(:disabled)");
    if (target) target.focus({ preventScroll: true });
    if (top) main.scrollIntoView({ block: "start" });   // a new step starts with the question at the top
  },
};

const AUTHOR = {
  macbeth: "Shakespeare", inspector: "Priestley", "jekyll-hyde": "Stevenson", frankenstein: "Shelley", "power-conflict": "the poet",
};

const AUTHOR_START = (textId) => { const a = AUTHOR[textId] || "The writer"; return `${a[0].toUpperCase()}${a.slice(1)} presents…`; };

if (typeof app !== "undefined") {
  app.addEventListener("click", (event) => {
    if (!Planner.state || !event.target.closest("main.planner")) return;
    const hit = (name) => event.target.closest(`[data-plan-${name}]`);
    const pick = hit("pick"), tech = hit("tech"), key = hit("key");
    if (pick) { Planner.toggle(pick.dataset.planPick); Planner.draw(); }
    else if (hit("check")) { Planner.checkPicks(); Planner.draw();
      // Bring the first quote that did not fit into view, so its explanation is read.
      const bad = app.querySelector("main.planner .plan-card.bad");
      if (bad && Planner.state.good.length < Planner.NEEDED && !Planner.state.picked.length) bad.scrollIntoView({ block: "center" });
    }
    else if (hit("work")) { Planner.beginWork(); Planner.draw(true); }
    else if (tech) { Planner.chooseTechnique(tech.dataset.planTech); Planner.draw(); }
    else if (key) { Planner.chooseKey(Number(key.dataset.planKey)); Planner.draw(); }
    else if (hit("point")) {
      Planner.savePoint(app.querySelector("#plan-point").value);
      Planner.draw(Planner.state.pointDone);
    }
    else if (hit("copy")) {
      const say = (msg) => { Planner.state.msg = msg; Planner.draw(); };
      Promise.resolve().then(() => navigator.clipboard.writeText(Planner.asText()))
        .then(() => say("Copied. Paste it into a document to keep it."), () => say("This browser would not copy it. Select the plan and copy it yourself."));
    }
    else if (hit("finish")) finishModelStep();
    else if (hit("next")) { Planner.next(); Planner.draw(true); }
    else if (hit("again")) { Planner.start(Planner.state.plan); Planner.draw(true); }
  });
}
