// The rules of the game (the "kitchen"). No screen code in here, so it can be tested on its own.

const Engine = {
  // Make a typed answer comparable: ignore capitals, accents, punctuation, hyphens and extra spaces.
  // ("Façade" and "facade" match; "Self-fulfilling prophecy" and "self fulfilling prophecy" match.)
  normalise(text) {
    return String(text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")   // accent marks (written as codes so the file works in any encoding)
      .toLowerCase()
      .replace(/[-\u2010-\u2015]/g, " ")   // hyphens and dashes
      .replace(/[^a-z0-9 ]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  },

  // Lead-in words ignored at the start of an answer ("the natural order" = "natural order").
  ARTICLES: ["the", "a", "an", "to"],

  // Word endings trimmed when comparing, so different forms of a word match
  // (subvert / subverting, ambiguous / ambiguity, conjure / conjuration).
  SUFFIXES: ["ations", "ation", "nesses", "ness", "ments", "ment", "ities", "ity", "ings", "ing",
             "istic", "ists", "ist", "isms", "ism", "ical", "ic", "ions", "ion",
             "ious", "ous", "ives", "ive", "ally", "ly", "al", "ed", "es", "s", "e", "y"],

  // Cut one ending off a single word. A stem is never shorter than 4 letters,
  // so short words like "fate" and "fat" are not mixed up.
  stem(token) {
    let word = token;
    if (word.endsWith("ies") && !word.endsWith("ities") && word.length - 3 >= 3) {
      word = word.slice(0, -3) + "y";
    }
    // Longest endings first. Sorted once and kept (this runs thousands of times when options are made);
    // sorted again only if the SUFFIXES list is changed.
    if (Engine._suffixesFrom !== Engine.SUFFIXES) {
      Engine._suffixesFrom = Engine.SUFFIXES;
      Engine._suffixesSorted = Engine.SUFFIXES.slice().sort((a, b) => b.length - a.length);
    }
    for (const suffix of Engine._suffixesSorted) {
      // A plain "s" is not trimmed from words that end in "ss" (transgress, stress).
      if (suffix === "s" && word.endsWith("ss")) continue;
      if (word.endsWith(suffix) && word.length - suffix.length >= 4) {
        return word.slice(0, -suffix.length);
      }
    }
    return word;
  },

  // American spellings are accepted: before comparing, each word is turned into its British form
  // ("armor" = "armour", "realize" = "realise", "center" = "centre", "traveled" = "travelled").
  // British words pass through unchanged. Mostly word lists rather than loose rules, so short words like
  // "four", "your" or "doctor" are never changed.
  US_OR: ["arbor", "ardor", "armor", "behavior", "candor", "clamor", "color", "demeanor", "endeavor", "favor",
          "fervor", "flavor", "glamor", "harbor", "honor", "humor", "labor", "neighbor", "odor", "parlor",
          "rancor", "rigor", "rumor", "savior", "savor", "splendor", "tumor", "valor", "vapor", "vigor"],
  US_ER: { center: "centre", theater: "theatre", fiber: "fibre", somber: "sombre", specter: "spectre",
           luster: "lustre", saber: "sabre", scepter: "sceptre", meager: "meagre", caliber: "calibre",
           sepulcher: "sepulchre", maneuver: "manoeuvre", meter: "metre", miter: "mitre" },
  US_L: ["travel", "cancel", "label", "model", "fuel", "quarrel", "marvel", "level", "revel", "counsel",
         "jewel", "duel", "signal", "total", "rival", "dial", "grovel", "shovel", "tunnel", "channel",
         "equal", "libel", "pedal", "panel", "parcel", "pencil", "spiral", "trammel", "unravel"],
  US_WORDS: { gray: "grey", grayer: "greyer", plow: "plough", plows: "ploughs", mold: "mould", moldy: "mouldy",
              skeptic: "sceptic", skeptical: "sceptical", skepticism: "scepticism", defense: "defence",
              offense: "offence", pretense: "pretence", jewelry: "jewellery", fulfill: "fulfil",
              fulfills: "fulfils", willful: "wilful", enroll: "enrol", ax: "axe", esthetic: "aesthetic",
              fetus: "foetus", anemia: "anaemia", mustache: "moustache", pajamas: "pyjamas",
              program: "programme", tire: "tyre", curb: "kerb", cozy: "cosy", catalog: "catalogue",
              dialog: "dialogue", monolog: "monologue", analog: "analogue", sulfur: "sulphur" },
  IZE_KEEP: ["size", "seize", "prize", "maize", "capsize", "baize", "assize", "downsize", "outsize", "oversize"],

  british(token) {
    const w = String(token);
    if (Engine.US_WORDS[w]) return Engine.US_WORDS[w];
    // -or / -ors / -ored / -oring / -orite / -orable / -orful / -orless ... -> -our...
    const or = w.match(/^([a-z]+?or)(s|ed|ing|ite|ites|able|ably|ful|less|ist|ists|er|ers)?$/);
    if (or && Engine.US_OR.includes(or[1])) return or[1].slice(0, -2) + "our" + (or[2] || "");
    // -er -> -re (center, centers, centered)
    const er = w.match(/^([a-z]+?er)(s|ed|ing)?$/);
    if (er && Engine.US_ER[er[1]]) {
      const re = Engine.US_ER[er[1]];
      return er[2] === "ing" ? re.slice(0, -1) + "ing" : er[2] === "ed" ? re + "d" : re + (er[2] || "");
    }
    // single l before -ed / -ing / -er (traveled -> travelled)
    const l = w.match(/^([a-z]+l)(ed|ing|er|ers)$/);
    if (l && Engine.US_L.includes(l[1])) return l[1] + "l" + l[2];
    // -ize / -yze (realize, realized, realization; analyze, paralyzed) -> -ise / -yse
    if (/(iz|yz)(e|es|ed|ing|er|ers|ation|ations)$/.test(w) && !Engine.IZE_KEEP.some((k) => w === k || w.startsWith(k))) {
      return w.replace(/(i|y)z(e|es|ed|ing|er|ers|ation|ations)$/, "$1s$2");
    }
    return w;
  },

  // Everyday words that mean the same thing as the word in the answer ("rose-tinted glasses" = "rose-tinted spectacles").
  SAME_WORDS: { glasses: "spectacles" },

  // The words of an answer, with lead-in words dropped (not stemmed).
  plainTokens(text) {
    const tokens = Engine.normalise(text).split(" ").filter(Boolean).map(Engine.british).map((t) => Engine.SAME_WORDS[t] || t);
    while (tokens.length > 1 && Engine.ARTICLES.includes(tokens[0])) tokens.shift();
    return tokens;
  },

  // The stems of an answer: what we compare.
  keyTokens(text) {
    return Engine.plainTokens(text).map(Engine.stem);
  },

  // Words with a bracket, like "Post-traumatic stress disorder (PTSD)", are also accepted without it.
  variants(answer) {
    return [String(answer), String(answer).replace(/\(.*?\)/g, "")];
  },

  // Two word stems count as the same word if they are equal, or if one is the start of the
  // other (at least 5 letters shared, 2 or 3 extra): power / powerful. One extra letter is not
  // enough, so a slip like "ambigous" for "ambiguous" is still a spelling mistake.
  sameStem(a, b) {
    if (a === b) return true;
    const [short, long] = a.length <= b.length ? [a, b] : [b, a];
    const extra = long.length - short.length;
    return short.length >= 5 && long.startsWith(short) && extra >= 2 && extra <= 3;
  },

  // True if the typed answer matches, ignoring lead-in words and the form of the word.
  isCorrect(typed, answer) {
    const given = Engine.keyTokens(typed);
    if (given.length === 0) return false;
    return Engine.variants(answer).some((v) => {
      const target = Engine.keyTokens(v);
      return target.length === given.length && target.every((t, i) => Engine.sameStem(t, given[i]));
    });
  },

  // How many single-letter changes (add, remove, change, swap neighbours) turn a into b.
  distance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[a.length][b.length];
  },

  // True if the answer is wrong but only slightly misspelt ("Almost!").
  isNear(typed, answer) {
    if (Engine.isCorrect(typed, answer)) return false;
    const plain = Engine.plainTokens(typed).join(" ");
    if (!plain) return false;
    const stemmed = Engine.keyTokens(typed).join(" ");
    return Engine.variants(answer).some((v) => {
      const target = Engine.plainTokens(v).join(" ");
      const targetStem = Engine.keyTokens(v).join(" ");
      const allowed = target.length <= 4 ? 0 : target.length <= 9 ? 1 : 2;
      return Engine.distance(plain, target) <= allowed || Engine.distance(stemmed, targetStem) <= allowed;
    });
  },

  // Split a sentence into pieces so the key word can be shown in bold:
  // [{text, bold}, ...]. Any form of the word counts ("subverts" for "subvert").
  markWord(sentence, word) {
    const text = String(sentence);
    const keys = Engine.keyTokens(Engine.variants(word)[1].trim() ? Engine.variants(word)[1] : word);
    const found = [];
    const re = /[\p{L}\p{N}]+/gu;
    let m;
    while ((m = re.exec(text))) {
      found.push({ start: m.index, end: m.index + m[0].length, stem: Engine.stem(Engine.british(Engine.normalise(m[0]))) });
    }
    const spans = [];
    for (let i = 0; i + keys.length <= found.length; i++) {
      let ok = true;
      for (let j = 0; j < keys.length && ok; j++) {
        if (found[i + j].stem !== keys[j]) ok = false;
        if (ok && j > 0 && !/^[\s\-\u2010-\u2015]+$/.test(text.slice(found[i + j - 1].end, found[i + j].start))) ok = false;
      }
      if (ok) {
        spans.push([found[i].start, found[i + keys.length - 1].end]);
        i += keys.length - 1;
      }
    }
    const pieces = [];
    let at = 0;
    for (const [start, end] of spans) {
      if (start > at) pieces.push({ text: text.slice(at, start), bold: false });
      pieces.push({ text: text.slice(start, end), bold: true });
      at = end;
    }
    if (at < text.length) pieces.push({ text: text.slice(at), bold: false });
    return pieces;
  },

  // Hide the answer if a definition gives it away: any form of the word (or of a main word in a
  // phrase) becomes a blank. "Something you can throw away or dispose of easily." for "Disposable"
  // becomes "Something you can throw away or _____ of easily."
  blankWord(text, word, blank = "_____") {
    const skip = ["the", "a", "an", "to", "of", "and", "in", "on", "for", "or", "by", "with"];
    const bare = Engine.variants(word)[1].trim() ? Engine.variants(word)[1] : String(word);
    const keys = Engine.plainTokens(bare)
      .filter((t) => t.length >= 4 && !skip.includes(t))
      .map(Engine.stem);
    const source = String(text);
    if (keys.length === 0) return source;
    const spans = [];
    const re = /[\p{L}\p{N}]+/gu;
    let m;
    while ((m = re.exec(source))) {
      const stem = Engine.stem(Engine.british(Engine.normalise(m[0])));
      if (!stem || !keys.some((k) => Engine.sameStem(stem, k))) continue;
      const last = spans[spans.length - 1];
      // Neighbouring matches ("third person") share one blank.
      if (last && /^[\s\-\u2010-\u2015]+$/.test(source.slice(last[1], m.index))) last[1] = m.index + m[0].length;
      else spans.push([m.index, m.index + m[0].length]);
    }
    let result = "";
    let at = 0;
    for (const [start, end] of spans) {
      result += source.slice(at, start) + blank;
      at = end;
    }
    return result + source.slice(at);
  },

  // Four options for a multiple-choice question: the right word plus three believable wrong ones.
  // Wrong options come from `pool` (words from the same text), preferring words of a similar length
  // (one word or a phrase); `extra` is only used if the pool is too small. A word that would also
  // count as right (nihilism for nihilistic) is never offered as a wrong option.
  makeChoices(word, pool, extra = [], count = 4, random = Math.random) {
    const seen = new Set([word.word.toLowerCase()]);
    // Techniques that overlap (Antithesis / Oxymoron...) are never offered as wrong answers for each other.
    const baseName = (w) => String(w).toLowerCase().replace(/\s*\(.*\)\s*$/, "").trim();
    const closeNames = new Set();
    if (typeof QuoteTools !== "undefined") {
      for (const group of QuoteTools.closeTechniques) {
        const names = group.map(baseName);
        if (names.includes(baseName(word.word))) names.forEach((n) => closeNames.add(n));
      }
    }
    const usable = (list) => Engine.shuffle(list, random).filter((o) => {
      const name = o.word.toLowerCase();
      if (o.id === word.id || seen.has(name)) return false;
      if (closeNames.has(baseName(o.word))) return false;
      if (Engine.isCorrect(o.word, word.word) || Engine.isCorrect(word.word, o.word)) return false;
      seen.add(name);
      return true;
    });
    const size = (w) => Engine.plainTokens(w.word).length;
    const closest = (list) => list.slice().sort((a, b) => Math.abs(size(a) - size(word)) - Math.abs(size(b) - size(word)));
    // If the word has a type (noun, verb...), options of the same type come first, so no silly choices.
    const candidates = usable(pool);
    const sameType = word.type ? candidates.filter((o) => o.type === word.type) : [];
    const otherType = word.type ? candidates.filter((o) => o.type !== word.type) : candidates;
    // Then the same ending (-ing, -ed, plural -s), so the grammar of the gap does not give the answer away.
    // (Awoke and done are past forms like the -ed ones.)
    const ending = (w) => /^(awoke|done)$/i.test(w.word) ? "ed" : (/(ing|ed)$|[^s]s$/i.exec(w.word) || [""])[0].replace(/^[^s]s$/i, "s").toLowerCase();
    const alike = sameType.filter((o) => ending(o) === ending(word));
    // Verbs show their ending most, and a text has few of them: borrow matching ones from the other texts.
    if (word.type === "verb" && alike.length < count - 1) {
      alike.push(...usable(extra.filter((o) => o.type === "verb" && ending(o) === ending(word))).slice(0, count - 1 - alike.length));
    }
    const unlike = sameType.filter((o) => ending(o) !== ending(word));
    let wrong = [...closest(alike), ...closest(unlike), ...closest(otherType)].slice(0, count - 1);
    if (wrong.length < count - 1) wrong = wrong.concat(closest(usable(extra)).slice(0, count - 1 - wrong.length));
    return Engine.shuffle([word, ...wrong], random);
  },

  // A matching cell's data-m value is "<side>:<id>", e.g. "w:qm:mac-1-04". An id can contain colons
  // (quote ids do), so only the first colon separates the side from the id.
  parseCell(value) {
    const cut = String(value).indexOf(":");
    return { side: value.slice(0, cut), id: value.slice(cut + 1) };
  },

  // A fair shuffle (Fisher-Yates). `random` can be swapped in for testing.
  shuffle(list, random = Math.random) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  },
};

