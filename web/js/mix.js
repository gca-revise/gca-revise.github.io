// Mixed short lessons (on for everyone; ?mix=off is the escape; see plan-mixed-lessons.md).
// A set becomes several short lessons that mix question types and get harder (Mixer plans them).
// Each question is played with the existing screens: this file swaps in the right kind of session
// for each question, carries the streak and points along, and draws the lesson list and end screens.
// Progress is still the same "learned" ids and match flags, so old progress counts. Each lesson also
// saves a flag lm1, lm2, ... (like the Match it flags) so the set page can tick it off.
const Mix = {
  MIN_LESSON: 8,   // a planned lesson asks at least this many questions (topped up with revision)
  // On for everyone since 11 Dec 2026. ?mix=off in the address turns it off on one device (remembered); ?mix=on turns it back on.
  enabled() {
    return typeof Look !== "undefined" && Look.remember("mix", "gca-mix") !== "off";
  },

  // The parts and plan of a set, worked out once.
  cache: {},
  info(set) {
    if (!this.cache[set.id]) {
      const parts = Data.lessonSteps(set);
      this.cache[set.id] = { parts, plan: Mixer.plan(parts, set.kind === "core" ? { target: 7.5, ramp: 0.85, cap: { type: 4, finish: 3, default: 3 }, perQuote: 2 } : {}) };
    }
    return this.cache[set.id];
  },

  flags(set) {
    return Store.lessonFlags()[set.id] || {};
  },

  // A set finished before new questions were added stays finished (its completion bonus has been paid).
  settled(set) {
    return Points.read().sets.includes(set.id) && Screens.setStatus(set).complete;
  },

  // What comes next in a set: {type: "lesson", n} | {type: "model"} | {type: "plan"} | {type: "complete"}.
  // Lessons after the planned ones (n above the count) are catch-up lessons on what is not yet learned.
  nextTarget(set) {
    const { plan } = this.info(set);
    const flags = this.flags(set);
    if (this.settled(set)) return { type: "complete" };
    for (const l of plan.lessons) if (!flags["lm" + l.n]) return { type: "lesson", n: l.n };
    const pending = Screens.setStatus(set).steps.filter((x) => !x.done);
    if (pending.some((x) => !["model", "build", "plan"].includes(x.id))) return { type: "lesson", n: plan.lessons.length + 1 };
    if (pending.length) return { type: pending[0].id };
    return { type: "complete" };
  },

  href(set, target) {
    const base = `#/text/${set.text}/set/${set.id}`;
    if (target.type === "lesson") return `${base}/lesson/${target.n}`;
    if (target.type === "model") return `${base}/model/go`;
    if (target.type === "build") return `${base}/build/go`;
    if (target.type === "plan") return `${base}/plan/go`;
    return base;
  },

  // The questions to ask in lesson n now: anything already learned (from earlier work) is left out.
  questionsFor(set, n) {
    const { parts, plan } = this.info(set);
    const retired = Store.retiredIds();
    const flags = this.flags(set);
    const L = plan.lessons.length;
    let questions;
    if (n <= L) {
      questions = plan.lessons[n - 1].questions;
    } else {
      const done = { match: !!flags.match || !plan.pools.match, qmatch: !!flags.qmatch || !plan.pools.qmatch };
      questions = Mixer.catchUp(parts, (id) => retired.has(id), done);
    }
    const isNew = (q) => (q.kind === "single" ? !retired.has(q.item.id) : !flags[q.step]);
    let playable = questions.filter(isNew);
    // A planned lesson never shrinks to a couple of questions: if earlier practice already covered most of
    // it, the questions it would have asked are put back as revision (in their planned order) up to MIN_LESSON.
    let toppedUp = false;
    if (n <= L && playable.length < Mix.MIN_LESSON) {
      const keep = new Set(playable);
      for (const q of questions) {
        if (keep.size >= Math.min(Mix.MIN_LESSON, questions.length)) break;
        keep.add(q);
      }
      playable = questions.filter((q) => keep.has(q));
      toppedUp = true;
    }
    // After the first lesson, start with one or two things already learned in this set: a quick win.
    if (n > 1 && n <= L && !toppedUp && playable.length >= 5) {
      const known = Mixer.units(parts).filter((u) => u.step === "choose" && retired.has(u.item.id));
      for (const u of Engine.shuffle(known).slice(0, 2)) {
        playable.unshift({ id: "warm:" + u.item.id, kind: "single", step: "choose", item: u.item, entities: [u.entity], warm: true });
      }
    }
    return playable;
  },

  // Options for the technique and meaning questions of a core set (null for the other kinds).
  extraOptions(q) {
    if (q.step === "tech") return QuoteTools.techOptionsFor(Data.techniques);
    if (q.step === "meaning") {
      const set = Data.setById(run.mix.setId);
      const pool = this.info(set).parts.find((x) => x.key === "meaning").items;
      return QuoteTools.meaningOptionsFor(pool);
    }
    return null;
  },

  // Start lesson n of a set.
  start(textId, setId, n) {
    const set = Data.setById(setId);
    if (!set || set.text !== textId || !(n >= 1)) {
      location.hash = `#/text/${textId}`;
      return;
    }
    const L = this.info(set).plan.lessons.length;
    const queue = this.questionsFor(set, n);
    if (!queue.length) {
      // Nothing to ask (all of it was already learned): tick it off and move on.
      if (n <= L) {
        Store.setLessonFlag(set.id, "lm" + n);
        this.updateMatchFlags(set);
        location.hash = this.href(set, this.nextTarget(set));
        return;
      }
    }
    const lesson = { setId, key: "mix", flag: null, section: 0, sections: 1, revise: false, name: "Lesson " + n, next: null, nextName: "", nextSame: false };
    run = {
      textId, kind: "choose", session: null, phase: "question", last: null, sentence: "", lesson, earned: 0,
      mix: { n, L, setId, queue: queue.slice(), planned: queue.length, shownPct: 0, index: 0, streak: 0, bestStreak: 0, right: 0, wrong: 0, rounds: 0, missed: [], retried: new Set(), done: false },
    };
    if (!queue.length) {
      this.finish();
      return;
    }
    this.show();
  },

  // "Question 3 of 6", then "Second try 1 of 2" for the questions that were missed.
  countCard(m) {
    const again = m.queue.length - m.planned;
    if (m.index >= m.planned && again > 0) return { label: "Second try", count: `${Math.min(m.index - m.planned + 1, again)} of ${again}` };
    return { label: `Question${again > 0 ? ` · ${again} to try again` : ""}`, count: `${Math.min(m.index + 1, m.planned)} of ${m.planned}` };
  },

  // Put the current question on the screen.
  show() {
    const m = run.mix;
    const q = m.queue[m.index];
    if (!q) {
      this.finish();
      return;
    }
    run.tiles = null;
    run.last = null;
    run.sentence = "";
    run.phase = "question";
    if (q.kind === "round") {
      const game = new MatchGame({ items: q.items, mode: "learn", retiredIds: Store.retiredIds(), size: q.items.length, distinct: q.step === "qmatch" });
      game.qmatch = q.step === "qmatch";
      game.qmeaning = game.qmatch && q.items.every((i) => i.kind === "meaning");
      game.streak = m.streak;
      game.bestStreak = m.bestStreak;
      game.newRound();
      Object.assign(run, { kind: "match", session: game, subject: undefined, game: undefined, level: "know", covered: new Set(), wrongIds: new Set() });
    } else if (q.item.round) {
      // What happens, context, analysis or message: played by rounds.js, scored like the other questions.
      const s = { mode: "learn", items: [q.item], current: q.item, right: 0, wrong: 0, points: 0, streak: m.streak, bestStreak: m.bestStreak, missed: {} };
      if (q.retry) s.missed[q.item.id] = 1;
      Rounds.startOne(q.item.round, q.retry);
      Object.assign(run, { kind: "round", session: s, subject: undefined, game: undefined, level: "know" });
    } else {
      const typed = !["choose", "tech", "meaning"].includes(q.step);
      const session = new Session({
        items: [q.item], mode: "learn", kind: typed ? "type" : "choose",
        retiredIds: Store.retiredIds(), missedIds: Store.missedIds(), choiceCounts: Store.choiceCounts(),
        optionsFor: q.step === "choose" ? Data.lessonChooseOptions(run.textId) : this.extraOptions(q),
        onePass: true, toLearn: 1,
      });
      session.streak = m.streak;
      session.bestStreak = m.bestStreak;
      if (q.retry) session.missed[q.item.id] = 1;   // asked again after a miss: no point for it
      session.next();
      const isQuote = !!q.item.quote;
      Object.assign(run, {
        kind: typed ? "type" : "choose", session, level: "know",
        subject: q.step === "choose" ? (isQuote ? "quote" : undefined) : (q.step === "typeword" ? undefined : "quote"),
        game: q.step === "tech" ? "mtech" : q.step === "meaning" ? "mmean" : q.step === "choose" ? (isQuote ? (q.item.variant === "who" ? "who" : "gap") : undefined) : q.step === "type" ? "mgap" : q.step === "finish" ? "mfinish" : undefined,
      });
    }
    run.session.points = run.earned;   // the points so far in the lesson, not 0 for each new question
    drawRun();
  },

  // The student pressed Continue after a question: take in what happened, then show the next one.
  next() {
    const m = run.mix;
    const q = m.queue[m.index];
    const s = run.session;
    if (q && s) {
      m.streak = s.streak;
      m.bestStreak = Math.max(m.bestStreak, s.bestStreak || 0, s.streak);
      if (q.kind === "round") {
        m.rounds += 1;
        m.right += s.perfectRounds;
        m.wrong += s.scoring() ? 0 : 1;
        if (run.wrongIds) for (const id of run.wrongIds) m.missed.push(id);
      } else {
        m.right += s.right;
        m.wrong += s.wrong;
        const wrongIds = Object.keys(s.missed);
        for (const id of wrongIds) if (!q.retry) m.missed.push(id);
        // A miss comes round once more at the end of the lesson.
        if (s.wrong > 0 && !q.retry && !m.retried.has(q.item.id)) {
          m.retried.add(q.item.id);
          m.queue.push({ ...q, id: "retry:" + q.item.id, retry: true, warm: false });
        }
      }
    }
    m.index += 1;
    this.show();
  },

  // Flags for matching: once every pair of a matching step has been in a finished lesson, the step is done.
  updateMatchFlags(set) {
    const { plan } = this.info(set);
    const flags = this.flags(set);
    for (const step of ["match", "qmatch"]) {
      if (!plan.pools[step] || flags[step]) continue;
      const need = new Set(plan.pools[step].map((i) => i.id));
      for (const l of plan.lessons) {
        if (!flags["lm" + l.n]) continue;
        for (const q of l.questions) {
          if (q.kind === "round" && q.step === step) q.items.forEach((i) => { if (!q.pad.includes(i.id)) need.delete(i.id); });
        }
      }
      if (!need.size) Store.setLessonFlag(set.id, step);
    }
  },

  // The lesson has run out of questions: save it, work out what comes next, show the end screen.
  finish() {
    const m = run.mix;
    const set = Data.setById(m.setId);
    m.done = true;
    run.phase = "mixDone";
    // 
    // A surprise: about 1 in 4 first-time lessons earns a chest (a finished set always does, below).
    if (m.n <= m.L && !this.flags(set)["lm" + m.n] && m.queue.length && Math.random() < Chest.LESSON_CHANCE) Chest.add(1);
    if (m.n <= m.L) Store.setLessonFlag(set.id, "lm" + m.n);
    // A catch-up lesson plays every matching round that was still open, so those steps are now done.
    if (m.n > m.L) for (const q of m.queue) if (q.kind === "round") Store.setLessonFlag(set.id, q.step);
    this.updateMatchFlags(set);
    m.target = this.nextTarget(set);
    m.bonus = 0;
    if (m.target.type === "complete") {
      m.bonus = Points.setBonus(set.id);
      if (Data.modelForSet(set.id)) m.bonus += Points.modelBonus(set.id);
      if (m.bonus) Chest.add(1);   // finishing a whole set earns an extra chest
    }
    drawRun();
  },

  // ---- Screens ----

  // How many of a set's activities are done: its lessons, then Build it, the paragraph and the essay plan.
  doneCount(set) {
    const { plan, parts } = this.info(set);
    const flags = this.flags(set);
    const extra = ["build", "model", "plan"].filter((key) => parts.some((p) => p.key === key));
    const total = plan.lessons.length + extra.length;
    if (this.settled(set)) return { done: total, total };
    return {
      done: plan.lessons.filter((l) => flags["lm" + l.n]).length + extra.filter((key) => flags[key]).length,
      total,
    };
  },

  // The card on the set page: the lessons, the next one to do, and the model paragraph.
  lessonCard(set) {
    const { plan, parts } = this.info(set);
    const flags = this.flags(set);
    const status = Screens.setStatus(set);
    const target = this.nextTarget(set);
    const settled = this.settled(set);
    const rows = plan.lessons.map((l) => {
      const done = settled || !!flags["lm" + l.n];
      const isNext = target.type === "lesson" && target.n === l.n;
      const shown = this.questionsFor(set, l.n);   // what will really be asked (not the planned count)
      return `
      <li class="step-row${done ? " is-done" : ""}${isNext ? " is-next" : ""}">
        <a class="step-link" href="#/text/${set.text}/set/${set.id}/lesson/${l.n}">
          <span class="step-num">${done ? checkIconSmall : l.n}</span>
          <span class="step-body">
            <span class="step-name">Lesson ${l.n}</span>
            <span class="step-help">${esc(Mixer.describe(shown))}</span>
          </span>
          <span class="step-count">${done ? "Done" : `${shown.length} questions`}</span>
        </a>
      </li>`;
    });
    const build = parts.find((p) => p.key === "build");
    const model = parts.find((p) => p.key === "model");
    const essay = parts.find((p) => p.key === "plan");
    const core = set.kind === "core";
    let num = plan.lessons.length;
    for (const [part, key, name] of [[build, "build", "Build it"], [model, "model", core ? "Complete it" : "Complete the paragraph"], [essay, "plan", "Plan an essay"]]) {
      if (!part) continue;
      num += 1;
      const done = settled || !!flags[key];
      rows.push(`
      <li class="step-row${done ? " is-done" : ""}${target.type === key ? " is-next" : ""}">
        <a class="step-link" href="#/text/${set.text}/set/${set.id}/${key}/go">
          <span class="step-num">${done ? checkIconSmall : num}</span>
          <span class="step-body"><span class="step-name">${name}${key === "plan" ? Planner.BETA : ""}</span><span class="step-help">${esc(STEP_HELP[key])}</span></span>
          <span class="step-count">${done ? "Done" : "To do"}</span>
        </a>
      </li>`);
    }
    const lessonsDone = plan.lessons.filter((l) => flags["lm" + l.n]).length;
    const catchUp = target.type === "lesson" && target.n > plan.lessons.length;
    const label = target.type === "lesson"
      ? (catchUp ? "Practise what is left" : `${lessonsDone === 0 ? "Start" : "Continue"}: lesson ${target.n}`)
      : target.type === "build" ? "Next: build the analysis" : target.type === "model" ? (core ? "Next: complete it" : "Next: complete the paragraph") : target.type === "plan" ? "Next: plan an essay" : "";
    const first = status.steps[0] ? status.steps[0].parts[0] : "choose";
    const action = target.type === "complete"
      ? `<a class="pill primary big" href="#/text/${set.text}/set/${set.id}/${first}/revise">Revise this set again</a>
         <p class="set-note">One quick pass through each step. Your progress is not changed.</p>`
      : `<a class="pill primary big" href="${this.href(set, target)}">${esc(label)}</a>`;
    const { done: doneCount, total } = this.doneCount(set);
    return `<section class="card">
          <div class="card-top"><h2>Your lessons</h2><span class="count">${doneCount} of ${total} done</span></div>
          <ol class="steps">${rows.join("")}</ol>
          <p class="set-note">Each lesson mixes different kinds of question, and gets a little harder. You can open any lesson.${catchUp ? " Some answers still need another go, so there is one more practice lesson." : ""}</p>
          ${action}
        </section>`;
  },

  // The end of a lesson (or of the set).
  doneScreen(run) {
    const m = run.mix;
    const set = Data.setById(m.setId);
    const complete = m.target.type === "complete";
    const nextHref = this.href(set, m.target);
    const played = m.queue.length > 0;
    const points = (run.earned || 0) + m.bonus;
    if (!run.celebrated) {
      run.celebrated = true;
      if (complete) Celebrate.display(m.bonus ? `Set complete! <span class="celebrate-num">+${m.bonus} points</span>` : "Set complete!", 50);
      else if (played) Celebrate.display(`Lesson ${m.n} done!`, 20, true);
    }
    // Signed-in students in a class: the class leaderboard, with their row moving up.
    const showBoard = typeof Classes !== "undefined" && Classes.signedIn();
    if (showBoard && !run.boardShown) {
      run.boardShown = true;
      setTimeout(() => Classes.showMove(points).then(() => setTimeout(() => {
        const slot = document.querySelector("[data-board-move]");
        if (slot) run.boardHtml = slot.innerHTML;
      }, 2500)), 0);
    }
    const items = m.queue.flatMap((q) => (q.kind === "round" ? q.items : [q.item]));
    const missed = Screens.missedBox(m.missed, items);
    const tile = (num, label, colour, tappable) =>
      tappable && missed.count
        ? `<button type="button" class="tile tile-tap" data-toggle-wrong aria-label="${num} to look at again: show the list"><div class="tile-num" style="color:${colour}">${num}</div><div class="tile-label">${label} <span class="tile-more">tap to see</span></div></button>`
        : `<div class="tile"><div class="tile-num"${colour ? ` style="color:${colour}"` : ""}>${num}</div><div class="tile-label">${label}</div></div>`;
    const tiles = played
      ? `${tile(points, "Points")}${tile(m.bestStreak, "Best streak")}${tile(m.right, "Right", "#17724B")}${tile(missed.count, "To look at again", "#B42A47", true)}` : "";
    const heading = complete ? "Set complete!" : played ? `Lesson ${m.n} done!` : "Nothing left to ask";
    let message;
    if (complete) message = `You've finished every lesson of ${esc(set.name)}. Well done.${m.bonus ? ` Bonus: +${m.bonus} points for completing the set!` : ""}`;
    else if (m.target.type === "build") message = `Lessons finished. Next up: build the analysis of each core quote.`;
    else if (m.target.type === "plan") message = `Lessons finished. Next up: plan an essay with these quotes.`;
    else if (m.target.type === "model") message = `Lessons finished. Next up: complete the model paragraph.`;
    else if (m.target.type === "lesson" && m.target.n > m.L) message = `Some answers still need another go. One more practice lesson will sort them.`;
    else {
      const after = this.info(set).parts.filter((p) => ["build", "model", "plan"].includes(p.key)).length;
      message = `Next up: lesson ${m.target.n} of ${m.L}${after ? `, then ${after === 1 ? "one more activity" : `${after} more activities`}` : ""}.`;
    }
    const nextLabel = m.target.type === "build" ? "Next: build the analysis"
      : m.target.type === "model" ? "Next: complete the paragraph"
      : m.target.type === "plan" ? "Next: plan an essay"
      : m.target.type === "lesson" ? (m.target.n > m.L ? "Practise what is left" : `Next: lesson ${m.target.n}`) : "";
    const base = `#/text/${run.textId}/set/${m.setId}`;
    const buttons = complete
      ? `${Screens.nextSetLink(set)}
         <a class="${Screens.nextSet(set) ? "done-outline" : "done-main-btn"}" href="${base}/choose/revise">Revise this set again</a>
         <a class="done-outline" href="#/text/${run.textId}">Back to ${esc(Data.text(run.textId).name)}</a>
         <a class="done-plain" href="${base}">See the set</a>`
      : `<a class="done-main-btn" href="${nextHref}">${esc(nextLabel)}</a>
         <a class="done-outline" href="${base}">Back to the set</a>
         <a class="done-plain" href="#/text/${run.textId}">Back to ${esc(Data.text(run.textId).name)}</a>`;
    return `
      <div class="run done mix-done">
        <main class="done-main">
          <div class="done-head">
            <a href="#/" aria-label="GCA Revise home"><img src="img/crest.png" alt="School crest" class="done-crest"></a>
            <div>
              <h1>${heading}</h1>
              <p>${message}</p>
            </div>
          </div>
          ${tiles ? `<div class="done-grid"><div class="tiles">${tiles}</div></div>` : ""}
          ${missed.count ? `<button type="button" class="wrong-toggle" data-toggle-wrong>See what to look at again (${missed.count})</button>${missed.html}` : ""}
          ${Rubies.newsBox()}
          ${Chest.cardHtml()}
          <p class="points-line">Points this week: <b>${Points.weekly()}</b> · Lifetime: <b>${Points.lifetime()}</b></p>
          ${showBoard ? `<div data-board-move>${run.boardHtml || ""}</div>` : ""}
          <div class="done-btns">${buttons}</div>
        </main>
      </div>`;
  },
};

