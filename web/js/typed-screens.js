// Screens for the typed-answer game: question, right, wrong, and Set complete.
// `run` is the current game: {textId, session, phase, last, sentence}.
// phase is "question", "right", "wrong" or "complete".

const checkIcon = `<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const crossIcon = `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const checkIconSmall = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const crossIconSmall = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const flameIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="#B8790A" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/></svg>`;

const nlCloseIcon = `<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
const nlFireIcon = `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-4-1-6 1-9.5z" fill="#F97316" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`;

Object.assign(Screens, {
  // Where the back arrow and "Stop for now" go.
  backHref(run) {
    if (run.review) return "#/";
    if (run.lesson) return `#/text/${run.textId}/set/${run.lesson.setId}`;
    return run.textId === "techniques" ? "#/techniques" : `#/text/${run.textId}`;
  },

  // The name shown on the question and header: the text, or the technique set.
  contextName(run) {
    if (run.textId !== "techniques") return Data.text(run.textId).name;
    const set = Data.techniqueSet(run.setId);
    return set.id === "all" ? "Techniques" : set.name;
  },

  // The same name under a question, unless it has the answer in it (the word Power, in Power and Conflict).
  questionContext(run, word) {
    const name = Screens.contextName(run);
    const has = QuoteTools.tokens(name).some((t) => Engine.isCorrect(t.text, word.word));
    return has && run.textId !== "techniques" ? "Poetry anthology" : name;
  },

  // The sentence box after an answer: an "In context" sentence for words, or the example and
  // effect for techniques.
  sentenceBox(run, word, sentenceHtml) {
    const isTechnique = run.textId === "techniques";
    const label = isTechnique ? "Example" : "In context";
    const main = run.sentence
      ? `<p class="fb-sentence"><span class="fb-sentence-label">${label}</span><span class="fb-sentence-body">${sentenceHtml}</span></p>`
      : "";
    const effect = isTechnique && word.effect
      ? `<p class="fb-sentence"><span class="fb-sentence-label">Effect</span><span class="fb-sentence-body">${esc(word.effect)}</span></p>`
      : "";
    return main + effect;
  },

  // The definition as a question. Key vocab definitions are written so they do not contain the
  // answer, so they are shown as they are. Technique definitions still have any form of the
  // technique's name blanked out.
  shownDefinition(run, w) {
    return run.textId === "techniques" ? Engine.blankWord(w.definition, w.word) : w.definition;
  },

  // The points really won by the last answer: " +1 pt", " +2 pts" with a chest boost, or "" for none
  // (a word scores once a week, and a second go after a miss never scores).
  gainText(run) {
    const n = run.lastGain === undefined ? 1 : run.lastGain;
    return n > 0 ? ` +${n} ${n === 1 ? "pt" : "pts"}` : "";
  },

  // Why a right answer won nothing, so the missing point is never a mystery.
  noPointNote(run) {
    const s = run.session;
    if (run.lastGain !== 0 || !run.last || !run.last.correct || !Points.counts(s.mode)) return "";
    return s.missed[s.current.id] ? " No point for a second try." : " No new point: it has already scored this week.";
  },

  // The line after a right answer that teaches an item. In a mixed lesson the same quote or word comes
  // back later in a harder kind of question, so it must not promise that it is gone.
  learnedNote(run, thing, state = "learned") {
    return run.mix
      ? `This ${thing} is learned. It may come back in a different kind of question.`
      : `This ${thing} is ${state}. You won't see it again in this set.`;
  },

  // After a wrong answer: "I don't know" was not a guess, so it is not told "Not quite".
  wrongHeadline(run, answer) {
    const r = run.last || {};
    const skipped = r.chosenId === "__idk__" || (r.chosenId === undefined && !r.typed);
    return skipped ? `It's ${answer}` : `Not quite. It's ${answer}`;
  },

  // "word" for key vocab, "technique" on the Techniques screens.
  noun(run) {
    return run.textId === "techniques" ? "technique" : "word";
  },

  // Slide-up feedback tray used in the new look (?new=on).
  nlTray({ right, headline, body, btnLabel, backHref }) {
    return `
      <div class="nl-tray ${right ? "is-right" : "is-wrong"}">
        <div class="nl-tray-inner">
          <div class="nl-tray-head" id="fb-result">${esc(headline)}</div>
          ${body ? `<div class="nl-tray-body">${body}</div>` : ""}
          <button type="button" class="nl-tray-btn" data-action="next" aria-describedby="fb-result">${esc(btnLabel)}</button>
          <div class="nl-tray-links">
            ${backHref ? `<a class="nl-tray-stop" href="${backHref}">Stop for now</a>` : ""}
            ${typeof Report !== "undefined" ? Report.link() : ""}
          </div>
        </div>
      </div>`;
  },

  // Top strip with the title and how many words are learned.
  runBar(run, withBack) {
    const t = Data.text(run.textId);
    const s = run.session;
    // A mixed lesson counts the questions answered so far, out of this lesson's questions.
    const total = run.mix ? run.mix.queue.length : s.items.length;
    const learned = run.mix ? run.mix.index : s.learnedCount();
    const pct = total ? Math.round((learned / total) * 100) : 0;
    const lessonTitle = run.mix ? `${Data.setById(run.lesson.setId).name} · Lesson ${run.mix.n}${run.mix.n <= run.mix.L ? " of " + run.mix.L : ""}`
      : run.lesson
      ? `${Data.setById(run.lesson.setId).name} · Step ${run.lesson.section + 1} of ${run.lesson.sections}: ${run.lesson.name}${run.lesson.revise ? " (revising)" : ""}`
      : null;
    const reviewTitle = run.review ? `Due today · Question ${Math.min(s.asked.size, total)} of ${total}` : null;
    const title = reviewTitle || lessonTitle || `${run.textId === "techniques" ? `Techniques${Data.techniqueSet(run.setId).id === "all" ? "" : " · " + Data.techniqueSet(run.setId).name}` : `${t.name} · ${run.subject === "quote" ? (run.level === "master" ? "Quotes · Master it" : "Quotes") : "Key vocab"}`}${s.mode === "free" ? " (revise everything)" : ""}`;
    // Revising (nothing is saved): no progress bar, just how it is going this visit.
    const revising = s.mode === "free";
    if (typeof Look !== "undefined" && Look.isNew) {
      const streak = typeof s.streak === "number" ? s.streak : 0;
      const close = withBack
        ? `<a class="nl-close" href="${Screens.backHref(run)}" aria-label="Back to ${esc(t.name)}">${nlCloseIcon}</a>`
        : "";
      const middle = revising && !run.review
        ? `<div class="nl-revising">Revising everything</div>`
        : `<div class="nl-track" role="img" aria-label="${learned} of ${total} ${run.review ? "answered" : "learned"}"><div class="nl-fill" style="width:${pct}%"></div></div>`;
      const fire = `<div class="nl-fire" aria-label="Streak: ${streak}">${nlFireIcon}<span>${streak}</span></div>`;
      const onFire = streak >= 3 ? `<div class="nl-onfire">ON FIRE · ${streak} IN A ROW</div>` : "";
      return `<div class="nl-bar"><div class="nl-bar-inner">${close}${middle}${fire}</div>${onFire}</div>`;
    }
    const counts = run.review
      ? `<span class="run-count-main">${s.right} <span class="run-count-label">right</span></span><span class="run-count-sub">${s.wrong} wrong</span>`
      : typeof s.right === "number"
      ? (revising
        ? `<span class="run-count-main">${s.right} <span class="run-count-label">right</span></span><span class="run-count-sub">${s.wrong} wrong</span>`
        : `<span class="run-count-main">${learned}/${total} <span class="run-count-label">learned</span></span><span class="run-count-sub">${s.right} right so far</span>`)
      : (revising
        ? `<span class="run-count-main"><span class="run-count-label">Revising</span></span>`
        : `<span class="run-count-main">${learned}/${total} <span class="run-count-label">learned</span></span>`);
    const track = revising && !run.review
      ? ""
      : `<div class="run-track" role="img" aria-label="${learned} of ${total} ${run.review ? "answered" : "learned"}"><span style="width:${pct}%"></span></div>`;
    const back = withBack
      ? `<a class="back-sq" href="${Screens.backHref(run)}" aria-label="Back to ${esc(t.name)}">${backIcon}</a>`
      : "";
    return `
      <div class="run-bar"><div class="run-bar-inner">
        ${back}
        <div class="run-title">
          <div class="run-name">${esc(title)}</div>
          ${track}
        </div>
        <div class="run-count">${counts}</div>
      </div></div>`;
  },

  question(run) {
    const s = run.session;
    const t = Data.text(run.textId);
    const look = TEXT_LOOK[run.textId];
    const w = s.current;
    const total = s.items.length;
    return `
      <div class="run q" data-text="${esc(run.textId)}" style="--accent:${look.colour};--tint:${look.tint}">
        ${Screens.runBar(run, true)}
        <main class="run-main">
          <div class="run-left">
            <div class="chips chips-phone">
              <span class="chip">${flameIcon}Streak ${s.streak}</span>
              <span class="chip">Points ${s.points}</span>
            </div>
            <section class="q-card">
              <div class="q-label">Which ${Screens.noun(run)}${/\s/.test(w.word) && run.textId !== "techniques" ? " or phrase" : ""} means</div>
              <div class="q-text">${esc(Screens.shownDefinition(run, w))}</div>
              <div class="pill-row"><div class="text-pill"><span class="dot"></span>${esc(Screens.questionContext(run, w))}</div>${Screens.tagPill(w, run.textId)}</div>
            </section>
            <form id="answer-form" class="answer" autocomplete="off">
              <label for="answer">Type the ${Screens.noun(run)}</label>
              <div class="answer-row">
                <input id="answer" name="answer" type="text" placeholder="Your answer"
                  autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go">
                <button type="submit" class="check-btn">Check</button>
              </div>
              <p class="hint">Capital letters don't matter. Spelling does.</p>
            </form>
          </div>
          <aside class="run-side">
            <div class="side-card"><div class="side-label">${run.review ? "Answered" : "Learned"}</div><div class="side-big">${s.learnedCount()} of ${total}</div></div>
            <div class="side-two">
              <div class="side-card"><div class="side-label">Streak</div><div class="side-num">${s.streak}</div></div>
              <div class="side-card"><div class="side-label">Points</div><div class="side-num">${s.points}</div></div>
            </div>
          </aside>
        </main>
      </div>`;
  },

  feedback(run) {
    const s = run.session;
    const r = run.last;
    const w = s.current;
    const right = r.correct;
    const finished = s.isComplete();
    const near = !right && r.near;
    // The key word is shown in bold, in whatever form the sentence uses it.
    const sentenceHtml = run.sentence
      ? Engine.markWord(run.sentence, w.word)
          .map((p) => (p.bold ? `<strong>${esc(p.text)}</strong>` : esc(p.text)))
          .join("")
      : "";
    const sentence = Screens.sentenceBox(run, w, sentenceHtml);
    const chips = right
      ? `<div class="chips">${Screens.gainText(run) ? `<span class="chip">${Screens.gainText(run)}</span>` : ""}<span class="chip">Streak ${s.streak}</span></div>`
      : "";
    let note;
    if (run.review) {
      note = Screens.reviewNote(right, run);
    } else if (right) {
      note = s.mode === "learn"
        ? Screens.learnedNote(run, "word")
        : "Nice one. Revise everything keeps going until you stop.";
    } else if (near) {
      note = s.mode === "learn"
        ? "So close. No points this time, and this word will come back later."
        : "So close. No points this time.";
    } else {
      note = s.mode === "learn"
        ? "This word will come back later. No points this time."
        : "No points this time.";
    }
    if (typeof Look !== "undefined" && Look.isNew) {
      const headline = right ? `Spot on!${Screens.gainText(run)}` : near ? `Almost! It's ${w.word}` : Screens.wrongHeadline(run, w.word);
      const bodyParts = [];
      if (sentenceHtml) bodyParts.push(`<p class="nl-tray-ctx">${sentenceHtml}</p>`);
      if (run.textId === "techniques" && w.effect) bodyParts.push(`<p class="nl-tray-ctx">${esc(w.effect)}</p>`);
      bodyParts.push(`<p class="nl-tray-note">${note}${Screens.noPointNote(run)}</p>`);
      return `
        <div class="run ${right ? "right" : near ? "near" : "wrong"} nl-has-tray" data-text="${esc(run.textId)}">
          ${Screens.runBar(run, true)}
          <main class="run-main">
            <div class="run-left">
              <section class="q-card">
                <div class="q-label">Which ${Screens.noun(run)}${/\s/.test(w.word) && run.textId !== "techniques" ? " or phrase" : ""} means</div>
                <div class="q-text">${esc(Screens.shownDefinition(run, w))}</div>
                <div class="pill-row"><div class="text-pill"><span class="dot"></span>${esc(Screens.questionContext(run, w))}</div>${Screens.tagPill(w, run.textId)}</div>
              </section>
              <div class="nl-typed-pill ${right ? "is-right" : "is-wrong"}">
                ${right ? esc(w.word) : `You wrote: ${esc(r.typed || "—")}`}
              </div>
            </div>
            <aside class="run-side">
              <div class="side-card"><div class="side-label">${run.review ? "Answered" : "Learned"}</div><div class="side-big">${s.learnedCount()} of ${s.items.length}</div></div>
              <div class="side-two">
                <div class="side-card"><div class="side-label">Streak</div><div class="side-num">${s.streak}</div></div>
                <div class="side-card"><div class="side-label">Points</div><div class="side-num">${s.points}</div></div>
              </div>
            </aside>
          </main>
          ${Screens.nlTray({
            right,
            headline,
            body: bodyParts.join(""),
            btnLabel: finished ? "SEE RESULTS" : (right ? "CONTINUE" : "GOT IT"),
            backHref: Screens.backHref(run),
          })}
        </div>`;
    }
    return `
      <div class="run ${right ? "right" : near ? "near" : "wrong"}" data-text="${esc(run.textId)}">
        ${Screens.runBar(run, false)}
        <main class="fb">
          <div class="fb-icon">${right ? checkIcon : crossIcon}</div>
          <h1 id="fb-result">${right ? "Correct!" : near ? "Almost!" : "Not quite"}</h1>
          ${right
            ? `<p class="fb-def">${esc(w.definition)}</p><div class="fb-word">${esc(w.word)}</div>`
            : `<p class="fb-def">You wrote: <del>${esc(r.typed)}</del></p>
               <div class="fb-small">${near ? "Check the spelling" : "The word was"}</div>
               <div class="fb-word">${esc(w.word)}</div>
               <p class="fb-def">${esc(w.definition)}</p>`}
          ${sentence}
          ${chips}
          <p class="fb-note">${note}</p>
          <button type="button" class="fb-btn" data-action="next" aria-describedby="fb-result">${finished ? "See your results" : "Next word"}</button>
          <a class="fb-link" href="${Screens.backHref(run)}">Stop for now</a>
        </main>
      </div>`;
  },

  // Animate [data-countup] numbers from 0 to their target on the end-of-set screen.
  countUpNumbers() {
    const reduce = typeof Look !== "undefined" && Look.reduceMotion
      ? Look.reduceMotion()
      : (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (reduce) return;
    document.querySelectorAll("[data-countup]").forEach((el) => {
      const target = Number(el.getAttribute("data-countup")) || 0;
      if (target <= 0) return;
      const start = performance.now();
      const duration = 600;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / duration);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      el.textContent = "0";
      requestAnimationFrame(tick);
    });
  },

  complete(run) {
    const s = run.session;
    const t = Data.text(run.textId);
    const total = s.items.length;
    const played = s.right + s.wrong > 0;
    const missed = played ? Screens.missedBox(Object.keys(s.missed), s.items) : { count: 0, html: "" };
    const tile = (num, label, colour, tappable) =>
      tappable && missed.count
        ? `<button type="button" class="tile tile-tap" data-toggle-wrong aria-label="${num} to look at again: show the list"><div class="tile-num" style="color:${colour}">${num}</div><div class="tile-label">${label} <span class="tile-more">tap to see</span></div></button>`
        : `<div class="tile"><div class="tile-num"${colour ? ` style="color:${colour}"` : ""}>${num}</div><div class="tile-label">${label}</div></div>`;
    const tricky = s.trickiest(3);
    const trickyRows = tricky.length
      ? tricky.map((x) => `<div class="tricky-row"><span>${esc(x.word)}</span><span>missed ${x.times} time${x.times === 1 ? "" : "s"}</span></div>`).join("")
      : `<div class="tricky-none">No mistakes this time. Brilliant.</div>`;
    const isNew = typeof Look !== "undefined" && Look.isNew;
    if (isNew && played) setTimeout(() => Screens.countUpNumbers(), 0);
    const pct = played && (s.right + s.wrong) ? Math.round((s.right / (s.right + s.wrong)) * 100) : 100;
    const scoreHero = isNew && played
      ? `<div class="nl-score-hero"><div class="nl-score-big"><span data-countup="${s.points}">${s.points}</span> <span class="nl-score-unit">pts</span></div><div class="nl-score-sub">${pct}% accuracy · ${s.right} right</div></div>`
      : "";
    return `
      <div class="run done" data-text="${esc(run.textId)}">
        <main class="done-main">
          <div class="done-head">
            <a href="#/" aria-label="GCA Revise home"><img src="img/crest.png" alt="School crest" class="done-crest"></a>
            <div>
              <h1>Set complete!</h1>
              <p>${run.textId === "techniques" ? `You've learned all ${total} techniques${Data.techniqueSet(run.setId).id === "all" ? "" : " in " + esc(Data.techniqueSet(run.setId).name)}.` : run.level === "master" ? `You've finished ${{ mgap: "Type the gap", mfinish: "Finish the quote", mtech: "Spot the technique" }[run.game] || "this game"} for all ${total} core quotes in ${esc(t.name)}. A quote is mastered once it is done in all three Master games.` : `You've learned all ${total} ${run.subject === "quote" ? "quotes" : "key vocab words"} in ${esc(t.name)}.`}</p>
            </div>
          </div>
          ${scoreHero}
          ${played ? `
          <div class="done-grid">
            <div class="tiles">
              ${tile(isNew ? `<span data-countup="${s.points}">${s.points}</span>` : s.points, "Points")}
              ${tile(s.bestStreak, "Best streak")}
              ${tile(s.right, "Right", "#17724B")}
              ${tile(missed.count, "To look at again", "#B42A47", true)}
            </div>
            <div class="tricky"><div class="side-label">Your trickiest words</div>${trickyRows}</div>
          </div>
          ${missed.count ? `<button type="button" class="wrong-toggle" data-toggle-wrong>See what to look at again (${missed.count})</button>${missed.html}` : ""}` : ""}
          ${Rubies.newsBox()}
          ${s.mode === "learn" ? `<p class="points-line">Points this week: <b>${Points.weekly()}</b> · Lifetime: <b>${Points.lifetime()}</b></p>` : ""}
          <div class="done-btns">
            <button type="button" class="done-main-btn" data-action="again">${run.textId === "techniques" ? "Practise techniques again" : `Practise ${esc(t.name)} ${run.subject === "quote" ? "quotes" : "vocab"} again`}</button>
            <a class="done-outline" href="${Screens.backHref(run)}">Back to ${esc(t.name)}</a>
            <a class="done-plain" href="#/">Back to home</a>
          </div>
        </main>
      </div>`;
  },

  // A small label for words that need one, like "Structure · Act 3" (from tags.csv).
  tagPill(word, textId) {
    const found = (word.tags || []).find((t) => t.text === textId);
    return found ? `<div class="text-pill tag-pill">${esc(found.tag)}</div>` : "";
  },

  // Two small dots showing how many right answers a word has (of the two it needs).
  dots(have, needed, filled, empty) {
    let html = "";
    for (let i = 0; i < needed; i++) {
      html += `<span class="dot-sm${i < have ? "" : " dot-empty"}" style="background:${i < have ? filled : empty}"></span>`;
    }
    return `<span class="dots" aria-hidden="true">${html}</span>`;
  },

  // The "This word needs 2 right answers" card on laptops.
  choiceSide(run, have) {
    const s = run.session;
    const needed = (run.session.needed || Session.CHOICES_TO_LEARN);
    const learn = s.mode === "learn";
    return `
      <aside class="run-side">
        <div class="side-card">
          <div class="side-label">${learn ? (run.subject === "quote" ? "This quote" : `This ${Screens.noun(run)}`) : run.review ? "Due today" : "Revise everything"}</div>
          ${learn
            ? `<div class="side-need">${needed === 1 ? (have ? "Learned" : "Get it right to learn it") : `${Math.min(have, needed)} of ${needed} right answers`} ${Screens.dots(have, needed, "var(--run-fill)", "var(--run-line)")}</div>`
            : run.review
            ? `<div class="side-need">Each one is asked once. Get it right and it comes back later.</div>`
            : `<div class="side-need">Asks about everything. Your progress isn’t affected.</div>`}
        </div>
        <div class="side-two">
          <div class="side-card"><div class="side-label">Streak</div><div class="side-num">${s.streak}</div></div>
          <div class="side-card"><div class="side-label">Points</div><div class="side-num">${s.points}</div></div>
        </div>
      </aside>`;
  },

  choiceQuestion(run) {
    const s = run.session;
    const t = Data.text(run.textId);
    const look = TEXT_LOOK[run.textId];
    const w = s.current;
    const have = s.choiceCounts[w.id] || 0;
    const learn = s.mode === "learn";
    const buttons = s.options.map((o, i) => `
      <button type="button" class="choice" data-choice="${esc(o.id)}">
        <span class="letter">${i + 1}</span><span class="choice-text">${esc(o.word)}</span>
      </button>`).join("");
    return `
      <div class="run q mc" data-text="${esc(run.textId)}" style="--accent:${look.colour};--tint:${look.tint}">
        ${Screens.runBar(run, true)}
        <main class="run-main">
          <div class="run-left">
            <div class="mc-row">
              <span class="mc-chip">Choose the answer${learn ? Screens.dots(have, (run.session.needed || Session.CHOICES_TO_LEARN), "var(--run-fill)", "var(--run-line)") : ""}</span>
              <span class="mc-hint">${learn ? (run.session.needed === 1 ? "Get it right to learn it" : "Get it right twice to learn it") : run.review ? "Due today review" : "Revising everything"}</span>
            </div>
            <section class="q-card">
              <div class="q-label">Which ${Screens.noun(run)}${/\s/.test(w.word) && run.textId !== "techniques" ? " or phrase" : ""} means</div>
              <div class="q-text">${esc(Screens.shownDefinition(run, w))}</div>
              <div class="pill-row"><div class="text-pill"><span class="dot"></span>${esc(Screens.questionContext(run, w))}</div>${Screens.tagPill(w, run.textId)}</div>
            </section>
            <div class="choices" role="group" aria-label="Choose the answer">${buttons}</div>
            <p class="hint kbd-hint">Tip for laptops: press 1, 2, 3 or 4 on the keyboard.</p>
          </div>
          ${Screens.choiceSide(run, have)}
        </main>
      </div>`;
  },

  choiceFeedback(run) {
    const s = run.session;
    const r = run.last;
    const w = s.current;
    const right = r.correct;
    const learn = s.mode === "learn";
    const finished = s.isComplete();
    const have = s.choiceCounts[w.id] || 0;
    const needed = (run.session.needed || Session.CHOICES_TO_LEARN);
    const rows = s.options.map((o, i) => {
      const letter = `<span class="letter">${i + 1}</span>`;
      if (o.id === w.id) {
        return `<div class="choice is-right"><span class="letter ok">${checkIconSmall}</span><span class="choice-text">${esc(o.word)}</span>${right ? "" : `<span class="choice-tag">Right answer</span>`}</div>`;
      }
      if (o.id === r.chosenId) {
        return `<div class="choice is-wrong"><span class="letter bad">${crossIconSmall}</span><span class="choice-text">${esc(o.word)}</span><span class="choice-tag">Your answer</span></div>`;
      }
      return `<div class="choice is-dim">${letter}<span class="choice-text">${esc(o.word)}</span></div>`;
    }).join("");
    const sentenceHtml = run.sentence
      ? Engine.markWord(run.sentence, w.word).map((p) => (p.bold ? `<strong>${esc(p.text)}</strong>` : esc(p.text))).join("")
      : "";
    const sentence = Screens.sentenceBox(run, w, sentenceHtml);
    let note;
    if (run.review) {
      note = Screens.reviewNote(right, run);
    } else if (right && learn) {
      note = r.retiredNow
        ? Screens.learnedNote(run, "word")
        : `${needed - have === 1 ? "One more right answer" : `${needed - have} more right answers`} and “${esc(w.word)}” is learned.`;
    } else if (right) {
      note = "Nice one. Revise everything keeps going until you stop.";
    } else {
      note = learn ? "This word will come back later. No points this time." : "No points this time.";
    }
    const chips = right
      ? `<div class="chips">${Screens.gainText(run) ? `<span class="chip">${Screens.gainText(run)}</span>` : ""}<span class="chip">Streak ${s.streak}</span></div>`
      : "";
    if (typeof Look !== "undefined" && Look.isNew) {
      const headline = right ? `Spot on!${Screens.gainText(run)}` : Screens.wrongHeadline(run, w.word);
      const bodyParts = [];
      if (sentenceHtml) bodyParts.push(`<p class="nl-tray-ctx">${sentenceHtml}</p>`);
      if (run.textId === "techniques" && w.effect) bodyParts.push(`<p class="nl-tray-ctx">${esc(w.effect)}</p>`);
      bodyParts.push(`<p class="nl-tray-note">${note}${Screens.noPointNote(run)}</p>`);
      return `
        <div class="run ${right ? "right" : "wrong"} mc-fb nl-has-tray" data-text="${esc(run.textId)}">
          ${Screens.runBar(run, true)}
          <main class="run-main">
            <div class="run-left">
              <p class="mc-def">${esc(w.definition)}</p>
              <div class="choices">${rows}</div>
            </div>
            ${Screens.choiceSide(run, have)}
          </main>
          ${Screens.nlTray({
            right,
            headline,
            body: bodyParts.join(""),
            btnLabel: finished ? "SEE RESULTS" : (right ? "CONTINUE" : "GOT IT"),
            backHref: Screens.backHref(run),
          })}
        </div>`;
    }
    return `
      <div class="run ${right ? "right" : "wrong"} mc-fb" data-text="${esc(run.textId)}">
        ${Screens.runBar(run, false)}
        <main class="run-main">
          <div class="run-left">
            ${learn ? `<div class="mc-row"><span class="mc-chip">Choose the answer${Screens.dots(have, needed, "var(--run-fill)", "var(--run-line)")}</span><span class="mc-hint">${needed === 1 ? "Learned" : `${Math.min(have, needed)} of ${needed} right answers`}</span></div>` : ""}
            <div class="mc-banner">
              <span class="mc-banner-icon">${right ? checkIconSmall : crossIconSmall}</span>
              <span class="mc-banner-text" id="fb-result">${right ? "Correct!" : "Not quite"}</span>
              ${right ? `<span class="mc-banner-side">${Screens.gainText(run) ? `${Screens.gainText(run)} · ` : ""}Streak ${s.streak}</span>` : `<span class="mc-banner-side">No points this time</span>`}
            </div>
            <p class="mc-def">${esc(w.definition)}</p>
            <div class="choices">${rows}</div>
            ${sentence}
            ${chips}
            <p class="fb-note mc-note">${note}</p>
            <div class="mc-actions">
              <button type="button" class="fb-btn" data-action="next" aria-describedby="fb-result">${finished ? "See your results" : "Next word"}</button>
              <a class="fb-link" href="${Screens.backHref(run)}">Stop for now</a>
            </div>
          </div>
          ${Screens.choiceSide(run, have)}
        </main>
      </div>`;
  },

  run(run) {
    if (run.phase === "complete") return Screens.complete(run);
    if (run.kind === "choose") {
      return run.phase === "question" ? Screens.choiceQuestion(run) : Screens.choiceFeedback(run);
    }
    if (run.phase === "question") return Screens.question(run);
    return Screens.feedback(run);
  },
});
