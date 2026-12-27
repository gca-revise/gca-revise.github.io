// Works out which screen to show from the address (the part after #), and draws it.
const app = document.getElementById("app");

// The game currently being played (null when not playing).
let run = null;
// What the first part of a lesson section scored, handed to the next part (see drawRun).
let lessonCarry = null;

function pick(list) {
  return list.length ? list[Math.floor(Math.random() * list.length)] : "";
}

// `onlyMissed`: practise just the words that were wrong last time (always "learn the set").
function startRun(textId, kind, setId, onlyMissed) {
  const missed = Store.missedIds();
  const session = new Session({
    items: onlyMissed ? Data.itemsFor(textId, setId).filter((w) => missed.has(w.id)) : Data.itemsFor(textId, setId),
    mode: onlyMissed ? "learn" : Store.getMode(),
    kind,
    retiredIds: Store.retiredIds(),
    missedIds: Store.missedIds(),
    choiceCounts: Store.choiceCounts(),
    extraPool: textId === "techniques" ? [] : Data.vocab,
  });
  run = { textId, kind, setId, session, phase: "question", last: null, sentence: "", onlyMissed };
  run.phase = session.next() ? "question" : "complete";
  drawRun();
}

const QUOTE_ROUTES = {
  "quotes-gap": "gap", "quotes-who": "who",
  "master-gap": "mgap", "master-finish": "mfinish", "master-tech": "mtech",
};

// A quotes game. Know it: "gap" (pick the missing word) or "who" (who said it / which poem).
// Master it (core quotes): "mgap" and "mfinish" (typed) or "mtech" (pick the technique).
function startQuotes(textId, game) {
  const master = game.startsWith("m");
  const { items, optionsFor } = master ? Data.masterGame(textId, game) : Data.quoteGame(textId, game);
  const typed = game === "mgap" || game === "mfinish";
  const session = new Session({
    items,
    mode: Store.getMode(),
    kind: typed ? "type" : "choose",
    retiredIds: Store.retiredIds(),
    missedIds: Store.missedIds(),
    choiceCounts: Store.choiceCounts(),
    optionsFor,
  });
  run = { textId, kind: typed ? "type" : "choose", subject: "quote", level: master ? "master" : "know", game, session, phase: "question", last: null, sentence: "" };
  run.phase = session.next() ? "question" : "complete";
  drawRun();
}

function startMatch(textId, setId) {
  const game = new MatchGame({
    items: Data.itemsFor(textId, setId),
    mode: Store.getMode(),
    retiredIds: Store.retiredIds(),
  });
  game.blankDefinitions = textId === "techniques";  // vocab definitions no longer contain the answer
  game.newRound();
  run = { textId, kind: "match", setId, session: game, phase: "question", last: null, sentence: "" };
  drawRun();
}

