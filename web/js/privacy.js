// Privacy statement and "I agree" screen (asked for by the school's DPO, 4 Dec 2026).
// Anyone signed in must agree once before using the site. The agreement and its date are saved
// on their own account record (Supabase "user metadata"), so it follows them to any computer.
// Change VERSION when the wording changes: everyone is then asked to agree again.
// Without signing in nothing leaves the device, so no agreement is needed.
const Privacy = {
  VERSION: "2026-12-23",

  // Does this signed-in person still need to agree to the current wording?
  needsAgreement(user) {
    if (!user) return false;
    const meta = user.user_metadata || {};
    return meta.terms_agreed !== this.VERSION;
  },

  mustAgree() {
    return typeof Account !== "undefined" && this.needsAgreement(Account.user);
  },

  async agree() {
    const msg = document.querySelector("[data-privacy-msg]");
    if (msg) msg.textContent = "Saving...";
    const { data, error } = await Account.client.auth.updateUser({
      data: { terms_agreed: this.VERSION, terms_agreed_at: new Date().toISOString() },
    });
    if (error) {
      if (msg) msg.textContent = "That did not save. Check your internet connection and try again.";
      return;
    }
    if (data && data.user) Account.user = data.user;
    location.hash = "#/";
    if (typeof route === "function") route();
  },

  head(title, sub, back) {
    return `
      <header class="page-head" style="--accent:#222C69;--tint:#E3E7F6">
        <div class="wrap head-inner">
          <div class="head-top">
            <a class="back" href="${back}" aria-label="Back">${typeof backIcon !== "undefined" ? backIcon : "Back"}</a>
            <span class="brand-link">
              <img class="crest-small" src="img/crest.png" alt="School crest">
              <span class="head-brand">GCA Revise</span>
            </span>
          </div>
          <h1>${title}</h1>
          <p class="sub">${sub}</p>
        </div>
      </header>`;
  },

  rules: [
    "I will not share my password with anyone.",
    "I will not share any personal information (mine or anyone else’s) through GCA Revise.",
    "I will sign out when I use a shared computer.",
    "I will follow the school’s rules for using computers and the internet.",
  ],

  // Shown after signing in, until the person agrees.
  agreeScreen() {
    return this.head("Before you start", "Please read this, then tick the box.", "#/privacy") + `
      <main class="wrap">
        <section class="card backup-card">
          <h2>Your information</h2>
          <ul class="privacy-list">
            <li>We keep only what the site needs: your <strong>school email</strong>, <strong>first name</strong>, <strong>class</strong> and your <strong>revision progress</strong> (what you have learned, your points and rubies, and the avatar you make).</li>
            <li>It is kept safe by <strong>Supabase</strong>, on servers in <strong>London, UK</strong>. Your password is scrambled so nobody can read it.</li>
            <li>Your information is <strong>never sold</strong>, never used for adverts, and <strong>never used for anything else</strong>.</li>
            <li>Your class (and your league group, if leagues are on) can see your first name, points this week and avatar. Your teacher can see your progress.</li>
          </ul>
          <div class="pills"><a class="pill" href="#/privacy">Read the full privacy statement</a></div>
        </section>
        <section class="card backup-card">
          <h2>The rules</h2>
          <ul class="privacy-list">${this.rules.map((r) => `<li>${r}</li>`).join("")}</ul>
          <form class="account-form" data-privacy-form>
            <label class="privacy-tick"><input type="checkbox" name="agree" required> I have read this and I agree to follow these rules and the terms of use.</label>
            <button type="submit" class="pill primary">I agree</button>
          </form>
          <p class="backup-msg" data-privacy-msg role="status"></p>
          <p class="backup-note">Do not want to agree? You can sign out and still use GCA Revise without an account. Your progress is then saved only on this device.</p>
          <div class="pills"><button type="button" class="pill" data-signout>Sign out instead</button></div>
        </section>
      </main>`;
  },

  // The full statement at "#/privacy" (linked from sign-in, Settings and the agree screen).
  sections: [
    ["The short version", `
      <p>GCA Revise keeps as little about you as it can. Without signing in, nothing leaves your device. If you sign in, your progress is saved to your account so it follows you from computer to computer. Greig City Academy is responsible for your information.</p>`],
    ["What we keep if you sign in", `
      <ul class="privacy-list">
        <li>your school email address (your username)</li>
        <li>your first name (not your surname) and your class, for example 11 En 2</li>
        <li>your password, but only as a scrambled code that nobody can turn back into the password, not even your teacher</li>
        <li>your progress: what you have learned, what you got right and wrong, your points, streak and league, which steps you have finished, how long you have spent revising, and when you last used the site</li>
        <li>your rubies, what you have bought with them, and the cartoon avatar you make in the dressing room (its skin tone, hair, clothes and so on). It does not have to look like you, and you do not have to make one</li>
        <li>whether you have agreed to this statement, and when</li>
        <li>a short security record of sign-ins (the time and the internet address used)</li>
      </ul>
      <p>Without signing in, your progress is saved only on the device you are using.</p>`],
    ["What we never do", `
      <ul class="privacy-list">
        <li>We never keep your surname, date of birth, home address, photos or location.</li>
        <li>We never sell your information or use it for adverts.</li>
        <li>We never use your information for anything except helping you revise.</li>
        <li>There are no adverts, no tracking cookies and no analytics on this site.</li>
      </ul>`],
    ["Who can see it", `
      <ul class="privacy-list">
        <li><strong>You</strong> can see your own progress.</li>
        <li><strong>Your class</strong> can see your first name, your points this week and your avatar on the class leaderboard.</li>
        <li><strong>Your league group</strong> (if leagues are switched on for your class) can see your first name, points this week and avatar. They may be in other classes at the school.</li>
        <li><strong>Your teacher</strong> can see your first name, school email, progress and avatar, for their own classes only.</li>
        <li><strong>Supabase</strong>, the company that stores the information, may only use it to run the site for the school.</li>
        <li>Nobody else.</li>
      </ul>`],
    ["Where it is kept and how it is kept safe", `
      <p>Your information is kept by <strong>Supabase</strong> on servers in <strong>London, UK</strong>. Supabase is independently certified to international security standards (ISO 27001 and SOC 2). Each person’s progress is locked so that only they and their teacher can read it. The connection to the site is encrypted.</p>
      <p>You can read Supabase’s own <a href="https://supabase.com/privacy" target="_blank" rel="noopener">privacy policy</a> and <a href="https://supabase.com/security" target="_blank" rel="noopener">security page</a>.</p>`],
    ["How long it is kept", `
      <p>Your account and everything saved with it are deleted when your GCSE English course ends or when you leave the school, whichever comes first.</p>`],
    ["Your rights", `
      <p>You, or your parent or carer, can ask the school to show you what is held about you, correct it, delete it or stop using it. Ask the school office to pass your request to the school’s Data Protection Officer.</p>
      <p>You can also clear your progress yourself in Settings (“Reset my progress”). If you are unhappy with how your information is used, tell the school first. You can also contact the Information Commissioner’s Office at <a href="https://ico.org.uk" target="_blank" rel="noopener">ico.org.uk</a>.</p>`],
    ["The rules for using GCA Revise", `
`], // filled from the rules list in screen()
    ["If something goes wrong", `
      <p>If the site stops working, you can still revise without signing in. If your information is ever lost or seen by someone who should not see it, the school will be told the same day and will decide who else must be told, including you.</p>
      <p>If anything on the site worries you or makes you feel unsafe, talk to any member of staff.</p>`],
  ],

  screen() {
    const back = this.mustAgree() ? "#/" : "#/settings";
    const body = this.sections.map(([title, html], i) => {
      const content = title.startsWith("The rules")
        ? `<ul class="privacy-list">${this.rules.map((r) => `<li>${r}</li>`).join("")}</ul>`
        : html;
      return `<section class="card backup-card" id="privacy-${i + 1}"><h2>${i + 1}. ${title}</h2>${content}</section>`;
    }).join("");
    const contents = this.sections.map(([title], i) =>
      `<li><button type="button" class="link-btn" data-privacy-jump="${i + 1}">${title}</button></li>`).join("");
    return this.head("Privacy statement", `How GCA Revise looks after your information. Last updated 23 December 2026.`, back) + `
      <main class="wrap">
        <section class="card backup-card">
          <h2>Contents</h2>
          <ol class="privacy-list">${contents}</ol>
        </section>
        ${body}
      </main>`;
  },
};

document.addEventListener("click", (event) => {
  const jump = event.target.closest("[data-privacy-jump]");
  if (!jump) return;
  const target = document.getElementById(`privacy-${jump.dataset.privacyJump}`);
  if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest("[data-privacy-form]");
  if (!form) return;
  event.preventDefault();
  if (!form.elements.agree.checked) return;
  Privacy.agree();
});
