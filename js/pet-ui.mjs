import { art, paintPet } from "./pet-motion.mjs?v=44";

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

export function satchelArt() {
  const img = element("img");
  img.alt = "";
  img.src = art("satchel");
  return img;
}