// One part of a set's lesson (choose, match, qmatch, type, finish or typeword). `revise` = one pass through, nothing saved.
// `carry` holds what the earlier part of the same section scored, so the section's end screen adds it up.
function startLessonStep(textId, setId, stepKey, revise, carry) {
  const set = Data.setById(setId);
  const parts = set && set.text === textId ? Data.lessonSteps(set) : [];
  const part = parts.find((x) => x.key === stepKey);
  if (!part || part.extra) {   // the extra questions are played only inside mixed lessons
    location.hash = part ? `#/text/${textId}/set/${setId}` : `#/text/${textId}`;
    return;
  }
  const lesson = {
    setId, key: stepKey, flag: part.flag, section: part.section, sections: part.sections, revise: !!revise,
    name: part.sectionName, next: part.next, nextName: part.nextName, nextSame: part.nextSame,
  };
  if (stepKey === "model" || stepKey === "build" || stepKey === "plan") {
    // A different kind of step: the model paragraph's typed gaps (no questions to ask, so no Session).
    const stub = { right: 0, wrong: 0, points: 0, bestStreak: 0, rounds: 0, items: [], missed: {} };
    if (stepKey === "plan") {
      run = { textId, kind: "plan", session: stub, phase: "question", last: null, sentence: "", lesson, carry: null };
      Planner.start(part.items[0].plan);
      drawRun();
      return;
    }
    // A core set has several short models: go through the ones not yet done (all of them when revising).
    const prefix = stepKey === "build" ? "b:" : "m:";
    const done = Store.lessonFlags()[setId] || {};
    const todo = part.items.filter((x) => revise || !done[prefix + x.model.id]);
    const item = todo[0] || part.items[0];
    if (part.items.length > 1) lesson.modelNote = `Model ${part.items.indexOf(item) + 1} of ${part.items.length}`;
    run = { textId, kind: stepKey, model: item.model, session: stub, phase: "question", last: null, sentence: "", lesson, carry: null };
    if (stepKey === "build") run.build = Screens.newBuild(item.model);
    drawRun();
    return;
  }
  const mode = revise ? "free" : "learn";
  const carried = carry && carry.setId === setId && carry.key === stepKey && carry.revise === !!revise ? carry : null;
  if (part.flag) {
    const game = new MatchGame({ items: part.items, mode, retiredIds: Store.retiredIds(), distinct: stepKey === "qmatch" });
    game.qmatch = stepKey === "qmatch";
    game.qmeaning = game.qmatch && part.items.every((i) => i.kind === "meaning");   // quotes matched to what they show
    game.newRound();
    run = { textId, kind: "match", session: game, phase: "question", last: null, sentence: "", lesson, covered: new Set(), wrongIds: new Set(), carry: carried };
  } else {
    const typed = stepKey !== "choose";
    const session = new Session({
      items: part.items,
      mode,
      kind: typed ? "type" : "choose",
      retiredIds: Store.retiredIds(),
      missedIds: Store.missedIds(),
      choiceCounts: Store.choiceCounts(),
      optionsFor: stepKey === "choose" ? Data.lessonChooseOptions(textId) : null,
      onePass: !!revise,
    });
    run = {
      textId, kind: typed ? "type" : "choose", subject: typed && stepKey !== "typeword" ? "quote" : undefined, level: "know",
      game: stepKey === "type" ? "mgap" : stepKey === "finish" ? "mfinish" : undefined,
      session, phase: "question", last: null, sentence: "", lesson, carry: carried,
    };
    run.phase = session.next() ? "question" : "complete";
  }
  drawRun();
}

// "Due today": up to 10 due items from every text, in random order, each asked once in its own game.
function startReview() {
  const items = Engine.shuffle(Review.dueItems().map((id) => Review.buildItem(id)).filter(Boolean));
  if (!items.length) {
    run = null;
    app.innerHTML = Screens.reviewEmpty() + (typeof Look !== "undefined" && Look.isHome ? Screens.tabBar("review") : "");
    window.scrollTo(0, 0);
    return;
  }
  const session = new ReviewSession({ items });
  run = { review: true, session, phase: "question", last: null, sentence: "" };
  session.next();
  useReviewItem();
  drawRun();
}

// A review mixes texts and games: point the run at the current item's text and game.
function useReviewItem() {
  const item = run.session.current;
  if (!item) return;
  const r = item.review;
  Object.assign(run, { textId: r.textId, kind: r.kind, subject: r.subject, game: r.game, level: r.level, setId: undefined });
  if (r.kind === "round") Rounds.startOne(item.round, true);
}

// The model paragraph step is finished (every gap typed right): save it, then show the "Step done" screen.
function finishModelStep() {
  if (!run || !["model", "build", "plan"].includes(run.kind)) return;
  if (run.kind === "plan") {
    if (!run.lesson.revise) Store.setLessonFlag(run.lesson.setId, "plan");
    run.phase = "complete";
    drawRun();
    return;
  }
  const { setId, revise } = run.lesson;
  const kind = run.kind, prefix = kind === "build" ? "b:" : "m:";
  if (!revise) {
    Store.setLessonFlag(setId, prefix + run.model.id);
    // Several short models in one set: carry on with the next one until all are done.
    const part = Data.lessonSteps(Data.setById(setId)).find((x) => x.key === kind);
    const done = Store.lessonFlags()[setId] || {};
    const next = part.items.find((x) => !done[prefix + x.model.id]);
    if (part.items.length > 1 && next) {
      startLessonStep(run.textId, setId, kind, false, null);
      return;
    }
    Store.setLessonFlag(setId, kind);
  }
  run.phase = "complete";
  drawRun();
}

