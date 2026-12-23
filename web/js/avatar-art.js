// Avatars: every part is an SVG drawing (shapes the browser draws itself), like the treasure chest.
// The choices, prices and dressing room are in avatar.js and rubies.js. See plan-avatars.md.
//
//  - An avatar is a short list of choices, e.g. {skin: 4, hair: "afro", hat: "crown"}. No photo, no typing.
//  - AvatarArt.svg(look)        the whole picture (240 by 240)
//  - AvatarArt.svg(look, true)  a close-up of the head, for small places such as the league board
//
// The figure is drawn from the back to the front: scene, back of the hair, clothes, head, hair, hat, object.
const AvatarArt = {
  INK: "#33190A",
  count: 0,   // gives each picture its own clip names, so several can share a page

  SKIN: [["#FFDCC2", "#F0BD9C"], ["#F3C49C", "#DDA277"], ["#DDA06E", "#C28351"], ["#B97A4A", "#9A6036"], ["#8F5A36", "#734526"], ["#653C24", "#4C2B18"]],
  HAIR: [["#2B2024", "#4A3A40"], ["#55331F", "#7A4D30"], ["#8A5426", "#B0743C"], ["#D9A441", "#F1C769"], ["#B8451F", "#DB6A3B"], ["#4F46E5", "#7C75F2"], ["#D6336C", "#F06595"], ["#0F9D8A", "#3CC7B4"]],
  CLOTH: [["#4F46E5", "#3A32B8"], ["#E11D48", "#B01237"], ["#059669", "#04714F"], ["#0891B2", "#066A83"], ["#F59E0B", "#C47A05"], ["#7C3AED", "#5B23B8"], ["#334155", "#1F2937"], ["#F1F5F9", "#CBD5E1"]],
  PLAIN: { indigo: ["#8F89F7", "#6A62EE"], rose: ["#FDA4AF", "#F4728A"], mint: ["#7FE0BC", "#3DBE90"], sky: ["#8FD8F5", "#4CB4DE"], sun: ["#FFDD73", "#F7B733"] },

  // ---- Small drawing helpers ----
  p(d, fill, w = 4.5, stroke = this.INK) {
    return `<path d="${d}" fill="${fill}"${w ? ` stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ""}/>`;
  },
  line(d, stroke = this.INK, w = 4, o = 1) {
    return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" opacity="${o}"/>`;
  },
  o(x, y, rx, ry, fill, w = 0) {
    return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${w ? ` stroke="${this.INK}" stroke-width="${w}"` : ""}/>`;
  },
  // A bumpy ring (curls, fur, clouds): n bumps round an oval.
  bumps(cx, cy, rx, ry, n, turn = 0) {
    const at = (i) => { const a = turn + (i / n) * Math.PI * 2; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; };
    let d = `M${at(0).map((v) => v.toFixed(1)).join(" ")}`;
    for (let i = 1; i <= n; i++) {
      const [x, y] = at(i), [a, b] = at(i - 1), r = (Math.hypot(x - a, y - b) * 0.58).toFixed(1);
      d += `A${r} ${r} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d + "Z";
  },
  // A proper plait from (x, y) down to (x2, y2), bowing out by `bow`: overlapping lobes that lean left, right, left...
  plait(x, y, x2, y2, bow, w, c, bead) {
    const mx = (x + x2) / 2 + bow, my = (y + y2) / 2, n = Math.round(Math.hypot(x2 - x, y2 - y) / (w * 0.62));
    const q = (a, b, e, t) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * e;
    let lobes = "";
    for (let i = 0; i <= n; i++) {
      const t = i / n, px = q(x, mx, x2, t), py = q(y, my, y2, t), side = i % 2 ? 1 : -1, size = w * (1 - 0.22 * t);
      const lean = Math.atan2(2 * (1 - t) * (my - y) + 2 * t * (y2 - my), 2 * (1 - t) * (mx - x) + 2 * t * (x2 - mx)) * 57.3 - 90;
      lobes += `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${(lean + side * 38).toFixed(0)})">${this.o(0, 0, (size * 0.62).toFixed(1), (size * 0.44).toFixed(1), c[0], 2.6)}`
        + `${this.line(`M${(-size * 0.3).toFixed(1)} ${(-size * 0.1).toFixed(1)}h${(size * 0.45).toFixed(1)}`, c[1], 2)}</g>`;
    }
    const end = bead ? `<rect x="${x2 - w * 0.42}" y="${y2 + 2}" width="${w * 0.84}" height="${w * 0.7}" rx="3" fill="#F5B92E" stroke="${this.INK}" stroke-width="3"/>` : "";
    return this.line(`M${x} ${y}Q${mx} ${my} ${x2} ${y2}`, this.INK, w * 0.9) + lobes + end;
  },
  // One loc hanging from (x, y) for `len`, swinging out by `lean`.
  strand(x, y, len, lean, w, c, bead) {
    const x2 = x + lean, d = `M${x} ${y}Q${x + lean * 1.3} ${y + len * 0.5} ${x2} ${y + len}`;
    let marks = "";
    for (let t = 0.16; t < 0.95; t += 11 / len) {
      const q = (a, b, e) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * e;
      const px = q(x, x + lean * 1.3, x2), py = q(y, y + len * 0.5, y + len);
      marks += `M${(px - w / 2 + 1.5).toFixed(1)} ${(py - 2).toFixed(1)}l${(w / 2 - 1.5).toFixed(1)} 4l${(w / 2 - 1.5).toFixed(1)} -4`;
    }
    return this.line(d, this.INK, w + 7) + this.line(d, c[0], w) + this.line(marks, c[1], 2.4)
      + (bead ? this.o(x2, y + len, w / 2 + 2, w / 2 + 1, "#F5B92E", 3) : "");
  },
  cut(id, d, html) {
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${html}</g>`;
  },
  fade(id, a, b) {
    return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  },

  FACE: "M72 96C72 62 94 46 120 46C146 46 168 62 168 96L167 116C165 142 144 159 120 159C96 159 75 142 73 116Z",
  BODY: "M26 250C27 208 50 191 86 183L103 176Q120 190 137 176L154 183C190 191 213 208 214 250Z",

  // ---- Hair. back: behind the clothes. front: over the head. over: hangs in front of the clothes. ----
  CAP: "M69 104C62 60 86 36 120 36C154 36 178 60 171 104C167 92 164 84 156 77C134 69 106 69 84 77C76 84 73 92 69 104Z",
  hairParts(name, c) {
    const [base, light] = c, A = this;
    const shine = A.line("M88 56Q98 46 112 45", light, 5);
    switch (name) {
      case "none": return {};
      case "short": return { front: A.p(A.CAP, base) + shine + A.line("M132 48q8 2 14 7M126 58q10 1 18 6", light, 3.5) };
      case "quiff": return { front: A.p("M70 102C62 76 68 58 82 50C90 24 132 14 168 32C180 42 178 78 171 102C167 88 162 80 155 73C132 80 106 76 90 68C80 78 74 88 70 102Z", base) + A.line("M92 56C100 40 124 32 148 36M106 62C116 52 134 47 154 50", light, 4.5) };
      case "afro": return {
        back: A.p(A.bumps(120, 82, 68, 62, 15, 0.2), base, 5),
        front: A.p("M69 106C58 60 88 40 120 40C152 40 182 60 171 106C168 90 162 82 152 77C134 71 106 71 88 77C78 82 72 90 69 106Z", base, 0)
          + A.line("M69 106C72 90 78 82 88 77C106 71 134 71 152 77C162 82 168 90 171 106")
          + A.line("M76 44q6 -9 15 -8M100 28q7 -6 15 -2M128 26q9 -3 15 4M62 74q0 -10 7 -13M160 44q8 2 10 10M98 54q6 -6 13 -2M130 52q8 -3 13 3M172 74q5 5 3 12", light, 4),
      };
      case "curls": return {
        back: A.p(A.bumps(120, 108, 64, 64, 15, 0.1), base, 5) + A.line("M62 128q-6 8 1 15M178 128q6 8 -1 15", light, 4),
        front: A.p("M68 112" + [[-2, -18], [4, -18], [10, -14], [14, -6], [16, -2], [16, 2], [16, 2], [14, 6], [10, 14], [4, 18], [-2, 16]].map(([x, y]) => `a11 11 0 0 1 ${x} ${y}`).join("")
          + "C164 96 158 88 150 84a9 9 0 0 1 -15 -2a9 9 0 0 1 -15 0a9 9 0 0 1 -15 0a9 9 0 0 1 -15 2C80 90 74 98 68 112Z", base) + A.line("M86 60q4 -8 12 -8M110 50q6 -5 13 -1M138 54q8 0 11 7M96 72q6 -5 12 0M128 70q6 -4 12 1", light, 4),
      };
      case "long": return {
        back: A.p("M60 96C52 34 188 34 180 96C180 140 184 176 194 214Q160 224 120 222Q80 224 46 214C56 176 60 140 60 96Z", base, 5),
        front: A.p("M120 40C84 36 60 62 64 108L70 140C80 122 80 94 116 60L120 56L124 60C160 94 160 122 170 140L176 108C180 62 156 36 120 40Z", base) + A.line("M82 72Q88 58 102 52M158 72Q152 58 138 52", light, 4.5),
        over: A.p("M66 134C62 164 58 186 60 216Q74 222 86 214C82 190 80 168 74 142Z", base) + A.p("M174 134C178 164 182 186 180 216Q166 222 154 214C158 190 160 168 166 142Z", base) + A.line("M70 160q-3 24 -2 44M170 160q3 24 2 44", light, 4),
      };
      case "bun": return {
        back: A.p(A.bumps(120, 26, 24, 21, 9), base, 5) + A.line("M108 20q6 -8 15 -6", light, 4),
        front: A.p(A.CAP, base) + A.line("M92 70Q100 50 116 42M148 70Q140 50 124 42M120 66V43", light, 3.5) + A.line("M104 39Q120 46 136 39", "#F5B92E", 6),
      };
      case "braids": {   // box braids: a centre parting, with plaits falling to the shoulders
        const side = (m) => [[70, 78, 40, 196, -10], [73, 72, 57, 212, -9], [78, 70, 74, 204, -11]]
          .map(([x, y, x2, y2, bow]) => (m ? A.plait(240 - x, y, 240 - x2, y2, -bow, 15, c, true) : A.plait(x, y, x2, y2, bow, 15, c, true))).join("");
        return { front: side(false) + side(true)
          + A.p("M120 34C80 32 54 62 62 106C66 114 74 114 77 106C80 88 94 74 120 64C146 74 160 88 163 106C166 114 174 114 178 106C186 62 160 32 120 34Z", base)
          + A.line("M120 36V62M114 40C96 48 82 64 74 84M126 40C144 48 158 64 166 84M104 38C84 46 70 62 66 82M136 38C156 46 170 62 174 82M117 48C104 56 92 66 84 80M123 48C136 56 148 66 156 80", light, 2.8) };
      }
      case "canerows": {   // plaits lying flat, running back from the hairline, with the ends hanging behind the ears
        const rows = [[74, 96, 84, 40, -8], [84, 82, 95, 34, -5], [101, 76, 107, 30, -2], [120, 74, 120, 28, 0], [139, 76, 133, 30, 2], [156, 82, 145, 34, 5], [166, 96, 156, 40, 8]];
        return { front: [[66, 100, 56, 152, -6], [75, 112, 71, 158, -3], [174, 100, 184, 152, 6], [165, 112, 169, 158, 3]].map((v) => A.plait(...v, 11, c, true)).join("") + A.p(A.CAP, base)
          + A.cut(`cr${++A.count}`, A.CAP, rows.map(([x, y, x2, y2, bow]) => A.plait(x2, y2, x, y, bow, 15, c)).join("")) + A.p(A.CAP, "none", 5) };
      }
      case "puffs": return {
        back: A.p(A.bumps(66, 46, 31, 30, 10), base, 5) + A.p(A.bumps(174, 46, 31, 30, 10), base, 5) + A.line("M50 40q4 -9 13 -9M66 56q6 -5 11 0M166 32q9 -2 14 5M172 56q6 -5 11 0", light, 4),
        front: A.p(A.CAP, base) + A.line("M120 70V38M106 70Q100 54 84 50M134 70Q140 54 156 50", light, 3) + A.line("M78 66Q82 56 91 51M162 66Q158 56 149 51", "#F5B92E", 6),
      };
      case "locs": return {
        back: A.p(A.bumps(120, 86, 60, 54, 13), base, 5),
        front: [[66, 84, 60, -8], [174, 84, 60, 8], [74, 72, 44, -4], [166, 72, 44, 4]].map(([x, y, l, s]) => A.strand(x, y, l, s, 10, c)).join("")
          + A.p("M70 88C62 50 90 32 120 32C150 32 178 50 170 88C160 74 140 68 120 68C100 68 80 74 70 88Z", base)
          + [[92, 58, 32, -4], [108, 54, 32, -2], [126, 54, 34, 1], [144, 58, 31, 4]].map(([x, y, l, s]) => A.strand(x, y, l, s, 10, c)).join("") + A.line("M88 50Q96 42 106 40M130 40q10 1 17 7", light, 4),
      };
      case "hijab": {   // an under-scarf at the forehead, a smooth wrap, and one end crossed under the chin and over the shoulder
        const dark = c[2], id = `hj${++A.count}`;
        const wrap = "M120 29C80 29 62 60 62 104C62 128 60 142 55 153C48 167 42 180 43 198C68 216 172 216 197 198C198 180 192 167 185 153C180 142 178 128 178 104C178 60 160 29 120 29Z";
        const face = "M120 68C96 68 81 86 81 110C81 138 98 157 120 157C142 157 159 138 159 110C159 86 144 68 120 68Z";
        const cross = "M154.4 104C157.8 134 145.8 160 120 163C95.9 166 66.7 170 46 190C40.9 200 44.3 210 51.2 214C95.9 224 154.4 214 178.5 176C185.4 160 175 134 171.6 112Z";
        return { front: `<path fill-rule="evenodd" d="${wrap}${face}" fill="${base}"/>`
          + A.cut(id, wrap, `<path d="M150 20C176 60 172 90 176 120L200 150V20Z" fill="${dark}"/>` + A.p(cross, base, 0) + A.line("M161.3 134C152.7 164 125.2 176 95.9 180C77 184 61.5 190 52.9 200M169.9 144C159.6 176 132 192 102.8 196C89 198 77 202 70.1 208", dark, 4.5) + A.line("M145.8 160C133.8 170 114.8 172 99.4 174", light, 4)
            + A.line("M142.4 150C133.8 160 126.9 163 118.3 164C94.2 167 66.7 171 46 191M172.5 118C185.4 160 175 182 142.4 198C111.4 211 80.4 214 51.2 214", A.INK, 4))
          + A.p("M82 100C84 80 100 67 120 67C140 67 156 80 158 100C150 85 136 78 120 78C104 78 90 85 82 100Z", dark, 3.5)
          + `<path d="${wrap}${face}" fill="none" stroke="${A.INK}" stroke-width="4.8" stroke-linejoin="round"/>`
          + A.line("M78.7 74Q87.3 48 108 40", light, 5.5) + A.line("M73.6 104Q73.6 92 76.1 86", light, 4.5) + A.line("M80.4 150Q75.3 162 66.7 170", dark, 4) };
      }
      case "turban": return {
        front: A.p("M64 102C36 44 76 2 120 2C164 2 204 44 176 102C168 84 150 72 120 56C90 72 72 84 64 102Z", base)
          + A.line("M58 80C74 60 96 48 122 44M54 58C72 40 96 30 126 28M66 34C84 20 106 14 130 14M182 80C172 66 152 54 136 50M186 56C176 46 160 38 146 34", light, 4.5),
      };
    }
    return {};
  },

  // ---- Clothes ----
  bodyHtml(name, look, id) {
    const A = this, [c, dark] = A.CLOTH[look.colour] || A.CLOTH[0], B = A.BODY;
    const shade = (tone) => A.cut(id + "b", B, A.p("M170 180C214 196 220 220 222 256H176C186 226 184 204 170 180Z", tone, 0));
    const edge = A.p(B, "none", 5);
    if (name === "tartan") {
      const v = [20, 58, 96, 134, 172, 210].map((x) => `M${x} 170V256`).join(""), h = [198, 228].map((y) => `M10 ${y}H230`).join("");
      return A.p("M88 178L104 170H136L152 178L136 250H104Z", "#E9DCC3", 0)
        + A.cut(id + "t", "M26 250C27 208 50 191 86 183L98 178C116 214 150 236 186 250ZM214 250C213 208 190 191 154 183L142 178C136 200 126 214 112 224L150 250Z",
          `<rect width="240" height="250" y="160" fill="#A3192F"/>` + A.line(v, "#1F5B3F", 15, 0.85) + A.line(h, "#1F5B3F", 13, 0.75) + A.line(v, "#F5C542", 2.5) + A.line(h, "#F5C542", 2.5))
        + A.line("M98 178C116 214 150 236 186 250M142 178C136 200 126 214 112 222", A.INK, 5) + edge
        + A.p(A.bumps(120, 180, 44, 11, 15), "#6B4A33", 4.5) + A.line("M88 178l6 6M108 184l5 6M130 184l4 6M150 178l-2 7", "#94694A", 3.5)
        + A.o(78, 206, 14, 14, "#F5B92E", 4) + A.o(78, 206, 6, 6, "#E11D5B", 2.5);
    }
    if (name === "victorian") {
      return A.p(B, "#2D2B3F", 0) + shade("#1D1B2C") + A.p("M98 176L120 250H120L142 176Z", "#F8FAFC", 0)
        + A.p("M100 200L120 214L140 200L150 252H90Z", "#7A1F3D", 4) + A.o(120, 230, 3.5, 3.5, "#F5B92E", 2) + A.o(120, 244, 3.5, 3.5, "#F5B92E", 2)
        + A.p("M98 178L86 184L78 214L94 218L112 250H84L62 186L88 178ZM142 178L154 184L162 214L146 218L128 250H156L178 186L152 178Z", "#45425E", 4.5)
        + A.p("M99 174L118 186L104 196L94 184ZM141 174L122 186L136 196L146 184Z", "#F8FAFC", 4)
        + A.p("M120 186L102 180Q96 190 103 198ZM120 186L138 180Q144 190 137 198Z", "#D6336C", 4) + A.o(120, 189, 6, 7, "#B02255", 3.5) + edge;
    }
    if (name === "inspector") {
      return A.p(B, "#8B7355", 0) + shade("#6F5A41") + A.p("M98 176L120 232L142 176Z", "#F8FAFC", 4)
        + A.p("M114 188H126L129 196L125 236L120 244L115 236L111 196Z", "#3B4A6B", 4)
        + A.p("M99 173L119 188L106 200L94 182ZM141 173L121 188L134 200L146 182Z", "#F8FAFC", 4)
        + A.p("M94 178L78 182L62 204L82 212L76 222L118 254L120 238ZM146 178L162 182L178 204L158 212L164 222L122 254L120 238Z", "#A68B69", 4.5) + edge;
    }
    if (name === "arctic") {
      return A.p(B, "#2F5D7C", 0) + shade("#214660") + A.line("M120 190V250", A.INK, 5)
        + [212, 236].map((y) => A.line(`M104 ${y}H136`, "#E9DCC3", 4) + A.p(`M97 ${y - 5}h12v10h-12ZM131 ${y - 5}h12v10h-12Z`, "#C98B4B", 3)).join("")
        + edge + A.p(A.bumps(120, 182, 54, 14, 15), "#F4EBDD", 4.5) + A.line("M80 180q4 -5 9 -2M104 188q5 -5 10 -1M130 187q5 -4 10 0M152 178q5 -3 9 2", "#CDB99C", 3.5);
    }
    if (name === "shirt") {   // plain shirt collar
      return A.p(B, c, 0) + shade(dark) + A.line("M120 196V250", dark, 4) + A.o(120, 214, 3.5, 3.5, "#fff", 2) + A.o(120, 236, 3.5, 3.5, "#fff", 2)
        + A.p("M99 172L120 192L104 208L86 184ZM141 172L120 192L136 208L154 184Z", c, 4.5) + edge;
    }
    return A.p(B, c, 0) + shade(dark) + edge                                                           // hoodie
      + A.p("M84 184C84 170 94 166 102 168Q120 190 138 168C146 166 156 170 156 184C150 204 134 210 120 210C106 210 90 204 84 184Z", dark, 4.5)
      + A.p("M97 176Q120 200 143 176L138 170Q120 188 102 170Z", "rgba(0,0,0,.28)", 0)
      + A.line("M106 208V232M134 208V228", "#fff", 5) + A.line("M106 230v3M134 226v3", A.INK, 6);
  },
  backHtml(name) {   // the fur hood behind the head
    return name === "arctic" ? this.p(this.bumps(120, 112, 76, 80, 19), "#F4EBDD", 5) + this.o(120, 112, 68, 70, "#214660", 4) : "";
  },

  // ---- Head and face ----
  faceHtml(look, id) {
    const A = this, [skin, dark] = A.SKIN[look.skin] || A.SKIN[2];
    const brow = look.hair === "hijab" || look.hair === "turban" ? "#2B2024" : A.HAIR[look.hairColour][0];
    const eye = (x) => `<g class="av-eye">${A.o(x, 109, 6.2, 8.2, "#24130B")}${A.o(x + 2.2, 105.5, 2.3, 2.8, "#fff")}</g>`;
    const mouth = {
      shock: A.o(120, 140, 8, 10, "#7A1F2B", 4),
      grin: A.p("M99 130Q120 134 141 130Q139 150 120 150Q101 150 99 130Z", "#7A1F2B", 4) + A.p("M103 132.5Q120 136 137 132.5L136 138Q120 141 104 138Z", "#fff", 0),
      calm: A.line("M108 138Q121 141 133 136", A.INK, 4.5),
      smile: A.line("M103 133Q120 148 137 133", A.INK, 4.5),
    }[look.face] || "";
    return (look.hair === "hijab" ? "" : A.o(70, 112, 10, 13, skin, 4.5) + A.o(170, 112, 10, 13, dark, 4.5))
      + A.p(A.FACE, skin, 0)
      + A.cut(id + "f", A.FACE, A.p("M154 40C164 90 164 132 122 164H190V40Z", dark, 0).replace("/>", ' opacity=".55"/>') + A.o(88, 126, 11, 7, "#E8505B").replace("/>", ' opacity=".28"/>') + A.o(152, 126, 11, 7, "#E8505B").replace("/>", ' opacity=".28"/>'))
      + A.p(A.FACE, "none")
      + eye(100) + eye(140)
      + A.line(look.face === "shock" ? "M88 89Q98 80 109 86M131 86Q142 80 152 89" : look.face === "calm" ? "M90 95Q99 91 109 94M131 92Q141 86 150 91" : "M90 94Q99 87 109 92M131 92Q141 87 150 94", brow, 5)
      + A.line("M117 116Q113 124 121 125", dark, 4) + mouth;
  },
  neckHtml(look) {
    return this.p("M102 142V188H138V142Z", (this.SKIN[look.skin] || this.SKIN[2])[1]);
  },
  glassesHtml(on) {
    return on ? `<g fill="rgba(255,255,255,.22)" stroke="${this.INK}" stroke-width="4.5"><rect x="81" y="95" width="34" height="28" rx="12"/><rect x="125" y="95" width="34" height="28" rx="12"/><path d="M115 105q5 -4 10 0M81 104L71 101M159 104L169 101" fill="none"/></g>` : "";
  },

  // ---- Hats. Hair above `line` is tucked away while the hat is on. ----
  HATS: { crown: 0, witch: 64, top: 62, trilby: 64, laurel: 0 },
  hatHtml(name) {
    const A = this, gold = "#F5B92E", deep = "#C77F12", pale = "#FFE27A";
    if (name === "crown") {
      return A.p("M71 72L60 16L91 42L120 2L149 42L180 16L169 72Q120 86 71 72Z", gold, 5) + A.p("M149 42L180 16L169 72Q160 76 146 78Z", deep, 0).replace("/>", ' opacity=".6"/>')
        + A.line("M69 34L73 56M96 46L119 14", pale, 4.5) + A.p("M70 60Q120 76 170 60L168 78Q120 92 72 78Z", gold, 5) + A.line("M78 67Q98 73 112 73", pale, 3.5)
        + A.o(120, 78, 8, 6.5, "#E11D5B", 3.5) + A.o(94, 74, 5, 5, "#38BDF8", 3) + A.o(146, 74, 5, 5, "#38BDF8", 3)
        + [[60, 14], [120, 0], [180, 14]].map(([x, y]) => A.o(x, y, 6.5, 6.5, pale, 4)).join("");
    }
    if (name === "witch") {
      return A.p("M78 66C90 40 92 12 112 -10C126 -22 150 -18 164 -2C150 -4 142 2 142 12C146 34 152 50 162 66Z", "#4B3A78", 5)
        + A.p("M142 12C146 34 152 50 162 66H138C138 44 134 24 128 4Z", "#36285B", 0) + A.line("M104 14Q110 0 120 -7", "#7A66B3", 5)
        + A.p("M82 46Q120 62 156 46L163 68Q120 84 75 68Z", "#059669", 4.5) + `<rect x="108" y="51" width="24" height="21" rx="4" fill="none" stroke="${A.INK}" stroke-width="10"/><rect x="108" y="51" width="24" height="21" rx="4" fill="none" stroke="${gold}" stroke-width="5"/>`
        + A.p("M36 74C52 58 78 66 120 74C162 66 188 58 204 74C190 92 156 92 120 92C84 92 50 92 36 74Z", "#4B3A78", 5) + A.line("M54 74Q72 72 92 78", "#7A66B3", 4.5);
    }
    if (name === "top") {
      return A.p("M82 68L76 -8Q120 -20 164 -8L158 68Z", "#2D2B3F", 5) + A.p("M142 -14Q156 -12 164 -8L158 68H140Z", "#1D1B2C", 0) + A.p("M82 68L76 -8Q120 -20 164 -8L158 68Z", "none", 5) + A.line("M90 4L93 34", "#6B6890", 6)
        + A.p("M80 42Q120 54 160 42L158 66Q120 78 82 66Z", "#9B1C3F", 4.5) + A.p("M50 66C70 64 90 72 120 72C150 72 170 64 190 66C190 82 160 88 120 88C80 88 50 82 50 66Z", "#2D2B3F", 5) + A.line("M64 74Q80 80 98 80", "#6B6890", 4.5);
    }
    if (name === "trilby") {
      return A.p("M76 68C72 32 86 12 106 14Q120 22 134 14C154 12 168 32 164 68Z", "#6F5A41", 5) + A.line("M120 20Q117 32 120 42M92 30Q96 22 104 22", "#A68B69", 5)
        + A.p("M75 48Q120 62 165 48L165 70Q120 84 75 70Z", "#33261A", 4.5) + A.p("M40 80C56 60 88 72 120 72C152 72 184 60 200 80C178 94 150 88 120 88C90 88 62 94 40 80Z", "#8B7355", 5) + A.line("M58 80Q76 74 98 79", "#B59A78", 4.5);
    }
    if (name === "helmet") {   // worn with the helmet and bayonet
      return A.p("M72 70C70 26 94 4 120 4C146 4 170 26 168 70Z", "#66753F", 5) + A.cut(`he${++A.count}`, "M72 70C70 26 94 4 120 4C146 4 170 26 168 70Z", A.p("M146 0C156 30 156 54 146 80H180V0Z", "#4A5630", 0)) + A.p("M72 70C70 26 94 4 120 4C146 4 170 26 168 70Z", "none", 5)
        + A.line("M88 40Q94 22 110 17", "#A3B173", 6) + A.p("M46 76C62 60 88 62 120 62C152 62 178 60 194 76C178 88 152 84 120 84C88 84 62 88 46 76Z", "#66753F", 5) + A.line("M64 75Q84 69 104 71", "#A3B173", 4.5);
    }
    if (name === "laurel") {
      const leaf = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${A.p("M0 0C-9 -8 -8 -20 0 -26C8 -20 9 -8 0 0Z", gold, 3.8)}${A.line("M0 -4V-18", deep, 2.5)}</g>`;
      const left = [[68, 98, -14], [71, 82, -4], [78, 67, 12], [90, 55, 30], [104, 48, 50]];
      return left.map(([x, y, a]) => leaf(x, y, a - 34) + leaf(x, y, a + 28)).join("") + left.map(([x, y, a]) => leaf(240 - x, y, -a + 34) + leaf(240 - x, y, -a - 28)).join("") + A.o(120, 46, 7, 7, "#E11D5B", 3.5);
    }
    return "";
  },

  // ---- Objects ----
  objectHtml(name) {
    const A = this;
    if (name === "raven") {
      return `<g transform="translate(0 4)">` + A.p("M214 184L236 214L222 212L214 222L202 190Z", "#1B2340", 4.5) + A.p("M172 142C168 122 184 108 200 114C214 120 218 140 220 162C222 186 206 200 190 194C176 188 176 166 172 142Z", "#2B3560", 5)
        + A.p("M192 146C206 144 220 164 220 192C204 192 190 172 192 146Z", "#1B2340", 4) + A.line("M202 160q8 8 10 18", "#53609B", 3.5) + A.p("M176 126L154 134L176 141Z", "#F5B92E", 4) + A.o(188, 129, 5, 5.5, "#fff") + A.o(187, 129.5, 2.8, 3.3, "#24130B") + A.line("M190 196v8M200 196v8", "#C77F12", 4.5) + "</g>";
    }
    return "";   // every other object is staged in avatar-objects.js
  },

  // ---- Scenes ----
  sceneHtml(name, id) {
    const A = this, full = `<rect width="240" height="240" fill="url(#${id}s)"/>`, p = (d, f, o = 1) => `<path d="${d}" fill="${f}" opacity="${o}"/>`;
    const star = (x, y, r) => p(`M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z`, "#FFF6C8");
    if (name === "castle") {
      return A.fade(id + "s", "#1E1B4B", "#6D3FA9") + full + A.o(46, 50, 30, 30, "#FFF1B8").replace("/>", ' opacity=".25"/>') + A.o(46, 50, 21, 21, "#FFF1B8") + star(100, 26, 6) + star(206, 40, 7) + star(18, 108, 5) + star(222, 104, 4)
        + p("M150 240V96H158V88H166V96H172V88H180V96H186V88H194V96H198V66L214 40L230 66V240ZM0 240V150H8V142H18V150H26V142H36V150H44V240Z", "#2E2459") + p("M210 78h8v14h-8ZM168 112h8v14h-8ZM14 164h8v12h-8Z", "#FFD34E") + p("M0 196Q60 172 120 192T240 184V240H0Z", "#1A1638");
    }
    if (name === "fog") {
      return A.fade(id + "s", "#23424A", "#8FB6A0") + full + p("M0 240V92L22 72L44 92V60H56V92L70 104V240ZM170 240V84L190 62L210 84L240 96V240Z", "#1C343B", 0.75) + p("M14 112h12v18h-12ZM36 112h12v18h-12ZM184 104h12v18h-12ZM210 110h12v18h-12Z", "#FFD98A", 0.8)
        + A.o(206, 56, 44, 44, "#FFE8A3").replace("/>", ' opacity=".28"/>') + p("M203 84h7v156h-7Z", "#14252A") + p("M194 44H219L214 80H199Z", "#FFE8A3") + p("M190 40L206 26L223 40V45H190ZM196 79h21v6h-21Z", "#14252A")
        + p("M0 176Q40 160 84 174T170 170T240 176V204Q180 190 120 202T0 200Z", "#DDEFE3", 0.45) + p("M0 214Q60 196 130 212T240 206V240H0Z", "#DDEFE3", 0.5);
    }
    if (name === "storm") {
      return A.fade(id + "s", "#0B2A4A", "#2FA7C4") + full + p("M200 0L174 62H194L176 112L232 46H208L230 0Z", "#FFF3A6") + p("M200 0L174 62H194L176 112L232 46H208L230 0Z", "#fff", 0.35)
        + p("M0 0H240V22a16 16 0 0 1 -30 6a20 20 0 0 1 -38 4a18 18 0 0 1 -34 0a22 22 0 0 1 -42 2a18 18 0 0 1 -34 0a20 20 0 0 1 -36 -2a16 16 0 0 1 -26 0Z", "#0A1F38")
        + p("M0 190L34 108L62 158L78 134L112 200H0ZM240 190L214 112L188 160L172 144L140 200H240Z", "#E8F8FD") + p("M34 108L62 158L78 134L112 200H60L44 150ZM214 112L240 190V200H206Z", "#A9DCEB") + p("M0 186L40 176L90 190L150 178L240 188V240H0Z", "#7CC7DD");
    }
    if (name === "desert") {
      return A.fade(id + "s", "#FDBA5C", "#FFE9B0") + full + A.o(56, 58, 28, 28, "#FFF7D6") + p("M0 168Q60 140 130 162T240 150V240H0Z", "#F0A54A")
        + p("M176 176V86L180 66H194L196 86L194 176ZM204 176V98L210 84L220 90L222 176Z", "#A86A3A") + p("M188 176V70L194 66L196 86L194 176ZM215 176V88L220 90L222 176Z", "#7F4A26") + p("M164 174H234V196H164Z", "#8E562E") + p("M172 182h54v3h-54Z", "#5F3719")
        + p("M0 204Q70 176 140 198T240 190V240H0Z", "#DB8433");
    }
    if (name === "poppies") {
      const poppy = (x, y, r) => p(`M${x} ${y}q-3 14 1 40h3q-4 -24 -1 -40Z`, "#2F7A4B") + A.o(x - r * 0.5, y, r * 0.75, r * 0.7, "#DC2626") + A.o(x + r * 0.5, y, r * 0.75, r * 0.7, "#EF4444") + A.o(x, y - r * 0.4, r * 0.7, r * 0.6, "#F05252") + A.o(x, y, r * 0.28, r * 0.28, "#24130B");
      return A.fade(id + "s", "#9CC9EE", "#F6E3D0") + full + p("M0 150Q60 128 130 146T240 136V240H0Z", "#8DBF7A") + p("M0 178Q80 158 150 174T240 168V240H0Z", "#5E9E5C")
        + [[20, 150, 9], [46, 164, 10], [212, 146, 10], [190, 160, 8], [228, 172, 12], [12, 184, 14], [40, 200, 15], [206, 196, 15], [66, 176, 9]].map((a) => poppy(...a)).join("");
    }
    const [a, b] = A.PLAIN[name] || A.PLAIN.indigo;
    return A.fade(id + "s", a, b) + full + `<circle cx="120" cy="126" r="92" fill="#fff" opacity=".16"/>`;
  },

  // The rare currency: a ruby. Red, so it is never mistaken for the chest's gold coins (which mean points).
  ruby() {
    return `<svg class="ruby" viewBox="0 0 100 90" aria-hidden="true">${this.p("M26 6H74L95 34L50 85L5 34Z", "#E11D5B", 6)}${this.p("M26 6L35 34H5ZM74 6L65 34H95Z", "#F0487C", 0)}${this.p("M26 6H74L65 34H35Z", "#FF86A9", 0)}${this.p("M5 34H35L50 85Z", "#C4124A", 0)}${this.p("M95 34H65L50 85Z", "#97093A", 0)}${this.p("M26 6H74L95 34L50 85L5 34Z", "none", 6)}${this.line("M34 14H50", "#fff", 5, 0.9)}</svg>`;
  },

  // Hats with a brim are not put on top of a turban; the crown and the laurel wreath are fine.
  fits(look) {
    return !(look.hair === "turban" && this.HATS[look.hat]);
  },

  // ---- The whole picture ----
  svg(look, close = false, label = "") {
    const A = this, id = `av${++A.count}`, covered = look.hair === "hijab" || look.hair === "turban";
    const cloth = A.CLOTH[look.wrap || 0], pal = !covered ? A.HAIR[look.hairColour] : [cloth[0], look.wrap === 7 ? "#fff" : "rgba(255,255,255,.38)", cloth[1]];
    const hair = A.hairParts(look.hair, pal);
    const stage = close || !A.staging ? { back: "", mid: "", front: "", shift: 0 } : A.staging(look);
    if (stage.face) look = { ...look, face: stage.face };
    const wants = look.object === "helmet" ? "helmet" : look.hat;
    const hat = this.fits({ ...look, hat: wants }) ? wants : "";
    const cutAt = hat ? A.HATS[hat] || 0 : 0;
    const tuck = (html, n) => (html && cutAt ? A.cut(id + n, `M0 ${cutAt}H240V300H0Z`, html) : html || "");
    const head = (html) => `<g class="av-head">${html}</g>`;
    const figure = A.backHtml(look.outfit) + tuck(hair.back, "h") + A.neckHtml(look) + A.bodyHtml(look.outfit, look, id)
      + head(A.faceHtml(look, id) + tuck(hair.front, "g") + A.glassesHtml(look.glasses)) + (hair.over || "") + head(A.hatHtml(hat));
    return `<svg class="avatar" viewBox="${close ? "38 14 164 164" : "0 0 240 240"}" ${label ? `role="img" aria-label="${label}"` : `aria-hidden="true"`}>${A.sceneHtml(look.scene, id)}<g transform="translate(${close ? "0 10" : "8 30"}) scale(${close ? 1 : 0.93})">${stage.mid}${stage.back}<g transform="translate(${stage.shift} 0)">${figure}</g>${stage.front}</g></svg>`;
  },
};
