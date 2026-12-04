// Vowel Rescue — the rules of the game, with no drawing or input code in it.
//
// The Vowel Thief has stolen every vowel from each word on the shelf. The
// player sees the consonant skeleton and a clue, and types the whole word to
// rescue it. The twist: the longer a puzzle takes, the more letters the Thief
// steals — every STEAL_EVERY_SECONDS another visible letter is bagged and
// hidden, so dawdling literally erases the word in front of you.
//
// Typing fills the open slots in order. When every slot is full the word is
// checked: letters in the right place lock in green and stay, the rest are
// cleared for another try and count as one mistake. Solve a word to score
// 100 points plus 5 per second left, plus a 40-point Clean Rescue bonus when
// it took no mistakes. A hint reveals one hidden letter for 25 points.

import { PUZZLES_PER_GAME, WORD_BANK } from "./words.js";
import { createRandom, dealPuzzles } from "./random.js";

export const PUZZLE_SECONDS = 24;
export const STEAL_EVERY_SECONDS = 6;
export const POINTS_PER_WORD = 100;
export const POINTS_PER_SECOND_LEFT = 5;
export const CLEAN_RESCUE_BONUS = 40;
export const HINT_COST = 25;

const VOWELS = new Set(["A", "E", "I", "O", "U"]);

export function isVowel(letter) {
  return VOWELS.has(letter);
}

export const SCREEN_TITLE = "title";
export const SCREEN_PLAY = "play";
export const SCREEN_OVER = "over";

export class WordGame {
  constructor(seed = 1) {
    this.seed = seed;
    this.screen = SCREEN_TITLE;
    this.resetRun();
  }

  resetRun() {
    const random = createRandom(this.seed);
    this.puzzles = dealPuzzles(WORD_BANK, PUZZLES_PER_GAME, random);
    this.random = random;
    this.index = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.results = [];
    this.events = [];
    this.setupPuzzle();
  }

  startGame() {
    this.resetRun();
    this.screen = SCREEN_PLAY;
  }

  /** Prepare the current puzzle: consonants shown, vowels stolen. */
  setupPuzzle() {
    const puzzle = this.puzzles[this.index];
    this.word = puzzle ? puzzle.word : "";
    this.revealed = this.word.split("").map((letter) => !isVowel(letter));
    this.locked = this.word.split("").map(() => false);
    this.entry = this.word.split("").map(() => null);
    this.timeLeft = PUZZLE_SECONDS;
    this.stealClock = 0;
    this.stolenCount = 0;
    this.mistakes = 0;
    this.hintsUsed = 0;
    this.flashWrong = false;
  }

  currentPuzzle() {
    return this.puzzles[this.index] || null;
  }

  /** Slots the player can still type into (not locked green). */
  openSlots() {
    const slots = [];
    for (let i = 0; i < this.word.length; i += 1) {
      if (!this.locked[i]) slots.push(i);
    }
    return slots;
  }

  filledCount() {
    return this.entry.filter((letter) => letter !== null).length;
  }

  typeLetter(letter) {
    if (this.screen !== SCREEN_PLAY) return;
    const upper = String(letter).toUpperCase();
    if (!/^[A-Z]$/.test(upper)) return;
    const target = this.openSlots().find((i) => this.entry[i] === null);
    if (target === undefined) return;
    this.entry[target] = upper;
    this.events.push("type");
    if (this.filledCount() === this.openSlots().length) this.checkWord();
  }

  backspace() {
    if (this.screen !== SCREEN_PLAY) return;
    const filled = this.openSlots().filter((i) => this.entry[i] !== null);
    if (filled.length === 0) return;
    this.entry[filled[filled.length - 1]] = null;
    this.events.push("erase");
  }

  /** Once every open slot is filled: lock the right letters, clear the rest. */
  checkWord() {
    let solved = true;
    let newlyLocked = 0;
    for (let i = 0; i < this.word.length; i += 1) {
      if (this.locked[i]) continue;
      if (this.entry[i] === this.word[i]) {
        this.locked[i] = true;
        newlyLocked += 1;
      } else {
        solved = false;
      }
    }
    if (solved) {
      this.solvePuzzle();
      return;
    }
    this.mistakes += 1;
    this.flashWrong = true;
    for (let i = 0; i < this.word.length; i += 1) {
      if (!this.locked[i]) this.entry[i] = null;
    }
    this.events.push(newlyLocked > 0 ? "lock" : "wrong");
  }

  solvePuzzle() {
    const timeBonus = Math.ceil(this.timeLeft) * POINTS_PER_SECOND_LEFT;
    const clean = this.mistakes === 0;
    const points = POINTS_PER_WORD + timeBonus + (clean ? CLEAN_RESCUE_BONUS : 0);
    this.score += points;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.results.push({
      word: this.word,
      outcome: clean ? "Clean Rescue" : "Rescued",
      points,
    });
    this.events.push("solve");
    this.nextPuzzle();
  }

  endPuzzle(outcome) {
    this.streak = 0;
    this.results.push({ word: this.word, outcome, points: 0 });
    this.events.push(outcome === "Skipped" ? "skip" : "miss");
    this.nextPuzzle();
  }

  skipPuzzle() {
    if (this.screen === SCREEN_PLAY) this.endPuzzle("Skipped");
  }

  nextPuzzle() {
    this.index += 1;
    if (this.index >= this.puzzles.length) {
      this.screen = SCREEN_OVER;
      this.events.push("gameover");
    } else {
      this.setupPuzzle();
    }
  }

  /** Reveal one hidden letter (a stolen vowel first) for HINT_COST points. */
  useHint() {
    if (this.screen !== SCREEN_PLAY) return;
    const hidden = [];
    for (let i = 0; i < this.word.length; i += 1) {
      if (!this.revealed[i] && !this.locked[i]) hidden.push(i);
    }
    if (hidden.length === 0) return;
    const pick = hidden[Math.floor(this.random() * hidden.length)];
    this.revealed[pick] = true;
    this.hintsUsed += 1;
    this.score = Math.max(0, this.score - HINT_COST);
    this.events.push("hint");
  }

  /** The Thief bags one more visible consonant, if any can still be spared. */
  stealLetter() {
    const stealable = [];
    for (let i = 0; i < this.word.length; i += 1) {
      if (this.revealed[i] && !this.locked[i] && !isVowel(this.word[i])) stealable.push(i);
    }
    // Always leave at least one letter showing, so the puzzle stays fair.
    if (stealable.length <= 1) return;
    const pick = stealable[Math.floor(this.random() * stealable.length)];
    this.revealed[pick] = false;
    this.stolenCount += 1;
    this.events.push("steal");
  }

  /** Advance the clocks; called by the shell with elapsed seconds. */
  tick(seconds) {
    if (this.screen !== SCREEN_PLAY) return;
    this.flashWrong = false;
    this.timeLeft -= seconds;
    this.stealClock += seconds;
    if (this.stealClock >= STEAL_EVERY_SECONDS) {
      this.stealClock -= STEAL_EVERY_SECONDS;
      this.stealLetter();
    }
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.endPuzzle("Too Slow");
    }
  }

  rescuedCount() {
    return this.results.filter((r) => r.points > 0).length;
  }

  gradeTitle() {
    const rescued = this.rescuedCount();
    if (rescued >= 9) return "Grand Guardian of Vowels";
    if (rescued >= 7) return "Vowel Rescue Ranger";
    if (rescued >= 5) return "Letter Detective";
    if (rescued >= 3) return "Brave Beginner";
    return "The Thief Sends His Thanks";
  }
}