// When a lesson step ends, remember what was got wrong in it (shown on the set's page).
// A step that asked nothing (everything already learned) leaves the last result alone.
function recordLessonResult() {
  if (!run || !run.lesson) return;
  const s = run.session;
  const isMatch = run.kind === "match";
  const played = isMatch ? s.rounds > 0 : s.right + s.wrong > 0;
  if (!played) return;
  Store.setLessonWrong(run.lesson.setId, run.lesson.key, isMatch ? Array.from(run.wrongIds) : Object.keys(s.missed));
}

// A sentence about the text being practised, with the key word in bold when it is drawn.
function pickSentence(word, textId) {
  const forThisText = word.examples_high.filter((e) => e.text === textId).map((e) => e.sentence);
  const forAnyText = word.examples_high.map((e) => e.sentence);
  return pick(forThisText.length ? forThisText : forAnyText.length ? forAnyText : word.examples);
}

function drawRun(keepScroll) {
  // Parts of one section run back to back: no "Step done" screen between them.
  if (run && run.lesson && run.phase === "complete" && run.lesson.nextSame) {
    const l = run.lesson, s = run.session, prev = run.carry || {};
    const isMatch = run.kind === "match";
    lessonCarry = {
      setId: l.setId, key: l.next, revise: l.revise,
      earned: (prev.earned || 0) + (s.points || 0), bestStreak: Math.max(prev.bestStreak || 0, s.bestStreak || 0),
      right: (prev.right || 0) + (isMatch ? 0 : s.right), wrong: (prev.wrong || 0) + (isMatch ? 0 : s.wrong),
      missed: (prev.missed || []).concat(isMatch ? Array.from(run.wrongIds) : Object.keys(s.missed)),
    };
    location.hash = `#/text/${run.textId}/set/${l.setId}/${l.next}${l.revise ? "/revise" : "/go"}`;
    return;
  }
  app.innerHTML = run.review && run.phase === "complete" ? Screens.reviewDone(run) : Screens.run(run);
  if (!keepScroll) window.scrollTo(0, 0);
  // Put the cursor where the student needs it: the answer box, or the Next button.
  const target = app.querySelector("#answer") || app.querySelector("[data-action='next'], [data-action='round']");
  if (target) target.focus({ preventScroll: true });
  if (target && target.id === "answer") keepQuoteInView();
}

// On a phone the keyboard covers half the screen. Scroll so the quote sits at the top of what is left,
// now and again when the keyboard has finished opening (the visible area changes size).
function keepQuoteInView() {
  const show = () => {
    const card = app.querySelector(".q-card");
    if (card && document.activeElement && document.activeElement.id === "answer") card.scrollIntoView({ block: "start" });
  };
  show();
  setTimeout(show, 350);
  if (window.visualViewport) {
    const once = () => { window.visualViewport.removeEventListener("resize", once); show(); };
    window.visualViewport.addEventListener("resize", once);
    setTimeout(() => window.visualViewport.removeEventListener("resize", once), 2000);
  }
}

