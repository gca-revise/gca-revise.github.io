// Screens for the matching game: the board, and "All matched!" / "Round complete".
// run = {textId, kind: "match", session: a MatchGame, phase: "question" or "done"}

Object.assign(Screens, {
  // One tappable cell: a word (left) or a meaning (right).
  matchCell(game, side, w) {
    const done = game.matched.has(w.id);
    const selected = game.pending && game.pending.side === side && game.pending.id === w.id;
    const slipped = game.slip && (side === "w" ? game.slip.wordId === w.id : game.slip.meaningId === w.id);
    const classes = ["m-cell", side === "w" ? "m-word" : "m-meaning", done ? "done" : "", selected ? "sel" : "", slipped ? "slip" : ""].join(" ");
    const text = side === "w" ? w.word : (done || !game.blankDefinitions ? w.definition : Engine.blankWord(w.definition, w.word));
    const tick = done ? checkIconSmall.replace('stroke="#FFFFFF"', 'stroke="#155E3E"') : "";
    return `<button type="button" class="${classes}" data-m="${side}:${esc(w.id)}" ${done ? "disabled" : ""} aria-pressed="${selected ? "true" : "false"}">${tick}<span>${esc(text)}</span></button>`;
  },

  // "Explain more" (student feedback, 14 Dec): a clue about the selected card, so students can work a
  // pair out instead of guessing. It never shows the pair's partner outright, and costs nothing.
  matchExplain(run) {
    const g = run.session;
    if (!g.explain || !g.pending) return "";
    const item = g.words.find((w) => w.id === g.pending.id);
    if (!item) return "";
    const lines = [];
    if (item.quote) {
      const q = item.quote;
      const quoteSide = g.pending.side === "m";
      if (quoteSide && item.kind === "who") lines.push(Data.quoteWhere(q) && `From: ${Data.quoteWhere(q)}`, q.note);
      else if (quoteSide && item.kind === "where") lines.push(Data.quoteWho(q) && `Said by: ${Data.quoteWho(q)}`, q.note);
      else if (quoteSide) lines.push(Data.quoteWho(q) && `Said by: ${Data.quoteWho(q)}`, Data.quoteWhere(q) && `From: ${Data.quoteWhere(q)}`);
      else lines.push("Tap a quote, then Explain more, to get a clue about it.");
    } else {
      // Prefer a sentence about the text being studied; the plain examples can be about any text.
      const high = (item.examples_high || []).find((e) => e.text === run.textId);
      const sentence = (high && high.sentence) || (item.examples || [])[0] || "";
      if (g.pending.side === "w") {
        if (sentence) lines.push(`In a sentence: ${sentence}`);
        if (item.effect) lines.push(`Effect: ${item.effect}`);
      } else if (sentence) {
        lines.push(`The missing word fits here: ${Engine.blankWord(sentence, item.word)}`);
      }
    }
    const shown = lines.filter(Boolean);
    if (!shown.length) shown.push("No extra explanation for this one yet. Try the cards you are surest of first.");
    return `<div class="m-explain" role="note">${shown.map((l) => `<p>${esc(l)}</p>`).join("")}</div>`;
  },

  matching(run) {
    const g = run.session;
    const look = TEXT_LOOK[run.textId];
    // Matching quotes to who said them / where they are from uses its own wording.
    const q = g.qmatch;
    const thing = q ? "quote" : Screens.noun(run);
    const how = g.qmeaning ? "what it shows" : "who said it or where it is from";
    let status;
    const lost = !g.scoring();
    if (g.slip) {
      status = lost ? "That is not a match. That is two slips, so this round will not score, but keep going."
        : "That is not a match. One slip is allowed, so the point is still yours. Careful now.";
    } else if (g.pending) {
      const found = g.words.find((w) => w.id === g.pending.id);
      status = g.pending.side === "w"
        ? (q ? `${g.qmeaning ? "That meaning" : `“${found.word}”`} is selected. Now pick its quote.` : `“${found.word}” is selected. Now pick its meaning.`)
        : (q ? `A quote is selected. Now pick ${how}.` : "A meaning is selected. Now pick its word.");
    } else {
      status = lost ? "Keep going. This round will not score." : g.slips ? "One slip used. Another will lose the point." : g.explainUsed ? "Clue used: no bonus this round, but the point is still yours." : (q ? `Pick a quote, then ${how}.` : "Pick a word, then its meaning.");
    }
    // The quotes go on the left (the instructions say "Pick a quote, then..."); for words, the word does.
    const rows = g.left.map((w, i) => {
      const cells = [Screens.matchCell(g, "w", w), Screens.matchCell(g, "m", g.right[i])];
      return (q ? cells.reverse() : cells).join("");
    }).join("");
    return `
      <div class="run q match" data-text="${esc(run.textId)}" style="--accent:${look.colour};--tint:${look.tint}">
        ${Screens.runBar(run, true)}
        <main class="run-main">
          <div class="run-left">
            <div class="m-head">
              <h1>${q ? `Match each quote to ${how}` : `Match each ${thing} to its meaning`}</h1>
              <p>${q ? (g.qmeaning ? "Pick a quote, then what it shows." : "Pick a quote, then its speaker, poem, chapter or act and scene.") : `Pick a ${thing}, then its meaning.`} No slips and no clues earns a bonus point. ${g.matched.size} of ${g.words.length} matched.</p>
            </div>
            <div class="m-grid${g.qmeaning ? " m-notes" : ""}">${rows}</div>
            <div class="m-status-row">
              <div class="m-status${g.slip ? " m-status-slip" : ""}" role="status"><span class="dot-sm" style="background:${g.slip ? "#B42A47" : "var(--navy)"}"></span>${esc(status)}</div>
              ${g.pending && !g.explain && !(q && g.pending.side === "w") ? `<button type="button" class="m-explain-btn" data-action="explain">Explain more</button>` : ""}
            </div>
            ${Screens.matchExplain(run)}
          </div>
          <aside class="run-side">
            <div class="side-two">
              <div class="side-card"><div class="side-label">Streak</div><div class="side-num">${g.streak}</div></div>
              <div class="side-card"><div class="side-label">Points</div><div class="side-num">${g.points}</div></div>
            </div>
          </aside>
        </main>
      </div>`;
  },

  matchDone(run) {
    const g = run.session;
    const perfect = g.slips === 0;
    const scored = g.scoring();
    const rows = g.left.map((w) => (g.qmatch
      ? `<div class="md-row md-quote"><span class="md-word">${esc(w.definition)}</span><span class="md-def">${esc(w.word)}</span></div>`
      : `<div class="md-row"><span class="md-word">${esc(w.word)}</span><span class="md-def">${esc(w.definition)}</span></div>`)).join("");
    const slipText = g.slips === 1 ? "1 slip" : `${g.slips} slips`;
    return `
      <div class="run ${scored ? "right" : "near"} match-done" data-text="${esc(run.textId)}">
        <main class="md-main">
          <div class="fb-icon">${scored ? checkIcon : `<span class="md-flag">!</span>`}</div>
          <h1>${scored ? "All matched!" : "Round complete"}</h1>
          <p class="md-sub">${perfect
            ? (g.explainUsed
              ? `All ${g.words.length} pairs, no slips.${g.lastEarned ? " One point (no bonus, as a clue was used)." : ""}`
              : `All ${g.words.length} pairs, no slips and no clues.${g.lastEarned ? " Bonus point!" : ""}`)
            : scored
              ? `All ${g.words.length} pairs, with just 1 slip.${g.lastEarned ? " You still get the point." : ""}`
              : `All ${g.words.length} pairs found, but with ${slipText}. No point this round.`}</p>
          <div class="md-list">${rows}
            <p class="md-note">No slips and no clues earns a bonus point. One slip is allowed. Two slips and the round scores nothing.</p>
          </div>
          <div class="chips">${scored
            ? `${g.lastEarned ? `<span class="chip">+${g.lastEarned} point${g.lastEarned === 1 ? "" : "s"}</span>` : `<span class="chip">Already scored this week</span>`}<span class="chip">Streak ${g.streak}</span>`
            : `<span class="chip">No point this round</span><span class="chip">Streak 0</span>`}</div>
          <div class="md-btns">
            <button type="button" class="fb-btn md-next" data-action="round">${run.mix ? "Continue" : run.lesson && run.covered.size >= g.items.length ? "Finish this step" : "Next round"}</button>
            <a class="md-back" href="${Screens.backHref(run)}">Back to ${run.lesson ? "the set" : esc(Data.text(run.textId).name)}</a>
          </div>
        </main>
      </div>`;
  },

  matchRun(run) {
    return run.phase === "done" ? Screens.matchDone(run) : Screens.matching(run);
  },
});

// Hand matching runs to the matching screens; everything else is unchanged.
(function () {
  const gameScreens = Screens.run;
  Screens.run = (run) => (run.kind === "match" ? Screens.matchRun(run) : gameScreens(run));
})();
