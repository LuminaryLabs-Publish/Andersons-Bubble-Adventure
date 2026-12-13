// Start only on a deliberate gesture. Schedule only short notes.
import { melody } from "../../src/music.js";
const next = melody();
let audio,
  enabled = true;
export function unlock() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume().catch(() => {});
}
export function toggle() {
  enabled = !enabled;
  return enabled;
}
function tone(f, d, v, wave = "sine") {
  const o = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  o.type = wave;
  o.frequency.value = f;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(v, t + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(gain).connect(audio.destination);
  o.start();
  o.stop(t + d + 0.02);
}
export function score(g) {
  if (!audio || !enabled || audio.state !== "running" || document.hidden)
    return;
  const frequency = next(g);
  if (frequency)
    tone(frequency, 0.31, frequency < 350 ? 0.032 : 0.06, "triangle");
}
