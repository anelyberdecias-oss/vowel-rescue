// Vowel Rescue — the shell that boots the game: it owns the clock, turns
// the game's events into sounds and messages, and re-renders after every
// change. With ?shot=start|play|end it stages a fixed scene instead, which
// is how the screenshots in the repository were taken.

import { SCREEN_PLAY, WordGame } from "./game.js";
import { bindInput } from "./input.js";
import { renderGame, renderTimer } from "./render.js";
import { playEvent } from "./sound.js";
import { stageShot } from "./shots.js";

const root = document.getElementById("app");
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get("seed") || "7") || 7;

const MESSAGES = {
  lock: "Some letters locked in green — the rest cleared, try again!",
  wrong: "Not quite — no new letters locked that time.",
  solve: "Word rescued!",
  steal: "The Thief bagged another letter! The skeleton is fading…",
  hint: "One hidden letter revealed.",
  miss: "Too slow — the Thief kept that word.",
  skip: "Skipped. The Thief keeps that one… for now.",
};

let message = "";
let game;

function drainEvents() {
  for (const event of game.events) {
    playEvent(event);
    if (MESSAGES[event]) message = MESSAGES[event];
    if (event === "solve" || event === "miss" || event === "skip") {
      // A fresh puzzle starts with a clean message line.
      if (game.screen === SCREEN_PLAY) message = MESSAGES[event];
    }
  }
  game.events = [];
}

function refresh() {
  drainEvents();
  renderGame(root, game, message);
}

if (params.get("shot")) {
  const staged = stageShot(params.get("shot"), seed);
  game = staged.game;
  message = staged.message;
  renderGame(root, game, message);
} else {
  game = new WordGame(seed);
  renderGame(root, game, message);
  bindInput(root, game, refresh);

  let last = performance.now();
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (game.screen === SCREEN_PLAY) {
      const before = game.index;
      game.tick(elapsed);
      if (game.events.length > 0 || game.index !== before || game.screen !== SCREEN_PLAY) {
        refresh();
      } else {
        renderTimer(root, game);
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
