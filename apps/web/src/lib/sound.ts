import { getData } from "./store";

// All sounds are synthesized with the Web Audio API, so there are no audio files to download.
export type SoundKind =
  | "move" | "capture" | "check" | "castle" | "promote"
  | "start" | "win" | "lose" | "draw" | "correct" | "wrong" | "tick";

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  } catch {
    return null;
  }
}

function tone(c: AudioContext, freq: number, dur: number, type: OscillatorType, gain: number, when = 0, slideTo?: number) {
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** A short filtered-noise burst: sounds like a piece landing on a wooden board. */
function knock(c: AudioContext, freq: number, dur: number, gain: number, when = 0) {
  const t = c.currentTime + when;
  const s = c.createBufferSource();
  s.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = 1.2;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(c.destination);
  s.start(t);
  s.stop(t + dur + 0.02);
  tone(c, freq / 5, dur * 1.2, "sine", gain * 0.5, when, freq / 9);
}

export function playSound(kind: SoundKind) {
  if (!getData().settings.sound) return;
  const c = audio();
  if (!c) return;
  switch (kind) {
    case "move": knock(c, 1000, 0.07, 0.6); break;
    case "capture": knock(c, 700, 0.11, 0.9); knock(c, 1300, 0.05, 0.5, 0.025); break;
    case "check": knock(c, 1000, 0.07, 0.6); tone(c, 880, 0.18, "triangle", 0.12, 0.07); break;
    case "castle": knock(c, 1000, 0.07, 0.6); knock(c, 900, 0.08, 0.6, 0.11); break;
    case "promote": [523, 659, 880].forEach((f, i) => tone(c, f, 0.14, "triangle", 0.15, i * 0.07)); break;
    case "start": [523, 784].forEach((f, i) => tone(c, f, 0.2, "sine", 0.15, i * 0.1)); break;
    case "win": [523, 659, 784, 1047].forEach((f, i) => tone(c, f, 0.3, "triangle", 0.18, i * 0.11)); break;
    case "lose": [392, 330, 262].forEach((f, i) => tone(c, f, 0.35, "sine", 0.2, i * 0.16)); break;
    case "draw": [440, 440].forEach((f, i) => tone(c, f, 0.25, "sine", 0.16, i * 0.2)); break;
    case "correct": tone(c, 660, 0.12, "triangle", 0.18); tone(c, 990, 0.22, "triangle", 0.18, 0.1); break;
    case "wrong": tone(c, 220, 0.28, "sawtooth", 0.1, 0, 110); break;
    case "tick": tone(c, 1500, 0.04, "square", 0.05); break;
  }
}

/** Pick the right sound for a move in SAN. */
export function moveSound(san: string) {
  if (san.includes("#") || san.includes("+")) playSound("check");
  else if (san.startsWith("O-O")) playSound("castle");
  else if (san.includes("=")) playSound("promote");
  else if (san.includes("x")) playSound("capture");
  else playSound("move");
}
