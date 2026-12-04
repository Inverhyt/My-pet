import { DAILY_HOURS } from "./adventure-rules.mjs?v=44";
import { button, byId, dialog, element, petTile, satchelArt } from "./pet-ui.mjs?v=44";

export function createAdventureHouse({ catalog, service, state, status, now, timeLeft, update, refresh, save, notify, adopt }) {
  let form = null;
  let sent = null;
  let submitting = false;
  const desk = byId("adventureDesk");

  function heading(title, text) {
    desk.replaceChildren(element("p", "keeper-name", "Juniper"), element("h2", "", title));
    if (text) desk.append(element("p", "", text));
  }

  function renderDesk() {
    if (sent) {
      heading("Off down the trail", sent.pet_name + " will be back in " + timeLeft(sent.returns_at) + ".");
      desk.append(button("Plan another trip", () => { sent = null; renderDesk(); }));
      return;
    }
    if (form) {
      if (form.answers.length === catalog.questions.length) {
        heading(submitting ? "Checking the trail map…" : "Ready to send " + form.pet.name + "?");
        if (!submitting) {
          const controls = element("div", "counter-actions");
          controls.append(button("Try again", depart), button("Back to Juniper", cancel, "button secondary"));
          desk.append(controls);
        }
        return;
      }
      const question = catalog.questions[form.answers.length];
      heading(question.prompt);
      const step = element("div", "step-label", "Question " + (form.answers.length + 1) + " of " + catalog.questions.length);
      const meter = element("span", "step-meter");
      meter.setAttribute("aria-hidden", "true");
      for (let index = 0; index < catalog.questions.length; index++) {
        meter.append(element("i", index <= form.answers.length ? "done" : ""));
      }
      step.append(meter);
      desk.insertBefore(step, desk.querySelector("h2"));
      if (form.answers.length === catalog.questions.length - 1) {
        desk.append(element("p", "", "Your final answer sends " + form.pet.name + " out and rolls the trip’s length."));
      }
      const choices = element("div", "choices");
      for (const option of question.options) {
        const pick = button("", () => answer(option.id), "choice");
        pick.setAttribute("aria-label", option.label);
        const icon = element("span", "", option.icon);
        icon.setAttribute("aria-hidden", "true");
        pick.append(icon, option.label);
        choices.append(pick);
      }
      desk.append(choices);
      desk.append(button("Back", () => {
        if (form.answers.length) form.answers.pop();
        else form = null;
        renderDesk();
      }, "button secondary"));
      return;
    }
    if (!state.pets.length) {
      heading("Who’s going exploring?", "Adopt a pet before planning a trip.");
      desk.append(button("Adopt a pet", adopt));
      return;
    }
    if (!status()) {
      heading("The trail board is loading");
      desk.append(button("Check again", refresh, "button secondary"));
      return;
    }
    if (!status().remaining) {
      heading("All your trail time is spoken for", "Check the board to see when everyone gets home.");
      return;
    }
    heading("Who’s going exploring?", "Pick one pet. I’ll ask a few questions and see how far the trail takes them.");
    const pets = element("div", "pet-tiles");
    for (const pet of state.pets) {
      const away = status().trips.some(trip => trip.pet_id === pet.id && trip.returns_at > now());
      const card = petTile(pet, pet.name, away ? "Away" : "", () => {
        form = { id: crypto.randomUUID(), pet, answers: [] };
        renderDesk();
        desk.querySelector(".choice")?.focus();
      });
      card.disabled = away;
      pets.append(card);
    }
    desk.append(pets);
  }

  function cancel() {
    form = null;
    renderDesk();
  }

  async function answer(id) {
    if (!form || submitting) return;
    form.answers.push(id);
    if (form.answers.length < catalog.questions.length) {
      renderDesk();
      desk.querySelector(".choice")?.focus();
      return;
    }
    await depart();
  }

  async function depart() {
    if (submitting || !form) return;
    submitting = true;
    renderDesk();
    try {
      const result = await service.depart(form.id, form.pet, form.answers);
      sent = result.trip;
      form = null;
      update(result.status);
    } catch (error) {
      notify(error.message);
      await refresh(false);
    } finally {
      submitting = false;
      renderDesk();
    }
  }

  function renderBoard() {
    const data = status();
    if (!data) return;
    byId("hoursLabel").textContent = data.remaining + " of " + DAILY_HOURS + " hours left";
    byId("resetLabel").textContent = "Refills at noon Pacific";
    const bar = byId("hourTrack");
    bar.replaceChildren(...Array.from({ length: DAILY_HOURS }, (_, index) =>
      element("i", index < data.remaining ? "free" : "")));
    byId("walletLabel").textContent = (service.preview ? "Preview coins" : "Arbiter coins") + " · " + data.balance;
    const list = byId("trailList");
    const focusedTrip = document.activeElement?.dataset.tripId;
    list.replaceChildren();
    const pending = data.trips.filter(trip => !trip.claimed_at);
    const ready = pending.filter(trip => trip.coins !== undefined).sort((a, b) => b.returns_at - a.returns_at);
    const away = pending.filter(trip => trip.coins === undefined).sort((a, b) => a.returns_at - b.returns_at);
    for (const trip of [...ready, ...away]) {
      const home = trip.coins !== undefined;
      const card = element("article", "trip-card" + (home ? " ready" : ""));
      card.append(element("h3", "", trip.pet_name));
      if (home) {
        card.append(element("p", "", "Home with a satchel"));
        const collect = button("Open satchel", () => openSatchel(trip, collect));
        collect.dataset.tripId = trip.id;
        card.append(collect);
      } else {
        const countdown = element("p", "trip-time", "Back in " + timeLeft(trip.returns_at));
        countdown.dataset.returnsAt = trip.returns_at;
        card.append(countdown, element("p", "", trip.hours + (trip.hours === 1 ? " hour on the trail" : " hours on the trail")));
      }
      list.append(card);
    }
    const past = data.trips.filter(trip => trip.claimed_at);
    if (!pending.length) list.append(element("p", "", "The trail is quiet."));
    if (past.length) {
      const recent = element("h3", "", "Recent returns");
      recent.style.marginTop = "14px";
      list.append(recent);
      for (const trip of past) {
        const previous = button(trip.pet_name + " · " + trip.title, () => showSatchel(trip), "text-button recent-return");
        previous.dataset.tripId = trip.id;
        list.append(previous);
      }
    }
    if (focusedTrip) [...list.querySelectorAll("button")].find(btn => btn.dataset.tripId === focusedTrip)?.focus();
  }

  async function openSatchel(trip, control) {
    control.disabled = true;
    try {
      const result = await service.claim(trip.id);
      const pet = state.pets.find(pet => pet.id === trip.pet_id);
      if (pet && result.trip.event_id && MyPetRoster.logMilestone(
        pet, "adventure-" + result.trip.event_id, result.trip.title, "✧",
      )) save();
      update(result.status);
      showSatchel(result.trip);
    } catch (error) {
      notify(error.message);
    } finally {
      control.disabled = false;
    }
  }

  function showSatchel(trip) {
    const body = dialog(trip.pet_name + "’s satchel");
    body.append(element("h3", "", trip.title), element("p", "", trip.story));
    const reward = element("div", "satchel-result");
    reward.append(satchelArt(), element("strong", "", "+" + trip.coins + (service.preview ? " preview coins" : " Arbiter coins")));
    if (trip.guild_id !== service.guildId) reward.append(element("p", "", "Added to your wallet in the server this trip left from."));
    body.append(reward);
  }

  function tick() {
    document.querySelectorAll("[data-returns-at]").forEach(label => {
      const local = "Back in " + timeLeft(Number(label.dataset.returnsAt));
      if (label.textContent !== local) label.textContent = local;
    });
  }

  return { render: () => { renderDesk(); renderBoard(); }, renderBoard, tick };
}
