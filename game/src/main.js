// The Midnight Herb Lab — room rendering, hotspot handling and lock logic.
import { CLUES, HERBS, ITEMS, freshState, nextHint, rollPuzzle } from "./puzzles.js";
import { sfx } from "./audio.js";

const $ = (sel) => document.querySelector(sel);
const SVGNS = "http://www.w3.org/2000/svg";
let state = freshState(rollPuzzle());
let timerId = null;

function svgEl(tag, attrs = {}, text = null) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== null) el.textContent = text;
  return el;
}

/* ---------- room dressing that depends on the rolled puzzle ---------- */

function drawTinsAndJars() {
  const tins = $("#tins");
  tins.replaceChildren();
  HERBS.forEach((herb, i) => {
    const x = 540 + i * 92;
    tins.append(
      svgEl("rect", { x, y: 128, width: 62, height: 68, rx: 9, fill: herb.color, stroke: "#241a10", "stroke-width": 3 }),
      svgEl("rect", { x: x - 3, y: 118, width: 68, height: 16, rx: 6, fill: "#33415e" }),
      svgEl("text", { x: x + 31, y: 158, "text-anchor": "middle", "font-size": 24 }, herb.icon),
      svgEl("circle", { cx: x + 31, cy: 182, r: 12, fill: "#e8dcc0" }),
      svgEl("text", {
        x: x + 31, y: 189, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "#7c2d2d",
      }, String(state.puzzle.tinNumbers[herb.id])),
    );
  });
  const jars = $("#jars");
  jars.replaceChildren();
  const jarColors = ["#7a9e7e", "#b08968", "#8e7cc3", "#c97b5a", "#6a9ab0"];
  jarColors.forEach((color, i) => {
    const x = 532 + i * 56;
    jars.append(
      svgEl("rect", { x, y: 262, width: 40, height: 54, rx: 10, fill: color, opacity: .82, stroke: "#241a10", "stroke-width": 2.5 }),
      svgEl("rect", { x: x + 4, y: 252, width: 32, height: 12, rx: 5, fill: "#6b4a2a" }),
      svgEl("ellipse", { cx: x + 20, cy: 292, rx: 12, ry: 16, fill: "#ffffff", opacity: .18 }),
    );
  });
}

function drawCabinetContents() {
  const g = $("#cabinet-contents");
  g.replaceChildren();
  // Bottles on two shelves; the crank glints on the lower shelf once visible.
  const bottle = (x, y, color, h = 44) => {
    g.append(
      svgEl("rect", { x, y: y - h, width: 24, height: h, rx: 7, fill: color, opacity: .9 }),
      svgEl("rect", { x: x + 7, y: y - h - 12, width: 10, height: 13, fill: color }),
      svgEl("rect", { x: x + 5, y: y - h + 12, width: 14, height: 17, fill: "#e8dcc0" }),
    );
  };
  bottle(656, 438, "#5d9463"); bottle(692, 438, "#b04a4a", 52); bottle(728, 438, "#c9a45c");
  g.append(svgEl("rect", { x: 640, y: 438, width: 152, height: 7, fill: "#6b4a2a" }));
  bottle(656, 496, "#6a9ab0", 38); bottle(764, 496, "#8e7cc3", 46);
  if (!state.inventory.includes("crank") && !state.flags.crankFitted) {
    g.append(
      svgEl("circle", { cx: 716, cy: 472, r: 17, fill: "none", stroke: "#ffd98a", "stroke-width": 7 }),
      svgEl("path", { d: "M716 472 L742 496", stroke: "#ffd98a", "stroke-width": 8, "stroke-linecap": "round" }),
      svgEl("circle", { cx: 744, cy: 498, r: 8, fill: "#c9a45c" }),
    );
  }
}

function drawPipeDials() {
  const g = $("#pipe-dials");
  g.replaceChildren();
  state.dials.forEach((value, i) => {
    const cx = 972 + i * 42;
    g.append(
      svgEl("circle", { cx, cy: 362, r: 18, fill: "#101a30", stroke: "#c9a45c", "stroke-width": 4 }),
      svgEl("text", {
        x: cx, y: 370, "text-anchor": "middle", "font-size": 21, "font-weight": 800, fill: "#ffe6a8",
      }, String(value)),
    );
  });
}

/* ---------- HUD, message, inventory ---------- */

function say(text, mood = "") {
  const box = $("#message");
  box.textContent = text;
  box.className = mood;
}

