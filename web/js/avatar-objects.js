// How each object joins in with the avatar.
// The drawings come from object-art.js. Here each one gets a part to play:
//   scenery  huge, behind the student, who steps to one side (Ozymandias, the portrait, the oak, Banquo's ghost)
//   held     in one hand or two (potion, candle, newspaper...)
//   worn     locket, camera, helmet
// AvatarArt.staging(look) answers with the layers to draw:
//   back (behind the student), mid (light on the scene), front (over the student), shift (how far they step aside),
//   hat (worn in place of their own) and face (a reaction).
Object.assign(AvatarArt, {
  SLEEVE: { inspector: "#8B7355", victorian: "#45425E", tartan: "#A3192F", arctic: "#2F5D7C" },

  // One dagger, floating with "the handle toward my hand" (Act 2, Scene 1). The guard is at 0, 0 and the blade points up.
  dagger() {
    const A = this;
    return A.p("M-9 -4L-9 -58L0 -82L9 -58V-4Z", "#DCE5EF", 4.5) + A.p("M1 -76L7 -58V-6H1Z", "#94A3B8", 0) + A.line("M0 -10V-60", "#64748B", 2.5)
      + A.p("M-7 -52L0 -78L7 -57V-44Q5 -36 3 -43Q0 -30 -2 -41Q-5 -34 -7 -42Z", "#B91C1C", 0) + A.p("M-4 -30q3 -7 5 0a2.8 2.8 0 0 1 -5 0Z", "#B91C1C", 0)
      + A.p("M-6 4H6L5 30H-5Z", "#6B3E1F", 4.5) + A.line("M-4 12L4 9M-4 20L4 17M-3 28L4 25", "#B07A45", 2.6)
      + A.p("M-23 -5Q0 2 23 -5Q27 2 21 6Q0 9 -21 6Q-27 2 -23 -5Z", "#F5B92E", 4.5) + A.o(0, 35, 8, 7.5, "#F5B92E", 4) + A.o(0, 35, 3, 3, "#E11D5B");
  },

  // The inside of a drawing, without the shadow it cast on the ground.
  raw(name) { return ObjectArt.items[name].svg.replace(/<ellipse[^>]*fill="#000"[^>]*\/>/, ""); },
  // Only some of its shapes: `keep` is told each shape's number.
  some(name, keep) { return this.raw(name).split("\n").filter((_, i) => keep(i)).join("\n"); },
  at(svg, x, y, size) { return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 60 60" overflow="visible">${svg}</svg>`; },

  // The objects were drawn without outlines. This adds the avatar's dark outline, and a soft pale glow to lift them
  // off dark scenes. Faint parts (glows, shadows) get no outline.
  outlined(html) {
    const id = `ob${++this.count}`;
    return `<filter id="${id}" filterUnits="userSpaceOnUse" x="-20" y="-40" width="290" height="290" color-interpolation-filters="sRGB">
      <feComponentTransfer in="SourceAlpha" result="solid"><feFuncA type="linear" slope="6" intercept="-3.4"/></feComponentTransfer>
      <feGaussianBlur in="solid" stdDeviation="1.9" result="soft"/><feComponentTransfer in="soft" result="wide"><feFuncA type="linear" slope="9" intercept="-0.9"/></feComponentTransfer>
      <feFlood flood-color="${this.INK}"/><feComposite in2="wide" operator="in" result="dark"/>
      <feGaussianBlur in="wide" stdDeviation="3.5" result="far"/><feFlood flood-color="#FFF8E7" flood-opacity=".5"/><feComposite in2="far" operator="in" result="lift"/>
      <feMerge><feMergeNode in="lift"/><feMergeNode in="dark"/><feMergeNode in="SourceGraphic"/></feMerge></filter><g filter="url(#${id})">${html}</g>`;
  },
  glow(x, y, r, colour, strength) {
    const id = `gl${++this.count}`;
    return `<radialGradient id="${id}"><stop offset="0" stop-color="${colour}" stop-opacity="${strength}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
  },
  table() {
    return this.p("M-20 206H262V250H-20Z", "#7A3B22", 5) + this.line("M-10 216H90M120 220H250", "#A65A35", 3.5);
  },

  // A hand on the end of a sleeve. kind: "grip" (closed round something) or "open" (reaching or warming).
  hand(look, x, y, turn = 0, kind = "grip", flip = false) {
    const A = this, [skin, dark] = A.SKIN[look.skin] || A.SKIN[2];
    const cloth = A.SLEEVE[look.outfit] || A.CLOTH[look.colour][0];
    const sleeve = A.p("M-14 14L-22 130H24L15 14Z", cloth) + A.p("M-17 10H18V22H-17Z", look.outfit === "victorian" || look.outfit === "inspector" ? "#F8FAFC" : cloth);
    const finger = (fx, fy, h, r) => `<g transform="translate(${fx} ${fy}) rotate(${r})">${A.p(`M-4.6 0V${-h}a4.6 4.6 0 0 1 9.2 0V0Z`, skin, 3.5)}</g>`;
    const grip = A.p("M-17 -4C-17 -14 -11 -17 -2 -17H7C15 -17 18 -11 18 -3C18 8 13 14 3 14H-5C-13 14 -17 7 -17 -4Z", skin)
      + A.line("M-16 -7H1M-17 0H1M-15 7H0", dark, 3) + A.p("M16 -9C8 -14 0 -10 -1 -4C0 1 8 2 16 2Z", skin, 3.5);
    const open = finger(-10, -6, 15, -14) + finger(-3, -9, 19, -4) + finger(5, -9, 18, 5) + finger(12, -5, 13, 15)
      + A.p("M-15 -8C-6 -13 8 -13 16 -8C19 4 14 15 1 15C-12 15 -18 4 -15 -8Z", skin) + A.p("M-13 4C-22 2 -26 -6 -22 -10C-18 -13 -13 -7 -8 -3Z", skin, 3.5) + A.line("M-6 0Q2 5 10 -1", dark, 3);
    return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${flip ? -1 : 1} 1)">${sleeve}${kind === "open" ? open : grip}</g>`;
  },

  staging(look) {
    const A = this, n = look.object, none = { back: "", mid: "", front: "", shift: 0 };
    if (n === "raven") return { ...none, front: A.objectHtml(n) };
    if (typeof ObjectArt === "undefined" || !ObjectArt.items[n]) return none;
    const all = A.raw(n), put = (x, y, size, svg = all) => A.outlined(A.at(svg, x, y, size));
    const hand = (...a) => A.hand(look, ...a), dusk = (o) => `<rect x="-20" y="-50" width="300" height="300" fill="#0B1020" opacity="${o}"/>`;
    const act = {
      // ---- Scenery ----
      stoneface: () => ({ shift: -36, back: A.p("M-20 150Q60 128 140 150T270 140V260H-20Z", "#C8A060", 0) + A.at(A.some(n, (i) => i < 15), 84, -6, 226)
        + A.p("M96 206Q150 172 200 184T270 172V260H80Z", "#DDB877", 0) + A.line("M112 196Q156 176 200 184T262 176", "#F3DCA8", 3.5) }),
      portrait: () => ({ shift: -36, back: A.at(all, 90, -22, 204) }),
      oak: () => ({ shift: -36, back: dusk(0.35) + A.glow(206, 20, 90, "#FDE68A", 0.75) + A.at(A.some(n, (i) => i < 7), 78, -8, 236)
        + A.p("M232 -40L206 -10H222L198 26L238 -4H220L248 -40Z", "#FFF3A6", 3.5) + A.p("M196 34Q188 20 198 8Q200 18 206 14Q214 26 206 36Z", "#F97316", 0) + A.p("M199 34Q196 26 201 20Q206 28 204 35Z", "#FDE68A", 0) }),
      ghost: () => ({ shift: -38, face: "shock", back: dusk(0.45) + A.glow(200, 66, 110, "#BAE6FD", 0.55) + A.at(all, 84, -14, 230) }),
      boat: () => ({
        back: dusk(0.5) + A.o(41, 21.5, 23, 23, "#F1F5F9") + A.glow(41, 21.5, 56, "#E2E8F0", 0.4)
          + A.p("M-20 206L34 96L64 126L92 78L176 -30L208 44L226 20L270 92V206Z", "#26223A", 0) + A.line("M-14 196L34 96L64 126L92 78L176 -30L208 44L226 20L262 78M176 -30L160 26L172 52M226 20L216 48M34 96L28 122", "#9AA3BC", 3.5)
          + A.p("M-20 178H270V260H-20Z", "#1E3A5F", 0) + A.line("M-4 188H28M206 186H238M10 198H34M212 198H244", "#8FB0D0", 3),
        front: A.line("M74 196L-14 222M166 196L254 222", A.INK, 12) + A.line("M74 196L-14 222M166 196L254 222", "#C08A55", 6)
          + A.p("M-6 206Q120 222 246 206L232 250H8Z", "#7A4A26", 5) + A.line("M-4 208Q120 224 244 208", "#C08A55", 5) + A.line("M20 224Q120 234 220 224", "#5A3419", 3.5) + hand(66, 198, 18) + hand(174, 198, -18, "grip", true),
      }),
      carew: () => ({ shift: -34, face: "shock", back: dusk(0.35) + A.p("M-20 172H270V260H-20Z", "#17211F", 0) + A.line("M-20 190H270M-20 212H270M150 172V190M200 172V190M174 190V212M226 190V212M150 212V230M204 212V230", "#2C3B38", 3)
        + A.outlined(A.at(A.some(n, (i) => i > 1), 122, 72, 132)) + A.glow(196, 168, 70, "#DDEFE3", 0.3) }),
      // ---- Worn ----
      helmet: () => ({ hat: "helmet", back: A.outlined(`<g transform="translate(180 104) rotate(-66) scale(4.1) translate(-30 -28.5)">${A.some(n, (i) => i >= 2 && i <= 6)}</g>`) }),
      locket: () => ({ front: A.line("M92 176Q104 194 120 197Q136 194 148 176", A.INK, 7) + A.line("M92 176Q104 194 120 197Q136 194 148 176", "#F5B92E", 3.5) + put(76, 153, 88, A.some(n, (i) => i > 0)) }),
      camera: () => ({ mid: A.glow(120, 110, 190, "#EF4444", 0.55), front: A.line("M90 176L84 196M150 176L156 196", A.INK, 9) + A.line("M90 176L84 196M150 176L156 196", "#7A3B22", 4)
        + put(62, 142, 116, A.some(n, (i) => i > 1)) + hand(76, 208, 24) + hand(164, 208, -24, "grip", true) }),
      // ---- In the hands ----
      phone: () => ({ front: put(-8, 128, 100, A.some(n, (i) => i > 1 && i < 12)) + A.line("M160 150Q150 176 128 176T92 196T60 186", A.INK, 6) + A.line("M160 150Q150 176 128 176T92 196T60 186", "#52525B", 2.5)
        + A.line("M170 92Q196 118 164 148", A.INK, 17) + A.line("M170 92Q196 118 164 148", "#26262B", 10) + A.p("M158 82L176 76L184 94L166 102Z", "#26262B") + A.p("M150 140L168 136L176 152L156 160Z", "#26262B") + A.line("M174 100Q188 116 176 134", "#71717A", 3) + hand(188, 124, -10, "grip", true) }),
      paper: () => ({ front: put(53, 122, 134) + hand(62, 202, 14) + hand(180, 204, -14, "grip", true) }),
      will: () => ({ front: put(57, 132, 126) + hand(70, 206, 14) + hand(170, 206, -14, "grip", true) }),
      photo: () => ({ front: put(144, 84, 114) + hand(204, 188, -4, "grip", true) }),
      book: () => ({ front: put(142, 92, 116) + hand(200, 200, -4, "grip", true) }),
      ring: () => ({ front: A.glow(200, 142, 60, "#FFFFFF", 0.7) + put(146, 98, 108) + hand(200, 204, 0, "open") + put(146, 98, 108) }),
      vial: () => ({ mid: A.glow(196, 130, 120, "#A855F7", 0.6), front: put(134, 74, 128) + hand(198, 180, -4, "grip", true) + A.glow(196, 130, 110, "#C084FC", 0.35) + [[186, 74, 5], [204, 58, 3.8], [194, 44, 2.8]].map(([x, y, r]) => A.o(x, y, r, r, "#E9D5FF", 3)).join("") }),
      candle: () => ({ mid: dusk(0.3), front: hand(196, 208, 0, "grip", true) + put(142, 92, 118) + A.glow(201, 118, 130, "#FDBA4C", 0.5) }),
      cane: () => ({ front: A.outlined(`<g transform="translate(196 176) rotate(-128) scale(3.2) translate(-13 -14)">${A.some(n, (i) => i >= 1 && i <= 3)}</g><g transform="translate(222 66) rotate(28) scale(2.6) translate(-44 -44)">${A.some(n, (i) => i > 3)}</g>`)
        + A.line("M186 92L180 80M200 88L200 74M176 104L164 98", "#FFF8E7", 4.5) + hand(198, 184, -4, "grip", true) }),
      goldcrown: () => ({ mid: A.glow(200, 74, 90, "#FDE68A", 0.9), front: put(136, -6, 128) + [[150, 40], [246, 34], [240, 112]].map(([x, y]) => A.line(`M${x} ${y - 6}V${y + 6}M${x - 6} ${y}H${x + 6}`, "#FFF8E7", 3.5)).join("") + hand(200, 168, 0, "open") }),
      daggers: () => ({ mid: dusk(0.4) + A.glow(204, 82, 100, "#FCA5A5", 0.8), front: `<g transform="translate(212 92) rotate(12) scale(1.04)">${A.dagger()}</g>` + A.line("M190 146q10 6 20 1M193 154q7 4 14 1", "#FFE4E6", 3) + hand(200, 194, 4, "open") }),
      fire: () => ({ mid: dusk(0.35), front: hand(50, 200, 16, "open", true) + hand(190, 200, -16, "open") + put(56, 122, 128) + A.glow(120, 180, 150, "#FB923C", 0.5) }),
      // ---- On the table ----
      decanter: () => ({ front: A.table() + put(128, 103, 112) }),
      instruments: () => ({ shift: -24, mid: dusk(0.4) + A.glow(206, 70, 120, "#67E8F9", 0.6), front: A.table() + put(140, 88, 128) + A.line("M214 104L196 84L206 74L182 56M224 100L240 78L230 68L248 48", "#E0FBFF", 4) + A.glow(206, 100, 120, "#67E8F9", 0.35) }),
    }[n];
    return { ...none, ...act() };
  },
});
Object.assign(AvatarArt.HATS, { helmet: 62 });
