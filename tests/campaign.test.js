import { writeFileSync } from "node:fs";
import { campaign, readSave, nodeAt } from "../src/campaign.js";
import assert from "node:assert/strict";
import test from "node:test";
import { courses } from "../src/courses.js";
import { padX } from "../src/encounters.js";
test("representative levels across all ten worlds complete with ordinary movement", () => {
  const routes = [];
  for (const c of courses.filter((course, i) => i % 10 === 0 || i % 10 === 9)) {
    let save = JSON.stringify({ version: 2, cleared: c.number - 1 });
    const route = [];
    routes.push(route);
    const app = campaign(save, (s) => {
      save = s;
    });
    assert.equal(app.selected, c.number - 1);
    assert.equal(app.open(c.number - 1), true);
    const g = app.level,
      s = g.state;
    let jump = false;
    for (let i = 0; i < 2500 && s.status === "playing"; i++) {
      const [x, y] = s.position;
      const shelf = c.shelves
        .slice(0, 11)
        .find(
          ([l, t, w]) =>
            x >= l - 0.2 && x <= l + w + 0.2 && Math.abs(y - t - 0.46) < 0.14,
        );
      let dir = 1,
        j = false;
      if (s.grounded && shelf) {
        let a = g.actors.actors.find(
          (a) => a.deck === c.shelves.indexOf(shelf),
        );
        j = x > shelf[0] + shelf[2] - 1.7 && shelf !== c.shelves[10];
        if (a && !c.boss && a.deck === 10) j = x > a.x - 2.4 && x < a.x;
        if (a && a.deck !== 10) j = x > shelf[0] + (a.id === 21 ? 2.25 : 2.56);
      }
      const b = g.actors.actors[4];
      if (c.boss && x > b.x - 5 && !g.actors.cleared()) {
        const diff = padX(b, b.next) - x;
        dir = Math.abs(diff) < 0.65 ? 0 : Math.sign(diff);
        if (s.grounded && Math.abs(diff) < 1.6 && !b.active) j = true;
      }
      if (x > c.finish) dir = -1;
      if (jump) j = false;
      jump = j;
      route.push([dir, Number(j)]);
      app.update(1 / 60, { x: dir, jump: j });
      if (i % 25 === 0) assert.ok(app.draw(null).every(Number.isFinite));
    }
    console.log(
      c.name,
      s.status,
      s.score,
      s.respawns,
      g.tick,
      g.actors.completed,
    );
    assert.equal(s.status, "won", c.name);
    assert.equal(s.score, 3);
    assert.ok(g.actors.cleared());
    assert.equal(readSave(save), c.number);
    for (let i = 0; i < 36; i++) app.update(1 / 60, {});
    app.update(1 / 60, { jump: true });
    assert.equal(app.state.status, "map");
  }
  assert.equal(campaign(save).cleared, 100);
  if (process.env.LAGOON_TRACE) writeFileSync(process.env.LAGOON_TRACE, JSON.stringify(routes));
});
test("corrupt progress survives session and a held selection never jumps", () => {
  const app = campaign("{", () => assert.fail("invalid save overwritten"));
  assert.ok(app.saveError);
  app.update(0, { jump: true });
  for (let i = 0; i < 5; i++) app.update(1 / 60, { jump: true });
  assert.equal(app.state.jumps, 0);
  assert.equal(app.open(9), false);
  assert.equal(readSave('{"version":1,"cleared":11}'), null);
});
import { names } from "../src/courses.js";
import { encounters } from "../src/encounters.js";
import { stage } from "../src/scene/stage.js";
test("50 distinct IDs and complete four-phase cycles near each encounter", () => {
  assert.equal(new Set(names).size, 50);
  assert.deepEqual(
    [...new Set(courses.flatMap((c) => c.actors.map((a) => a.id)))].sort((a,b) => a-b),
    Array.from({ length: 50 }, (_, i) => i + 1),
  );
  assert.ok(courses.every((c) => new Set(c.actors.map((a) => a.id)).size === 5));
  for (const c of courses) {
    for (const def of c.actors) {
      const e = encounters(c),
        a = e.actors.find((a) => a.id === def.id),
        phases = new Set();
      const mock = {
        state: { position: [def.x, 20], events: [], grounded: false },
      };
      for (let i = 0; i < 180; i++) {
        e.advance(mock, 0);
        phases.add(a.phase);
        assert.ok(Number.isFinite(a.px + a.py));
      }
      assert.equal(phases.size, 4);
      mock.state.position[0] = -99;
      e.advance(mock, 0);
      assert.equal(a.visible, false);
    }
  }
});
test("enemy contact uses Engine recovery and grants a protected retry", () => {
  const g = stage({
    ...courses[0],
    actors: [{ id: 1, x: 1.5, top: 1, deck: 0 }],
  });
  for (let i = 0; i < 120; i++) g.update(1 / 60, {});
  assert.equal(g.state.respawns, 1);
  assert.ok(g.actors.grace > 0);
  g.reset();
  assert.equal(g.state.respawns, 0);
  assert.equal(g.actors.grace, 0);
});

test("world map supports vertical selection and v1 save compatibility",()=>{const app=campaign('{"version":2,"cleared":10}');app.update(0,{y:-1});assert.equal(app.selected,20);assert.equal(app.open(20),false);assert.equal(readSave('{"version":1,"cleared":10}'),10);assert.equal(readSave('{"version":2,"cleared":100}'),100);});
