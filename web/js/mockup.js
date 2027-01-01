// The trial look, shown only with ?mockup=on (Look.detailed()), so the teacher can send a link and ask for advice.
// Nothing here runs for anyone else. The rule it tries: avatars and what they wear or hold are drawn simply;
// backgrounds, chests and question pictures are more detailed, flat and lit the same way.
// Colours and layout are in mockup.css. To remove the trial, delete these two files, img/mockup/ and the lines that name them.
const Mockup = {
  // A symbolic object appears on a quote only when the quote itself names it, so it never gives away more than the words.
  OBJECTS: [[/dagger/i, "daggers"], [/candle|taper/i, "candle"], [/\bcrown/i, "goldcrown"], [/raven/i, "raven"], [/\bring\b/i, "ring"],
    [/telephone/i, "phone"], [/photograph/i, "photo"], [/\bport\b|decanter/i, "decanter"], [/potion|phial/i, "vial"], [/\bcane\b/i, "cane"],
    [/\boak\b/i, "oak"], [/locket/i, "locket"], [/\bfire\b/i, "fire"], [/camera/i, "camera"], [/\bboat\b/i, "boat"]],

  // Stage directions have no speaker, so no character appears. Here the person being described does.
  ABOUT: { "aic-1-04": "mrBirling", "aic-1-05": "mrBirling", "aic-1-06": "mrsBirling", "aic-1-07": "mrsBirling", "aic-1-08": "sheila",
    "aic-1-09": "gerald", "aic-1-10": "eric", "aic-4-02": "inspector", "aic-4-03": "inspector", "aic-6-11": "inspector" },

  objectFor(words) {
    const found = this.OBJECTS.find(([pattern]) => pattern.test(words));
    return found ? found[1] : "";
  },

  decorate() {
    document.querySelectorAll(".run .q-card:not([data-mockup])").forEach((card) => {
      card.dataset.mockup = "1";
      const quote = card.querySelector(".q-quote");
      const name = quote && this.objectFor(quote.textContent);
      if (name) card.insertAdjacentHTML("afterbegin", `<img class="mk-obj" src="img/objects/${name}.webp" alt="">`);
    });
  },

  // The avatar holds a simple drawing; this is the detailed picture of the same thing.
  card(name) {
    const item = ObjectArt.items[name] || Avatar.INFO[name];
    return item && item.svg ? `<div class="mk-card"><svg viewBox="0 0 60 60" aria-hidden="true">${item.svg}</svg></div>` : "";
  },

  start() {
    // The scrolling text worlds (the silhouette ones). Other texts keep their usual pages.
    const worlds = WorldScenes.on.bind(WorldScenes);
    WorldScenes.on = (id) => worlds(id) || !!(WorldScenes.DEFS[id] && WorldScenes.DEFS[id].scroll);
    // The polished simple avatars.
    if (typeof AvatarPolish !== "undefined") AvatarPolish.on = () => true;

    if (typeof Mascots !== "undefined") {
      const speaker = Mascots.speakerOf.bind(Mascots);
      Mascots.speakerOf = (q) => speaker(q) || (q && this.ABOUT[q.id]) || "";
    }

    const panel = Avatar.panelHtml.bind(Avatar);
    Avatar.panelHtml = () => {
      const html = panel();
      return Avatar.tab === "Objects" && Avatar.trying.object ? this.card(Avatar.trying.object) + html : html;
    };
    const see = Avatar.see.bind(Avatar);
    Avatar.see = (look, name) => {
      see(look, name);
      const title = document.getElementById("av-dialog-title"), object = Avatar.clean(look).object;
      if (title && object) { Avatar.needArt(); title.insertAdjacentHTML("beforebegin", this.card(object)); }
    };

    new MutationObserver(() => this.decorate()).observe(document.getElementById("app"), { childList: true, subtree: true });
  },
};
if (Look.detailed()) Mockup.start();