// One go at a set of words, from the first question to "Set complete!".
//   items:      the words ({id, word, definition, ...})
//   mode:       "learn" (words retire when learned, ends when all are retired)
//               or "free" (endless, nothing retires)
//   kind:       "type" (type the word) or "choose" (multiple choice)
//   retiredIds: Set of ids already learned (from earlier visits)
//   missedIds:  Set of ids that were wrong last time (asked first)
//   choiceCounts: {id: right multiple-choice answers so far} from earlier visits
//   extraPool:  more words to borrow wrong options from if the set is small
class Session {
  static CHOICES_TO_LEARN = 2;   // right multiple-choice answers that retire a word

  constructor({ items, mode, kind = "type", retiredIds = new Set(), missedIds = new Set(), choiceCounts = {}, extraPool = [], optionsFor = null, onePass = false, toLearn = 0, random = Math.random }) {
    this.items = items;
    this.toLearn = toLearn;   // right multiple-choice answers that retire a word here (0 = the usual number); mixed lessons use 1
    this.onePass = onePass;   // revising a lesson step: ask each item once, then finish
    this.asked = new Set();
    this.missedIds = new Set(missedIds);   // got wrong last time: asked first in each pass
    this.mode = mode;
    this.kind = kind;
    this.random = random;
    this.extraPool = extraPool;
    this.optionsFor = optionsFor;   // optional: builds the options for an item (used for quotes)
    this.retired = new Set(retiredIds);
    this.choiceCounts = Object.assign({}, choiceCounts);
    this.bag = [];          // words still to ask in this pass
    this.current = null;
    this.options = null;    // the four options for the current multiple-choice question
    this.lastId = null;     // so the same word never comes up twice in a row
    this.points = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.right = 0;
    this.wrong = 0;
    this.missed = {};       // word id -> times missed in this session
  }

