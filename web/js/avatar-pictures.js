// Avatars in the new style: hair, hats and clothes are pictures drawn in Gemini ("GCA Revise" style); the face is drawn here.
//
//  - A preview for now: ?avatars=new shows it on that device, ?avatars=old goes back. Everyone else sees avatar-art.js.
//  - Every choice keeps its code (hair "afro", hat "crown"...), so saved avatars, prices and things already bought still work.
//  - The pictures are in web/img/avatars/, one for each colour, made by mockups/avatars/make_pictures.py, which also prints PLACE.
//  - Pictures sit on the same 240 by 240 square as the old drawings, so the objects (avatar-objects.js) still fit.
const AvatarPictures = {
  LIVE: false,   // true switches the new avatars on for everyone

  // Where each picture goes: left, top, width, height.
  PLACE: {
    short: [52.1, 6.6, 135.7, 99.4],
    afro: [27.0, -10.4, 187.8, 169.1],
    long: [41.6, 9.5, 156.8, 182.5],
    curls: [35.2, 9.5, 171.4, 155.0],
    canerows: [59.2, 13.0, 122.3, 165.0],
    locs: [34.0, 10.7, 171.4, 180.8],
    quiff: [56.2, -7.1, 127.7, 106.2],
    bun: [59.3, -23.5, 122.0, 121.3],
    puffs: [25.2, -10.3, 190.2, 108.7],
    braids: [49.8, 11.2, 141.6, 196.6],
    hijab: [46.7, 8.1, 147.3, 199.7],
    turban: [53.0, -8.4, 135.9, 102.4],
    "hat-laurel": [53.6, 31.7, 132.2, 55.9],
    "hat-trilby": [35.6, -0.9, 169.4, 95.5],
    "hat-top": [39.1, -21.3, 161.9, 113.5],
    "hat-witch": [18.7, -16.6, 202.1, 133.9],
    "hat-crown": [51.3, -7.3, 138.0, 86.2],
    "body-hoodie": [4.4, 71.2, 231.9, 186.1],
    "body-shirt": [4.4, 78.0, 231.9, 179.3],
    "body-inspector": [4.4, 76.0, 231.9, 181.3],
    "body-victorian": [5.0, 77.2, 231.3, 180.1],
    "body-tartan": [5.0, 91.3, 231.2, 166.0],
    "body-arctic": [4.4, 68.6, 231.9, 188.7],
  },
  // Hair is cut away above this height under each hat (the crown and wreath sit on top of it), and how far each piece of clothing moves down to meet the neck.
  UNDER: { trilby: 84, top: 84, witch: 86, helmet: 74 },
  DROP: { hoodie: 77, shirt: 69, inspector: 71, victorian: 70, tartan: 56, arctic: 75 },
  FACE: "M120 40C88 40 73 64 73 92C73 100 74 108 76 116C79 137 92 150 105 157C115 163 125 163 135 157C148 150 161 137 164 116C166 108 167 100 167 92C167 64 152 40 120 40Z",

  on() {
    const choice = typeof Look !== "undefined" ? Look.remember("avatars", "gca-avatars") : "";
    return choice === "new" || (this.LIVE && choice !== "old");
  },

  picture(name, colour = "", dy = 0) {
    const at = this.PLACE[name];
    return at ? `<image href="img/avatars/${name}${colour}.webp" x="${at[0]}" y="${at[1] + dy}" width="${at[2]}" height="${at[3]}" preserveAspectRatio="none"/>` : "";
  },

  // Hair, hijab or turban, drawn twice: all of it behind the figure, then only the part that belongs in front.
  hair(look, id, hat) {
    const covered = look.hair === "hijab" || look.hair === "turban";
    // Wide hair is pressed in a little under a brim, so it does not stick out past it.
    const press = this.UNDER[hat] ? { afro: 0.84, curls: 0.9, locs: 0.92 }[look.hair] : 0;
    let all = this.picture(look.hair, `-${covered ? look.wrap : look.hairColour}`);
    if (press && all) all = `<g transform="translate(${120 * (1 - press)} 0) scale(${press} 1)">${all}</g>`;
    const top = this.UNDER[hat] && look.hair !== "turban" ? this.UNDER[hat] : -60;
    if (!all) return { back: "", front: "" };
    const inFront = look.hair === "hijab" ? `M0 ${top}H240V300H0Z`
      : look.hair === "braids" || look.hair === "long" || look.hair === "locs" ? `M0 ${top}H240V300H164V128H76V300H0Z` : `M0 ${top}H240V128H0Z`;
    const parting = look.hair === "braids" ? AvatarArt.p("M112 20H128V50H112Z", (AvatarArt.SKIN[look.skin] || AvatarArt.SKIN[2])[1], 0) : "";
    const clip = (n, d) => AvatarArt.cut(`${id}${n}`, d, all);
    return { back: AvatarArt.cut(`${id}k`, `M0 ${top}H240V300H0Z`, parting + all), front: clip("q", inFront) };
  },

  face(look, id) {
    const A = AvatarArt, [skin, dark] = A.SKIN[look.skin] || A.SKIN[2], covered = look.hair === "hijab" || look.hair === "turban";
    const brow = covered || look.hair === "none" ? "#2B2024" : A.HAIR[look.hairColour][0], shock = look.face === "shock", calm = look.face === "calm";
    const ear = (m) => `<g transform="translate(${m < 0 ? 0 : 240} 0) scale(${m < 0 ? 1 : -1} 1)">${A.p("M77 104C70 98 62 102 62 112C62 122 70 132 80 131Z", skin, 4)}${A.line("M67 111C69 107 74 109 74 114M73 122q-3 -4 1 -8", dark, 3)}</g>`;
    const ry = shock ? 10.6 : calm ? 8 : 9.4;
    const eye = (x) => `<g class="av-eye">${A.o(x, 107, 10.4, ry, "#fff", 2.6)}${A.o(x, 107.6, 6, Math.min(ry - 1.4, 6.8), "#2B1712")}${A.o(x - 2, 105, 2, 2, "#fff")}</g>`;
    const mouth = {
      shock: A.o(120, 143, 6, 8, "#7A1F2B", 3.5),
      grin: A.p("M105 137Q120 141 135 137Q133 152 120 152Q107 152 105 137Z", "#7A1F2B", 3.5) + A.p("M108 139.5Q120 142.5 132 139.5L131 143.5Q120 146 109 143.5Z", "#fff", 0),
      calm: A.line("M111 143Q121 144.5 129 142", A.INK, 3.8),
      smile: A.line("M108 140Q120 150 132 140", A.INK, 3.8),
    }[look.face] || "";
    return (look.hair === "hijab" ? "" : ear(-1) + ear(1)) + A.p(this.FACE, skin, 0)
      + A.cut(`${id}f`, this.FACE, A.p("M156 40C166 92 160 136 122 164H190V40Z", dark, 0).replace("/>", ' opacity=".5"/>')) + A.p(this.FACE, "none")
      + eye(98) + eye(142)
      + A.line(shock ? "M86 88Q97 80 108 86M132 86Q143 80 154 88" : calm ? "M86 93Q97 89 109 92M131 91Q142 85 153 89" : "M86 92Q97 85 109 91M131 91Q143 85 154 92", brow, 4.8)
      + A.line("M116.5 122Q120 125 123.5 122", dark, 3.2) + mouth;
  },
  neck(look) {
    const A = AvatarArt, [skin, dark] = A.SKIN[look.skin] || A.SKIN[2];
    return A.p("M101 146V178Q98 190 86 194L120 214L154 194Q142 190 139 178V146Z", skin, 4) + A.p("M103 150H137V166Q120 178 103 166Z", dark, 0);
  },
  glasses(on) {
    const A = AvatarArt;
    return on ? `<g fill="rgba(255,255,255,.1)" stroke="${A.INK}" stroke-width="3.6"><circle cx="98" cy="107" r="16"/><circle cx="142" cy="107" r="16"/><path d="M114 105q6 -4 12 0M82 104L75 101M158 104L165 101" fill="none"/></g>${A.line("M89 107l8 -9M133 107l8 -9", "#fff", 2.6, 0.7)}` : "";
  },

  // The opening of each collar, left to right, on its picture. Everything outside it goes over the neck.
  OPENING: {
    hoodie: "135 -40 135 38 142 62 179 93 215 62 222 38 222 -40", shirt: "134 -40 136 30 148 70 180 108 212 70 224 30 224 -40",
    inspector: "139 -40 140 28 178 52 216 28 217 -40", victorian: "136 -40 137 16 150 34 180 50 208 34 220 16 220 -40",
    tartan: "148 -40 150 42 160 60 185 78 210 60 222 42 222 -40", arctic: "138 -40 140 58 150 85 178 108 205 85 220 58 222 -40",
  },
  SLEEVE: { inspector: "#B98F5C", victorian: "#4A3350", tartan: "#B8312F", arctic: "#4F7FA8" },   // the arm behind a hand holding an object
  collar(outfit, id, clothes) {
    const [x, y] = this.PLACE[`body-${outfit}`], n = this.OPENING[outfit].split(" ").map(Number);
    let d = "";
    for (let i = 0; i < n.length; i += 2) d += `${i ? "L" : "M"}${(x + n[i] * 0.646).toFixed(1)} ${(y + this.DROP[outfit] + n[i + 1] * 0.646).toFixed(1)}`;
    return `<clipPath id="${id}c"><path clip-rule="evenodd" d="M-20 -60H260V400H-20Z${d}Z"/></clipPath><g clip-path="url(#${id}c)">${clothes}</g>`;
  },

  // The student, without the background or the object.
  figure(look, id, hat) {
    const head = (html) => `<g class="av-head">${html}</g>`, hair = this.hair(look, id, hat), plain = look.outfit === "hoodie" || look.outfit === "shirt";
    const outfit = this.PLACE[`body-${look.outfit}`] ? look.outfit : "hoodie", clothes = this.picture(`body-${outfit}`, plain ? `-${look.colour}` : "", this.DROP[outfit]);
    const worn = hat === "helmet" ? `<g transform="translate(0 12)">${AvatarArt.hatHtml(hat)}</g>` : this.picture(`hat-${hat}`);
    // The back of the collar is behind the neck, the front of it over the neck.
    return `${hair.back}${clothes}${this.neck(look)}${this.collar(outfit, id, clothes)}${head(this.face(look, id) + hair.front + this.glasses(look.glasses) + worn)}`;
  },
};
