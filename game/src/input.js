// Keyboard and mouse input: typing spells the word, Backspace erases,
// H asks for a hint, Tab skips, and the on-screen buttons do the same for
// mouse players. Input only ever talks to the game's own methods.

export function bindInput(root, game, refresh) {
  window.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
      game.skipPuzzle();
    } else if (event.key === "Backspace") {
      event.preventDefault();
      game.backspace();
    } else if ((event.key === "h" || event.key === "H") && game.screen === "play") {
      game.useHint();
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      game.typeLetter(event.key);
    } else {
      return;
    }
    refresh();
  });

  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.getAttribute("data-action");
    if (action === "start") game.startGame();
    else if (action === "hint") game.useHint();
    else if (action === "skip") game.skipPuzzle();
    refresh();
  });
}
