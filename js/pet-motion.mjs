const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export function art(name) {
  return name === "sheep_valais" ? Valais.path("portrait.png") : "assets/trails/" + name + ".webp";
}

const tints = {
  natural: { name: "Natural", color: "#ab805a", filter: "none" },
  honey: { name: "Honey", color: "#d6a35a", filter: "saturate(.9) sepia(.24) brightness(1.13)" },
  rose: { name: "Rose", color: "#cf8a8d", filter: "sepia(.30) hue-rotate(-28deg) saturate(.87) brightness(1.10)" },
  sage: { name: "Sage", color: "#9da977", filter: "sepia(.22) hue-rotate(37deg) saturate(.60) brightness(1.12)" },
  lilac: { name: "Lilac", color: "#aa99be", filter: "sepia(.18) hue-rotate(216deg) saturate(.57) brightness(1.13)" },
  dusk: { name: "Dusk", color: "#70677d", filter: "hue-rotate(208deg) saturate(.60) brightness(.84)" },
};

const portraitSources = new Map();
function loadPortrait(path) {
  if (!portraitSources.has(path)) {
    const image = new Image();
    image.src = path;
    portraitSources.set(path, image.decode().then(() => image).catch(error => {
      portraitSources.delete(path);
      throw error;
    }));
  }
  return portraitSources.get(path);
}

export function paintPet(img, pet) {
  const species = MyPetSpecies.of(pet);
  const path = art(species.id);
  img.src = path;
  img.style.filter = tints[pet.tint]?.filter || "none";
  if (!species.colorSlots.some(slot => pet.dye?.[slot.key]?.custom ||
      (pet[slot.key] && pet[slot.key] !== species.defaults[slot.key]))) return;
  Promise.all([loadPortrait(path), loadPortrait(species.id === "sheep_valais" ? Valais.path("portrait-mask.png") : "assets/dye/" + species.id + "-portrait.png")])
    .then(([portrait, mask]) => {
      img.src = MyPetColor.recolorPetImage(portrait, pet, species.id, mask).toDataURL();
      img.style.filter = "none";
    }).catch(() => { /* Keep the original portrait if an image cannot load. */ });
}

const poses = {
  hop: [{ transform: "scale(1.1,.88)" }, { transform: "translateY(-30%) scale(.93,1.05)" },
    { transform: "translateY(0) scale(1.08,.93)" }, { transform: "none" }],
  sniff: [{ transform: "none" }, { transform: "translateY(8%) rotate(8deg)" },
    { transform: "translateY(7%) rotate(3deg)" }, { transform: "none" }],
  splash: [{ transform: "none" }, { transform: "translateY(10%) scale(1.13,.82)" },
    { transform: "translateY(-12%) rotate(-7deg)" }, { transform: "none" }],
  happy: [{ transform: "none" }, { transform: "rotate(-8deg) scale(.97,1.04)" },
    { transform: "rotate(5deg) scale(1.04,.97)" }, { transform: "none" }],
  nap: [{ transform: "none" }, { transform: "translateY(8%) rotate(9deg) scale(1.04,.85)" },
    { transform: "translateY(8%) rotate(9deg) scale(1.04,.85)" }, { transform: "none" }],
};

const gait = {
  steps: [
    { transform: "translateY(0) scale(1.035,.97) rotate(-2deg)" },
    { transform: "translateY(-8%) scale(.985,1.02) rotate(3deg)" },
  ],
  glide: [
    { transform: "translateY(0) rotate(1deg)" },
    { transform: "translateY(3%) rotate(-2deg)" },
  ],
  waddle: [
    { transform: "translateY(0) rotate(-6deg)" },
    { transform: "translateY(-6%) rotate(5deg)" },
  ],
  flutter: [
    { transform: "translateY(-6%) scale(1,.98)" },
    { transform: "translateY(-17%) scale(.97,1.035)" },
  ],
  wobble: [
    { transform: "rotate(-12deg) scale(1.07,.91)" },
    { transform: "rotate(10deg) scale(.96,1.04)" },
  ],
};
const defaultGait = { capybara: "waddle", duck: "waddle", kiwi: "waddle", dragon: "flutter", rock: "wobble" };

export class PetActor {
  constructor(layer, pet, x, y, click, park = false) {
    this.x = x;
    this.y = y;
    this.species = pet.species;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pet-sprite" + (park ? " park-sprite" : "");
    button.setAttribute("aria-label", park ? "Visit " + pet.name : "Pet " + pet.name);
    button.addEventListener("click", click);
    const shadow = document.createElement("span");
    shadow.className = "pet-shadow";
    this.body = document.createElement("span");
    this.body.className = "sprite-body";
    this.img = document.createElement("img");
    this.img.className = "sprite-art";
    this.img.alt = "";
    this.img.draggable = false;
    paintPet(this.img, pet);
    if (pet.species === "sheep_valais") {
      this.dir = 3;
      Valais.ready.then(() => {
        if (!this.node.isConnected) return;
        this.sheet = Valais.sheet(pet);
        const canvas = document.createElement("canvas");
        canvas.className = "sprite-art";
        canvas.style.transform = "none";
        canvas.width = canvas.height = 64;
        this.img.replaceWith(canvas);
        this.img = canvas;
        this.drawValais();
      });
    }
    this.body.append(this.img);
    this.node = button;
    this.node.append(shadow, this.body);
    this.position(x, y);
    if (park) {
      const name = document.createElement("span");
      name.className = "sprite-label";
      name.textContent = pet.name;
      button.append(name);
    }
    layer.append(button);
    this.idle();
  }