function renderLocks() {
  const f = state.flags;
  const set = (id, open, label) => {
    const pip = $(id);
    pip.classList.toggle("open", open);
    pip.textContent = `${open ? "🔓" : "🔒"} ${label}`;
  };
  set("#pip-drawer", f.drawerOpen, "Drawer");
  set("#pip-cabinet", f.cabinetOpen, "Cabinet");
  set("#pip-steam", f.steamOpen, "Steam");
  const door = $("#pip-door");
  door.classList.toggle("open", f.escaped);
  door.textContent = f.escaped ? "🌅 Escaped!" : "🚪 Door";
  const lights = $("#door-lights").children;
  [f.drawerOpen, f.cabinetOpen, f.steamOpen].forEach((open, i) => {
    lights[i].setAttribute("fill", open ? "#57b06e" : "#e05252");
  });
  $("#drawer-lamp").setAttribute("fill", f.drawerOpen ? "#57b06e" : "#e05252");
  $("#steam-lamp").setAttribute("fill", f.steamOpen ? "#57b06e" : "#e05252");
  $("#drawer-gap").setAttribute("height", f.drawerOpen ? "16" : "0");
}

function renderInventory() {
  const bar = $("#inventory");
  bar.replaceChildren();
  if (state.inventory.length === 0) {
    const empty = document.createElement("span");
    empty.className = "empty";
    empty.textContent = "— empty pockets —";
    bar.append(empty);
  }
  for (const id of state.inventory) {
    const item = ITEMS[id];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "item" + (state.selected === id ? " selected" : "");
    btn.innerHTML = `<span class="icon">${item.icon}</span><span class="name">${item.name}</span>`;
    btn.addEventListener("click", () => selectItem(id));
    bar.append(btn);
  }
  $("#selected-note").textContent = state.selected
    ? `Holding the ${ITEMS[state.selected].name}. Click where it belongs — or click it again to put it away.`
    : "Click the room to look closer. Select an item, then use it somewhere.";
}

function renderAll() {
  drawTinsAndJars();
  drawCabinetContents();
  drawPipeDials();
  renderLocks();
  renderInventory();
}

function selectItem(id) {
  sfx.click();
  if (id === "recipeCard") return openClue("🧾 Recipe card", CLUES.recipeCard);
  if (id === "pressureNote") return openClue("🌡️ Pressure note", CLUES.pressureNote);
  if (id === "moonPetal") {
    return say("A moon petal from the plant pot. It smells like rain and good luck. (A keepsake — the locks ignore it.)");
  }
  state.selected = state.selected === id ? null : id;
  renderInventory();
}

function give(id, message) {
  if (!state.inventory.includes(id)) state.inventory.push(id);
  sfx.pickup();
  say(message, "good");
  renderAll();
}

/* ---------- panels: clues, keypad, steam dials ---------- */

function openPanel(title, buildBody) {
  $("#panel-title").textContent = title;
  const body = $("#panel-body");
  body.replaceChildren();
  buildBody(body);
  $("#panel").hidden = false;
}
function closePanel() { $("#panel").hidden = true; }

function openClue(title, text) {
  sfx.click();
  openPanel(title, (body) => {
    const card = document.createElement("div");
    card.className = "clue-card";
    card.textContent = text;
    body.append(card);
  });
}

function openKeypad() {
  state.keypadEntry = "";
  openPanel("🔢 Desk drawer keypad", (body) => {
    const intro = document.createElement("p");
    intro.textContent = "Three digits. The poster knows the order; the tins know the numbers.";
    const display = document.createElement("div");
    display.id = "keypad-display";
    display.textContent = "···";
    const grid = document.createElement("div");
    grid.id = "keypad-grid";
    const press = (key) => {
      if (key === "C") state.keypadEntry = "";
      else if (key === "⌫") state.keypadEntry = state.keypadEntry.slice(0, -1);
      else if (state.keypadEntry.length < 3) {
        state.keypadEntry += key;
        sfx.keypad(Number(key));
      }
      display.textContent = (state.keypadEntry + "···").slice(0, 3);
      if (state.keypadEntry.length === 3) setTimeout(tryDrawerCode, 260);
    };
    for (const key of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = key;
      if (key === "C" || key === "⌫") btn.className = "wide";
      btn.addEventListener("click", () => press(key));
      grid.append(btn);
    }
    body.append(intro, display, grid);
  });
}

