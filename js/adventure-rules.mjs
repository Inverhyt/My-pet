export const DAILY_HOURS = 8;
export const HOUR_MS = 3_600_000;

const pacific = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles", year: "numeric", month: "numeric", day: "numeric",
  hour: "numeric", hourCycle: "h23",
});

export function dayKey(now) {
  const { year, month, day, hour } = Object.fromEntries(
    pacific.formatToParts(new Date(now)).map(({ type, value }) => [type, Number(value)]));
  const start = Date.UTC(year, month - 1, day - (hour < 12 ? 1 : 0));
  return new Date(start).toISOString().slice(0, 10);
}

export function rollTrip(catalog, pet, answers, remaining, random = Math.random) {
  if (!Number.isInteger(remaining) || remaining < 1 || remaining > DAILY_HOURS) {
    throw new Error("There’s no adventure time left today.");
  }
  if (!Array.isArray(answers) || answers.length !== catalog.questions.length) {
    throw new Error("Answer each of Juniper’s questions first.");
  }
  const options = catalog.questions.map((question, index) =>
    question.options.find(option => option.id === answers[index]));
  if (options.some(option => !option)) throw new Error("Choose an answer from the list.");

  const preferred = Math.min(DAILY_HOURS, Math.max(1,
    3 + options.reduce((sum, option) => sum + option.time, 0)));
  const weights = Array.from({ length: remaining }, (_, index) => 1 / (1 + (index + 1 - preferred) ** 2));
  let ticket = random() * weights.reduce((sum, weight) => sum + weight, 0);
  const index = weights.findIndex(weight => (ticket -= weight) < 0);
  const hours = index < 0 ? remaining : index + 1;
  const luck = options.reduce((sum, option) => sum + option.coins, 0);
  const jackpot = random() < 0.008 + (hours - 1) * 0.002 + luck * 0.0005;
  const low = jackpot ? 80 : 10 + (hours - 1) * 3;
  const high = jackpot ? 100 : Math.min(79, 22 + hours * 7 + luck);
  const coins = low + Math.floor(random() * (high - low + 1));

  const eligible = catalog.encounters.filter(encounter =>
    (!encounter.species || encounter.species === pet.species)
    && encounter.requires.every(answer => answers.includes(answer)));
  const special = eligible.filter(encounter => encounter.requires.length);
  const pool = special.length ? special : eligible;
  const event = pool.length && random() < Math.min(0.13, 0.04 + luck * 0.009)
    ? pool[Math.floor(random() * pool.length)] : null;
  return {
    hours, coins,
    event_id: event?.id || null,
    title: event?.title || options[0].label,
    story: event?.story || options.map(option => option.story).join(" "),
  };
}
