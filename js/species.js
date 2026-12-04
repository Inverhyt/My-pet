/* Species and legacy save defaults. Artwork lives in assets/trails. */
(() => {
  const SPECIES = {
    "sheep_valais": {
      id: "sheep_valais", name: "Valais sheep", defaultName: "Biscuit",
      emoji: "🐑", defaultField: "carrot_yard",
      defaults: {"wool": "white", "face": "black", "eyes": "white"},
      defaultItems: {"water": "basin", "food": "hay_trough", "bed": "hay_bed"},
    },
    "fox": {
      id: "fox", name: "Fox", defaultName: "Ember",
      emoji: "🦊", defaultField: "fox_hollow",
      defaults: {"wool": "orange", "face": "cream", "eyes": "white"},
      defaultItems: {"water": "basin", "food": "hay_trough", "bed": "hay_bed"},
    },
    "capybara": {
      id: "capybara", name: "Capybara", defaultName: "Yuzu",
      emoji: "🦫", defaultField: "orange_pond",
      defaults: {"wool": "sand", "face": "cocoa", "eyes": "white"},
      defaultItems: {"water": "hottub", "food": "veggie_bowl", "bed": "straw_mat"},
    },
    "rock": {
      id: "rock", name: "Rock", defaultName: "Pebble",
      emoji: "🪨", defaultField: "pebble_yard",
      defaults: {"wool": "pebble", "face": "pebble", "eyes": "white"},
      defaultItems: {"water": "basin", "food": "veggie_bowl", "bed": "straw_mat"},
    },
    "dragon": {
      id: "dragon", name: "Dragon", defaultName: "Minty",
      emoji: "🐉", defaultField: "crystal_spring",
      defaults: {"wool": "mint", "face": "lavender", "eyes": "white"},
      defaultItems: {"water": "basin", "food": "veggie_bowl", "bed": "hay_bed"},
    },
    "kiwi": {
      id: "kiwi", name: "Kiwi bird", defaultName: "Kiki",
      emoji: "🥝", defaultField: "root_cave",
      defaults: {"wool": "brown", "face": "tan", "eyes": "white"},
      defaultItems: {"water": "basin", "food": "veggie_bowl", "bed": "straw_mat"},
    },
    "cat": {
      id: "cat", name: "Cat", defaultName: "Marmalade",
      emoji: "🐱", defaultField: "cat_garden",
      defaults: {"wool": "orange", "face": "cream", "eyes": "white"},
      defaultItems: {"water": "basin", "food": "veggie_bowl", "bed": "hay_bed"},
    },
    "dog": {
      id: "dog", name: "Dog", defaultName: "Waffles",
      emoji: "🐶", defaultField: "puppy_yard",
      defaults: {"wool": "caramel", "face": "cream", "eyes": "white"},
      defaultItems: {"water": "basin", "food": "hay_trough", "bed": "hay_bed"},
    },
    "duck": {
      id: "duck", name: "Duck", defaultName: "Puddles",
      emoji: "🦆", defaultField: "lily_pond",
      defaults: {"wool": "yellow", "face": "orange", "eyes": "white"},
      defaultItems: {"water": "basin", "food": "veggie_bowl", "bed": "straw_mat"},
    },
    "crow": {
      id: "crow", name: "Crow", defaultName: "Inky",
      emoji: "🐦‍⬛", defaultField: "charm_nest",
      defaults: {"wool": "ink", "face": "ink", "eyes": "white"},
      defaultItems: {"water": "basin", "food": "hay_trough", "bed": "hay_bed"},
    },
    "rat": {
      id: "rat", name: "Rat", defaultName: "Nibbles",
      emoji: "🐭", defaultField: "plank_fort",
      defaults: {"wool": "gray", "face": "cream", "eyes": "white"},
      defaultItems: {"water": "basin", "food": "hay_trough", "bed": "hay_bed"},
    },
  };

  const itemIds = {
    water: ["trough", "basin", "hottub"],
    food: ["hay_trough", "veggie_bowl"],
    bed: ["hay_bed", "straw_mat"],
  };

  function of(petOrId) {
    const id = typeof petOrId === "string" ? petOrId : petOrId?.species;
    return SPECIES[id] || SPECIES.sheep_valais;
  }

  function defaultItems(pet) {
    return { ...of(pet).defaultItems };
  }

  function normalizeItems(pet) {
    const defaults = defaultItems(pet);
    const current = pet.items || {};
    pet.items = Object.fromEntries(Object.entries(itemIds).map(([slot, valid]) => [
      slot, valid.includes(current[slot]) ? current[slot] : defaults[slot],
    ]));
  }

  window.MyPetSpecies = { SPECIES, of, defaultItems, normalizeItems, defaultNameOf: (pet) => of(pet).defaultName };
})();