function route() {
  run = null;
  if (typeof Games !== "undefined") Games.stop();
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  let html;
  // Signed in with a starter password (emailed by the teacher): choose a new one before anything else.
  if (typeof Account !== "undefined" && Account.mustChange() && parts[0] !== "privacy") {
    app.innerHTML = Account.newPasswordScreen();
    window.scrollTo(0, 0);
    return;
  }
  // Signed in but not yet agreed to the privacy statement: ask first (only the statement itself can be read).
  if (typeof Privacy !== "undefined" && Privacy.mustAgree() && parts[0] !== "privacy") {
    app.innerHTML = Privacy.agreeScreen();
    window.scrollTo(0, 0);
    return;
  }
  if (typeof Rubies !== "undefined") { Rubies.welcome(); Avatar.keepHair(); Rubies.check(); }   // e.g. the target was reached on another device
  // A text this year group doesn't study (locked), or hasn't studied yet (a message first): see years.js.
  const gate = typeof Years !== "undefined" ? Years.gate(parts) : "";
  if (gate) {
    html = gate;
  } else if (parts[0] === "play" && typeof Games !== "undefined") {
    // Hidden mini-game mock-ups (not linked from anywhere students see).
    Games.route(parts.slice(1));
    return;
  } else if (parts.length === 0) {
    html = Screens.home();
  } else if (parts[0] === "review" && parts.length === 1) {
    startReview();
    return;
  } else if (parts[0] === "text" && parts.length === 2) {
    html = Screens.text(parts[1]);
  } else if (parts[0] === "text" && parts[2] === "vocab-type" && Data.text(parts[1])) {
    startRun(parts[1], "type");
    return;
  } else if (parts[0] === "text" && parts[2] === "vocab-revisit" && Data.text(parts[1])) {
    startRun(parts[1], "choose", undefined, true);
    return;
  } else if (parts[0] === "text" && parts[2] === "vocab-choose" && Data.text(parts[1])) {
    startRun(parts[1], "choose");
    return;
  } else if (parts[0] === "text" && Object.keys(QUOTE_ROUTES).includes(parts[2]) && Data.text(parts[1])) {
    startQuotes(parts[1], QUOTE_ROUTES[parts[2]]);
    return;
  } else if (parts[0] === "text" && parts[2] === "vocab-match" && Data.text(parts[1])) {
    startMatch(parts[1]);
    return;
  } else if (parts[0] === "text" && parts[2] === "set" && parts.length === 4 && Data.setById(parts[3])) {
    html = Screens.setOverview(parts[3]);
  } else if (parts[0] === "text" && parts[2] === "set" && parts[4] === "lesson" && parts.length === 6 && Data.text(parts[1]) && typeof Mix !== "undefined" && (Mix.enabled() || (typeof Core !== "undefined" && Core.enabled()))) {
    // Mixed short lessons (on for everyone; ?mix=off is the escape).
    Mix.start(parts[1], parts[3], Number(parts[5]));
    return;
  } else if (parts[0] === "text" && parts[2] === "set" && [5, 6].includes(parts.length) && Data.text(parts[1])) {
    // Gentle nudge: starting a later step while an earlier one is not done (".../go" means "carry on anyway").
    const nudge = parts[5] ? null : Screens.stepNudge(parts[1], parts[3], parts[4]);
    if (nudge) {
      html = nudge;
    } else {
      startLessonStep(parts[1], parts[3], parts[4], parts[5] === "revise", lessonCarry);
      lessonCarry = null;
      return;
    }
  } else if (parts[0] === "text" && parts[2] === "model" && parts.length === 4) {
    html = Screens.modelGaps(parts[1], parts[3]);
  } else if (parts[0] === "text" && parts[2] === "plan" && [3, 4].includes(parts.length) && Data.text(parts[1])) {
    html = parts.length === 3 ? Planner.listScreen(parts[1]) : Planner.screen(parts[1], parts[3]);
  } else if (parts[0] === "text" && Object.keys(Rounds.KINDS).includes(parts[2]) && [3, 4].includes(parts.length) && Data.text(parts[1])) {
    html = parts.length === 3 ? Rounds.listScreen(parts[1], parts[2]) : Rounds.screen(parts[1], parts[2], parts[3]);
  } else if (parts[0] === "text" && parts.length === 3) {
    html = Screens.comingSoon(`#/text/${parts[1]}`, "Back to the text");
  } else if (parts[0] === "backup" && parts.length === 1) {
    html = Backup.screen();
    if (typeof Look !== "undefined" && Look.isHome) html += Screens.tabBar("me");
    app.innerHTML = html;
    window.scrollTo(0, 0);
    Backup.fillCode();
    return;
  } else if (parts[0] === "leaderboard" && parts.length === 1) {
    html = Classes.boardScreen();
  } else if (parts[0] === "teacher" && parts.length === 1) {
    html = Classes.teacherScreen(0);
  } else if (parts[0] === "settings" && parts.length === 1) {
    html = Screens.settings();
  } else if (parts[0] === "avatar" && parts.length === 1) {
    html = Avatar.screen();
  } else if (parts[0] === "privacy" && parts.length === 1) {
    html = Privacy.screen();
  } else if (parts[0] === "account" && parts.length === 1) {
    html = Account.screen();
  } else if (parts[0] === "techniques" && parts.length === 1) {
    html = Screens.techniques();
  } else if (parts[0] === "techniques" && [2, 3].includes(parts.length) && ["type", "choose", "match"].includes(parts[parts.length - 1])) {
    // #/techniques/<set>/<game>  (or the older #/techniques/<game> for all techniques)
    const setId = parts.length === 3 ? parts[1] : "all";
    const game = parts[parts.length - 1];
    if (game === "match") startMatch("techniques", setId);
    else startRun("techniques", game === "type" ? "type" : "choose", setId);
    return;
  } else if (parts[0] === "techniques") {
    html = Screens.comingSoon("#/techniques", "Back to Techniques");
  } else {
    html = Screens.notFound();
  }
  if (typeof Look !== "undefined" && Look.isHome) {
    const tab = parts[0] === "leaderboard" ? "league"
      : ["settings", "avatar", "account", "backup", "privacy", "teacher"].includes(parts[0]) ? "me"
      : "learn";
    html += Screens.tabBar(tab);
  }
  app.innerHTML = html;
  window.scrollTo(0, 0);
  if (typeof Install !== "undefined") Install.syncBanner(["", "#", "#/"].includes(location.hash));
}

