// "Core knowledge" unit (on for everyone since 11 Dec 2026; ?core=off turns it off on one device; see plan-core-unit.md).
// A text's core quotes (the ones marked master, the same ones as Master it) become one extra set,
// played with the mixed lessons. The set is built here in code and is NOT in sets.csv, so the
// worlds (one stone per real set) are untouched. On unless a device has ?core=off (remembered).
const Core = {
  enabled() {
    return typeof Look !== "undefined" && Look.remember("core", "gca-core") !== "off";
  },

  idFor(textId) {
    return `${textId}-core`;
  },

  // The core set of a text, or null if it has no core quotes.
  setFor(textId) {
    const quotes = Data.quotes.filter((q) => q.text === textId && q.master).map((q) => q.id);
    if (!quotes.length) return null;
    return {
      id: Core.idFor(textId), text: textId, kind: "core", name: "Core knowledge", order: 0, teacher_checked: "no",
      blurb: "The quotes every student needs to know: say them, spot the technique, explain them.",
      quotes, vocab: [],
    };
  },

  // The set with this id, if it is a core set.
  byId(id) {
    const m = /^(.+)-core$/.exec(String(id));
    return m && Data.text(m[1]) ? Core.setFor(m[1]) : null;
  },

  // "Start here" card at the top of a text's screen.
  card(textId) {
    const set = Core.setFor(textId);
    if (!set) return "";
    const target = Mix.nextTarget(set);
    const done = target.type === "complete";
    const n = Mix.doneCount(set);   // its own count: the map's "sets done" leaves Core knowledge out
    return `<a class="card core-card" href="#/text/${textId}/set/${set.id}" style="display:block;margin:12px 16px;text-decoration:none;color:inherit">
      <div class="card-top"><h2>Start here: Core knowledge</h2><span class="count">${set.quotes.length} quotes · ${n.done} of ${n.total} activities done${done ? " ✓" : ""}</span></div>
      <p class="level-hint">${esc(set.blurb)}</p></a>`;
  },
};

// Make the core set findable like any other set, and put the card on the text screen.
(() => {
  const setById = Data.setById.bind(Data);
  Data.setById = (id) => setById(id) || (Core.enabled() ? Core.byId(id) : null) || undefined;
  const text = Screens.text;
  Screens.text = (id) => {
    const html = text.call(Screens, id);
    if (!Core.enabled() || !Core.setFor(id)) return html;
    // A scrolling world has Core knowledge on its path instead of a card above the page.
    if (typeof WorldScenes !== "undefined" && WorldScenes.on(id) && WorldScenes.DEFS[id].scroll && typeof Look !== "undefined" && Look.isHome) return html;
    const card = Core.card(id);
    return /<main[^>]*>/.test(html) ? html.replace(/<main[^>]*>/, (m) => m + card) : card + html;
  };
})();
