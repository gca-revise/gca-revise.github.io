// "Complete it" with whole phrases: a model paragraph loses one phrase at a time. The student picks the phrase that
// finishes the idea from three, and a wrong pick says why it is wrong. A missed phrase comes back at the end, so
// the step is finished only when every phrase has been picked right. No points: the same as the typed gaps.
// The phrases come from phrases.csv (built into data/phrases.json). Students see only approved ones; ?extras=on
// shows the others on that device (the same switch as rounds.js). A paragraph with none keeps the typed gaps.
const Phrases = {
  // The off switch: change to false (and publish) and every paragraph goes back to typed gaps.
  ON: true,
  LONG: 700,   // letters: a paragraph longer than this fills more than a phone screen

  // A paragraph's gaps, in order. `lead` is the gap's own sentence up to the gap (for a one-sentence question).
  stepsFor(model) {
    if (!model || !model.parts.length || !(this.ON || model.steps)) return [];
    const text = model.parts[model.parts.length - 1].text;
    // HOW, then EFFECT brings its own steps (model-rounds.js).
    return (model.steps || Data.phrases.filter((p) => p.model === model.id && (p.approved || Rounds.preview()))).map((p) => {
      const at = text.indexOf(p.answer);
      return { ...p, at, lead: text.slice(text.lastIndexOf(". ", at) + 1, at).trim() };
    }).filter((p) => p.at >= 0);
  },

  // ---- The rules (no screen involved) ----

  start(model) {
    const steps = this.stepsFor(model);
    const s = { model, steps, queue: steps.map((_, i) => i), filled: [], picked: null, options: [] };
    this.open(s);
    return s;
  },
  open(s) {
    const step = s.steps[s.queue[0]];
    s.picked = null;
    s.options = step ? Engine.shuffle([{ text: step.answer, right: true }, ...step.wrong]) : [];
  },
  pick(s, index) {
    if (s.picked !== null || !s.options[index]) return;
    s.picked = index;
    s.filled.push(s.queue[0]);
  },
  // On to the next gap. A missed one is emptied again and goes to the back of the queue (`once`: it stays filled in).
  next(s) {
    if (s.picked === null) return;
    const at = s.queue.shift();
    if (!s.options[s.picked].right && !s.model.once) {
      s.queue.push(at);
      s.filled = s.filled.filter((i) => i !== at);
    }
    this.open(s);
  },

  // ---- The screen ----

  screen(run) {
    if (!run.phrases) run.phrases = this.start(run.model);
    const look = TEXT_LOOK[run.textId], lesson = run.lesson, back = `#/text/${run.textId}/set/${lesson.setId}`;
    return `
      ${Screens.pageHead("Complete the paragraph", (lesson.modelNote ? lesson.modelNote + ": " : "") + run.model.title, look.colour, look.tint, back)}
      <main class="wrap" data-text="${esc(run.textId)}" style="--accent:${look.colour};--tint:${look.tint}">
        <section class="model-box plan-box rounds phrase-box">${this.body(run.phrases, back)}</section>
      </main>`;
  },

  // The paragraph so far: it stops at the furthest gap reached, so nothing after it is given away.
  paragraph(s) {
    const text = s.model.parts[s.model.parts.length - 1].text;
    // In a long paragraph a missed gap is asked again at its own place, so the question is never far below its gap.
    const furthest = s.queue.length && text.length > this.LONG ? s.queue[0] : Math.max(...s.filled, s.queue.length ? s.queue[0] : -1);
    let html = "", from = 0;
    for (let i = 0; i < s.steps.length; i++) {
      const { at, answer } = s.steps[i];
      html += esc(text.slice(from, at));
      from = at + answer.length;
      const filled = s.filled.includes(i);
      if (filled) html += `<span class="phrase-in">${esc(answer)}</span>`;
      else html += `<span class="phrase-gap${i === s.queue[0] ? " is-now" : ""}"><span aria-hidden="true">?</span><span class="g-sr">gap</span></span>`;
      if (i === furthest && (!filled || i < s.steps.length - 1)) return html;
    }
    return html + esc(text.slice(from));
  },

  body(s, back) {
    const step = s.steps[s.queue[0]], evidence = s.model.parts[0], analysis = s.model.parts[s.model.parts.length - 1];
    const answered = s.picked !== null, right = answered && !!s.options[s.picked].right;
    const last = (right || s.model.once) && s.queue.length === 1;
    const given = evidence === analysis ? "" : `
      <p class="model-title">${esc(evidence.label || "Evidence")}</p>
      <p class="model-part">${esc(evidence.text)}</p>`;   // a full-length model is one part, with its quotes inside it
    const paragraph = `${given}
      <p class="model-title">${esc(analysis.label || (given ? "Analysis" : "Model paragraph"))}</p>
      <p class="model-part phrase-text">${this.paragraph(s)}</p>`;
    if (!step) {
      return `${paragraph}
        ${s.model.core ? `<p class="bank-help">${esc(Screens.CORE_NOTE)}</p>` : ""}
        <p class="model-result" role="status">That is the whole paragraph. Read it through once more, out loud if you can.</p>
        <div class="model-actions">
          <button type="button" class="check-btn is-right" data-model-continue>Finish this step</button>
          <a class="pill" href="${back}">Back to the set</a>
        </div>`;
    }
    const options = s.options.map((o, i) => {
      const cls = answered ? (o.right ? " ok" : i === s.picked ? " bad" : "") : "";
      const mark = cls === " ok" ? (s.model.once ? "✓ Strongest" : "✓ Right answer") : cls === " bad" ? "✗ Your answer" : "";
      return `<button type="button" class="plan-card${cls}" data-phrase-pick="${i}"${answered ? " disabled" : ""}>${esc(o.text)}${mark ? `<span class="plan-why">${mark}</span>` : ""}</button>`;
    }).join("");
    return `${paragraph}
      <h2 class="plan-h phrase-ask" tabindex="-1">${esc(step.ask)}</h2>
      <div class="plan-list">${options}</div>
      <div role="status">${answered ? `<p class="plan-shows plan-example ${right ? "is-right" : "is-wrong"}"><b>${right ? "Correct!" : "Not quite."}</b> ${esc(right ? step.explain : s.options[s.picked].why)}${right || s.model.once ? "" : " You’ll get another go at the end."}</p>` : ""}</div>
      <div class="model-actions${answered ? (right ? " is-right" : " is-wrong") : ""}">${answered
        ? `<button type="button" class="check-btn" data-phrase-next>${last ? (s.model.once ? "See the whole analysis" : "See the whole paragraph") : "Continue"}</button>`
        : back ? `<a class="pill" href="${back}">Back to the set</a>` : ""}</div>`;
  },

  draw(top = false) {
    const box = app.querySelector(".phrase-box");
    if (!box) return;
    box.innerHTML = this.body(run.phrases, `#/text/${run.textId}/set/${run.lesson.setId}`);
    const target = box.querySelector("[data-phrase-next], [data-model-continue]") || box.querySelector(".phrase-ask");
    target.focus({ preventScroll: true });
    const text = box.querySelector(".phrase-text"), gap = text.textContent.length > this.LONG / 2 && text.querySelector(".is-now");
    if (top) (gap || text).scrollIntoView({ block: "start" });
    else target.scrollIntoView({ block: "nearest" });
  },
};

if (typeof app !== "undefined") {
  app.addEventListener("click", (event) => {
    if (typeof run === "undefined" || !run || !run.phrases) return;
    const pick = event.target.closest("[data-phrase-pick]");
    if (pick) { Phrases.pick(run.phrases, Number(pick.dataset.phrasePick)); Phrases.draw(); }
    else if (event.target.closest("[data-phrase-next]")) { Phrases.next(run.phrases); Phrases.draw(true); }
  });
}
