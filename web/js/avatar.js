// The student's avatar, and the dressing room at "#/avatar" (opened from the Me tab).
// An avatar is a short list of choices from our own drawings (avatar-art.js): no photo and no typing.
//
// Where the look is saved: on this device (cleared at sign-out), and in the account when the database shows
// avatars on the class and league boards (see shared()). A look says something about a person (skin tone, a hijab,
// a turban), so an account that is not on any board never has one saved.
const Avatar = {
  KEY: "gca-avatar",
  START: { skin: 4, hair: "short", hairColour: 0, wrap: 6, face: "smile", glasses: false, outfit: "hoodie", colour: 6, hat: "", object: "", scene: "indigo" },

  // The avatar holds one dagger, not two, and the raven belongs only here; the rest are described in object-art.js.
  INFO: {
    ...ObjectArt.items,
    daggers: { text: "Macbeth", name: "The dagger", note: "Macbeth, Act 2, Scene 1: ‘Is this a dagger which I see before me, / The handle toward my hand?’", svg: ObjectArt.extra.dagger },
    raven: { text: "Macbeth", name: "The raven", note: "Lady Macbeth, Act 1, Scene 5: ‘The raven himself is hoarse / That croaks the fatal entrance of Duncan’.", svg: ObjectArt.extra.raven },
  },

  // Each tab of the dressing room: the part it changes, and the choices.
  TABS: {
    Hair: ["hair", [["none", "None"], ["short", "Short"], ["afro", "Afro"], ["long", "Long"], ["curls", "Curls"], ["canerows", "Short braids"], ["locs", "Locs"], ["hijab", "Hijab"], ["turban", "Turban"], ["quiff", "Quiff"], ["bun", "Bun"], ["puffs", "Afro puffs"], ["braids", "Long braids"]]],
    Face: ["face", [["smile", "Smile"], ["grin", "Grin"], ["calm", "Calm"]]],
    Hats: ["hat", [["", "No hat"], ["laurel", "Laurel wreath"], ["trilby", "Inspector’s hat"], ["top", "Top hat"], ["witch", "Witch’s hat"], ["crown", "Macbeth’s crown"]]],
    Clothes: ["outfit", [["hoodie", "Hoodie"], ["shirt", "Shirt"], ["inspector", "Inspector’s coat"], ["victorian", "Victorian coat"], ["tartan", "Tartan cloak"], ["arctic", "Arctic coat"]]],
    Scenes: ["scene", [["indigo", "Indigo"], ["rose", "Rose"], ["mint", "Mint"], ["sky", "Sky"], ["sun", "Sun"], ["poppies", "Poppy field"], ["desert", "Ozymandias’ desert"], ["fog", "Foggy London"], ["castle", "Castle at night"], ["storm", "Arctic storm"]]],
    Objects: ["object", []],   // filled in below, from INFO
  },
  COLOURS: { skin: "SKIN", hairColour: "HAIR", wrap: "CLOTH", colour: "CLOTH" },   // part -> its list in AvatarArt

  tab: "Hair",
  trying: null,   // the look on show in the dressing room; may hold things that are not bought yet

  // ---------- Choices, and what they cost ----------
  // The name a choice is sold under ("wrap" and "colour" share one set of fabric colours).
  key(part, value) {
    return `${part === "wrap" || part === "colour" ? "cloth" : part}:${value}`;
  },

  // Any saved look made safe: a choice we don't have becomes the plain starting one.
  clean(raw) {
    const from = raw && typeof raw === "object" ? raw : {};
    const look = { ...this.START, glasses: from.glasses === true };
    for (const [part, list] of Object.values(this.TABS)) if (list.some(([v]) => v === from[part])) look[part] = from[part];
    for (const [part, list] of Object.entries(this.COLOURS)) if (Number.isInteger(from[part]) && from[part] >= 0 && from[part] < AvatarArt[list].length) look[part] = from[part];
    return look;
  },

  // The same look with anything not bought swapped for what `instead` has there.
  onlyOwned(look, instead = this.START, rubies = Rubies.read()) {
    const out = { ...look };
    for (const part of Object.keys(this.START)) if (!Rubies.owns(this.key(part, look[part]), rubies)) out[part] = instead[part];
    // Before the free pick, everyone wears the plain short hair. After it, only a style they have.
    const hairs = Rubies.hairs(rubies);
    if (hairs.length && !Rubies.owns(`hair:${out.hair}`, rubies)) out.hair = hairs[0];
    return AvatarArt.fits(out) ? out : { ...out, hat: "" };
  },

  // What still has to be bought to wear this look. Only what can be seen counts: a hair colour under a hijab,
  // or a clothes colour under a costume that has its own, is not charged for.
  toBuy(look, rubies = Rubies.read()) {
    const covered = ["hijab", "turban"].includes(look.hair);
    const parts = ["hair", "face", "outfit", "scene", "object"];
    if (look.object !== "helmet" || look.hair === "turban") parts.push("hat");
    if (covered) parts.push("wrap");
    else if (look.hair !== "none") parts.push("hairColour");
    if (["hoodie", "shirt"].includes(look.outfit)) parts.push("colour");
    const keys = Array.from(new Set(parts.map((p) => this.key(p, look[p])))).filter((k) => !Rubies.owns(k, rubies));
    // The short hair everyone starts in is not taken as their free pick just because they buy something else.
    const start = `hair:${this.START.hair}`;
    return Rubies.pickOpen(rubies) && keys.length > 1 ? keys.filter((k) => k !== start) : keys;
  },

  nameOf(key) {
    const [part, value] = key.split(":");
    if (part === "cloth") return "fabric colour";
    if (part === "hairColour") return "hair colour";
    if (part === "hair") return "this hairstyle";   // styles are never named on screen (the teacher's decision, 24 Dec)
    const tab = Object.values(this.TABS).find(([p]) => p === part);
    return ((tab && tab[1].find(([v]) => v === value)) || ["", ""])[1];
  },

  // ---------- Saving ----------
  who() { return typeof Account !== "undefined" && Account.user ? Account.user.id : ""; },

  // Do the boards show avatars? The database decides: its board rows then carry an "avatar".
  shared() {
    if (typeof Classes === "undefined" || !Classes.signedIn()) return false;
    const rows = [...(Classes.board || []), ...((Classes.league && Classes.league.board) || [])];
    return rows.some((r) => "avatar" in r);
  },

  // The look saved on this device, unless it belongs to a different account.
  onDevice() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.KEY));
      return saved && saved.look && (!saved.who || saved.who === this.who()) ? saved : null;
    } catch (e) { return null; }
  },

  // The newer of the look on this device and the one in the account. null if they have never chosen one.
  saved() {
    const here = this.onDevice(), kept = Store.load().avatar;
    if (kept && kept.look && (!here || (kept.at || 0) > (here.at || 0))) return kept;
    return here;
  },

  // What the student is wearing now (only things they own).
  look() {
    const saved = this.saved();
    return this.onlyOwned(this.clean(saved && saved.look));
  },

  // Anyone who chose a hairstyle while most were free (23 Dec) keeps it as their free pick.
  keepHair() {
    if (typeof Account !== "undefined" && Account.user && Account.syncedFor !== Account.user.id) return;
    const saved = this.saved(), r = Rubies.read();
    if (!saved || !Rubies.pickOpen(r)) return;
    const hair = this.clean(saved.look).hair;
    if (hair !== this.START.hair) Rubies.buy([`hair:${hair}`]);
  },

  save(look, at = Date.now()) {
    try { localStorage.setItem(this.KEY, JSON.stringify({ who: this.who(), look, at })); } catch (e) { /* this visit only */ }
    if (this.shared()) {
      const state = Store.load();
      state.avatar = { look, at };
      Store.save(state);
    }
  },

  // Boards have just been switched on: send the look chosen earlier on this device.
  share() {
    const here = this.onDevice(), kept = Store.load().avatar;
    if (here && this.shared() && (!kept || (kept.at || 0) < (here.at || 0))) this.save(this.look(), here.at);
  },

  merge(a, b) {
    return (Number(b && b.at) || 0) >= (Number(a && a.at) || 0) ? b || a : a;
  },

  clear() {
    this.trying = null;
    try { localStorage.removeItem(this.KEY); } catch (e) { /* ignore */ }
  },

  // ---------- On the Me tab ----------
  meCard() {
    return `
      <section class="card av-me">
        <a class="av-me-pic" href="#/avatar" aria-label="Open your dressing room">${AvatarArt.svg({ ...this.look(), object: "" }, true)}</a>
        <div>
          <h2>Your avatar</h2>
          ${Rubies.purse()}
          <div class="pills"><a class="pill primary" href="#/avatar">Dressing room</a></div>
        </div>
      </section>`;
  },

  // On the home screen, until a signed-in student has picked their free hairstyle: their gift, and a nudge to pick.
  welcomeCard() {
    const mine = typeof Classes !== "undefined" && Classes.signedIn() && Classes.mine;
    const show = mine && mine.some((c) => c.role === "student") && Rubies.read().gift && Rubies.pickOpen() && this.look().hair === this.START.hair;
    return `<div data-avatar-welcome>${show ? `
      <a class="ruby-news av-welcome" href="#/avatar">${AvatarArt.ruby()}<div><b>You have ${Rubies.count(Rubies.balance())} to spend!</b><span>Make your avatar. Start by picking any hairstyle for free.</span></div></a>` : ""}</div>`;
  },

  // ---------- On the class and league boards ----------
  // A face to go beside a first name, or a plain initial for anyone who has not made an avatar.
  boardFace(r) {
    const saved = r.is_me ? this.saved() : r.avatar;
    if (!saved || !saved.look) return `<span class="lb-av lb-av-none" aria-hidden="true">${esc((r.first_name || "?").charAt(0))}</span>`;
    const look = r.is_me ? this.look() : this.clean(saved.look);
    return `<span class="lb-av">${AvatarArt.svg({ ...look, object: "" }, true)}</span>`;
  },

  // The name on a board row. With an avatar, tapping it shows the whole picture.
  boardName(r) {
    const name = `<span class="lb-name">${esc(r.first_name || "?")}${r.is_me ? " (you)" : ""}</span>`;
    if (!("avatar" in r)) return name;
    const saved = r.is_me ? this.saved() : r.avatar;
    if (!saved || !saved.look) return this.boardFace(r) + name;
    const look = r.is_me ? this.look() : this.clean(saved.look);
    return `<button type="button" class="lb-who" data-avatar-name="${esc(r.is_me ? "You" : r.first_name || "?")}" data-avatar-see="${esc(JSON.stringify(look))}" aria-label="See ${r.is_me ? "your" : esc((r.first_name || "?") + "’s")} avatar">${this.boardFace(r)}${name}</button>`;
  },

  // ---------- The full-size picture ----------
  dialog(html) {
    const old = document.getElementById("av-dialog");
    if (old) old.remove();
    const box = document.createElement("dialog");
    box.id = "av-dialog";
    box.className = "av-dialog";
    box.setAttribute("aria-labelledby", "av-dialog-title");
    box.innerHTML = html;
    document.body.appendChild(box);
    box.addEventListener("click", (event) => { if (event.target === box || event.target.closest("[data-av-close]")) box.close(); });
    box.addEventListener("close", () => box.remove());
    box.showModal();
    return box;
  },

  see(raw, name) {
    this.needArt();
    const look = this.clean(raw);
    const has = [look.hat && `hat:${look.hat}`, `outfit:${look.outfit}`, look.object && `object:${look.object}`].filter(Boolean).map((k) => this.nameOf(k));
    this.dialog(`<div class="av-big">${AvatarArt.svg(look, false, "Avatar")}</div><h2 id="av-dialog-title">${esc(name)}</h2><p>${has.join(" · ")}</p><button type="button" class="av-btn" data-av-close>Close</button>`);
  },

  // The objects share some colour blends, which must be on the page once.
  needArt() {
    if (document.getElementById("av-defs")) return;
    const box = document.createElement("div");
    box.id = "av-defs";
    box.innerHTML = ObjectArt.defs;
    document.body.prepend(box);
  },

  // ---------- The dressing room ----------
  screen() {
    this.needArt();
    if (!this.trying) this.trying = this.look();
    if (typeof Classes !== "undefined") setTimeout(() => Classes.touch(), 0);
    setTimeout(() => this.draw(), 0);
    return `
      <header class="page-head" style="--accent:#222C69;--tint:#E3E7F6">
        <div class="wrap head-inner">
          <div class="head-top">
            <a class="back" href="#/settings" aria-label="Back to Me">${backIcon}</a>
            <a class="brand-link" href="#/" aria-label="GCA Revise home">
              <img class="crest-small" src="img/crest.png" alt="School crest">
              <span class="head-brand">GCA Revise</span>
            </a>
          </div>
          <div class="av-title"><h1>Dressing room</h1><span data-av-purse></span></div>
          <p class="sub" data-av-how></p>
        </div>
      </header>
      <main class="wrap av-wrap">
        <div class="av-room" data-av-room>
          <div class="av-stage">
            <button type="button" class="av-big" id="av-big" aria-label="See your avatar full size"></button>
            <p class="av-note" id="av-note" role="status"></p>
            <div class="av-acts">
              <button type="button" class="av-btn" id="av-shuffle">Surprise me</button>
              <button type="button" class="av-btn" id="av-back" hidden>Undo</button>
              <button type="button" class="av-btn av-go" id="av-buy"></button>
            </div>
          </div>
          <div><div class="av-tabs" id="av-tabs" role="group" aria-label="What to change"></div><div id="av-panel"></div></div>
        </div>
      </main>`;
  },

  // How to get a ruby, and how close this week's is.
  howLine() {
    const target = Rubies.target() || Rubies.DEFAULT_TARGET;
    const paid = Rubies.read().weeks.includes(Points.weekKey());
    const week = paid ? "You’ve won this week’s ruby. The next one starts on Monday." : `Reach ${target} points this week to win a ruby. You have ${plural(Points.weekly(), "point")} so far.`;
    return `${week} A chest sometimes hides one too.${this.giftLine()}${this.seenBy()}`;
  },

  giftLine() {
    return typeof Account !== "undefined" && Account.client && !Account.user ? ` Sign in for ${Rubies.count(Rubies.WELCOME)} as a welcome gift.` : "";
  },

  // Who sees it. Students in a class are on the boards; teachers and anyone signed out are not.
  // Nothing is said while a signed-in person's classes are still loading.
  seenBy() {
    if (this.shared()) return " Your class and league group can see your avatar.";
    if (typeof Classes === "undefined" || !Classes.signedIn()) return " Sign in, and your class and league group can see your avatar.";
    if (!Classes.mine) return "";
    if (Classes.isTeacher()) return " Students see each other’s avatars on the class and league boards. Teachers are not on the boards, so yours is not shown.";
    return " Your avatar will show on the boards once you are in a class.";
  },

  tag(key) {
    if (!Rubies.price(key)) return `<span class="av-own">Free</span>`;
    if (Rubies.owns(key)) return `<span class="av-own">Yours</span>`;
    return `<span class="av-price">${AvatarArt.ruby()}${Rubies.price(key)}</span>`;
  },

  dots(part, label) {
    const list = AvatarArt[this.COLOURS[part]];
    return `<h3 class="av-sub">${label}</h3><div class="av-dots">${list.map((c, i) => `
      <div class="av-dotw"><button type="button" class="av-dot" id="av-${part}-${i}" data-av-set="${part}" data-v="${i}" aria-pressed="${this.trying[part] === i}" aria-label="${label} ${i + 1}" style="background:${c[0]}"></button>${["skin", "hairColour"].includes(part) && !Rubies.price(this.key(part, i)) ? "" : this.tag(this.key(part, i))}</div>`).join("")}</div>`;
  },

  tile(part, value, name) {
    const look = this.trying, thing = this.INFO[value];
    const bare = ["hair", "face"].includes(part);   // take the hat off to choose hair or a face
    const pic = part === "object" && thing && thing.svg
      ? `<span class="av-obj">${AvatarPolish.on() ? AvatarPolish.tile(value) : `<svg viewBox="0 0 60 60" aria-hidden="true">${thing.svg}</svg>`}</span>`
      : AvatarArt.svg({ ...look, hat: bare ? "" : look.hat, object: "", [part]: value }, bare);
    // Hairstyles show no words, only a price when there is one: the picture says it. Screen readers still hear the name.
    const words = part !== "hair" ? `<span>${name}</span>${this.tag(this.key(part, value))}` : Rubies.pickOpen() ? "" : this.tag(this.key(part, value));
    return `<button type="button"${part === "hair" ? ` aria-label="${name}"` : ""} class="av-item${words ? "" : " av-plain"}" id="av-item-${value || "none"}" data-av-set="${part}" data-v="${value}" aria-pressed="${look[part] === value}">${pic}${words}</button>`;
  },

  panelHtml() {
    const [part, list] = this.TABS[this.tab], look = this.trying;
    const grid = (l) => `<div class="av-items">${l.map(([v, n]) => this.tile(part, v, n)).join("")}</div>`;
    if (part === "object") {
      const chosen = this.INFO[look.object];
      const texts = Array.from(new Set(Object.values(ObjectArt.items).map((o) => o.text)));
      return (chosen ? `<div class="av-says"><b>${chosen.name}</b>${chosen.note}</div>` : "") + grid(list.slice(0, 1))
        + texts.map((t) => `<h3 class="av-sub">${t}</h3>${grid(list.filter(([v]) => this.INFO[v] && this.INFO[v].text === t))}`).join("");
    }
    let more = "";
    if (part === "hair") more = ["hijab", "turban"].includes(look.hair) ? this.dots("wrap", "Fabric colour") : this.dots("hairColour", "Hair colour");
    if (part === "outfit" && ["hoodie", "shirt"].includes(look.outfit)) more = this.dots("colour", "Clothes colour");
    if (part === "face") {
      const glasses = (on, label) => `<button type="button" id="av-glasses-${on ? 1 : 0}" data-av-set="glasses" data-v="${on ? 1 : ""}" aria-pressed="${look.glasses === on}">${label}</button>`;
      more = this.dots("skin", "Skin tone") + `<h3 class="av-sub">Glasses (free)</h3><div class="av-tabs">${glasses(false, "Off")}${glasses(true, "On")}</div>`;
    }
    const pick = part === "hair" && Rubies.pickOpen()
      ? `<div class="av-says"><b>Pick any one hairstyle for free</b>After that, each other style costs ${Rubies.count(Rubies.price("hair:short"))}.</div>` : "";
    return pick + grid(list) + more;
  },

  // Draw the room from `trying`. Called after every tap.
  draw() {
    const $ = (id) => document.getElementById(id);
    if (!$("av-big") || !this.trying) return;
    const look = this.trying, keys = this.toBuy(look), fits = AvatarArt.fits(look);
    const cost = Rubies.total(keys), have = Rubies.balance();
    document.querySelector("[data-av-purse]").innerHTML = Rubies.purse();
    document.querySelector("[data-av-how]").textContent = this.howLine();
    $("av-big").innerHTML = AvatarArt.svg(look, false, "Your avatar");
    $("av-note").textContent = !fits ? "This hat doesn’t fit over this style. The crown and wreath do."
      : !keys.length ? "Everything you’re wearing is yours."
      : !cost ? "Pick this as your free hairstyle?"
      : `Trying on: ${keys.map((k) => this.nameOf(k)).join(", ")}.${cost > have ? ` You need ${cost - have} more.` : ""}`;
    $("av-buy").innerHTML = !keys.length ? "All yours" : cost ? `Buy for ${cost} ${AvatarArt.ruby()}` : "Pick for free";
    $("av-buy").disabled = !keys.length || cost > have || !fits;
    $("av-back").hidden = JSON.stringify(look) === JSON.stringify(this.look());
    $("av-tabs").innerHTML = Object.keys(this.TABS).map((t) => `<button type="button" id="av-tab-${t}" data-av-tab="${t}" aria-pressed="${t === this.tab}">${t}</button>`).join("");
    $("av-panel").innerHTML = this.panelHtml();
    AvatarPolish.fit($("av-panel"));
  },

  // Change one thing. Whatever is owned is saved straight away; the rest is only being tried on.
  set(part, value) {
    const look = { ...this.trying, [part]: part in this.COLOURS ? Number(value) : part === "glasses" ? !!value : value };
    this.trying = this.clean(look);
    this.keep();
  },
  keep() {
    this.save(this.onlyOwned(this.trying, this.look()));
  },

  // A random look. Mostly natural hair colours.
  shuffle(random = Math.random) {
    const n = (length) => Math.floor(random() * length);
    let look;
    do {
      look = { glasses: random() < 0.25 };
      for (const [part, list] of Object.values(this.TABS)) look[part] = list[n(list.length)][0];
      for (const [part, list] of Object.entries(this.COLOURS)) look[part] = n(part === "hairColour" && random() < 0.75 ? 5 : AvatarArt[list].length);
    } while (!AvatarArt.fits(look));
    return look;
  },

  // Rubies are slow to earn, so check before spending them.
  askToBuy() {
    const keys = this.toBuy(this.trying), cost = Rubies.total(keys), left = Rubies.balance() - cost;
    if (!keys.length || left < 0) return;
    const pick = Rubies.pickOpen() && keys.find((k) => k.startsWith("hair:"));
    const names = keys.map((k) => this.nameOf(k)).join(", ");
    const box = this.dialog(`<div class="av-big">${AvatarArt.svg(this.trying, false, "Your avatar")}</div>
      <h2 id="av-dialog-title">${cost ? `Spend ${Rubies.count(cost)}?` : "Pick this one?"}</h2><p>${cost ? `${names.charAt(0).toUpperCase() + names.slice(1)}. You’ll have ${left} left. ` : ""}${pick ? `This will be your one free hairstyle. Other styles cost ${Rubies.count(Rubies.price(pick))} each.` : ""}</p>
      <div class="av-acts"><button type="button" class="av-btn" data-av-close>Not yet</button><button type="button" class="av-btn av-go" data-av-yes>${cost ? "Buy" : "Pick"}</button></div>`);
    box.querySelector("[data-av-yes]").addEventListener("click", () => {
      if (Rubies.buy(keys)) {
        this.keep();
        if (typeof Sound !== "undefined") Sound.chestOpen();
      }
      box.close();
      this.draw();
    });
  },
};
Avatar.TABS.Objects[1] = [["", "Nothing"], ...Object.entries(Avatar.INFO).map(([key, o]) => [key, o.name])];

