// Vowel Rescue — everything the player sees. Renders the three screens
// (title with the how-to-play panel, a puzzle in progress, and the end of
// the game) as plain DOM, so every word stays crisp and readable.

import {
  CLEAN_RESCUE_BONUS,
  HINT_COST,
  POINTS_PER_SECOND_LEFT,
  POINTS_PER_WORD,
  PUZZLE_SECONDS,
  SCREEN_OVER,
  SCREEN_PLAY,
  SCREEN_TITLE,
  STEAL_EVERY_SECONDS,
  isVowel,
} from "./game.js";
import { PUZZLES_PER_GAME } from "./words.js";

/** A small original mascot: the Vowel Thief with his letter bag, as inline SVG. */
export function thiefSvg(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="34" r="20" fill="#f2c185"/>
    <path d="M38 30 Q60 2 82 30 L82 24 Q60 8 38 24 Z" fill="#274156"/>
    <rect x="38" y="30" width="44" height="9" rx="4" fill="#101c28"/>
    <circle cx="52" cy="35" r="3.4" fill="#fff"/><circle cx="68" cy="35" r="3.4" fill="#fff"/>
    <path d="M30 108 Q34 62 60 58 Q86 62 90 108 Z" fill="#33526e"/>
    <path d="M84 74 q22 6 16 26 q-4 14 -20 10 q-12 -3 -10 -16 q2 -14 14 -20" fill="#c98f3d"/>
    <text x="82" y="94" font-size="15" font-weight="700" fill="#fff7e6" font-family="Georgia, serif">A</text>
  </svg>`;
}

function tileHtml(game, i) {
  const letter = game.word[i];
  if (game.locked[i]) return `<div class="tile locked">${letter}</div>`;
  if (game.entry[i]) return `<div class="tile typed">${game.entry[i]}</div>`;
  if (game.revealed[i]) return `<div class="tile given">${letter}</div>`;
  const kind = isVowel(letter) ? "vowel" : "stolen";
  const label = kind === "vowel" ? "?" : "✕";
  return `<div class="tile hidden ${kind}" title="A letter the Thief is hiding">${label}</div>`;
}

function renderTitle(root) {
  root.innerHTML = `
  <main class="card title-card">
    <div class="title-row">${thiefSvg(92)}
      <div><h1>VOWEL<br/>RESCUE</h1>
      <p class="tagline">The Vowel Thief has raided the library shelves and stolen
      <strong>every vowel</strong> from ten words. Type the words back whole to rescue them!</p></div>
    </div>
    <section class="howto">
      <h2>How to play</h2>
      <ol>
        <li><strong>Read the clue</strong> and the consonant skeleton — the grey tiles are the letters left behind.</li>
        <li><strong>Type the whole word.</strong> Right letters lock in <span class="green-word">green</span> and stay; wrong ones clear so you can retry.</li>
        <li><strong>Hurry!</strong> Every ${STEAL_EVERY_SECONDS} seconds the Thief bags another letter and the skeleton fades — dawdling erases the word.</li>
      </ol>
      <p class="scoring">Score: ${POINTS_PER_WORD} per rescue + ${POINTS_PER_SECOND_LEFT} per second left + ${CLEAN_RESCUE_BONUS} for a Clean Rescue with no mistakes.
      A hint reveals one letter (−${HINT_COST}).</p>
      <p class="controls-line">Controls: <b>type A–Z</b> to spell &nbsp;·&nbsp; <b>⌫ Backspace</b> erase &nbsp;·&nbsp; <b>H</b> hint &nbsp;·&nbsp; <b>→ Tab</b> skip &nbsp;·&nbsp; or click the buttons</p>
    </section>
    <div class="demo-row"><span class="demo-label">Example:</span>
      <div class="tile given small">B</div><div class="tile hidden vowel small">?</div>
      <div class="tile given small">N</div><div class="tile hidden vowel small">?</div>
      <div class="tile given small">N</div><div class="tile hidden vowel small">?</div>
      <span class="demo-answer">= BANANA, “a yellow fruit monkeys peel”</span></div>
    <button class="big-button" data-action="start">Start the rescue →</button>
  </main>`;
}

function renderPlay(root, game, message) {
  const puzzle = game.currentPuzzle();
  const tiles = game.word.split("").map((_, i) => tileHtml(game, i)).join("");
  const bag = "●".repeat(game.stolenCount) + "○".repeat(Math.max(0, 3 - game.stolenCount));
  const timePct = Math.max(0, Math.min(100, (game.timeLeft / PUZZLE_SECONDS) * 100));
  root.innerHTML = `
  <main class="card">
    <header class="hud">
      <span>Word <b>${game.index + 1}</b> of ${PUZZLES_PER_GAME}</span>
      <span>Score <b>${game.score}</b></span>
      <span>Streak <b>×${game.streak}</b></span>
      <span class="hud-thief">${thiefSvg(30)} Thief's bag <span class="bag">${bag}</span></span>
    </header>
    <div class="timer-track"><div class="timer-fill" id="timerFill" style="width:${timePct}%"></div></div>
    <p class="timer-text"><span id="timerText">${Math.ceil(game.timeLeft)}</span> seconds left on this word</p>
    <section class="clue-card">
      <p class="shelf">Stolen from: ${puzzle.shelf}</p>
      <p class="clue">“${puzzle.clue}”</p>
    </section>
    <div class="tiles ${game.flashWrong ? "shake" : ""}">${tiles}</div>
    <p class="legend">? = a hidden letter &nbsp;·&nbsp; green letters are locked in &nbsp;·&nbsp; type the whole word</p>
    <p class="message">${message || "&nbsp;"}</p>
    <div class="buttons">
      <button data-action="hint">Reveal a letter (−${HINT_COST})</button>
      <button data-action="skip">Skip this word →</button>
    </div>
  </main>`;
}

function renderOver(root, game) {
  const rows = game.results
    .map((r) => `<li><span class="result-word">${r.word}</span><span>${r.outcome}</span><b>${r.points > 0 ? "+" + r.points : "—"}</b></li>`)
    .join("");
  root.innerHTML = `
  <main class="card title-card">
    <div class="title-row">${thiefSvg(80)}
      <div><h1 class="over-title">RESCUE<br/>COMPLETE!</h1>
      <p class="tagline">Final score <strong class="final-score">${game.score}</strong> — you earned the title
      <strong>“${game.gradeTitle()}”</strong>.</p></div>
    </div>
    <p class="over-stats">Words rescued: <b>${game.rescuedCount()} of ${PUZZLES_PER_GAME}</b>
      &nbsp;·&nbsp; Best streak: <b>×${game.bestStreak}</b></p>
    <ul class="results">${rows}</ul>
    <button class="big-button" data-action="start">Play again →</button>
  </main>`;
}

export function renderGame(root, game, message) {
  if (game.screen === SCREEN_TITLE) renderTitle(root);
  else if (game.screen === SCREEN_PLAY) renderPlay(root, game, message);
  else if (game.screen === SCREEN_OVER) renderOver(root, game);
}

/** Cheap per-frame update of just the countdown, without a full re-render. */
export function renderTimer(root, game) {
  const fill = root.querySelector("#timerFill");
  const text = root.querySelector("#timerText");
  if (fill) fill.style.width = `${Math.max(0, (game.timeLeft / PUZZLE_SECONDS) * 100)}%`;
  if (text) text.textContent = String(Math.max(0, Math.ceil(game.timeLeft)));
}

export { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE };
