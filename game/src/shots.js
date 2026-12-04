// Staged scenes behind ?shot=start|play|end, used to take this game's
// screenshots. Each scene drives the real game rules into a representative
// moment with a fixed seed, so the same seed always shows the same frame —
// and what the screenshots show is exactly what a player sees.

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, WordGame } from "./game.js";

/** Type the first `count` letters of the answer into the open slots. */
function typePrefix(game, count) {
  const open = game.openSlots();
  for (let n = 0; n < count; n += 1) {
    const slot = open[n];
    if (slot === undefined) break;
    game.entry[slot] = game.word[slot];
  }
}

/** Force the current puzzle's check so typed letters lock in green. */
function lockTyped(game) {
  for (let i = 0; i < game.word.length; i += 1) {
    if (game.entry[i] !== null && game.entry[i] !== game.word[i]) game.entry[i] = game.word[i];
  }
  // Fill the still-empty open slots with a wrong letter, then check: the
  // right letters lock, the wrong ones clear — the game's own feedback.
  const open = game.openSlots().filter((i) => game.entry[i] === null);
  for (const slot of open) game.entry[slot] = game.word[slot] === "Z" ? "Q" : "Z";
  game.checkWord();
}

export function stageShot(name, seed) {
  const game = new WordGame(seed);
  if (name === "play") {
    game.startGame();
    // Two words already rescued, one of them clean: a believable mid-game.
    for (let round = 0; round < 2; round += 1) {
      for (const slot of game.openSlots()) game.entry[slot] = game.word[slot];
      game.checkWord();
    }
    // On the third word: the Thief has bagged two letters, the player has
    // locked the first letters in green and is mid-word.
    game.stealLetter();
    game.stealLetter();
    game.timeLeft = 13.4;
    typePrefix(game, 3);
    lockTyped(game);
    typePrefix(game, 2);
    game.streak = 2;
    game.screen = SCREEN_PLAY;
    return { game, message: "Those green letters are locked in — keep going!" };
  }
  if (name === "end") {
    game.startGame();
    // Play a whole game out: rescue most words, skip one, run one dry.
    while (game.screen === SCREEN_PLAY) {
      const puzzleNumber = game.index;
      if (puzzleNumber === 4) {
        game.skipPuzzle();
      } else if (puzzleNumber === 7) {
        game.endPuzzle("Too Slow");
      } else {
        if (puzzleNumber % 3 === 2) {
          // One sloppy word: a wrong try first, then the rescue.
          const open = game.openSlots();
          for (const slot of open) game.entry[slot] = "Z";
          game.checkWord();
        }
        for (const slot of game.openSlots()) game.entry[slot] = game.word[slot];
        game.checkWord();
      }
    }
    game.screen = SCREEN_OVER;
    return { game, message: "" };
  }
  game.screen = SCREEN_TITLE;
  return { game, message: "" };
}
