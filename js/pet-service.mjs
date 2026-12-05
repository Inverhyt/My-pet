import { DAILY_HOURS, HOUR_MS, dayKey, rollTrip } from "./adventure-rules.mjs?v=46";

const params = new URLSearchParams(location.search);
const previewPlayer = (params.get("preview_player") || "").slice(0, 48);
const legacyKey = "mypet-static-v1";
const suffix = previewPlayer ? "." + previewPlayer : "";

export function createPetService(catalog) {
  const userId = "preview-" + (previewPlayer || "local");
  const rosterKey = legacyKey + suffix;
  const tripsKey = "mypet-trail-trips-v1" + suffix;
  const parkKey = "mypet-trail-park-v1";
  const week = 7 * 24 * HOUR_MS;

  function get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }

  function set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function saved() { return get(tripsKey, { trips: [], balance: 0 }); }

  function adventureStatus(data, now) {
    const day = dayKey(now);
    const spent = data.trips.filter(trip => trip.day === day).reduce((sum, trip) => sum + trip.hours, 0);
    let reset = Math.floor(now / HOUR_MS) * HOUR_MS + HOUR_MS;
    while (dayKey(reset) === day) reset += HOUR_MS;
    const outstanding = data.trips.filter(trip => !trip.claimed_at).sort((a, b) => b.departed_at - a.departed_at);
    const recent = data.trips.filter(trip => trip.claimed_at).sort((a, b) => b.claimed_at - a.claimed_at).slice(0, 5);
    return {
      now, reset_at: reset, remaining: Math.max(0, DAILY_HOURS - spent),
      balance: data.balance,
      trips: [...outstanding, ...recent].map(trip => {
        if (trip.returns_at <= now) return trip;
        const { coins, title, story, event_id, ...away } = trip;
        return away;
      }),
    };
  }

  function transaction(key, change) {
    return navigator.locks ? navigator.locks.request(key, change) : Promise.resolve().then(change);
  }

  function visitors() {
    const now = Date.now();
    return get(parkKey, []).filter(visitor => visitor.expires > now);
  }

  function parkList(list = visitors()) {
    const guest = { id: "preview-guest", name: "Clover", species: "sheep_valais" };
    const others = list.some(visitor => visitor.id !== userId);
    return { visitors: others ? list : [...list, guest] };
  }

  return {
    preview: true, userId, guildId: "preview",
    roster: async () => get(rosterKey, null),
    recordTrip(petId, trip) {
      const roster = get(rosterKey, null);
      if (!roster || !trip.event_id) return;
      const pet = roster.pets?.find(entry => entry.id === petId) || (roster.pet?.id === petId && roster.pet);
      if (!pet || !MyPetRoster.logMilestone(pet, "adventure-" + trip.event_id, trip.title, "✧")) return;
      if (roster.pet?.id === petId) roster.pet = pet;
      set(rosterKey, roster);
    },
    flush: async () => {},
    status: async () => adventureStatus(saved(), Date.now()),
    depart: (id, pet, answers) => transaction(tripsKey, () => {
      const data = saved();
      const now = Date.now();
      const previous = adventureStatus(data, now);
      const retry = previous.trips.find(trip => trip.id === id);
      if (retry) return { trip: retry, status: previous };
      if (data.trips.some(trip => trip.pet_id === pet.id && trip.returns_at > now)) {
        throw new Error(pet.name + " is already away.");
      }
      const result = rollTrip(catalog, pet, answers, previous.remaining);
      const trip = {
        id, pet_id: pet.id, pet_name: pet.name, species: pet.species, guild_id: "preview",
        day: dayKey(now), departed_at: now, returns_at: now + result.hours * HOUR_MS,
        claimed_at: null, ...result,
      };
      data.trips = data.trips.filter(old => !old.claimed_at || old.claimed_at > now - week);
      data.trips.push(trip);
      set(tripsKey, data);
      const status = adventureStatus(data, now);
      return { trip: status.trips.find(item => item.id === id), status };
    }),
    claim: (id) => transaction(tripsKey, () => {
      const data = saved();
      const now = Date.now();
      const trip = data.trips.find(item => item.id === id);
      if (!trip) throw new Error("That satchel couldn’t be found.");
      if (trip.returns_at > now) throw new Error("Your traveler is still on the trail.");
      if (!trip.claimed_at) {
        trip.claimed_at = now;
        data.balance += trip.coins;
        set(tripsKey, data);
      }
      return { trip, status: adventureStatus(data, now) };
    }),
    park: () => transaction(parkKey, () => {
      const list = visitors();
      const here = list.find(visitor => visitor.id === userId);
      if (here) {
        here.expires = Date.now() + 18_000;
        set(parkKey, list);
      }
      return parkList(list);
    }),
    visit: (pet) => transaction(parkKey, () => {
      if (saved().trips.some(trip => trip.pet_id === pet.id && trip.returns_at > Date.now())) {
        throw new Error(pet.name + " is still away.");
      }
      const list = visitors().filter(visitor => visitor.id !== userId);
      list.push({ id: userId, name: pet.name, species: pet.species, wool: pet.wool, face: pet.face, eyes: pet.eyes, dye: pet.dye, expires: Date.now() + 18_000 });
      set(parkKey, list);
      return parkList(list);
    }),
    leave: () => transaction(parkKey, () => {
      const list = visitors().filter(visitor => visitor.id !== userId);
      set(parkKey, list);
      return parkList(list);
    }),
    play: (id, action) => transaction(parkKey, () => {
      const list = visitors();
      const actor = list.find(visitor => visitor.id === userId);
      if (!actor) throw new Error("Bring a pet to the park first.");
      const spot = ["stump", "flowers", "stream"].includes(action);
      const target = spot ? actor : list.find(visitor => visitor.id === id);
      if (spot) actor.spot = action;
      const reaction = { id: crypto.randomUUID(), action, name: actor.name, at: Date.now() };
      if (target) {
        target.reaction = reaction;
        set(parkKey, list);
      }
      const result = parkList(list);
      if (id === "preview-guest") result.visitors.find(visitor => visitor.id === id).reaction = reaction;
      else if (!target) throw new Error("That pet has gone home.");
      return result;
    }),
  };
}
