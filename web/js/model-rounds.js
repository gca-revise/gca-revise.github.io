// The two analysis activities, "Build it" and the gap fill, as questions inside the mixed lessons.
// They are made from the teacher's approved core models (data/models.json) and played by rounds.js.
// They grow over a set (teacher, 25 Dec: "build up from simpler to longer over course of a set"):
//   sentence   tap the phrases of one sentence into order (nothing extra to catch you out)
//   words      finish one sentence: pick the phrase that fits (or tap single words, for a model with no phrases yet)
//   whole      pick HOW the technique works, then its EFFECT; until that is approved, tap the whole analysis into order (beta)
//   paragraph  fill the gaps in the whole model
// The Core knowledge set already ends with Build it and Complete it, so its lessons get only the short ones.
const ModelRounds = {
  // On for students since 25 Dec 2026. false hides them again, except with ?extras=on (Rounds.LIVE turns off all the new kinds).
  APPROVED: true,
  TEXTS: ["macbeth", "inspector", "jekyll-hyde"],
  KINDS: ["sentence", "words", "whole", "paragraph"],

  on() {
    return (this.APPROVED && Rounds.LIVE) || Rounds.preview();
  },
  modelsFor(textId) {
    if (!this.TEXTS.includes(textId) || !this.on()) return [];
    return Data.models.filter((m) => m.text === textId && m.core && (m.tiles || []).length);
  },

  // The phrases of the first sentence of the analysis.
  firstSentence(m) {
    return m.tiles.slice(0, m.tiles.findIndex((t) => /\.$/.test(t)) + 1);
  },
  // The analysis cut into sentences, each a list of {text} and {gap} pieces.
  sentences(m) {
    const out = [[]];
    for (const piece of m.parts[m.parts.length - 1].pieces) {
      if ("gap" in piece) { out[out.length - 1].push(piece); continue; }
      piece.text.split(/(\. )/).forEach((bit) => {
        if (bit === ". ") { out[out.length - 1].push({ text: "." }); out.push([]); }
        else if (bit) out[out.length - 1].push({ text: bit });
      });
    }
    return out.filter((s) => s.length);
  },
  note() {
    return typeof Screens === "undefined" ? "" : Screens.CORE_NOTE;
  },
  gapsIn(pieces) {
    return pieces.filter((p) => "gap" in p).map((p) => p.gap);
  },

  // One question, in the shape rounds.js plays ("order": tap things in turn; `extras` do not belong).
  question(m, kind) {
    const evidence = m.parts[0];
    const quote = Data.quotes.find((q) => q.id === m.quotes[0]) || {};
    const q = { id: `${kind}:${m.id}`, text: m.text, kind, group: "Core quotes", act: quote.act, scene: quote.scene, chapter: quote.chapter,
      shape: "order", evidence: evidence.text, approved: this.APPROVED, extras: [], slipsAllowed: 0 };
    if (kind === "sentence") {
      return { ...q, look: "phrases", question: "Tap the phrases in order to build the sentence.", events: this.firstSentence(m),
        explain: "The technique comes first, then how it works." };
    }
    if (kind === "whole" && this.effectFor(m)) {
      const e = this.effectFor(m);
      const model = { id: "", once: true, steps: e.steps, parts: [evidence, { label: "HOW, then EFFECT", text: [e.opening, ...e.steps.map((x) => x.answer)].join(" ") }] };
      return { ...q, shape: "phrases", question: "Build the strongest analysis.", evidence: "", model, events: e.steps.map((x) => x.answer),
        explain: "HOW the technique works comes first. Then the EFFECT says what it makes us think or feel, and why." };
    }
    if (kind === "whole") {
      return { ...q, look: "phrases", question: "Build the whole analysis. Two phrases do not belong.", events: m.tiles, extras: m.decoys, slipsAllowed: 1,
        beta: true, explain: `How the technique works comes first, then what it shows. ${this.note()}` };
    }
    // Whole phrases to pick from, each wrong one with its reason, where the model has them (phrases.js).
    const steps = typeof Phrases === "undefined" ? [] : Phrases.stepsFor(m);
    if (kind === "words" && steps.length) {
      const { ask, lead, answer, wrong, explain } = steps[0];
      return { ...q, shape: "choose", question: ask, stem: lead, answer, wrong, explain, events: [answer] };
    }
    if (kind === "paragraph" && steps.length) {
      return { ...q, shape: "phrases", question: "Complete the model.", evidence: "", model: m, events: steps.map((x) => x.answer), slipsAllowed: 1,
        explain: `Read the whole model through once more, out loud if you can. ${this.note()}` };
    }
    if (kind === "words") {
      // The sentence with the most gaps (the later one if they tie). The model's other key words are the wrong choices.
      const pieces = this.sentences(m).reduce((best, s) => (this.gapsIn(s).length >= this.gapsIn(best).length ? s : best), []);
      const events = this.gapsIn(pieces);
      return { ...q, look: "gaps", question: `Tap the word${events.length === 1 ? "" : "s"} to complete the sentence.`, pieces: [pieces], events,
        extras: m.gaps.filter((g) => !events.includes(g)), explain: "Read the whole sentence through once more." };
    }
    const pieces = m.parts.map((p) => p.pieces);
    return { ...q, look: "gaps", question: "Tap the words in order to complete the model.", evidence: "", pieces, events: pieces.flatMap((p) => this.gapsIn(p)), slipsAllowed: 1,
      explain: `Read the whole model through once more, out loud if you can. ${this.note()}` };
  },
  // The newer version of "Build the analysis": pick HOW the technique works, then its EFFECT (effects.csv). The teacher
  // found the first version weak (27 Dec), so it is marked beta and this takes its place, quote by quote, once approved.
  effectFor(m) {
    return Data.effects.find((e) => e.model === m.id && (e.approved || Rounds.preview()));
  },
  questionsFor(textId, kind) {
    return this.modelsFor(textId).map((m) => this.question(m, kind)).filter((q) => q.events.length);
  },

  // The questions of a kind for one set: the core models of the quotes it holds.
  questionsForSet(set, kind) {
    const mine = this.questionsFor(set.text, kind).filter((q) => set.quotes.includes(this.quoteOf(q)));
    if (set.kind === "core") return kind === "sentence" || kind === "words" ? mine : [];
    const long = Data.models.some((m) => m.set === set.id);   // the set already ends with a full paragraph to complete
    if (kind === "paragraph") return long ? [] : mine.slice(-1);
    // The last quote is met as the whole paragraph instead (unless it is the set's only one).
    if (kind === "whole" && !long && mine.length > 1) return mine.slice(0, -1);
    return mine;
  },
  quoteOf(q) {
    return Data.models.find((m) => m.id === q.id.split(":")[1]).quotes[0];
  },

  // ---- What rounds.js draws for these questions ----

  // What the student has built so far: the phrases in the tray, or the text with its gaps.
  soFar(q, placed, done) {
    if (q.look === "phrases") {
      const tiles = placed.map((o) => `<span class="build-tile placed${done ? " ok" : ""}">${esc(o.text)}</span>`).join("");
      return `<div class="build-tray${done ? " is-right" : ""}" aria-label="Your sentence so far">${tiles || `<span class="build-empty">Tap a phrase below to start</span>`}</div>`;
    }
    let n = 0;
    return q.pieces.map((pieces) => `<p class="model-part">${pieces.map((p) => {
      if (!("gap" in p)) return esc(p.text);
      const at = n++;
      return at < placed.length
        ? `<b class="rounds-gap is-filled">${esc(p.gap)}</b>`
        : `<span class="rounds-gap${at === placed.length ? " is-next" : ""}" role="img" aria-label="${at === placed.length ? "the gap to fill now" : "gap"}"></span>`;
    }).join("")}</p>`).join("");
  },
  // A sentence with one phrase missing from its end.
  stem(q, done) {
    return `<p class="model-part phrase-text">${esc(q.stem)} ${done ? `<span class="phrase-in">${esc(q.answer)}</span>.`
      : `<span class="phrase-gap is-now"><span aria-hidden="true">?</span><span class="g-sr">gap</span></span>`}</p>`;
  },
  slipText(q) {
    return q.look === "gaps" ? "That word does not fit the marked gap. Try another." : q.extras.length
      ? "That phrase does not come next, or does not belong. Try another." : "That phrase does not come next. Try another.";
  },
};