// Redraw the same screen without jumping to the top (the switches on Settings).
function routeInPlace() {
  const y = window.scrollY;
  route();
  window.scrollTo(0, y);
}

// Time spent: while a quiz is open, each tap or key press adds the time since the last one,
// up to a minute (so walking away from the screen does not count). Saved per set.
const Activity = {
  MAX_GAP: 60,
  last: 0,
  key: null,
  pending: 0,
  tick() {
    const key = run ? (run.lesson ? run.lesson.setId : "other") : null;
    const now = Date.now() / 1000;
    if (key && key === this.key && this.last) {
      const gap = now - this.last;
      if (gap > 0) this.pending += Math.min(gap, this.MAX_GAP);
    }
    // Save in chunks of 15 seconds or more, and whenever the student moves to another set.
    if (this.key && (key !== this.key || this.pending >= 15)) {
      Store.addTime(this.key, this.pending);
      this.pending = 0;
    }
    this.key = key;
    this.last = key ? now : 0;
  },
};
document.addEventListener("click", () => Activity.tick(), true);
document.addEventListener("keydown", () => Activity.tick(), true);

// Enter always presses Continue while an answer or a finished round is showing, wherever the focus is.
// Buttons and links that have the focus themselves answer to Enter already.
document.addEventListener("keydown", (event) => {
  if ((event.key !== "Enter" && event.keyCode !== 13) || event.repeat || event.defaultPrevented || !run || run.phase === "question") return;
  if (document.querySelector("[aria-modal='true']")) return;
  const next = app.querySelector("[data-action='next'], [data-action='round']");
  if (!next || (event.target.closest && event.target.closest("a, button, input, textarea, summary") && event.target !== next)) return;
  event.preventDefault();
  next.click();
});

// Clicks: the Learn the set / Revise everything switch, Next word, and Practise again.
// The Sound switch (on the Settings screen).
document.addEventListener("click", (event) => {
  if (event.target.closest("[data-sound]")) Sound.toggle();
  if (event.target.closest("[data-theme-toggle]") && typeof Look !== "undefined") {
    Look.setDark(!Look.dark);
    routeInPlace();
  }
  if (event.target.closest("[data-motion-toggle]") && typeof Look !== "undefined") {
    Look.setReduceMotion(!Look.reduceMotion());
    routeInPlace();
  }
});

