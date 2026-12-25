// The "mixer": turns a set into several short lessons that mix question types and get harder
// as the set goes on (more typing later). Pure logic, no screens, so tests.html can check it.
// Plan: plan-mixed-lessons.md. On for everyone (?mix=off is the escape).
//
// A "part" is one of the old lesson steps (Data.lessonSteps): choose, match, qmatch, type, finish,
// typeword. Each part has items. The mixer gives every item one question, and shares them out over
// the lessons: easy kinds (choose, match) early, typed kinds later, so each lesson is a little harder.
const Mixer = {
  // How hard each kind of question is, 0 (easiest) to 4 (hardest).
  TIER: { story: 0, context: 0.5, sentence: 2, words: 2.6, analysis: 4, message: 4.5, whole: 4.6, paragraph: 4.8, choose: 0, match: 0.8, qmatch: 0.8, tech: 1.3, meaning: 1.8, type: 2.2, typeword: 3, finish: 4 },
  // How long each takes, roughly (a match pair is quick; typing takes longer).
  WEIGHT: { story: 1, context: 1, sentence: 1, words: 1, analysis: 1.5, message: 1, whole: 1.5, paragraph: 1.5, choose: 1, match: 0.4, qmatch: 0.4, tech: 1, meaning: 1.2, type: 1.2, typeword: 1.2, finish: 1.2 },
  // A set goes from what happens, to context, to analysis, to the writer's message (teacher, 24 Dec).
  // The analysis activities grow from one sentence to the whole model (teacher, 25 Dec).
  // These kinds keep to their own part of the set: [start, end], from 0 (first lesson) to 1 (last).
  SPAN: { story: [0, 0.3], context: [0.15, 0.5], sentence: [0.3, 0.6], words: [0.5, 0.78], analysis: [0.7, 0.98], message: [0.4, 1], whole: [0.75, 1], paragraph: [1, 1] },
  TARGET: 9,        // about this much "weight" in a lesson (roughly 8 to 10 questions)
  MAX_LESSONS: 8,
  RAMP: 0.4,        // how much the kind of question (rather than the word) decides which lesson it goes in
  ROUND_SIZE: 4,    // pairs in one matching round (never more)

  // The word or quote an item is about ("mg:mac-1-01" and "mac-1-01" are the same quote).
  entityOf(id) {
    return String(id).replace(/^(mg|mf|mt|mn|qm|tv):/, "");
  },

  // A steady pseudo-random number from text (0 to 1), so a lesson is the same every visit.
  hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 1000) / 1000;
  },

  // Every question of a set, before sharing them out. `parts` = Data.lessonSteps(set).
  units(parts) {
    const units = [];
    for (const part of parts) {
      if (part.key === "model" || part.key === "build" || part.key === "plan") continue;
      for (const item of part.items) {
        units.push({ step: part.key, item, entity: Mixer.entityOf(item.id), pair: part.key === "match" || part.key === "qmatch" });
      }
    }
    return units;
  },

  // How far through the set (0 to 1) each word or quote sits. Words and quotes are spread evenly
  // so each lesson meets both.
  entityPositions(units) {
    const kinds = { word: [], quote: [] };
    const seen = new Set();
    for (const u of units) {
      if (Mixer.SPAN[u.step] || seen.has(u.entity)) continue;
      seen.add(u.entity);
      kinds[u.item.quote ? "quote" : "word"].push(u.entity);
    }
    const pos = {};
    for (const list of Object.values(kinds)) list.forEach((id, i) => { pos[id] = i / list.length; });
    return pos;
  },

  // How many lessons a set gets.
  lessonCount(units, target = Mixer.TARGET) {
    const total = units.reduce((n, u) => n + Mixer.WEIGHT[u.step], 0);
    return Math.max(1, Math.min(Mixer.MAX_LESSONS, Math.round(total / target)));
  },

  // Matching rounds from some pairs: groups of 2 to 4, never two pairs with the same label if `distinct`.
  // Short rounds are topped up from `pool` (pairs from elsewhere in the set).
  rounds(items, pool, distinct) {
    if (!items.length) return [];
    const size = Mixer.ROUND_SIZE;
    const count = Math.ceil(items.length / size);
    const groups = Array.from({ length: count }, () => []);
    const labelUsed = groups.map(() => new Set());
    items.forEach((item, i) => {
      const label = String(item.word).toLowerCase();
      // Prefer the next group in turn (an even spread), the first with room and no label clash.
      for (let k = 0; k < count; k++) {
        const g = (i + k) % count;
        if (groups[g].length < size && !(distinct && labelUsed[g].has(label))) {
          groups[g].push(item);
          labelUsed[g].add(label);
          return;
        }
      }
      groups.push([item]);
      labelUsed.push(new Set([label]));
    });
    // Every round is topped up to ROUND_SIZE pairs with pairs from elsewhere in the set (as many
    // as the set has), so a lesson never gets a tiny 2-pair round. Topped-up pairs are only
    // practice: they do not count as covered (`pad`).
    const out = [];
    for (const g of groups) {
      if (!g.length) continue;
      const items = g.slice();
      const pad = [];
      const key = g.map((x) => x.id).join("+");
      const spare = pool
        .filter((p) => !items.some((x) => x.id === p.id))
        .sort((a, b) => Mixer.hash(key + a.id) - Mixer.hash(key + b.id));
      for (const extra of spare) {
        if (items.length >= size) break;
        if (distinct && items.some((x) => String(x.word).toLowerCase() === String(extra.word).toLowerCase())) continue;
        items.push(extra);
        pad.push(extra.id);
      }
      if (items.length < 2) continue;
      out.push({ items, pad });
    }
    return out;
  },

  // The order of questions inside one lesson: the kinds are spread evenly through it (so no long
  // runs of one kind), with a slight lean to easier ones first. A word's or quote's easier question
  // always comes before its harder one.
  orderLesson(questions) {
    const groups = {};
    for (const q of questions) (groups[q.step] = groups[q.step] || []).push(q);
    const placed = [];
    for (const [step, list] of Object.entries(groups)) {
      list.sort((a, b) => Mixer.hash(a.id) - Mixer.hash(b.id));
      list.forEach((q, i) => {
        // Evenly spaced through the lesson, nudged a little by the question itself and by how hard it is.
        const at = (i + 0.5) / list.length + (Mixer.hash("x" + q.id) - 0.5) * 0.12 + Mixer.TIER[step] * 0.03
          // What happens and context open a lesson; analysis, message and the longer model work close it.
          + ({ story: -2, context: -1, analysis: 1, message: 2, whole: 3, paragraph: 4 }[step] || 0);
        placed.push({ q, at });
      });
    }
    const sorted = placed.sort((a, b) => a.at - b.at).map((x) => x.q);
    // Questions about the same word or quote keep their easy-to-hard order in the slots they already hold.
    const byEntity = {};
    sorted.forEach((q, i) => {
      if (q.kind === "single") (byEntity[q.entities[0]] = byEntity[q.entities[0]] || []).push(i);
    });
    for (const slots of Object.values(byEntity)) {
      if (slots.length < 2) continue;
      const ordered = slots.map((i) => sorted[i]).sort((a, b) => Mixer.TIER[a.step] - Mixer.TIER[b.step]);
      slots.forEach((slot, k) => { sorted[slot] = ordered[k]; });
    }
    return sorted;
  },

  // Turn pieces of one lesson (singles and pairs) into questions.
  buildQuestions(singles, pairs, pools) {
    const questions = singles.map((u) => ({
      id: u.item.id, kind: "single", step: u.step, item: u.item, entities: [u.entity],
    }));
    for (const step of ["match", "qmatch"]) {
      const mine = pairs.filter((u) => u.step === step).map((u) => u.item);
      for (const r of Mixer.rounds(mine, pools[step] || [], step === "qmatch")) {
        questions.push({
          id: `${step}:${r.items.map((i) => i.id).join("+")}`, kind: "round", step, items: r.items, pad: r.pad,
          entities: r.items.filter((i) => !r.pad.includes(i.id)).map((i) => Mixer.entityOf(i.id)),
        });
      }
    }
    return Mixer.orderLesson(questions);
  },

  // The whole plan for a set: {lessons: [{n, questions}], pools}. Same answer every time.
  // Tidy a plan so no lesson leans on one kind of question: at most `opts.cap` questions of one kind,
  // at most `opts.perQuote` questions about one quote, and never "type the gap" and "finish the quote" about
  // the same quote in one lesson. Moves a question to a nearby lesson, never breaking a quote's easy-to-hard
  // order (choose, technique, meaning, type, finish). Matching rounds are not counted. `chunks` is changed in place.
  balance(chunks, opts) {
    const capOf = (step) => (typeof opts.cap === "object" ? (opts.cap[step] || opts.cap.default || 99) : opts.cap);
    const perQuote = opts.perQuote || 99;
    const maxWeight = (opts.target || Mixer.TARGET) * 1.2;
    const where = new Map();
    chunks.forEach((c, i) => c.forEach((u) => where.set(u, i)));
    const singles = () => chunks.flat().filter((u) => !u.pair);
    // Every group of questions in a lesson that breaks a rule (so one stuck group does not hide another).
    const clashes = (list) => {
      const mine = list.filter((u) => !u.pair);
      const out = [];
      for (const step of new Set(mine.map((u) => u.step))) {
        const group = mine.filter((u) => u.step === step);
        if (group.length > capOf(step)) out.push(group);
      }
      for (const e of new Set(mine.map((u) => u.entity))) {
        const about = mine.filter((u) => u.entity === e);
        if (about.length > perQuote) out.push(about);
        const typed = about.filter((u) => u.step === "type" || u.step === "finish");
        if (typed.length > 1) out.push(typed);
      }
      return out;
    };
    const weight = (list) => list.reduce((n, u) => n + Mixer.WEIGHT[u.step], 0);
    // Can u move to lesson j without breaking the easy-to-hard order or making a new clash there?
    const canMove = (u, j, slack = 0) => {
      for (const y of singles()) {
        if (y === u || y.entity !== u.entity) continue;
        const t = Mixer.TIER[y.step] - Mixer.TIER[u.step];
        if (t < 0 && where.get(y) > j) return false;
        if (t > 0 && where.get(y) < j) return false;
      }
      // Only what u itself would add to lesson j counts (j may already lean one way; a later move can mend that).
      const target = chunks[j].concat(u).filter((x) => !x.pair);
      const sameKind = target.filter((x) => x.step === u.step).length;
      const sameQuote = target.filter((x) => x.entity === u.entity);
      const typed = sameQuote.filter((x) => x.step === "type" || x.step === "finish").length;
      if (sameKind > capOf(u.step) + slack || sameQuote.length > perQuote || typed > 1) return false;
      return weight(chunks[j].concat(u)) <= maxWeight * (slack ? 1.17 : 1);
    };
    const stuck = new Set();
    for (let guard = 0; guard < 300; guard++) {
      let bad = null, at = -1;
      for (let i = 0; i < chunks.length && !bad; i++) {
        const found = clashes(chunks[i]).find((g) => !g.every((u) => stuck.has(u)));
        if (found) { bad = found; at = i; }
      }
      if (!bad) return;
      let moved = false;
      for (const u of bad.filter((x) => !stuck.has(x))) {
        const order = chunks.map((_, j) => j).filter((j) => j !== at).sort((a, b) => Math.abs(a - at) - Math.abs(b - at) || a - b);
        // Prefer a move that keeps every kind within the cap; failing that, allow one extra of a kind
        // (a quote asked twice in one lesson is the bigger problem).
        let j = order.find((k) => canMove(u, k));
        if (j === undefined) j = order.find((k) => canMove(u, k, 1));
        if (j !== undefined) {
          chunks[at].splice(chunks[at].indexOf(u), 1);
          chunks[j].push(u);
          where.set(u, j);
          moved = true;
          break;
        }
        stuck.add(u);
      }
    }
  },

  // `opts.target` makes lessons shorter or longer than the usual (the Core knowledge unit uses shorter ones).
  plan(parts, opts = {}) {
    const units = Mixer.units(parts);
    if (!units.length) return { lessons: [], pools: {} };
    const pos = Mixer.entityPositions(units);
    const count = Mixer.lessonCount(units, opts.target);
    const pools = {};
    for (const part of parts) if (part.key === "match" || part.key === "qmatch") pools[part.key] = part.items;
    // How far through the lessons each question belongs: harder kinds later, and later words later.
    const maxTier = Mixer.TIER.finish;
    const ramp = opts.ramp === undefined ? Mixer.RAMP : opts.ramp;
    const spanAt = new Map();
    for (const [step, [from, to]] of Object.entries(Mixer.SPAN)) {
      const mine = units.filter((u) => u.step === step);
      mine.forEach((u, i) => spanAt.set(u, mine.length > 1 ? from + (to - from) * (i / (mine.length - 1)) : ["message", "whole"].includes(step) ? to : from));
    }
    const where = (u) => spanAt.has(u) ? spanAt.get(u) : ramp * (Mixer.TIER[u.step] / maxTier) + (1 - ramp) * (pos[u.entity] || 0);
    const sorted = units.slice().sort((a, b) =>
      where(a) - where(b) || Mixer.TIER[a.step] - Mixer.TIER[b.step] || String(a.item.id).localeCompare(String(b.item.id)));
    const total = sorted.reduce((n, u) => n + Mixer.WEIGHT[u.step], 0);
    const chunks = Array.from({ length: count }, () => []);
    let run = 0;
    for (const u of sorted) {
      const mid = run + Mixer.WEIGHT[u.step] / 2;
      chunks[Math.min(count - 1, Math.floor((mid / total) * count))].push(u);
      run += Mixer.WEIGHT[u.step];
    }
    if (opts.cap) Mixer.balance(chunks, opts);
    const lessons = [];
    chunks.forEach((chunk) => {
      if (!chunk.length) return;
      const singles = chunk.filter((u) => !u.pair);
      const pairs = chunk.filter((u) => u.pair);
      lessons.push({ n: lessons.length + 1, questions: Mixer.buildQuestions(singles, pairs, pools) });
    });
    return { lessons, pools };
  },

  // A lesson for what is still not learned (after the planned lessons), at most `limit` questions.
  catchUp(parts, isLearned, matchDone, limit = 12) {
    const units = Mixer.units(parts).filter((u) => (u.pair ? !matchDone[u.step] : !isLearned(u.item.id)));
    const pools = {};
    for (const part of parts) if (part.key === "match" || part.key === "qmatch") pools[part.key] = part.items;
    const singles = units.filter((u) => !u.pair).sort((a, b) => Mixer.TIER[a.step] - Mixer.TIER[b.step]).slice(0, limit);
    const pairs = units.filter((u) => u.pair);
    return Mixer.buildQuestions(singles, pairs, pools);
  },

  // The kinds of question in a lesson, in plain words ("Choose, match, type"), for the set page.
  describe(questions) {
    const word = { story: "What happens", context: "Context", analysis: "Best analysis", message: "Message", sentence: "Build a sentence", words: "Finish the sentence", whole: "Build the analysis", paragraph: "Complete the model", tech: "Technique", meaning: "Meaning", choose: "Choose", match: "Match", qmatch: "Match", type: "Type", typeword: "Type", finish: "Finish the quote" };
    const names = [];
    for (const q of questions.slice().sort((a, b) => Mixer.TIER[a.step] - Mixer.TIER[b.step])) {
      if (!names.includes(word[q.step])) names.push(word[q.step]);
    }
    return names.join(", ");
  },
};