  drawValais() {
    cancelAnimationFrame(this.frameRequest);
    if (!this.sheet || !this.node.isConnected) return;
    const walking = !!this.travel;
    const tick = Math.floor((performance.now() - (this.stepStart || 0)) * Valais.fps / 1000);
    const pose = walking ? "walk" : "idle";
    Valais.draw(this.img.getContext("2d"), this.sheet, pose, this.dir, tick, 64);
    const [col, row] = Valais.cell(pose, this.dir, tick);
    for (const [selector, kind] of [[".sprite-wear", "head"], [".sprite-face", "neck"]]) {
      const item = this.body.querySelector(selector);
      if (!item) continue;
      const point = Valais.anchor(row * 16 + col, kind);
      item.style.left = (50 + point.x / 128 * 100) + "%";
      item.style.top = (100 + point.y / 128 * 100) + "%";
      item.style.transform = "translate(-50%, -90%)";
    }
    if (walking) this.frameRequest = requestAnimationFrame(() => this.drawValais());
  }

  position(x, y) {
    this.x = x; this.y = y;
    this.node.style.setProperty("--x", x + "%");
    this.node.style.setProperty("--y", y + "%");
    this.node.style.zIndex = String(Math.round(y));
  }

  dress(pet, birthday) {
    this.body.querySelector(".sprite-wear")?.remove();
    this.body.querySelector(".sprite-face")?.remove();
    const costume = pet.costume || (birthday ? "party" : null);
    if (costume) {
      const wear = document.createElement("span");
      wear.className = "sprite-wear";
      if (costume === "crown") {
        const crown = document.createElement("img");
        crown.src = art("crown");
        crown.alt = "";
        wear.append(crown);
      } else {
        const file = { bow: "costume_bow", hat: "costume_hat", witch: "costume_witch", party: "party_hat" }[costume];
        if (file) {
          const item = new Image();
          item.alt = "";
          item.src = "assets/" + file + ".png";
          wear.append(item);
        }
      }
      this.body.append(wear);
    }
    if (pet.collar) {
      const collar = document.createElement("span");
      collar.className = "sprite-face";
      const bell = new Image();
      bell.src = "assets/costume_collar.png";
      bell.alt = "";
      bell.width = 20;
      collar.append(bell);
      this.body.append(collar);
    }
  }

  idle(asleep = false) {
    this.motion?.cancel();
    if (reducedMotion.matches || !this.node.isConnected) return;
    this.motion = this.body.animate(asleep
      ? [{ transform: "scale(1.03,.87) rotate(8deg)" }, { transform: "scale(1.06,.90) rotate(8deg)" }]
      : [{ transform: "scale(1,1)" }, { transform: "scale(1.022,.981)" }],
    { duration: asleep ? 1250 : 1450, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
  }

  async walk(x, y, style) {
    if (this.travel) {
      const layer = this.node.parentElement;
      const currentX = this.node.offsetLeft / layer.clientWidth * 100;
      const currentY = this.node.offsetTop / layer.clientHeight * 100;
      this.travel.cancel();
      this.travel = null;
      if (Number.isFinite(currentX + currentY)) this.position(currentX, currentY);
    }
    this.motion?.cancel();
    if (x !== this.x) this.node.style.setProperty("--face", x >= this.x ? "1" : "-1");
    const duration = Math.min(1170, Math.max(360, Math.hypot(x - this.x, (y - this.y) * .9) * 20));
    if (this.node.isConnected && this.species === "sheep_valais" && (x !== this.x || y !== this.y)) {
      const layer = this.node.parentElement;
      this.dir = Valais.direction((x - this.x) * layer.clientWidth, (y - this.y) * layer.clientHeight);
    }
    if (reducedMotion.matches || !this.node.isConnected) {
      this.position(x, y);
      if (this.sheet) this.drawValais();
      return;
    }
    const walking = gait[style || defaultGait[this.species] || "steps"];
    if (this.species !== "sheep_valais") this.motion = this.body.animate(walking, {
      duration: 165, iterations: Infinity, direction: "alternate", easing: "ease-in-out",
    });
    const going = this.node.animate([
      { left: this.x + "%", top: this.y + "%" },
      { left: x + "%", top: y + "%" },
    ], { duration, easing: "ease-in-out", fill: "forwards" });
    this.travel = going;
    this.stepStart = performance.now();
    if (this.sheet) this.drawValais();
    await going.finished.catch(() => {});
    if (this.travel !== going) return;
    this.position(x, y);
    going.cancel();
    this.travel = null;
    if (this.sheet) this.drawValais();
    this.idle();
  }

  async react(kind = "happy", emoji = "", duration = 650) {
    this.motion?.cancel();
    if (emoji && this.node.isConnected) {
      const icon = document.createElement("span");
      icon.className = "scene-emote";
      icon.textContent = emoji;
      this.node.append(icon);
      setTimeout(() => icon.remove(), 1200);
    }
    if (reducedMotion.matches || !this.node.isConnected) return;
    const animation = this.body.animate(poses[kind] || poses.happy, { duration, easing: "ease-in-out" });
    this.motion = animation;
    await animation.finished.catch(() => {});
    if (this.motion === animation) this.idle();
  }

  remove() {
    const active = this.travel;
    this.travel = null;
    cancelAnimationFrame(this.frameRequest);
    active?.cancel();
    this.motion?.cancel();
    this.node.remove();
  }
}
