// Rounds: short groups of questions on the story of a text, its context, and which analysis is strongest.
// The questions come from rounds.csv (built into data/rounds.json). Two shapes:
//   "choose": one right answer, wrong ones (each may carry its own reason), then an explanation.
//   "order":  tap the events in the order they happen.
// Students see only questions the teacher has approved. ?extras=on shows the others on that device as well,
// for checking (?extras=off stops that). For now a round earns no points and saves nothing.
const Rounds = {
  KINDS: {
    story: { name: "Story of the play", blurb: "Who does what, and in what order." },
    context: { name: "Context", blurb: "The ideas and events behind the play, linked to quotes." },
    analysis: { name: "Best analysis", blurb: "All four comments are true. Which is the strongest?" },
  },
  state: null,

  preview() {
    return typeof Look !== "undefined" && Look.remember("extras", "gca-extras") === "on";
  },
  questionsFor(textId, kind) {
    return Data.rounds.filter((q) => q.text === textId && q.kind === kind && (q.approved || this.preview()));
  },
  // The groups of a kind, in the order of the data: [{id, name, questions}].
  groupsFor(textId, kind) {
    const groups = [];
    for (const q of this.questionsFor(textId, kind)) {
      let g = groups.find((x) => x.name === q.group);
      if (!g) groups.push(g = { id: q.group.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name: q.group, questions: [] });
      g.questions.push(q);
    }
    return groups;
  },

  // ---- The rules (no screen involved) ----

  start(textId, kind, group) {
    this.state = { textId, kind, group, queue: group.questions.map((q) => ({ q, again: false })), at: 0, right: 0, missed: [] };
    this.open();
    return this.state;
  },
  current() {
    return this.state.queue[this.state.at];
  },
  open() {
    const s = this.state, item = this.current();
    Object.assign(s, { picked: null, placed: 0, slips: [], done: false, msg: "" });
    if (!item) return;
    const q = item.q;
    s.options = Engine.shuffle(q.shape === "order"
      ? q.events.map((text, i) => ({ text, i }))
      : [{ text: q.answer, right: true }, ...q.wrong.map((w) => ({ text: w.text, why: w.why }))]);
    // Events must not start out already in order.
    if (q.shape === "order" && s.options.every((o, i) => o.i === i)) s.options.push(s.options.shift());
  },

  tap(index) {
    const s = this.state, item = this.current(), option = s.options[index];
    if (!item || s.done || !option) return;
    if (item.q.shape === "choose") {
      s.picked = index;
      this.settle(!!option.right);
    } else if (option.i === s.placed) {
      s.placed += 1;
      s.slips = [];
      s.msg = "";
      if (s.placed === s.options.length) this.settle(!s.slipped);
    } else if (option.i > s.placed && !s.slips.includes(index)) {
      s.slips.push(index);
      s.slipped = true;
      s.msg = "Something else happens before that. Try again.";
    }
  },
  // A missed question comes back once, at the end of the round. Only first tries count in the result.
  settle(right) {
    const s = this.state, item = this.current();
    s.done = true;
    s.wasRight = right;
    s.slipped = false;
    if (item.again) return;
    if (right) s.right += 1;
    else {
      s.missed.push(item.q);
      s.queue.push({ q: item.q, again: true });
    }
  },
  next() {
    if (!this.state.done) return;
    this.state.at += 1;
    this.open();
  },

  // ---- The screens ----

  page(textId, title, sub, back, inner) {
    const look = TEXT_LOOK[textId];
    return `
      ${Screens.pageHead(title, sub, look.colour, look.tint, back)}
      <main class="wrap rounds" style="--accent:${look.colour};--tint:${look.tint}">${inner}</main>`;
  },

  // The cards on a text's own screen, one for each kind with something to show.
  cards(textId) {
    return Object.keys(this.KINDS).map((kind) => {
      const list = this.questionsFor(textId, kind);
      if (!list.length) return "";
      const hidden = list.some((q) => !q.approved);
      return `
        <a class="card core-card rounds-card" href="#/text/${textId}/${kind}">
          <div class="card-top"><h2>${esc(this.KINDS[kind].name)}</h2><span class="count">${plural(list.length, "question")}</span></div>
          <p class="level-hint">${esc(this.KINDS[kind].blurb)}${hidden ? " <b>Preview: students can’t see this yet.</b>" : ""}</p></a>`;
    }).join("");
  },

  listScreen(textId, kind) {
    const groups = this.groupsFor(textId, kind);
    if (!groups.length) return Screens.notFound();
    return this.page(textId, this.KINDS[kind].name, Data.text(textId).name, `#/text/${textId}`, `
      <section class="model-box plan-box">
        <h2 class="plan-h">Choose a round</h2>
        <div class="plan-list">${groups.map((g) => `
          <a class="plan-card" href="#/text/${textId}/${kind}/${g.id}">${esc(g.name)}<span class="plan-src">${plural(g.questions.length, "question")}</span></a>`).join("")}
        </div>
      </section>`);
  },

  screen(textId, kind, groupId) {
    const group = this.groupsFor(textId, kind).find((g) => g.id === groupId);
    if (!group) return Screens.notFound();
    this.start(textId, kind, group);
    return this.page(textId, group.name, this.KINDS[kind].name, `#/text/${textId}/${kind}`, this.body());
  },

  body() {
    return `<section class="model-box plan-box">${this.current() ? this.questionBody() : this.doneBody()}</section>`;
  },

  where(q) {
    return q.act ? `Act ${q.act}${q.scene ? `, Scene ${q.scene}` : ""}` : "";
  },

  questionBody() {
    const s = this.state, item = this.current(), q = item.q, order = q.shape === "order";
    const placed = order ? s.options.filter((o) => o.i < s.placed).sort((a, b) => a.i - b.i) : [];
    const options = s.options.map((o, i) => {
      if (order && o.i < s.placed) return "";
      const cls = order ? (s.slips.includes(i) ? " bad" : "") : s.done ? (o.right ? " ok" : i === s.picked ? " bad" : "") : "";
      // After an answer, the reason a weaker answer is weaker is shown on the one picked, or on all of them for "best analysis".
      const why = s.done && !order && o.why && (i === s.picked || q.kind === "analysis") ? `<span class="plan-why">${esc(o.why)}</span>` : "";
      const mark = cls === " ok" ? `<span class="plan-why">✓ ${q.kind === "analysis" ? "Strongest" : "Right answer"}</span>` : cls === " bad" && !order ? `<span class="plan-why">✗ Your answer</span>` : "";
      return `<button type="button" class="plan-card${cls}" data-round-tap="${i}"${s.done || (order && s.slips.includes(i)) ? " disabled" : ""}>${esc(o.text)}${mark}${why}</button>`;
    }).join("");
    const last = s.at + 1 >= s.queue.length;
    return `
      <p class="model-title">Question ${s.at + 1} of ${s.queue.length}${item.again ? " · Another go" : ""}</p>
      ${q.quote ? `<p class="plan-big">“${esc(q.quote)}”</p>` : ""}
      ${q.quote || q.kind !== "context" ? `<p class="plan-src">${esc(this.where(q))}</p>` : ""}
      <h2 class="plan-h" tabindex="-1">${esc(q.question)}</h2>
      ${placed.length ? `<ol class="rounds-order">${placed.map((o) => `<li>${esc(o.text)}</li>`).join("")}</ol>` : ""}
      ${options ? `<div class="plan-list">${options}</div>` : ""}
      <div role="status">
        ${s.msg ? `<p class="model-result">${esc(s.msg)}</p>` : ""}
        ${s.done ? `<p class="plan-shows plan-example"><b>${s.wasRight ? "Correct!" : order ? "In order now." : "Not quite."}</b> ${q.kind === "analysis" ? "Why the green answer is strongest: " : ""}${esc(q.explain)}${!s.wasRight && !item.again ? " You’ll get another go at the end." : ""}</p>` : ""}
      </div>
      ${s.done ? `<div class="model-actions"><button type="button" class="check-btn" data-round-next>${last ? "See your result" : "Next question"}</button></div>` : ""}`;
  },

  doneBody() {
    const s = this.state, total = s.group.questions.length;
    const groups = this.groupsFor(s.textId, s.kind);
    const next = groups[groups.findIndex((g) => g.id === s.group.id) + 1];
    return `
      <h2 class="plan-h" tabindex="-1">Round finished</h2>
      <p class="plan-shows">You got <b>${s.right} of ${total}</b> right first time.</p>
      ${s.missed.length ? `<p class="model-title">To look at again</p>
        <ul class="rounds-missed">${s.missed.map((q) => `<li><b>${esc(q.question)}</b><br>${esc(q.shape === "order" ? q.events.join(" → ") : q.answer)}</li>`).join("")}</ul>` : ""}
      <div class="model-actions">
        ${next ? `<a class="check-btn rounds-link" href="#/text/${s.textId}/${s.kind}/${next.id}">Next: ${esc(next.name)}</a>` : ""}
        <button type="button" class="pill" data-round-again>Play this round again</button>
        <a class="pill" href="#/text/${s.textId}/${s.kind}">All rounds</a>
      </div>`;
  },

  // Redraws the round. A new question starts at the top; otherwise the keyboard's place is kept.
  draw(top = false) {
    const main = app.querySelector("main.rounds");
    if (!main) return;
    main.innerHTML = this.body();
    const target = top ? main.querySelector("h2") : main.querySelector("[data-round-next]") || main.querySelector("[data-round-tap]:not(:disabled)");
    if (target) target.focus({ preventScroll: true });
    if (top) window.scrollTo(0, 0);
    else if (this.state.done) target.scrollIntoView({ block: "nearest" });
  },
};

// Put the cards on the text screen, under "Start here: Core knowledge".
(() => {
  if (typeof Screens === "undefined") return;   // the rule checks load this file without the screens
  const text = Screens.text;
  Screens.text = (id) => {
    const html = text.call(Screens, id);
    const cards = Data.text(id) ? Rounds.cards(id) : "";
    if (!cards) return html;
    const core = /<a class="card core-card"[\s\S]*?<\/a>/;
    return core.test(html) ? html.replace(core, (m) => m + cards) : html.replace(/<main[^>]*>/, (m) => m + cards);
  };
})();

if (typeof app !== "undefined") {
  app.addEventListener("click", (event) => {
    if (!Rounds.state || !event.target.closest("main.rounds")) return;
    const tap = event.target.closest("[data-round-tap]");
    if (tap) { Rounds.tap(Number(tap.dataset.roundTap)); Rounds.draw(); }
    else if (event.target.closest("[data-round-next]")) { Rounds.next(); Rounds.draw(true); }
    else if (event.target.closest("[data-round-again]")) { Rounds.start(Rounds.state.textId, Rounds.state.kind, Rounds.state.group); Rounds.draw(true); }
  });
}
