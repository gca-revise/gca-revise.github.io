// Classes: the class leaderboard (first names and this week's points, own class only) and the
// teacher's Class results. Only for signed-in accounts that make_accounts.py has put in a class.
// The database functions (supabase/migrations/20261128000000_classes_and_leaderboard.sql) decide
// what each person may see; this file only shows it.
const Classes = {
  STALE_MS: 60 * 1000,
  forUser: null,    // the account the cache below belongs to
  mine: null,       // [{class_name, role, weekly_target}] or null until loaded
  board: null,      // this week's leaderboard rows [{class_name, first_name, points, is_me}]
  boardAt: 0,
  loading: null,

  clear() {
    this.forUser = null; this.mine = null; this.board = null; this.boardAt = 0; this.loading = null;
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
      const before = JSON.stringify([this.mine, this.board]);
      try {
        const mine = await Account.client.rpc("my_classes");
        if (mine.error) throw mine.error;
        let board = { data: [] };
        if (mine.data.some((c) => c.role === "student")) {
          board = await Account.client.rpc("class_leaderboard");
          if (board.error) throw board.error;
        }
        if (!this.signedIn() || Account.user.id !== userId) return false;
        this.forUser = userId;
        this.mine = mine.data;
        this.board = board.data;
        this.boardAt = Date.now();
      } catch (e) {
        return false;  // offline, or the database is not ready: show nothing new
      } finally {
        this.loading = null;
      }
      return JSON.stringify([this.mine, this.board]) !== before;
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
    if (b.me === 0) return b.rows.length > 1 ? "You're top of the class this week!" : "You're the first on the board this week!";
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

  boardScreen() {
    setTimeout(() => { this.fillBoard(); this.refresh(true).then(() => this.fillBoard()); }, 0);
    return this.head("Class leaderboard", "This week's points. Starts again every Monday.") + `
      <main class="wrap"><section class="card lb-card" data-board><p class="lb-note">Loading...</p></section></main>`;
  },

  fillBoard() {
    const box = document.querySelector("[data-board]");
    if (!box) return;
    if (!this.signedIn()) {
      box.innerHTML = `<p>Sign in to see your class leaderboard.</p><div class="pills"><a class="pill primary" href="#/account">Sign in</a></div>`;
      return;
    }
    const b = this.withLocalPoints(this.myBoard());
    if (!b) {
      box.innerHTML = this.mine ? `<p>You're not in a class leaderboard yet. Ask your teacher.</p>` : `<p class="lb-note">Loading...</p>`;
      return;
    }
    box.innerHTML = `
      <h2>${esc(b.name)}</h2>
      <p class="points-label">You're <b>${this.ordinal(b.me + 1)}</b> of ${b.rows.length}. ${this.chase(b)}</p>
      <ol class="lb-list">${b.rows.map((r, i) => this.rowHtml(r, i)).join("")}</ol>
      <p class="lb-note">Only your class can see this board, and only first names are shown.</p>`;
  },

  rowHtml(r, i, pointsShown = r.points) {
    const medal = i < 3 ? ` lb-medal-${i + 1}` : "";
    return `<li class="lb-row${r.is_me ? " me" : ""}" data-key="${r.is_me ? "me" : esc(r.first_name) + i}">
      <span class="lb-rank${medal}">${i + 1}</span>
      <span class="lb-name">${esc(r.first_name || "?")}${r.is_me ? " (you)" : ""}</span>
      <span class="lb-pts"${r.is_me ? " data-my-points" : ""}>${pointsShown}</span></li>`;
  },

  // ---------- Moving up, on a finished step ----------
  // `gained` = weekly points earned in this run. Draws into [data-board-move] once the new
  // leaderboard is in. Returns quietly if the student is not in a class.
  async showMove(gained) {
    if (!this.signedIn()) return;
    try { await Account.push(Store.load()); } catch (e) { /* the board still uses this device's points */ }
    await this.refresh(true);
    const after = this.withLocalPoints(this.myBoard());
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
    const title = up > 0
      ? `You moved up ${plural(up, "place")} to ${this.ordinal(after.me + 1)}!`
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

  // ---------- Teacher: Class results ----------
  teacherScreen(weeksAgo = 0) {
    setTimeout(() => this.fillTeacher(weeksAgo), 0);
    return this.head("Class results", "How much each student has done.", "#/settings") + `
      <main class="wrap">
        <div class="pills" role="group" aria-label="Which week">
          <button type="button" class="pill${weeksAgo === 0 ? " primary" : ""}" data-teacher-week="0">This week</button>
          <button type="button" class="pill${weeksAgo === 1 ? " primary" : ""}" data-teacher-week="1">Last week</button>
        </div>
        <section class="card results-card" data-results><p class="lb-note">Loading...</p></section>
      </main>`;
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
    rows.forEach((r) => { (byClass[r.class_name] = byClass[r.class_name] || []).push(r); });
    const monday = new Date(Points.weekKey());
    monday.setDate(monday.getDate() - 7 * weeksAgo);
    const weekName = `week starting ${monday.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}`;
    return Object.entries(byClass).map(([name, list]) => {
      const target = list[0].weekly_target;
      const met = list.filter((r) => r.week_points >= target).length;
      const none = list.filter((r) => !r.ever_signed_in).length;
      const body = list.map((r) => `
        <tr class="${r.week_points >= target ? "met" : ""}">
          <td><b>${esc(r.first_name || "?")}</b><span class="results-email">${esc(r.email || "")}</span></td>
          <td class="num">${r.week_points}</td>
          <td class="num">${r.week_points >= target ? "Yes" : "No"}</td>
          <td class="num">${r.life_points}</td>
          <td class="num">${r.sets_done}</td>
          <td>${r.ever_signed_in ? this.lastActive(r.last_active) : "Not signed in yet"}</td>
        </tr>`).join("");
      return `
        <h2>${esc(name)}</h2>
        <p class="results-summary"><b>${met} of ${list.length}</b> reached ${target} points in the ${weekName}.${none ? ` ${none} ${none === 1 ? "has" : "have"} not signed in yet.` : ""}</p>
        <div class="results-scroll">
          <table class="results">
            <thead><tr><th>Student</th><th class="num">Points</th><th class="num">${target}+?</th><th class="num">Total</th><th class="num">Sets done</th><th>Last active</th></tr></thead>
            <tbody>${body}</tbody>
          </table>
        </div>`;
    }).join("");
  },
};

document.addEventListener("click", (event) => {
  const week = event.target.closest("[data-teacher-week]");
  if (week) {
    const app = document.getElementById("app");
    app.innerHTML = Classes.teacherScreen(Number(week.dataset.teacherWeek));
  }
});