  // Words that can still be asked.
  active() {
    // A one-pass run (revising, or one question of a mixed lesson) asks every item, learned or not.
    return this.mode === "learn" && !this.onePass ? this.items.filter((w) => !this.retired.has(w.id)) : this.items;
  }

  // How many words in this set are learned (for the progress bar).
  learnedCount() {
    return this.items.filter((w) => this.retired.has(w.id)).length;
  }

  // Right multiple-choice answers needed to learn a word.
  get needed() {
    return this.toLearn || Session.CHOICES_TO_LEARN;
  }

  isComplete() {
    if (this.onePass && this.asked.size >= this.items.length) return true;
    if (this.mode === "learn") return this.active().length === 0;
    return false;
  }

  // Every word is asked once before any word comes round again.
  refill() {
    // Words missed last time come first (each group is shuffled).
    const active = this.active();
    this.bag = Engine.shuffle(active.filter((w) => this.missedIds.has(w.id)), this.random)
      .concat(Engine.shuffle(active.filter((w) => !this.missedIds.has(w.id)), this.random));
    // Don't start a new pass with the word we just asked.
    if (this.bag.length > 1 && this.bag[0].id === this.lastId) {
      [this.bag[0], this.bag[1]] = [this.bag[1], this.bag[0]];
    }
  }

