// World scenes: the five text pages in the cartoon style of the moving characters.
//
//  - Students see them in the texts listed in LIVE. ?worlds=on shows every finished one on that device, ?worlds=off hides them all.
//  - Each scene is a kit, like the characters: a wide picture for the top, a ground that repeats, a patch of path,
//    and separate pieces of scenery. This file lays the path under the stones, so it fits any number of sets on any screen.
//  - Pictures: web/img/worlds/<text>-hero.webp, -ground.webp, -path.webp and one for each piece of scenery.
//  - The symbolic objects (crown, daggers...) come from object-art.js.
const WorldScenes = {
  LIVE: ["macbeth", "jekyll-hyde", "inspector", "frankenstein", "power-conflict"],
  HEAD: { phone: 270, wide: 470 },
  // hero: where the building stands across the wide picture (0 to 1), so a phone can centre on it.
  // weather: the slow movement over the picture (weather()); it stops with Reduce motion.
  // edge: the dark line round the path. props: scenery pieces, with width / height. objects: names in object-art.js.
  DEFS: {
    macbeth: {
      weather: "rain", hero: 0.69, floor: "#232B2A", edge: "#2A1C16", main: "#D42A50", mainEdge: "#8F1430",
      props: { stones: [366, 288], cauldron: [247, 324], tree: [311, 309, 1.25], thistles: [285, 293], spears: [251, 312] },
      objects: ["goldcrown", "daggers", "ghost", "candle"],
      // Drawn by scroll-world.js instead of pictures: the sets come in three groups, with a line from the play between.
      // Every quotation here is one of the text's core quotes, worded exactly as in web/data/quotes.json.
      quote: "Fair is foul and foul is fair",
      scroll: [
        ["Stars hide your fires, let not light see my black and deep desires", "Macbeth, Act 1"],
        ["O full of scorpions is my mind dear wife", "Macbeth, Act 3"],
        ["Out, damned spot! out, I say!", "Lady Macbeth, Act 5"],
      ],
    },
    "jekyll-hyde": {
      weather: "fog", hero: 0.68, floor: "#1D2624", edge: "#1E1A18", main: "#0E9F6E", mainEdge: "#04603F",
      props: { lamp: [140, 418, 1.5], cab: [271, 370, 1.35], door: [292, 320, 1.2], railings: [351, 244], crate: [344, 196, 0.8] },
      objects: ["vial", "cane", "will", "carew"],
      quote: "Man is not truly one, but truly two",
      scroll: [
        ["The man trampled calmly over the child’s body", "Mr Enfield, Chapter 1"],
        ["With ape-like fury, he was… hailing down a storm of blows", "The narrator, Chapter 4"],
        ["My devil had been long caged, he came out roaring", "Dr Jekyll, Chapter 10"],
      ],
    },
    inspector: {
      weather: "glow", hero: 0.7, floor: "#3A2216", edge: "#C08A2E", main: "#D97706", mainEdge: "#8A4306",
      props: { chair: [168, 321], lamp: [179, 335, 1.4], fern: [220, 317, 1.1], clock: [124, 337, 1.4], gramophone: [223, 310] },
      objects: ["decanter", "ring", "photo", "phone", "paper"],
      quote: "We are members of one body",
      scroll: [
        ["A man has to mind his own business and look after himself and his own", "Mr Birling, Act 1"],
        ["But these girls aren’t cheap labour – they’re people", "Sheila, Act 1"],
        ["If men will not learn that lesson, then they will be taught it in fire and blood and anguish", "Inspector Goole, Act 3"],
      ],
    },
    frankenstein: {
      weather: "snow", hero: 0.71, floor: "#33475C", edge: "#22303F", main: "#0891B2", mainEdge: "#0B5468",
      props: { sledge: [333, 257], pine: [263, 328, 1.35], ice: [293, 271], hut: [344, 288, 1.15], lantern: [196, 296] },
      objects: ["oak", "book", "locket", "instruments", "fire"],
      quote: "I too can create desolation",
      scroll: [
        ["I pursued nature to her hiding places", "Victor Frankenstein, Chapter 4"],
        ["I ought to be thy Adam, but I am rather the fallen angel", "The Creature, Chapter 10"],
        ["I, like the arch-fiend, bore a hell within me", "The Creature, Chapter 16"],
      ],
    },
    "power-conflict": {
      weather: "dust", hero: 0.7, floor: "#5C3527", edge: "#3A2016", main: "#7C3AED", mainEdge: "#4C1D95",
      props: { wire: [432, 237, 0.85], poppies: [323, 294], cannon: [351, 245], sandbags: [426, 187, 0.75], kite: [260, 305, 1.1] },
      objects: ["stoneface", "portrait", "boat", "helmet", "camera"],
      quote: "Look on my Works, ye Mighty, and despair!",
      scroll: [
        ["Mind-forged manacles", "London, William Blake"],
        ["Someone had blundered", "The Charge of the Light Brigade, Alfred, Lord Tennyson"],
        ["Spasms of paper red", "Poppies, Jane Weir"],
      ],
    },
  },

  on(id) {
    const choice = typeof Look !== "undefined" ? Look.remember("worlds", "gca-worlds") : "";
    return !!this.DEFS[id] && (choice === "on" || (this.LIVE.includes(id) && choice !== "off"));
  },

  pictures(id) {
    const at = (name) => `img/worlds/${id}-${name}.webp`;
    const def = this.DEFS[id], props = Object.keys(def.props);
    if (def.scroll) return ScrollWorld.pictures(id);
    return ["hero", "ground", "path", ...props].map(at);
  },

  // Where the stones go. Phone: one below another, swinging from side to side. Laptop: three rows, there and back.
  spots(count, wide) {
    if (!wide) return Array.from({ length: count }, (_, i) => [i % 2 ? 292 : 98, 74 + i * 118]);
    const top = Math.ceil(count / 3), middle = Math.ceil((count - top) / 2);
    const rows = [top, middle, count - top - middle];
    const spots = [];
    rows.forEach((n, r) => {
      for (let i = 0; i < n; i++) {
        const x = n === 1 ? 590 : 150 + (i * 880) / (n - 1);
        spots.push([Math.round(r === 1 ? 1180 - x : x), 95 + r * 320 + (i % 2 ? 40 : 0)]);
      }
    });
    return spots;
  },

  groundHeight(count, wide) {
    return wide ? 1010 : 74 + (count - 1) * 118 + 110;
  },

  // How many sets each group holds: as even as possible, earlier groups first.
  parts(count, n) {
    return Array.from({ length: n }, (_, i) => Math.ceil((count - i) / n));
  },

  scrollScene(id) {
    const def = this.DEFS[id], quotes = def.scroll;
    const sets = Data.setsFor(id), done = sets.filter((s) => Screens.setStatus(s).complete).length;
    const active = sets.findIndex((s) => !Screens.setStatus(s).complete);
    // Core knowledge is the first step on the path (core.js leaves its card off these pages).
    const core = typeof Core !== "undefined" && Core.enabled() ? Core.setFor(id) : null;
    const coreDone = !!core && Mix.nextTarget(core).type === "complete";
    const startAtCore = !!core && !coreDone;
    const stone = (s, state, face, start, blurb) => `<a class="sw-set is-${state}${s.kind === "core" ? " is-core" : ""}" href="#/text/${esc(id)}/set/${esc(s.id)}" aria-label="${esc(s.name)} (${state})">
          <span class="sw-disc" aria-hidden="true">${face}</span>
          <span class="sw-name" aria-hidden="true">${start ? `<b>START</b>` : ""}<span>${esc(Worlds.keepActs(s.name))}</span>${blurb ? `<small>${esc(blurb)}</small>` : ""}</span></a>`;
    let i = 0;
    const groups = this.parts(sets.length, quotes.length).map((n, g) => {
      const stones = sets.slice(i, i + n).map((s) => {
        const at = i++;
        const complete = Screens.setStatus(s).complete;
        const current = !startAtCore && (at === active || (active === -1 && at === sets.length - 1));
        const state = complete ? "complete" : current ? "next" : "upcoming";
        return stone(s, state, complete ? "✓" : at + 1, current && at === active, current ? s.blurb : "");
      }).join("");
      const [words, who] = quotes[g];
      const first = g === 0 && core ? stone(core, coreDone ? "complete" : "next", coreDone ? "✓" : "★", startAtCore, core.blurb) : "";
      return `<div class="sw-sets">${first}${stones}</div><blockquote class="sw-quote">“${esc(words)}”<small>${esc(who)}</small></blockquote>`;
    }).join("");
    setTimeout(() => {
      const host = document.querySelector(`.world-scroll[data-text="${id}"]`);
      if (host) ScrollWorld.start(host);
      Worlds.playIntro(id);
    }, 0);
    return `<div class="world world-scroll w-${esc(id)}" data-text="${esc(id)}" style="--sc-main:${def.main};--sc-main-edge:${def.mainEdge}">
      <canvas aria-hidden="true"></canvas>
      <div class="sw-body">
        <div class="sw-trail">
          <div class="sw-head">
            <a class="sw-back" href="#/" aria-label="Back to home"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></a>
            <h1${(Data.text(id).title || Data.text(id).name).length > 10 ? ` class="is-long"` : ""}>${esc(Data.text(id).title || Data.text(id).name)}</h1>
            <p>“${esc(def.quote || Worlds.DEFS[id].quote)}”</p>
            <span class="sw-done">${done} of ${sets.length} sets done</span>
          </div>
          ${groups}
        </div>
        ${Worlds.practiseMore(id)}
      </div></div>`;
  },

  titleBlock(id, done, total) {
    const def = this.DEFS[id];
    return `<div class="sc-title">
          <a class="sc-back" href="#/" aria-label="Back to home"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></a>
          <h1>${esc(Data.text(id).title || Data.text(id).name)}</h1>
          <p>“${esc(def.quote || Worlds.DEFS[id].quote)}”</p>
          <span class="sc-done">${done} of ${total} sets done</span>
        </div>`;
  },

  // A smooth line through the stones, from the building at the top to the edge of the picture.
  line(spots, wide, doorX, height) {
    if (!spots.length) return "";
    const p = (n) => Math.round(n);
    if (wide) {
      const pts = [[-60, spots[0][1] - 10], ...spots, [1240, spots[spots.length - 1][1] + 10]];
      let d = `M${pts[0]}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
        const turn = Math.abs(y2 - y1) > 200;   // the bend at the end of a row
        const out = x1 > 590 ? 130 : -130, half = (x2 - x1) / 2;
        d += turn ? `C${p(x1 + out)} ${y1} ${p(x2 + out)} ${y2} ${x2} ${y2}` : `C${p(x1 + half)} ${y1} ${p(x2 - half)} ${y2} ${x2} ${y2}`;
      }
      return d;
    }
    let d = `M${doorX} -26C${doorX} 24 ${spots[0][0]} 14 ${spots[0]}`;
    for (let i = 0; i < spots.length - 1; i++) {
      const [x1, y1] = spots[i], [x2, y2] = spots[i + 1];
      d += `C${x1} ${y1 + 62} ${x2} ${y2 - 62} ${x2} ${y2}`;
    }
    const [x, y] = spots[spots.length - 1];
    return `${d}C${x} ${y + 62} 195 ${height - 40} 195 ${height + 60}`;
  },

  // Free places for scenery and objects: outside each bend on a phone, between the rows on a laptop.
  slots(spots, wide) {
    if (wide) {
      return spots.slice(1).flatMap(([x, y], i) => {
        const [x0, y0] = spots[i];
        return Math.abs(y - y0) > 200 ? [] : [[(x + x0) / 2, Math.min(y, y0) + 272]];
      });
    }
    return spots.slice(1).map(([x, y], i) => [x > 195 ? 344 : 46, y - 52]);
  },

  dress(id, spots, wide) {
    const def = this.DEFS[id], size = wide ? 112 : 66;
    const props = Object.entries(def.props), objects = [...def.objects];
    let next = 0;
    return this.slots(spots, wide).map(([x, y], i) => {
      // Every other place holds a symbolic object, until they have all been used.
      const name = i % 2 === 0 || !props.length ? objects.shift() : "";
      const art = name && typeof ObjectArt !== "undefined" && ObjectArt.items[name];
      if (art) return `<svg class="sc-piece" style="left:${x - size / 2}px;top:${y - size}px" width="${size}" height="${size}" viewBox="0 0 60 60">${art.svg}</svg>`;
      if (!props.length) return "";
      const [prop, [w, h, scale = 1]] = props[next++ % props.length];
      // On a phone the space beside a name is 84 px wide.
      const across = Math.min((size * 1.15 * (wide ? Math.min(scale, 1.15) : scale) * w) / h, 84 * (wide ? 3 : 1)), tall = (across * h) / w;
      const left = Math.min(Math.max(x - across / 2, wide ? 0 : -4), (wide ? 1180 : 394) - across);
      return `<img class="sc-piece" alt="" src="img/worlds/${id}-${prop}.webp" style="left:${Math.round(left)}px;top:${Math.round(y - tall)}px;width:${Math.round(across)}px;height:${Math.round(tall)}px">`;
    }).join("");
  },

  weather(id, wide) {
    const kind = this.DEFS[id].weather;
    const many = { rain: wide ? 46 : 20, snow: wide ? 40 : 18, dust: wide ? 26 : 12, fog: 3, glow: 1 }[kind];
    const bits = Array.from({ length: many }, (_, i) => {
      const at = (i * 61.8) % 100, time = { rain: 0.8, snow: 9, dust: 12, fog: 26, glow: 3 }[kind] * (1 + (i % 5) / 8);
      return `<i style="--at:${at.toFixed(1)}%;animation-duration:${time.toFixed(2)}s;animation-delay:-${((time * ((i * 37) % 100)) / 100).toFixed(2)}s"></i>`;
    }).join("");
    return `<div class="sc-weather is-${kind}" aria-hidden="true">${bits}</div>`;
  },

  stones(id, spots, wide) {
    const sets = Data.setsFor(id);
    const active = sets.findIndex((s) => !Screens.setStatus(s).complete);
    return sets.map((s, i) => {
      const [x, y] = spots[i];
      const done = Screens.setStatus(s).complete;
      const current = i === active || (active === -1 && i === sets.length - 1);
      const state = done ? "complete" : current ? "next" : "upcoming";
      const face = done ? `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l5 5L20 7"/></svg>`
        : current ? `<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>` : i + 1;
      const side = wide ? "is-under" : x > 195 ? "is-left" : "is-right";
      return `<a class="sc-stone is-${state} ${side}" style="left:${x}px;top:${y}px" href="#/text/${esc(id)}/set/${esc(s.id)}" aria-label="${esc(s.name)} (${state})">
        <span class="sc-disc" aria-hidden="true">${face}</span>
        <span class="sc-name" aria-hidden="true">${i === active ? `<span class="sc-start">START</span>` : ""}<span>${esc(Worlds.keepActs(s.name))}</span>${current && s.blurb ? `<small>${esc(s.blurb)}</small>` : ""}</span></a>`;
    }).join("");
  },

  render(id) {
    if (this.DEFS[id].scroll) return this.scrollScene(id);
    const wide = Worlds.isWide(), def = this.DEFS[id];
    const sets = Data.setsFor(id), done = sets.filter((s) => Screens.setStatus(s).complete).length;
    const W = wide ? 1180 : 390, head = this.HEAD[wide ? "wide" : "phone"], H = this.groundHeight(sets.length, wide);
    const spots = this.spots(sets.length, wide);
    // The top picture is 16:9. A laptop shows its full width; a phone shows a slice centred on the building.
    const heroW = wide ? 1180 : Math.round(((head + 40) * 16) / 9), heroH = (heroW * 9) / 16;
    const heroX = wide ? 0 : -Math.round(Math.min(Math.max(heroW * def.hero - W * 0.62, 0), heroW - W));
    const doorX = Math.round(heroX + heroW * def.hero);
    const line = this.line(spots, wide, doorX, H);
    const thick = wide ? 74 : 62;
    const stroke = (width, colour, more = "") => `<path d="${line}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" ${more}/>`;
    Worlds._wideShown = wide;
    setTimeout(() => { this.fit(); Worlds.playIntro(id); }, 0);
    return `<div class="world world-scene w-${esc(id)}" data-text="${esc(id)}" data-wide="${wide ? 1 : 0}" style="--sc-floor:${def.floor};--sc-main:${def.main};--sc-main-edge:${def.mainEdge}">
      <div class="sc-frame"><div class="sc-stage${wide ? " is-wide" : ""}" style="width:${W}px;height:${head + H}px">
        <div class="sc-ground" style="top:${head - 40}px;background-image:url(img/worlds/${id}-ground.webp);background-size:${wide ? 1180 : 760}px auto"></div>
        <div class="sc-hero" style="height:${head + 40}px"><img alt="" src="img/worlds/${id}-hero.webp" style="width:${heroW}px;height:${Math.round(heroH)}px;left:${heroX}px;top:${wide ? -10 : 0}px"></div>
        <svg class="sc-path" aria-hidden="true" style="top:${head}px" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
          <defs><pattern id="sc-cobbles" patternUnits="userSpaceOnUse" width="280" height="280"><image href="img/worlds/${id}-path.webp" width="280" height="280" preserveAspectRatio="none"/></pattern></defs>
          <g transform="translate(0 7)">${stroke(thick + 8, "#000", `opacity=".28"`)}</g>${stroke(thick + 8, def.edge)}${stroke(thick, "url(#sc-cobbles)")}</svg>
        ${this.weather(id, wide)}
        <div class="sc-items" style="top:${head}px"><div aria-hidden="true">${typeof ObjectArt !== "undefined" ? ObjectArt.defs : ""}${this.dress(id, spots, wide)}</div>${this.stones(id, spots, wide)}</div>
        ${this.titleBlock(id, done, sets.length)}
      </div></div>
      ${Worlds.practiseMore(id)}</div>`;
  },

  // The scene is drawn 390 px wide (1180 on a laptop) and scaled to the screen.
  fit() {
    const host = document.querySelector(".world-scene");
    if (!host) return;
    const wide = host.dataset.wide === "1", W = wide ? 1180 : 390;
    const room = wide ? (document.documentElement.clientWidth || 1440) - 260 : Math.min(Math.max(window.innerWidth || 390, 320), 480);
    const z = wide ? Math.min(Math.max(room / W, 0.6), 1.3) : room / W;
    host.querySelector(".sc-stage").style.zoom = z;
    host.querySelector(".sc-frame").style.width = Math.round(W * z) + "px";
  },
};
window.addEventListener("resize", () => WorldScenes.fit());
