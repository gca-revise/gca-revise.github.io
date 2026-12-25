// "Report a mistake": a small link beside "Stop for now" on the answer screen, so students can flag a
// question that looks wrong. They pick a reason from a short list; there is nowhere to type, so no
// personal information can be sent. The database counts reports and does not record who sent them.
// Only shown to someone signed in (a report needs an account). Teachers see the list under Class results.
// Database part: supabase/migrations/20261225090000_report_a_mistake.sql.
const Report = {
  REASONS: {
    wrong: "The answer is wrong",
    mine: "My answer is right too",
    spelling: "Spelling or typing mistake",
    unclear: "It doesn’t make sense",
  },
  GAMES: {
    gap: "Fill the gap", who: "Who said it? / Which poem?", technique: "Spot the technique", meaning: "What it shows",
    finish: "Finish the quote", typegap: "Type the gap", word: "Choose the word", typeword: "Type the word",
  },
  sent: new Set(),   // what this device has reported since the page opened: one report per question
  rows: null,

  available() {
    return typeof Account !== "undefined" && !!Account.client && !!Account.user;
  },

  // Which question was asked. The same quote is used in several games, so its id alone does not say.
  gameOf(r) {
    if (r.kind === "round") return "word";   // rounds.js: the id already says which question it is (describe, below)
    const item = r.session.current;
    if (r.kind === "type") return r.game === "mfinish" ? "finish" : item.quote ? "typegap" : "typeword";
    const kind = String(item.answerId || "").split(":")[0];
    return { gap: "gap", who: "who", tech: "technique", mn: "meaning" }[kind] || "word";
  },

  // What a report says: the question and, for multiple choice, the wrong option picked. A typed answer is
  // never sent, because it could hold anything.
  details(r) {
    const picked = r.kind === "choose" && r.last && !r.last.correct && r.last.chosenId !== "__idk__" ? r.last.chosenId : "";
    return {
      item: r.session.current.id,
      game: this.gameOf(r),
      picked: String(picked || "").toLowerCase().replace(/[^a-z0-9:]+/g, "-").slice(0, 60),
    };
  },

  key(d) {
    return `${d.item}|${d.game}`;
  },

  // The link in the answer tray ("" when it should not show).
  link() {
    if (!this.available() || typeof run === "undefined" || !run || !(run.last || run.kind === "round") || !run.session.current) return "";
    if (this.sent.has(this.key(this.details(run)))) return `<span class="nl-tray-reported">Reported. Thank you.</span>`;
    return `<button type="button" class="nl-tray-report" data-report-open>Report a mistake</button>`;
  },

  panelHtml(d) {
    const buttons = Object.entries(this.REASONS)
      .filter(([id]) => id !== "mine" || d.picked)
      .map(([id, label]) => `<button type="button" class="report-reason" data-report-reason="${id}">${label}</button>`).join("");
    return `
      <div class="nl-tray-head" id="report-title">What’s wrong with it?</div>
      <div class="report-reasons" role="group" aria-labelledby="report-title">${buttons}</div>
      <p class="nl-tray-note" data-report-msg role="status">Your teacher won’t see who sent it.</p>
      <button type="button" class="nl-tray-stop report-cancel" data-report-cancel>Cancel</button>`;
  },

  // The reasons take the place of the tray's contents, which come back afterwards.
  open() {
    const inner = document.querySelector(".nl-tray-inner, .report-spot");
    if (!inner || !run) return;
    const panel = document.createElement("div");
    panel.className = `${inner.classList.contains("report-spot") ? "report-spot" : "nl-tray-inner"} report-panel`;
    panel.innerHTML = this.panelHtml(this.details(run));
    inner.hidden = true;
    inner.after(panel);
    panel.querySelector("[data-report-reason]").focus({ preventScroll: true });
    if (inner.classList.contains("report-spot")) panel.scrollIntoView({ block: "end" });   // it is at the foot of a long page
  },

  close() {
    const panel = document.querySelector(".report-panel");
    if (!panel) return;
    const inner = panel.previousElementSibling;
    panel.remove();
    inner.hidden = false;
    const link = inner.querySelector("[data-report-open]");
    const done = link && this.sent.has(this.key(this.details(run)));
    if (done) link.outerHTML = `<span class="nl-tray-reported" role="status">Reported. Thank you.</span>`;
    (done || !link ? inner.querySelector(".nl-tray-btn, .check-btn") : link).focus({ preventScroll: true });
  },

  async send(reason) {
    const panel = document.querySelector(".report-panel");
    if (!panel || !run) return;
    const d = this.details(run);
    const say = (text) => { panel.querySelector("[data-report-msg]").textContent = text; };
    const buttons = panel.querySelectorAll("[data-report-reason]");
    buttons.forEach((b) => { b.disabled = true; });
    say("Sending...");
    let ok = false;
    try {
      const { data, error } = await Account.client.rpc("report_mistake", {
        p_item: d.item, p_game: d.game, p_reason: reason, p_picked: reason === "mine" ? d.picked : "",
      });
      ok = !error && data === true;
    } catch (e) { /* no internet: said below */ }
    if (ok) this.sent.add(this.key(d));
    if (!panel.isConnected) return;   // moved on while it was sending
    if (ok) { this.close(); return; }
    buttons.forEach((b) => { b.disabled = false; });
    say("That did not send. Check your internet connection and try again.");
  },

  // ---------- Teacher: the "Reported" tab on Class results ----------

  // The question in words, from its id.
  describe(row) {
    const bare = String(row.item).replace(/^(mg|mf|mt|mn|qm|tv):/, "");
    if (bare.startsWith("rd:")) return this.describeRound(bare.slice(3));
    const entry = Data.entryFor(row.item);
    if (entry && entry.quote) {
      const t = Data.text(entry.quote.text);
      return { title: `“${entry.quote.quote}”`, where: [t && t.name, Data.quoteWhere(entry.quote)].filter(Boolean).join(", ") };
    }
    if (entry) return { title: entry.word.word, where: "Key vocab" };
    const tech = Data.techniqueItems().find((t) => t.id === bare);
    return tech ? { title: tech.word, where: "Techniques" } : { title: bare, where: "No longer on the site" };
  },

  // A question on what happens, context, analysis or message, or one of the analysis activities in a lesson.
  describeRound(id) {
    const [kind, modelId] = id.split(":");
    const model = modelId && Data.models.find((m) => m.id === modelId);
    const q = model ? { kind, text: model.text, question: model.parts[0].text } : Data.rounds.find((x) => x.id === id);
    if (!q || !Rounds.KINDS[q.kind]) return { title: id, where: "No longer on the site" };
    return { title: q.question, where: (Data.text(q.text) || {}).name || "", game: `${Rounds.KINDS[q.kind].name} (${id})` };
  },

  // The option a student said was right too, in words.
  pickedText(picked) {
    const entry = Data.entryFor(picked);
    if (entry) return entry.quote ? entry.quote.note || entry.quote.quote : entry.word.word;
    return String(picked).replace(/^[a-z]+:/, "").replace(/-/g, " ");
  },

  async fill() {
    const box = document.querySelector("[data-results]");
    if (!box) return;
    if (!this.available()) {
      box.innerHTML = `<p>Sign in with your teacher account to see reported mistakes.</p>`;
      return;
    }
    const res = await Account.client.rpc("mistake_reports");
    const now = document.querySelector("[data-results]");
    if (!now || Classes.teacherView !== "reports") return;
    if (res.error) {
      now.innerHTML = `<p>Could not load the reports. Check your internet connection and try again.</p>`;
      return;
    }
    this.rows = res.data || [];
    now.innerHTML = this.listHtml(this.rows);
  },

  listHtml(rows) {
    const line = (r) => {
      const d = this.describe(r);
      const reason = this.REASONS[r.reason] || r.reason;
      return `
        <li class="report-row">
          <div class="report-what">
            <b>${esc(d.title)}</b>
            <span class="results-email">${esc(d.where)} · ${esc(d.game || this.GAMES[r.game] || r.game)}</span>
            <span>${esc(reason)}${r.picked ? `: <b>${esc(this.pickedText(r.picked))}</b>` : ""} · ${Number(r.times) || 0} ${Number(r.times) === 1 ? "report" : "reports"}</span>
          </div>
          <button type="button" class="pill" data-report-sorted="${esc(r.id)}" data-to="${r.sorted ? "off" : "on"}">${r.sorted ? "Put back" : "Sorted"}</button>
        </li>`;
    };
    const open = rows.filter((r) => !r.sorted), sorted = rows.filter((r) => r.sorted);
    return `
      <p class="lb-note">Questions that students in any class have reported. Reports are not checked, and they do not say who sent them. Tap Sorted once you have dealt with one.</p>
      ${open.length ? `<ul class="report-list">${open.map(line).join("")}</ul>` : `<p>Nothing to look at.</p>`}
      ${sorted.length ? `<details class="report-old"><summary>Sorted (${sorted.length})</summary><ul class="report-list">${sorted.map(line).join("")}</ul></details>` : ""}`;
  },

  async setSorted(id, on) {
    const res = await Account.client.rpc("mistake_report_sorted", { p_id: Number(id), p_sorted: on });
    if (res.error || !res.data) {
      alert("Could not save that. Check your internet connection and try again.");
      return;
    }
    this.fill();
  },
};

document.addEventListener("click", (event) => {
  const on = (sel) => event.target.closest(sel);
  if (on("[data-report-open]")) { Report.open(); return; }
  if (on("[data-report-cancel]")) { Report.close(); return; }
  const reason = on("[data-report-reason]");
  if (reason) { Report.send(reason.dataset.reportReason); return; }
  const sorted = on("[data-report-sorted]");
  if (sorted) Report.setSorted(sorted.dataset.reportSorted, sorted.dataset.to === "on");
});
