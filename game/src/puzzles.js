// The Midnight Herb Lab — puzzle chain, item catalogue and clue text.
// The three locks answer each other: the brew-order poster plus the numbered
// tins give the drawer code; the drawer holds the brass key and a recipe card;
// the cabinet (brass key) holds the crank and the pressure note; the steam
// dials follow the stopped clock and the recipe card; only then will the
// crank turn in the exit door.

export const HERBS = [
  { id: "chrysanthemum", name: "Chrysanthemum", icon: "🌼", color: "#c9a45c" },
  { id: "honeysuckle", name: "Honeysuckle", icon: "🌿", color: "#5d9463" },
  { id: "goji", name: "Goji berries", icon: "🔴", color: "#b04a4a" },
];

export const ITEMS = {
  brassKey: { icon: "🗝️", name: "Brass key" },
  recipeCard: { icon: "🧾", name: "Recipe card" },
  crank: { icon: "⚙️", name: "Door crank" },
  pressureNote: { icon: "🌡️", name: "Pressure note" },
  moonPetal: { icon: "🌸", name: "Moon petal" },
};

// A fresh run re-rolls the tin numbers, so the drawer code is never memorised
// from a previous escape; the poster order (chrysanthemum, honeysuckle, goji)
// always reads the code off the tins.
export function rollPuzzle(random = Math.random) {
  const digits = new Set();
  while (digits.size < 3) digits.add(1 + Math.floor(random() * 9));
  const [a, b, c] = [...digits];
  return {
    tinNumbers: { chrysanthemum: a, honeysuckle: b, goji: c },
    drawerCode: `${a}${b}${c}`,
    // Steam dials: the clock stopped at 4:20 and the recipe says the middle
    // dial mirrors the first minus two, the last is the clock's hour again.
    steamDials: [4, 2, 4],
  };
}

export function freshState(puzzle) {
  return {
    puzzle,
    startedAt: Date.now(),
    moves: 0,
    hintsUsed: 0,
    selected: null,
    inventory: [],
    flags: {
      drawerOpen: false,
      cabinetOpen: false,
      steamOpen: false,
      crankFitted: false,
      escaped: false,
      petalFound: false,
    },
    dials: [0, 0, 0],
    keypadEntry: "",
  };
}

export const CLUES = {
  poster:
    "“BREW ORDER — first → last, every night: 🌼 Chrysanthemum, 🌿 Honeysuckle, 🔴 Goji berries. The tins remember the numbers.”",
  shelf: (p) =>
    `Three tins stand apart from the jars, each stamped with one digit: ` +
    `🌼 Chrysanthemum tin “${p.tinNumbers.chrysanthemum}”, ` +
    `🌿 Honeysuckle tin “${p.tinNumbers.honeysuckle}”, ` +
    `🔴 Goji tin “${p.tinNumbers.goji}”.`,
  clock:
    "The wall clock stopped at 4:20 — closing time. Someone scratched under the rim: “the pipes remember the hour.”",
  notebook:
    "Tonight's notebook: “Drawer code follows the brew order. Cabinet key sleeps in the drawer. " +
    "Steam lock: hour, hour-less-two, hour. Crank turns only when the pipes sigh green.”",
  recipeCard:
    "Recipe card, in a careful hand: “Steam dials — first the closing hour, then two less, then the hour again. " +
    "Fit the crank last, or the door will sulk.”",
  pressureNote:
    "Pressure note taped inside the cabinet: “Green lamp means the pipes agree. " +
    "If a dial is wrong the whole row resets — patience, night owl.”",
};

export const HINTS = [
  "Read the BREW ORDER poster, then look at the numbered tins on the shelf. The poster gives the order; the tins give the digits.",
  "Type the three tin digits, in brew order, into the desk drawer's keypad.",
  "The drawer holds a brass key. Select it in your inventory, then click the tonic cabinet.",
  "The cabinet holds the door crank and a pressure note. The steam dials follow the stopped clock: hour, hour-less-two, hour.",
  "Set the steam dials, watch for the green lamp, then select the crank and click the exit door.",
];

export function nextHint(state) {
  const f = state.flags;
  if (!f.drawerOpen) return state.hintsUsed === 0 ? HINTS[0] : HINTS[1];
  if (!f.cabinetOpen) return HINTS[2];
  if (!f.steamOpen) return HINTS[3];
  return HINTS[4];
}
