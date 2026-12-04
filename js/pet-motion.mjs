const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export function art(name) {
  return "assets/trails/" + name + ".webp";
}

const tints = {
  natural: { name: "Natural", color: "#ab805a", filter: "none" },
  honey: { name: "Honey", color: "#d6a35a", filter: "saturate(.9) sepia(.24) brightness(1.13)" },
  rose: { name: "Rose", color: "#cf8a8d", filter: "sepia(.30) hue-rotate(-28deg) saturate(.87) brightness(1.10)" },
  sage: { name: "Sage", color: "#9da977", filter: "sepia(.22) hue-rotate(37deg) saturate(.60) brightness(1.12)" },
  lilac: { name: "Lilac", color: "#aa99be", filter: "sepia(.18) hue-rotate(216deg) saturate(.57) brightness(1.13)" },
  dusk: { name: "Dusk", color: "#70677d", filter: "hue-rotate(208deg) saturate(.60) brightness(.84)" },
};
export const petTints = Object.entries(tints);

export function paintPet(img, pet) {
  img.src = art(MyPetSpecies.of(pet).id);
  const legacy = { cream: "honey", peach: "rose", blush: "rose", moss: "sage", lavender: "lilac", ink: "dusk" };
  const tint = pet.tint || legacy[pet.wool] || "natural";
  img.style.filter = tints[tint]?.filter || "none";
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
        wear.textContent = { bow: "🎀", hat: "🎩", witch: "🧙", party: "🎉" }[costume] || "";
      }
      this.body.append(wear);
    }
    if (pet.collar) {
      const collar = document.createElement("span");
      collar.className = "sprite-face";
      collar.textContent = "🔔";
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
    if (reducedMotion.matches || !this.node.isConnected) {
      this.position(x, y);
      return;
    }
    const walking = gait[style || defaultGait[this.species] || "steps"];
    this.motion = this.body.animate(walking, {
      duration: 165, iterations: Infinity, direction: "alternate", easing: "ease-in-out",
    });
    const going = this.node.animate([
      { left: this.x + "%", top: this.y + "%" },
      { left: x + "%", top: y + "%" },
    ], { duration, easing: "ease-in-out", fill: "forwards" });
    this.travel = going;
    await going.finished.catch(() => {});
    if (this.travel !== going) return;
    this.position(x, y);
    going.cancel();
    this.travel = null;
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
    active?.cancel();
    this.motion?.cancel();
    this.node.remove();
  }
}
