// Tiny generated sound effects (Web Audio, no audio files, nothing loaded):
// a soft click for typing, a chime for a rescue, a low thud when the Thief
// steals a letter. Sound is a garnish — every failure here is silent.

let context = null;

function tone(frequency, seconds, type, volume, when = 0) {
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    const at = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    osc.connect(gain).connect(context.destination);
    osc.start(at);
    osc.stop(at + seconds);
  } catch {
    /* no audio available: play on in silence */
  }
}

export function playEvent(event) {
  if (event === "type") tone(660, 0.05, "square", 0.03);
  else if (event === "erase") tone(330, 0.05, "square", 0.03);
  else if (event === "lock") { tone(520, 0.08, "sine", 0.06); tone(780, 0.1, "sine", 0.06, 0.07); }
  else if (event === "wrong") tone(160, 0.15, "sawtooth", 0.05);
  else if (event === "steal") tone(110, 0.22, "triangle", 0.09);
  else if (event === "solve") { tone(523, 0.1, "sine", 0.07); tone(659, 0.1, "sine", 0.07, 0.09); tone(784, 0.16, "sine", 0.07, 0.18); }
  else if (event === "gameover") { tone(392, 0.14, "sine", 0.07); tone(523, 0.14, "sine", 0.07, 0.13); tone(659, 0.24, "sine", 0.07, 0.26); }
}
