const game = Bubbly.createGame();
const started = Date.now();
for (let i = 0; i < 300; i++)
  game.step(Bubbly.step, {
    x: 1,
    y: 0,
    jump: [24, 79, 137, 191, 246].includes(i),
  });
const { status, jumps, score, respawns, checkpoint, position } = game.state;
console.log(
  JSON.stringify({
    status,
    jumps,
    score,
    respawns,
    checkpoint,
    position,
    ms: Date.now() - started,
  }),
);
if (
  status !== "won" ||
  jumps !== 5 ||
  score !== 3 ||
  respawns !== 0 ||
  checkpoint !== "flag"
)
  throw Error("Gameplay divergence");