function tryDrawerCode() {
  state.moves++;
  if (state.keypadEntry === state.puzzle.drawerCode) {
    state.flags.drawerOpen = true;
    closePanel();
    sfx.unlock();
    give("brassKey", "Click-whirr! The drawer slides open: a brass key and a recipe card, still warm from the lamp.");
    state.inventory.push("recipeCard");
    renderAll();
  } else {
    sfx.denied();
    state.keypadEntry = "";
    const display = $("#keypad-display");
    if (display) display.textContent = "✗✗✗";
    say("Buzz. Wrong brew. The poster and the tins disagree with that order.", "bad");
    setTimeout(() => { if (display) display.textContent = "···"; }, 700);
  }
}

function openSteamDials() {
  openPanel("🌡️ Steam lock — three dials", (body) => {
    const intro = document.createElement("p");
    intro.textContent = "Turn each dial. The pipes remember the closing hour…";
    const row = document.createElement("div");
    row.id = "dial-row";
    const labels = ["FIRST", "SECOND", "THIRD"];
    state.dials.forEach((value, i) => {
      const dial = document.createElement("div");
      dial.className = "dial";
      const wheel = document.createElement("div");
      wheel.className = "wheel";
      wheel.textContent = String(value);
      const label = document.createElement("small");
      label.textContent = labels[i];
      const turn = document.createElement("button");
      turn.type = "button";
      turn.className = "turn";
      turn.textContent = "⟳ turn";
      turn.addEventListener("click", () => {
        state.dials[i] = (state.dials[i] + 1) % 10;
        state.moves++;
        sfx.dial();
        wheel.textContent = String(state.dials[i]);
        wheel.animate([{ transform: "rotate(-14deg)" }, { transform: "rotate(0deg)" }], { duration: 260, easing: "cubic-bezier(.34,1.56,.64,1)" });
        drawPipeDials();
        checkSteam();
      });
      dial.append(wheel, label, turn);
      row.append(dial);
    });
    body.append(intro, row);
  });
}

function checkSteam() {
  const target = state.puzzle.steamDials;
  if (state.dials.every((v, i) => v === target[i])) {
    state.flags.steamOpen = true;
    sfx.steam();
    sfx.unlock();
    closePanel();
    say("Hiss… clunk! The steam lamp turns green. The pipes sigh, and somewhere in the door a bolt lets go.", "good");
    renderAll();
  }
}

/* ---------- hotspot behaviour ---------- */

function shake(id) {
  const el = document.getElementById(id);
  el.classList.remove("shake");
  void el.getBBox?.();
  el.classList.add("shake");
  setTimeout(() => el.classList.remove("shake"), 420);
}

const HOTSPOTS = {
  poster: () => openClue("📜 Brew order poster", CLUES.poster),
  shelf: () => openClue("🫙 Numbered herb tins", CLUES.shelf(state.puzzle)),
  clock: () => openClue("🕓 Stopped clock", CLUES.clock),
  notebook: () => openClue("📓 Tonight's notebook", CLUES.notebook),
  drawer() {
    if (state.flags.drawerOpen) {
      return say("The open drawer smells of chrysanthemum. Nothing left but a paperclip and good intentions.");
    }
    openKeypad();
  },
  cabinet() {
    const f = state.flags;
    if (!f.cabinetOpen) {
      if (state.selected === "brassKey") {
        f.cabinetOpen = true;
        state.selected = null;
        state.moves++;
        sfx.unlock();
        say("The brass key turns like it was oiled yesterday. The tonic cabinet swings open!", "good");
        renderAll();
      } else {
        sfx.denied();
        shake("cabinet");
        say("Locked. Behind the glass: bottles, a glinting crank, and a note. It wants a key, not optimism.", "bad");
      }
      return;
    }
    if (!state.inventory.includes("crank") && !f.crankFitted) {
      give("crank", "You take the heavy door crank from the cabinet shelf.");
      if (!state.inventory.includes("pressureNote")) state.inventory.push("pressureNote");
      say("You take the door crank — and the pressure note taped beside it. Click the note to read it.", "good");
      renderAll();
    } else {
      say("Bottles of midnight tonic, neatly labelled. None of them opens doors, sadly.");
    }
  },
  pipes() {
    if (state.flags.steamOpen) return say("The steam lamp glows green and steady. The pipes are content.");
    openSteamDials();
  },
  plant() {
    if (!state.flags.petalFound) {
      state.flags.petalFound = true;
      give("moonPetal", "Tucked in the soil: a pale moon petal, still cool. A keepsake for luck.");
    } else {
      say("The herb plant rustles approvingly. It has given what it can.");
    }
  },
  door() {
    const f = state.flags;
    if (f.escaped) return;
    if (state.selected === "crank" || f.crankFitted) {
      if (!f.steamOpen) {
        sfx.denied();
        shake("door");
        return say("The crank fits the socket, but the steam bolt holds fast. Green lamp first, heroics second.", "bad");
      }
      f.crankFitted = true;
      state.selected = null;
      state.inventory = state.inventory.filter((id) => id !== "crank");
      return escape();
    }
    const openCount = [f.drawerOpen, f.cabinetOpen, f.steamOpen].filter(Boolean).length;
    sfx.denied();
    shake("door");
    say(
      openCount === 3
        ? "All three lights are green. The crank socket waits — select the crank, then click the door."
        : `Bolted. ${openCount} of 3 lock lights are green, and the crank socket is empty.`,
      "bad",
    );
  },
};

