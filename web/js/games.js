// Mini-games (MOCK-UPS for the teacher to try). Hidden route: #/play (not linked from anywhere students see).
//   #/play/sprint  Quote Sprint: type the missing word in as many quotes as you can in 60 seconds.
//   #/play/rain    Word Rain: tap the falling key word that matches the meaning before it lands.
//   #/play/chain   Connect the chain: who says it, then which theme (then, if chosen, which technique).
// These games never give points, never touch leagues and never change saved progress. The only thing
// kept is a personal best for each game, on this device, under localStorage keys starting "gca-play-".

const Games = {
  // ================= The rules (no screen code, so tests.html can check them) =================

  SPRINT_SECONDS: 60,
  CHAIN_SECONDS: 90,
  CHAIN_LENGTH: 10,
  RAIN_LIVES: 3,
  MAX_MULTIPLIER: 5,

  // Is a typed gap word right? Capitals, punctuation and word endings are forgiven (the site's usual
  // checker), and so is a one-letter slip in a word of 5 letters or more ("mercyless" is not forgiven,
  // "chalise" for "chalice" is).
  checkGap(typed, answer) {
    if (!Engine.normalise(typed)) return false;
    if (Engine.isCorrect(typed, answer)) return true;
    const a = Engine.normalise(typed), b = Engine.normalise(answer);
    return !a.includes(" ") && !b.includes(" ") && b.length >= 5 && Engine.distance(a, b) <= 1;
  },

  // Options for a question: the right answer plus up to count-1 wrong ones from `pool`.
  // Anything in `exclude` (other answers that would also be right) is never offered, nor are repeats
  // (compared ignoring capitals and punctuation). So there is always exactly one right option.
  options(answer, pool, exclude = [], count = 4, random = Math.random) {
    const key = (s) => Engine.normalise(s);
    const banned = new Set([key(answer), ...exclude.map(key)]);
    const wrong = [];
    for (const label of Engine.shuffle(pool, random)) {
      const k = key(label);
      if (!k || banned.has(k)) continue;
      banned.add(k);
      wrong.push(label);
      if (wrong.length === count - 1) break;
    }
    return Engine.shuffle([answer, ...wrong], random);
  },

  // Quote Sprint questions: every quote in a text with a gap word that appears in it.
  sprintItems(quotes, textId) {
    return quotes
      .filter((q) => q.text === textId && q.gap_word && QuoteTools.findGap(q.quote, q.gap_word))
      .map((q) => ({ id: q.id, quote: q, answer: QuoteTools.gapLabel(q.quote, q.gap_word), pieces: QuoteTools.gapPieces(q.quote, q.gap_word) }));
  },

  // Who a quote belongs to: the speaker, or the poem for Power and Conflict. "" if there is no one to name.
  whoOf(q) {
    const who = (q.text === "power-conflict" ? q.poem : q.speaker) || "";
    return who.trim() === "Title" ? "" : who.trim();
  },

  // Connect the chain questions: quotes with a speaker (or poem) that are in at least one theme set.
  // Each item: {id, quote, who, whoPool, themes (all the themes it fits), themePool, techs}.
  chainItems(quotes, sets, textId, characters = [], techniques = []) {
    const inText = quotes.filter((q) => q.text === textId);
    const themeSets = sets.filter((s) => s.text === textId && s.kind === "theme" && s.quotes.length);
    const themePool = themeSets.map((s) => s.name);
    const whoPool = [...new Set([...inText.map(Games.whoOf), ...(textId === "power-conflict" ? [] : characters)])]
      .filter((w) => w && w !== "Title");
    const items = [];
    for (const q of inText) {
      const who = Games.whoOf(q);
      const themes = themeSets.filter((s) => s.quotes.includes(q.id)).map((s) => s.name);
      if (!who || !themes.length) continue;
      // Each link needs at least 3 options (the right one and two wrong ones).
      if (whoPool.filter((w) => w !== who).length < 2) continue;
      if (themePool.filter((t) => !themes.includes(t)).length < 2) continue;
      const techs = techniques.length ? QuoteTools.techniqueChoices(q, techniques) : [];
      items.push({ id: q.id, quote: q, who, whoPool, themes, themePool, techs });
    }
    return items;
  },

  // The links of one chain, each {kind, question, answer, options}. `techOptions` (from
  // QuoteTools.techOptionsFor) adds a technique link when the quote has a labelled technique.
  chainLinks(item, techOptions = null, random = Math.random) {
    const theme = item.themes[Math.floor(random() * item.themes.length)];
    const links = [
      { kind: "who", question: item.quote.text === "power-conflict" ? "Which poem is it from?" : "Who says it?",
        answer: item.who, options: Games.options(item.who, item.whoPool, [], 4, random) },
      { kind: "theme", question: "Which theme does it fit?",
        answer: theme, options: Games.options(theme, item.themePool, item.themes, 4, random) },
    ];
    if (techOptions && item.techs.length) {
      const q = { quote: item.quote };
      const choices = techOptions(q);
      const right = choices.find((c) => c.id === q.answerId);
      if (right) links.push({ kind: "tech", question: "Which technique is used?", answer: right.word, options: choices.map((c) => c.word), note: (q.examples || [])[0] || "" });
    }
    return links;
  },

  // The multiplier for a chain: 1 for the first, 2 for the second in a row, and so on, up to 5.
  multiplier(inARow) {
    return Math.max(1, Math.min(Games.MAX_MULTIPLIER, inARow));
  },

  // Score a finished chain. state: {score, row, best}. A full correct chain scores 10 x the multiplier;
  // any wrong link breaks the run. Returns the new state and what this chain was worth.
  scoreChain(state, allRight) {
    if (!allRight) return { ...state, row: 0, gained: 0 };
    const row = state.row + 1;
    const gained = 10 * Games.multiplier(row);
    return { score: state.score + gained, row, best: Math.max(state.best || 0, row), gained };
  },

  // Word Rain: how many seconds a word takes to fall. Faster with every word caught, never quicker
  // than 3.5 seconds. With reduced motion turned on it starts slower and never goes under 6 seconds.
  rainFallTime(caught, reduced = false) {
    return reduced ? Math.max(6, 14 - caught * 0.4) : Math.max(3.5, 9 - caught * 0.35);
  },

  // One wave of Word Rain: a target word (its meaning is shown) and up to 3 different falling words.
  // The meaning never names the word (any form of it becomes a blank). `last` avoids asking the same word twice running.
  rainWave(words, random = Math.random, last = null) {
    const usable = words.filter((w) => w.word && w.definition);
    const choices = usable.length > 1 ? usable.filter((w) => w.id !== last) : usable;
    const target = choices[Math.floor(random() * choices.length)];
    const labels = Games.options(target.word, usable.map((w) => w.word), [], 3, random);
    return { target, meaning: Engine.blankWord(target.definition, target.word), labels };
  },

  // ---- Personal bests (this device only) ----
  bestKey(game) {
    return "gca-play-" + game;
  },
  getBest(game, textId) {
    try {
      const all = JSON.parse(localStorage.getItem(Games.bestKey(game)) || "{}");
      return Number(all[textId]) || 0;
    } catch (e) {
      return 0;
    }
  },
  // Saves the score if it beats the best. Returns true for a new best.
  saveBest(game, textId, score) {
    try {
      const all = JSON.parse(localStorage.getItem(Games.bestKey(game)) || "{}");
      if (score <= (Number(all[textId]) || 0)) return false;
      all[textId] = score;
      localStorage.setItem(Games.bestKey(game), JSON.stringify(all));
      return score > 0;
    } catch (e) {
      return false;
    }
  },

  // ================= The screens =================

  GAMES: {
    sprint: { name: "Quote Sprint", blurb: "60 seconds. Type the missing word in as many quotes as you can." },
    rain: { name: "Word Rain", blurb: "Key words fall. Tap the one that matches the meaning before it lands." },
    chain: { name: "Connect the chain", blurb: "Who says it, which theme, which technique? Build chains in a row for a multiplier." },
  },

  state: null,
  frame: 0,
  wait: 0,

  // Stop any game that is running (called whenever the page changes).
  stop() {
    cancelAnimationFrame(Games.frame);
    clearTimeout(Games.wait);
    Games.state = null;
  },

  reducedMotion() {
    return typeof Celebrate !== "undefined" && Celebrate.reducedMotion();
  },

  // Which texts have enough for each game.
  textsFor(game) {
    const list = Data.texts.map((t) => t.id).filter((id) => typeof Years === "undefined" || !Years.isLocked(id));
    if (game === "sprint") return list.filter((id) => Games.sprintItems(Data.quotes, id).length >= 4);
    if (game === "rain") return [...list, "techniques"].filter((id) => Games.rainWords(id).length >= 4);
    return list.filter((id) => Games.chainItemsFor(id).length >= 4);
  },

  rainWords(textId) {
    return (textId === "techniques" ? Data.techniqueItems() : Data.wordsFor(textId)).filter((w) => w.word && w.definition);
  },

  chainItemsFor(textId) {
    return Games.chainItems(Data.quotes, Data.sets, textId, (Data.characters || {})[textId] || [], Data.techniques);
  },

  // #/play/...  parts are what comes after "play".
  route(parts) {
    const [game, textId, extra] = parts;
    if (!game) return Games.draw(Games.menu());
    if (!Games.GAMES[game]) return Games.draw(Screens.notFound());
    if (!textId) return Games.draw(Games.picker(game));
    if (!Games.textsFor(game).includes(textId)) return Games.draw(Games.picker(game));
    Games.start(game, textId, extra === "tech");
  },

  draw(html) {
    app.innerHTML = html;
    window.scrollTo(0, 0);
  },

  head(title, sub, backHref, backLabel) {
    return `
      <header class="page-head" style="--accent:${NAVY};--tint:${NAVY_TINT}">
        <div class="wrap head-inner">
          <div class="head-top">
            <a class="back" href="${backHref}" aria-label="${esc(backLabel)}">${backIcon}</a>
            <span class="head-brand">GCA Revise · Mini-games (mock-ups)</span>
          </div>
          <h1>${esc(title)}</h1>
          <p class="sub">${esc(sub)}</p>
        </div>
      </header>`;
  },

  menu() {
    const cards = Object.entries(Games.GAMES).map(([id, g]) => `
      <a class="card g-menu-card" href="#/play/${id}">
        <h2>${esc(g.name)}</h2>
        <p class="sub">${esc(g.blurb)}</p>
        <span class="pill primary g-menu-go">Play</span>
      </a>`).join("");
    return `
      ${Games.head("Mini-games", "Mock-ups to try. No points, and your progress is not changed.", "#/", "Back to home")}
      <main class="wrap" style="--accent:${NAVY};--tint:${NAVY_TINT}">
        <div class="card-grid g-menu">${cards}</div>
      </main>`;
  },

  picker(game) {
    const g = Games.GAMES[game];
    const rows = Games.textsFor(game).map((id) => {
      const t = Data.text(id);
      const best = Games.getBest(game, id);
      const pills = game === "chain"
        ? `<a class="pill primary" href="#/play/chain/${id}">Play</a><a class="pill" href="#/play/chain/${id}/tech">Play with techniques</a>`
        : `<a class="pill primary" href="#/play/${game}/${id}">Play</a>`;
      const bestTech = game === "chain" ? Games.getBest(game, id + "+tech") : 0;
      const bestText = best || bestTech ? `Best: ${best}${game === "chain" ? ` · with techniques: ${bestTech}` : ""}` : "No best yet";
      return `<section class="card"><div class="card-top"><h2>${esc(t.name)}</h2><span class="count">${esc(bestText)}</span></div><div class="pills">${pills}</div></section>`;
    }).join("");
    return `
      ${Games.head(g.name, "Choose a text. " + g.blurb, "#/play", "Back to the mini-games")}
      <main class="wrap" style="--accent:${NAVY};--tint:${NAVY_TINT}">
        <div class="card-grid">${rows || `<div class="card"><p>No texts have enough for this game yet.</p></div>`}</div>
      </main>`;
  },

  // The bar at the top of a game: back, name, time left and score.
  bar(name, textId) {
    return `
      <div class="g-bar">
        <a class="back-sq g-back" href="#/play/${Games.state.game}" aria-label="Stop and choose another text">${backIcon}</a>
        <div class="g-bar-name"><strong>${esc(name)}</strong><span>${esc(Data.text(textId).name)}</span></div>
        <div class="g-stat" id="g-time-box"><span class="g-stat-num" id="g-time"></span><span class="g-stat-label" id="g-time-label">seconds</span></div>
        <div class="g-stat"><span class="g-stat-num" id="g-score">0</span><span class="g-stat-label">score</span></div>
        <button type="button" class="g-pause-btn" data-g="pause" aria-label="Pause">II</button>
      </div>`;
  },

  pausedLayer() {
    return `<div class="g-paused" id="g-paused" hidden><div class="g-paused-box"><h2>Paused</h2><button type="button" class="check-btn" data-g="resume">Carry on</button></div></div>`;
  },

  start(game, textId, withTech) {
    Games.stop();
    const s = Games.state = { game, textId, withTech, score: 0, paused: false, over: false, last: performance.now() };
    if (game === "sprint") Games.startSprint(s);
    else if (game === "rain") Games.startRain(s);
    else Games.startChain(s);
    Games.frame = requestAnimationFrame(Games.loop);
  },

  // One animation frame: count the time down (not while paused) and move the rain.
  loop() {
    const s = Games.state;
    if (!s || s.over) return;
    const now = performance.now();
    const dt = Math.max(0, Math.min(0.1, (now - s.last) / 1000));
    s.last = now;
    if (!s.paused) {
      if (s.timeLeft !== undefined) {
        s.timeLeft -= dt;
        const el = document.getElementById("g-time");
        if (el) el.textContent = Math.max(0, Math.ceil(s.timeLeft));
        if (s.timeLeft <= 0) return Games.finish();
      }
      if (s.game === "rain") Games.rainStep(s, dt);
    }
    if (Games.state === s && !s.over) Games.frame = requestAnimationFrame(Games.loop);
  },

  pause(on) {
    const s = Games.state;
    if (!s || s.over) return;
    s.paused = on;
    const layer = document.getElementById("g-paused");
    if (layer) layer.hidden = !on;
    if (!on && s.game === "sprint") { const i = document.getElementById("g-answer"); if (i) i.focus(); }
  },

  setScore(n) {
    Games.state.score = n;
    const el = document.getElementById("g-score");
    if (el) el.textContent = n;
  },

  // ---- Quote Sprint ----
  startSprint(s) {
    s.items = Engine.shuffle(Games.sprintItems(Data.quotes, s.textId));
    s.at = -1;
    s.missed = [];
    s.timeLeft = Games.SPRINT_SECONDS;
    Games.draw(`
      <div class="g-screen">
        ${Games.bar("Quote Sprint", s.textId)}
        <main class="wrap g-main">
          <section class="q-card">
            <span class="q-label">Type the missing word</span>
            <p class="q-text g-quote" id="g-quote"></p>
            <span class="text-pill tag-pill" id="g-where"></span>
          </section>
          <form class="answer" id="g-sprint-form" autocomplete="off">
            <label for="g-answer">The missing word</label>
            <div class="g-answer-row">
              <input id="g-answer" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go">
              <button type="submit" class="check-btn">Check</button>
            </div>
            <p class="g-msg" id="g-msg" aria-live="polite"></p>
            <button type="button" class="pill g-skip" data-g="skip">Skip this quote</button>
          </form>
        </main>
        ${Games.pausedLayer()}
      </div>`);
    Games.nextSprint();
  },

  nextSprint() {
    const s = Games.state;
    s.at = (s.at + 1) % s.items.length;
    const item = s.items[s.at];
    document.getElementById("g-quote").innerHTML = "“" + item.pieces
      .map((p) => (p.gap ? `<span class="g-gap" aria-label="missing word">${"_".repeat(Math.max(4, p.text.length))}</span>` : esc(p.text))).join("") + "”";
    const who = Games.whoOf(item.quote), where = Data.quoteWhere(item.quote);
    const label = [item.quote.text === "power-conflict" ? "" : who, where].filter(Boolean).join(" · ");
    const pill = document.getElementById("g-where");
    pill.textContent = label;
    pill.hidden = !label;
    const input = document.getElementById("g-answer");
    input.value = "";
    input.focus();
  },

  sprintCheck() {
    const s = Games.state;
    const input = document.getElementById("g-answer");
    const msg = document.getElementById("g-msg");
    if (!input.value.trim()) return input.focus();
    const item = s.items[s.at];
    if (Games.checkGap(input.value, item.answer)) {
      Games.setScore(s.score + 1);
      if (typeof Sound !== "undefined") Sound.ding();
      msg.textContent = "Yes! “" + item.answer + "”";
      msg.className = "g-msg g-ok";
      Games.nextSprint();
    } else {
      msg.textContent = "Not quite. Try again, or skip.";
      msg.className = "g-msg g-no";
      Games.shake(input);
      input.select();
    }
  },

  sprintSkip() {
    const s = Games.state;
    const item = s.items[s.at];
    if (!s.missed.some((m) => m.id === item.id)) s.missed.push(item);
    const msg = document.getElementById("g-msg");
    msg.textContent = "Skipped. The word was “" + item.answer + "”.";
    msg.className = "g-msg";
    Games.nextSprint();
  },

  shake(el) {
    if (Games.reducedMotion() || !el) return;
    el.classList.remove("g-shake");
    void el.offsetWidth;  // restart the animation
    el.classList.add("g-shake");
  },

  // ---- Word Rain ----
  startRain(s) {
    s.words = Games.rainWords(s.textId);
    s.lives = Games.RAIN_LIVES;
    s.caught = 0;
    s.reduced = Games.reducedMotion();
    s.lastId = null;
    s.missed = [];
    Games.draw(`
      <div class="g-screen">
        ${Games.bar("Word Rain", s.textId)}
        <main class="wrap g-main g-rain-main">
          <div class="g-lives" id="g-lives" aria-label="Lives"></div>
          <div class="g-rain" id="g-rain" aria-label="Falling words"></div>
          <section class="g-meaning" aria-live="polite"><span class="q-label">Tap the word that means</span><p id="g-meaning"></p></section>
        </main>
        ${Games.pausedLayer()}
      </div>`);
    document.getElementById("g-time-box").hidden = true;
    Games.drawLives();
    Games.newWave();
  },

  drawLives() {
    const s = Games.state;
    const el = document.getElementById("g-lives");
    el.innerHTML = Array.from({ length: Games.RAIN_LIVES }, (_, i) =>
      `<span class="g-life${i < s.lives ? "" : " lost"}" aria-hidden="true">&#9829;</span>`).join("") + `<span class="g-sr">${s.lives} lives left</span>`;
  },

  newWave() {
    const s = Games.state;
    const area = document.getElementById("g-rain");
    const wave = Games.rainWave(s.words, Math.random, s.lastId);
    s.lastId = wave.target.id;
    s.wave = { target: wave.target, drops: [], done: false };
    document.getElementById("g-meaning").textContent = wave.meaning;
    area.innerHTML = "";
    const columns = Engine.shuffle([0, 1, 2]);
    s.fall = Games.rainFallTime(s.caught, s.reduced);
    wave.labels.forEach((label, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "g-drop";
      b.dataset.g = "drop";
      b.dataset.i = i;
      b.textContent = label;
      b.style.left = `calc(${columns[i] * 33.333}% + 4px)`;
      area.appendChild(b);
      Games.fitWord(b);
      // Staggered starts so the words do not all land at once.
      s.wave.drops.push({ el: b, label, y: -60 - i * 45, right: label === wave.target.word, out: false });
    });
  },

  // Shrink a falling word until it fits its lane. If it still does not fit at 12px, the browser hyphenates it.
  fitWord(el) {
    el.style.overflowWrap = "normal";
    el.style.hyphens = "manual";
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (size > 12 && el.scrollWidth > el.clientWidth) {
      size -= 1;
      el.style.fontSize = `${size}px`;
    }
    el.style.overflowWrap = "";
    el.style.hyphens = "";
  },

  rainStep(s, dt) {
    const w = s.wave;
    if (!w || w.done) return;
    const area = document.getElementById("g-rain");
    if (!area) return;
    const floor = area.clientHeight;
    const speed = (floor + 60) / s.fall;  // pixels per second
    for (const d of w.drops) {
      if (d.out) continue;
      d.y += speed * dt;
      d.el.style.transform = `translateY(${Math.round(d.y)}px)`;
      if (d.y + d.el.offsetHeight >= floor) {
        if (d.right) return Games.rainLanded(d);
        d.out = true;
        d.el.classList.add("g-gone");
      }
    }
  },

  // The right word reached the ground: lose a life and show what it was.
  rainLanded(drop) {
    const s = Games.state;
    s.wave.done = true;
    s.missed.push(s.wave.target);
    drop.el.classList.add("g-landed");
    Games.loseLife();
    if (s.lives > 0) Games.wait = setTimeout(() => Games.state === s && Games.newWave(), 1100);
  },

  loseLife() {
    const s = Games.state;
    s.lives -= 1;
    Games.drawLives();
    if (s.lives <= 0) Games.wait = setTimeout(() => Games.state === s && Games.finish(), 700);
  },

  rainTap(el) {
    const s = Games.state;
    if (!s.wave || s.wave.done || s.paused) return;
    const d = s.wave.drops[Number(el.dataset.i)];
    if (!d || d.out || el.disabled) return;
    if (d.right) {
      s.wave.done = true;
      s.caught += 1;
      Games.setScore(s.score + 1);
      if (typeof Sound !== "undefined") Sound.ding();
      el.classList.add("g-caught");
      Games.wait = setTimeout(() => Games.state === s && Games.newWave(), 450);
    } else {
      el.disabled = true;
      el.classList.add("g-wrong");
      Games.shake(el);
      if (!s.missed.includes(s.wave.target)) s.missed.push(s.wave.target);
      Games.loseLife();
      if (s.lives <= 0) s.wave.done = true;
    }
  },

  // ---- Connect the chain ----
  startChain(s) {
    // With techniques: use only quotes that have a labelled technique (when there are enough), so every chain has 3 links.
    const all = Games.chainItemsFor(s.textId);
    const withTech = all.filter((i) => i.techs.length);
    s.items = Engine.shuffle(s.withTech && withTech.length >= 4 ? withTech : all).slice(0, Games.CHAIN_LENGTH);
    s.techOptions = s.withTech ? QuoteTools.techOptionsFor(Data.techniques) : null;
    s.at = -1;
    s.chain = { score: 0, row: 0, best: 0 };
    s.complete = 0;
    s.timeLeft = Games.CHAIN_SECONDS;
    s.wrong = [];
    Games.draw(`
      <div class="g-screen">
        ${Games.bar("Connect the chain", s.textId)}
        <main class="wrap g-main">
          <div class="g-chain-top"><span class="chip" id="g-chain-count"></span><span class="chip g-mult" id="g-mult"></span></div>
          <section class="q-card">
            <span class="q-label">The quote</span>
            <p class="q-text g-quote" id="g-quote"></p>
          </section>
          <ol class="g-links" id="g-links"></ol>
          <section class="g-ask">
            <p class="g-question" id="g-question"></p>
            <div class="g-options" id="g-options"></div>
            <p class="g-msg" id="g-msg" aria-live="polite"></p>
          </section>
        </main>
        ${Games.pausedLayer()}
      </div>`);
    Games.nextChain();
  },

  nextChain() {
    const s = Games.state;
    s.at += 1;
    if (s.at >= s.items.length) return Games.finish();
    const item = s.items[s.at];
    s.links = Games.chainLinks(item, s.techOptions);
    s.step = 0;
    s.allRight = true;
    s.busy = false;
    document.getElementById("g-quote").textContent = "“" + item.quote.quote + "”";
    document.getElementById("g-chain-count").textContent = `Chain ${s.at + 1} of ${s.items.length}`;
    document.getElementById("g-msg").textContent = "";
    Games.drawMultiplier();
    Games.drawLinks();
    Games.drawAsk();
  },

  drawMultiplier() {
    const s = Games.state;
    const next = Games.multiplier(s.chain.row + 1);
    document.getElementById("g-mult").textContent = `Next chain ×${next}`;
  },

  drawLinks() {
    const s = Games.state;
    document.getElementById("g-links").innerHTML = s.links.map((l, i) => {
      const state = i < s.step ? (l.got ? "ok" : "no") : i === s.step ? "now" : "";
      const text = i < s.step ? esc(l.answer) : esc(l.question);
      return `<li class="g-link ${state}">${text}</li>`;
    }).join("");
  },

  drawAsk() {
    const s = Games.state;
    const link = s.links[s.step];
    document.getElementById("g-question").textContent = link.question;
    document.getElementById("g-options").innerHTML = link.options.map((o, i) =>
      `<button type="button" class="g-option" data-g="option" data-i="${i}"><span class="g-key">${i + 1}</span>${esc(o)}</button>`).join("");
  },

  chainPick(index) {
    const s = Games.state;
    if (s.busy || s.paused) return;
    const link = s.links[s.step];
    const picked = link.options[index];
    if (picked === undefined) return;
    const right = picked === link.answer;
    link.got = right;
    const buttons = [...document.querySelectorAll(".g-option")];
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (link.options[i] === link.answer) b.classList.add("g-right");
      else if (i === index) b.classList.add("g-wrong");
    });
    s.step += 1;
    const msg = document.getElementById("g-msg");
    if (!right) {
      // A wrong link breaks the chain: show the right answer, then move on.
      s.allRight = false;
      s.wrong.push({ quote: s.items[s.at].quote.quote, question: link.question, answer: link.answer });
      s.chain = Games.scoreChain(s.chain, false);
      msg.textContent = "Chain broken! It was “" + link.answer + "”.";
      msg.className = "g-msg g-no";
      s.step = s.links.length;
      Games.drawLinks();
      Games.drawMultiplier();
      s.busy = true;
      Games.wait = setTimeout(() => Games.state === s && Games.nextChain(), 1600);
      return;
    }
    if (typeof Sound !== "undefined") Sound.ding();
    Games.drawLinks();
    if (s.step < s.links.length) {
      s.busy = true;
      Games.wait = setTimeout(() => { if (Games.state === s) { s.busy = false; Games.drawAsk(); } }, 350);
      return;
    }
    s.chain = Games.scoreChain(s.chain, true);
    s.complete += 1;
    Games.setScore(s.chain.score);
    msg.textContent = `Chain complete! +${s.chain.gained}${s.chain.row > 1 ? ` (×${Games.multiplier(s.chain.row)})` : ""}`;
    msg.className = "g-msg g-ok";
    s.busy = true;
    Games.wait = setTimeout(() => Games.state === s && Games.nextChain(), 900);
  },

  // ---- The end of a game ----
  finish() {
    const s = Games.state;
    if (!s || s.over) return;
    s.over = true;
    cancelAnimationFrame(Games.frame);
    clearTimeout(Games.wait);
    const bestId = s.game === "chain" && s.withTech ? s.textId + "+tech" : s.textId;
    const before = Games.getBest(s.game, bestId);
    const isBest = Games.saveBest(s.game, bestId, s.score);
    if (isBest && typeof Celebrate !== "undefined") Celebrate.display("New best!", 30);
    const best = Math.max(before, s.score);
    const tiles = [[s.score, "Your score"], [best, isBest ? "New personal best!" : "Your best"]];
    if (s.game === "chain") tiles.push([s.complete, "Chains complete"], [s.chain.best, "Best run in a row"]);
    if (s.game === "rain") tiles.push([s.caught, "Words caught"]);
    let list = "";
    if (s.game === "sprint" && s.missed.length) {
      list = Games.endList("Quotes you skipped", s.missed.map((m) => [m.quote.quote, m.answer]));
    } else if (s.game === "rain" && s.missed.length) {
      list = Games.endList("Words to look at again", s.missed.map((w) => [w.word, w.definition]));
    } else if (s.game === "chain" && s.wrong.length) {
      list = Games.endList("Links to look at again", s.wrong.map((w) => [w.quote, w.question + " " + w.answer]));
    }
    Games.draw(`
      <div class="run done">
        <main class="wrap done-main">
          <div class="done-head">
            <h1>${s.game === "rain" ? "Out of lives!" : s.game === "chain" && s.timeLeft > 0 ? "All chains done!" : "Time’s up!"}</h1>
            <p>${esc(Games.GAMES[s.game].name)} · ${esc(Data.text(s.textId).name)}</p>
          </div>
          <div class="tiles">${tiles.map(([n, l]) => `<div class="tile"><span class="tile-num">${n}</span><span class="tile-label">${esc(l)}</span></div>`).join("")}</div>
          ${list}
          <div class="g-end-btns">
            <button type="button" class="done-main-btn g-again" data-g="again">Play again</button>
            <a class="pill" href="#/play/${s.game}">Choose another text</a>
            <a class="pill" href="#/play">All mini-games</a>
          </div>
          <p class="g-note">Mock-up: no points are given and your progress is not changed.</p>
        </main>
      </div>`);
  },

  endList(title, rows) {
    return `<section class="tricky g-end-list"><span class="revisit-title">${esc(title)}</span>${rows.map(([a, b]) =>
      `<div class="g-end-row"><span>${esc(a)}</span><strong>${esc(b)}</strong></div>`).join("")}</section>`;
  },
};

