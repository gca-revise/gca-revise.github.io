// Questions on what happens in a text, its context, which analysis is strongest, and the writer's message.
// They are scattered through the lessons of the sets named in the data (Data.lessonSteps, mixer.js): what
// happens comes first, then context, and analysis and message come last. #/text/<text>/story (or context,
// analysis, message) lists them all in rounds, for checking; those rounds earn no points and save nothing.
// The questions come from rounds.csv (built into data/rounds.json). Two shapes:
//   "choose": one right answer, wrong ones (each may carry its own reason), then an explanation.
//   "order":  tap the events in the order they happen.
// Students see only questions the teacher has approved. ?extras=on shows the others on that device as well,
// for checking (?extras=off stops that).
const Rounds = {
  // The master switch. false hides every one of these questions from students at once, and the analysis activities
  // in lessons too (model-rounds.js). Nothing is lost: progress stays, and true brings them back.
  LIVE: true,
  KINDS: {
    story: { name: "What happens", ao: "AO1" },
    context: { name: "Context", ao: "AO3" },
    analysis: { name: "Best analysis", ao: "AO2" },
    message: { name: "The writer’s message", ao: "AO3" },
    // Made from the core models (model-rounds.js), from short to long.
    sentence: { name: "Build a sentence", ao: "AO2" },
    words: { name: "Finish the sentence", ao: "AO2" },
    whole: { name: "Build the analysis", ao: "AO2" },
    paragraph: { name: "Complete the model", ao: "AO2" },
  },
  // The assessment objective (what the exam marks are for) that a question practises, in students' words.
  AO: { AO1: "Knowing the text", AO2: "How it is written", AO3: "Message and context" },
  // The ladder shown on "Best analysis" once it is answered: what kind of comment each choice is, weakest first.
  // Each wrong answer's step is in rounds.csv (rungs). SHOW_LADDER false hides the labels.
  SHOW_LADDER: true,
  LADDER: { plot: "Retells the plot", technique: "Names the technique", thin: "True but thin", best: "HOW, then EFFECT" },
  // Texts whose reasons for wrong answers (what happens, context, message) students may see. Until a text is
  // listed here, its reasons show only with ?extras=on. Best analysis always shows its reasons.
  WHY_LIVE: [],
  state: null,

  whyShown(q) {
    return q.kind === "analysis" || this.WHY_LIVE.includes(q.text) || this.preview();
  },
  rungText(rung) {
    if (!this.SHOW_LADDER || !rung) return "";
    if (rung === "misread") return "Misreads the quote";
    const steps = Object.keys(this.LADDER);
    return `Step ${steps.indexOf(rung) + 1} of ${steps.length}: ${this.LADDER[rung]}`;
  },
  preview() {
    return typeof Look !== "undefined" && Look.remember("extras", "gca-extras") === "on";
  },
  questionsFor(textId, kind) {
    if (ModelRounds.KINDS.includes(kind)) return ModelRounds.questionsFor(textId, kind);
    return Data.rounds.filter((q) => q.text === textId && q.kind === kind && ((q.approved && this.LIVE) || this.preview()));
  },
  // The questions of a kind that belong in a set, as lesson items (see Data.lessonSteps).
  itemsFor(set, kind) {
    const mine = ModelRounds.KINDS.includes(kind) ? ModelRounds.questionsForSet(set, kind)
      : this.questionsFor(set.text, kind).filter((q) => q.sets.includes(set.id));
    return mine.map((q) => this.item(q));
  },
  item(q) {
    return { id: "rd:" + q.id, round: q, word: q.question, definition: this.answerText(q) };
  },
  // The right answer in one line, for the lists of what to look at again.
  answerText(q) {
    if (q.shape === "phrases") return q.model.once ? q.model.parts[1].text : q.events.join(", ");
    if (q.shape !== "order") return q.stem ? `${q.stem} ${q.answer}` : q.answer;
    return q.events.join(q.look === "phrases" ? " " : q.look === "gaps" ? ", " : " → ");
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
    Object.assign(s, { picked: null, placed: 0, slips: [], slipCount: 0, done: false, msg: "" });
    if (!item) return;
    const q = item.q;
    s.phrases = null;
    if (q.shape === "phrases") {   // a whole model, one phrase at a time (phrases.js has the rules)
      s.phrases = Phrases.start(q.model);
      s.options = [];
      return;
    }
    s.options = Engine.shuffle(q.shape === "order"
      ? [...q.events.map((text, i) => ({ text, i })), ...(q.extras || []).map((text) => ({ text, i: Infinity }))]   // extras never fit
      : [{ text: q.answer, right: true }, ...q.wrong.map((w) => ({ text: w.text, why: w.why, rung: w.rung }))]);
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
      if (s.placed === item.q.events.length) this.settle(s.slipCount <= (item.q.slipsAllowed || 0));
    } else if (option.i > s.placed && !s.slips.includes(index)) {
      s.slips.push(index);
      s.slipCount += 1;
      s.msg = item.q.look ? ModelRounds.slipText(item.q) : "Something else happens before that. Try again.";
    }
  },
  // The same two taps for a whole model: pick a phrase, then go on. It is done once every phrase is in.
  pickPhrase(index) {
    const s = this.state, p = s.phrases;
    if (!p || s.done || p.picked !== null || !p.options[index]) return;
    Phrases.pick(p, index);
    if (!p.options[index].right) s.slipCount += 1;
  },
  nextPhrase() {
    const s = this.state;
    if (!s.phrases || s.done) return;
    Phrases.next(s.phrases);
    if (!s.phrases.queue.length) this.settle(s.slipCount <= (this.current().q.slipsAllowed || 0));
  },
  // A missed question comes back once, at the end of the round. Only first tries count in the result.
  settle(right) {
    const s = this.state, item = this.current();
    s.done = true;
    s.wasRight = right;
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

  // ---- One question inside a set's lesson (see Mix.show) ----

  startOne(q, again) {
    this.state = { textId: q.text, kind: q.kind, group: null, queue: [{ q, again: !!again }], at: 0, right: 0, missed: [] };
    this.open();
  },
  // The question has been answered: save it, score it like any other question, and keep the streak going.
  scoreInLesson() {
    const s = run.session, right = this.state.wasRight, id = s.current.id;
    if (right) {
      s.right += 1;
      s.streak += 1;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
    } else {
      s.wrong += 1;
      s.streak = 0;
    }
    Store.recordAnswer(id, right, right);
    run.lastGain = Points.forAnswer(id, right, !s.missed[id], s.streak);
    if (!right) s.missed[id] = (s.missed[id] || 0) + 1;
    run.earned = (run.earned || 0) + run.lastGain;
    s.points = run.earned;
    if (right) {
      Sound.ding();
      Celebrate.check(s.streak);
    } else Sound.miss();
    if (typeof Haptic !== "undefined") Haptic[right ? "right" : "wrong"]();
    if (run.review) Review.onReviewAnswer(id, right);
    run.phase = right ? "right" : "wrong";
  },
  lessonScreen(run) {
    const look = TEXT_LOOK[run.textId];
    return `
      <div class="run q" data-text="${esc(run.textId)}" style="--accent:${look.colour};--tint:${look.tint}">
        ${Screens.runBar(run, true)}
        <main class="wrap rounds">${this.body()}</main>
      </div>`;
  },
  inLesson() {
    return typeof run !== "undefined" && !!run && run.kind === "round";
  },

  // ---- The screens ----

  page(textId, title, sub, back, inner) {
    const look = TEXT_LOOK[textId];
    return `
      ${Screens.pageHead(title, sub, look.colour, look.tint, back)}
      <main class="wrap rounds" style="--accent:${look.colour};--tint:${look.tint}">${inner}</main>`;
  },

  // A list of every round of one kind, for checking the questions (not linked from the students' screens).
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
    if (q.chapter) return `Chapter ${q.chapter}`;
    return q.act ? `Act ${q.act}${q.scene ? `, Scene ${q.scene}` : ""}` : "";
  },

  questionBody() {
    const s = this.state, item = this.current(), q = item.q, order = q.shape === "order";
    const placed = order ? s.options.filter((o) => o.i < s.placed).sort((a, b) => a.i - b.i) : [];
    const options = s.options.map((o, i) => {
      if (order && (o.i < s.placed || s.done)) return "";
      const cls = order ? (s.slips.includes(i) ? " bad" : "") : s.done ? (o.right ? " ok" : i === s.picked ? " bad" : "") : "";
      // After an answer, the reason a weaker answer is weaker is shown on the one picked, or on all of them for "best analysis".
      const why = s.done && !order && o.why && this.whyShown(q) && (i === s.picked || q.kind === "analysis") ? `<span class="plan-why">${esc(o.why)}</span>` : "";
      const mark = cls === " ok" ? `<span class="plan-why">✓ ${q.kind === "analysis" ? "Strongest" : "Right answer"}</span>` : cls === " bad" && !order ? `<span class="plan-why">✗ Your answer</span>` : "";
      const rung = s.done && q.kind === "analysis" ? this.rungText(o.right ? "best" : o.rung) : "";
      return `<button type="button" class="${q.look ? "build-tile" : "plan-card"}${cls}" data-round-tap="${i}"${s.done || (order && s.slips.includes(i)) ? " disabled" : ""}>${esc(o.text)}${mark}${rung ? `<span class="plan-why plan-rung">${rung}</span>` : ""}${why}</button>`;
    }).join("");
    const lesson = this.inLesson();
    const last = s.at + 1 >= s.queue.length;
    const review = lesson && run.review;   // Due today: asked once, with no second try
    const count = !lesson ? null : review ? { label: "Due today", count: `${run.session.index} of ${run.session.items.length}` } : Mix.countCard(run.mix);
    const lastInLesson = lesson && !review && run.mix.index >= run.mix.queue.length - 1 && (s.wasRight || item.again);
    const next = lesson
      ? `<button type="button" class="check-btn" data-action="next">${lastInLesson ? "Finish lesson" : review && run.session.index >= run.session.items.length ? "See your result" : "Continue"}</button>`
      : `<button type="button" class="check-btn" data-round-next>${last ? "See your result" : "Next question"}</button>`;
    // Green for an answer that is right (or has now been put right), red only for a wrong one.
    const mood = s.wasRight || order || s.phrases ? "is-right" : "is-wrong";
    const gain = lesson && s.done && s.wasRight ? Screens.gainText(run) : "";
    return `
      <p class="model-title">${lesson ? `${this.KINDS[q.kind].name} · ${count.label.split(" · ")[0]} ${count.count}` : `Question ${s.at + 1} of ${s.queue.length}${item.again ? " · Another go" : ""}`}${q.beta && typeof Planner !== "undefined" ? Planner.BETA : ""}</p>
      <p class="rounds-ao"><b>${this.KINDS[q.kind].ao}</b> ${this.AO[this.KINDS[q.kind].ao]}</p>
      ${q.quote ? `<p class="plan-big">“${esc(q.quote)}”</p>` : ""}
      ${q.quote || q.kind !== "context" ? `<p class="plan-src">${esc(this.where(q))}</p>` : ""}
      <h2 class="plan-h" tabindex="-1">${esc(q.question)}</h2>
      ${q.evidence ? `<p class="model-part">${esc(q.evidence)}</p>` : ""}
      ${q.stem ? ModelRounds.stem(q, s.done) : ""}
      ${s.phrases ? (s.done ? s.phrases.model.parts.map((p, i) => `<p class="model-part${i ? " phrase-text" : ""}">${i ? Phrases.paragraph(s.phrases) : esc(p.text)}</p>`).join("") : Phrases.body(s.phrases, "")) : ""}
      ${q.look ? ModelRounds.soFar(q, placed, s.done) : placed.length ? `<ol class="rounds-order">${placed.map((o) => `<li>${esc(o.text)}</li>`).join("")}</ol>` : ""}
      ${options ? `<div class="${q.look ? "build-bank" : "plan-list"}">${options}</div>` : ""}
      <div role="status">
        ${s.msg ? `<p class="model-result">${esc(s.msg)}</p>` : ""}
        ${s.done ? `<p class="plan-shows plan-example ${mood}"><b>${s.wasRight ? `Correct!${gain}` : q.look === "gaps" || s.phrases ? (q.model && q.model.once ? "Here is the whole analysis." : "Complete now.") : order ? "In order now." : "Not quite."}</b> ${q.kind === "analysis" ? "Why the green answer is strongest: " : ""}${esc(q.explain)}${review ? ` ${Screens.reviewNote(s.wasRight, run)}` : !s.wasRight && !item.again ? " You’ll get another go at the end." : ""}</p>` : ""}
      </div>
      ${s.done ? `<div class="report-spot"><div class="model-actions ${mood}">${next}${lesson && typeof Report !== "undefined" ? Report.link() : ""}</div></div>` : ""}`;
  },

  doneBody() {
    const s = this.state, total = s.group.questions.length;
    const groups = this.groupsFor(s.textId, s.kind);
    const next = groups[groups.findIndex((g) => g.id === s.group.id) + 1];
    return `
      <h2 class="plan-h" tabindex="-1">Round finished</h2>
      <p class="plan-shows">You got <b>${s.right} of ${total}</b> right first time.</p>
      ${s.missed.length ? `<p class="model-title">To look at again</p>
        <ul class="rounds-missed">${s.missed.map((q) => `<li><b>${esc(q.question)}</b><br>${esc(this.answerText(q))}</li>`).join("")}</ul>` : ""}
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
    const target = top ? main.querySelector("h2") : main.querySelector("[data-round-next], [data-action='next'], [data-phrase-next]") || main.querySelector("[data-round-tap]:not(:disabled), [data-phrase-pick]:not(:disabled)");
    if (target) target.focus({ preventScroll: true });
    if (top) window.scrollTo(0, 0);
    else if (this.state.done || (this.state.phrases && this.state.phrases.picked !== null)) target.scrollIntoView({ block: "nearest" });
  },
};

if (typeof app !== "undefined") {
  app.addEventListener("click", (event) => {
    if (!Rounds.state || !event.target.closest("main.rounds")) return;
    const tap = event.target.closest("[data-round-tap]");
    const pick = event.target.closest("[data-phrase-pick]"), nextPhrase = event.target.closest("[data-phrase-next]");
    if (tap || pick || nextPhrase) {
      const before = Rounds.state.done;
      if (tap) Rounds.tap(Number(tap.dataset.roundTap));
      else if (pick) Rounds.pickPhrase(Number(pick.dataset.phrasePick));
      else Rounds.nextPhrase();
      if (Rounds.inLesson() && Rounds.state.done && !before) {
        Rounds.scoreInLesson();
        drawRun(true);   // the streak and the bar at the top change too
      }
      Rounds.draw();
      if (nextPhrase) app.querySelector(".phrase-text").scrollIntoView({ block: "start" });
    }
    else if (event.target.closest("[data-round-next]")) { Rounds.next(); Rounds.draw(true); }
    else if (event.target.closest("[data-round-again]")) { Rounds.start(Rounds.state.textId, Rounds.state.kind, Rounds.state.group); Rounds.draw(true); }
  });
}