  // Move on to the next question. Returns the word, or null when the set is complete.
  next() {
    if (this.isComplete()) {
      this.current = null;
      this.options = null;
      return null;
    }
    while (this.bag.length && this.mode === "learn" && !this.onePass && this.retired.has(this.bag[0].id)) {
      this.bag.shift();
    }
    if (this.bag.length === 0) this.refill();
    // Nothing to ask at all (an empty set in Revise everything): finish instead of crashing.
    if (this.bag.length === 0) {
      this.current = null;
      this.options = null;
      return null;
    }
    this.current = this.bag.shift();
    this.asked.add(this.current.id);
    this.lastId = this.current.id;
    if (this.kind !== "choose") this.options = null;
    else if (this.optionsFor) this.options = this.optionsFor(this.current);
    else this.options = Engine.makeChoices(this.current, this.items, this.extraPool, 4, this.random);
    return this.current;
  }

  // Points, streak and the missed list, shared by both ways of answering.
  score(correct, word) {
    if (correct) {
      this.points += 1;
      this.right += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
    } else {
      this.wrong += 1;
      this.streak = 0;
      this.missed[word.id] = (this.missed[word.id] || 0) + 1;
    }
  }

  // Check a typed answer for the current word.
  // Returns {correct, near, retiredNow, expected, typed}. "near" = wrong, but only slightly misspelt.
  answer(typed) {
    const word = this.current;
    // An item can bring its own checks (used for "Finish the quote"); otherwise the word itself is checked.
    const correct = word.check ? word.check(typed) : Engine.isCorrect(typed, word.word);
    this.score(correct, word);
    let retiredNow = false;
    // One correct typed answer retires a word (learn mode only).
    if (correct && this.mode === "learn") {
      this.retired.add(word.id);
      retiredNow = true;
    }
    const near = !correct && (word.near ? word.near(typed) : Engine.isNear(typed, word.word));
    return { correct, near, retiredNow, expected: word.word, typed };
  }

  // Check a multiple-choice answer (the id of the word that was picked).
  // Returns {correct, retiredNow, expected, chosenId, rightSoFar, needed}.
  answerChoice(chosenId) {
    const word = this.current;
    // An item can name the id of its right option (quotes do); otherwise the item's own id is right.
    const correct = chosenId === (word.answerId || word.id);
    this.score(correct, word);
    let retiredNow = false;
    // Two right multiple-choice answers retire a word (learn mode only). A wrong answer
    // does not take away an earlier right one.
    if (this.mode === "learn") {
      if (correct) this.choiceCounts[word.id] = (this.choiceCounts[word.id] || 0) + 1;
      if ((this.choiceCounts[word.id] || 0) >= this.needed) {
        this.retired.add(word.id);
        retiredNow = correct;
      }
    }
    return {
      correct, retiredNow, expected: word.word, chosenId,
      rightSoFar: this.choiceCounts[word.id] || 0, needed: this.needed,
    };
  }

  // The words missed most in this session, worst first.
  trickiest(limit = 3) {
    return this.items
      .filter((w) => this.missed[w.id])
      .sort((a, b) => this.missed[b.id] - this.missed[a.id])
      .slice(0, limit)
      .map((w) => ({ word: w.label || w.word, times: this.missed[w.id] }));
  }
}

// A matching game: rounds of word/meaning pairs. Tap a word then its meaning (or the other way round).
// A round with at most one slip earns one point (student feedback, 14 Dec: one mistake is forgiven);
// a second slip means the round scores nothing. Matching is practice only: it never retires a word.
class MatchGame {
  static ALLOWED_SLIPS = 1;

  // Can this round still earn its point?
  scoring() {
    return this.slips <= MatchGame.ALLOWED_SLIPS;
  }

  // No slips and no "Explain more" clue: earns a bonus point (teacher, 14 Dec).
  clean() {
    return this.slips === 0 && !this.explainUsed;
  }

  constructor({ items, mode, retiredIds = new Set(), size = 4, distinct = false, random = Math.random }) {
    this.items = items;
    this.distinct = distinct;   // pairs that could be mixed up never share a round (quote matching, see QuoteTools.pairsClash)
    this.mode = mode;
    this.retired = new Set(retiredIds);
    this.size = size;
    this.random = random;
    this.bag = [];
    this.points = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.rounds = 0;
    this.perfectRounds = 0;
    this.words = [];       // the words in this round
    this.left = [];        // the words, in the order shown on the left
    this.right = [];       // the same words, in the order their meanings are shown on the right
    this.matched = new Set();
    this.slips = 0;
    this.pending = null;   // {side: "w" or "m", id} - what the student has tapped so far
    this.slip = null;      // {wordId, meaningId} for the last wrong pair (cleared on the next tap)
    this.roundDone = false;
  }

  // Words to draw rounds from: those not yet learned (if there are enough), otherwise all.
  pool() {
    if (this.mode === "learn") {
      const open = this.items.filter((w) => !this.retired.has(w.id));
      if (open.length >= this.size) return open;
    }
    return this.items;
  }

  learnedCount() {
    return this.items.filter((w) => this.retired.has(w.id)).length;
  }

  // Start a new round. Words that mean almost the same thing (nihilism / nihilistic) never share a round.
  newRound() {
    const pool = this.pool();
    const size = Math.min(this.size, pool.length);
    const poolIds = new Set(pool.map((w) => w.id));
    this.bag = this.bag.filter((w) => poolIds.has(w.id));
    if (this.bag.length < size) {
      const inBag = new Set(this.bag.map((w) => w.id));
      this.bag = this.bag.concat(Engine.shuffle(pool.filter((w) => !inBag.has(w.id)), this.random));
    }
    const picked = [];
    const rest = [];
    for (const w of this.bag) {
      const clash = picked.some((p) => this.distinct
        ? QuoteTools.pairsClash(p, w)
        : Engine.isCorrect(p.word, w.word) || Engine.isCorrect(w.word, p.word));
      if (picked.length < size && !clash) picked.push(w);
      else rest.push(w);
    }
    while (!this.distinct && picked.length < size && rest.length) picked.push(rest.shift());
    // Quote matching: if what is left in the bag only has labels already used, top up from the whole pool
    // so a round is never a single pair.
    if (this.distinct && picked.length < size) {
      for (const w of Engine.shuffle(pool.filter((p) => !picked.includes(p)), this.random)) {
        if (picked.length < size && !picked.some((p) => QuoteTools.pairsClash(p, w))) picked.push(w);
      }
    }
    this.bag = rest.filter((w) => !picked.includes(w));
    this.words = picked;
    this.left = Engine.shuffle(picked, this.random);
    this.right = Engine.shuffle(picked, this.random);
    // Avoid the meanings sitting level with their own words.
    for (let tries = 0; tries < 5 && size > 2 && this.right.every((w, i) => w.id === this.left[i].id); tries++) {
      this.right = Engine.shuffle(picked, this.random);
    }
    this.matched = new Set();
    this.slips = 0;
    this.pending = null;
    this.slip = null;
    this.explain = false;
    this.explainUsed = false;
    this.roundDone = false;
    return this.words;
  }

