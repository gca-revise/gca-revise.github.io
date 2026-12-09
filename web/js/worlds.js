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

  trail(textId, def) {
    const sets = Data.setsFor(textId);
    const activeIdx = sets.findIndex((s) => !Screens.setStatus(s).complete);
    const stones = sets.map((s, i) => {
      const st = Screens.setStatus(s);
      const isDone = st.complete;
      const isCurrent = i === activeIdx || (activeIdx === -1 && i === sets.length - 1);
      const x = this.OFFSETS[i % this.OFFSETS.length];
      const stateClass = isDone ? "is-done" : isCurrent ? "is-current" : "is-future";
      const icon = isDone
        ? `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>`
        : `<span class="w-num">${i + 1}</span>`;
      const startBadge = isCurrent ? `<span class="w-start">START</span>` : "";
      const prop = def.props && def.props[i] ? `<div class="w-prop ${x >= 0 ? "is-left" : "is-right"}" aria-hidden="true">${def.props[i]}</div>` : "";
      return `
        <div class="w-step" style="--wx:${x}px">
          ${prop}
          <a class="w-stone ${stateClass}" href="#/text/${esc(textId)}/set/${esc(s.id)}" aria-label="${esc(s.name)} (${isDone ? "complete" : isCurrent ? "next" : "upcoming"})">
            ${startBadge}
            <span class="w-disc">${icon}</span>
            <span class="w-label">${esc(s.name)}</span>
          </a>
        </div>`;
    }).join("");
    return `<div class="w-trail">${stones}</div>`;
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
    const nameLabel = (kind, name, blurb) => {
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
          <div class="ww-name" style="margin-top:10px">${nameLabel("now_label", s.name, s.blurb)}</div></div>`;
      }
      const disc = T(isDone ? "done" : "lock");
      return `<div class="ww-stone ${isDone ? "is-done" : "is-future"}" style="left:${left}px;top:${y - 32}px${isDone ? "" : ";opacity:.55"}">
        <a class="ww-disc" href="${href}" aria-label="${label}">${disc}</a>
        <div class="ww-name" style="margin-top:7px">${nameLabel("done_label", s.name)}</div></div>`;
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
      const icon = isDone ? icons.done : isCurrent ? icons.play : icons.lock;
      const state = isDone ? "complete" : isCurrent ? "next" : "upcoming";
      return `
        <div class="ws-step${i === 2 ? " is-slot" : ""}" style="margin-left:${off}px">
          ${showStart && i >= 2 ? `<div class="ws-start bob" aria-hidden="true">START</div>` : ""}
          <a class="ws-stone ${cls}" href="#/text/${esc(textId)}/set/${esc(s.id)}" aria-label="${esc(s.name)} (${state})">
            <span class="ws-disc">${icon || ""}</span>
            <span class="ws-text">${showStart && i < 2 ? `<span class="ws-start is-inline bob" aria-hidden="true">START</span>` : ""}<span class="ws-label">${esc(s.name)}</span>${isCurrent && s.blurb ? `<span class="ws-sub">${esc(s.blurb)}</span>` : ""}</span>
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
    if (this.isArt(id)) return this.isWide() ? this.renderWide(id) : this.renderArt(id);
    const reduce = this.reduced();
    setTimeout(() => this.playIntro(id), 120);
    return `
      <div class="world w-${esc(id)}${reduce ? " is-still" : ""}" data-text="${esc(id)}">
        <header class="w-head">
          <div class="w-sky" aria-hidden="true">${def.sky}</div>
          <div class="w-head-inner">
            <a class="w-back" href="#/" aria-label="Back to all texts">
              <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>
            </a>
            <div class="w-title-wrap">
              <h1>${esc(t.name)}</h1>
              <p class="w-quote">“${esc(def.quote)}”</p>
            </div>
          </div>
          ${def.weather || ""}
        </header>
        <div class="w-body">
          ${this.trail(id, def)}
        </div>
        ${this.practiseMore(id)}
      </div>`;
  },

  DEFS: {
    macbeth: {
      quote: "Fair is foul, and foul is fair.",
      sound: "thunder",
      sky: `
        <svg class="w-bolt" width="44" height="80" viewBox="0 0 22 40"><path d="M13 0 4 20h7l-5 20 14-26h-8l5-14z" fill="#FDE68A"/></svg>
        <svg class="w-silhouette" viewBox="0 0 390 100" preserveAspectRatio="none"><path d="M0 100V80c40-10 70-14 110-6c30 5 60 4 90-2c50-10 120-6 190 8V100z" fill="#14121F"/><path d="M210 100Q240 80 262 80L322 78Q342 82 356 100Z" fill="#07060B"/><rect x="232" y="64" width="96" height="18" fill="#07060B"/><rect x="224" y="48" width="16" height="34" fill="#07060B"/><rect x="318" y="52" width="16" height="30" fill="#07060B"/><rect x="260" y="38" width="36" height="44" fill="#07060B"/><path d="M288 26L293 12L298 26Z" fill="#07060B"/><rect x="268" y="47" width="2.2" height="5.5" fill="#FBBF24" opacity=".65"/><rect x="282" y="47" width="2.2" height="5.5" fill="#FBBF24" opacity=".65"/><rect x="275" y="58" width="2.2" height="5.5" fill="#FBBF24" opacity=".65"/></svg>`,
      weather: `<div class="w-rain" aria-hidden="true"></div><div class="w-flash" aria-hidden="true"></div>`,
      props: {
        0: `<svg width="62" height="62" viewBox="0 0 60 60"><ellipse cx="30" cy="48" rx="18" ry="12" fill="#1F2937" stroke="#475569" stroke-width="1.5"/><ellipse cx="30" cy="36" rx="14" ry="4" fill="#065F46"/><circle class="cbub" cx="25" cy="36" r="2.2" fill="#34D399"/><circle class="cbub b2" cx="33" cy="35" r="2.5" fill="#6EE7B7"/><path class="csteam s1" d="M24 30Q22 20 26 12" stroke="#94A3B8" stroke-width="2" fill="none" stroke-linecap="round"/><path class="csteam s2" d="M32 30Q34 20 30 12" stroke="#94A3B8" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
        2: `<svg width="56" height="56" viewBox="0 0 60 60"><path d="M12 42L16 20l10 10 4-14 4 14 10-10 4 22z" fill="#F59E0B" stroke="#92400E" stroke-width="2" stroke-linejoin="round"/><rect x="14" y="42" width="32" height="6" rx="2" fill="#D97706"/><circle cx="30" cy="34" r="3" fill="#C81E45"/></svg>`,
        4: `<svg width="58" height="58" viewBox="0 0 60 60"><g transform="rotate(-25 30 30)"><path d="M30 8L33 18V38H27V18Z" fill="#E2E8F0" stroke="#475569" stroke-width="1"/><path d="M30 10L32 22Q30 24 28 21Z" fill="#B91C1C"/><rect x="22" y="38" width="16" height="3.5" rx="1.5" fill="#78716C"/><rect x="28" y="41.5" width="4" height="10" fill="#451A03"/></g></svg>`,
        7: `<svg width="58" height="58" viewBox="0 0 60 60"><ellipse cx="30" cy="50" rx="15" ry="4" fill="#F59E0B" stroke="#92400E" stroke-width="1"/><rect x="25" y="22" width="10" height="26" rx="2" fill="#F5F5F4"/><path d="M30 10Q34 15 32 19Q30 21 28 19Q26 15 30 10Z" fill="#FBBF24"/></svg>`,
      },
    },

    "jekyll-hyde": {
      quote: "Man is not truly one, but truly two.",
      sound: "hooves",
      sky: `
        <div class="w-moon"></div>
        <svg class="w-silhouette" viewBox="0 0 390 120" preserveAspectRatio="none"><rect x="0" y="96" width="390" height="24" fill="#0C1A1F"/><path d="M0 96V78h28v-10h12v10h24v-14h14v14h30v-28h16v-12h12v12h16v28h36v-18h14v18h34v-20h20v20h38v-38h16v-16l6-14 6 14v16h14v38h36v-14h18v14V96z" fill="#0B1311"/><circle cx="310" cy="48" r="6" fill="#E9DFB8" opacity=".85"/><rect x="190" y="80" width="3" height="5" fill="#F2C46D" opacity=".7"/><rect x="220" y="82" width="3" height="5" fill="#F2C46D" opacity=".7"/><rect x="330" y="80" width="3" height="5" fill="#F2C46D" opacity=".7"/></svg>`,
      weather: `<div class="w-fog" aria-hidden="true"></div>`,
      props: {
        0: `<svg width="56" height="56" viewBox="0 0 60 60"><path d="M24 10h12M26 10v10l-10 18a4 4 0 0 0 3.5 6h21a4 4 0 0 0 3.5-6l-10-18V10" fill="#064E3B" stroke="#A7F3D0" stroke-width="2" stroke-linejoin="round"/><path d="M18 35h24" stroke="#34D399" stroke-width="2"/><circle cx="28" cy="40" r="2.5" fill="#6EE7B7"/><circle cx="34" cy="38" r="1.8" fill="#A7F3D0"/></svg>`,
        2: `<svg width="56" height="56" viewBox="0 0 60 60"><ellipse cx="30" cy="46" rx="18" ry="4" fill="#1E293B" stroke="#475569" stroke-width="1"/><path d="M18 44l2-24h20l2 24z" fill="#0F172A" stroke="#475569" stroke-width="1.2"/><rect x="19" y="38" width="22" height="4" fill="#059669"/></svg>`,
        5: `<svg width="56" height="56" viewBox="0 0 60 60"><rect x="14" y="10" width="32" height="40" rx="3" fill="#451A03" stroke="#92400E" stroke-width="1.5"/><circle cx="38" cy="32" r="2.5" fill="#FBBF24"/><rect x="22" y="20" width="16" height="6" rx="1" fill="#78350F"/></svg>`,
      },
    },

    inspector: {
      quote: "We are members of one body.",
      sound: "phone",
      sky: `
        <svg class="w-window" viewBox="0 0 146 130" width="132" height="118"><rect width="146" height="130" fill="#191321"/><rect x="20" y="16" width="9" height="56" fill="#2E2426"/><rect x="62" y="10" width="10" height="62" fill="#2E2426"/><rect x="106" y="20" width="9" height="52" fill="#2E2426"/><path d="M4 62L18 48v14l14-14v14l14-14v14l14-14v14l14-14v14l14-14v14l14-14v14l14-14v14l14-14v14H4z" fill="#2A1E1C"/><rect x="4" y="62" width="138" height="36" fill="#2A1E1C"/><rect x="14" y="72" width="8" height="9" fill="#FBBF24" opacity=".85"/><rect x="34" y="72" width="8" height="9" fill="#FBBF24" opacity=".85"/><rect x="74" y="72" width="8" height="9" fill="#FBBF24" opacity=".85"/><rect x="114" y="72" width="8" height="9" fill="#FBBF24" opacity=".85"/><rect x="2" y="2" width="142" height="126" fill="none" stroke="#4A3426" stroke-width="4"/></svg>`,
      weather: `<div class="w-pinklight" aria-hidden="true"></div>`,
      props: {
        0: `<svg width="56" height="56" viewBox="0 0 60 60"><path d="M26 14v10c0 3-10 5-10 12v14q0 5 5 5h18q5 0 5-5V36c0-7-10-9-10-12V14z" fill="#9F1239" stroke="#FDE68A" stroke-width="1.5"/><rect x="24" y="10" width="12" height="4" rx="1.5" fill="#FBBF24"/></svg>`,
        2: `<svg width="56" height="56" viewBox="0 0 60 60"><circle cx="30" cy="34" r="14" fill="none" stroke="#FBBF24" stroke-width="5"/><path d="M25 18l5-6 5 6-5 5z" fill="#E0F2FE" stroke="#93C5FD" stroke-width="1"/></svg>`,
        5: `<svg width="56" height="56" viewBox="0 0 60 60"><rect x="14" y="16" width="32" height="28" rx="2" fill="#F5F5F4" stroke="#78716C" stroke-width="2"/><rect x="18" y="20" width="24" height="18" fill="#A8A29E"/><circle cx="30" cy="27" r="4" fill="#57534E"/></svg>`,
        8: `<svg width="56" height="56" viewBox="0 0 60 60"><rect x="14" y="28" width="32" height="20" rx="5" fill="#1F2937" stroke="#475569" stroke-width="1.5"/><path d="M12 22q18-10 36 0" stroke="#0F172A" stroke-width="8" stroke-linecap="round" fill="none"/><circle cx="30" cy="38" r="6" fill="#334155" stroke="#94A3B8" stroke-width="1"/></svg>`,
      },
    },

    frankenstein: {
      quote: "Beware; for I am fearless, and therefore powerful.",
      sound: "ice",
      sky: `
        <div class="w-aurora"></div>
        <svg class="w-silhouette" viewBox="0 0 390 100" preserveAspectRatio="none"><circle cx="93" cy="24" r="1" fill="#E0F2FE" opacity=".8"/><circle cx="185" cy="18" r="1.2" fill="#E0F2FE" opacity=".6"/><circle cx="280" cy="28" r="1.1" fill="#E0F2FE" opacity=".75"/><circle cx="340" cy="16" r="1" fill="#E0F2FE" opacity=".8"/><path d="M0 100V72l42-22 36 16 44-30 34 26 52-18 46 28 54-38 42 32 40-14v48z" fill="#0E2A40"/><path d="M122 36l34 26v38H88l34-64z" fill="#7FA9C2" opacity=".45"/><path d="M308 34l42 32v34h-76l34-66z" fill="#CFE8F5" opacity=".35"/></svg>`,
      weather: `<div class="w-snow" aria-hidden="true"></div>`,
      props: {
        0: `<svg width="56" height="56" viewBox="0 0 60 60"><path d="M32 8L16 32h12l-2 20 16-24H30z" fill="#22D3EE" stroke="#CFFAFE" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
        3: `<svg width="56" height="56" viewBox="0 0 60 60"><rect x="14" y="14" width="32" height="34" rx="3" fill="#7C2D12" stroke="#FDBA74" stroke-width="1.5"/><path d="M22 14v34M28 24h12M28 32h10" stroke="#FDE68A" stroke-width="2" stroke-linecap="round"/></svg>`,
        6: `<svg width="56" height="56" viewBox="0 0 60 60"><circle cx="30" cy="30" r="16" fill="#0F172A" stroke="#38BDF8" stroke-width="2.5"/><path d="M30 18l4 12-4 12-4-12z" fill="#22D3EE"/></svg>`,
      },
    },

    "power-conflict": {
      quote: "Look on my Works, ye Mighty, and despair!",
      sound: "drums",
      sky: `
        <svg class="w-silhouette" viewBox="0 0 390 100" preserveAspectRatio="none"><path d="M0 100V80c50-8 110-4 170-10c70-6 140-2 220 10V100z" fill="#140E0A"/><rect x="278" y="34" width="11" height="44" fill="#2A1D12"/><rect x="302" y="36" width="11" height="42" fill="#2A1D12"/><rect x="272" y="72" width="46" height="10" rx="2" fill="#3A2818"/><path d="M40 80l14-18 14 18M70 82l10-14 10 14" stroke="#291E16" stroke-width="2.5" fill="none"/></svg>`,
      weather: `<div class="w-flare" aria-hidden="true"></div>`,
      props: {
        0: `<svg width="56" height="56" viewBox="0 0 60 60"><rect x="16" y="42" width="28" height="8" rx="2" fill="#A57C45"/><rect x="21" y="18" width="7" height="24" fill="#C9A266"/><rect x="32" y="20" width="7" height="22" fill="#C9A266"/></svg>`,
        3: `<svg width="56" height="56" viewBox="0 0 60 60"><path d="M14 36c0-11 7-18 16-18s16 7 16 18z" fill="#4D5D3B" stroke="#849B68" stroke-width="1.5"/><path d="M10 36h40" stroke="#849B68" stroke-width="3" stroke-linecap="round"/></svg>`,
        6: `<svg width="56" height="56" viewBox="0 0 60 60"><circle cx="30" cy="30" r="14" fill="#9F1239"/><circle cx="30" cy="30" r="5" fill="#1F2937"/><path d="M30 44v10" stroke="#3F6212" stroke-width="3" stroke-linecap="round"/></svg>`,
      },
    },
  },
};

window.addEventListener("resize", () => {
  Worlds.fit(document.querySelector(".world-art.is-built"));
  Worlds.fitWide(document.querySelector(".world-wide.is-built"));
  // Crossing between phone and laptop width swaps the scene.
  const onWorld = document.querySelector(".world-art, .world-wide");
  if (onWorld && Worlds.isWide() !== Worlds._wideShown && typeof route === "function") route();
});
