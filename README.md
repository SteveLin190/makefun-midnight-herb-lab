# 🌙 The Midnight Herb Lab

[![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/SteveLin190/makefun-midnight-herb-lab/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/SteveLin190/makefun-midnight-herb-lab/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)


A one-room escape game for the make.fun bounty “Make the best escape room game”.

The lab door clicked shut behind you. Three red lights, one moonlit room of
herb tins, tonic bottles and steam pipes — and dawn is coming.

## The three locks

1. **Desk drawer (keypad)** — the BREW ORDER poster hides the clue in plain
   sight: it gives the order, the numbered herb tins give the digits. The
   code is re-rolled every run, so it cannot be memorised.
2. **Tonic cabinet (brass key)** — the drawer holds the key, a recipe card,
   and the cabinet in turn holds the door crank and a pressure note.
3. **Steam lock (three dials)** — the stopped clock and the recipe card
   agree: hour, hour-less-two, hour. Only with the green lamp lit will the
   crank turn in the exit door.

Plus an inventory you select and use, progressive hints, a timer, move
counting, synthesised sound effects, a hidden moon petal, and a sunrise
ending with replay.

## Play locally

```sh
node serve.ts   # then open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network
request, keyboard and mouse friendly.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.