document.addEventListener("click", (event) => {
  const face = event.target.closest("[data-avatar-see]");
  if (face) { Avatar.see(JSON.parse(face.dataset.avatarSee), face.dataset.avatarName); return; }
  if (!event.target.closest("[data-av-room]")) return;
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.avTab) Avatar.tab = button.dataset.avTab;
  else if (button.dataset.avSet) Avatar.set(button.dataset.avSet, button.dataset.v);
  else if (button.id === "av-shuffle") { Avatar.trying = Avatar.shuffle(); }
  else if (button.id === "av-back") Avatar.trying = Avatar.look();
  else if (button.id === "av-buy") { Avatar.askToBuy(); return; }
  else if (button.id === "av-big") { Avatar.see(Avatar.trying, "You"); return; }
  else return;
  const id = button.id;
  Avatar.draw();
  const again = document.getElementById(id);   // the buttons were redrawn: put the keyboard focus back
  if (again) again.focus({ preventScroll: true });
});

// Leaving the dressing room puts back anything that was only being tried on.
window.addEventListener("hashchange", () => { if (location.hash !== "#/avatar") Avatar.trying = null; });

// A blink now and then: a quick on and off, not a CSS animation (that made the browser draw the face in two stages).
setInterval(() => {
  const big = document.getElementById("av-big");
  if (!big || document.hidden || Celebrate.reducedMotion()) return;
  big.classList.add("blink");
  setTimeout(() => big.classList.remove("blink"), 130);
}, 4600);