  // The student taps a word (side "w") or a meaning (side "m").
  // Returns "ignored", "selected", "unselected", "match" or "slip".
  select(side, id) {
    if (this.roundDone || this.matched.has(id)) return "ignored";
    this.slip = null;
    if (this.pending && this.pending.side === side) {
      if (this.pending.id === id) {
        this.pending = null;
        return "unselected";
      }
      this.pending = { side, id };
      return "selected";
    }
    if (!this.pending) {
      this.pending = { side, id };
      return "selected";
    }
    const wordId = side === "w" ? id : this.pending.id;
    const meaningId = side === "m" ? id : this.pending.id;
    this.pending = null;
    if (wordId === meaningId) {
      this.matched.add(wordId);
      if (this.matched.size === this.words.length) this.finish();
      return "match";
    }
    this.slips += 1;
    this.slip = { wordId, meaningId };
    return "slip";
  }

  // End of a round: one point only if there was no more than one slip.
  finish() {
    this.roundDone = true;
    this.rounds += 1;
    if (this.scoring()) {
      this.perfectRounds += 1;
      this.points += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
    } else {
      this.streak = 0;
    }
  }
}


// Questions about quotes ("Know it" level): who said it, which poem, pick the missing word.
// Pure functions, so they can be tested without a screen.
const QuoteTools = {
  // Can two pairs not share a matching round? Their labels are the same, or one quote is inside the other
  // ("Ogre" and "You are an ogre"), so either answer could be right.
  pairsClash(a, b) {
    if (String(a.word).toLowerCase() === String(b.word).toLowerCase()) return true;
    const plain = (x) => ` ${QuoteTools.tokens(String(x.definition || "").toLowerCase()).map((t) => t.text).join(" ")} `;
    const p = plain(a), q = plain(b);
    return !!(p.trim() && q.trim()) && (p.includes(q) || q.includes(p));
  },

  // The words in a quote, with their positions.
  tokens(text) {
    const out = [];
    const re = /[\p{L}\p{N}]+/gu;
    let m;
    while ((m = re.exec(text))) out.push({ text: m[0], start: m.index, end: m.index + m[0].length });
    return out;
  },

  // The first word in the quote that is the gap word (ignoring capitals), or null.
  findGap(quote, gap) {
    const want = String(gap).toLowerCase();
    return QuoteTools.tokens(quote).find((t) => t.text.toLowerCase() === want) || null;
  },

  // The quote cut into pieces, with the gap word marked: [{text, gap}]. Every copy of the word is a gap.
  gapPieces(quote, gap) {
    const want = String(gap).toLowerCase();
    const pieces = [];
    let at = 0;
    for (const t of QuoteTools.tokens(quote)) {
      if (t.text.toLowerCase() !== want) continue;
      if (t.start > at) pieces.push({ text: quote.slice(at, t.start), gap: false });
      pieces.push({ text: t.text, gap: true });
      at = t.end;
    }
    if (at < quote.length) pieces.push({ text: quote.slice(at), gap: false });
    return pieces;
  },

  // How a gap word is shown as an option: lower case, unless it is a capitalised name mid-quote.
  gapLabel(quote, gap) {
    const found = QuoteTools.findGap(quote, gap);
    if (!found) return String(gap);
    const first = QuoteTools.tokens(quote)[0];
    const capital = found.text[0] !== found.text[0].toLowerCase();
    return capital && found.start !== first.start ? found.text : found.text.toLowerCase();
  },

  // Does the quote itself name its poem ("My name is Ozymandias...")? Then "Which poem?" asks nothing.
  namesPoem(q) {
    return !!q.poem && Engine.normalise(q.quote).includes(Engine.normalise(q.poem));
  },

  // Does the label under a question ("Ozymandias, Percy Bysshe Shelley") give away the missing word?
  labelGivesAway(q, label) {
    return !!(q.gap_word && QuoteTools.findGap(label, q.gap_word));
  },

  slug(text) {
    // Accents are dropped first, so "The Emigrée" keeps the id it had as "The Emigree" (and its saved progress).
    return String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  },

  // Items for a quotes game on one text. game: "gap" or "who".
  // Each item is a quote with the right answer attached: {id, word, answerId, quote, ...}.
  items(quotes, textId, game) {
    const inText = quotes.filter((q) => q.text === textId);
    const items = [];
    for (const q of inText) {
      let answer = null;
      if (game === "gap") {
        if (q.gap_word && QuoteTools.findGap(q.quote, q.gap_word)) {
          const label = QuoteTools.gapLabel(q.quote, q.gap_word);
          answer = { id: "gap:" + label.toLowerCase(), word: label };
        }
      } else {
        const who = textId === "power-conflict" ? q.poem : q.speaker;
        // (A quote with no gap word is kept, or it could not be asked about at all.)
        const free = textId === "power-conflict" && q.gap_word && QuoteTools.namesPoem(q);
        if (who && who.trim() && !free) answer = { id: "who:" + QuoteTools.slug(who), word: who.trim() };
      }
      if (!answer) continue;
      items.push({
        id: q.id, word: answer.word, answerId: answer.id, type: game === "gap" ? q.gap_type : "", label: q.quote, definition: "",
        quote: q, note: q.note || "", texts: [textId], examples: q.note ? [q.note] : [], examples_high: [], tags: [],
      });
    }
    return items;
  },

  // Everything students can be asked about in a text (for the "X of N learned" counts).
  allItems(quotes, textId) {
    const seen = new Set();
    const all = [];
    for (const game of ["gap", "who"]) {
      for (const item of QuoteTools.items(quotes, textId, game)) {
        if (!seen.has(item.id)) { seen.add(item.id); all.push(item); }
      }
    }
    return all;
  },

  // Wrong options for a quote question: other gap words from the text, or other characters / poems.
  // Gap words so particular to their own quote that they are a giveaway as a wrong option anywhere else.
  // They are still asked about; they are just never offered as a wrong answer.
  ODD_OPTIONS: ["boneless", "disinfectant", "fairy", "animal", "chuck", "trenched", "feverous", "massiveness", "millions",
    "juggernaut", "troglodytic", "reinvasion", "pedant", "archangel", "adam", "ogre", "hare", "dynamite", "spools", "blackthorns"],

  // A name or any word with a capital letter stands out among ordinary words, so it is never a wrong option.
  oddOption(label) {
    return QuoteTools.ODD_OPTIONS.includes(label.toLowerCase()) || /^\p{Lu}/u.test(label);
  },

  // Hand-picked wrong options, for gaps where the other gap words of the text would not fit the sentence
  // (names, words with a capital letter, plurals and verbs). Four each, so the three shown vary.
  // The capital letter matters: "Hell" (Power and Conflict) is not "hell" (Frankenstein).
  BETTER_OPTIONS: {
    // Power and Conflict
    Ozymandias: ["Alexander", "Prometheus", "Augustus", "Solomon"],
    Duchess: ["Countess", "Princess", "Empress", "Mistress"],
    Neptune: ["Apollo", "Jupiter", "Hercules", "Mercury"],
    Hell: ["Death", "War", "Fear", "Fate"],
    Beirut: ["Baghdad", "Sarajevo", "Kabul", "Hanoi"],
    despair: ["rejoice", "kneel", "tremble", "obey"],
    glittering: ["spinning", "drifting", "spreading", "floating"],
    blundered: ["surrendered", "wandered", "deserted", "panicked"],
    bombarded: ["surrounded", "comforted", "deafened", "abandoned"],
    awoke: ["stopped", "jumped", "turned", "shouted"],
    bursts: ["falls", "screams", "appears", "moves"],
    bandage: ["cover", "stitch", "button", "lock"],
    carving: ["working", "spelling", "shouting", "digging"],
    sneer: ["voice", "smile", "glance", "tone"],
    manacles: ["memories", "prisons", "weapons", "shadows"],
    commands: ["warnings", "presents", "lectures", "excuses"],
    guts: ["bones", "lungs", "wounds", "nerves"],
    spasms: ["petals", "ribbons", "sheets", "flashes"],
    tyrants: ["soldiers", "rumours", "secrets", "sorrows"],
    incantations: ["memories", "emotions", "instructions", "ambitions"],
    better: ["easier", "braver", "quicker", "kinder"],
    hare: ["leaf", "ball", "bird", "flag"],
    living: ["money", "medals", "freedom", "revenge"],
    // Frankenstein
    caresses: ["glances", "whispers", "letters", "lullabies"],
    bounds: ["friends", "secrets", "enemies", "tools"],
    species: ["family", "kingdom", "nation", "village"],
    crimes: ["sorrows", "dreams", "nightmares", "fears"],
    tortures: ["lies", "prayers", "secrets", "hopes"],
    devils: ["giants", "angels", "heroes", "children"],
    Whence: ["When", "Why", "How", "Whither"],
    bitterly: ["sometimes", "hardly", "quietly", "never"],
    mine: ["loved", "safe", "free", "happy"],
    wedding: ["birthday", "winter", "summer", "final"],
    Adam: ["Noah", "Cain", "Abel", "Moses"],
    // Jekyll and Hyde
    Seek: ["Find", "Hunt", "Catch", "Chase"],
    Strange: ["Curious", "Secret", "Dark", "Tragic"],
    God: ["Lord", "Heaven", "Death", "Father"],
    sinners: ["villains", "doctors", "servants", "strangers"],
    blasphemies: ["discoveries", "drawings", "confessions", "mistakes"],
    deathly: ["slightly", "strangely", "suddenly", "hardly"],
    truly: ["simply", "always", "happily", "rarely"],
    deadliest: ["strangest", "smallest", "oldest", "quietest"],
    // An Inspector Calls
    privileges: ["pleasures", "opinions", "holidays", "secrets"],
    millions: ["hundreds", "dozens", "crowds", "families"],
    hysterically: ["cheerfully", "politely", "quietly", "angrily"],
    weightily: ["nervously", "quickly", "softly", "cheerfully"],
    brighter: ["softer", "warmer", "darker", "louder"],
    // Macbeth
    done: ["lost", "gone", "said", "past"],
    strangles: ["swallows", "buries", "darkens", "covers"],
  },

  optionPool(quotes, textId, game, characters = []) {
    const pool = [];
    const seen = new Set();
    const add = (id, word, type) => {
      if (!seen.has(id)) { seen.add(id); pool.push({ id, word, type }); }
    };
    if (game === "gap") {
      for (const item of QuoteTools.items(quotes, textId, "gap")) if (!QuoteTools.oddOption(item.word)) add(item.answerId, item.word, item.type);
      // Verbs from the other texts, for when this text has too few with the right ending (see makeChoices).
      pool.elsewhere = quotes.filter((q) => q.text !== textId && q.gap_type === "verb" && q.gap_word && !QuoteTools.oddOption(QuoteTools.gapLabel(q.quote, q.gap_word)))
        .map((q) => ({ id: "gap:" + q.gap_word.toLowerCase(), word: q.gap_word.toLowerCase(), type: "verb" }));
    } else {
      // (The one-off speaker "Title" is never offered as a wrong option.)
      for (const item of QuoteTools.items(quotes, textId, "who")) if (item.word !== "Title") add(item.answerId, item.word);
      if (textId !== "power-conflict") for (const name of characters) add("who:" + QuoteTools.slug(name), name);
    }
    return pool;
  },

  // A function that makes the four options for an item.
  optionsFor(pool, random = Math.random) {
    return (item) => {
      const better = String(item.answerId).startsWith("gap:") && Object.hasOwn(QuoteTools.BETTER_OPTIONS, item.word)
        ? QuoteTools.BETTER_OPTIONS[item.word].map((w) => ({ id: "gap:" + w.toLowerCase(), word: w })) : null;
      if (better) return Engine.makeChoices({ id: item.answerId, word: item.word }, better, pool, 4, random);
      return Engine.makeChoices({ id: item.answerId, word: item.word, type: item.type }, pool, pool.elsewhere || [], 4, random);
    };
  },

  // ---- Master it: the core quotes (master = yes) ----

  MAX_TYPED_WORDS: 8,

  // The words of a quote's ending as tiles. A dash on its own is joined to the word before it (or after it,
  // at the start), so nobody has to place punctuation.
  tileWords(text) {
    const out = [];
    let lead = "";
    for (const t of String(text).split(/\s+/).filter(Boolean)) {
      if (/[\p{L}\p{N}]/u.test(t)) { out.push(lead + t); lead = ""; }
      else if (out.length) out[out.length - 1] += " " + t;
      else lead = t + " ";
    }
    return out;
  },

  // A quote cut in half: the start is shown, the rest is what the student types.
  // The start is the smaller half (an odd quote gives the student the longer ending).
  // A quote can name its own prompt (the `finish_prompt` column), e.g. "The gelled" so the key word is typed.
  splitQuote(quote, prompt = "") {
    const words = quote.trim().split(/\s+/);
    const promptWords = String(prompt).trim().split(/\s+/).filter(Boolean);
    const custom = promptWords.length > 0 && promptWords.length < words.length && promptWords.every((w, i) => w === words[i]);
    let cut = custom ? promptWords.length : Math.floor(words.length / 2);
    // Students never type more than this many words: a long quote shows more of its start.
    cut = Math.max(cut, words.length - QuoteTools.MAX_TYPED_WORDS);
    return { prompt: words.slice(0, cut).join(" "), rest: words.slice(cut).join(" ") };
  },

  // Do two single words count as the same? (same stem, or one small spelling slip in a longer word)
  sameWord(a, b) {
    a = Engine.british(a); b = Engine.british(b);
    return a === b || Engine.stem(a) === Engine.stem(b) || (a.length >= 5 && Engine.distance(a, b) <= 1);
  },

  // How many words differ between what was typed and the real ending (insert, delete or change a word).
  wordDistance(typed, expected) {
    const a = Engine.normalise(typed).split(" ").filter(Boolean);
    const b = Engine.normalise(expected).split(" ").filter(Boolean);
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = QuoteTools.sameWord(a[i - 1], b[j - 1]) ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      }
    }
    return d[a.length][b.length];
  },

  // "right" if every word matches (capitals, punctuation, word endings and one-letter spelling slips are
  // forgiven; one wrong word is forgiven too in an ending of 6+ words); "near" if a little more is off; otherwise "wrong".
  checkEnding(typed, expected) {
    if (!Engine.normalise(typed)) return "wrong";
    const n = Engine.normalise(expected).split(" ").filter(Boolean).length;
    const slips = QuoteTools.wordDistance(typed, expected);
    if (slips === 0 || (n >= 6 && slips <= 1)) return "right";   // a long ending forgives one word
    if (slips <= Math.max(1, Math.floor(n * 0.35))) return "near";
    return "wrong";
  },

  // How a technique is named in Spot the technique: word types are written the way they are
  // in the lesson labels ("Verb choice", "Noun choice", "Adverb choice").
  techniqueLabel(technique) {
    return technique.category === "Word types" ? technique.name + " choice" : technique.name;
  },

  // The techniques a quote is labelled with, best first (word types like "Verb" come last).
  techniqueChoices(q, techniques) {
    // Terms marked spot: false (Theme, Speaker, Act...) are never offered or used as the answer.
    const info = Object.fromEntries(techniques.filter((t) => t.spot !== false).map((t) => [t.name, t]));
    // The teacher's own labels come first (technique_primary); the lesson labels are the fallback.
    const first = q.technique_primary && q.technique_primary.length ? q.technique_primary : (q.technique_matches || []);
    const hidden = QuoteTools.NOT_IN_QUOTE[q.id] || [];
    const known = first.filter((n) => info[n]);
    const seen = known.filter((n) => !hidden.includes(n));
    const names = seen.length ? seen : known;
    const plain = names.filter((n) => info[n].category !== "Word types");
    return plain.length ? plain : names;
  },

  // Items for a Master it game. game: "mgap" (type the missing word), "mfinish" (type the ending),
  // "mtech" (choose the technique). Ids start with mg: / mf: / mt: so progress is kept separately
  // from the Know it level.
  // `only` (a Set of quote ids) picks the quotes for a set's lesson instead of the core quotes.
  masterItems(quotes, textId, game, techniques = [], only = null) {
    const items = [];
    for (const q of quotes) {
      if (q.text !== textId || (only ? !only.has(q.id) : !q.master)) continue;
      const base = { label: q.quote, definition: "", quote: q, note: q.note || "", texts: [textId], examples: q.note ? [q.note] : [], examples_high: [], tags: [] };
      if (game === "mgap") {
        if (q.gap_word && QuoteTools.findGap(q.quote, q.gap_word)) {
          items.push({ ...base, id: "mg:" + q.id, word: QuoteTools.gapLabel(q.quote, q.gap_word) });
        }
      } else if (game === "mfinish") {
        if (q.quote.trim().split(/\s+/).length >= 6) {
          const { prompt, rest } = QuoteTools.splitQuote(q.quote, q.finish_prompt);
          items.push({
            ...base, id: "mf:" + q.id, word: rest, prompt, rest,
            check: (typed) => QuoteTools.checkEnding(typed, rest) === "right",
            near: (typed) => QuoteTools.checkEnding(typed, rest) === "near",
          });
        }
      } else if (game === "mmean") {
        // "What does this quote show?": the answer is the quote's student note (needs a note of real length).
        if ((q.note || "").trim().length > 20) {
          items.push({ ...base, id: "mn:" + q.id, answerId: "mn:" + q.id, word: q.note.trim() });
        }
      } else if (game === "mtech") {
        if (QuoteTools.techniqueChoices(q, techniques).length) {
          const analysis = (q.technique_notes || []).find(Boolean);
          items.push({ ...base, id: "mt:" + q.id, word: "", examples: analysis ? [analysis] : base.examples });
        }
      }
    }
    return items;
  },

  // Items for the Choose it step of a set's lesson: one per quote in the set. For poetry (no speakers),
  // a quote can be asked two ways, "fill the gap" or "which poem?", so it keeps both versions and
  // `variantOptionsFor` picks one each time. Quotes with no gap word are only asked as "which poem?", and a
  // quote that names its poem (My name is Ozymandias...) is only asked as "fill the gap" if it has one.
  lessonQuoteItems(quotes, textId, quoteIds) {
    const gaps = QuoteTools.items(quotes, textId, "gap").filter((i) => quoteIds.has(i.id));
    if (textId !== "power-conflict") return gaps;
    const whos = QuoteTools.items(quotes, textId, "who").filter((i) => quoteIds.has(i.id));
    const whoById = Object.fromEntries(whos.map((i) => [i.id, i]));
    const gapById = Object.fromEntries(gaps.map((i) => [i.id, i]));
    return quotes.filter((q) => q.text === textId && quoteIds.has(q.id) && (whoById[q.id] || gapById[q.id])).map((q) => {
      let who = whoById[q.id], gap = gapById[q.id];
      if (who && !gap && QuoteTools.namesPoem(q)) {
        // The quote is the title itself (My Last Duchess): ask for its last word instead.
        const last = QuoteTools.tokens(q.quote).pop().text;
        gap = QuoteTools.items([{ ...q, gap_word: last, gap_type: "noun" }], textId, "gap")[0];
        who = null;
      }
      const variants = {};
      if (who) variants.who = { word: who.word, answerId: who.answerId, type: "" };
      if (gap) variants.gap = { word: gap.word, answerId: gap.answerId, type: gap.type };
      return { ...(who || gap), variants, variant: who ? "who" : "gap" };
    });
  },

  // Options for items that have `variants`: pick one version at random, then build its options.
  // Items without variants are just "fill the gap" questions.
  variantOptionsFor(gapPool, whoPool, random = Math.random) {
    const gapOptions = QuoteTools.optionsFor(gapPool, random);
    const whoOptions = QuoteTools.optionsFor(whoPool, random);
    return (item) => {
      if (!item.variants) return gapOptions(item);
      const names = Object.keys(item.variants);
      const pick = names[Math.floor(random() * names.length)];
      Object.assign(item, item.variants[pick], { variant: pick });
      return (pick === "who" ? whoOptions : gapOptions)(item);
    };
  },

  // Wrong options for "What does this quote show?": the notes of the other quotes in the same group.
  meaningOptionsFor(pool, random = Math.random) {
    return (item) => Engine.makeChoices(
      { id: item.id, word: item.word },
      pool.filter((p) => p.id !== item.id).map((p) => ({ id: p.id, word: p.word })), [], 4, random);
  },

  // Labels that are true of the poem or scene but cannot be seen in the quote itself (the second half of the
  // contrast, or the repeat, is somewhere else), so Spot the technique does not ask for them.
  NOT_IN_QUOTE: {
    "pc-lo-01": ["Repetition"], "pc-lb-02": ["Repetition"], "pc-lb-03": ["Juxtaposition"], "pc-co-02": ["Repetition"],
    "pc-re-04": ["Enjambment"], "pc-wp-02": ["Juxtaposition"], "pc-ka-03": ["Juxtaposition"], "aic-5-03": ["Juxtaposition", "Foil"],
  },

  // Groups of techniques that overlap so much that one should not be offered as a wrong answer for another.
  closeTechniques: [
    ["Oxymoron", "Juxtaposition", "Antithesis", "Paradox"],
    // Repeated consonant sounds overlap: a quote with one of them is never offered another as a wrong answer.
    ["Alliteration", "Consonance", "Sibilance", "Fricative", "Plosive"],
    // Repeated words and patterns overlap too.
    ["Repetition", "Chiasmus", "Anaphora"],
    // Imagery is the wider word for all of these, and a symbol is often a metaphor too.
    ["Imagery", "Symbol", "Metaphor", "Extended metaphor"],
    ["Imagery", "Simile"],
    ["Imagery", "Personification"],
    ["Imagery", "Religious imagery"],
    // "Look, ye Mighty" is a command and speaks to someone.
    ["Imperative (command)", "Direct address"],
    ["Irony", "Verbal irony", "Dramatic irony"],
  ],

  // Wrong options for "Spot the technique": other techniques, preferring the same kind
  // (sound, structural, poetic...), never one the quote is labelled with.
  techOptionsFor(allTechniques, random = Math.random) {
    const techniques = allTechniques.filter((t) => t.spot !== false);
    return (item) => {
      const choices = QuoteTools.techniqueChoices(item.quote, techniques);
      const pick = choices[Math.floor(random() * choices.length)];
      const chosen = techniques.find((t) => t.name === pick);
      item.word = QuoteTools.techniqueLabel(chosen);
      item.answerId = "tech:" + QuoteTools.slug(pick);
      // Show the note about the technique being asked (e.g. "Symbolism – child..."), not always the first.
      const notes = (item.quote.technique_notes || []).filter(Boolean);
      const head = new RegExp("^" + pick.replace(/\s*\(.*\)$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(ism|s)?(?![a-z])", "i");
      const match = notes.find((n) => head.test(n));
      if (match) item.examples = [match];
      const own = new Set(item.quote.technique_matches || []);
      const labelled = new Set(own);
      // Techniques too close to a labelled one are never wrong options (e.g. Juxtaposition for an Oxymoron).
      for (const group of QuoteTools.closeTechniques) {
        if (group.some((n) => own.has(n))) group.forEach((n) => labelled.add(n));
      }
      const as = (t) => ({ id: "tech:" + QuoteTools.slug(t.name), word: QuoteTools.techniqueLabel(t) });
      const others = techniques.filter((t) => t.name !== pick && !labelled.has(t.name));
      const sameKind = others.filter((t) => t.category === chosen.category).map(as);
      const rest = others.filter((t) => t.category !== chosen.category).map(as);
      return Engine.makeChoices({ id: item.answerId, word: item.word }, sameKind, rest, 4, random);
    };
  },
};

