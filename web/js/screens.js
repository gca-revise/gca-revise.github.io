// Drawing each screen. Each function returns a piece of HTML as text.

// Each text's badge letters and accent colour (from the approved design).
const TEXT_LOOK = {
  "macbeth": { badge: "M", colour: "#8E1F37", tint: "#F6E6EA" },
  "inspector": { badge: "IC", colour: "#8A5316", tint: "#F7EBDD" },
  "jekyll-hyde": { badge: "JH", colour: "#3E5A4F", tint: "#E5EEEA" },
  "frankenstein": { badge: "F", colour: "#12707E", tint: "#DFF0F2" },
  "power-conflict": { badge: "P&C", colour: "#555C6B", tint: "#E8EAEE" },
  "techniques": { badge: "T", colour: "#222C69", tint: "#E3E7F6" },
};
const TEXT_ICONS = {
  "macbeth": `<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 8l4 4 5-7 5 7 4-4-2 10H5z"/><path d="M5 21h14"/></svg>`,
  "inspector": `<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke-linecap="round"><path d="M14.8 14.8 20.5 20.5" stroke="#451A03" stroke-width="4"/><circle cx="10" cy="10" r="6" fill="#BAE6FD" fill-opacity=".6" stroke="#FFFFFF" stroke-width="2.4"/><path d="M7 8.5a3.5 3.5 0 0 1 2.5-2.3" stroke="#FFFFFF" stroke-width="1.8"/></svg>`,
  "jekyll-hyde": `<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7 15h10"/></svg>`,
  "frankenstein": `<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>`,
  "power-conflict": `<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(45 12 12)"><path d="M12 0.8L13.4 3.4V16.6H10.6V3.4Z"/><path d="M8.2 16.6H15.8M12 16.6V20.8"/><circle cx="12" cy="22.2" r="1.2"/></g><g transform="rotate(-45 12 12)" stroke="#7C3AED" stroke-width="3.2" fill="#7C3AED"><path d="M13.6 0.3C16.9 3.6 16.5 9.6 14.3 14.7L12 16.1L10.3 14.4C9.1 9.4 9.9 3.9 13.6 0.3Z"/><path d="M12 15.6V20.4M10.9 20.2H13.1L12 23.4Z"/></g><g transform="rotate(-45 12 12)"><path d="M13.6 0.3C16.9 3.6 16.5 9.6 14.3 14.7L12 16.1L10.3 14.4C9.1 9.4 9.9 3.9 13.6 0.3Z" fill="#FFFFFF" stroke="none"/><path d="M13.4 2Q12.3 8 12 16" stroke="#7C3AED" stroke-width=".9"/><path d="M16.4 5.6L14.6 6.9M16 9.8L14.1 10.9M10.1 6.6L11.6 7.6M9.9 10.6L11.3 11.4" stroke="#7C3AED" stroke-width=".9"/><path d="M12 15.6V20.4"/><path d="M10.9 20.2H13.1L12 23.4Z" fill="#FFFFFF" stroke-width="1"/></g></svg>`,
  "techniques": `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16l-1 4z"></path></svg>`,
};
const NAVY = "#222C69";
const NAVY_TINT = "#E3E7F6";

// Make any text safe to put on the page (data can contain & < > and quotes).
function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function progressBar(done, total) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return `<div class="bar" role="img" aria-label="${done} of ${total} learned"><span style="width:${pct}%"></span></div>`;
}

const gearIcon = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`;
const backIcon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg>`;
const penIcon = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#222C69" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16l-1 4z"></path></svg>`;

