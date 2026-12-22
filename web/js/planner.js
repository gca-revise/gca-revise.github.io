// Essay planner: an exam-style question, then the student (1) picks three quotes that fit it, (2) names the
// technique and taps a key word in each, and (3) sees the finished plan.
// The questions come from essay-questions.csv and essay-quotes.csv (built into data/plans.json).
// Students see only questions the teacher has approved. ?planner=on shows the unapproved ones on that
// device as well, for checking (?planner=off stops that). Nothing is saved and no points are earned.
const Planner = {
  NEEDED: 3,      // quotes in a finished plan
  FITS_SHOWN: 4,  // quotes that fit, out of those in the data (a different mix each time)
  state: null,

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
      at: 0, options: [], wrongTech: [], tech: false, wrongKeys: [], key: "",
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
    Object.assign(this.state, { options: Engine.shuffle([fit.technique, ...fit.wrong]), wrongTech: [], tech: false, wrongKeys: [], key: "", msg: "" });
  },

  chooseTechnique(name) {
    const s = this.state;
    if (s.tech) return;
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
      s.answers[s.at] = { quote: this.current().quote, technique: this.current().technique, key: s.key, shows: this.current().shows };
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

  // ---- The screens ----

  // The card on a text's page (nothing if the text has no questions to show).
  card(textId) {
    const plans = this.plansFor(textId);
    if (!plans.length) return "";
    return `
      <section class="card">
        <div class="card-top"><h2>Essay planner</h2><span class="count">${plans.length} question${plans.length === 1 ? "" : "s"}</span></div>
        <p class="level-hint">Choose three quotes for an exam question and build a plan.</p>
        <div class="pills"><a class="pill primary" href="#/text/${textId}/plan">Plan an answer</a></div>
      </section>`;
  },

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
      ${Screens.pageHead("Essay planner", plan.question, look.colour, look.tint)}
      <main class="wrap planner" style="--accent:${look.colour};--tint:${look.tint}">${this.body()}</main>`;
  },

  source(q) {
    return [Data.quoteWho(q), Data.quoteWhere(q)].filter(Boolean).join(", ");
  },

  body() {
    const s = this.state;
    const inner = s.step === "pick" ? this.pickBody() : s.step === "work" ? this.workBody() : this.doneBody();
    return `<section class="model-box plan-box">${inner}</section>`;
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
        <a class="pill" href="#/text/${s.plan.text}/plan">All questions</a>
      </div>`;
  },

  workBody() {
    const s = this.state;
    const fit = this.current();
    const q = this.quote(fit.quote);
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
      <div class="build-bank">${options}</div>
      ${s.key ? `<p class="plan-shows">${esc(fit.shows)}</p>` : ""}
      <p class="model-result" role="status">${esc(s.msg)}</p>
      <div class="model-actions">
        ${s.key ? `<button type="button" class="check-btn" data-plan-next>${s.at + 1 < s.good.length ? "Next quote" : "See my plan"}</button>` : ""}
      </div>`;
  },

  doneBody() {
    const s = this.state;
    const model = Data.models.find((m) => m.set === s.plan.set && !m.core);
    const rows = s.answers.map((a, i) => {
      const q = this.quote(a.quote);
      return `
        <li class="plan-row">
          <span class="model-label">Paragraph ${i + 1}</span>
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
      <p class="plan-shows"><b>Now try it:</b> choose one paragraph from your plan and write it on paper.</p>
      <div class="model-actions">
        <a class="pill primary" href="#/text/${s.plan.text}/plan">Plan another question</a>
        <button type="button" class="pill" data-plan-again>Try this one again</button>
        ${model ? `<a class="pill" href="#/text/${s.plan.text}/model/${model.id}">Complete a model paragraph</a>` : ""}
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
    if (top) window.scrollTo(0, 0);
  },
};

const AUTHOR = {
  macbeth: "Shakespeare", inspector: "Priestley", "jekyll-hyde": "Stevenson", frankenstein: "Shelley", "power-conflict": "the poet",
};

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
    else if (hit("next")) { Planner.next(); Planner.draw(true); }
    else if (hit("again")) { Planner.start(Planner.state.plan); Planner.draw(true); }
  });
}
