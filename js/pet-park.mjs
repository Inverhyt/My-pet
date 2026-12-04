import { PetActor } from "./pet-motion.mjs?v=44";
import { button, byId, element, petTile } from "./pet-ui.mjs?v=44";

const stops = {
  stump: { name: "hopped on the stump", x: 27, y: 72, motion: "hop", emoji: "✨" },
  flowers: { name: "sniffed the flowers", x: 20, y: 52, motion: "sniff", emoji: "🌼" },
  stream: { name: "splashed in the stream", x: 82, y: 38, motion: "splash", emoji: "💦" },
};
const parkPositions = [
  [49, 71], [64, 64], [37, 64], [72, 83], [55, 84], [34, 84], [56, 50], [77, 63],
  [39, 52], [50, 58], [16, 86], [85, 72],
];

export function createPark({ service, state, away, notify }) {
  let active = false;
  let visits = [];
  let selected = null;
  let busy = false;
  let poll = null;
  let latest = 0;
  let observedAt = 0;
  const actors = new Map();
  const here = () => visits.find(visitor => visitor.id === service.userId);

  function set(data) {
    if (!active) return;
    visits = data.visitors;
    observedAt = data.now ?? Date.now();
    if (!visits.some(visitor => visitor.id === selected)) selected = null;
    renderScene();
    renderPanel();
  }

  function renderScene() {
    const layer = byId("parkActors");
    for (const [id, record] of actors) {
      const visitor = visits.find(pet => pet.id === id);
      if (visitor && visitor.name === record.name && visitor.species === record.species) continue;
      record.actor.remove();
      actors.delete(id);
    }
    for (const [index, visitor] of visits.entries()) {
      const stop = stops[visitor.spot];
      if (!actors.has(visitor.id)) {
        const [x, y] = stop ? [stop.x, stop.y] : parkPositions[index % parkPositions.length];
        const actor = new PetActor(layer, visitor, x, y, () => {
          selected = visitor.id;
          renderPanel();
        }, true);
        actors.set(visitor.id, { actor, name: visitor.name, species: visitor.species });
      }
      const record = actors.get(visitor.id);
      const reaction = visitor.reaction;
      if (reaction && record.reaction !== reaction.id && observedAt - reaction.at < 7000) {
        record.reaction = reaction.id;
        if (stops[reaction.action]) {
          const { x, y, name, motion, emoji } = stops[reaction.action];
          record.actor.walk(x, y, motion === "splash" ? "glide" : undefined).then(() => {
            if (record.actor.node.isConnected) record.actor.react(motion, emoji);
          });
          byId("parkHint").textContent = visitor.name + " " + name + ".";
        } else {
          const petting = reaction.action === "pet";
          record.actor.react(petting ? "happy" : "hop", petting ? "♥" : "✨");
          byId("parkHint").textContent = petting
            ? reaction.name + " sent " + visitor.name + " a little affection."
            : reaction.name + " played with " + visitor.name + ".";
        }
      }
    }
  }

  function renderPanel() {
    const visitor = here();
    const main = byId("parkPanel");
    const neighbors = byId("parkVisitors");
    const focus = document.activeElement?.dataset.parkFocus;
    byId("parkOnline").textContent = service.preview ? "Park preview" :
      visits.length + (visits.length === 1 ? " pet here" : " pets here");
    if (!visitor) {
      main.replaceChildren(element("h2", "", "Who’s coming along?"));
      const pets = element("div", "pet-tiles");
      for (const pet of state.pets) {
        const unavailable = !!away(pet.id);
        const pick = petTile(pet, pet.name, unavailable ? "Away" : "", () => run(() => service.visit(pet)));
        pick.dataset.parkFocus = "choose-" + pet.id;
        pick.disabled = unavailable || busy;
        pets.append(pick);
      }
      main.append(state.pets.length ? pets : element("p", "", "Adopt a pet at Home to visit the park."));
      if (!state.pets.length) main.append(button("Go home", () => { location.hash = "home"; }, "button secondary"));
      byId("parkHint").textContent = "Choose a pet to bring to the park.";
    } else {
      main.replaceChildren(element("h2", "", visitor.name + " is visiting"),
        element("p", "", "Tap the stump, flowers, stream, or another pet."));
      const leave = button("Head home", () => run(() => service.leave()), "button secondary");
      leave.dataset.parkFocus = "leave";
      leave.disabled = busy;
      main.append(leave);
    }
    for (const spot of document.querySelectorAll("[data-park-prop]")) spot.disabled = !visitor || busy;

    neighbors.replaceChildren(element("h2", "", "At the park"));
    if (visits.length) {
      const tiles = element("div", "pet-tiles");
      for (const pet of visits) {
        const tile = petTile(pet, pet.name, pet.id === service.userId ? "Yours" : "",
          () => { selected = pet.id; renderPanel(); }, pet.id === selected);
        tile.dataset.parkFocus = "visitor-" + pet.id;
        tiles.append(tile);
      }
      neighbors.append(tiles);
    } else neighbors.append(element("p", "", "The park is quiet right now."));
    const pet = visits.find(visitor => visitor.id === selected);
    if (pet && visitor) {
      const actions = element("div", "actions");
      for (const [label, act] of [["♥ Pet " + pet.name, "pet"], ["✨ Play together", "play"]]) {
        const choice = button(label, () => run(() => service.play(pet.id, act)), "action-button");
        choice.disabled = busy;
        choice.dataset.parkFocus = "action-" + act;
        actions.append(choice);
      }
      neighbors.append(actions);
    }
    if (focus) [...document.querySelectorAll("[data-park-focus]")].find(node => node.dataset.parkFocus === focus)?.focus();
  }

  async function run(call) {
    if (!active || busy) return;
    busy = true;
    latest++;
    const sequence = latest;
    try {
      const data = await call();
      if (active && latest === sequence) set(data);
      else if (!active) await service.leave();
    } catch (error) {
      if (active) notify(error.message);
    } finally {
      busy = false;
      if (active) renderPanel();
    }
  }

  async function refresh() {
    if (!active || busy || document.hidden) return;
    const current = latest;
    try {
      const data = await service.park();
      if (active && current === latest && !busy) set(data);
    } catch (error) {
      byId("parkHint").textContent = error.message;
    }
  }

  function open() {
    active = true;
    renderPanel();
    refresh();
    clearInterval(poll);
    poll = setInterval(refresh, 3200);
  }

  function close() {
    active = false;
    latest++;
    clearInterval(poll);
    if (here()) service.leave().catch(() => {});
    visits = [];
    selected = null;
    for (const record of actors.values()) record.actor.remove();
    actors.clear();
  }

  for (const spot of document.querySelectorAll("[data-park-prop]")) {
    spot.addEventListener("click", () => {
      const visitor = here();
      if (visitor) run(() => service.play(visitor.id, spot.dataset.parkProp));
    });
  }
  return { open, close, render: renderPanel, refresh };
}
