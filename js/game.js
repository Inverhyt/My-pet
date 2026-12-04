import { createPetService } from "./pet-service.mjs?v=44";
import { createHome } from "./pet-home.mjs?v=44";
import { createAdventureHouse } from "./adventure-house.mjs?v=44";
import { createPark } from "./pet-park.mjs?v=44";
import { byId } from "./pet-ui.mjs?v=44";

const pageIds = ["home", "adventures", "park"];
let messageTimeout;

function notify(message) {
  const notice = byId("notice");
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(messageTimeout);
  messageTimeout = setTimeout(() => { notice.hidden = true; }, 4500);
}

function requestedPage() {
  const place = location.hash.slice(1);
  return pageIds.includes(place) ? place : "home";
}

async function boot() {
  const response = await fetch("data/adventures.json?v=44");
  if (!response.ok) throw new Error("The trail map couldn’t be loaded. Refresh to try again.");
  const catalog = await response.json();
  const service = await createPetService(catalog, error => notify(error.message));
  const state = MyPetRoster.migrateState(await service.roster() || {});
  let status = null;
  let serverOffset = 0;
  let tripVersion = 0;
  let refreshTimer;
  let place;
  let refreshing;

  function now() { return Date.now() + serverOffset; }

  function timeLeft(timestamp) {
    const seconds = Math.max(0, Math.ceil((timestamp - now()) / 1000));
    if (seconds < 60) return seconds + " sec";
    const minutes = Math.ceil(seconds / 60);
    const hours = Math.floor(minutes / 60);
    return (hours ? hours + " hr" : "") + (hours && minutes % 60 ? " " : "")
      + (minutes % 60 ? minutes % 60 + " min" : "");
  }

  function away(petId) {
    return status?.trips.find(trip => trip.pet_id === petId && trip.returns_at > now());
  }

  function save() {
    state.pet = state.pets[state.activePet] || null;
    byId("totalHearts").textContent = MyPetRoster.totalHearts(state);
    try {
      service.saveRoster({
        version: 12, activePet: state.activePet, pet: state.pet, pets: state.pets,
        coins: state.coins || 0, rainbowPaid: state.rainbowPaid || [],
      });
    } catch (error) {
      notify("This device couldn’t save your progress. Free some browser storage and try again.");
    }
  }

  const home = createHome({
    state, save, away, remainingTime: timeLeft, notify,
    onAdopt() { if (place === "adventures") house.render(); },
  });
  const house = createAdventureHouse({
    catalog, service, state, status: () => status, now, timeLeft, notify, refresh,
    update: updateStatus, save, adopt: home.adopt,
  });
  const park = createPark({ service, state, away, notify });

  function updateStatus(data) {
    tripVersion++;
    const previous = JSON.stringify(status?.trips || []);
    const changed = previous !== JSON.stringify(data.trips);
    const allowanceChanged = status?.remaining !== data.remaining || status?.balance !== data.balance;
    status = data;
    serverOffset = data.now - Date.now();
    if (changed && place === "home") home.render();
    if ((changed || allowanceChanged) && place === "adventures") house.render();
    if (changed && place === "park") park.render();
    armRefresh();
  }

  function armRefresh() {
    clearTimeout(refreshTimer);
    const upcoming = [
      status?.reset_at || Infinity,
      ...(status?.trips || []).filter(trip => trip.coins === undefined).map(trip => trip.returns_at),
    ];
    const next = Math.min(...upcoming);
    refreshTimer = setTimeout(() => refresh(false), Math.min(24_000, Math.max(1000, next - now() + 250)));
  }

  async function refresh(showError = true) {
    if (refreshing) return refreshing;
    const previousVersion = tripVersion;
    refreshing = (async () => {
      try {
        const result = await service.status();
        if (tripVersion === previousVersion) updateStatus(result);
      } catch (error) {
        if (showError) notify(error.message);
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => refresh(false), 7000);
      }
    })();
    try { await refreshing; }
    finally { refreshing = null; }
  }

  function navigate() {
    const next = requestedPage();
    if (place === next) return;
    if (place === "park") park.close();
    if (byId("modal").open) byId("modal").close();
    place = next;
    for (const page of pageIds) byId("page-" + page).hidden = page !== place;
    for (const link of document.querySelectorAll("[data-place]")) {
      if (link.dataset.place === place) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (place === "home") {
      home.render();
      home.celebrate();
    } else if (place === "adventures") {
      house.render();
      refresh(false);
    } else {
      park.open();
    }
    window.scrollTo(0, 0);
  }

  byId("totalHearts").textContent = MyPetRoster.totalHearts(state);
  // Migrate existing local pets to stable IDs before tying trips to them.
  if (state.pets.length) save();
  await refresh(false);
  byId("bootMessage").hidden = true;
  navigate();
  window.addEventListener("hashchange", navigate);
  window.addEventListener("pagehide", () => { service.flush().catch(() => {}); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    refresh(false);
    if (place === "park") park.refresh();
  });
  setInterval(() => {
    if (document.hidden) return;
    if (place === "home") home.tick();
    if (place === "adventures") house.tick();
  }, 1000);
}

boot().catch(error => {
  const message = byId("bootMessage");
  message.classList.add("boot-error");
  message.textContent = error.message || "My Pet is taking a little longer. Refresh to try again.";
});
