// The treasure chest: its drawing and its movement. No outside library: the drawing is SVG
// (shapes the browser draws itself) and a small player below moves the parts.
// It was designed as a Rive animation first (mockups/rive-chest/scene.rml) and copied from that.
//
//  - ChestArt.still()    the closed chest as a picture, for the end-of-lesson card
//  - ChestArt.scene()    the full scene, for the "open your chest" screen
//  - ChestArt.play(svg)  starts the scene waiting; then .shake() when tapped and .burst() to open it
//
// The scene is 480 by 480. The chest stands at (240, 420) and its parts are placed from there,
// so y = 0 is the ground and y = -118 is the rim where the lid meets the box.
const ChestArt = {
  INK: "#3B220E",
  EDGE: "#9A6210",

  // ---- Drawing ----
  gradients() {
    const stops = (list) => list.map(([at, colour, alpha = 1]) => `<stop offset="${at}" stop-color="${colour}" stop-opacity="${alpha}"/>`).join("");
    const down = (id, y1, y2, ...list) => `<linearGradient id="ca-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}">${stops(list)}</linearGradient>`;
    const round = (id, r, ...list) => `<radialGradient id="ca-${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r}">${stops(list)}</radialGradient>`;
    const gold = [[0, "#FFE27A"], [0.55, "#F5B92E"], [1, "#C77F12"]];
    return `<defs>
      ${[16, 18, 26, 32, 48, 72, 118].map((h) => down(`gold${h}`, -h / 2, h / 2, ...gold)).join("")}
      ${down("wood", -59, 59, [0, "#B97B42"], [1, "#7E4C22"])}
      ${down("lid", -86, 0, [0, "#CB8C50"], [1, "#90592A"])}
      ${down("lining", -70, 0, [0, "#5A2A1E"], [1, "#B4532E"])}
      ${down("lidgold", -86, 0, [0, "#F5B92E"], [1, "#C77F12"])}
      ${round("leak", 125, [0, "#FFF6B8"], [0.5, "#FFD84A", 0.53], [1, "#FFD84A", 0])}
      ${round("glow", 200, [0, "#FFE066", 0.73], [0.5, "#FFD23C", 0.27], [1, "#FFD23C", 0])}
      ${round("flash", 190, [0, "#FFFFFF"], [0.4, "#FFF3B0", 0.8], [1, "#FFE066", 0])}
      ${round("ray", 320, [0, "#FFF3A0", 0.8], [0.45, "#FFE066", 0.33], [1, "#FFE066", 0])}
    </defs>`;
  },

  // Small drawing helpers. Every shape is centred on its own (x, y).
  paint(fill, line, width) {
    return `fill="${fill}"${line ? ` stroke="${line}" stroke-width="${width}" stroke-linejoin="round"` : ""}`;
  },
  rect(x, y, w, h, fill, line, width, r = 0) {
    return `<rect transform="translate(${x} ${y})" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${Math.min(r, w / 2, h / 2)}" ${this.paint(fill, line, width)}/>`;
  },
  oval(x, y, w, h, fill, line, width) {
    return `<ellipse transform="translate(${x} ${y})" rx="${w / 2}" ry="${h / 2}" ${this.paint(fill, line, width)}/>`;
  },
  // A shape from corner points [x, y, how rounded].
  shape(points, fill, line, width) {
    const n = points.length;
    const f = (v) => Math.round(v * 100) / 100;
    let d = "";
    points.forEach(([x, y, r = 0], i) => {
      const before = points[(i + n - 1) % n], after = points[(i + 1) % n];
      const start = i ? "L" : "M";
      if (!r) { d += `${start}${f(x)} ${f(y)}`; return; }
      const lb = Math.hypot(before[0] - x, before[1] - y), la = Math.hypot(after[0] - x, after[1] - y);
      // The wider the corner, the less of each side a curve of radius r takes up.
      const cos = ((before[0] - x) * (after[0] - x) + (before[1] - y) * (after[1] - y)) / (lb * la);
      const cut = Math.min(r * Math.sqrt((1 + cos) / (1 - cos)), lb / 2, la / 2);
      const on = (p, len, dist) => `${f(x + ((p[0] - x) / len) * dist)} ${f(y + ((p[1] - y) / len) * dist)}`;
      d += `${start}${on(before, lb, cut)}C${on(before, lb, cut * 0.45)} ${on(after, la, cut * 0.45)} ${on(after, la, cut)}`;
    });
    return `<path d="${d}Z" ${this.paint(fill, line, width)}/>`;
  },
  star(size, points, inner, fill) {
    const corners = Array.from({ length: points * 2 }, (_, i) => {
      const a = (i * Math.PI) / points - Math.PI / 2, r = (size / 2) * (i % 2 ? inner : 1);
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    return this.shape(corners, fill);
  },

  DOME: [[-118, 0], [-118, -44, 40], [-84, -86, 50], [84, -86, 50], [118, -44, 40], [118, 0]],

  boxHtml() {
    const { INK, EDGE } = this;
    const rivets = [-88, 88].map((x) => [-98, -20].map((y) => this.oval(x, y, 7, 7, "#FFF0B0", EDGE, 1.5)).join("")).join("");
    return this.rect(0, -59, 230, 118, "url(#ca-wood)", INK, 6, 10)
      + this.rect(0, -94, 226, 8, "rgba(255,255,255,.2)")
      + this.rect(0, -37, 226, 3, "rgba(59,34,14,.4)") + this.rect(0, -72, 226, 3, "rgba(59,34,14,.4)")
      + this.rect(0, -110, 244, 18, "url(#ca-gold18)", INK, 4, 4)
      + this.rect(88, -59, 24, 118, "url(#ca-gold118)", INK, 4) + this.rect(-88, -59, 24, 118, "url(#ca-gold118)", INK, 4)
      + rivets;
  },
  lidHtml() {
    const { INK, EDGE } = this;
    const rivets = [-88, 88].map((x) => [-20, -52].map((y) => this.oval(x, y, 7, 7, "#FFF0B0", EDGE, 1.5)).join("")).join("");
    return this.shape(this.DOME, "url(#ca-lid)", INK, 6)
      + this.rect(0, -44, 214, 3, "rgba(59,34,14,.4)")
      + this.shape([[-60, -76], [60, -76], [70, -66], [-70, -66]], "rgba(255,255,255,.25)")
      + this.rect(0, -7, 244, 16, "url(#ca-gold16)", INK, 4, 4)
      + this.rect(88, -36, 24, 72, "url(#ca-gold72)", INK, 4) + this.rect(-88, -36, 24, 72, "url(#ca-gold72)", INK, 4)
      + rivets;
  },
  lockHtml() {
    return this.rect(0, 0, 42, 48, "url(#ca-gold48)", this.INK, 4, 10) + this.rect(0, 6, 5, 14, this.INK, "", 0, 2) + this.oval(0, -3, 11, 11, this.INK);
  },
  // The lid seen from the front once it is open, with its red lining.
  openLidHtml() {
    return this.shape(this.DOME, "url(#ca-lidgold)", this.INK, 6)
      + this.shape([[-98, -6], [-98, -40, 34], [-74, -70, 40], [74, -70, 40], [98, -40, 34], [98, -6]], "url(#ca-lining)", this.INK, 3);
  },
  treasureHtml() {
    const coins = [[60, -119], [28, -121], [-10, -124], [-52, -120], [76, -124], [44, -133], [6, -139], [-34, -134], [-70, -124]];
    return this.oval(0, -118, 216, 30, "#2A1408", this.INK, 4)
      + coins.map(([x, y]) => this.oval(x, y, 40, 26, "url(#ca-gold26)", this.EDGE, 3)).join("");
  },
  raysHtml() {
    return Array.from({ length: 9 }, (_, i) => {
      const a = (i - 4) * 0.31, long = i % 2 ? 340 : 300, half = 0.075;
      return this.shape([[0, 0], [long * Math.sin(a - half), -long * Math.cos(a - half)], [long * Math.sin(a + half), -long * Math.cos(a + half)]], "url(#ca-ray)");
    }).join("");
  },

  // The closed chest on its own.
  still() {
    return `<svg class="chest-svg" viewBox="112 210 256 218" aria-hidden="true">${this.gradients()}<g transform="translate(240 420)">
      ${this.oval(0, 4, 270, 26, "rgba(0,0,0,.2)")}<g transform="translate(0 -118)">${this.lidHtml()}</g>${this.boxHtml()}<g transform="translate(0 -112)">${this.lockHtml()}</g></g></svg>`;
  },

  // The moving parts, from the back to the front, and where each one starts.
  // x, y: place; r: turn; sx, sy: stretch; o: how solid it is (0 is invisible).
  SPARKS: [[-130, -235], [140, -215], [-60, -300], [75, -290], [-165, -130], [168, -120]],
  start() {
    const parts = {
      glow: { y: -141, o: 0.25 }, rays: { y: -118, sx: 0.2, sy: 0, o: 0 }, chest: {},
      openLid: { y: -118, sy: 0, o: 0 }, treasure: { o: 0 }, leak: { y: -118, o: 0 }, lid: { y: -118 }, box: {}, lock: { y: -112 },
      flash: { y: -130, sx: 0.2, sy: 0.2, o: 0 },
    };
    this.COINS.forEach((_, i) => { parts[`coin${i}`] = { y: -125, o: 0 }; });
    this.SPARKS.forEach(([x, y], i) => { parts[`spark${i}`] = { x, y, sx: 0, sy: 0 }; });
    for (const name in parts) parts[name] = { x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 1, ...parts[name] };
    return parts;
  },
  scene() {
    const part = (name, html) => `<g data-part="${name}">${html}</g>`;
    const coin = this.oval(0, 0, 32, 32, "url(#ca-gold32)", this.EDGE, 3) + this.star(16, 5, 0.45, "#FFF6C8");
    return `<svg class="chest-scene" viewBox="0 0 480 480" aria-hidden="true">${this.gradients()}<g transform="translate(240 420)">
      ${this.oval(0, 4, 270, 26, "rgba(0,0,0,.33)")}
      ${part("glow", `<circle r="200" fill="url(#ca-glow)"/>`)}
      ${part("rays", this.raysHtml())}
      ${part("chest", part("openLid", this.openLidHtml()) + part("treasure", this.treasureHtml())
        + part("leak", `<ellipse rx="125" ry="13" fill="url(#ca-leak)"/>`)
        + part("lid", this.lidHtml()) + part("box", this.boxHtml()) + part("lock", this.lockHtml()))}
      ${part("flash", `<circle r="190" fill="url(#ca-flash)"/>`)}
      ${this.COINS.map((_, i) => part(`coin${i}`, coin)).reverse().join("")}
      ${this.SPARKS.map((_, i) => part(`spark${i}`, this.star(i % 2 ? 34 : 26, 4, 0.32, "#FFFBE0"))).reverse().join("")}
    </g></svg>`;
  },

  // ---- Movement ----
  // Each movement is a list of [frame, value, easing] stops, at 60 frames a second. The easing says how
  // to travel to the next stop: "io" slow-fast-slow (the usual one), "o" slowing down, "i" speeding up,
  // "l" steady, "h" wait and then jump.
  EASE: { io: [0.42, 0, 0.58, 1], o: [0, 0, 0.4, 1], i: [0.5, 0, 1, 1] },
  // Where each flying coin goes: [end x, highest point].
  COINS: [[-190, -250], [-120, -320], [-60, -360], [40, -375], [115, -330], [185, -260], [-215, -210], [215, -215]],

  moves() {
    if (this.madeMoves) return this.madeMoves;
    const idle = { length: 180, loop: true, parts: {
      chest: { sx: [[0, 1], [45, 1.02], [90, 1], [110, 1.03], [122, 0.98], [140, 1], [180, 1]], sy: [[0, 1], [45, 0.97], [90, 1], [110, 0.94], [122, 1.05], [140, 1], [180, 1]] },
      lid: { y: [[0, -118], [108, -118, "o"], [120, -130, "i"], [132, -118], [180, -118]], r: [[0, 0], [108, 0], [120, -0.05], [132, 0], [180, 0]] },
      leak: { o: [[0, 0], [108, 0], [120, 0.9], [134, 0], [180, 0]] },
      glow: { o: [[0, 0.2], [90, 0.4], [180, 0.2]] },
    } };
    const shake = { length: 78, parts: {
      chest: {
        r: [[0, 0], [8, -0.05], [16, 0.05], [24, -0.07], [32, 0.07], [40, -0.09], [48, 0.09], [55, -0.11], [62, 0.11], [70, 0], [78, 0]],
        y: [[0, 0, "o"], [12, -6, "i"], [20, 0, "o"], [32, -12, "i"], [42, 0, "o"], [53, -18, "i"], [63, 0], [78, 0]],
        sx: [[0, 1], [62, 1], [78, 1.14]], sy: [[0, 1], [62, 1], [78, 0.78]],
      },
      lid: { y: [[0, -118], [12, -126], [20, -118], [32, -130], [42, -118], [53, -136], [63, -120], [78, -118]], r: [[0, 0], [12, -0.05], [20, 0], [32, 0.07], [42, 0], [53, -0.09], [63, 0], [78, 0]] },
      leak: { o: [[0, 0], [12, 0.6], [20, 0.2], [32, 0.8], [42, 0.3], [53, 1], [78, 1]] },
      glow: { o: [[0, 0.25], [78, 0.8]] },
    } };
    const burst = { length: 72, parts: {
      chest: { sx: [[0, 1.14, "o"], [8, 0.88], [18, 1.06], [28, 0.98], [38, 1]], sy: [[0, 0.78, "o"], [8, 1.2], [18, 0.93], [28, 1.03], [38, 1]], y: [[0, 0, "o"], [8, -26, "i"], [17, 0]], r: [[0, 0]] },
      lid: { sy: [[0, 1, "i"], [6, 0.05]], y: [[0, -118], [6, -150]], r: [[0, 0]], o: [[0, 1, "h"], [6, 0]] },
      openLid: { o: [[0, 0, "h"], [6, 1]], sy: [[0, 0.05], [6, 0.05, "o"], [14, 1.18], [22, 0.9], [32, 1]], y: [[0, -140], [6, -140], [17, -120]] },
      treasure: { o: [[0, 0, "h"], [6, 1]] },
      leak: { o: [[0, 1], [20, 0.5]] },
      lock: { x: [[0, 0, "l"], [34, -190]], y: [[0, -112, "o"], [13, -215, "i"], [34, 30]], r: [[0, 0, "l"], [34, -7]], o: [[0, 1, "l"], [28, 1, "l"], [36, 0]] },
      rays: { o: [[0, 0], [10, 1], [60, 0.75]], sx: [[0, 0.2, "o"], [16, 1.1], [30, 1]], sy: [[0, 0, "o"], [16, 1.12], [30, 1]] },
      glow: { o: [[0, 0.8], [10, 1], [60, 0.8]] },
      flash: { o: [[0, 0], [4, 0.95, "o"], [22, 0]], sx: [[0, 0.2, "o"], [20, 1]], sy: [[0, 0.2, "o"], [20, 1]] },
    } };
    this.COINS.forEach(([endX, top], i) => {
      const f = 4 + (i % 3) * 2;   // the coins leave a moment apart
      burst.parts[`coin${i}`] = {
        x: [[f, 0, "l"], [f + 50, endX]], y: [[f, -125, "o"], [f + 20, top, "i"], [f + 50, 20]], r: [[0, 0, "l"], [f + 50, endX / 22]],
        sx: [[f, 0.5], [f + 14, 1], [f + 22, 0.15], [f + 30, 1], [f + 40, 0.2], [f + 50, 1]],   // thin, then wide: a spinning coin
        o: [[f, 0, "l"], [f + 2, 1, "l"], [f + 42, 1, "l"], [f + 50, 0]],
      };
    });
    const opened = { length: 240, loop: true, parts: {
      rays: { r: [[0, 0], [60, 0.05], [180, -0.05], [240, 0]], o: [[0, 0.75], [120, 0.55], [240, 0.75]] },
      glow: { o: [[0, 0.8], [120, 0.6], [240, 0.8]] },
    } };
    this.SPARKS.forEach((_, i) => {
      const twinkle = (f, size, up, down) => [[f, 0], [f + up, size], [f + down, 0]];
      const a = twinkle(20 + i * 5, 1, 8, 18), b = twinkle(10 + i * 36, 0.9, 12, 28);
      burst.parts[`spark${i}`] = { sx: a, sy: a };
      opened.parts[`spark${i}`] = { sx: b, sy: b };
    });
    this.madeMoves = { idle, shake, burst, opened };
    return this.madeMoves;
  },

  // How far along (0 to 1) an eased journey is when `t` (0 to 1) of its time has gone.
  ease(name, t) {
    if (name === "h") return 0;
    if (name === "l") return t;
    const [x1, y1, x2, y2] = this.EASE[name];
    const curve = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
    let low = 0, high = 1;
    for (let i = 0; i < 14; i++) { const mid = (low + high) / 2; if (curve(x1, x2, mid) < t) low = mid; else high = mid; }
    return curve(y1, y2, (low + high) / 2);
  },
  valueAt(stops, frame) {
    if (frame <= stops[0][0]) return stops[0][1];
    for (let i = 1; i < stops.length; i++) {
      const [f0, v0, name = "io"] = stops[i - 1], [f1, v1] = stops[i];
      if (frame < f1) return v0 + (v1 - v0) * this.ease(name, (frame - f0) / (f1 - f0));
    }
    return stops[stops.length - 1][1];
  },

  // Plays the scene. `calm` (Reduce motion): nothing moves, it simply changes from closed to open.
  play(svg, calm) {
    const art = this, moves = this.moves(), pose = this.start(), els = {};
    svg.querySelectorAll("[data-part]").forEach((g) => { els[g.dataset.part] = g; });
    let move = moves.idle, began = null, from = null;

    const draw = () => {
      for (const name in els) {
        const p = pose[name], g = els[name];
        const shown = p.o > 0.004 && Math.abs(p.sx) > 0.004 && Math.abs(p.sy) > 0.004;
        g.style.display = shown ? "" : "none";
        if (!shown) continue;
        g.setAttribute("transform", `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${(p.r * 57.29578).toFixed(2)}) scale(${p.sx.toFixed(4)} ${p.sy.toFixed(4)})`);
        g.setAttribute("opacity", p.o.toFixed(3));
      }
    };
    const setPose = (frame) => {
      const at = move.loop ? frame % move.length : Math.min(frame, move.length);
      const blend = from ? Math.min(1, frame / 5) : 1;   // slide into the shake from wherever the chest was
      for (const name in move.parts) for (const key in move.parts[name]) {
        const value = art.valueAt(move.parts[name][key], at);
        pose[name][key] = blend < 1 ? from[name][key] + (value - from[name][key]) * blend : value;
      }
    };
    const begin = (next, now, smooth) => {
      from = smooth ? JSON.parse(JSON.stringify(pose)) : null;
      move = next;
      began = now;
    };
    const tick = (now) => {
      if (!svg.isConnected) return;   // the screen was closed
      if (began === null) began = now;
      let frame = Math.max(0, (now - began) * 0.06);
      if (move === moves.burst && frame >= move.length) {
        setPose(move.length);
        begin(moves.opened, began + move.length / 0.06);
        frame = Math.max(0, (now - began) * 0.06);
      }
      setPose(frame);
      draw();
      requestAnimationFrame(tick);
    };

    setPose(0);
    draw();
    if (!calm) requestAnimationFrame(tick);
    return {
      shake() { if (!calm) begin(moves.shake, null, true); },
      burst() {
        begin(moves.burst, null);
        if (calm) { setPose(moves.burst.length); draw(); }
      },
    };
  },
};
