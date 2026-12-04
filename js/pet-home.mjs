import { PetActor, art, paintPet } from "./pet-motion.mjs?v=44";
import { button, byId, chooseTint, closeDialog, dialog, element, petTile, startGrooming } from "./pet-ui.mjs?v=44";

const rosterRules = window.MyPetRoster;
const fields = window.MyPetWorld;
const backdropByField = {
  fox_hollow: "woods", root_cave: "woods", charm_nest: "woods",
  orange_pond: "pond", capy_spa: "pond", lily_pond: "pond",
  crystal_spring: "spring", pebble_yard: "spring",
  cat_garden: "garden", plank_fort: "garden", puppy_yard: "garden",
};
const tricks = {
  capybara: ["Float on cue", "splash", "💦"],
  duck: ["Paddle in a circle", "splash", "💦"],
  fox: ["Hop over the log", "hop", "🍂"],
  cat: ["Pounce on a leaf", "hop", "🍃"],
  rock: ["Do a little wobble", "happy", "✨"],
  dragon: ["Flutter those wings", "hop", "✨"],
  crow: ["Hop onto a perch", "hop", "🪶"],
  kiwi: ["Sniff out a grub", "sniff", "🌿"],
  rat: ["Climb a twig", "hop", "🪵"],
  dog: ["Leap after a leaf", "hop", "🍃"],
  sheep_valais: ["Hop over the stump", "hop", "🌼"],
};
const looks = [
  { id: "crown", name: "Flower crown", icon: "🌼", at: 8 },
  { id: "collar", name: "Bell collar", icon: "🔔", at: 12 },
  { id: "bow", name: "Bow", icon: "🎀", at: 16 },
  { id: "hat", name: "Little hat", icon: "🎩", at: 28 },
  { id: "witch", name: "Witch hat", icon: "🧙", at: 40 },
];
const props = [
  { key: "bed", x: 18, y: 62, label: "Nap", action: "nap" },
  { key: "food", x: 80, y: 74, label: "Feed", action: "feed" },
  { key: "water", x: 69, y: 85, label: "Drink", action: "drink" },
  { key: "stump", x: 40, y: 54, label: "Play", action: "play" },
];
const actions = {
  pet: { pose: "happy", emoji: "♥", message: "A little affection" },
  feed: { pose: "sniff", emoji: "🥕", message: "Snack time", dest: [78, 66] },
  drink: { pose: "sniff", emoji: "💧", message: "A sip of water", dest: [67, 80] },
  swim: { pose: "splash", emoji: "💦", message: "A little swim", dest: [79, 59] },
  nap: { pose: "nap", emoji: "💤", message: "A cozy nap", dest: [20, 59] },
  play: { pose: "hop", emoji: "✨", message: "A little play", dest: [42, 55] },
  treat: { pose: "sniff", emoji: "🍪", message: "A little treat" },
};