app.addEventListener("click", (event) => {
  // On a finished screen: tap Wrong (or the button) to show or hide what was got wrong.
  if (event.target.closest("[data-toggle-wrong]")) {
    const box = document.getElementById("wrong-box");
    if (box) box.hidden = !box.hidden;
    return;
  }
  if (event.target.closest("[data-reset]")) {
    const where = typeof Account !== "undefined" && Account.user ? "on this device and in your account" : "on this device";
    if (window.confirm(`Reset your progress?\n\nThis clears everything you have learned, your points, your rubies and what you bought with them ${where}. It cannot be undone.`)) {
      Store.reset();
      Avatar.clear();
      route();
    }
    return;
  }
  const modeButton = event.target.closest(".mode-btn");
  if (modeButton) {
    Store.setMode(modeButton.dataset.mode);
    route();
    return;
  }
  const action = event.target.closest("[data-action]");
  if (!action || !run) return;
  if (action.dataset.action === "explain") {
    // Matching: show a clue about the selected card (no point cost).
    if (run.kind === "match" && run.phase === "question" && run.session.pending) {
      run.session.explain = true;
      run.session.explainUsed = true;   // no clean-round bonus once a clue is used
      drawRun(true);
    }
    return;
  }
  if (run.mix && ["round", "next"].includes(action.dataset.action)) {
    // Mixed lesson: on to the next question.
    Mix.next();
    return;
  }
  if (action.dataset.action === "idk") {
    // "I don't know": counts as a wrong answer, then shows the right one.
    if (run.phase !== "question") return;
    if (run.kind === "choose") chooseOption("__idk__");
    else if (run.kind === "type") finishAnswer(run.session.answer(""));
    return;
  }
  if (action.dataset.action === "round") {
    // The last round of a lesson's Match it step: every word has been matched, so the step is done.
    if (run.lesson && run.covered.size >= run.session.items.length) {
      if (!run.lesson.revise) Store.setLessonFlag(run.lesson.setId, run.lesson.flag);
      run.phase = "complete";
      recordLessonResult();
      drawRun();
      return;
    }
    run.session.newRound();
    run.phase = "question";
    drawRun();
  } else if (action.dataset.action === "next") {
    run.phase = run.session.next() ? "question" : "complete";
    if (run.phase === "complete") recordLessonResult();
    if (run.review) useReviewItem();
    drawRun();
  } else if (action.dataset.action === "again") {
    // Starting again after finishing a set goes to "Revise everything", so learned words stay learned.
    Store.setMode("free");
    if (run.subject === "quote") startQuotes(run.textId, run.game);
    else startRun(run.textId, run.kind, run.setId, run.onlyMissed);
  }
});

// After an answer: save it, choose a sentence, and show the right/wrong screen.
function finishAnswer(result, choiceCount) {
  const word = run.session.current;
  Store.recordAnswer(word.id, result.correct, result.retiredNow, choiceCount);
  // A Due today answer moves the item up the ladder (right) or back to 1 day (wrong).
  if (run.review) Review.onReviewAnswer(word.id, result.correct);
  // Points: nothing in Revise everything; a retry after a miss scores nothing.
  const session = run.session;
  const gained = Points.counts(session.mode) ? Points.forAnswer(word.id, result.correct, !session.missed[word.id], session.streak) : 0;
  run.earned = (run.earned || 0) + gained;
  run.lastGain = gained;
  session.points = run.earned;
  if (result.correct) {
    Sound.ding();
    Celebrate.check(run.session.streak);
    if (typeof Haptic !== "undefined") Haptic[Celebrate.MILESTONES.includes(run.session.streak) ? "milestone" : "right"]();
  } else {
    Sound.miss();
    if (typeof Haptic !== "undefined") Haptic.wrong();
  }
  run.last = result;
  run.sentence = pickSentence(word, run.textId);
  run.phase = result.correct ? "right" : "wrong";
  drawRun();
}

// Checking a typed answer (the Check button, or Enter).
app.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!run || run.phase !== "question" || run.kind !== "type") return;
  // Finish the quote is built from tiles; the other typed games use the answer box.
  if (run.game === "mfinish" && run.tiles) {
    const t = run.tiles;
    if (!t.chosen.length) return;
    finishAnswer(run.session.answer(t.chosen.map((id) => t.bank.find((b) => b.id === id).w).join(" ")));
    return;
  }
  const typed = app.querySelector("#answer").value;
  if (!typed.trim()) {
    app.querySelector("#answer").focus();
    return;
  }
  finishAnswer(run.session.answer(typed));
});

