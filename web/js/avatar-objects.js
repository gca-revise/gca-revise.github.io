// How each object joins in with the avatar.
// The pictures come from object-art.js. Here each one gets a part to play:
//   scenery  huge, behind the student, who steps to one side (Ozymandias, the portrait, the oak, Banquo's ghost)
//   held     in one hand or two (potion, candle, newspaper...)
//   worn     locket, camera, helmet
// AvatarArt.staging(look) answers with the layers to draw:
//   back (behind the student), mid (light on the scene), front (over the student), shift (how far they step aside),
//   hat (worn in place of their own) and face (a reaction).
Object.assign(AvatarArt, {
  SLEEVE: { inspector: "#8B7355", victorian: "#45425E", tartan: "#A3192F", arctic: "#2F5D7C" },

  // The picture of an object, without the shadow it cast on the ground.
  raw(name) { return (ObjectArt.extra[name] || ObjectArt.items[name].svg).replace(/<ellipse[^>]*fill="#000"[^>]*\/>/, ""); },
  at(svg, x, y, size) { return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 60 60" overflow="visible">${svg}</svg>`; },

  // A soft pale edge, to lift a dark object off a dark scene.
  lifted(html) {
    const id = `ob${++this.count}`;
    return `<filter id="${id}" filterUnits="userSpaceOnUse" x="-20" y="-40" width="290" height="290" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="far"/><feFlood flood-color="#FFF8E7" flood-opacity=".6"/><feComposite in2="far" operator="in" result="lift"/>
      <feMerge><feMergeNode in="lift"/><feMergeNode in="SourceGraphic"/></feMerge></filter><g filter="url(#${id})">${html}</g>`;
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
    const cloth = (A.newLook() ? AvatarPictures : A).SLEEVE[look.outfit] || A.CLOTH[look.colour][0];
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
    if (typeof ObjectArt === "undefined" || !(ObjectArt.items[n] || ObjectArt.extra[n])) return none;
    const put = (x, y, size, name = n) => A.at(A.raw(name), x, y, size), lift = (...a) => A.lifted(put(...a));
    const hand = (...a) => A.hand(look, ...a), dusk = (o) => `<rect x="-20" y="-50" width="300" height="300" fill="#0B1020" opacity="${o}"/>`;
    const act = {
      // ---- Scenery ----
      stoneface: () => ({ shift: -40, back: A.p("M-20 150Q60 128 140 150T270 140V260H-20Z", "#C8A060", 0) + put(80, -2, 200)
        + A.p("M96 212Q150 178 200 190T270 178V260H80Z", "#DDB877", 0) + A.line("M112 202Q156 182 200 190T262 182", "#F3DCA8", 3.5) }),
      portrait: () => ({ shift: -40, back: put(82, -8, 176) }),
      oak: () => ({ shift: -40, back: dusk(0.35) + put(72, 0, 210) }),
      ghost: () => ({ shift: -46, face: "shock", back: dusk(0.45) + put(74, -16, 224) }),
      boat: () => ({
        back: dusk(0.5) + A.o(41, 21.5, 23, 23, "#F1F5F9") + A.glow(41, 21.5, 56, "#E2E8F0", 0.4)
          + A.p("M-20 206L34 96L64 126L92 78L176 -30L208 44L226 20L270 92V206Z", "#26223A", 0) + A.line("M-14 196L34 96L64 126L92 78L176 -30L208 44L226 20L262 78M176 -30L160 26L172 52M226 20L216 48M34 96L28 122", "#9AA3BC", 3.5)
          + A.p("M-20 178H270V260H-20Z", "#1E3A5F", 0) + A.line("M-4 188H28M206 186H238M10 198H34M212 198H244", "#8FB0D0", 3),
        front: `<g transform="rotate(13 120 190)">${put(4, 26, 236)}</g>`,
      }),
      carew: () => ({ shift: -40, face: "shock", back: dusk(0.35) + A.p("M-20 172H270V260H-20Z", "#17211F", 0) + A.line("M-20 190H270M-20 212H270M150 172V190M200 172V190M174 190V212M226 190V212M150 212V230M204 212V230", "#2C3B38", 3)
        + lift(118, 72, 134) + A.glow(196, 168, 70, "#DDEFE3", 0.3) }),
      // ---- Worn, or on the shoulder ----
      raven: () => ({ front: lift(150, 90, 112) }),
      helmet: () => ({ hat: "helmet", back: `<g transform="rotate(-38 200 90)">${lift(136, 20, 130, "bayonet")}</g>` }),
      locket: () => ({ front: put(75, A.newLook() ? 148 : 136, 90) }),
      camera: () => ({ mid: A.glow(120, 110, 190, "#EF4444", 0.55), front: A.line("M90 176L84 196M150 176L156 196", A.INK, 9) + A.line("M90 176L84 196M150 176L156 196", "#7A3B22", 4)
        + put(66, 126, 118) + hand(76, 212, 24) + hand(158, 212, -24, "grip", true) }),
      // ---- In the hands ----
      phone: () => ({ front: put(140, 88, 122) + hand(210, 190, -8, "grip", true) }),
      paper: () => ({ front: put(53, 116, 134) + hand(66, 206, 14) + hand(180, 204, -14, "grip", true) }),
      will: () => ({ front: put(57, 122, 126) + hand(68, 210, 14) + hand(172, 210, -14, "grip", true) }),
      photo: () => ({ front: put(144, 84, 114) + hand(204, 190, -4, "grip", true) }),
      book: () => ({ front: put(142, 86, 120) + hand(200, 198, -4, "grip", true) }),
      ring: () => ({ front: A.glow(200, 142, 60, "#FFFFFF", 0.7) + hand(200, 204, 0, "open") + put(146, 90, 108) }),
      vial: () => ({ mid: A.glow(196, 130, 120, "#A855F7", 0.6), front: lift(134, 74, 128) + hand(198, 186, -4, "grip", true) }),
      candle: () => ({ mid: dusk(0.3), front: put(136, 78, 124) + hand(226, 178, -16, "grip", true) + A.glow(187, 100, 110, "#FDBA4C", 0.32) }),
      cane: () => ({ front: lift(126, 62, 130) + hand(152, 184, 8, "grip", true) }),
      goldcrown: () => ({ mid: A.glow(200, 84, 90, "#FDE68A", 0.9), front: put(140, 6, 116) + hand(200, 168, 0, "open") }),
      daggers: () => ({ mid: dusk(0.4) + A.glow(204, 82, 100, "#FCA5A5", 0.8), front: `<g transform="rotate(12 204 90)">${put(142, 16, 132, "dagger")}</g>` + hand(196, 196, 4, "open") }),
      fire: () => ({ mid: dusk(0.35), front: hand(46, 200, 16, "open", true) + hand(194, 200, -16, "open") + put(62, 122, 118) + A.glow(120, 180, 150, "#FB923C", 0.4) }),
      // ---- On the table ----
      decanter: () => ({ front: A.table() + put(132, 88, 124) }),
      instruments: () => ({ shift: -30, mid: dusk(0.4) + A.glow(206, 90, 120, "#67E8F9", 0.6), front: A.table() + put(116, 76, 138) }),
    }[n];
    return act ? { ...none, ...act() } : none;
  },
});
Object.assign(AvatarArt.HATS, { helmet: 62 });
