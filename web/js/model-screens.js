// "Complete the paragraph": a teacher's model paragraph with some words blanked. The student types the gaps.
// Nothing here is saved; it is practice for reading and using the key words.
Object.assign(Screens, {
  // The card on a text's page listing the model paragraphs to complete (nothing if there are none).
  modelCard(textId) {
    const models = Data.models.filter((m) => m.text === textId && !m.core);
    if (!models.length) return "";
    const links = models.map((m) =>
      `<a class="pill" href="#/text/${textId}/model/${m.id}">${esc(m.title)}</a>`).join("");
    return `
      <section class="card">
        <div class="card-top"><h2>Model paragraphs</h2></div>
        <p class="level-hint">Read a model, then type the missing words.</p>
        <div class="pills">${links}</div>
      </section>`;
  },

  // `lesson` (optional) is the set's lesson step: then the page is a step, and finishing it moves the lesson on.
  modelGaps(textId, modelId, lesson = null) {
    const t = Data.text(textId);
    const m = Data.models.find((x) => x.id === modelId && x.text === textId);
    if (!t || !m) return Screens.notFound();
    const look = TEXT_LOOK[textId];
    let n = 0;
    const parts = m.parts.map((p) => {
      const body = p.pieces.map((piece) => {
        if (!("gap" in piece)) return esc(piece.text);
        const size = Math.max(piece.gap.length + 1, 4);
        return `<input class="gap-input" type="text" data-answer="${esc(piece.gap)}" size="${size}" aria-label="Gap ${++n}"
          autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">`;
      }).join("");
      return `<p class="model-part">${p.label ? `<span class="model-label">${esc(p.label)}</span>` : ""}${body}</p>`;
    }).join("");
    const bank = m.gaps.slice().sort((a, b) => a.localeCompare(b)).map((w) => `<button type="button" class="bank-word" data-word="${esc(w)}" aria-pressed="false">${esc(w)}</button>`).join("");
    return `
      ${Screens.pageHead("Complete the paragraph", (lesson && lesson.modelNote ? lesson.modelNote + ": " : "") + m.title, look.colour, look.tint, lesson ? `#/text/${textId}/set/${lesson.setId}` : "#/")}
      <main class="wrap" data-text="${esc(textId)}" style="--accent:${look.colour};--tint:${look.tint}">
        <form id="model-form" class="model-box model-gaps" autocomplete="off"${lesson ? " data-lesson" : ""}>
          <p class="model-title">Word bank (alphabetical, each used once)</p>
          <p class="bank-help">Type into the gaps, or drag a word into a gap, or tap a word and then tap a gap. Double-tap a gap to empty it.</p>
          <p class="word-bank">${bank}</p>
          ${parts}
          ${m.core ? `<p class="bank-help">${esc(Screens.CORE_NOTE)}</p>` : ""}
          <p id="model-result" class="model-result" role="status"></p>
          <div class="model-actions">
            <button type="submit" class="check-btn">Check</button>
            <button type="button" class="pill" data-model-show>Give up and reveal answers</button>
            ${lesson
              ? `<button type="button" class="check-btn is-right" data-model-continue hidden>Finish this step</button>
                 <a class="pill" href="#/text/${textId}/set/${lesson.setId}">Back to the set</a>`
              : `<a class="pill" href="#/text/${textId}">Back to ${esc(t.name)}</a>`}
          </div>
        </form>
      </main>`;
  },

  CORE_NOTE: "Your own paragraph also needs a Point at the start and a Link at the end.",

  // "Build it": the evidence is given; the student taps the phrases of the analysis into order.
  // Two decoy phrases do not belong. Nothing is scored; the step is done when the order is right.
  newBuild(model) {
    const right = model.tiles.map((text, i) => ({ id: "t" + i, text, decoy: false }));
    const wrong = model.decoys.map((text, i) => ({ id: "d" + i, text, decoy: true }));
    return { bank: Engine.shuffle(right.concat(wrong)), order: right.map((x) => x.id), chosen: [], status: "", msg: "" };
  },

  buildScreen(run) {
    const m = run.model;
    const b = run.build;
    const lesson = run.lesson;
    const look = TEXT_LOOK[run.textId];
    const byId = Object.fromEntries(b.bank.map((x) => [x.id, x]));
    const evidence = m.parts[0];
    const analysis = m.parts[m.parts.length - 1];
    const locked = b.status === "right" || b.status === "shown";
    const marks = b.status === "wrong" || b.status === "decoy";
    const placed = b.chosen.map((id, i) => {
      const x = byId[id];
      const cls = locked ? " ok" : marks ? (x.decoy || b.order[i] !== id ? " bad" : " ok") : "";
      return `<button type="button" class="build-tile placed${cls}" data-build-tile="${id}"${locked ? " disabled" : ""}>${esc(x.text)}</button>`;
    }).join("");
    const bank = b.bank.filter((x) => !b.chosen.includes(x.id))
      .map((x) => `<button type="button" class="build-tile" data-build-tile="${x.id}"${locked ? " disabled" : ""}>${esc(x.text)}</button>`).join("");
    const title = (lesson.modelNote ? lesson.modelNote + ": " : "") + m.title;
    return `
      ${Screens.pageHead("Build it", title, look.colour, look.tint, `#/text/${run.textId}/set/${lesson.setId}`)}
      <main class="wrap" data-text="${esc(run.textId)}" style="--accent:${look.colour};--tint:${look.tint}">
        <section class="model-box build-box">
          <p class="model-title">${esc(evidence.label || "Evidence")}</p>
          <p class="model-part">${esc(evidence.text)}</p>
          <p class="model-title">${esc(analysis.label || "Analysis")}: tap the phrases in order</p>
          <p class="bank-help">Work through the quote from left to right. Two of the phrases do not belong.</p>
          <div class="build-tray${locked && b.status === "right" ? " is-right" : ""}" aria-label="Your analysis so far">${placed || `<span class="build-empty">Tap a phrase below to start</span>`}</div>
          <div class="build-bank" aria-label="Phrases to choose from">${bank}</div>
          <p class="bank-help">${esc(Screens.CORE_NOTE)}</p>
          <p id="build-result" class="model-result" role="status">${esc(b.msg)}</p>
          <div class="model-actions">
            ${locked ? "" : `<button type="button" class="check-btn" data-build-check>Check</button>
            <button type="button" class="pill" data-build-show>Give up and reveal the answer</button>`}
            ${b.status === "right" ? `<button type="button" class="check-btn is-right" data-build-continue>Finish this step</button>` : ""}
            ${b.status === "shown" ? `<button type="button" class="check-btn" data-build-reset>Try again</button>` : ""}
            <a class="pill" href="#/text/${run.textId}/set/${lesson.setId}">Back to the set</a>
          </div>
        </section>
      </main>`;
  },
});

app.addEventListener("submit", (event) => {
  const form = event.target.closest("#model-form");
  if (!form) return;
  event.preventDefault();
  if (form.dataset.shown) return;  // answers were revealed: no checking after that
  const inputs = [...form.querySelectorAll(".gap-input")];
  let right = 0;
  let firstBad = null;
  for (const input of inputs) {
    const typed = input.value;
    const answer = input.dataset.answer;
    const ok = Engine.isCorrect(typed, answer);
    const near = !ok && Engine.isNear(typed, answer);
    const blank = !typed.trim();
    input.classList.toggle("gap-ok", ok);
    input.classList.toggle("gap-near", near);
    input.classList.toggle("gap-bad", !ok && !near && !blank);
    input.readOnly = ok;
    if (ok) right++;
    else if (!firstBad) firstBad = input;
  }
  const result = form.querySelector("#model-result");
  result.textContent = right === inputs.length
    ? `All ${inputs.length} right. Well done! Read the whole paragraph once more, out loud if you can.`
    : `${right} of ${inputs.length} right. Fill any empty gaps and fix the red and orange ones (orange means almost: check the spelling), then check again.`;
  if (firstBad) firstBad.focus();
  // In a lesson, getting every gap right finishes the step.
  if (right !== inputs.length) return;
  // Nothing left to check or reveal, so those buttons go and the one useful next step comes first.
  form.querySelector(".check-btn:not([data-model-continue])").hidden = true;
  form.querySelector("[data-model-show]").hidden = true;
  const back = form.querySelector(".model-actions .pill:not([data-model-show])");
  const cont = form.querySelector("[data-model-continue]");
  if (cont) cont.hidden = false;
  else back.classList.add("primary");
  (cont || back).focus({ preventScroll: true });
});

const lessonNote = (form) => form.hasAttribute("data-lesson");

app.addEventListener("click", (event) => {
  if (event.target.closest("[data-model-continue]")) {
    finishModelStep();
    return;
  }
  const show = event.target.closest("[data-model-show]");
  if (!show) return;
  const form = show.closest("#model-form");
  form.dataset.shown = "yes";  // answers were revealed, so this try cannot finish a lesson step
  for (const input of form.querySelectorAll(".gap-input")) {
    if (!Engine.isCorrect(input.value, input.dataset.answer)) input.value = input.dataset.answer;
    input.classList.remove("gap-bad", "gap-near");
    input.classList.add("gap-ok");
    input.readOnly = true;
  }
  form.querySelector("#model-result").textContent = lessonNote(form)
    ? "Here are the answers. This step is still to do, so read the paragraph through and come back to try it again."
    : "Here are the answers. Read the paragraph through, then try again another day.";
  // No more checking: the Check and reveal buttons give way to the way back.
  form.querySelector(".check-btn:not([data-model-continue])").hidden = true;
  show.hidden = true;
  const cont = form.querySelector("[data-model-continue]");
  if (cont) cont.hidden = true;
  form.querySelector(".model-actions .pill:not([data-model-show])").classList.add("primary");
});

// The word bank: drag a word into a gap, or tap a word and then tap a gap. Typing in a gap still works.
(function () {
  let selected = null;
  let drag = null;
  let justDragged = false;

  const free = (chip) => chip && chip.classList.remove("used");
  // (aria-pressed tells screen readers which word is picked.)
  const choose = (chip) => {
    if (selected) { selected.classList.remove("picked"); selected.setAttribute("aria-pressed", "false"); }
    selected = chip;
    if (chip) { chip.classList.add("picked"); chip.setAttribute("aria-pressed", "true"); }
  };
  // Put a bank word in a gap. The gap's old word goes back to the bank; so does this word's old gap.
  const place = (chip, input) => {
    if (!chip || !input || input.readOnly) return;
    const form = input.closest("#model-form");
    free(input._chip);
    for (const other of form.querySelectorAll(".gap-input")) {
      if (other !== input && other._chip === chip) { other.value = ""; other._chip = null; other.classList.remove("gap-bad", "gap-near"); }
    }
    input.value = chip.dataset.word;
    input._chip = chip;
    input.classList.remove("gap-bad", "gap-near");
    chip.classList.add("used");
    choose(null);
  };
  // The gap being touched: the one the dragged word overlaps most (a little slack all round), so the word
  // drops in when it touches any part of the gap, not just when the pointer is exactly on it.
  const SLACK = 8;
  const gapAt = (ghost, x, y) => {
    const box = ghost ? ghost.getBoundingClientRect() : { left: x, right: x, top: y, bottom: y };
    let best = null, bestArea = -1, bestDist = Infinity;
    for (const g of app.querySelectorAll(".gap-input")) {
      if (g.readOnly) continue;
      const r = g.getBoundingClientRect();
      const w = Math.min(box.right, r.right + SLACK) - Math.max(box.left, r.left - SLACK);
      const h = Math.min(box.bottom, r.bottom + SLACK) - Math.max(box.top, r.top - SLACK);
      if (w < 0 || h < 0) continue;
      const area = w * h;
      const dist = Math.hypot((box.left + box.right) / 2 - (r.left + r.right) / 2, (box.top + box.bottom) / 2 - (r.top + r.bottom) / 2);
      if (area > bestArea || (area === bestArea && dist < bestDist)) { best = g; bestArea = area; bestDist = dist; }
    }
    return best;
  };
  const overGap = (ghost, x, y) => {
    for (const g of app.querySelectorAll(".gap-over")) g.classList.remove("gap-over");
    const g = gapAt(ghost, x, y);
    if (g) g.classList.add("gap-over");
  };

  app.addEventListener("pointerdown", (event) => {
    const chip = event.target.closest(".bank-word");
    if (chip && !chip.classList.contains("used") && event.button === 0) {
      drag = { chip, x: event.clientX, y: event.clientY, ghost: null, id: event.pointerId };
      return;
    }
    // A word picked on an earlier paragraph (now gone from the page) is forgotten, so it is never
    // dropped into this paragraph's gaps.
    if (selected && !selected.isConnected) selected = null;
    // A word is picked and a gap is tapped: fill it (and keep the keyboard closed).
    const input = event.target.closest(".gap-input");
    if (input && selected && !input.readOnly) {
      event.preventDefault();
      place(selected, input);
    }
  });

  document.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
      drag.ghost = document.createElement("div");
      drag.ghost.className = "bank-ghost";
      drag.ghost.textContent = drag.chip.dataset.word;
      document.body.appendChild(drag.ghost);
      drag.chip.classList.add("dragging");
    }
    drag.ghost.style.left = event.clientX + "px";
    drag.ghost.style.top = event.clientY + "px";
    overGap(drag.ghost, event.clientX, event.clientY);
  });

  const endDrag = (event, dropped) => {
    if (!drag || event.pointerId !== drag.id) return;
    const { chip, ghost } = drag;
    drag = null;
    for (const g of app.querySelectorAll(".gap-over")) g.classList.remove("gap-over");
    if (!ghost) return;  // it was a tap: the click handler deals with it
    const target = dropped ? gapAt(ghost, event.clientX, event.clientY) : null;
    ghost.remove();
    chip.classList.remove("dragging");
    justDragged = true;
    setTimeout(() => { justDragged = false; }, 0);
    place(chip, target);
  };
  document.addEventListener("pointerup", (event) => endDrag(event, true));
  document.addEventListener("pointercancel", (event) => endDrag(event, false));

  app.addEventListener("click", (event) => {
    const chip = event.target.closest(".bank-word");
    if (!chip || justDragged) return;
    if (chip.classList.contains("used")) {
      // Tap a placed word to take it back out of its gap.
      for (const g of app.querySelectorAll(".gap-input")) {
        if (g._chip === chip && !g.readOnly) { g.value = ""; g._chip = null; g.classList.remove("gap-bad", "gap-near"); }
      }
      free(chip);
      return;
    }
    choose(selected === chip ? null : chip);
  });

  // Double-click or double-tap a gap to empty it (its word goes back to the bank).
  app.addEventListener("dblclick", (event) => {
    const input = event.target.closest(".gap-input");
    if (!input || input.readOnly) return;
    input.value = "";
    free(input._chip);
    input._chip = null;
    input.classList.remove("gap-bad", "gap-near");
  });

  // Typing over a placed word sends that word back to the bank.
  app.addEventListener("input", (event) => {
    const input = event.target.closest(".gap-input");
    if (input && input._chip) { free(input._chip); input._chip = null; }
  });
})();

// "Build it" buttons: tap a phrase to place it or take it back, Check, reveal, try again, finish.
app.addEventListener("click", (event) => {
  if (!run || run.kind !== "build") return;
  const b = run.build;
  const tile = event.target.closest("[data-build-tile]");
  if (tile) {
    if (b.status === "right" || b.status === "shown") return;
    const id = tile.dataset.buildTile;
    b.chosen = b.chosen.includes(id) ? b.chosen.filter((x) => x !== id) : b.chosen.concat(id);
    b.status = "";
    b.msg = "";
    drawRun(true);
    return;
  }
  if (event.target.closest("[data-build-check]")) {
    const byId = Object.fromEntries(b.bank.map((x) => [x.id, x]));
    const chosen = b.chosen.map((id) => byId[id]);
    if (!chosen.length) { b.msg = "Tap the phrases to build the analysis."; b.status = ""; }
    else if (chosen.some((x) => x.decoy)) { b.status = "decoy"; b.msg = "One of your phrases says something the quote does not support. Take it out and try again."; }
    else if (chosen.length < b.order.length) { b.status = ""; b.msg = `Keep going: ${b.order.length - chosen.length} more phrase${b.order.length - chosen.length === 1 ? "" : "s"} to add.`; }
    else if (b.chosen.every((id, i) => id === b.order[i])) { b.status = "right"; b.msg = "That is the analysis, in the right order. Well done! Read it through once more, out loud if you can."; }
    else { b.status = "wrong"; b.msg = "All the right phrases, but not in the right order. Green phrases are in the right place. Work through the quote from left to right."; }
    drawRun(true);
    return;
  }
  if (event.target.closest("[data-build-show]")) {
    b.chosen = b.order.slice();
    b.status = "shown";
    b.msg = "Here is the analysis. This step is still to do, so read it through, then try again.";
    drawRun(true);
    return;
  }
  if (event.target.closest("[data-build-reset]")) {
    Object.assign(b, { chosen: [], status: "", msg: "", bank: Engine.shuffle(b.bank) });
    drawRun(true);
    return;
  }
  if (event.target.closest("[data-build-continue]")) finishModelStep();
});
