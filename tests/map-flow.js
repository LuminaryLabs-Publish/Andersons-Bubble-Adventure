check(d.status === "map", "world map");
async function capture(id) {
  await fetch("/" + id, {
    method: "POST",
    body: await new Promise((r) => c.toBlob(r, "image/jpeg", 0.96)),
  });
}
await capture(800);
down("Space");
advance();
up("Space");
advance();
check(d.status === "playing" && +d.jumps === 0, "entry consumes selection");
down("ArrowRight");
for (let j = 0; j < 18; j++) advance();
up("ArrowRight");
down("Space");
advance();
up("Space");
for (let j = 0; j < 12; j++) advance();
check(+d.jumps === 1, "campaign jump");
await capture(801);
down("KeyM");
advance();
up("KeyM");
check(d.status === "map", "map return");
advance();
down("Space");
advance();
up("Space");
advance();
Object.assign(report, d);
