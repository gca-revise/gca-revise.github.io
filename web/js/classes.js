// Classes: the class leaderboard (first names and this week's points, own class only), the weekly
// leagues (Duolingo-style groups across classes) and the teacher's Class results. Only for signed-in accounts that make_accounts.py has put in a class.
// The database functions (supabase/migrations/20261128000000_classes_and_leaderboard.sql) decide
// what each person may see; this file only shows it.
const Classes = {
  STALE_MS: 60 * 1000,
  forUser: null,    // the account the cache below belongs to
  mine: null,       // [{class_name, role, weekly_target}] or null until loaded
  board: null,      // this week's leaderboard rows [{class_name, first_name, points, is_me}]
  boardAt: 0,
  loading: null,
  league: null,     // weekly league: {eligible, league, target, week, last, board} (see league_info)
  boardTab: "league",

  clear() {
    this.forUser = null; this.mine = null; this.board = null; this.boardAt = 0; this.loading = null; this.league = null;
  },

  signedIn() {
    return typeof Account !== "undefined" && Account.client && Account.user;
  },

  // Load (or refresh) my classes and the leaderboard. Resolves to true if anything changed.
  async refresh(force) {
    if (!this.signedIn()) { this.clear(); return false; }
    if (this.forUser !== Account.user.id) this.clear();
    if (!force && this.mine && Date.now() - this.boardAt < this.STALE_MS) return false;
    if (this.loading) return this.loading;
    this.loading = (async () => {
      const userId = Account.user.id;
      const before = JSON.stringify([this.mine, this.board, this.league]);
      try {
        const mine = await Account.client.rpc("my_classes");
        if (mine.error) throw mine.error;
        let board = { data: [] }, league = { data: null };
        if (mine.data.some((c) => c.role === "student")) {
          // class_board is class_leaderboard with avatars. Without it (not switched on yet), no avatars are shown.
          const withAvatars = await Account.client.rpc("class_board");
          board = !withAvatars.error && Array.isArray(withAvatars.data) ? withAvatars : await Account.client.rpc("class_leaderboard");
          if (board.error) throw board.error;
          league = await Account.client.rpc("league_info");
          if (league.error) league = { data: null };  // leagues are extra: the class board still shows
        }
        if (!this.signedIn() || Account.user.id !== userId) return false;
        this.forUser = userId;
        this.mine = mine.data;
        if (typeof Years !== "undefined") Years.note(mine.data);
        this.board = board.data;
        this.league = league.data;
        this.boardAt = Date.now();
        Avatar.share();
        Rubies.welcome();
        Avatar.keepHair();
        Rubies.check();
      } catch (e) {
        return false;  // offline, or the database is not ready: show nothing new
      } finally {
        this.loading = null;
      }
      this.mondayBanner();
      return JSON.stringify([this.mine, this.board, this.league]) !== before;
    })();
    return this.loading;
  },

  isTeacher() {
    return !!(this.signedIn() && this.mine && this.mine.some((c) => c.role === "teacher"));
  },

  // My (first) class as a student, and its rows in order, with my place.
  myBoard(rows = this.board) {
    if (!this.signedIn() || !this.mine || !rows) return null;
    const cls = this.mine.find((c) => c.role === "student");
    if (!cls) return null;
    const list = rows.filter((r) => r.class_name === cls.class_name);
    const me = list.findIndex((r) => r.is_me);
    if (me < 0) return null;
    return { name: cls.class_name, target: cls.weekly_target, rows: list, me };
  },

  // My points as this device knows them can be ahead of the last upload: use the higher.
  withLocalPoints(b) {
    if (!b) return b;
    const local = typeof Points !== "undefined" ? Points.weekly() : 0;
    const rows = b.rows.map((r) => (r.is_me ? { ...r, points: Math.max(r.points, local) } : r));
    return this.order({ ...b, rows });
  },

  // Highest points first; on equal points, others before me (you have to beat them to pass them).
  order(b) {
    const rows = b.rows.slice().sort((x, y) => y.points - x.points || (x.is_me - y.is_me) || x.first_name.localeCompare(y.first_name));
    return { ...b, rows, me: rows.findIndex((r) => r.is_me) };
  },

  ordinal(n) {
    const tens = n % 100;
    const end = tens >= 11 && tens <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
    return `${n}${end}`;
  },

  // A line about what to do next: who to overtake, or that you are top.
  chase(b) {
    if (b.me === 0) return b.rows.length > 1 ? `You're top of ${b.where || "the class"} this week!` : "You're the first on the board this week!";
    const ahead = b.rows[b.me - 1];
    const gap = ahead.points - b.rows[b.me].points + 1;
    return `${plural(gap, "point")} to overtake ${esc(ahead.first_name || "the next person")}.`;
  },

  // ---------- Home card ----------
  homeCard() {
    const b = this.withLocalPoints(this.myBoard());
    if (!b) return `<div data-class-card></div>`;
    const top = b.rows.slice(0, 3).map((r, i) =>
      `<li class="${r.is_me ? "me" : ""}"><span class="lb-rank">${i + 1}</span><span class="lb-name">${esc(r.first_name || "?")}</span><span class="lb-pts">${r.points}</span></li>`).join("");
    return `
      <a class="class-card" href="#/leaderboard" data-class-card>
        <div class="class-card-head">
          <div>
            <div class="league-kicker">${esc(b.name)} · this week</div>
            <div class="class-card-place">You're ${this.ordinal(b.me + 1)} of ${b.rows.length}</div>
            <div class="points-label">${this.chase(b)}</div>
          </div>
          <span class="class-card-go" aria-hidden="true">See all</span>
        </div>
        <ol class="lb-mini">${top}</ol>
      </a>`;
  },

  // Redraw just the home card (and Settings, for the teacher link) after fresh data arrives.
  redraw() {
    const card = document.querySelector("[data-class-card]");
    if (card) card.outerHTML = this.homeCard();
    const welcome = document.querySelector("[data-avatar-welcome]");
    if (welcome) welcome.outerHTML = Avatar.welcomeCard();
    const lcard = document.querySelector("[data-league-card]");
    if (lcard && typeof Screens !== "undefined") lcard.outerHTML = Screens.leagueCard();
    if (location.hash === "#/avatar") Avatar.draw();
    if (location.hash === "#/settings" && typeof route === "function") route();
    if (location.hash === "#/leaderboard") this.fillBoard();
  },

  // Called whenever a screen that shows class data is drawn.
  touch() {
    if (!this.signedIn()) return;
    this.refresh().then((changed) => { if (changed) this.redraw(); });
  },

  // ---------- Leaderboard screen ----------
  head(title, sub, back = "#/") {
    return `
      <header class="page-head" style="--accent:#222C69;--tint:#E3E7F6">
        <div class="wrap head-inner">
          <div class="head-top">
            <a class="back" href="${back}" aria-label="Back">${backIcon}</a>
            <a class="brand-link" href="#/" aria-label="GCA Revise home">
              <img class="crest-small" src="img/crest.png" alt="School crest">
              <span class="head-brand">GCA Revise</span>
            </a>
          </div>
          <h1>${title}</h1>
          <p class="sub">${sub}</p>
        </div>
      </header>`;
  },

  boardScreen(tab) {
    if (tab) this.boardTab = tab;
    setTimeout(() => { this.fillBoard(); this.refresh(true).then(() => this.fillBoard()); }, 0);
    return this.head("Leaderboard", "This week's points. Starts again every Monday.") + `
      <main class="wrap"><div class="pills lb-tabs" role="group" aria-label="Which leaderboard" data-board-tabs></div>
      <section class="card lb-card" data-board><p class="lb-note">Loading...</p></section></main>`;
  },

  fillBoard() {
    const box = document.querySelector("[data-board]");
    if (!box) return;
    const tabs = document.querySelector("[data-board-tabs]");
    const hasLeague = !!this.myLeague();
    if (tabs) {
      const t = (v, label) => `<button type="button" class="pill${this.boardTab === v ? " primary" : ""}" aria-pressed="${this.boardTab === v}" data-board-tab="${v}">${label}</button>`;
      tabs.innerHTML = hasLeague ? t("league", "League") + t("class", "Class") : "";
    }
    if (hasLeague && this.boardTab === "league") { this.fillLeague(box); return; }
    // No league yet: show the whole Chain to browse, under whatever else applies.
    const chain = `<h2 class="league-browse-head">The Great Chain of Being</h2><p class="points-label">Climb leagues as you progress. Each Monday the top of your group climbs a link and the bottom drops a link.${this.signedIn() ? " Leagues is not activated for your class yet." : ""}</p>${this.chainHtml(1, true)}`;
    if (!this.signedIn()) {
      box.innerHTML = `<p>Sign in to see your class leaderboard.</p><div class="pills"><a class="pill primary" href="#/account">Sign in</a></div>${chain}`;
      return;
    }
    const b = this.withLocalPoints(this.myBoard());
    if (!b) {
      box.innerHTML = chain + (this.mine ? `<p>You're not in a class leaderboard yet. Ask your teacher.</p>` : `<p class="lb-note">Loading...</p>`);
      return;
    }
    box.innerHTML = `
      <h2>${esc(b.name)}</h2>
      <p class="points-label">You're <b>${this.ordinal(b.me + 1)}</b> of ${b.rows.length}. ${this.chase(b)}</p>
      <ol class="lb-list">${b.rows.map((r, i) => this.rowHtml(r, i)).join("")}</ol>
      <p class="lb-note">Only your class can see this board. It shows first names and avatars, never full names.</p>${chain}`;
  },

  rowHtml(r, i, pointsShown = r.points, extra = "") {
    const medal = i < 3 ? ` lb-medal-${i + 1}` : "";
    return `<li class="lb-row${r.is_me ? " me" : ""}${extra}" data-key="${r.is_me ? "me" : esc(r.first_name) + i}">
      <span class="lb-rank${medal}">${i + 1}</span>
      ${Avatar.boardName(r)}
      <span class="lb-pts"${r.is_me ? " data-my-points" : ""}>${pointsShown}</span></li>`;
  },

  // ---------- Moving up, on a finished step ----------
  // `gained` = weekly points earned in this run. Draws into [data-board-move] once the new
  // leaderboard is in. Returns quietly if the student is not in a class.
  async showMove(gained) {
    if (!this.signedIn()) return;
    try { await Account.push(Store.load()); } catch (e) { /* the board still uses this device's points */ }
    await this.refresh(true);
    // Students in a weekly league race their league group (the Great Chain of Being); others race their class.
    const after = (this.myLeague() && this.leagueBoard()) || this.withLocalPoints(this.myBoard());
    const slot = document.querySelector("[data-board-move]");
    if (!after || !slot) return;
    const newPoints = after.rows[after.me].points;
    const before = this.order({ ...after, rows: after.rows.map((r) => (r.is_me ? { ...r, points: Math.max(0, newPoints - (gained || 0)) } : r)) });
    slot.innerHTML = this.moveHtml(before, after);
    this.animate(slot, before, after);
  },

  // The rows to show: a window around my old and new places (at most 7 rows).
  moveWindow(before, after) {
    const from = after.me, to = before.me;
    let start = Math.max(0, from - 2), end = Math.min(after.rows.length, Math.max(to, from) + 2);
    if (end - start > 7) end = start + 7;
    return { start, end };
  },

  moveHtml(before, after) {
    const up = before.me - after.me;
    // The people I passed: those now just below me who were above me before.
    const passed = up > 0 ? after.rows.slice(after.me + 1, before.me + 1).filter((r) => !r.is_me).map((r) => esc(r.first_name || "?")) : [];
    const names = passed.length > 3 ? `${passed.slice(0, 3).join(", ")} and ${passed.length - 3} more`
      : passed.length > 1 ? `${passed.slice(0, -1).join(", ")} and ${passed[passed.length - 1]}` : passed[0] || "";
    const title = up > 0
      ? `You overtook ${names}! Up ${plural(up, "place")} to ${this.ordinal(after.me + 1)}.`
      : `You're ${this.ordinal(after.me + 1)} in ${esc(after.name)} this week`;
    const { start, end } = this.moveWindow(before, after);
    const rows = after.rows.slice(start, end).map((r, k) =>
      this.rowHtml(r, start + k, r.is_me ? before.rows[before.me].points : r.points)).join("");
    return `
      <section class="lb-move" aria-live="polite">
        <h2>${title}</h2>
        <ol class="lb-list" data-move-list>${rows}</ol>
        <p class="points-label">${this.chase(after)} <a href="#/leaderboard">See the whole class</a></p>
      </section>`;
  },

  // Start in the old order, then slide into the new one (my row climbs, the others step down).
  animate(slot, before, after) {
    const list = slot.querySelector("[data-move-list]");
    if (!list) return;
    const rows = Array.from(list.children);
    const meRow = list.querySelector(".me");
    if (!rows.length || !meRow) return;
    const { start, end } = this.moveWindow(before, after);
    const h = rows[0].getBoundingClientRect().height + 6;
    const newIdx = after.me - start;
    const oldIdx = Math.min(before.me - start, end - start - 1);
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ptsBox = meRow.querySelector("[data-my-points]");
    const finalPts = after.rows[after.me].points;
    if (reduce || oldIdx <= newIdx) {
      if (ptsBox) ptsBox.textContent = finalPts;
      return;
    }
    // Start in the old order, each row showing its old place.
    rows.forEach((row, i) => {
      let shift = 0, oldPlace = start + i + 1;
      if (row === meRow) { shift = (oldIdx - newIdx) * h; oldPlace = before.me + 1; }
      else if (i > newIdx && i <= oldIdx) { shift = -h; oldPlace = start + i; }
      row.style.transform = `translateY(${shift}px)`;
      row.querySelector(".lb-rank").textContent = oldPlace;
    });
    setTimeout(() => {
      rows.forEach((row, i) => {
        row.classList.add("lb-sliding");
        row.style.transform = "";
        row.querySelector(".lb-rank").textContent = start + i + 1;
      });
      if (ptsBox) this.countUp(ptsBox, Number(ptsBox.textContent) || 0, finalPts);
    }, 700);
  },

  countUp(box, from, to) {
    const startAt = performance.now(), ms = 900;
    const step = (now) => {
      const t = Math.max(0, Math.min(1, (now - startAt) / ms));
      box.textContent = Math.round(from + (to - from) * t);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },

  // ---------- Weekly leagues (Duolingo-style) ----------
  // The database (supabase/migrations/20261222123000_everyone_in_the_league.sql) puts everyone in a group each week
  // and does the Monday moves; the zone rule below matches league_zone and league_move there. A group can hold
  // neighbouring links, so zones are shown for the viewer's own link. "waiting" is how many others in the group
  // have no points yet: they count, but are never named.
  myLeague() {
    const l = this.signedIn() && this.league;
    return l && l.eligible ? l : null;
  },

  leagueName(n) {
    return Points.CHAIN[n - 1] || Points.CHAIN[0];
  },

  // How many move up (and down) in a group of n: a third, at most 5.
  zoneSize(n) {
    return Math.min(5, Math.floor(n / 3));
  },

  // The zone for place i (0 = top): "up", "down", "safe" (bottom, but target reached on the lower links) or "".
  // No points means down a link, whatever the place.
  zoneOf(i, n, league, points, target) {
    if (!points) return league > 1 ? "down" : "";
    const z = this.zoneSize(n);
    if (i < z) return league < Points.CHAIN.length ? "up" : "";
    if (i >= n - z && league > 1) return league <= Points.SAFE_UP_TO && points >= target ? "safe" : "down";
    return "";
  },

  // This week's group, with my points from this device if they are ahead. Null if not in a group yet.
  leagueBoard(l = this.myLeague()) {
    if (!l || !Array.isArray(l.board) || !l.board.some((r) => r.is_me)) return null;
    return this.withLocalPoints({ name: `${this.leagueName(l.league)}`, where: "your group", rows: l.board.map((r) => ({ ...r, first_name: r.first_name || "?" })) });
  },

  // How many are in the group, counting those with no points yet.
  leagueSize(l, b) {
    return b.rows.length + (l.waiting || 0);
  },

  // Where I am in the group, and what to do next.
  leaguePlace(l, b) {
    const n = this.leagueSize(l, b);
    return b.rows[b.me].points ? `${this.ordinal(b.me + 1)} of ${n}` : `Not placed yet in a group of ${n}`;
  },
  leagueLine(l, b) {
    const n = this.leagueSize(l, b);
    const points = b.rows[b.me].points;
    const line = this.zoneLine(this.zoneOf(b.me, n, l.league, points, l.target), l.target);
    if (line) return line;
    if (!points) return "Earn a point to get on the board.";
    return this.zoneSize(n) ? this.chase(b) : "Your group is small, so nobody moves up this week.";
  },

  zoneLine(zone, target) {
    return {
      up: "You're in the promotion zone: finish here to move up on Monday!",
      down: "You're in the relegation zone: earn points to climb out before Sunday night.",
      safe: `You're near the bottom, but safe: you've reached ${target} points this week.`,
    }[zone] || "";
  },

  // The "Your league" card on the home screen.
  leagueCard() {
    const l = this.myLeague();
    const name = this.leagueName(l.league);
    const b = this.leagueBoard(l);
    let place, line;
    if (!b) {
      place = "Not in a group yet";
      line = `Your ${esc(name)} group will show here when you're online.`;
    } else {
      place = this.leaguePlace(l, b);
      line = this.leagueLine(l, b);
    }
    const safety = l.league <= Points.SAFE_UP_TO ? ` At this link, reach ${l.target} points in a week and you can't drop.` : "";
    return `
      <a class="league-card league-card-link" href="#/leaderboard" aria-label="Your league" data-league-card>
        ${Screens.leagueGem(l.league)}
        <div class="league-body">
          <div class="league-kicker">The Great Chain of Being · link ${l.league} of ${Points.CHAIN.length}</div>
          <div class="league-name">${esc(name)}</div>
          <div class="class-card-place league-place">${place}</div>
          <div class="points-label">${line}</div>
          <p class="league-help">Each Monday the top of your group climbs a link and the bottom drops a link. A week with no points drops you a link.${safety}</p>
        </div>
      </a>`;
  },

  // The chain on the League tab: all 12 badges hanging on metal links, centred on the student's link,
  // swaying gently. Each link is 100 px tall; the window is CHAIN_WINDOW px tall.
  CHAIN_WINDOW: 340,
  chainY(n) {
    return this.CHAIN_WINDOW / 2 - ((Points.CHAIN.length - n) * 100 + 68);
  },

  chainHtml(current, browse = false) {
    const top = Points.CHAIN.length;
    const rows = [];
    for (let n = top; n >= 1; n--) {
      const [group, colour] = Points.chainGroup(n);
      rows.push(`
        <li class="gc-row${!browse && n === current ? " me" : ""}${!browse && n > current ? " above" : ""}" data-chain-link="${n}">
          <span class="gc-joint">${n < top ? `<span class="gc-ring"></span><span class="gc-bar"></span>` : ""}</span>
          <span class="gc-item">
            <span class="gc-badge-box"><img class="gc-badge" src="${Points.badgeSrc(n)}" alt="" width="60" height="60"></span>
            <span class="gc-words"><span class="gc-group" style="color:${colour}">${group} · ${n}</span><span class="gc-name">${esc(Points.CHAIN[n - 1])}</span></span>
            <span class="gc-you">You</span>
          </span>
        </li>`);
    }
    if (!browse) setTimeout(() => this.chainClimb(current), 0);
    else setTimeout(() => { const w = document.querySelector("[data-chain-browse]"); if (w) w.scrollTop = w.scrollHeight; }, 0);
    const label = browse ? "The Great Chain of Being, from Rock at the bottom to God at the top." : `The Great Chain of Being, from Rock at the bottom to God at the top. You are on link ${current} of ${top}, ${esc(Points.CHAIN[current - 1])}.`;
    return `
      <div class="gc-window${browse ? " gc-browse" : ""}" style="height:${this.CHAIN_WINDOW}px" role="img" aria-label="${label}" ${browse ? "data-chain-browse" : ""}>
        <div class="gc-move" style="${browse ? "" : `transform:translateY(${this.chainY(current)}px)`}" data-chain-move>
          <ol class="gc-swing" aria-hidden="true">${rows.join("")}</ol>
        </div>
      </div>`;
  },

  // The first time the League tab opens after a promotion (once per week, on this device),
  // the chain starts one link lower and slides up, with a little clink. Not with Reduce motion.
  chainClimb(current) {
    const move = document.querySelector("[data-chain-move]");
    const l = this.myLeague();
    if (!move || !l || !l.last || !(l.last.change > 0) || current < 2) return;
    if (typeof Celebrate !== "undefined" && Celebrate.reducedMotion()) return;
    const key = `gca-chain-climbed-${Account.user.id}`;
    try {
      if (localStorage.getItem(key) === l.last.week) return;
      localStorage.setItem(key, l.last.week);
    } catch (e) { return; }
    const row = (n) => move.querySelector(`[data-chain-link="${n}"]`);
    row(current).classList.remove("me");
    row(current).classList.add("above");
    row(current - 1).classList.add("me");
    move.style.transition = "none";
    move.style.transform = `translateY(${this.chainY(current - 1)}px)`;
    setTimeout(() => {
      if (!move.isConnected) return;
      move.style.transition = "";
      move.style.transform = `translateY(${this.chainY(current)}px)`;
      row(current - 1).classList.remove("me");
      row(current).classList.remove("above");
      row(current).classList.add("me");
      setTimeout(() => move.classList.add("clink"), 850);
    }, 700);
  },

  // The League tab of the leaderboard screen, with the promotion and relegation zones marked.
  fillLeague(box) {
    const l = this.myLeague();
    const name = this.leagueName(l.league);
    const b = this.leagueBoard(l);
    if (!b) {
      box.innerHTML = `
        <p class="league-kicker">The Great Chain of Being · link ${l.league} of ${Points.CHAIN.length}</p>
      <h2>${esc(name)}</h2>
        ${this.chainHtml(l.league)}
        <p>Your group for this week will show here when you're online. You'll race up to 30 students on the same link of the Great Chain of Being, or the links next to it.</p>`;
      return;
    }
    const n = this.leagueSize(l, b), z = this.zoneSize(n);
    const waiting = l.waiting || 0;
    const items = [];
    const scorers = b.rows.filter((r) => r.points > 0).length;
    const lastUp = Math.min(z, scorers) - 1;
    let downShown = l.league === 1;
    const showDown = () => {
      if (!downShown) items.push(`<li class="lb-zone lb-zone-down">Relegation zone</li>`);
      downShown = true;
    };
    b.rows.forEach((r, i) => {
      if (!r.points || (z && i >= n - z)) showDown();
      const zone = this.zoneOf(i, n, l.league, r.points, l.target);
      items.push(this.rowHtml(r, i, r.points, zone ? ` zone-${zone}` : ""));
      if (i === lastUp && l.league < Points.CHAIN.length) items.push(`<li class="lb-zone lb-zone-up">Promotion zone</li>`);
    });
    if (waiting) {
      showDown();
      items.push(`<li class="lb-waiting">${waiting === 1 ? "1 other student has" : `${waiting} other students have`} no points yet this week</li>`);
    }
    const rules = z
      ? `Top ${z} move up and bottom ${z} move down on Monday, each from their own link. No points in a week means down a link.${l.league <= Points.SAFE_UP_TO ? ` Reach ${l.target} points and you're safe from dropping.` : ""}`
      : "Your group is small, so nobody moves up this week.";
    box.innerHTML = `
      <p class="league-kicker">The Great Chain of Being · link ${l.league} of ${Points.CHAIN.length}</p>
      <h2>${esc(name)}</h2>
      ${this.chainHtml(l.league)}
      <p class="points-label"><b>${this.leaguePlace(l, b)}.</b> ${this.leagueLine(l, b)}</p>
      <ol class="lb-list">${items.join("")}</ol>
      <p class="lb-note">${rules} Groups can mix students from different classes and nearby links. Only first names and avatars are shown, and only for students with points.</p>`;
  },

  // Monday: how last week went, shown once per week on this device.
  mondayBanner() {
    const l = this.myLeague();
    if (!l || !l.last || typeof Celebrate === "undefined") return;
    const key = `gca-league-seen-${Account.user.id}`;
    try {
      if (localStorage.getItem(key) === l.last.week) return;
      localStorage.setItem(key, l.last.week);
    } catch (e) { return; }
    const name = esc(this.leagueName(l.league));
    if (l.last.change > 0) this.showPromoted(l);
    else if (l.last.change < 0 && l.last.place == null) Celebrate.display(`No points last week, so you've dropped to ${name}. Earn points to climb back!`, 0, true);
    else if (l.last.change < 0) Celebrate.display(`You've dropped to ${name}. You can climb back this week!`, 0, true);
    else Celebrate.display(`You stayed at ${name}. ${l.last.place ? `You finished ${this.ordinal(l.last.place)} of ${l.last.size}.` : ""}`, 0, true);
  },

  // Monday "Promoted!" screen: the old badge below, the new one pops and glows in the middle,
  // the next one waits above, and a little light climbs the chain. Stays until the button is pressed.
  // l: the student's league (l.league is the new link; l.last has change, place and size).
  promotedHtml(l) {
    const top = Points.CHAIN.length;
    const now = Math.min(Math.max(l.league, 1), top);
    const from = Math.max(1, now - (l.last.change || 1));
    const badge = (n, cls) => `<img class="promo-badge ${cls}" src="${Points.badgeSrc(n)}" alt="" width="96" height="96">`;
    const link = `<span class="promo-link" aria-hidden="true"></span>`;
    const place = l.last.place ? `You finished ${this.ordinal(l.last.place)} of ${l.last.size}. ` : "";
    return `
      <div class="promo-card">
        <p class="promo-kicker">Monday · The Great Chain of Being</p>
        <div class="promo-chain" aria-hidden="true">
          ${now < top ? badge(now + 1, "promo-next") + link : `<span class="promo-crown">The top of the chain!</span>`}
          <span class="promo-now-wrap">${badge(now, "promo-now")}</span>
          ${link}${badge(from, "promo-old")}
          <span class="promo-light"></span>
        </div>
        <div class="promo-words">
          <h2 id="promo-title">Promoted!</h2>
          <p class="promo-line">You've climbed from ${esc(this.leagueName(from))} to <b>${esc(this.leagueName(now))}</b>.</p>
          <p class="promo-small">${place}Link ${now} of ${top}.</p>
        </div>
        <button type="button" class="promo-btn" data-promo-close>Brilliant!</button>
      </div>`;
  },

  showPromoted(l) {
    const old = document.getElementById("promoted");
    if (old) old.remove();
    const layer = document.createElement("div");
    layer.id = "promoted";
    layer.setAttribute("role", "dialog");
    layer.setAttribute("aria-modal", "true");
    layer.setAttribute("aria-labelledby", "promo-title");
    layer.innerHTML = this.promotedHtml(l);
    const before = document.activeElement;
    const close = () => {
      layer.remove();
      document.removeEventListener("keydown", onKey);
      if (typeof Celebrate !== "undefined") Celebrate.stopped = true;
      if (before && before.focus) before.focus();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab") { e.preventDefault(); layer.querySelector("[data-promo-close]").focus(); }
    };
    layer.querySelector("[data-promo-close]").addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    document.body.appendChild(layer);
    layer.querySelector("[data-promo-close]").focus({ preventScroll: true });
    if (typeof Sound !== "undefined") Sound.cheer();
    if (typeof Celebrate !== "undefined" && !Celebrate.reducedMotion()) {
      setTimeout(() => { if (layer.isConnected) Celebrate.confetti(layer, 100); }, 900);
    }
  },

  // ---------- Teacher: Class results ----------
  // view: 0 = this week's points, 1 = last week's, "book" = the markbook, "reports" = reported mistakes (report.js).
  // The class comes first: everything below shows only the chosen class.
  teacherView: 0,
  teacherClass: null,

  teacherClasses() {
    return (this.mine || []).filter((c) => c.role === "teacher").map((c) => c.class_name);
  },

  teacherScreen(view = 0) {
    this.teacherView = view;
    const classes = this.teacherClasses();
    if (!classes.includes(this.teacherClass)) this.teacherClass = classes[0] || null;
    setTimeout(async () => {
      // Opened directly (e.g. after a refresh): load the class list first, then draw again.
      if (!this.mine && this.signedIn()) {
        await this.refresh(true);
        if (this.mine && location.hash === "#/teacher") {
          document.getElementById("app").innerHTML = this.teacherScreen(view);
          return;
        }
      }
      if (view === "book") this.fillMarkbook(); else if (view === "reports") Report.fill(); else this.fillTeacher(view);
    }, 0);
    const tab = (v, label) => `<button type="button" class="pill${view === v ? " primary" : ""}" aria-pressed="${view === v}" data-teacher-week="${v}">${label}</button>`;
    const classPills = classes.map((c) => `<button type="button" class="pill${c === this.teacherClass ? " primary" : ""}" aria-pressed="${c === this.teacherClass}" data-teacher-class="${esc(c)}">${esc(c)}</button>`).join("");
    return this.head("Class results", "How much each student has done, and how well.", "#/settings") + `
      <main class="wrap">
        ${classes.length ? `<div class="teacher-classes"><h2 class="label">Class</h2><div class="pills" role="group" aria-label="Which class">${classPills}</div></div>` : ""}
        ${this.leagueSwitch()}
        <div class="pills" role="group" aria-label="What to show">
          ${tab(0, "This week")}${tab(1, "Last week")}${tab("book", "Markbook")}${tab("reports", "Reported mistakes")}
        </div>
        <section class="card results-card" data-results><p class="lb-note">Loading...</p></section>
      </main>`;
  },

  // On/off switch for weekly leagues in the chosen class.
  leagueSwitch() {
    const c = (this.mine || []).find((x) => x.role === "teacher" && x.class_name === this.teacherClass);
    if (!c || typeof c.leagues !== "boolean") return "";
    return `<p class="league-switch">Weekly leagues for ${esc(c.class_name)}: <b>${c.leagues ? "on" : "off"}</b>
      <button type="button" class="pill" data-league-switch="${c.leagues ? "off" : "on"}">Turn ${c.leagues ? "off" : "on"}</button></p>`;
  },

  async switchLeagues(turnOn) {
    const res = await Account.client.rpc("set_class_leagues", { cls: this.teacherClass, turn_on: turnOn });
    await this.refresh(true);
    if (location.hash === "#/teacher") document.getElementById("app").innerHTML = this.teacherScreen(this.teacherView);
    if (res.error || !res.data) alert("Could not change the league setting. Check your internet connection and try again.");
  },

  // ---------- Teacher: markbook (Century-style: a column per set) ----------
  bookText: null,
  bookRows: null,
  bookSet: null,

  async fillMarkbook() {
    const box = document.querySelector("[data-results]");
    if (!box) return;
    if (!this.signedIn()) {
      box.innerHTML = `<p>Sign in with your teacher account to see the markbook.</p>`;
      return;
    }
    const res = await Account.client.rpc("teacher_markbook");
    const now = document.querySelector("[data-results]");
    if (!now) return;
    if (res.error) {
      now.innerHTML = `<p>Could not load the markbook. Check your internet connection and try again.</p>`;
      return;
    }
    this.bookRows = res.data;
    this.drawMarkbook();
  },

  textsWithSets() {
    return Data.texts.filter((t) => Data.setsFor(t.id).length);
  },

  // Every item a set asks about, once each: [{id, label}].
  setItems(set) {
    const seen = new Set(), out = [];
    for (const part of Data.lessonSteps(set)) {
      for (const it of part.items) {
        if (seen.has(it.id) || it.model || it.plan) continue;
        seen.add(it.id);
        out.push({ id: it.id, label: (it.quote && it.quote.quote) || it.word || it.label || it.id });
      }
    }
    return out;
  },

  // A saved count as a plain number: anything odd in a student's record counts as 0, so one damaged or
  // edited record cannot spoil the table.
  count(x) {
    const n = typeof x === "number" ? x : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  },

  // One student's results for one set.
  cell(progress, set, items) {
    const p = progress || {};
    const status = Data.lessonProgress(set, new Set(Array.isArray(p.retired) ? p.retired : []), p.lessons || {}, []);
    // The essay plan was added later, and the markbook cannot see who finished the set before that,
    // so here a set counts as complete once everything except the plan is done. The same goes for the
    // questions on what happens, context, analysis and message.
    const needed = status.steps.filter((x) => x.id !== "plan" && x.id !== "extra");
    let right = 0, wrong = 0;
    for (const it of items) {
      const st = (p.stats || {})[it.id];
      if (st) { right += this.count(st.right); wrong += this.count(st.wrong); }
    }
    const tried = right + wrong;
    return {
      done: status.done, total: status.total, complete: needed.length > 0 && needed.every((x) => x.done),
      pct: tried ? Math.round((right / tried) * 100) : null,
      secs: this.count((p.time || {})[set.id]),
    };
  },

  minutes(secs) {
    if (!secs) return "";
    const m = Math.round(secs / 60);
    return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
  },

  drawMarkbook() {
    const box = document.querySelector("[data-results]");
    if (!box || !this.bookRows) return;
    const texts = this.textsWithSets();
    if (!this.bookText || !texts.some((t) => t.id === this.bookText)) this.bookText = texts[0] && texts[0].id;
    const sets = Data.setsFor(this.bookText);
    const itemsBySet = Object.fromEntries(sets.map((st) => [st.id, this.setItems(st)]));
    const picker = texts.map((t) => `<button type="button" class="pill${t.id === this.bookText ? " primary" : ""}" aria-pressed="${t.id === this.bookText}" data-book-text="${esc(t.id)}">${esc(t.name)}</button>`).join("");
    const byClass = {};
    this.bookRows.filter((r) => !this.teacherClass || r.class_name === this.teacherClass)
      .forEach((r) => { (byClass[r.class_name] = byClass[r.class_name] || []).push(r); });
    const tables = Object.entries(byClass).map(([name, list]) => {
      const head = sets.map((st) => `<th class="book-set"><button type="button" class="book-set-btn${this.bookSet === st.id ? " on" : ""}" aria-pressed="${this.bookSet === st.id}" data-book-set="${esc(st.id)}">${esc(st.name)}</button></th>`).join("");
      const body = list.map((r) => {
        const cells = sets.map((st) => this.cell(r.progress, st, itemsBySet[st.id]));
        const complete = cells.filter((c) => c.complete).length;
        const tried = cells.filter((c) => c.pct !== null);
        const avg = tried.length ? Math.round(tried.reduce((n, c) => n + c.pct, 0) / tried.length) : null;
        const secs = cells.reduce((n, c) => n + c.secs, 0);
        const tds = cells.map((c) => {
          const cls = c.complete ? "book-done" : c.done || c.pct !== null ? "book-part" : "book-none";
          const steps = c.complete ? "✓" : `${c.done}/${c.total}`;
          return `<td class="${cls}"><span class="book-pct">${c.pct === null ? "" : c.pct + "%"}</span><span class="book-steps">${steps}</span></td>`;
        }).join("");
        return `<tr><td class="book-name"><b>${esc(r.first_name || "?")}</b><span class="results-email">${esc(r.email || "")}</span></td>
          <td class="num">${r.ever_signed_in ? `${complete}/${sets.length}` : "Not signed in"}</td>
          <td class="num">${avg === null ? "" : avg + "%"}</td>
          <td class="num">${this.minutes(secs)}</td>${tds}</tr>`;
      }).join("");
      return `
        <h2>${esc(name)}</h2>
        <div class="results-scroll">
          <table class="results book">
            <thead><tr><th>Student</th><th class="num">Sets done</th><th class="num">% right</th><th class="num">Time</th>${head}</tr></thead>
            <tbody>${body}</tbody>
          </table>
        </div>
        ${this.bookSet && sets.some((st) => st.id === this.bookSet) ? this.hardest(list, Data.setById(this.bookSet), itemsBySet[this.bookSet]) : ""}`;
    }).join("");
    box.innerHTML = `
      <div class="pills book-texts" role="group" aria-label="Which text">${picker}</div>
      <p class="lb-note">Green: set complete. Amber: started. The % is right answers out of all answers in that set; the small figure is steps done. Time is counted from 28 November. Tap a set's name to see what the class found hardest.</p>
      ${tables}`;
  },

  // A set's items, hardest first across the class (needs at least 3 answers to count).
  // The same quote asked in different steps (its gap, typing it) counts as one line.
  hardest(list, set, items) {
    const byLabel = {};
    for (const it of items) (byLabel[it.label] = byLabel[it.label] || []).push(it.id);
    const rows = Object.entries(byLabel).map(([label, ids]) => {
      let right = 0, wrong = 0;
      const who = new Set();
      list.forEach((r, n) => {
        for (const id of ids) {
          const st = ((r.progress || {}).stats || {})[id];
          const r1 = st ? this.count(st.right) : 0, w1 = st ? this.count(st.wrong) : 0;
          if (r1 || w1) { right += r1; wrong += w1; who.add(n); }
        }
      });
      return { label, right, wrong, people: who.size, pct: right + wrong ? Math.round((right / (right + wrong)) * 100) : null };
    }).filter((x) => x.right + x.wrong >= 3).sort((a, b) => a.pct - b.pct).slice(0, 10);
    const body = rows.length
      ? rows.map((x) => `<tr><td>${esc(x.label)}</td><td class="num">${x.pct}%</td><td class="num">${x.wrong}</td><td class="num">${x.people}</td></tr>`).join("")
      : `<tr><td colspan="4">Not enough answers yet.</td></tr>`;
    return `
      <section class="book-hard">
        <h3>${esc(set.name)}: what the class found hardest</h3>
        <table class="results">
          <thead><tr><th>Word or quote</th><th class="num">% right</th><th class="num">Wrong answers</th><th class="num">Students</th></tr></thead>
          <tbody>${body}</tbody>
        </table>
      </section>`;
  },

  async fillTeacher(weeksAgo) {
    const box = document.querySelector("[data-results]");
    if (!box) return;
    if (!this.signedIn()) {
      box.innerHTML = `<p>Sign in with your teacher account to see class results.</p><div class="pills"><a class="pill primary" href="#/account">Sign in</a></div>`;
      return;
    }
    const res = await Account.client.rpc("teacher_summary", { weeks_ago: weeksAgo });
    const now = document.querySelector("[data-results]");
    if (!now) return;
    if (res.error) {
      now.innerHTML = `<p>Could not load the results. Check your internet connection and try again.</p>`;
      return;
    }
    if (!res.data.length) {
      now.innerHTML = `<p>No classes found for this account.</p>`;
      return;
    }
    now.innerHTML = this.resultsHtml(res.data, weeksAgo);
  },

  lastActive(when) {
    if (!when) return "Never";
    const days = Math.floor((Date.now() - new Date(when).getTime()) / 86400000);
    if (days <= 0) return "Today";
    if (days === 1) return "Yesterday";
    return `${days} days ago`;
  },

  resultsHtml(rows, weeksAgo) {
    const byClass = {};
    rows.filter((r) => !this.teacherClass || r.class_name === this.teacherClass)
      .forEach((r) => { (byClass[r.class_name] = byClass[r.class_name] || []).push(r); });
    const monday = new Date(Points.weekKey());
    monday.setDate(monday.getDate() - 7 * weeksAgo);
    const weekName = `week starting ${monday.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}`;
    return Object.entries(byClass).map(([name, list]) => {
      const target = list[0].weekly_target;
      const met = list.filter((r) => r.week_points >= target).length;
      const none = list.filter((r) => !r.ever_signed_in).length;
      // Points per minute over all time (points and time are both all-time totals, so they compare fairly).
      // "Fast" = more than 1.5 times the class median, with at least 100 points: worth a look, not proof.
      const rate = (r) => (r.life_secs >= 300 ? r.life_points / (r.life_secs / 60) : null);
      const rates = list.map(rate).filter((x) => x !== null).sort((a, b) => a - b);
      const median = rates.length ? (rates[Math.floor((rates.length - 1) / 2)] + rates[Math.floor(rates.length / 2)]) / 2 : 0;
      const body = list.map((r) => {
        const pm = rate(r);
        const fast = pm !== null && r.life_points >= 100 && pm > 1.5 * median;
        return `
        <tr class="${r.week_points >= target ? "met" : ""}">
          <td><b>${esc(r.first_name || "?")}</b><span class="results-email">${esc(r.email || "")}</span></td>
          <td class="num">${r.week_points}${r.claimed_points > r.week_points ? `<span class="results-email" title="The student's device said ${r.claimed_points}. Only ${r.week_points} counts, because the saved record cannot explain more.">device said ${r.claimed_points}</span>` : ""}</td>
          <td class="num">${r.week_points >= target ? "Yes" : "No"}</td>
          <td class="num">${this.minutes(r.week_secs)}</td>
          <td class="num">${r.life_points}</td>
          <td class="num${fast ? " rate-fast" : ""}">${pm === null ? "" : pm.toFixed(1)}${fast ? " ⚑" : ""}</td>
          <td class="num">${r.sets_done}</td>
          <td>${r.ever_signed_in ? this.lastActive(r.last_active) : "Not signed in yet"}</td>
        </tr>`;
      }).join("");
      return `
        <h2>${esc(name)}</h2>
        <p class="results-summary"><b>${met} of ${list.length}</b> reached ${target} points in the ${weekName}.${none ? ` ${none} ${none === 1 ? "has" : "have"} not signed in yet.` : ""}</p>
        <p class="results-note">Time is active time this week (it starts counting from 11 December). Pts/min is all-time points divided by all-time active time; ⚑ means more than 1.5 times the class median, so worth a look. Both are counted on the student's device, so they are hints, not proof. If a device claims more points than its saved record could possibly explain, the league uses the lower number and this table says \"device said …\".</p>
        <div class="results-scroll">
          <table class="results">
            <thead><tr><th>Student</th><th class="num">Points</th><th class="num">${target}+?</th><th class="num">Time</th><th class="num">Total</th><th class="num" title="Total points per minute of active time">Pts/min</th><th class="num">Sets done</th><th>Last active</th></tr></thead>
            <tbody>${body}</tbody>
          </table>
        </div>`;
    }).join("");
  },
};

document.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-board-tab]");
  if (tab) { Classes.boardTab = tab.dataset.boardTab; Classes.fillBoard(); return; }
  const sw = event.target.closest("[data-league-switch]");
  if (sw) { Classes.switchLeagues(sw.dataset.leagueSwitch === "on"); return; }
  const week = event.target.closest("[data-teacher-week]");
  if (week) {
    const v = week.dataset.teacherWeek;
    document.getElementById("app").innerHTML = Classes.teacherScreen(["book", "reports"].includes(v) ? v : Number(v));
    return;
  }
  const cls = event.target.closest("[data-teacher-class]");
  if (cls) {
    Classes.teacherClass = cls.dataset.teacherClass;
    Classes.bookSet = null;
    document.getElementById("app").innerHTML = Classes.teacherScreen(Classes.teacherView);
    return;
  }
  const text = event.target.closest("[data-book-text]");
  if (text) { Classes.bookText = text.dataset.bookText; Classes.bookSet = null; Classes.drawMarkbook(); return; }
  const set = event.target.closest("[data-book-set]");
  if (set) { Classes.bookSet = Classes.bookSet === set.dataset.bookSet ? null : set.dataset.bookSet; Classes.drawMarkbook(); }
});