const Screens = {
  // Bottom tab bar for the new home/menu look (?new=on).
  tabBar(active) {
    const due = typeof Review !== "undefined" && Review.hasAny() ? Math.min(Review.dueCount(), Review.DAILY_CAP) : 0;
    const tabs = [
      { id: "learn", href: "#/", label: "Learn", icon: `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/></svg>` },
      { id: "review", href: "#/review", label: "Review", badge: due, icon: `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5"/></svg>` },
      { id: "league", href: "#/leaderboard", label: "League", icon: `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/></svg>` },
      { id: "me", href: "#/settings", label: "Me", icon: `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>` },
    ];
    const brand = `<a class="nl-brand" href="#/" aria-label="GCA Revise home"><img src="img/crest.png" alt="" width="104" height="128"><span>GCA Revise</span></a>`;
    return `<nav class="nl-tabbar" aria-label="Main navigation">${brand}${tabs.map((t) => {
      const isOn = active === t.id;
      const badge = t.badge ? `<span class="nl-tab-badge" aria-label="${t.badge} due">${t.badge}</span>` : "";
      return `<a class="nl-tab${isOn ? " is-active" : ""}" href="${t.href}"${isOn ? ` aria-current="page"` : ""}>${t.icon}<span>${t.label}</span>${badge}</a>`;
    }).join("")}</nav>`;
  },

  // This week's and lifetime points (kept on this device).
  pointsCard() {
    return `
      <section class="points-card" aria-label="Your points">
        <div class="points-box"><div class="points-num">${Points.weekly()}</div><div class="points-label">Points this week</div></div>
        <div class="points-box"><div class="points-num">${Points.lifetime()}</div><div class="points-label">Lifetime points</div></div>
        ${typeof Streak === "undefined" ? "" : `<div class="points-box${Streak.doneToday() ? " streak-on" : ""}"><div class="points-num">${Streak.current()}</div><div class="points-label">${Streak.current() && !Streak.doneToday() ? "Days in a row: practise today!" : "Days in a row"}</div></div>`}
      </section>`;
  },

  // The badge for a link of the Great Chain of Being (1 = Rock ... 12 = God), from web/badges/.
  // The pictures are from game-icons.net (CC BY 3.0); the credit is on the Me screen and in web/badges/CREDITS.txt.
  leagueBadgeSrc(number) {
    return Points.badgeSrc(number);
  },
  leagueGem(number) {
    return `<img class="league-gem" src="${Screens.leagueBadgeSrc(number)}" alt="" width="72" height="72">`;
  },

  // The student's league, shown at the bottom of the home screen.
  // Signed-in students in a class with leagues get the weekly league card instead (classes.js).
  leagueCard() {
    if (typeof Classes !== "undefined" && Classes.myLeague()) return Classes.leagueCard();
    const signedOut = typeof Account !== "undefined" && Account.enabled && Account.client && !Account.user;
    const line = signedOut
      ? "Sign in to join this week's race. Each Monday the top of your group climbs a link and the bottom drops a link."
      : "Leagues is not activated for your class yet";
    return `
      <a class="league-card league-card-link" href="#/leaderboard" aria-label="The Great Chain of Being" data-league-card>
        ${Screens.leagueGem(1)}
        <div class="league-body">
          <div class="league-kicker">The Great Chain of Being</div>
          <div class="league-name">Climb leagues as you progress</div>
          <div class="points-label">${line}</div>
        </div>
      </a>`;
  },

  // "Due today" on the home screen: how many items are ready for review, or when the next review is.
  // Hidden until the student has learned something (since this feature started).
  dueCard() {
    if (typeof Review === "undefined" || !Review.hasAny()) return "";
    const all = Review.dueCount();
    const n = Math.min(all, Review.DAILY_CAP);
    if (!n) {
      const next = Review.nextDue(Review.open());
      const days = next ? Review.daysBetween(Review.today(), next) : 0;
      const when = days <= 1 ? "tomorrow" : `in ${days} days`;
      return `
      <section class="card due-card" style="--accent:${NAVY}" aria-label="Due today">
        <div class="card-top"><h2>Due today: 0</h2><span class="count">All done</span></div>
        <p class="level-hint">Next review: ${when}.</p>
      </section>`;
    }
    const minutes = Math.max(1, Math.round(n / 4));
    const later = all - n;
    return `
      <section class="card due-card" style="--accent:${NAVY}" aria-label="Due today">
        <div class="card-top"><h2>Due today: ${n}</h2><span class="count">About ${plural(minutes, "minute")}</span></div>
        <p class="level-hint">A quick check on things you have learned, so you don’t forget them.${later > 0 ? ` ${later} more will wait until tomorrow.` : ""}</p>
        <div class="pills"><a class="pill primary" href="#/review">Start</a></div>
      </section>`;
  },

  // The note after a Due today answer: when the item comes back.
  reviewNote(right, run) {
    const entry = Review.read()[run.session.current.id];
    const days = entry ? Review.daysBetween(Review.today(), entry.d) : 1;
    const gap = days === 1 ? "tomorrow" : days === 7 ? "in a week" : `in ${days} days`;
    return right ? `Well remembered. You’ll see this again ${gap}.` : "This one comes back tomorrow. No points this time.";
  },

  // The Review tab when nothing is due: say so, and say when something will be.
  reviewEmpty() {
    const next = Review.hasAny() ? Review.nextDue(Review.open()) : null;
    const days = next ? Math.max(1, Review.daysBetween(Review.today(), next)) : 0;
    return `
      <header class="page-head" style="--accent:#222C69;--tint:#E3E7F6"><div class="wrap head-inner"><h1>Review</h1></div></header>
      <main class="wrap">
        <section class="card">
          <h2>Nothing to review right now</h2>
          <p>${next ? `Your next review is ${days === 1 ? "tomorrow" : `in ${days} days`}.` : "Learn some words and quotes first. They come back here for a quick check, so you don’t forget them."}</p>
          <div class="pills"><a class="pill primary" href="#/">Pick a text</a></div>
        </section>
      </main>`;
  },

  // The end of a Due today review: a short summary, in the same style as the end of a lesson step.
  reviewDone(run) {
    const s = run.session;
    const wrongIds = Object.keys(s.missed).map((id) => id.replace(/^mt:/, ""));
    const missed = Screens.missedBox(wrongIds, s.items);
    const tile = (num, label, colour, tappable) =>
      tappable && missed.count
        ? `<button type="button" class="tile tile-tap" data-toggle-wrong aria-label="${num} to look at again: show the list"><div class="tile-num" style="color:${colour}">${num}</div><div class="tile-label">${label} <span class="tile-more">tap to see</span></div></button>`
        : `<div class="tile"><div class="tile-num"${colour ? ` style="color:${colour}"` : ""}>${num}</div><div class="tile-label">${label}</div></div>`;
    const total = s.right + s.wrong;
    const message = s.wrong
      ? `You got ${s.right} of ${total} right. The ones you missed come back tomorrow.`
      : `You got all ${plural(total, "item")} right. Brilliant.`;
    return `
      <div class="run done">
        <main class="done-main">
          <div class="done-head">
            <a href="#/" aria-label="GCA Revise home"><img src="img/crest.png" alt="School crest" class="done-crest"></a>
            <div>
              <h1>Review done!</h1>
              <p>${message}</p>
            </div>
          </div>
          <div class="done-grid"><div class="tiles">
            ${tile(s.points, "Points")}${tile(s.bestStreak, "Best streak")}${tile(s.right, "Right", "#17724B")}${tile(missed.count, "To look at again", "#B42A47", true)}
          </div></div>
          ${missed.count ? `<button type="button" class="wrong-toggle" data-toggle-wrong>See what to look at again (${missed.count})</button>${missed.html}` : ""}
          ${Rubies.newsBox()}
          <p class="points-line">Points this week: <b>${Points.weekly()}</b> · Lifetime: <b>${Points.lifetime()}</b></p>
          <div class="done-btns">
            <a class="done-main-btn" href="#/">Back to home</a>
          </div>
        </main>
      </div>`;
  },

  home() {
    const retired = Store.retiredIds();
    const isHome = typeof Look !== "undefined" && Look.isHome;
    const cards = Data.texts.map((t) => {
      const look = TEXT_LOOK[t.id];
      const words = Data.wordsFor(t.id);
      const learned = words.filter((w) => retired.has(w.id)).length;
      const badge = isHome && TEXT_ICONS[t.id] ? TEXT_ICONS[t.id] : esc(look.badge);
      const sets = isHome ? Data.setsFor(t.id) : [];
      const setsDone = sets.filter((x) => Screens.setStatus(x).complete).length;
      if (isHome && sets.length) {
        return `
        <a class="text-card" data-text="${esc(t.id)}" href="#/text/${t.id}" style="--accent:${look.colour}">
          <div class="badge">${badge}</div>
          <div class="tc-name">${esc(t.name)}</div>
          <div class="tc-tag">${typeof Years !== "undefined" && Years.isLocked(t.id) ? "Locked" : `${setsDone} / ${sets.length} sets`}</div>
          ${progressBar(setsDone, sets.length)}
        </a>`;
      }
      return `
        <a class="text-card" data-text="${esc(t.id)}" href="#/text/${t.id}" style="--accent:${look.colour}">
          <div class="badge">${badge}</div>
          <div class="tc-name">${esc(t.name)}</div>
          <div class="tc-tag">${isHome ? `${learned} / ${words.length} words` : "Quotes + vocab"}</div>
          ${progressBar(learned, words.length)}
          <div class="tc-learned">${learned} of ${plural(words.length, "word")} learned</div>
        </a>`;
    }).join("");

    if (typeof Classes !== "undefined") setTimeout(() => Classes.touch(), 0);
    const techItems = Data.techniqueItems();
    const techLearned = techItems.filter((w) => retired.has(w.id)).length;
    if (isHome) return Screens.newHome(cards, techItems, techLearned);
    return `
      <header class="home-head">
        <a class="home-link" href="#/" aria-label="GCA Revise home">
          <img class="crest" src="img/crest.png" alt="School crest">
          <div>
            <h1>GCA Revise</h1>
            <p class="sub">Pick a text and start revising.</p>
          </div>
        </a>
        <div class="head-actions">
          ${typeof Account !== "undefined" && Account.enabled && Account.client && !Account.user ? `<a class="pill primary" href="#/account">Sign in</a>` : ""}
          <a class="settings-btn" href="#/settings" aria-label="Settings">${gearIcon}</a>
        </div>
      </header>
      <main class="wrap">
        ${Avatar.welcomeCard()}
        ${Screens.dueCard()}
        ${Screens.pointsCard()}
        ${typeof Classes !== "undefined" ? Classes.homeCard() : ""}
        <h2 class="label">Your texts</h2>
        <div class="text-grid">${cards}</div>
        <h2 class="label">Across all texts</h2>
        <a class="tech-card" data-text="techniques" href="#/techniques">
          <div class="tech-icon">${isHome ? TEXT_ICONS.techniques : penIcon}</div>
          <div class="tech-name">Techniques</div>
          <div class="tech-tag">${isHome ? `${techLearned} / ${techItems.length} learned` : "simile, metaphor..."}</div>
          ${progressBar(techLearned, techItems.length)}
          <div class="tc-learned">${techLearned} of ${techItems.length} learned</div>
        </a>
        <h2 class="label">Your league</h2>
        ${Screens.leagueCard()}
      </main>`;
  },

  // The new home screen (?new=on): compact stats strip, then the cards (see Main.dc.html / DarkHome.dc.html).
  // No gems or quests yet: they do not exist in the app.
  newHome(cards, techItems, techLearned) {
    const flame = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="#F97316"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/></svg>`;
    const bolt = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="#F59E0B" stroke="#B45309" stroke-width="1.5" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>`;
    const streak = typeof Streak === "undefined" ? 0 : Streak.current();
    const mine = typeof Classes !== "undefined" && Classes.myLeague();
    const signin = typeof Account !== "undefined" && Account.enabled && Account.client && !Account.user
      ? `<div class="nh-signin-row"><a class="pill primary nh-signin" href="#/account">Sign in</a></div>` : "";
    const techSets = techItems.length;
    return `
      <div class="nh-welcome">${Store.retiredIds().size || Points.lifetime() ? "<h1>Welcome back</h1><p>Pick up where you left off.</p>" : "<h1>Welcome</h1><p>Pick a text and start revising.</p>"}</div>
      <header class="nh-strip" aria-label="Your stats">
        <span class="nh-stat nh-streak${typeof Streak !== "undefined" && Streak.doneToday() ? " is-on" : ""}" title="Days in a row">${flame}<b>${streak}</b><span class="nh-unit">${streak === 1 ? "day" : "days"}</span></span>
        <span class="nh-stat nh-points" title="Points this week">${bolt}<b>${Points.weekly()}</b><span class="nh-unit">${Points.weekly() === 1 ? "pt" : "pts"} this week</span></span>
        <a class="nh-league" href="#/leaderboard">${mine ? esc(Classes.leagueName(mine.league)) : "League"}</a>
      </header>
      <main class="wrap nh-main">
        ${signin}
        ${Avatar.welcomeCard()}
        ${Screens.dueCard()}
        ${typeof Classes !== "undefined" ? Classes.homeCard() : ""}
        <h2 class="label">Your texts</h2>
        <div class="text-grid">${cards}</div>
        <h2 class="label">Across all texts</h2>
        <a class="tech-card" data-text="techniques" href="#/techniques">
          <div class="tech-icon">${TEXT_ICONS.techniques}</div>
          <div class="tech-name">Techniques</div>
          <div class="tech-tag">${techLearned} / ${techSets} learned</div>
          ${progressBar(techLearned, techSets)}
        </a>
        <h2 class="label">Your league</h2>
        ${Screens.leagueCard()}
      </main>`;
  },

  // Settings: account, sound and progress, in one place (opened from the gear on the home screen).
  settings() {
    const signin = typeof Account !== "undefined" && Account.enabled && Account.client;
    const user = signin && Account.user;
    const msg = signin && Account.message ? `<p class="backup-msg" role="status">${esc(Account.message)}</p>` : "";
    let account = "";
    if (user) {
      account = `
        <section class="card backup-card">
          <h2>Account</h2>
          <p>Signed in as <strong>${esc(user.email || "")}</strong>. Your progress is saved to your account.</p>
          <div class="pills">
            <a class="pill" href="#/account">Change password</a>
            <button type="button" class="pill primary" data-signout>Sign out</button>
          </div>
          <p class="backup-note">On a shared computer, always sign out when you finish.</p>
          ${msg}
        </section>`;
    } else if (signin) {
      account = `
        <section class="card backup-card">
          <h2>Account</h2>
          <p>Sign in with your school email to save your progress, whichever computer you use.</p>
          <div class="pills"><a class="pill primary" href="#/account">Sign in</a></div>
          ${msg}
        </section>`;
    }
    const saved = user ? "Your progress is saved to your account." : "Your progress is saved only on this device.";
    if (typeof Classes !== "undefined") setTimeout(() => Classes.touch(), 0);
    const teacher = typeof Classes !== "undefined" && Classes.isTeacher() ? `
        <section class="card backup-card">
          <h2>Class results</h2>
          <p>See how much each student in your classes has done this week.</p>
          <div class="pills"><a class="pill primary" href="#/teacher">Open class results</a></div>
        </section>` : "";
    return `
      <header class="page-head" style="--accent:#222C69;--tint:#E3E7F6">
        <div class="wrap head-inner">
          <div class="head-top">
            <a class="back" href="#/" aria-label="Back to home">${backIcon}</a>
            <a class="brand-link" href="#/" aria-label="GCA Revise home">
              <img class="crest-small" src="img/crest.png" alt="School crest">
              <span class="head-brand">GCA Revise</span>
            </a>
          </div>
          <h1>Settings</h1>
          <p class="sub">Your account, sound and progress.</p>
        </div>
      </header>
      <main class="wrap">
        ${typeof Look !== "undefined" && Look.isHome ? `
        <section class="me-crest" aria-label="GCA Revise">
          <img class="me-crest-img" src="img/crest.png" alt="School crest">
          <div><div class="me-crest-name">GCA Revise</div><div class="me-crest-sub">Lifetime points: <b>${Points.lifetime()}</b></div></div>
        </section>` : ""}
        ${typeof Avatar !== "undefined" ? Avatar.meCard() : ""}
        ${account}
        ${teacher}
        <section class="card backup-card">
          <h2>Sound</h2>
          ${Sound.buttonHtml()}
          ${typeof Haptic !== "undefined" ? Haptic.buttonHtml() : ""}
        </section>
        ${typeof Look !== "undefined" && Look.isHome ? `
        <section class="card backup-card">
          <h2>Display</h2>
          <button type="button" class="switch-row" data-theme-toggle role="switch" aria-checked="${Look.dark}">
            <span>Dark mode</span><span class="switch" aria-hidden="true"><span></span></span>
            <span class="switch-word">${Look.dark ? "On" : "Off"}</span>
          </button>
          <button type="button" class="switch-row" data-motion-toggle role="switch" aria-checked="${Look.reduceMotion()}">
            <span>Reduce motion</span><span class="switch" aria-hidden="true"><span></span></span>
            <span class="switch-word">${Look.reduceMotion() ? "On" : "Off"}</span>
          </button>
        </section>` : ""}
        <section class="card backup-card">
          <h2>Your progress</h2>
          <p>${saved}</p>
          <div class="pills">
            <a class="pill" href="#/backup">Save or restore my progress</a>
            <button type="button" class="pill danger" data-reset>Reset my progress</button>
          </div>
        </section>
        ${typeof Install !== "undefined" ? Install.cardHtml() : ""}
        <section class="card backup-card">
          <h2>Privacy</h2>
          <p>What GCA Revise keeps about you, who can see it, and the rules for using the site.</p>
          <div class="pills"><a class="pill" href="#/privacy">Privacy statement</a></div>
        </section>
        <p class="credits-note">League badge pictures by Lorc and Delapouite, from game-icons.net (CC BY 3.0), recoloured.</p>
      </main>`;
  },

  // Header shared by "inside a text" and Techniques.
  // `back` is where the arrow goes: the set for a step of a set, otherwise all texts.
  pageHead(title, subtitle, colour, tint, back = "#/") {
    return `
      <header class="page-head" style="--accent:${colour};--tint:${tint}">
        <div class="wrap head-inner">
          <div class="head-top">
            <a class="back" href="${back}" aria-label="${back === "#/" ? "Back to all texts" : "Back to the set"}">${backIcon}</a>
            <a class="brand-link" href="#/" aria-label="GCA Revise home">
              <img class="crest-small" src="img/crest.png" alt="School crest">
              <span class="head-brand">GCA Revise</span>
            </a>
          </div>
          <h1>${esc(title)}</h1>
          <p class="sub">${esc(subtitle)}</p>
        </div>
      </header>`;
  },

  modeSwitch(mode) {
    const btn = (value, label) =>
      `<button type="button" class="mode-btn${mode === value ? " on" : ""}" data-mode="${value}" aria-pressed="${mode === value}">${label}</button>`;
    const help = mode === "learn"
      ? "Learn the set: asks only about what you haven’t learned yet."
      : "Revise everything: asks about all of them, even ones you know. Your progress isn’t affected.";
    return `<div class="mode-wrap"><div class="mode-switch">${btn("learn", "Learn the set")}${btn("free", "Revise everything")}</div><p class="mode-help">${help}</p></div>`;
  },

  // A card with a heading, a progress bar and a row of practice buttons.
  modeCard(title, learned, total, unit, buttons) {
    const links = buttons.map(([label, href], i) =>
      `<a class="pill${i === 0 ? " primary" : ""}" href="${href}">${esc(label)}</a>`).join("");
    return `
      <section class="card">
        <div class="card-top"><h2>${esc(title)}</h2><span class="count">${learned} of ${plural(total, unit)} learned</span></div>
        ${progressBar(learned, total)}
        <div class="pills">${links}</div>
      </section>`;
  },

  // The Quotes card: Know it (every quote) and Master it (the core quotes).
  quotesCard(id, knowLearned, knowTotal, retired) {
    const master = Data.masterProgress(id, retired);
    // The highlighted button is the first one with something left to learn.
    const pills = (buttons) => {
      const next = Math.max(0, buttons.findIndex(([, , finished]) => !finished));
      return buttons.map(([label, href, finished], i) =>
        `<a class="pill${i === next ? " primary" : ""}" href="${href}">${esc(label)}${finished ? " \u2713" : ""}</a>`).join("");
    };
    // The Master it bar counts finished games (a quote is mastered once it is done in all three).
    const block = (title, hint, done, total, unit, buttons, barDone = done, barTotal = total) => `
      <div class="level">
        <div class="card-top"><h3>${title}</h3><span class="count">${done} of ${plural(total, unit)} ${unit === "quote" && title === "Master it" ? "mastered" : "learned"}</span></div>
        <p class="level-hint">${hint}</p>
        ${progressBar(barDone, barTotal)}
        <div class="pills">${pills(buttons)}</div>
      </div>`;
    // The two drills do not cover the same quotes (some have no gap word), so each shows its own count.
    const drill = (game) => {
      const items = QuoteTools.items(Data.quotes, id, game);
      const done = items.filter((i) => retired.has(i.id)).length;
      return { text: `${done} of ${items.length}`, finished: items.length > 0 && done === items.length };
    };
    const gap = drill("gap"), who = drill("who");
    const whoName = id === "power-conflict" ? "Which poem?" : "Who said it?";
    const know = block("Know it", `Pick the answer. Learned so far: Fill the gap ${gap.text}, ${whoName} ${who.text}.`, knowLearned, knowTotal, "quote", [
      ["Fill the gap", `#/text/${id}/quotes-gap`, gap.finished],
      [whoName, `#/text/${id}/quotes-who`, who.finished],
    ]);
    const mastery = master.total
      ? block("Master it", `Your core quotes. Do all three games to master a quote. Games finished: ${master.stepsDone} of ${master.stepsTotal}.`, master.mastered, master.total, "quote", [
        ["Type the gap", `#/text/${id}/master-gap`, master.games.mgap.total > 0 && master.games.mgap.done === master.games.mgap.total],
        ["Finish the quote", `#/text/${id}/master-finish`, master.games.mfinish.total > 0 && master.games.mfinish.done === master.games.mfinish.total],
        ["Spot the technique", `#/text/${id}/master-tech`, master.games.mtech.total > 0 && master.games.mtech.done === master.games.mtech.total],
      ], master.stepsDone, master.stepsTotal)
      : "";
    return `<section class="card"><div class="card-top"><h2>Quotes</h2></div>${know}${mastery}</section>`;
  },

  // "Got wrong last time": vocab words and core quotes whose latest answer was wrong.
  revisitCard(id) {
    const missed = Store.missedIds();
    if (!missed.size) return "";
    const words = Data.wordsFor(id).filter((w) => missed.has(w.id));
    const seen = new Set();
    const quotes = [];
    for (const game of ["mgap", "mfinish", "mtech"]) {
      for (const item of Data.masterGame(id, game).items) {
        if (missed.has(item.id) && !seen.has(item.quote.id)) { seen.add(item.quote.id); quotes.push(item.quote.quote); }
      }
    }
    if (!words.length && !quotes.length) return "";
    const short = (q) => (q.length > 70 ? q.slice(0, 67) + "..." : q);
    const list = (title, entries) => entries.length
      ? `<p class="revisit-title">${title}</p><ul class="revisit-list">${entries.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>`
      : "";
    const button = words.length
      ? `<div class="pills"><a class="pill primary" href="#/text/${id}/vocab-revisit">Practise these words</a></div>`
      : "";
    return `
      <section class="card">
        <div class="card-top"><h2>Got wrong last time</h2><span class="count">${words.length + quotes.length} to revisit</span></div>
        <p class="level-hint">These come first the next time you practise.</p>
        ${list("Key vocab", words.map((w) => w.word))}
        ${list("Core quotes", quotes.map(short))}
        ${button}
      </section>`;
  },

  text(id) {
    const t = Data.text(id);
    if (!t) return Screens.notFound();
    if (typeof Look !== "undefined" && Look.isHome && typeof Worlds !== "undefined" && Worlds.has(id)) {
      return Worlds.render(id);
    }
    const look = TEXT_LOOK[id];
    const retired = Store.retiredIds();
    const words = Data.wordsFor(id);
    const quotes = Data.quoteItemsAll(id);
    const quotesLearned = quotes.filter((qi) => retired.has(qi.id)).length;
    const learned = words.filter((w) => retired.has(w.id)).length;
    return `
      ${Screens.pageHead(t.name, "What do you want to practise?", look.colour, look.tint)}
      <main class="wrap" style="--accent:${look.colour};--tint:${look.tint}">
        ${Screens.setsSection(id)}
        ${Data.setsFor(id).length ? `<h2 class="label">Practise everything</h2>` : ""}
        ${Screens.modeSwitch(Store.getMode())}
        ${Screens.modelCard(id)}
        <div class="card-grid">
          ${Screens.revisitCard(id)}
          ${Screens.quotesCard(id, quotesLearned, quotes.length, retired)}
          ${Screens.modeCard("Key vocab", learned, words.length, "word", [
            ["Type it", `#/text/${id}/vocab-type`],
            ["Choose it", `#/text/${id}/vocab-choose`],
            ["Match them", `#/text/${id}/vocab-match`],
          ])}
        </div>
      </main>`;
  },

  techniques() {
    const retired = Store.retiredIds();
    const cards = Data.techniqueSets().map((set) =>
      Screens.modeCard(set.name, set.items.filter((t) => retired.has(t.id)).length, set.items.length, "technique", [
        ["Type it", `#/techniques/${set.id}/type`],
        ["Choose it", `#/techniques/${set.id}/choose`],
        ["Match them", `#/techniques/${set.id}/match`],
      ])).join("");
    return `
      ${Screens.pageHead("Techniques", "Useful for every text.", NAVY, NAVY_TINT)}
      <main class="wrap" style="--accent:${NAVY};--tint:${NAVY_TINT}">
        ${Screens.modeSwitch(Store.getMode())}
        <div class="card-grid">${cards}</div>
      </main>`;
  },

  // Shown for practice modes that are not built yet.
  comingSoon(backHref, backLabel) {
    return `
      ${Screens.pageHead("Coming soon", "This practice style is being built.", NAVY, NAVY_TINT)}
      <main class="wrap" style="--accent:${NAVY};--tint:${NAVY_TINT}">
        <div class="card"><p>This part of GCA Revise isn't ready yet.</p>
        <div class="pills"><a class="pill primary" href="${esc(backHref)}">${esc(backLabel)}</a></div></div>
      </main>`;
  },

  notFound() {
    return Screens.comingSoon("#/", "Back to home");
  },
};
