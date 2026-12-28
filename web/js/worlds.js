// Phase D: the five text worlds, behind ?new=on (.new-home).
// Each world has a picture header, an opening animation + sound (once per visit, respecting
// Sound and Reduce motion), and a winding trail of stepping stones for its sets.
const HEADER_H = 190;
const Worlds = {
  OFFSETS: [-56, -24, 16, 48, 22, -26, -54, -14, 32, 52, 14, -28, -50, -10, 34],
  _played: null,

  has(id) {
    return !!this.DEFS[id];
  },

  reduced() {
    return typeof Look !== "undefined" && Look.reduceMotion
      ? Look.reduceMotion()
      : !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  },

  playIntro(id) {
    const def = this.DEFS[id];
    if (!def) return;
    if (this._played === id) return;
    this._played = id;
    if (def.sound && typeof Sound !== "undefined") Sound.playFile(def.sound);
  },

  practiseMore(id) {
    const retired = Store.retiredIds();
    const words = Data.wordsFor(id);
    const quotes = Data.quoteItemsAll(id);
    const quotesLearned = quotes.filter((qi) => retired.has(qi.id)).length;
    const learned = words.filter((w) => retired.has(w.id)).length;
    return `
      <section class="w-more wrap">
        <h2 class="label">Practise everything</h2>
        ${Screens.modeSwitch(Store.getMode())}
        ${Screens.modelCard(id)}
        <div class="card-grid">
          ${Screens.revisitCard(id)}
          ${Screens.quotesCard(id, quotesLearned, quotes.length, retired)}
          ${Screens.modeCard("Key vocab", learned, words.length, "word", [
            ["Type it", `#/text/${id}/vocab-type`],
            ["Choose it", `#/text/${id}/vocab-choose`],
            ["Match them", `#/text/${id}/vocab-match`],
          ])}
        </div>
      </section>`;
  },



  // ---- Laptop scenes (screens 1024 px wide and up): web/worlds/wide-<id>.html, made by extract_wide_worlds.py
  // from the approved laptop mockups. The scene is 1180 px wide beside the 260 px side panel and is
  // scaled to fit the screen; the trail runs in three rows and each set gets a stone at the mockup's spots.
  isWide() {
    return typeof Look !== "undefined" && Look.isHome && (window.innerWidth || 0) >= 1024;
  },
  // A set not reached yet shows its number. (It was a padlock, but every set can be opened at any time.)
  setNumber(n) {
    return `<span class="ws-num">${n}</span>`;
  },
  // "(Acts 1–2)" stays together on one line.
  keepActs(name) {
    return name.replace(/\(Acts? [^)]*\)/, (x) => x.replace(/ /g, "\u00A0").replace(/–/g, "\u2060–\u2060"));
  },
  _wideCache: {},
  fetchWide(id) {
    if (!this._wideCache[id]) {
      this._wideCache[id] = fetch(`worlds/wide-${id}.html`)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error("wide world " + r.status))));
    }
    return this._wideCache[id];
  },
  renderWide(id) {
    this._wideShown = true;
    setTimeout(() => this.loadWide(id), 0);
    setTimeout(() => this.playIntro(id), 120);
    return `<div class="world world-wide w-${esc(id)}" data-text="${esc(id)}"></div>`;
  },
  loadWide(id) {
    const find = () => document.querySelector(`.world-wide[data-text="${id}"]`);
    if (!find()) return;
    this.fetchWide(id)
      .then((frag) => {
        const h = find();
        if (h && !h.classList.contains("is-built")) this.buildWide(h, id, frag);
      })
      .catch(() => {
        const h = find();
        if (h) h.innerHTML = `<p class="wrap">This world could not load. Go back and try again.</p>`;
      });
  },
  buildWide(host, id, frag) {
    const tpl = document.createElement("template");
    tpl.innerHTML = frag;
    const ww = tpl.content.querySelector(".ww");
    if (!ww) return;
    const src = (name) => ww.querySelector(".ww-" + name + "-src");
    const T = (name) => { const t = ww.querySelector(".ww-t-" + name); return t ? t.innerHTML : ""; };
    const headH = Number(ww.dataset.head), groundH = Number(ww.dataset.ground);
    const spots = ww.dataset.pts.split(";").map((p) => p.split(",")).filter((p) => p[2] !== "chest").map((p) => [Number(p[0]), Number(p[1])]);
    const sets = Data.setsFor(id);
    // If the number of sets ever stops matching the drawing, use the tall phone scene instead.
    if (spots.length !== sets.length) {
      this._wideShown = false;
      host.className = "world world-art w-" + id;
      host.removeAttribute("style");
      this.fetchArt(id).then((f) => this.buildArt(host, id, f));
      return;
    }
    const activeIdx = sets.findIndex((s) => !Screens.setStatus(s).complete);
    const nameLabel = (kind, setName, blurb) => {
      const name = this.keepActs(setName);
      const d = document.createElement("div");
      d.innerHTML = T(kind);
      const el = d.firstElementChild;
      if (!el) return "";
      if (kind === "now_label") { el.children[0].textContent = name; el.children[1].textContent = blurb || ""; }
      else el.textContent = name;
      return el.outerHTML;
    };
    let done = 0;
    const stones = sets.map((s, i) => {
      const st = Screens.setStatus(s);
      const isDone = st.complete;
      if (isDone) done++;
      const isCurrent = i === activeIdx || (activeIdx === -1 && i === sets.length - 1);
      const [x, y] = spots[i];
      const state = isDone ? "complete" : isCurrent ? "next" : "upcoming";
      const href = `#/text/${esc(id)}/set/${esc(s.id)}`;
      const label = esc(`${s.name} (${state})`);
      const left = x - 95;
      if (isCurrent) {
        const disc = T("now").replace(/href="[^"]*"/, `href="${href}"`).replace(/aria-label="[^"]*"/, `aria-label="${label}"`);
        return `<div class="ww-stone is-current" style="left:${left}px;top:${y - 32}px">
          ${i === activeIdx ? `<div class="ww-start" aria-hidden="true">${T("start")}</div>` : ""}
          <div class="ww-disc" style="margin-top:-4px">${disc}</div>
          <a class="ww-name" href="${href}" tabindex="-1" aria-hidden="true" style="margin-top:10px">${nameLabel("now_label", s.name, s.blurb)}</a></div>`;
      }
      const disc = isDone ? T("done") : T("lock").replace(/<svg[\s\S]*<\/svg>/, () => this.setNumber(i + 1));
      return `<div class="ww-stone ${isDone ? "is-done" : "is-future"}" style="left:${left}px;top:${y - 32}px${isDone ? "" : ";opacity:.7"}">
        <a class="ww-disc" href="${href}" aria-label="${label}">${disc}</a>
        <a class="ww-name" href="${href}" tabindex="-1" aria-hidden="true" style="margin-top:7px">${nameLabel("done_label", s.name)}</a></div>`;
    }).join("");
    host.classList.add("is-built");
    host.style.background = ww.dataset.floor;
    host.innerHTML = `
      <div class="ww-band" style="background:${ww.dataset.floor}">
        <div class="ww-frame">
          <div class="ww-stage" style="height:${headH + groundH}px;background:${ww.dataset.floor}">
            ${src("defs").innerHTML}
            ${src("head").innerHTML}
            <div class="ww-ground" style="height:${groundH}px">${src("ground").innerHTML}${stones}</div>
            ${src("over").innerHTML}
          </div>
        </div>
      </div>
      ${this.practiseMore(id)}`;
    const pill = host.querySelector(".ww-done");
    if (pill) pill.textContent = `${done} of ${sets.length} sets done`;
    const style = ww.querySelector("style");
    if (style) host.appendChild(style);
    host.dataset.h = headH + groundH;
    this.fitWide(host);
  },
  fitWide(host) {
    const frame = host && host.querySelector(".ww-frame");
    const stage = host && host.querySelector(".ww-stage");
    if (!frame || !stage) return;
    const z = Math.min(Math.max(((document.documentElement.clientWidth || 1440) - 260) / 1180, 0.6), 1.3);
    stage.style.zoom = z;
    frame.style.width = Math.round(1180 * z) + "px";
  },

  // ---- Real artwork (web/worlds/<id>.html, copied from the mockups by extract_world_art.py).
  // A world listed in ART is drawn from that file; the old simple drawings below are used for the rest.
  ART: new Set(["macbeth", "jekyll-hyde", "inspector", "frankenstein", "power-conflict"]),
  _artCache: {},

  isArt(id) {
    return this.ART.has(id);
  },

  fetchArt(id) {
    if (!this._artCache[id]) {
      this._artCache[id] = fetch(`worlds/${id}.html`)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error("world art " + r.status))));
    }
    return this._artCache[id];
  },

  // The stepping stones, laid out like the mockup (side-to-side steps from the mockup, one stone per set).
  artTrail(textId, offsets, icons) {
    const sets = Data.setsFor(textId);
    const activeIdx = sets.findIndex((s) => !Screens.setStatus(s).complete);
    let n = 0;
    return sets.map((s, i) => {
      const st = Screens.setStatus(s);
      const isDone = st.complete;
      const isCurrent = i === activeIdx || (activeIdx === -1 && i === sets.length - 1);
      const showStart = i === activeIdx;
      const off = offsets[n % offsets.length];
      n++;
      const cls = isDone ? "is-done" : isCurrent ? "is-current" : "is-future";
      const icon = isDone ? icons.done : isCurrent ? icons.play : this.setNumber(i + 1);
      const state = isDone ? "complete" : isCurrent ? "next" : "upcoming";
      return `
        <div class="ws-step${i === 2 ? " is-slot" : ""}" style="margin-left:${off}px">
          ${showStart && i >= 2 ? `<div class="ws-start bob" aria-hidden="true">START</div>` : ""}
          <a class="ws-stone ${cls}" href="#/text/${esc(textId)}/set/${esc(s.id)}" aria-label="${esc(s.name)} (${state})">
            <span class="ws-disc">${icon || ""}</span>
            <span class="ws-text">${showStart && i < 2 ? `<span class="ws-start is-inline bob" aria-hidden="true">START</span>` : ""}<span class="ws-label">${esc(this.keepActs(s.name))}</span>${isCurrent && s.blurb ? `<span class="ws-sub">${esc(s.blurb)}</span>` : ""}</span>
          </a>
        </div>${i === 2 ? `<div class="ws-chest-gap"></div>` : ""}`;
    }).join("");
  },

  // Put the copied scene together, then spread the objects out along however many stones this text has.
  buildArt(host, id, frag) {
    const tpl = document.createElement("template");
    tpl.innerHTML = frag;
    const wa = tpl.content.querySelector(".wa");
    if (!wa) return;
    const src = (name) => wa.querySelector(".wa-" + name + "-src");
    const icons = {};
    wa.querySelectorAll(".wa-icons-src template").forEach((t) => { icons[t.dataset.icon] = t.innerHTML; });
    const offsets = (wa.dataset.offsets || "40").split(",").map(Number);
    host.setAttribute("style", wa.getAttribute("style") || "");
    host.classList.add("is-built");
    const style = wa.querySelector("style");
    const bg = src("ground");
    host.innerHTML = `
      <div class="ws-frame">
        <div class="ws-stage">
          <div class="ws-defs" aria-hidden="true">${wa.querySelector(".wa-defs").innerHTML}</div>
          ${src("head").innerHTML}
          <div class="ws-ground">
            <div class="ws-art" aria-hidden="true"></div>
            <div class="ws-lamps" aria-hidden="true">${src("lamps").innerHTML}</div>
            <div class="ws-trail">${this.artTrail(id, offsets, icons)}</div>
            <div class="ws-objects" aria-hidden="true">${src("objects").innerHTML}</div>
          </div>
          <div class="ws-weather" aria-hidden="true">${src("weather").innerHTML}</div>
        </div>
      </div>
      ${this.practiseMore(id)}`;
    if (style) host.appendChild(style);
    // Lay the scene out: the mockup's trail is 560 px tall; stretch the positions to fit this text's trail.
    const stage = host.querySelector(".ws-stage");
    const ground = host.querySelector(".ws-ground");
    const trail = host.querySelector(".ws-trail");
    const ref = Number(wa.dataset.refTrail) || 560;
    const k = Math.max(1, (trail.offsetHeight + 18) / ref);
    const groundH = Math.round(654 * k);
    ground.style.height = groundH + "px";
    ground.querySelectorAll("[data-y]").forEach((el) => {
      el.style.top = Math.round(Number(el.dataset.y) * k) + "px";
    });
    const art = host.querySelector(".ws-art");
    const tiles = Math.ceil(groundH / 654);
    const bgSvg = bg ? bg.innerHTML : "";
    let html = "";
    for (let t = 0; t < tiles; t++) {
      // The first picture is the real one; the extra ones (for longer trails) are the same picture
      // flipped, so the join cannot be seen. Their one-off animation classes are dropped.
      const tile = t === 0 ? bgSvg : bgSvg.replace(/\sclass="[^"]*"/g, "");
      html += `<div class="ws-tile${t % 2 ? " is-flip" : ""}" style="top:${t * 654}px">${tile}</div>`;
    }
    art.innerHTML = html;
    stage.style.setProperty("--wa-h", HEADER_H + groundH + "px");
    this.alignToPath(host);
    this.avoidObjects(host);
    this.alignToPath(host);
    this.avoidObjects(host);
    // Text in the new fonts can change the stones' heights once the fonts arrive, so line up again then.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { this.avoidObjects(host); this.alignToPath(host); this.avoidObjects(host); });
    this.fit(host);
  },

  // Put each stone on the path drawn in the picture (worlds whose picture has one, e.g. Macbeth and
  // Power & Conflict). The path is the thickest line in the ground picture. For each stone we find
  // where the path is at that stone's height and move the stone sideways to sit on it. Worlds with
  // no drawn path keep the mockup's side-to-side steps.
  alignToPath(host) {
    const tileSvg = host.querySelector(".ws-tile svg");
    const trail = host.querySelector(".ws-trail");
    if (!tileSvg || !trail) return;
    let path = null, widest = 0;
    tileSvg.querySelectorAll("path").forEach((p) => {
      const w = Number(p.getAttribute("stroke-width")) || 0;
      if (w > widest) { widest = w; path = p; }
    });
    if (!path || widest < 20 || !path.getTotalLength) return;
    const TILE = 654, PAD = 24, WIDTH = 390;
    const len = path.getTotalLength();
    const pts = [];
    for (let d = 0; d <= len; d += 2) {
      const pt = path.getPointAtLength(d);
      pts.push([pt.x, pt.y]);
    }
    const xAt = (y) => {
      let best = pts[0], gap = Infinity;
      for (const p of pts) {
        const g = Math.abs(p[1] - y);
        if (g < gap) { gap = g; best = p; }
      }
      return best[0];
    };
    trail.querySelectorAll(".ws-step").forEach((step) => {
      const disc = step.querySelector(".ws-disc");
      if (!disc) return;
      const y = trail.offsetTop + step.offsetTop + disc.offsetTop + disc.offsetHeight / 2;
      const t = Math.floor(y / TILE);
      let local = y - t * TILE;
      if (t % 2) local = TILE - local; // every other picture is flipped upside-down
      const cx = xAt(local);
      const left = Math.round(Math.min(Math.max(cx - PAD - disc.offsetWidth / 2, -10), WIDTH - 2 * PAD - disc.offsetWidth + 10));
      step.style.marginLeft = left + "px";
      // A stone on the right-hand side has its name on its left, so the name is not squashed.
      step.classList.toggle("is-right", cx > WIDTH * 0.55);
    });
  },

  // Keep scene objects (a throne, a portrait, a telephone...) from covering a stone's name. If an object
  // sits to the right of a name, the name is made narrower so it wraps onto more lines before the object.
  avoidObjects(host) {
    const ground = host.querySelector(".ws-ground");
    const objs = host.querySelectorAll(".ws-objects > svg, .ws-objects > img, .ws-objects > div");
    if (!ground || !objs.length) return;
    const stage = host.querySelector(".ws-stage");
    const z = parseFloat(stage && stage.style.zoom) || 1;
    const g = ground.getBoundingClientRect();
    const rel = (el) => {
      const r = el.getBoundingClientRect();
      return { l: (r.left - g.left) / z, r: (r.right - g.left) / z, t: (r.top - g.top) / z, b: (r.bottom - g.top) / z };
    };
    host.querySelectorAll(".ws-step").forEach((step) => {
      const text = step.querySelector(".ws-text");
      if (!text) return;
      text.style.maxWidth = "";
      if (step.classList.contains("is-right")) return;
      const t = rel(text);
      let limit = 150;
      objs.forEach((o) => {
        const r = rel(o);
        const overlapsHeight = r.b > t.t + 2 && r.t < t.b - 2;
        if (overlapsHeight && r.l > t.l && r.l < t.l + 150 + 4 && r.r > t.l) {
          limit = Math.min(limit, Math.floor(r.l - t.l - 6));
        }
      });
      if (limit < 150) text.style.maxWidth = Math.max(limit, 64) + "px";
    });
  },

  // Phone screens are not all 390 px wide: scale the whole scene to fit (up to a sensible size).
  fit(host) {
    const frame = host && host.querySelector(".ws-frame");
    const stage = host && host.querySelector(".ws-stage");
    if (!frame || !stage) return;
    const w = Math.min(Math.max(window.innerWidth || 390, 320), 480);
    const z = w / 390;
    stage.style.zoom = z;
    frame.style.width = Math.round(390 * z) + "px";
  },

  loadArt(id) {
    const host = document.querySelector(`.world-art[data-text="${id}"]`);
    if (!host) return;
    this.fetchArt(id)
      .then((frag) => {
        const h = document.querySelector(`.world-art[data-text="${id}"]`);
        if (h && !h.classList.contains("is-built")) this.buildArt(h, id, frag);
      })
      .catch(() => {
        const h = document.querySelector(`.world-art[data-text="${id}"]`);
        if (h) h.innerHTML = `<p class="wrap">This world could not load. Go back and try again.</p>`;
      });
  },

  renderArt(id) {
    this._wideShown = false;
    setTimeout(() => this.loadArt(id), 0);
    setTimeout(() => this.playIntro(id), 120);
    return `<div class="world world-art w-${esc(id)}" data-text="${esc(id)}"></div>`;
  },

  render(id) {
    const t = Data.text(id);
    const def = this.DEFS[id];
    if (!t || !def) return "";
    if (typeof WorldScenes !== "undefined" && WorldScenes.on(id)) return WorldScenes.render(id);
    return this.isWide() ? this.renderWide(id) : this.renderArt(id);
  },

  DEFS: {
    macbeth: { quote: "Fair is foul, and foul is fair.", sound: "thunder" },
    "jekyll-hyde": { quote: "Man is not truly one, but truly two.", sound: "hooves" },
    inspector: { quote: "We are members of one body.", sound: "phone" },
    frankenstein: { quote: "Beware; for I am fearless, and therefore powerful.", sound: "ice" },
    "power-conflict": { quote: "Look on my Works, ye Mighty, and despair!", sound: "drums" },
  },
};

window.addEventListener("resize", () => {
  Worlds.fit(document.querySelector(".world-art.is-built"));
  Worlds.fitWide(document.querySelector(".world-wide.is-built"));
  // Crossing between phone and laptop width swaps the scene.
  const onWorld = document.querySelector(".world-art, .world-wide, .world-scene");
  if (onWorld && Worlds.isWide() !== Worlds._wideShown && typeof route === "function") route();
});
