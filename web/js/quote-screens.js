// Screens for the quotes games (Know it level): "Fill the gap", "Who said it?" and "Which poem?".
// A quotes run is a multiple-choice run (kind "choose") with run.subject === "quote".

Object.assign(Screens, {
  // Where a quote comes from, e.g. "Macbeth, Act 5 Scene 1" or "Jekyll and Hyde, Chapter 2".
  quoteSource(q) {
    const name = Data.text(q.text).name;
    if (q.poem) return `${q.poem}${q.poet ? ", " + q.poet : ""}`;
    if (q.act) return `${name}, Act ${q.act}${q.scene ? " Scene " + q.scene : ""}`;
    if (q.chapter && q.chapter !== "Various") return `${name}, ${/^\d+$/.test(q.chapter) ? "Chapter " + q.chapter : q.chapter}`;
    return name;
  },

  // Who says it, to go before quoteSource. Left out when the speaker has the same name as the text
  // ("Macbeth, Act 1 Scene 4", not "Macbeth, Macbeth, Act 1 Scene 4").
  quoteSpeaker(run, q) {
    if (run.textId === "power-conflict" || !q.speaker || q.speaker === Data.text(q.text).name) return "";
    return `${esc(q.speaker)}, `;
  },

  // The quote as a question (gaps blank) or as an answer (the missing part in bold).
  quoteHtml(q, run, reveal) {
    if (run.game === "gap" || run.game === "mgap") {
      return QuoteTools.gapPieces(q.quote, q.gap_word).map((p) => {
        if (!p.gap) return esc(p.text);
        return reveal ? `<strong class="gap-filled">${esc(p.text)}</strong>` : `<span class="gap-blank">&nbsp;</span>`;
      }).join("");
    }
    if (run.game === "mfinish") {
      const { prompt, rest } = QuoteTools.splitQuote(q.quote, q.finish_prompt);
      return reveal
        ? `${esc(prompt)} <strong class="gap-filled">${esc(rest)}</strong>`
        : `${esc(prompt)} <span class="gap-ellipsis" aria-label="the rest of the quote">&hellip;</span>`;
    }
    return esc(q.quote);
  },

  quoteLabel(run) {
    if (run.game === "gap" || run.game === "mgap") {
      const q = run.session.current.quote;
      const gaps = QuoteTools.gapPieces(q.quote, q.gap_word).filter((p) => p.gap).length;
      const same = gaps > 1 ? " (the same word each time)" : "";   // "Unsinkable, absolutely unsinkable"
      return (run.game === "gap" ? "Fill the gap" : "Type the missing word") + same;
    }
    if (run.game === "mfinish") return "Finish the quote";
    if (run.game === "mtech") return "Which technique does this quote use?";
    if (run.game === "mmean") return "What does this quote show?";
    return run.textId === "power-conflict" ? "Which poem is this from?" : "Who said it?";
  },

  // The pill under the quote: where it is from (not shown if that would give the answer away).
  quotePill(run, q) {
    const look = TEXT_LOOK[run.textId];
    // The poem's name is left out when it is the answer, or when it has the missing word in it.
    const source = Screens.quoteSource(q);
    const hide = (run.game === "who" && run.textId === "power-conflict") || QuoteTools.labelGivesAway(q, source);
    const name = Data.text(run.textId).name;
    // "Who said it?": no play or novel name, as Macbeth and Jekyll are answers too.
    const text = hide ? name : run.game === "who" ? source.replace(name + ", ", "") : source;
    return `<div class="text-pill"><span class="dot"></span>${esc(text)}</div>`;
  },

  quoteQuestion(run) {
    const s = run.session;
    const look = TEXT_LOOK[run.textId];
    const item = s.current;
    const have = s.choiceCounts[item.id] || 0;
    const learn = s.mode === "learn";
    const buttons = s.options.map((o, i) => `
      <button type="button" class="choice${o.word.length > 50 ? " long" : ""}" data-choice="${esc(o.id)}">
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
              <div class="q-label">${Screens.quoteLabel(run)}</div>
              <div class="q-quote">“${Screens.quoteHtml(item.quote, run, false)}”</div>
              ${Screens.quotePill(run, item.quote)}
            </section>
            <div class="choices" role="group" aria-label="Choose the answer">${buttons}</div>
            <p class="hint kbd-hint">Tip for laptops: press 1, 2, 3 or 4 on the keyboard.</p>
          </div>
          ${Screens.choiceSide(run, have)}
        </main>
      </div>`;
  },

  // A fold-out "See a model paragraph" for quotes the teacher has written a model for.
  // The quote is highlighted wherever it appears in the paragraph.
  modelBox(q) {
    const models = Data.modelsFor(q.id);
    if (!models.length) return "";
    const words = q.quote.replace(/[.,;:!?…\s]+$/, "").split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const rx = new RegExp(words.join("[\\s,.;:]*").replace(/['\u2019]/g, "['\u2019]"), "i");
    const mark = (text) => {
      const m = rx.exec(text);
      if (!m) return esc(text);
      return esc(text.slice(0, m.index)) + `<mark>${esc(m[0])}</mark>` + esc(text.slice(m.index + m[0].length));
    };
    return models.map((m) => `
      <details class="model-box">
        <summary>See a model paragraph</summary>
        <p class="model-title">${esc(m.title)}</p>
        ${m.parts.map((p) => `<p class="model-part">${p.label ? `<span class="model-label">${esc(p.label)}</span>` : ""}${mark(p.text)}</p>`).join("")}
      </details>`).join("");
  },

  quoteFeedback(run) {
    const s = run.session;
    const r = run.last;
    const item = s.current;
    const q = item.quote;
    const right = r.correct;
    const learn = s.mode === "learn";
    const finished = s.isComplete();
    const have = s.choiceCounts[item.id] || 0;
    const needed = (run.session.needed || Session.CHOICES_TO_LEARN);
    const rows = s.options.map((o, i) => {
      const letter = `<span class="letter">${i + 1}</span>`;
      if (o.id === item.answerId) {
        return `<div class="choice is-right${o.word.length > 50 ? " long" : ""}"><span class="letter ok">${checkIconSmall}</span><span class="choice-text">${esc(o.word)}</span>${right ? "" : `<span class="choice-tag">Right answer</span>`}</div>`;
      }
      if (o.id === r.chosenId) {
        return `<div class="choice is-wrong${o.word.length > 50 ? " long" : ""}"><span class="letter bad">${crossIconSmall}</span><span class="choice-text">${esc(o.word)}</span><span class="choice-tag">Your answer</span></div>`;
      }
      return `<div class="choice is-dim${o.word.length > 50 ? " long" : ""}">${letter}<span class="choice-text">${esc(o.word)}</span></div>`;
    }).join("");
    const speaker = Screens.quoteSpeaker(run, q);
    const source = `${speaker}${esc(Screens.quoteSource(q))}`
      + (run.game === "mtech" && (q.technique_matches || []).length ? `<br>Techniques labelled: ${esc(q.technique_matches.map((n) => QuoteTools.techniqueLabel(Data.techniques.find((t) => t.name === n) || { name: n })).join(", "))}` : "");
    const note = run.sentence
      ? `<p class="fb-sentence"><span class="fb-sentence-label">About this quote</span><span class="fb-sentence-body">${esc(run.sentence)}</span></p>`
      : "";
    let message;
    if (run.review) {
      message = Screens.reviewNote(right, run);
    } else if (right && learn) {
      message = r.retiredNow
        ? Screens.learnedNote(run, "quote", run.level === "master" ? "mastered" : "learned")
        : `${needed - have === 1 ? "One more right answer" : `${needed - have} more right answers`} and you know this quote.`;
    } else if (right) {
      message = "Nice one. Revise everything keeps going until you stop.";
    } else {
      message = learn ? "This quote will come back later. No points this time." : "No points this time.";
    }
    const chips = right
      ? `<div class="chips">${Screens.gainText(run) ? `<span class="chip">${Screens.gainText(run)}</span>` : ""}<span class="chip">Streak ${s.streak}</span></div>`
      : "";
    if (typeof Look !== "undefined" && Look.isNew) {
      const answerText = (s.options.find((o) => o.id === item.answerId) || {}).word || "";
      const headline = right ? `Spot on!${Screens.gainText(run)}` : (answerText && answerText.length <= 40 ? Screens.wrongHeadline(run, answerText) : "Not quite");
      const bodyParts = [`<p class="nl-tray-ctx">${source}</p>`];
      if (run.sentence) bodyParts.push(`<p class="nl-tray-ctx">${esc(run.sentence)}</p>`);
      bodyParts.push(`<p class="nl-tray-note">${message}${Screens.noPointNote(run)}</p>`);
      return `
        <div class="run ${right ? "right" : "wrong"} mc-fb nl-has-tray" data-text="${esc(run.textId)}">
          ${Screens.runBar(run, true)}
          <main class="run-main">
            <div class="run-left">
              <div class="fb-quote">
                <p class="q-quote">“${Screens.quoteHtml(q, run, true)}”</p>
                <p class="fb-source">${source}</p>
              </div>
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
            <div class="fb-quote">
              <p class="q-quote">“${Screens.quoteHtml(q, run, true)}”</p>
              <p class="fb-source">${source}</p>
            </div>
            <div class="choices">${rows}</div>
            ${note}
            ${Screens.modelBox(q)}
            ${chips}
            <p class="fb-note mc-note">${message}</p>
            <div class="mc-actions">
              <button type="button" class="fb-btn" data-action="next" aria-describedby="fb-result">${finished ? "See your results" : "Next quote"}</button>
              <a class="fb-link" href="${Screens.backHref(run)}">Stop for now</a>
            </div>
          </div>
          ${Screens.choiceSide(run, have)}
        </main>
      </div>`;
  },
});

Object.assign(Screens, {
  // Finish the quote, as tiles: the words of the ending (plus a few decoys from other quotes) are shuffled;
  // the student taps them in order. The state lives on run.tiles and is made once per question.
  quoteTiles(run, item) {
    if (!run.tiles || run.tiles.itemId !== item.id) {
      const rest = QuoteTools.tileWords(item.rest);
      const have = new Set(rest.map((w) => Engine.normalise(w)));
      const spare = [];
      // A mixed lesson's session holds one quote only, so the decoys come from the other quotes of the text.
      const others = run.session.items.length > 1 ? run.session.items
        : QuoteTools.masterItems(Data.quotes, item.quote.text, "mfinish");
      for (const other of Engine.shuffle(others)) {
        if (other.id === item.id || !other.rest) continue;
        for (const tile of QuoteTools.tileWords(other.rest)) {
          // No capitals or commas from the other quote: they would show that the tile is a decoy.
          if (/^\P{L}*\p{Lu}/u.test(tile) && !/^I\b/.test(tile)) continue;
          const w = tile.replace(/[^\p{L}\p{N}]+$/u, "").replace(/^[^\p{L}\p{N}]+/u, "");
          const n = Engine.normalise(w);
          if (n && !have.has(n) && !spare.some((s) => Engine.normalise(s) === n)) spare.push(w);
        }
      }
      const decoys = Engine.shuffle(spare).slice(0, rest.length >= 6 ? 3 : 2);
      const bank = Engine.shuffle(rest.concat(decoys).map((w, i) => ({ id: i, w })));
      run.tiles = { itemId: item.id, bank, chosen: [] };
    }
    const t = run.tiles;
    const word = (id) => t.bank.find((b) => b.id === id).w;
    const placed = t.chosen.map((id) => `<button type="button" class="tile-word tile-placed" data-tile-remove="${id}" aria-label="Remove ${esc(word(id))}">${esc(word(id))}</button>`).join("");
    const bank = t.bank.map((b) => t.chosen.includes(b.id)
      ? `<span class="tile-word tile-slot" aria-hidden="true">${esc(b.w)}</span>`
      : `<button type="button" class="tile-word" data-tile="${b.id}">${esc(b.w)}</button>`).join("");
    return `
      <form id="answer-form" class="answer tile-form" autocomplete="off">
        <div class="tile-tray${t.chosen.length ? "" : " is-empty"}" aria-label="Your answer" aria-live="polite">${placed || `<span class="tile-placeholder">Tap the words below, in order</span>`}</div>
        <div class="tile-bank" role="group" aria-label="Words to choose from">${bank}</div>
        <p class="hint">${t.bank.length > QuoteTools.tileWords(item.rest).length ? "Some words are decoys. " : ""}Tap a word you have placed to take it back.</p>
        <button type="submit" class="check-btn"${t.chosen.length ? "" : " disabled"}>Check</button>
      </form>`;
  },

  // Master it, typed: "Type the missing word" and "Finish the quote".
  quoteTypedQuestion(run) {
    const s = run.session;
    const look = TEXT_LOOK[run.textId];
    const item = s.current;
    const total = s.items.length;
    const finish = run.game === "mfinish";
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
              <div class="q-label">${Screens.quoteLabel(run)}</div>
              <div class="q-quote">“${Screens.quoteHtml(item.quote, run, false)}”</div>
              ${Screens.quotePill(run, item.quote)}
            </section>
            ${finish ? Screens.quoteTiles(run, item) : `<form id="answer-form" class="answer" autocomplete="off">
              <label for="answer">Type the missing word</label>
              <div class="answer-row">
                <input id="answer" name="answer" type="text" placeholder="Your answer"
                  autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go">
                <button type="submit" class="check-btn">Check</button>
              </div>
              <p class="hint">Capital letters don't matter. Spelling does.</p>
            </form>`}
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

  quoteTypedFeedback(run) {
    const s = run.session;
    const r = run.last;
    const item = s.current;
    const q = item.quote;
    const right = r.correct;
    const near = !right && r.near;
    const learn = s.mode === "learn";
    const finished = s.isComplete();
    const finish = run.game === "mfinish";
    const speaker = Screens.quoteSpeaker(run, q);
    const note = run.sentence
      ? `<p class="fb-sentence"><span class="fb-sentence-label">About this quote</span><span class="fb-sentence-body">${esc(run.sentence)}</span></p>`
      : "";
    let message;
    if (run.review) {
      message = (near ? (finish ? "So close. A few words are off. " : "So close. Check the spelling. ") : "") + Screens.reviewNote(right, run);
    } else if (right) {
      message = learn ? Screens.learnedNote(run, "quote", "mastered") : "Nice one. Revise everything keeps going until you stop.";
    } else if (near) {
      message = finish ? "So close. A few words are off. " : "So close. Check the spelling. ";
      message += learn ? "No points this time, and this quote will come back later." : "No points this time.";
    } else {
      message = learn ? "This quote will come back later. No points this time." : "No points this time.";
    }
    const chips = right
      ? `<div class="chips">${Screens.gainText(run) ? `<span class="chip">${Screens.gainText(run)}</span>` : ""}<span class="chip">Streak ${s.streak}</span></div>`
      : "";
    if (typeof Look !== "undefined" && Look.isNew) {
      const headline = right ? `Spot on!${Screens.gainText(run)}` : finish ? (near ? "Almost there!" : "Not quite") : near ? `Almost! It's ${item.word}` : Screens.wrongHeadline(run, item.word);
      const bodyParts = [`<p class="nl-tray-ctx">${speaker}${esc(Screens.quoteSource(q))}</p>`];
      if (run.sentence) bodyParts.push(`<p class="nl-tray-ctx">${esc(run.sentence)}</p>`);
      bodyParts.push(`<p class="nl-tray-note">${message}${Screens.noPointNote(run)}</p>`);
      return `
        <div class="run ${right ? "right" : near ? "near" : "wrong"} nl-has-tray" data-text="${esc(run.textId)}">
          ${Screens.runBar(run, true)}
          <main class="run-main">
            <div class="run-left">
              <div class="fb-quote fb-quote-wide">
                <p class="q-quote">“${Screens.quoteHtml(q, run, true)}”</p>
                <p class="fb-source">${speaker}${esc(Screens.quoteSource(q))}</p>
              </div>
              <div class="nl-typed-pill ${right ? "is-right" : "is-wrong"}">
                ${right ? esc(finish ? item.rest : item.word) : `You wrote: ${esc(r.typed || "—")}`}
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
          ${right ? "" : `<p class="fb-def">You wrote: <del>${esc(r.typed)}</del></p>`}
          <div class="fb-quote fb-quote-wide">
            <p class="q-quote">“${Screens.quoteHtml(q, run, true)}”</p>
            <p class="fb-source">${speaker}${esc(Screens.quoteSource(q))}</p>
          </div>
          ${note}
          ${Screens.modelBox(q)}
          ${chips}
          <p class="fb-note">${message}</p>
          <button type="button" class="fb-btn" data-action="next" aria-describedby="fb-result">${finished ? "See your results" : "Next quote"}</button>
          <a class="fb-link" href="${Screens.backHref(run)}">Stop for now</a>
        </main>
      </div>`;
  },
});

// Hand quote runs to the quote screens; everything else is unchanged.
(function () {
  const otherScreens = Screens.run;
  Screens.run = (run) => {
    if (run.subject === "quote" && run.phase !== "complete") {
      if (run.kind === "type") return run.phase === "question" ? Screens.quoteTypedQuestion(run) : Screens.quoteTypedFeedback(run);
      return run.phase === "question" ? Screens.quoteQuestion(run) : Screens.quoteFeedback(run);
    }
    return otherScreens(run);
  };
})();