// Taps and clicks in the games.
document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-g]");
  if (!el || !Games.state) return;
  const what = el.dataset.g;
  if (what === "again") {
    const s = Games.state;
    Games.start(s.game, s.textId, s.withTech);
  } else if (what === "pause") Games.pause(true);
  else if (what === "resume") Games.pause(false);
  else if (Games.state.over || Games.state.paused) return;
  else if (what === "skip") Games.sprintSkip();
  else if (what === "drop") Games.rainTap(el);
  else if (what === "option") Games.chainPick(Number(el.dataset.i));
});

// Quote Sprint: the Check button or Enter.
document.addEventListener("submit", (event) => {
  if (!event.target.closest("#g-sprint-form")) return;
  event.preventDefault();
  if (Games.state && !Games.state.over && !Games.state.paused) Games.sprintCheck();
});

// Connect the chain: 1 to 4 on a keyboard picks an option.
document.addEventListener("keydown", (event) => {
  const s = Games.state;
  if (!s || s.over || s.game !== "chain" || event.ctrlKey || event.metaKey || event.altKey) return;
  const index = "1234".indexOf(event.key);
  if (index >= 0) Games.chainPick(index);
});

// Leaving the tab (or the Chromebook going to sleep) pauses the game.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) Games.pause(true);
});