export function createHome({ state, save, away, remainingTime, notify, onAdopt }) {
  let actor;
  let drawnPet = null;
  let drawnAway = false;
  let careInProgress = false;
  let lastTouch = Date.now();
  let asleep = false;
  let napUntil = 0;
  let butterflyAt = Date.now() + 11_000;
  let idleUntil = Date.now() + 8000;
  const current = () => state.pets[state.activePet];
  const allowed = (pet) => pet && !away(pet.id);

  function celebrate(pet) {
    const birthday = rosterRules.birthdayStatus(pet);
    if (!birthday.bonus) return;
    rosterRules.markBirthdaySeen(pet, birthday.key);
    addHeart(pet, birthday.type === "year" ? "Happy birthday!" : "Happy mini birthday!", birthday.bonus);
    actor?.react("hop", "🎂");
  }

  function addHeart(pet, note, amount = 1) {
    pet.friendship += amount;
    rosterRules.maybeHeartMilestones(pet);
    for (const item of looks) {
      if (pet.friendship >= item.at && !pet.unlocked.includes(item.id)) {
        pet.unlocked.push(item.id);
        rosterRules.logLookUnlock(pet, item.id);
      }
    }
    save();
    if (current()?.id === pet.id) {
      renderPetPanel(pet);
      renderRoster();
    }
    notify(note + "  +" + amount + " ♥");
  }

  function wake() {
    lastTouch = Date.now();
    napUntil = 0;
    idleUntil = lastTouch + 9000;
    if (asleep) {
      asleep = false;
      actor?.idle();
    }
  }

  async function care(action) {
    const pet = current();
    const activeActor = actor;
    if (!allowed(pet) || !activeActor || careInProgress) return;
    const [trickName, trickPose, trickEmoji] = tricks[pet.species] || tricks.sheep_valais;
    wake();
    careInProgress = true;
    try {
      const response = actions[action] || {
        pose: trickPose, emoji: trickEmoji, message: "Practiced " + trickName.toLowerCase(),
        dest: trickPose === "splash" ? [68, 61] : [40, 55],
      };
      if (response.dest) {
        await activeActor.walk(...response.dest, response.pose === "splash" ? "glide" : undefined);
      }
      if (!activeActor.node.isConnected || !allowed(pet)) return;
      await activeActor.react(response.pose, response.emoji, action === "nap" ? 1100 : 650);
      if (!activeActor.node.isConnected || !allowed(pet)) return;
      if (action === "trick") {
        pet.trickPractice = Math.min(3, (pet.trickPractice || 0) + 1);
        if (pet.trickPractice === 3 &&
            rosterRules.logMilestone(pet, "habitat-trick", "Learned " + trickName.toLowerCase(), "✨")) {
          response.message = trickName + " learned!";
        }
      }
      if (action === "nap") {
        napUntil = Date.now() + 6500;
        asleep = true;
        activeActor.idle(true);
      }
      addHeart(pet, response.message);
    } finally {
      careInProgress = false;
    }
  }

  function groom(bath) {
    const pet = current();
    if (!allowed(pet)) return;
    wake();
    startGrooming(pet, bath, () => {
      if (!allowed(pet)) return;
      rosterRules.logMilestone(pet, bath ? "first_bath" : "first_brush",
        bath ? "First bath" : "First brush", bath ? "🛁" : "🪮");
      addHeart(pet, bath ? "Fresh and clean" : "Soft and fluffy");
      actor?.react("happy", "♥");
    });
  }

  function select(index) {
    state.activePet = index;
    save();
    render();
    celebrate(current());
  }

  function fieldFor(pet) {
    return fields.getField(pet ? fields.clampFieldId(pet.fieldTheme, pet) : "meadow");
  }

  function mountPet(pet, isAway) {
    actor?.remove();
    actor = null;
    asleep = false;
    wake();
    byId("homeProps").replaceChildren();
    butterflyAt = Date.now() + 11_000;
    if (!pet) return;
    for (const { key, x, y, label, action } of props) {
      const target = button("", () => care(action), "scene-prop");
      target.setAttribute("aria-label", label);
      target.style.setProperty("--x", x + "%");
      target.style.setProperty("--y", y + "%");
      target.disabled = isAway;
      const img = element("img");
      img.src = art(key);
      img.alt = "";
      target.append(img, element("span", null, label));
      byId("homeProps").append(target);
    }
    if (["capybara", "duck"].includes(pet.species)) {
      const swim = button("", () => care("swim"), "scene-prop water-prop");
      swim.disabled = isAway;
      swim.setAttribute("aria-label", "Swim in the pond");
      swim.style.setProperty("--x", "84%");
      swim.style.setProperty("--y", "55%");
      swim.append(element("b", "", "≈"), element("span", "", "Swim"));
      byId("homeProps").append(swim);
    }
    if (isAway) return;
    actor = new PetActor(byId("homeActor"), pet, 53, 71, () => care("pet"));
    actor.dress(pet, rosterRules.isBirthdayToday(pet));
  }

  function renderPetPanel(pet) {
    const panel = byId("petPanel");
    if (!pet) {
      panel.replaceChildren(element("h2", "", "Bring someone home"),
        element("p", "", "Your first adoption is free."),
        button("Choose a pet", adopt));
      return;
    }
    const line = element("div", "pet-profile");
    const image = element("img");
    image.alt = "";
    paintPet(image, pet);
    const identity = element("div");
    identity.append(element("h2", "", pet.name), element("p", "", MyPetSpecies.of(pet).name));
    line.append(image, identity);
    const friendship = element("div", "friendship", "♥ " + pet.friendship + " friendship");
    const buttons = element("div", "actions");
    const [trickName] = tricks[pet.species] || tricks.sheep_valais;
    const training = pet.trickPractice >= 3 ? "✨ Show trick" : "✨ Practice";
    const careButtons = [
      ["♥ Pet", () => care("pet")], ["🍪 Treat", () => care("treat")],
      ["🪮 Brush", () => groom(false)], ["🫧 Bath", () => groom(true)],
      [training, () => care("trick")], ["🌼 Looks", () => stylePet(pet)],
    ];
    for (const [label, perform] of careButtons) {
      const action = button(label, perform, "action-button");
      action.disabled = !allowed(pet);
      buttons.append(action);
    }
    buttons.append(button("📖 Journal", () => journal(pet), "action-button"));
    const photo = button("📷 Photo", () => takePhoto().catch(error => notify(error.message)), "action-button");
    photo.disabled = !allowed(pet);
    buttons.append(photo);
    panel.replaceChildren(line, friendship, buttons);
    if (allowed(pet)) panel.append(element("p", "slot-progress", trickName + " · " +
      (pet.trickPractice >= 3 ? "Learned" : (pet.trickPractice || 0) + "/3 practices")));
  }

  function renderRoster() {
    const panel = byId("rosterPanel");
    const roster = element("div", "pet-tiles");
    state.pets.forEach((pet, index) =>
      roster.append(petTile(pet, pet.name, away(pet.id) ? "Away" : "", () => select(index), index === state.activePet)));
    const title = element("h2", "", "Your pets");
    panel.replaceChildren(title, roster);
    const next = state.pets.length + 1;
    if (next <= rosterRules.MAX_SLOTS) {
      const have = rosterRules.totalHearts(state);
      const need = rosterRules.slotAt(next);
      panel.append(element("p", "slot-progress", have >= need
        ? "An adoption spot is open."
        : "Next adoption at " + need + " friendship hearts."));
    }
  }

  function render() {
    const pet = current();
    const trip = pet && away(pet.id);
    const field = fieldFor(pet);
    byId("homeTitle").textContent = pet ? field.name : "The pasture";
    byId("homeSubtitle").textContent = pet
      ? pet.name + "’s home" : "Choose a little friend to bring home.";
    const file = art(backdropByField[field.id] || "meadow");
    const backdrop = byId("homeBackdrop");
    if (backdrop.getAttribute("src") !== file) backdrop.src = file;
    byId("awayCard").hidden = !trip;
    byId("awayTitle").textContent = trip ? pet.name + " is away" : "";
    byId("homeHint").textContent = trip ? "Visit the Adventure House to check the trail board."
      : pet ? "Tap your pet or a spot in the field." : "Your pet will make this field their home.";
    if (pet?.id !== drawnPet || !!trip !== drawnAway) {
      drawnPet = pet?.id;
      drawnAway = !!trip;
      mountPet(pet, !!trip);
    }
    if (actor && pet) {
      paintPet(actor.img, pet);
      actor.dress(pet, rosterRules.isBirthdayToday(pet));
    }
    renderPetPanel(pet);
    renderRoster();
    tick();
  }

  function tick() {
    const pet = current();
    const trip = pet && away(pet.id);
    if (trip) byId("homeReturn").textContent = "Back in " + remainingTime(trip.returns_at);
    const world = fields.nowCycle();
    const weather = world.label + " · " + world.weatherLabel;
    if (byId("weather").textContent !== weather) {
      byId("weather").textContent = weather;
      byId("weatherEffects").className = "weather-effects " + world.weather;
    }
    const light = byId("homeLight");
    light.style.backgroundColor = "#" + world.tint.toString(16).padStart(6, "0");
    light.style.opacity = world.phase === "night" ? ".48" : String(world.tintAlpha);
    if (!actor || !allowed(pet) || careInProgress || byId("modal").open) return;
    const now = Date.now();
    if (world.phase === "night" && now - lastTouch > 11_000) {
      if (!asleep) {
        asleep = true;
        actor.idle(true);
      }
      return;
    }
    if (world.phase !== "night" && asleep && now >= napUntil) wake();
    if (!asleep && world.weather === "clear" && now >= butterflyAt) {
      butterflyAt = now + 28_000;
      const butterfly = button("🦋", async () => {
        if (!allowed(pet) || careInProgress || !actor) return;
        const friend = actor;
        careInProgress = true;
        butterfly.remove();
        wake();
        try {
          await friend.walk(29, 63);
          if (!friend.node.isConnected) return;
          await friend.react("sniff", "🦋");
          if (!allowed(pet) || !friend.node.isConnected) return;
          rosterRules.logMilestone(pet, "first_butterfly", "First butterfly", "🦋");
          addHeart(pet, "Made a butterfly friend");
        } finally { careInProgress = false; }
      }, "butterfly");
      butterfly.setAttribute("aria-label", "Follow the butterfly");
      byId("homeProps").append(butterfly);
      setTimeout(() => butterfly.remove(), 9000);
    }
    if (now >= idleUntil && !asleep && !actor.travel) {
      idleUntil = now + 12_000 + Math.random() * 10_000;
      const x = 36 + Math.random() * 24;
      const y = 65 + Math.random() * 11;
      actor.walk(x, y);
    }
  }

  function adopt() {
    const next = state.pets.length + 1;
    const body = dialog("Adopt a pet");
    if (next > rosterRules.MAX_SLOTS) {
      body.append(element("p", "", "All " + rosterRules.MAX_SLOTS + " places are filled."));
      return;
    }
    if (next > rosterRules.unlockedSlots(state)) {
      body.append(element("p", "", "The next pet slot opens at " + rosterRules.slotAt(next) + " friendship hearts."));
      return;
    }
    let species = "sheep_valais";
    let tint = "natural";
    const choices = element("div", "adopt-grid");
    const form = element("form");
    const label = element("label", "field-label", "Name");
    const input = element("input");
    input.maxLength = 24;
    input.autocomplete = "off";
    label.append(input);
    const pick = () => {
      input.placeholder = MyPetSpecies.defaultNameOf(species);
      for (const option of choices.children) {
        option.classList.toggle("selected", option.dataset.species === species);
        option.setAttribute("aria-pressed", String(option.dataset.species === species));
      }
    };
    for (const pet of Object.values(rosterRules.SPECIES)) {
      const tile = petTile({ species: pet.id }, pet.name, "", () => { species = pet.id; pick(); });
      tile.dataset.species = pet.id;
      choices.append(tile);
    }
    pick();
    const date = rosterRules.formatShort(rosterRules.pacificYmd(new Date()));
    body.append(element("p", "", "Adoption day · " + date), choices);
    form.append(label, element("h3", "", "Color"));
    chooseTint(form, tint, id => { tint = id; });
    const footer = element("div", "dialog-footer");
    const submit = button("Adopt", () => {});
    submit.type = "submit";
    footer.append(submit);
    form.append(footer);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const name = input.value.trim() || input.placeholder;
      const pet = rosterRules.makePet({ species, name });
      pet.tint = tint;
      state.pets.push(pet);
      select(state.pets.length - 1);
      closeDialog();
      notify("Welcome home, " + name + " ♥");
      actor?.react("hop", "♥");
      onAdopt?.();
    });
    body.append(form);
  }

  function stylePet(pet) {
    const body = dialog(pet.name + "’s looks");
    body.append(element("h3", "", "Color"));
    chooseTint(body, pet.tint || "natural", (id) => {
      pet.tint = id;
      if (actor) paintPet(actor.img, pet);
      save();
      renderPetPanel(pet);
    });
    body.append(element("h3", "", "Accessories"));
    const wardrobe = element("div", "looks-row");
    for (const item of looks) {
      const selected = item.id === "collar" ? pet.collar === item.id : pet.costume === item.id;
      const choice = button(item.icon + " " + item.name + (pet.friendship < item.at ? " · " + item.at + " ♥" : ""), () => {
        const key = item.id === "collar" ? "collar" : "costume";
        pet[key] = selected ? null : item.id;
        save();
        actor?.dress(pet, rosterRules.isBirthdayToday(pet));
        stylePet(pet);
      }, "style-button");
      choice.disabled = pet.friendship < item.at;
      choice.setAttribute("aria-pressed", String(selected));
      wardrobe.append(choice);
    }
    body.append(wardrobe);
    const footer = element("div", "dialog-footer");
    footer.append(button("Rehome", () => rehome(pet), "button secondary"));
    body.append(footer);
  }

  function rehome(pet) {
    const body = dialog("Rehome " + pet.name + "?");
    body.append(element("p", "", "Take a moment to say goodbye before they go to their new home."));
    const footer = element("div", "dialog-footer");
    footer.append(button("Stay here", closeDialog, "button secondary"), button("Say goodbye", () => {
      if (away(pet.id)) {
        notify("Wait for " + pet.name + " to get back from the trail.");
        return;
      }
      state.pets.splice(state.pets.indexOf(pet), 1);
      state.activePet = Math.min(state.activePet, Math.max(0, state.pets.length - 1));
      save();
      closeDialog();
      render();
      notify("Goodbye, " + pet.name + " ♥");
    }));
    body.append(footer);
  }

  function journal(pet) {
    const body = dialog(pet.name + "’s journal");
    body.append(element("p", "", "Birthday " + rosterRules.formatShort(pet.birthday)
      + " · " + rosterRules.daysTogether(pet) + " days together"));
    const list = element("ul", "journal-list");
    for (const note of pet.journal.milestones.slice().reverse()) {
      const row = element("li", "", (note.emoji || "♥") + " " + note.label + " ");
      row.append(element("time", "", rosterRules.formatShort(note.date)));
      list.append(row);
    }
    body.append(element("h3", "", "Milestones"), list, element("h3", "", "Photos"));
    const album = element("div", "album");
    for (const photo of pet.journal.photos.slice().reverse()) {
      if (typeof photo.src !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(photo.src)) continue;
      const image = element("img");
      image.src = photo.src;
      image.alt = "Pasture photo from " + photo.date;
      album.append(image);
    }
    body.append(album.children.length ? album : element("p", "", "Take a photo in the field to start the album."));
  }

  async function takePhoto() {
    const pet = current();
    const photoActor = actor;
    if (!allowed(pet) || !photoActor) return;
    const scene = byId("homeBackdrop");
    await Promise.all([scene.decode(), photoActor.img.decode()]);
    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(scene, 0, 0, 360, 240);
    for (const prop of byId("homeProps").querySelectorAll("button")) {
      const x = parseFloat(prop.style.getPropertyValue("--x")) * 3.6;
      const y = parseFloat(prop.style.getPropertyValue("--y")) * 2.4;
      const sprite = prop.querySelector("img");
      if (sprite?.complete && sprite.naturalWidth) {
        const height = 39 * sprite.naturalHeight / sprite.naturalWidth;
        ctx.drawImage(sprite, x - 19, y - height / 2, 39, height);
      }
    }
    const img = photoActor.img;
    const x = photoActor.x * 3.6;
    const y = photoActor.y * 2.4;
    const h = 62 * img.naturalHeight / img.naturalWidth;
    ctx.filter = img.style.filter || "none";
    ctx.translate(x, y);
    if (photoActor.node.style.getPropertyValue("--face") === "-1") ctx.scale(-1, 1);
    ctx.drawImage(img, -31, -h, 62, h);
    rosterRules.addPhoto(pet, canvas.toDataURL("image/jpeg", .78));
    save();
    notify("Photo saved to " + pet.name + "’s journal.");
  }

  byId("pasture").addEventListener("click", (event) => {
    if (event.target.closest("button") || careInProgress || !actor || !allowed(current())) return;
    wake();
    const box = byId("pasture").getBoundingClientRect();
    const x = Math.max(12, Math.min(89, (event.clientX - box.left) / box.width * 100));
    const y = Math.max(50, Math.min(90, (event.clientY - box.top) / box.height * 100));
    actor.walk(x, y);
  });
  byId("adoptPet").addEventListener("click", adopt);
  byId("headerHearts").addEventListener("click", adopt);

  return { render, tick, adopt, celebrate: () => { if (current() && allowed(current())) celebrate(current()); } };
}