function escape() {
  state.flags.escaped = true;
  state.moves++;
  sfx.escape();
  $("#door-leaf").style.opacity = "0";
  $("#door-opening").style.opacity = "1";
  renderAll();
  const secs = Math.round((Date.now() - state.startedAt) / 1000);
  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");
  $("#ending-stats").textContent =
    `Out in ${mm}:${ss} · ${state.moves} moves · ${state.hintsUsed} hint${state.hintsUsed === 1 ? "" : "s"}` +
    (state.flags.petalFound ? " · 🌸 moon petal found" : "");
  say("Dawn air! You step out of the Midnight Herb Lab as the kettle finally boils.", "good");
  setTimeout(() => { $("#ending").hidden = false; }, 900);
}

/* ---------- wiring, timer, screenshot states ---------- */

function bindRoom() {
  document.querySelectorAll(".hotspot").forEach((el) => {
    const name = el.dataset.hotspot;
    el.addEventListener("click", () => { if (!state.flags.escaped) HOTSPOTS[name]?.(); });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); HOTSPOTS[name]?.(); }
    });
  });
  $("#panel-close").addEventListener("click", closePanel);
  $("#panel").addEventListener("click", (e) => { if (e.target.id === "panel") closePanel(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePanel(); });
  $("#hint-btn").addEventListener("click", () => {
    state.hintsUsed++;
    sfx.click();
    say(`💡 ${nextHint(state)}`);
  });
  $("#restart-btn").addEventListener("click", () => startRun());
  $("#play-again").addEventListener("click", () => startRun());
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (state.flags.escaped) return;
    const secs = Math.floor((Date.now() - state.startedAt) / 1000);
    $("#timer").textContent =
      `⏱ ${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  }, 500);
}

function startRun() {
  state = freshState(rollPuzzle());
  $("#ending").hidden = true;
  closePanel();
  $("#door-leaf").style.opacity = "1";
  $("#door-opening").style.opacity = "0";
  $("#timer").textContent = "⏱ 00:00";
  say("The lab door clicked shut behind you. Three red lights. Find a way out before dawn.");
  renderAll();
  startTimer();
}

// ?shot=cover|keypad|dials|escape stages a real mid-game moment so the maker
// can photograph the room exactly as a player would see it.
function stageShot(kind) {
  const f = state.flags;
  if (kind === "cover" || kind === "dials" || kind === "escape") {
    f.drawerOpen = true;
    state.inventory = ["brassKey", "recipeCard"];
  }
  if (kind === "dials" || kind === "escape") {
    f.cabinetOpen = true;
    state.inventory = ["recipeCard", "crank", "pressureNote", "moonPetal"];
    state.dials = [4, 2, 0];
  }
  if (kind === "escape") {
    f.steamOpen = true;
    state.dials = [...state.puzzle.steamDials];
    state.selected = "crank";
  }
  renderAll();
  if (kind === "keypad") { state.keypadEntry = state.puzzle.drawerCode.slice(0, 2); openKeypad(); $("#keypad-display").textContent = state.keypadEntry + "·"; }
  if (kind === "dials") openSteamDials();
  if (kind === "cover") say("Drawer open, brass key in hand. The cabinet is next — select the key, then click it.", "good");
  if (kind === "escape") say("All three lights green. Select the crank and turn — dawn is waiting.", "good");
}

bindRoom();
startRun();
const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);