// Draw the end screen for a mixed lesson, and the lesson list on the set page when mixing is on.
(function () {
  const otherRun = Screens.run;
  Screens.run = (r) => {
    if (!r.mix) return otherRun(r);
    if (r.mix.done) return Mix.doneScreen(r);
    let html = otherRun(r);
    // The side card says which question of the lesson this is (not "learned x of 1").
    // The total stays the same all lesson: questions asked again after a miss are counted separately.
    const side = Mix.countCard(r.mix);
    html = html.replace(/<div class="side-label">Learned<\/div><div class="side-big">[^<]*<\/div>/g, () => `<div class="side-label">${side.label}</div><div class="side-big">${side.count}</div>`);
    // The multiple-choice card ("This quote: get it right to learn it", which the question already says)
    // and the matching round show the same count.
    html = html.replace(/<div class="side-label">This (?:word|quote|poem)<\/div>\s*<div class="side-need">[\s\S]*?<\/div>/, () => `<div class="side-label">${side.label}</div><div class="side-big">${side.count}</div>`);
    if (r.kind === "match") html = html.replace(/<div class="side-two">/, (m) => `<div class="side-card"><div class="side-label">${side.label}</div><div class="side-big">${side.count}</div></div>${m}`);
    // A running chest boost: show it.
    const pill = Chest.boostPill();
    // The bar at the top shows how far through the lesson you are (it fills as each question is answered).
    const total = r.mix.queue.length;
    const answered = Math.min(total, r.mix.index + (r.phase === "question" ? 0 : 1));
    // It never slides back when a missed question is added to the end.
    const percent = r.mix.shownPct = Math.max(r.mix.shownPct || 0, total ? Math.round((answered / total) * 100) : 0);
    html = html.replace(/<div class="nl-track" role="img" aria-label="[^"]*"><div class="nl-fill" style="width:[^"]*">/,
      () => `<div class="nl-track" role="img" aria-label="${answered} of ${total} questions"><div class="nl-fill" style="width:${percent}%">`);
    if (pill) html = html.replace("<main", () => pill + "<main");
    // Button wording: "Continue" after every question (right or wrong), and "Finish lesson" on the real
    // last one. (The question screens say "See results" whenever their one-question session is over,
    // which is every time here, so it is rewritten.) A missed question comes round again, so a missed
    // last question is not the last.
    if (r.phase !== "question") {
      const q = r.mix.queue[r.mix.index];
      const missed = r.kind !== "match" && r.last && r.last.correct === false;
      const comesAgain = !!(q && q.item && missed && !q.retry && !r.mix.retried.has(q.item.id));
      const lastOne = r.mix.index >= r.mix.queue.length - 1 && !comesAgain;
      html = html
        .replace(/SEE RESULTS|GOT IT/g, lastOne ? "FINISH LESSON" : "CONTINUE")
        .replace(/See your results|Next word|Next quote/g, lastOne ? "Finish lesson" : "Continue");
      if (lastOne && r.kind === "match") html = html.replace(/(<button[^>]*data-action="round"[^>]*>)Continue</, "$1Finish lesson<");
    }
    // "I don't know" (counts as wrong, then shows the answer) under any single question.
    if (r.phase === "question" && (r.kind === "choose" || r.kind === "type")) {
      html = html.replace("</main>", () => `</main><div class="idk-row"><button type="button" class="idk-btn" data-action="idk">I don’t know</button></div>`);
    }
    return html;
  };
  const otherOverview = Screens.setOverview;
  Screens.setOverview = (setId) => {
    const html = otherOverview(setId);
    const set = Data.setById(setId);
    if (!Mix.enabled() && !(set && set.kind === "core")) return html;
    return html.replace(/<section class="card">\s*<div class="card-top"><h2>Your lesson<\/h2>[\s\S]*?<\/section>/, () => Mix.lessonCard(set));
  };
})();
