import { art, paintPet, petTints } from "./pet-motion.mjs?v=44";

export const byId = (id) => document.getElementById(id);

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function button(label, click, kind = "button") {
  const node = element("button", kind, label);
  node.type = "button";
  node.addEventListener("click", click);
  return node;
}

export function petTile(pet, label, detail, onClick, selected = false) {
  const tile = button("", onClick, "pet-tile" + (selected ? " selected" : ""));
  const img = element("img");
  img.alt = "";
  paintPet(img, pet);
  tile.append(img, element("span", "", label));
  if (detail) tile.append(element("small", "", detail));
  return tile;
}

export function dialog(title) {
  const body = byId("modalBody");
  const heading = element("h2", "", title);
  heading.id = "dialogTitle";
  const close = button("×", closeDialog, "dialog-close");
  close.setAttribute("aria-label", "Close");
  const top = element("div", "dialog-head");
  top.append(heading, close);
  body.replaceChildren(top);
  if (!byId("modal").open) byId("modal").showModal();
  return body;
}

export function closeDialog() { byId("modal").close(); }

export function chooseTint(container, current, apply) {
  const swatches = element("div", "looks-row");
  for (const [id, tint] of petTints) {
    const swatch = button("", () => {
      for (const sibling of swatches.children) sibling.setAttribute("aria-pressed", String(sibling === swatch));
      apply(id);
    }, "style-button swatch");
    swatch.setAttribute("aria-pressed", String(id === current));
    const color = element("i");
    color.style.setProperty("--swatch", tint.color);
    swatch.append(color, tint.name);
    swatches.append(swatch);
  }
  container.append(swatches);
}

export function startGrooming(pet, bath, finish) {
  const phases = bath
    ? [{ name: "Scrub with soap", icon: "🫧", count: 4 }, { name: "Rinse the bubbles", icon: "💧", count: 4 },
      { name: "Dry the coat", icon: "✧", count: 4 }]
    : [{ name: "Brush away the burrs", icon: "✦", count: 6 }];
  const total = phases.reduce((sum, phase) => sum + phase.count, 0);
  const hint = element("p");
  const meter = element("progress", "groom-meter");
  meter.value = 0;
  meter.max = total;
  meter.setAttribute("aria-label", bath ? "Bath progress" : "Brushing progress");
  const board = element("div", "grooming-board");
  const img = element("img");
  img.alt = pet.name;
  paintPet(img, pet);
  board.append(img);
  const body = dialog(bath ? "Bath time" : "Brush time");
  body.append(hint, meter, board);
  let phaseIndex = 0;
  let completed = false;
  const locations = [[43, 36], [62, 42], [43, 64], [56, 63], [48, 48], [65, 66]];

  function placeSpots() {
    const phase = phases[phaseIndex];
    hint.textContent = phase.name + ". Tap or swipe through each spot.";
    for (const [x, y] of locations.slice(0, phase.count)) {
      const spot = button(phase.icon, () => clear(spot), "groom-spot");
      spot.setAttribute("aria-label", phase.name);
      spot.style.setProperty("--x", x + "%");
      spot.style.setProperty("--y", y + "%");
      board.append(spot);
    }
  }

  function clear(spot) {
    if (completed || spot.disabled || !spot.isConnected) return;
    spot.disabled = true;
    spot.classList.add("gone");
    meter.value++;
    if (matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      img.animate([{ transform: "scale(1)" }, { transform: "scale(1.045,.96)" }, { transform: "scale(1)" }],
        { duration: 210 });
    }
    if (board.querySelector(".groom-spot:not(:disabled)")) return;
    board.querySelectorAll(".groom-spot").forEach(old => old.remove());
    phaseIndex++;
    if (phaseIndex < phases.length) {
      placeSpots();
      return;
    }
    completed = true;
    hint.textContent = bath ? "All clean and cozy." : "That coat is looking fluffy.";
    const footer = element("div", "dialog-footer");
    footer.append(button("Back to the field", closeDialog));
    body.append(footer);
    finish();
  }

  board.addEventListener("pointermove", event => {
    if (!event.buttons && !event.pressure) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".groom-spot");
    if (target && board.contains(target)) clear(target);
  });
  placeSpots();
}

export function satchelArt() {
  const img = element("img");
  img.alt = "";
  img.src = art("satchel");
  return img;
}
