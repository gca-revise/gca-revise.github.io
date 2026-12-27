// Loads the JSON files made by build_data.py.
const Data = {
  texts: [],
  vocab: [],
  quotes: [],
  techniques: [],
  sets: [],
  models: [],
  phrases: [],
  effects: [],
  plans: [],
  rounds: [],

  // Fetches all the data files at once. data.js is the first script on the page, so this starts
  // while the other scripts are still downloading (instead of waiting for them all to finish).
  // Keep the text `data/${name}.json` exactly as it is: the publish step tags it with ?v=<commit>.
  fetchAll() {
    const get = (name) =>
      fetch(`data/${name}.json`).then((r) => {
        if (!r.ok) throw new Error(`Could not load ${name}.json`);
        return r.json();
      });
    return Promise.all(["texts", "vocab", "quotes", "techniques", "characters", "sets", "models", "plans", "rounds", "phrases", "effects"].map(get));
  },

  start() {
    this.pending = this.fetchAll();
    this.pending.catch(() => { /* load() reports the problem */ });
  },

  async load() {
    const pending = this.pending || this.fetchAll();
    this.pending = null; // a second load() fetches fresh copies
    [this.texts, this.vocab, this.quotes, this.techniques, this.characters, this.sets, this.models, this.plans, this.rounds, this.phrases, this.effects] = await pending;
  },

  // The model paragraph that ends a set (none for most sets).
  modelForSet(setId) {
    return this.models.find((m) => m.set === setId) || (this.coreModels(setId)[0] || null);
  },

  // The short models of a Core knowledge set (see core.js), one per core quote, in the set's quote order.
  coreModels(setId) {
    const m = /^(.+)-core$/.exec(String(setId));
    if (!m) return [];
    const set = this.setById(setId);
    const order = (x) => { const i = set ? set.quotes.indexOf(x.quotes[0]) : 0; return i < 0 ? 99 : i; };
    return this.models.filter((x) => x.core && x.text === m[1] && order(x) < 99).sort((a, b) => order(a) - order(b));
  },

  // The teacher's model paragraphs that use a quote (usually none).
  modelsFor(quoteId) {
    return this.models.filter((m) => m.quotes.includes(quoteId));
  },

  // "techniques" is treated like a text so the same games work on it.
  text(id) {
    if (id === "techniques") return { id: "techniques", name: "Techniques" };
    return this.texts.find((t) => t.id === id);
  },

  // The techniques in the same shape as words, so the games can use them.
  techniqueItems() {
    if (!this._techniqueItems) {
      this._techniqueItems = this.techniques
        .filter((t) => t.name && t.definition)
        .map((t) => ({
          id: "tech-" + t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          word: t.name,
          definition: t.definition,
          category: t.category,
          inQuotes: t.in_quotes,
          effect: t.effect || "",
          texts: [],
          examples: t.example ? [t.example] : [],
          examples_high: [],
          tags: [],
        }));
    }
    return this._techniqueItems;
  },

  // The sets on the Techniques screen: everything, the ones named in the quotes, then each category.
  techniqueSets() {
    const items = this.techniqueItems();
    const sets = [
      { id: "all", name: "All techniques", items },
      { id: "quotes", name: "In your quotes", items: items.filter((t) => t.inQuotes > 0) },
    ];
    const order = ["Literary techniques", "Advanced literary techniques", "Sound techniques", "Structural techniques",
      "Poetic techniques", "Rhetorical devices", "Dramatic devices", "Word types", "From lessons"];
    for (const category of order) {
      const inCategory = items.filter((t) => t.category === category);
      if (inCategory.length) {
        sets.push({ id: category.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name: category, items: inCategory });
      }
    }
    return sets;
  },

  techniqueSet(setId) {
    const sets = this.techniqueSets();
    return sets.find((s) => s.id === setId) || sets[0];
  },

  // The words (or techniques) to practise for a text (or a technique set).
  itemsFor(textId, setId) {
    return textId === "techniques" ? this.techniqueSet(setId).items : this.wordsFor(textId);
  },

  wordsFor(textId) {
    return this.vocab.filter((w) => w.texts.includes(textId));
  },

  // The quotes a student can be asked about in a text, and the questions for a quotes game.
  quoteItemsAll(textId) {
    return QuoteTools.allItems(this.quotes, textId);
  },

  quoteGame(textId, game) {
    const pool = QuoteTools.optionPool(this.quotes, textId, game, (this.characters || {})[textId] || []);
    return {
      items: QuoteTools.items(this.quotes, textId, game),
      optionsFor: QuoteTools.optionsFor(pool),
    };
  },

  // Master it games (core quotes): "mgap", "mfinish" (both typed) and "mtech" (multiple choice).
  masterGame(textId, game) {
    return {
      items: QuoteTools.masterItems(this.quotes, textId, game, this.techniques),
      optionsFor: game === "mtech" ? QuoteTools.techOptionsFor(this.techniques) : null,
    };
  },

  // How many core quotes are mastered: every Master it task a quote has must be learned.
  masterProgress(textId, retired) {
    const tasks = {};
    const games = {};
    for (const game of ["mgap", "mfinish", "mtech"]) {
      const items = QuoteTools.masterItems(this.quotes, textId, game, this.techniques);
      games[game] = { done: items.filter((i) => retired.has(i.id)).length, total: items.length };
      for (const item of items) {
        (tasks[item.quote.id] = tasks[item.quote.id] || []).push(item.id);
      }
    }
    const quoteIds = Object.keys(tasks);
    const mastered = quoteIds.filter((id) => tasks[id].every((t) => retired.has(t))).length;
    // Steps done across all three games, so the bar moves as each game is finished.
    const stepsDone = Object.values(games).reduce((n, g) => n + g.done, 0);
    const stepsTotal = Object.values(games).reduce((n, g) => n + g.total, 0);
    return { mastered, total: quoteIds.length, games, stepsDone, stepsTotal };
  },

  quotesFor(textId) {
    return this.quotes.filter((q) => q.text === textId);
  },

  // ---- Sets (lessons by character or theme) ----

  setsFor(textId) {
    return this.sets.filter((s) => s.text === textId);
  },

  setById(id) {
    return this.sets.find((s) => s.id === id);
  },

  // The sections a lesson is shown as (each holds one or more parts, played one after the other).
  SECTION_NAMES: { choose: "Choose it", qmatch: "Match the quote", type: "Type the gap", typeit: "Type it", model: "Complete the paragraph", tech: "Spot the technique", meaning: "What it shows", build: "Build it", plan: "Plan an essay", extra: "What happens and why" },
  PART_SECTION: { choose: "choose", match: "choose", qmatch: "qmatch", type: "type", finish: "typeit", typeword: "typeit", model: "model", tech: "tech", meaning: "meaning", build: "build", plan: "plan", story: "extra", context: "extra", analysis: "extra", message: "extra", sentence: "extra", words: "extra", whole: "extra", paragraph: "extra" },

  // The labels a quote can be matched to: who said it, and where it is from.
  quoteWho(q) {
    return q.text === "power-conflict" ? "" : (q.speaker || "").trim();
  },
  quoteWhere(q) {
    if (q.poem) return q.poem;
    if (q.act) return `Act ${q.act}${q.scene ? " Scene " + q.scene : ""}`;
    if (q.chapter && q.chapter !== "Various") return /^\d+$/.test(q.chapter) ? "Chapter " + q.chapter : q.chapter;
    return "";
  },

  // Items for "Match the quote": each quote is paired with whichever of who-said-it / where-it-is-from
  // is the less shared in this set (so the pairs are easier to tell apart). The label is shown on the left.
  // Matching a quote to its act and scene (or chapter) is hard, so only core quotes are matched that way
  // (teacher, 24 Dec). `anyScene` gives the pairs as they were before that rule.
  quoteMatchItems(quotes, anyScene = false) {
    const count = (list) => list.reduce((m, l) => (l ? m.set(l, (m.get(l) || 0) + 1) : m), new Map());
    const who = count(quotes.map((q) => this.quoteWho(q)));
    const where = count(quotes.map((q) => this.quoteWhere(q)));
    const items = [];
    for (const q of quotes) {
      const a = this.quoteWho(q), b = q.poem || q.master || anyScene ? this.quoteWhere(q) : "";
      const useWho = a && (!b || who.get(a) < where.get(b));
      const label = useWho ? a : b;
      if (label) items.push({ id: "qm:" + q.id, word: label, definition: q.quote, quote: q, kind: useWho ? "who" : "where" });
    }
    if (new Set(items.map((i) => i.word)).size >= 6) return items;
    // Too few different speakers or places (a character set: nearly every quote is by the same person),
    // so match each quote to what it shows (its student note) instead. Every pair is then different.
    const meanings = quotes.filter((q) => (q.note || "").trim())
      .map((q) => ({ id: "qm:" + q.id, word: q.note.trim(), definition: q.quote, quote: q, kind: "meaning" }));
    if (meanings.length >= 2) return meanings;
    return new Set(items.map((i) => i.word)).size >= 2 ? items : [];
  },

  // Would this set have asked for the scenes of quotes that are not core quotes?
  matchedScenes(quotes) {
    return this.quoteMatchItems(quotes, true).some((i) => i.kind === "where" && !i.quote.poem && !i.quote.master);
  },

  // Questions on what happens, context, analysis and message (rounds.js), and short versions of the two
  // analysis activities (model-rounds.js). Only the mixed lessons can play them.
  EXTRA_KINDS: ["story", "context", "sentence", "words", "analysis", "message", "whole", "paragraph"],
  extraParts(set) {
    if (typeof Rounds === "undefined" || typeof Mix === "undefined" || !Mix.enabled()) return [];
    return this.EXTRA_KINDS.map((key) => ({ key, items: Rounds.itemsFor(set, key), extra: true }));
  },

  planItems(set) {
    if (typeof Planner === "undefined") return [];
    return Planner.plansFor(set.text).filter((p) => p.set === set.id).map((p) => ({ id: "plan:" + p.id, plan: p }));
  },

  // The parts of a set's lesson, in order, each with the items it asks about. A part with nothing to ask
  // is left out (e.g. the vocab match needs two or more key words). Parts are grouped into sections:
  //   1 Choose it (multiple choice, then match the key vocab)   2 Match the quote
  //   3 Type the gap                                            4 Type it (finish the quote, then type the key vocab)
  // `flag` marks a part saved as done by a flag (matching never retires anything).
  lessonSteps(set) {
    const quoteIds = new Set(set.quotes);
    const words = set.vocab.map((id) => this.vocab.find((w) => w.id === id)).filter(Boolean);
    const setQuotes = this.quotes.filter((q) => q.text === set.text && quoteIds.has(q.id));
    const gapItems = QuoteTools.lessonQuoteItems(this.quotes, set.text, quoteIds);
    const typed = QuoteTools.masterItems(this.quotes, set.text, "mgap", this.techniques, quoteIds);
    const finish = QuoteTools.masterItems(this.quotes, set.text, "mfinish", this.techniques, quoteIds);
    const model = this.modelForSet(set.id);
    const models = set.kind === "core" ? this.coreModels(set.id) : (model ? [model] : []);
    // A core set (Core knowledge unit, see core.js) also asks about technique and meaning.
    const core = set.kind === "core";
    const tech = core ? QuoteTools.masterItems(this.quotes, set.text, "mtech", this.techniques, quoteIds) : [];
    const meaning = core ? QuoteTools.masterItems(this.quotes, set.text, "mmean", this.techniques, quoteIds) : [];
    const extra = this.extraParts(set);
    // Questions on what happens take the place of matching quotes to scenes, in a set that has them.
    const story = extra.some((x) => x.key === "story" && x.items.length);
    const qmatch = story && this.matchedScenes(setQuotes) ? [] : this.quoteMatchItems(setQuotes);
    const parts = [
      { key: "choose", items: [...gapItems, ...words] },
      { key: "match", items: words.length >= 2 ? words : [], flag: "match" },
      { key: "qmatch", items: qmatch, flag: "qmatch" },
      { key: "tech", items: tech },
      { key: "meaning", items: meaning },
      { key: "type", items: typed },
      { key: "finish", items: finish },
      // Key vocab typed from the meaning. Own ids (tv:), so choosing a word never skips typing it.
      { key: "typeword", items: words.map((w) => ({ ...w, id: "tv:" + w.id })) },
      ...extra,
      // The teacher's model paragraph for the set (typed gaps). Done when every gap is typed right; saved by a flag.
      // Core sets only: tap the phrases of each short model's analysis into order (see model-screens.js).
      { key: "build", items: core ? models.filter((m) => (m.tiles || []).length).map((m) => ({ id: "build:" + m.id, model: m })) : [], flag: "build" },
      { key: "model", items: models.map((m) => ({ id: "model:" + m.id, model: m })), flag: "model" },
      // A theme set ends with its exam-style question, if it has one the student can see (planner.js).
      { key: "plan", items: this.planItems(set), flag: "plan" },
    ].filter((x) => x.items.length);
    const order = [];
    for (const x of parts) {
      x.sectionId = this.PART_SECTION[x.key];
      if (!order.includes(x.sectionId)) order.push(x.sectionId);
    }
    // In a core set the model step is called "Complete it" (the step before it is "Build it").
    const nameOf = (sectionId) => (core && sectionId === "model" ? "Complete it" : this.SECTION_NAMES[sectionId]);
    return parts.map((x, i) => {
      const section = order.indexOf(x.sectionId);
      const next = parts.slice(i + 1).find((y) => !y.extra);   // the old one-step-at-a-time screens skip the extra questions
      return {
        ...x, section, sections: order.length, sectionName: nameOf(x.sectionId),
        next: next ? next.key : null,
        nextSame: !!next && this.PART_SECTION[next.key] === x.sectionId,
        nextName: next ? nameOf(this.PART_SECTION[next.key]) : "",
      };
    });
  },

  // Options for the Choose it step: quotes get their gap-word options, vocab gets other words of the text.
  lessonChooseOptions(textId) {
    const chars = (this.characters || {})[textId] || [];
    const quoteOptions = QuoteTools.variantOptionsFor(
      QuoteTools.optionPool(this.quotes, textId, "gap", chars),
      QuoteTools.optionPool(this.quotes, textId, "who", chars),
    );
    const words = this.wordsFor(textId);
    return (item) => (item.quote ? quoteOptions(item) : Engine.makeChoices(item, words, [], 4));
  },

  // A quote or key word from an item id used in the games (mg:, mf:, qm:, tv: are prefixes of the quote and
  // typed-word ids); null if it is neither (e.g. a technique).
  entryFor(id) {
    const bare = String(id).replace(/^(mg|mf|mt|mn|qm|tv):/, "");
    const quote = this.quotes.find((q) => q.id === bare);
    if (quote) return { quote };
    const word = this.vocab.find((w) => w.id === bare);
    return word ? { word } : null;
  },

  // How far a student is through a set, section by section. A part is done when everything in it is
  // learned (matching parts are done once their flag is saved); a section is done when all its parts are.
  // `key` is the part to start or continue from. `paidSets`: sets whose bonus was paid (this student's, if not given).
  lessonProgress(set, retired, flags, paidSets) {
    const parts = this.lessonSteps(set);
    const saved = flags[set.id] || {};
    const sections = [];
    for (const part of parts) {
      let sec = sections[part.section];
      if (!sec) sec = sections[part.section] = { id: part.sectionId, name: part.sectionName, total: 0, learned: 0, done: true, key: null, parts: [] };
      // Essay plans, some model paragraphs and the extra questions were added later: a set whose completion bonus was already paid stays complete.
      const paid = (part.key === "plan" || part.key === "model" || part.extra) && (paidSets || (typeof Points !== "undefined" ? Points.read().sets : [])).includes(set.id);
      const learned = part.flag ? (saved[part.flag] || paid ? part.items.length : 0) : paid ? part.items.length : part.items.filter((i) => retired.has(i.id)).length;
      const done = learned === part.items.length;
      sec.total += part.items.length;
      sec.learned += learned;
      sec.parts.push(part.key);
      if (!done) {
        sec.done = false;
        if (!sec.key) sec.key = part.key;
      }
    }
    for (const sec of sections) if (!sec.key) sec.key = sec.parts[0];
    const doneCount = sections.filter((x) => x.done).length;
    return { steps: sections, done: doneCount, total: sections.length, complete: sections.length > 0 && doneCount === sections.length };
  },
};

Data.start();