// Finish the quote tiles: tap a word to place it, tap a placed word to take it back.
app.addEventListener("click", (event) => {
  if (!run || run.phase !== "question" || !run.tiles) return;
  const add = event.target.closest("[data-tile]");
  const remove = event.target.closest("[data-tile-remove]");
  if (!add && !remove) return;
  const id = Number((add || remove).dataset.tile ?? (add || remove).dataset.tileRemove);
  const t = run.tiles;
  if (add && !t.chosen.includes(id)) t.chosen.push(id);
  if (remove) t.chosen = t.chosen.filter((x) => x !== id);
  if (typeof Sound !== "undefined" && add && Sound.tap) Sound.tap();
  drawRun(true);
  const again = app.querySelector(add ? `.tile-bank .tile-word:not(.tile-slot)` : ".tile-placed");
  if (again) again.focus({ preventScroll: true });
});

// Picking a multiple-choice option (tap or click).
function chooseOption(wordId) {
  if (!run || run.phase !== "question" || run.kind !== "choose") return;
  const session = run.session;
  const wordIdBefore = session.current.id;
  const result = session.answerChoice(wordId);
  // Only the learn-the-set mode keeps a running count of right answers.
  finishAnswer(result, session.mode === "learn" ? session.choiceCounts[wordIdBefore] || 0 : undefined);
}

app.addEventListener("click", (event) => {
  const option = event.target.closest("[data-choice]");
  if (option) chooseOption(option.dataset.choice);
  const cell = event.target.closest("[data-m]");
  if (cell && run && run.kind === "match" && run.phase === "question") {
    const { side, id } = Engine.parseCell(cell.dataset.m);
    run.session.explain = false;   // a new tap closes any "Explain more" clue
    const outcome = run.session.select(side, id);
    if (outcome === "slip" && run.lesson) {
      run.wrongIds.add(run.session.slip.wordId);
      run.wrongIds.add(run.session.slip.meaningId);
    }
    if (outcome === "match") {
      // Rising notes as pairs are matched, and a flourish for the last pair of the round.
      if (run.session.roundDone) Sound.roundWin();
      else Sound.pair(run.session.matched.size);
    } else if (outcome === "slip") Sound.miss();
    if (typeof Haptic !== "undefined") { if (outcome === "match") Haptic.right(); else if (outcome === "slip") Haptic.wrong(); }
    // A scoring round (one slip at most) adds one to the streak; celebrate a milestone.
    if (outcome === "match" && run.session.roundDone && run.session.scoring()) {
      run.session.lastEarned = run.session.mode === "learn"
        ? Points.forMatchRound(run.session.words.map((w) => w.id), run.session.streak, run.session.clean()) : 0;
      run.earned = (run.earned || 0) + run.session.lastEarned;
      run.session.points = run.earned || 0;
      Celebrate.check(run.session.streak);
    }
    if (run.session.roundDone && run.lesson) run.session.words.forEach((w) => run.covered.add(w.id));
    if (run.session.roundDone) run.phase = "done";
    drawRun(run.phase === "question");
  }
});

// On a keyboard, 1, 2, 3 or 4 picks that option.
document.addEventListener("keydown", (event) => {
  if (!run || run.phase !== "question" || run.kind !== "choose") return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  // Only the single keys 1 to 4 (an empty key would match position 0), and only if there are options.
  const options = run.session && Array.isArray(run.session.options) ? run.session.options : [];
  const index = event.key && event.key.length === 1 ? "1234".indexOf(event.key) : -1;
  if (index < 0 || !options[index]) return;
  chooseOption(options[index].id);
});

window.addEventListener("hashchange", route);

// Installable app: the service worker (sw.js) keeps copies so the app opens offline.
// Skipped on localhost so local testing always shows the latest files (add ?sw=1 to test it locally).
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.search.includes("sw=1"))) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* the site works without it */ });
  });
}

Data.load().then(() => { route(); }).catch((err) => {
  app.innerHTML = `<main class="wrap"><div class="card"><h2>Sorry, something went wrong</h2><p>${esc(err.message)}</p></div></main>`;
});
