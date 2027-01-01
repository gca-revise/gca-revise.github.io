// The avatars, polished: the same simple faces and the same choices as avatar-art.js, with smoother lines, nicer hair and clothes.
//
//  - On for everyone (1 Jan 2027). ?avatars=old shows the first drawings on that device, ?avatars=new comes back.
//  - The dressing room shop uses the same simple drawings of the objects (tile, fit).
//  - Everything is drawn over the old measurements, so hats, objects, prices and saved avatars all still fit.
//  - Simple drawn objects for these avatars to hold: avatar-simple-objects.js.
//  - Whatever is not redrawn here (the scenes) is borrowed from AvatarArt.
//
// Each shape has flat colour, one darker shade, one lighter shine and an outline. No blur or gloss: they should stay plainly cartoon.
const AvatarPolish = Object.assign(Object.create(AvatarArt), {
  LIVE: true,   // false goes back to the first drawings for everyone

  on() {
    const choice = typeof Look !== "undefined" ? Look.remember("avatars", "gca-avatars") : "";
    return choice === "new" || (this.LIVE && choice !== "old");
  },

  // ---- Small drawing helpers ----
  // A colour part of the way (0 to 1) towards another.
  mix(a, b, t) {
    const n = (h, i) => parseInt(h.slice(i, i + 2), 16);
    return "#" + [1, 3, 5].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, "0")).join("");
  },
  f(d, fill, o = 1) { return `<path d="${d}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ""}/>`; },
  // A filled shape with shading kept inside it, then its outline (`edge` when only part of it is outlined).
  shape(d, fill, inside = "", edge = d, w = 4.8) {
    return this.f(d, fill) + (inside ? this.cut(`ps${++AvatarArt.count}`, d, inside) : "") + (edge ? this.line(edge, this.INK, w) : "");
  },
  // A bumpy cloud of hair, lit from the top left.
  cloud(d, lit, c, dk) { return this.shape(d, dk, this.f(lit, c)); },
  pair(d) { return d + `<g transform="matrix(-1 0 0 1 240 0)">${d}</g>`; },   // the same again on the other side

  // The sleeves of a hand holding something match the clothes.
  SLEEVE: { inspector: "#9A815E", victorian: "#2F2C44", tartan: "#B3202F", arctic: "#336689" },

  FACE: "M72.5 98C72.5 64 93 47 120 47C147 47 167.5 64 167.5 98C168.5 138 150 159.5 120 159.5C90 159.5 71.5 138 72.5 98Z",
  BODY: "M22 262C22 218 44 200 82 189C94 185 100 182 104 178H136C140 182 146 185 158 189C196 200 218 218 218 262Z",
  SIDES: "M22 262C22 218 44 200 82 189C90 186.500 96 184 100 181M140 181C144 184 150 186.500 158 189C196 200 218 218 218 262",
  // Sleek hair, close to the head.
  CAP: "M70 107C62 64 84 35 120 35C156 35 178 64 170 107C168 93 163 83 155 76C134 68 106 68 85 76C77 83 72 93 70 107Z",

  // ---- Hair ----
  mirror(b) { return b.map((v, i) => (i % 2 ? v : 240 - v)); },
  // One chunky plait along a curve (start, two bends, end), with a woven V every so often and a gold bead if asked.
  braid([x, y, ax, ay, bx, by, x2, y2], w, c, dk, bead) {
    const at = (t) => { const u = 1 - t, k = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3]; return [k[0] * x + k[1] * ax + k[2] * bx + k[3] * x2, k[0] * y + k[1] * ay + k[2] * by + k[3] * y2]; };
    const pts = Array.from({ length: 41 }, (_, i) => at(i / 40)), step = w * 0.8, d = `M${x} ${y}C${ax} ${ay} ${bx} ${by} ${x2} ${y2}`;
    let gone = step * 0.4, marks = "", glints = "";
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = pts[i - 1], [qx, qy] = pts[i], len = Math.hypot(qx - px, qy - py);
      gone += len;
      if (gone < step || i > 38) continue;
      gone -= step;
      const turn = (Math.atan2(qy - py, qx - px) * 57.3 - 90).toFixed(0), a = w * 0.4, g = (v) => `<g transform="translate(${qx.toFixed(1)} ${qy.toFixed(1)}) rotate(${turn})">${v}</g>`;
      marks += g(this.line(`M${-a} ${-a * 0.7}Q${-a * 0.3} ${a * 0.4} 0 ${a * 0.5}Q${a * 0.3} ${a * 0.4} ${a} ${-a * 0.7}`, dk, 3));
      glints += g(this.line(`M${-a * 0.65} ${a * 0.5}L${-a * 0.3} ${a * 0.85}`, c[1], 2.6));
    }
    return this.line(d, this.INK, w + 6.4) + this.line(d, c[0], w) + marks + glints
      + (bead ? `<rect x="${x2 - w * 0.55}" y="${y2 - 1}" width="${w * 1.1}" height="${w * 0.7}" rx="3" fill="#F5B92E" stroke="${this.INK}" stroke-width="3.400"/>` : "");
  },
  hairParts(name, c) {
    const A = this, [base, light] = c, dk = A.mix(base, "#1A0B10", 0.3), I = A.INK;
    const strands = (d, w = 3.4) => A.line(d, dk, w), shine = (d, o = 0.95) => A.f(d, light, o);
    const under = A.f("M64 112C68 88 78 78 90 72C108 66 132 66 150 72C162 78 172 90 176 112L188 60L176 30C178 58 172 68 158 68C136 60 104 60 86 68C74 74 68 84 60 100Z", dk, 0.7);
    switch (name) {
      case "none": return {};
      case "short": {
        const d = "M70 107C63 88 63 66 75 53C80 44 88 40 95 39C105 31 117 32 124 35C136 29 150 34 156 43C166 46 173 56 174 68C176 82 174 95 170 107C168 95 164 87 158 81Q150 82 146 76Q139 81 132 75Q124 81 116 75Q108 81 101 76Q94 82 86 79C78 86 73 95 70 107Z";
        return { front: A.shape(d, base, A.f("M62 110C68 90 76 78 88 73Q94 76 101 70Q108 75 116 69Q124 75 132 69Q139 75 146 70Q152 76 160 74C172 62 170 48 158 40L190 30V112Z", dk, 0.75)
          + shine("M79 66C81 52 92 45 107 43C98 49 91 56 88 66C85 69 80 69 79 66Z") + shine("M118 45C126 41 136 41 144 45C137 46 131 49 126 53C122 52 118 48 118 45Z", 0.8))
          + strands("M95 39Q90 42 88 47M124 35Q118 38 115 43M156 43Q151 43 147 46M101 76Q105 68 104 61M132 75Q135 68 133 61M158 81Q160 72 157 64") + A.line(d, I, 4.8) };
      }
      case "quiff": {
        const d = "M71 106C66 92 65 77 71 65C67 51 77 38 91 37C97 22 117 14 135 19C148 11 166 15 175 27C171 28 168 30 166 33C177 43 181 59 176 74C176 86 173 96 169 106C168 95 165 87 160 80C148 81 137 77 130 69C120 78 103 82 88 76C79 83 74 93 71 106Z";
        return { front: A.shape(d, base, A.f("M64 110C66 92 74 80 86 72C104 78 120 73 130 62C138 71 150 76 161 74C170 60 172 44 166 33L190 20V112H64Z", dk, 0.75)
          + shine("M80 60C84 47 98 38 115 34C128 31 140 31 150 34C136 36 124 40 113 46C100 53 90 58 80 60Z") + shine("M121 52C131 46 143 43 155 44C146 47 138 51 131 56C127 57 123 55 121 52Z", 0.8))
          + strands("M92 38C87 43 85 48 85 53M90 73C98 69 103 64 106 58M159 77C161 70 160 62 156 56M135 20C129 22 125 25 122 29M145 60C152 57 158 52 161 46") + A.line("M130 68C127 61 130 52 137 46", I, 3.4) + A.line(d, I, 4.8) };
      }
      case "afro": {
        const line = "M70 107C70 98 72 91 77 87a7 7 0 0 1 9 -8a8 8 0 0 1 12 -5a9 9 0 0 1 14 -2a9 9 0 0 1 16 0a9 9 0 0 1 14 2a8 8 0 0 1 12 5a7 7 0 0 1 9 8C168 91 170 98 170 107";
        return {
          back: A.cloud(A.bumps(120, 80, 69, 63, 17, 0.2), A.bumps(113, 72, 68, 62, 17, 0.3), base, dk),
          front: A.f(line + "C182 60 152 40 120 40C88 40 58 60 70 107Z", base) + A.f("M77 87a7 7 0 0 1 9 -8a8 8 0 0 1 12 -5a9 9 0 0 1 14 -2a9 9 0 0 1 16 0a9 9 0 0 1 14 2a8 8 0 0 1 12 5a7 7 0 0 1 9 8C158 72 146 65 120 65C94 65 82 72 77 87Z", dk, 0.7) + A.line(line, I, 4.6)
            + A.line("M72 58q2 -11 12 -14M94 36q6 -8 16 -7M64 80q-3 -8 1 -14M92 55q5 -7 13 -5M118 44q6 -5 13 -1", light, 4.2) + strands("M140 32q9 0 13 8M164 52q9 4 9 13M140 55q8 -1 12 6M176 84q2 8 -2 14M160 72q5 1 7 6", 3.8),
        };
      }
      case "curls": {   // a loose curly bob to the jaw, with a side parting
        const d = "M100 35C82 25 58 38 57 60C44 63 39 80 47 91C35 99 35 116 46 124C39 138 50 154 66 152C74 162 88 164 98 160H142C152 164 166 162 174 152C190 154 201 138 194 124C205 116 205 99 193 91C201 80 196 63 183 58C180 32 126 12 100 35Z";
        const line = "M170 124C163 116 171 105 164 98C157 97 160 87 152 83C143 86 138 78 131 77C117 76 106 68 101 53C98 66 92 73 84 77C85 86 75 88 76 98C68 104 77 115 70 124";
        const all = A.shape(d, base, A.f("M74 100H166V170H74Z", dk) + A.f("M206 60C186 74 190 92 180 98C186 112 176 122 184 132C176 142 180 152 170 164H210Z", dk, 0.7) + A.f("M40 128C50 138 60 134 64 126C68 140 64 150 76 164H44Z", dk, 0.7)
          + A.f("M96 40C112 48 126 66 152 70C166 74 172 84 176 98L166 110L130 86L100 70Z", dk, 0.55)
          + shine("M68 62C70 48 82 40 93 42C84 48 80 56 78 66C75 69 68 67 68 62Z") + shine("M122 34C140 30 160 40 166 54C154 45 142 43 126 44C120 43 118 36 122 34Z", 0.85) + shine("M50 106C49 100 53 97 58 97C56 103 57 109 60 114C56 117 51 112 50 106Z", 0.8));
        const locks = strands("M57 60C60 68 66 70 70 69M47 91C54 95 62 91 64 84M46 124C54 125 60 120 60 112M183 58C180 66 174 68 169 66M193 91C186 95 178 91 176 84M194 124C186 125 180 120 180 112M112 44C124 56 140 58 152 60", 3.8);
        return { back: all, front: A.cut(`cu${++AvatarArt.count}`, `M0-60H240V240H170V124${line.slice(8)}V240H0Z`, all + locks) + A.line(line, I, 4.6) };
      }
      case "long": {
        const d = "M108 36C80 34 60 56 63 92C64 105 66 114 70 122C75 110 76 99 82 89C94 82 105 70 112 55C122 71 142 82 157 88C164 98 165 110 170 122C174 114 176 105 177 92C180 54 152 30 108 36Z";
        const lock = "M69 106C66 132 60 154 53 174C48 190 50 208 58 222C61 217 64 215 67 219C70 224 74 225 77 220C86 208 90 194 88 178C86 160 76 142 74 116Z";
        const side = (tone, o) => A.shape(lock, base, A.f("M76 116C80 146 78 176 68 226H100V116Z", dk, tone) + shine("M62 170C58 184 57 196 60 208C64 198 67 186 68 172C67 166 64 165 62 170Z", o), "M69 118C66 136 60 154 53 174C48 190 50 208 58 222C61 217 64 215 67 219C70 224 74 225 77 220C86 208 90 194 88 178C86 160 78 146 75 124");
        return {
          back: A.shape("M63 96C54 40 88 32 120 32C152 32 186 40 177 96C178 134 184 162 192 188C190 214 150 224 120 224C90 224 50 214 48 188C56 162 62 134 63 96Z", dk),
          over: side(0.7, 0.9) + `<g transform="matrix(-1 0 0 1 240 0)">${side(0.7, 0.5)}</g>`,
          front: A.shape(d, base, A.f("M62 112C70 88 92 78 110 46C124 66 150 76 172 92L184 122L190 60C176 50 178 90 160 80C140 72 120 56 112 44C102 64 80 72 62 98Z", dk, 0.55)
            + shine("M74 74C78 58 88 48 100 44C92 53 86 64 80 76C77 79 73 78 74 74Z") + shine("M130 46C144 48 156 57 162 70C152 63 142 57 131 52C127 50 127 46 130 46Z", 0.85)) + strands("M104 42C96 60 84 72 74 84M124 42C138 58 156 66 168 82") + A.line(d, I, 4.8),
        };
      }
      case "bun": {
        const ball = "M97 28C94 11 106 1 121 2C137 2 147 13 143 28C140 41 130 46 120 46C109 46 99 41 97 28Z";
        return {
          back: A.shape(ball, base, A.f("M128 0C140 14 138 34 118 48H156V0Z", dk, 0.7) + shine("M104 20C106 12 113 8 120 8C114 12 110 18 108 25C106 27 103 24 104 20Z")) + strands("M100 30Q118 36 142 24M106 40Q124 42 138 34"),
          front: A.shape(A.CAP, base, under + shine("M82 66C85 54 94 46 105 43C98 51 93 60 90 69C87 72 81 70 82 66Z")) + strands("M96 70Q104 52 115 42M120 68V42M144 70Q136 52 125 42M160 78Q154 58 136 44") + A.line(A.CAP, I, 4.8)
            + A.line("M104 38Q120 45 136 38", I, 10) + A.line("M104 38Q120 45 136 38", "#F5B92E", 5.5),
        };
      }
      case "puffs": {
        const puff = (x, s) => A.cloud(A.bumps(x, 45, 32, 31, 12, 0.1), A.bumps(x - 5, 40, 30, 29, 12, 0.3), base, dk) + A.line(`M${x - 20} 38q3 -10 13 -12M${x - 6} 48q4 -6 11 -3`, light, 3.8) + strands(`M${x + 10} 30q8 3 9 11M${x + 6} 62q7 0 11 -5`, 3.6);
        return {
          back: puff(64) + puff(176),
          front: A.shape(A.CAP, base, under + shine("M98 46C104 42 110 40 115 40C113 47 111 53 107 58C101 57 97 51 98 46Z", 0.8)) + strands("M104 70Q98 56 86 50M136 70Q142 56 154 50M86 76Q84 66 80 60M154 76Q156 66 160 60") + A.line("M120 70V37", I, 3) + A.line(A.CAP, I, 4.8)
            + A.pair(A.line("M76 66Q80 54 91 48", I, 10.5) + A.line("M76 66Q80 54 91 48", "#F5B92E", 6)),
        };
      }
      case "braids": {   // long braids from a centre parting, falling in front of the shoulders
        const left = [[116, 37, 58, 26, 54, 90, 46, 196], [117, 46, 72, 40, 64, 100, 61, 212], [118, 56, 88, 60, 70, 96, 77, 200]];
        ++AvatarArt.count;
        const half = (n, list, d) => A.cut(`br${n}${AvatarArt.count}`, d, list.map((b) => A.braid(b, 12.5, c, dk, true)).join(""));
        const all = half("l", left, "M0-60H120V260H0Z") + half("r", left.map(A.mirror), "M120-60H240V260H120Z") + A.line("M120 35V63", I, 4);
        const cut = (n, d) => A.cut(`br${n}${AvatarArt.count}`, d, all);
        return { back: A.shape("M62 80C62 40 178 40 178 80L172 200H68Z", dk), front: A.f("M66 98C68 66 92 44 120 38C148 44 172 66 174 98C160 84 134 74 120 56C106 74 80 84 66 98Z", dk) + cut("f", "M0-60H240V130H0Z"), over: cut("o", "M0 129H240V260H0Z") };
      }
      case "canerows": {   // plaits lying flat, running back from the hairline, with the ends hanging behind the ears
        const cap = "M71 106C60 62 84 37 120 37C156 37 180 62 169 106C167 88 160 78 148 73C130 67 110 67 92 73C80 78 73 88 71 106Z";
        const rows = [[120, 80, 120, 28], [103, 82, 106, 28], [86, 86, 90, 30], [72, 100, 72, 36], [62, 122, 57, 54]];
        const plait = ([x, y, x2, y2]) => A.braid([x, y, x + (x2 - x) * 0.2, y - 14, x2, y2 + 14, x2, y2], 13, c, dk, false);
        const ends = [[72, 104, 62, 130, 60, 150, 56, 172], [84, 110, 76, 136, 76, 156, 75, 180]];
        return { back: [...ends, ...ends.map(A.mirror)].map((b) => A.braid(b, 11, c, dk, true)).join(""),
          front: A.cut(`cr${++AvatarArt.count}`, cap, A.f(cap, I) + [...rows.slice(1).map(A.mirror), ...rows].map(plait).join("")) + A.line(cap, I, 5) };
      }
      case "locs": {
        const loc = ([x, y, cx, cy, x2, y2], w = 10) => {
          const d = `M${x} ${y}Q${cx} ${cy} ${x2} ${y2}`, n = Math.round(Math.hypot(x2 - x, y2 - y) / 11);
          let marks = "";
          for (let i = 1; i < n; i++) {
            const t = i / n, q = (a, b, e) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * e;
            const turn = Math.atan2(2 * (1 - t) * (cy - y) + 2 * t * (y2 - cy), 2 * (1 - t) * (cx - x) + 2 * t * (x2 - cx)) * 57.3 - 90;
            marks += `<path transform="translate(${q(x, cx, x2).toFixed(1)} ${q(y, cy, y2).toFixed(1)}) rotate(${turn.toFixed(0)})" d="M${-w * 0.32} -2.500Q0 2.500 ${w * 0.32} 0" fill="none" stroke="${i % 3 ? dk : light}" stroke-width="2.600" stroke-linecap="round"/>`;
          }
          return A.line(d, I, w + 7) + A.line(d, base, w) + marks;
        };
        const both = (list, w) => list.map(([x, y, cx, cy, x2, y2]) => loc([x, y, cx, cy, x2, y2], w) + loc([240 - x, y, 240 - cx, cy, 240 - x2, y2], w)).join("");
        return {
          back: both([[84, 60, 52, 90, 52, 146], [88, 60, 62, 100, 64, 162], [96, 60, 74, 110, 78, 170]], 11),
          front: A.shape("M68 92C58 52 88 33 120 33C152 33 182 52 172 92C162 74 142 64 120 60C98 64 78 74 68 92Z", base)
            + both([[106, 38, 60, 48, 63, 128], [110, 38, 72, 52, 72, 108], [114, 40, 84, 54, 84, 88], [117, 42, 98, 56, 100, 80]], 10) + loc([121, 40, 116, 56, 118, 78], 10),
        };
      }
      case "hijab": {   // an under-scarf at the forehead, a smooth wrap, and one end crossed under the chin and over the shoulder
        const dark = c[2], wrap = "M120 29C82 29 63 58 63 101C63 125 64 140 57 154C49 168 41 180 41 197C62 216 92 223 120 223C148 223 178 216 199 197C199 180 191 168 183 154C176 140 177 125 177 101C177 58 158 29 120 29Z";
        const face = "M120 68C96 68 81 86 81 110C81 138 98 157 120 157C142 157 159 138 159 110C159 86 144 68 120 68Z", id = `hj${++AvatarArt.count}`;
        const over = "M159 116C160 142 146 162 120 164C94 166 66 174 44 196C62 216 92 223 120 223C152 214 178 194 182 156C178 144 176 130 176 112Z";
        return { front: `<path fill-rule="evenodd" d="${wrap}${face}" fill="${base}"/>`
          + A.cut(id, wrap, A.f("M150 26C172 54 172 88 172 118L206 150V20Z", dark, 0.85) + A.f("M62 118C68 146 78 158 92 166C76 172 58 182 44 196L30 150Z", dark, 0.8)
            + A.f(over, base) + A.f("M178 128C180 172 154 204 112 222H210V120Z", dark, 0.8) + A.f("M158 126C156 148 142 160 120 163C104 165 88 169 74 176C100 176 124 176 142 168C156 160 163 146 163 124Z", dark, 0.75)
            + A.line("M171 146C164 176 138 192 106 197C90 200 76 206 66 212", dark, 4) + A.line("M150 176C132 186 112 184 92 190", light, 4) + A.line("M159 116C160 142 146 162 120 164C94 166 66 174 44 196", A.INK, 4))
          + A.shape("M82 100C84 80 100 67 120 67C140 67 156 80 158 100C150 86 136 79 120 79C104 79 90 86 82 100Z", dark, "", undefined, 3.4)
          + `<path d="${wrap}${face}" fill="none" stroke="${I}" stroke-width="4.800" stroke-linejoin="round"/>`
          + shine("M75 76C79 56 92 43 108 39C98 49 89 60 83 76C80 80 74 80 75 76Z") + shine("M71 104C70 96 71 91 73 87C77 90 77 97 76 105C75 108 71 108 71 104Z", 0.8) };
      }
      case "turban": {
        const dark = c[2], d = "M67 103C44 60 66 8 120 8C174 8 196 60 173 103C166 86 148 72 120 57C92 72 74 86 67 103Z";
        return { front: A.shape(d, base, A.f("M150 4C178 30 180 70 164 100L200 110V0Z", dark, 0.8) + A.f("M62 92C80 74 104 62 126 52L120 62C94 74 78 86 66 106Z", dark, 0.8)
          + A.f("M178 92C160 74 142 64 122 56L120 64C146 76 162 86 174 106Z", dark, 0.8) + shine("M74 58C84 42 104 32 128 28C108 38 92 50 80 64C76 66 72 62 74 58Z") + shine("M90 28C100 19 114 15 128 16C116 20 106 25 97 32C92 34 88 31 90 28Z", 0.8)
          + A.line("M54 82C78 56 112 48 150 12M58 50C76 32 100 24 124 9M186 80C168 62 146 54 121 57M188 54C174 42 160 34 138 28", A.INK, 3.6) + A.line("M68 90C86 70 108 60 130 46M174 72C164 62 154 56 142 50", dark, 3.4)) };
      }
    }
    return {};
  },

  // ---- Clothes ----
  // Folds and shade that every top shares.
  folds(c, dk, li) {
    return this.f("M170 186C194 204 196 232 188 262H226V190Z", dk, 0.8) + this.f("M60 262C64 246 62 232 56 220C70 228 76 244 74 262Z", dk, 0.75) + this.f("M34 232C38 216 50 207 66 202C54 211 46 222 43 236C41 242 33 239 34 232Z", li, 0.7);
  },
  seams() { return this.line("M56 221C62 234 64 247 62 262M184 221C178 234 176 247 178 262", this.INK, 3.4); },
  // Skin and T-shirt in an open collar.
  tee(look) {
    const [, dark] = this.SKIN[look.skin] || this.SKIN[2], deep = this.mix(dark, "#4A1E10", 0.25);
    return this.f("M98 170H142L121 214H119Z", "#F8FAFC") + this.f("M101 178H139L136 186Q120 196 104 186Z", "#CBD5E1") + this.f("M102 160H138V181Q120 193 102 181Z", dark)
      + this.f("M101 158Q120 176 139 158V150H101Z", deep) + this.line("M102 181Q120 193 138 181", this.INK, 3.6) + this.line("M101 154V180M139 154V180");
  },
  bodyHtml(name, look) {
    const A = this, I = A.INK, [c, dark] = A.CLOTH[look.colour] || A.CLOTH[0], B = A.BODY;
    const base = (col, extra = "") => { const dk = A.mix(col, "#0B0A1E", 0.28), li = A.mix(col, "#FFFFFF", 0.22); return A.shape(B, col, A.folds(col, dk, li) + extra, A.SIDES); };
    const collar = (d, fill, tone) => A.pair(A.shape(d, fill, tone, d, 4.2));
    const button = (x, y, col = "#fff") => `<circle cx="${x}" cy="${y}" r="3.400" fill="${col}" stroke="${I}" stroke-width="2.200"/>`;
    if (name === "tartan") {
      const v = [20, 58, 96, 134, 172, 210].map((x) => `M${x} 170V262`).join(""), h = [204, 236].map((y) => `M10 ${y}H230`).join("");
      const cloak = "M22 262C22 218 44 200 82 189L98 182C106 204 112 226 114 262ZM218 262C218 218 196 200 158 189L142 182C134 204 128 226 126 262Z";
      return A.shape(B, "#E9DCC3", A.f("M104 178H136V262H104Z", "#D3C09C") + A.f("M112 178H121V262H112Z", "#F6EDDA"), "")
        + A.shape(cloak, "#B3202F", A.line(v, "#1F5B3F", 14, 0.8) + A.line(h, "#1F5B3F", 13, 0.7) + A.line(v, "#F5C542", 2.2) + A.line(h, "#F5C542", 2.2)
          + A.f("M170 186C194 204 196 232 188 262H226V190Z", "#3B0A18", 0.35) + A.f("M98 182C106 204 112 226 114 262H98C98 230 94 204 86 188ZM142 182C134 204 128 226 126 262H136C138 230 144 206 152 188Z", "#3B0A18", 0.35))
        + A.cloud(A.bumps(120, 183, 45, 12, 15), A.bumps(117, 179, 43, 11, 15, 0.1), "#7A563C", "#553726") + A.line("M88 180l6 6M106 186l5 6M130 186l4 6M150 180l-2 7", "#A47B57", 3.4)
        + A.o(80, 208, 13, 13, "#F5B92E", 4) + A.line("M72 205a9 9 0 0 1 8 -6", "#FFE27A", 3) + A.o(80, 208, 5.5, 5.5, "#E11D5B", 2.4);
    }
    if (name === "victorian") {
      return base("#2F2C44") + A.f("M97 176H143L124 262H116Z", "#F8FAFC") + A.shape("M99 206L120 220L141 206L148 262H92Z", "#8A2347", A.f("M121 218L141 206L148 262H126Z", "#651531", 0.8), undefined, 3.6) + button(120, 234, "#F5B92E") + button(120, 248, "#F5B92E")
        + collar("M99 180L84 186L72 214L90 218L86 226L112 262H78Q62 224 60 197L82 187Z", "#4C4868", A.f("M99 180L84 186L76 212L84 214L92 192Z", "#6C6791", 0.8) + A.f("M86 226L112 262H78L74 222Z", "#38344F", 0.8))
        + collar("M100 172L119 188L105 199L92 184Z", "#F8FAFC", A.f("M100 184L119 188L105 199Z", "#CBD5E1"))
        + A.pair(A.shape("M119 189C111 180 103 178 100 182C97 188 98 195 102 199C109 199 115 195 119 189Z", "#D6336C", A.f("M100 192L119 189L104 200Z", "#A3204F"), undefined, 3.6)) + A.shape("M114 184H126L127 195H113Z", "#D6336C", A.f("M120 184H128V196H120Z", "#A3204F"), undefined, 3.4);
    }
    if (name === "inspector") {
      return base("#9A815E") + A.f("M97 176H143L122 240H118Z", "#F8FAFC") + A.f("M99 182L118 192L112 204Z", "#CBD5E1")
        + A.shape("M113 190H127L125 201L130 236L120 248L110 236L115 201Z", "#3B4A6B", A.f("M121 190H128L126 201L131 236L120 248Z", "#2A3650") + A.line("M112 222L128 212M113 236L129 224", "#5A6C95", 3), undefined, 3.8)
        + collar("M96 178L80 184L58 204L78 212L70 222L117 262L118 236Z", "#B79C76", A.f("M96 178L118 236V262L104 236L92 190Z", "#8E7451", 0.75) + A.f("M80 184L62 203L70 206L90 188Z", "#D2B992", 0.9))
        + collar("M100 172L119 189L106 201L93 184Z", "#F8FAFC", A.f("M100 185L119 189L106 201Z", "#CBD5E1")) + A.pair(button(92, 252, "#6B4F2F"));
    }
    if (name === "arctic") {
      return base("#336689", A.f("M114 190H126V262H114Z", "#234B68")) + A.line("M120 192V262", I, 4)
        + [214, 238].map((y) => A.line(`M104 ${y}H136`, I, 6.4) + A.line(`M104 ${y}H136`, "#E9DCC3", 3) + A.pair(`<rect x="94" y="${y - 5.5}" width="13" height="11" rx="4" fill="#C98B4B" stroke="${I}" stroke-width="3"/>`)).join("") + A.seams()
        + A.cloud(A.bumps(120, 183, 55, 14, 16), A.bumps(116, 178, 54, 13, 16, 0.1), "#FBF4E8", "#DCCBB0") + A.line("M80 181q4 -5 9 -2M104 189q5 -5 10 -1M130 188q5 -4 10 0M152 179q5 -3 9 2", "#C9B594", 3.2);
    }
    const dk = A.mix(dark, c, 0.15), li = A.mix(c, "#FFFFFF", 0.25);
    if (name === "shirt") {
      return A.tee(look).replace(/^/, A.shape(B, c, A.folds(c, dk, li) + A.f("M121 200H132V262H121Z", dk, 0.7) + A.f("M72 200C82 212 98 222 118 224L104 232C88 226 76 214 72 200Z", dk, 0.5) + A.f("M168 200C158 212 142 222 122 224L136 232C152 226 164 214 168 200Z", dk, 0.5), A.SIDES))
        + A.line("M119 212V262", I, 3.4) + button(126, 226) + button(126, 246) + A.seams()
        + A.shape("M148 226H172V238Q160 246 148 238Z", c, A.f("M148 226H172V231H148Z", dk, 0.8), undefined, 3)
        + collar("M102 166C96 170 90 176 86 183L102 210L120 212C114 200 106 190 101 180Z", c, A.f("M101 180C106 190 114 200 120 212L102 210L108 204C104 196 98 188 96 180Z", dk, 0.7) + A.f("M90 183C92 178 95 175 98 172L99 184L104 200Z", li, 0.6));
    }
    const L = "M103 163C88 164 76 176 79 191C83 207 101 216 120 217C116 205 105 192 101 178Z", R = "M137 163C152 164 164 176 161 191C157 207 139 216 120 217C124 205 135 192 139 178Z", cords = "M107 212C106 222 107 232 105 243M133 212C134 221 132 229 134 238";
    return A.f(B, c) + A.tee(look) + A.cut(`ph${++AvatarArt.count}`, B, A.folds(c, dk, li) + A.f("M76 196C84 214 102 224 120 225C138 224 156 214 164 196L170 204C160 226 140 235 120 235C100 235 80 226 70 204Z", dk, 0.8)) + A.seams() + A.line(A.SIDES, I, 4.8)   // hoodie
      + A.shape(L, c, A.f("M101 166C99 184 108 204 122 220H112C98 204 92 184 96 164Z", dk, 0.9) + A.f("M84 184C84 175 89 170 94 168C90 176 90 184 92 192C90 196 84 192 84 184Z", li, 0.75), L, 4.4) + A.shape(R, c, A.f("M139 160C141 184 132 204 118 220H170V160Z", dk, 0.65), R, 4.4)
      + A.line(cords, I, 7.6) + A.line(cords, "#FFF7EC", 3.8) + A.line("M105 241v5M134 236v5", I, 8) + A.line("M105 241v5M134 236v5", "#F5B92E", 3.6);
  },
  backHtml(name, look) {   // behind the head: the fur hood, or the inside of the hoodie's hood
    const A = this;
    if (name === "arctic") return A.cloud(A.bumps(120, 112, 77, 80, 20), A.bumps(116, 107, 76, 79, 20, 0.1), "#FBF4E8", "#DCCBB0") + A.o(120, 112, 67, 70, "#1F4560", 4);
    return name === "hoodie" ? A.shape("M78 190C74 172 86 158 103 156H137C154 158 166 172 162 190Q120 214 78 190Z", A.mix((A.CLOTH[look.colour] || A.CLOTH[0])[1], "#0B0A1E", 0.35)) : "";
  },

  // ---- Head and face ----
  faceHtml(look, id) {
    const A = this, [skin, dark] = A.SKIN[look.skin] || A.SKIN[2], covered = look.hair === "hijab" || look.hair === "turban";
    const brow = covered ? "#2B2024" : A.HAIR[look.hairColour][0], blush = A.mix(skin, look.skin > 2 ? "#C2503E" : "#F0626B", look.skin > 2 ? 0.2 : 0.3);
    const eye = (x) => `<g class="av-eye">${A.o(x, 109, 6.4, 8.4, "#24130B")}<circle cx="${x + 2.2}" cy="105.300" r="2.600" fill="#fff"/></g>`;
    const mouth = {
      shock: A.shape("M120 129C126 129 129 134 129 140C129 147 126 151 120 151C114 151 111 147 111 140C111 134 114 129 120 129Z", "#7A1F2B", A.f("M110 146Q120 140 130 146V154H110Z", "#E8696B"), undefined, 4),
      grin: A.shape("M99 130Q120 135 141 130C140 144 133 151.500 120 151.500C107 151.500 100 144 99 130Z", "#7A1F2B", A.f("M99 129Q120 135 141 130L139 138Q120 142 101 138Z", "#fff") + A.f("M106 150C109 143 131 143 134 150L120 156Z", "#E8696B"), undefined, 4),
      calm: A.line("M108 138Q121 141 133 136"),
      smile: A.line("M102 133.500Q120 149 138 133.500"),
    }[look.face] || "";
    const shade = covered ? "" : look.hair === "none" ? A.f("M84 72C90 60 101 54 112 53C104 59 96 66 91 75C88 79 82 77 84 72Z", "#fff", 0.3) : A.f("M66 112C72 94 80 86 88 83C104 80 136 80 152 83C162 88 168 98 172 112V40H66Z", dark, 0.55);
    return (look.hair === "hijab" ? "" : A.shape("M75 99C66 95 59 101 60 111C61 121 68 127 77 123Z", skin, "", undefined, 4.4) + A.shape("M165 99C174 95 181 101 180 111C179 121 172 127 163 123Z", dark, "", undefined, 4.4) + A.line("M66 107Q71 106 72 113", dark, 3))
      + A.shape(A.FACE, skin, A.f("M168 60C166 118 152 146 112 162H190V50Z", dark, 0.5) + shade + `<ellipse cx="87" cy="127" rx="11" ry="7" fill="${blush}"/><ellipse cx="153" cy="127" rx="11" ry="7" fill="${blush}"/>`)
      + eye(100) + eye(140)
      + A.line(look.face === "shock" ? "M88 89Q98 80 109 86M131 86Q142 80 152 89" : look.face === "calm" ? "M90 95Q99 91 109 94M131 92Q141 86 150 91" : "M90 94Q99 87.500 109 92M131 92Q141 87.500 150 94", brow, 5)
      + A.line("M117.500 117Q114 124 121 125", look.skin > 3 ? A.mix(dark, "#1A0B10", 0.25) : dark, 3.8) + mouth;
  },
  neckHtml(look) {
    const dark = (this.SKIN[look.skin] || this.SKIN[2])[1];
    return this.shape("M102 142V188H138V142Z", dark, this.f("M98 160Q120 176 142 160V140H98Z", this.mix(dark, "#4A1E10", 0.25)));
  },
  glassesHtml(on) {
    const A = this;
    return on ? A.pair(`<rect x="80.500" y="95" width="35" height="29" rx="13" fill="rgba(255,255,255,.1)" stroke="${A.INK}" stroke-width="4.400"/>${A.line("M80.500 105L70 101", A.INK, 4.4)}`) + A.line("M115.500 106Q120 101 124.500 106", A.INK, 4.4) + A.line("M88 107Q89 101 94 100M133 107Q134 101 139 100", "#fff", 2.8, 0.75) : "";
  },

  // ---- Hats ----
  PRESS: { curls: 0.88, afro: 0.95 },
  HATS: { crown: 0, witch: 77, top: 76, trilby: 80, laurel: 0, helmet: 76 },   // hair above this line is tucked away
  hatHtml(name) {
    const A = this, gold = "#F5B92E", deep = "#C77F12", pale = "#FFE27A", I = A.INK;
    if (name === "crown") {
      const d = "M71 74C66 56 62 36 60 18C70 30 81 38 92 43C103 34 112 20 120 4C128 20 137 34 148 43C159 38 170 30 180 18C178 36 174 56 169 74Q120 88 71 74Z", band = "M70 61Q120 77 170 61L168 79Q120 93 72 79Z";
      return A.shape(d, gold, A.f("M120 0C130 24 140 40 148 43C160 38 172 28 184 14L172 80H136C138 54 130 28 120 0Z", deep, 0.55) + A.f("M66 30C70 36 74 40 79 43L82 66L75 64Z", pale, 0.9) + A.f("M118 18C114 30 108 40 101 46L104 66L112 67Z", pale, 0.8))
        + A.shape(band, gold, A.f("M130 60L172 58V90H126Z", deep, 0.5) + A.line("M78 69Q92 74 106 75", pale, 3.4)) + A.o(120, 80, 8, 6.5, "#E11D5B", 3.4) + A.o(117.5, 78, 2.2, 1.6, "#FF9DB8") + A.pair(A.o(93, 76, 5, 5, "#38BDF8", 3))
        + [[60, 15], [120, 1], [180, 15]].map(([x, y]) => A.o(x, y, 6.5, 6.5, pale, 4)).join("");
    }
    if (name === "witch") {
      const cone = "M76 68C90 44 90 16 110 -8C124 -24 150 -20 166 -3C152 -6 143 2 143 13C146 35 153 52 164 68Z", brim = "M34 75C52 58 78 67 120 75C162 67 188 58 206 75C192 93 156 94 120 94C84 94 48 93 34 75Z";
      return A.shape(cone, "#544285", A.f("M128 -4C136 24 138 48 134 74H170L160 -10Z", "#36285B", 0.9) + A.f("M94 44C98 24 106 6 120 -6C115 10 110 28 107 46C103 50 95 49 94 44Z", "#7A66B3", 0.9)) + A.line("M143 13Q137 17 132 15M146 30Q140 34 133 32", I, 3.2)
        + A.shape("M82 47Q120 63 157 47L164 69Q120 85 75 69Z", "#0B8A60", A.f("M134 52L168 44V78H132Z", "#04603F", 0.8)) + `<rect x="108" y="53" width="24" height="21" rx="5" fill="none" stroke="${I}" stroke-width="10"/><rect x="108" y="53" width="24" height="21" rx="5" fill="none" stroke="${gold}" stroke-width="5"/>`
        + A.shape(brim, "#544285", A.f("M60 100C100 90 170 96 210 72V100Z", "#36285B", 0.8) + A.line("M54 74Q72 72 94 78", "#7A66B3", 4.4));
    }
    if (name === "top") {
      const tall = "M82 70C81 44 78 18 74 -6Q120 -20 166 -6C162 18 159 44 158 70Z", brim = "M48 67C68 64 90 74 120 74C150 74 172 64 192 67C194 84 160 91 120 91C80 91 46 84 48 67Z";
      return A.shape(tall, "#34314A", A.f("M136 -14H170L160 74H132C138 44 140 14 136 -14Z", "#1D1B2C", 0.95) + A.f("M86 2C92 0 98 0 102 0C100 14 100 26 101 38C97 42 92 41 91 37C90 24 88 13 86 2Z", "#6B6890", 0.9))
        + A.shape("M80 43Q120 56 160 43L158 69Q120 81 82 69Z", "#A8234A", A.f("M132 46L162 42V80H128Z", "#741330", 0.8) + A.line("M88 53Q98 57 108 58", "#D65478", 3.4)) + A.shape(brim, "#34314A", A.f("M70 96C110 86 170 92 196 72V96Z", "#1D1B2C", 0.9) + A.line("M62 74Q80 80 100 81", "#6B6890", 4.2));
    }
    if (name === "trilby") {
      const top = "M75 70C70 44 78 14 102 15C110 15 114 22 120 22C126 22 130 15 138 15C162 14 170 44 165 70Z", brim = "M38 82C54 60 88 74 120 74C152 74 186 60 202 82C180 95 150 90 120 90C90 90 60 95 38 82Z";
      return A.shape(top, "#8B7355", A.f("M138 12C148 32 146 54 140 76H176V10Z", "#5F4A32", 0.8) + A.f("M86 44C87 32 92 25 101 23C97 32 96 40 96 48C94 52 87 50 86 44Z", "#B59A78", 0.9)) + A.line("M120 22Q116 32 120 42", I, 3.4)
        + A.shape("M75 49Q120 63 165 49L165 71Q120 85 75 71Z", "#3E2F20", A.f("M134 52L168 46V80H130Z", "#261B10", 0.8)) + A.shape(brim, "#8B7355", A.f("M60 98C110 86 170 94 206 78V100Z", "#5F4A32", 0.8) + A.line("M58 80Q76 75 98 80", "#B59A78", 4.2));
    }
    if (name === "helmet") {   // worn with the helmet and bayonet
      const dome = "M71 71C69 27 93 5 120 5C147 5 171 27 169 71Z", brim = "M44 78C60 61 88 63 120 63C152 63 180 61 196 78C178 90 152 86 120 86C88 86 62 90 44 78Z";
      return A.shape(dome, "#6D7D44", A.f("M140 0C156 26 156 52 146 76H180V0Z", "#4A5630", 0.9) + A.f("M84 46C87 30 97 19 111 16C103 25 97 35 95 48C92 53 84 52 84 46Z", "#A3B173", 0.9)) + A.shape(brim, "#6D7D44", A.f("M60 96C110 82 170 90 200 74V96Z", "#4A5630", 0.8) + A.line("M64 77Q84 71 106 73", "#A3B173", 4.2));
    }
    if (name === "laurel") {
      const leaf = (x, y, a, tone) => `<g transform="translate(${x} ${y}) rotate(${a})">${A.shape("M0 0C-10 -7 -9 -20 0 -28C9 -20 10 -7 0 0Z", gold, A.f("M0 2V-30H12V2Z", tone, 0.6), undefined, 3.6)}${A.line("M0 -5V-19", deep, 2.2)}</g>`;
      const left = [[68, 100, -14], [71, 84, -4], [78, 69, 12], [90, 56, 30], [104, 49, 50]];
      return A.pair(left.map(([x, y, a]) => leaf(x, y, a - 34, deep) + leaf(x, y, a + 28, deep)).join("")) + A.o(120, 47, 7, 7, "#E11D5B", 3.5) + A.o(118, 45, 2, 1.8, "#FF9DB8");
    }
    return "";
  },
});
