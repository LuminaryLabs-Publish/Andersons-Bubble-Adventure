// Shared pentatonic score. Gameplay always remains usable with the sound off.
const scales = [0, 2, 4, 7, 9, 12, 14, 16];
const notes = {
  jump: 440,
  pickup: 988,
  land: 154,
  respawn: 110,
  checkpoint: 740,
  victory: 1318,
  lock: 880,
};
export function melody() {
  let last = -1,
    beat = -1;
  return (g) => {
    if (g.paused || g.tick === last) return 0;
    last = g.tick;
    const n = g.selected ?? 0,
      b = Math.floor(last / (24 + n));
    const event = g.state.events.at(-1);
    if (event && notes[event.type]) return notes[event.type];
    if (beat === b || g.state.status !== "playing") return 0;
    beat = b;
    const note = scales[(b * (3 + 2 * (n % 3)) + (b >> 2) + n) % 8];
    return Math.round(123 * 2 ** ((n + note) / 12));
  };
}
