import test from "node:test";
import assert from "node:assert/strict";
import { slot, upgrade, dayBefore, streak, lampsAfter } from "../src/progress.js";
import { strike, ready, tag, hint, press } from "../src/notes.js";
import { story } from "../src/cases.js";
import { KINDS } from "../src/rules.js";

test("하다 만 수사는 종류와 번호마다 따로 저장한다", () => {
  const names = [{ type: "case", no: 0 }, { type: "case", no: 4 }, { type: "daily", date: "2027-01-05" }, { type: "endless", run: 3 }].map(slot); assert.deepEqual(names, ["case0", "case4", "daily", "endless"]);
});
test("표를 채우던 때의 기록을 옮겨도 해결한 사건, 연속 기록, 최고 기록, 끝없는 수사가 남는다", () => {
  const old = { done: { 0: 2, 3: 1 }, now: { case4: { mode: { type: "case", no: 4 }, notes: {} }, endless: { mode: { type: "endless", run: 6, seed: 9, level: 8, thing: "악보" }, chances: 1, flipped: [] } }, story: 4, day: "2027-01-04", streak: 3, best: 7 }, d = upgrade(old);
  assert.deepEqual([d.done, d.story, d.day, d.streak, d.best, d.renew], [old.done, 4, old.day, 3, 7, true]); assert.equal(d.now.case4, undefined); assert.equal(d.now.endless.mode.run, 6); assert.equal(d.now.endless.chances, 1); assert.equal(d.now.endless.mode.level, undefined); assert.equal(upgrade(d), d);
});
test("하나만 저장하던 더 예전 기록과 새로 온 사람도 옮긴다", () => {
  const d = upgrade({ done: { 0: 2 }, now: { mode: { type: "case", no: 3 }, notes: {} }, best: 5 }); assert.equal(d.story, 3); assert.equal(d.best, 5); assert.deepEqual(d.now, {});
  assert.equal(upgrade({ done: {}, now: {} }).renew, false); assert.deepEqual(upgrade({ now: null }).now, {});
});
test("연속 기록은 사건의 날짜로 세어 자정을 넘겨도 이어진다", () => {
  assert.equal(dayBefore("2027-03-01"), "2027-02-28"); assert.equal(dayBefore("2027-01-01"), "2026-12-31");
  assert.equal(streak({ day: "2027-01-04", streak: 4 }, "2027-01-05"), 5); assert.equal(streak({ day: "2027-01-03", streak: 4 }, "2027-01-05"), 1); assert.equal(streak({ day: "2027-01-05", streak: 4 }, "2027-01-05"), 4); assert.equal(streak({ day: "", streak: 0 }, "2027-01-05"), 1);
});
test("끝없는 수사는 세 건마다 등불을 하나 되찾는다", () => { assert.equal(lampsAfter(1, 2), 1); assert.equal(lampsAfter(1, 3), 2); assert.equal(lampsAfter(2, 3), 2); });

test("다른 낱말을 짚으면 줄이 옮겨 가고, 다시 짚으면 지워진다", () => {
  const c = story(1), q = c.says[0], a = strike(c, q, {}, "time"); assert.deepEqual(a, { time: null }); assert.equal(ready(a), false); assert.deepEqual(strike(c, q, a, "room"), { room: null }); assert.deepEqual(strike(c, q, a, "time"), {}); assert.ok(ready({ time: 1 })); assert.equal(ready({}), false);
  assert.deepEqual(strike(c, { by: 0, kind: "order", who: 1, dir: 0 }, {}, "dir"), { dir: 1 }, "고를 것이 하나면 바로 고쳐진다");
});
test("범인이 둘 다 속이는 사건에서 두 낱말을 짚으면 사건의 시각과 방이 된다", () => { const c = story(8), q = c.says.find((x) => x.kind === "alibi"), d = strike(c, q, { time: null }, "room"); assert.deepEqual(d, { time: c.scene.time, room: c.scene.room }); assert.deepEqual(strike(c, q, d, "time"), { room: null }); });
test("귀띔은 잘못 고친 말부터, 그다음은 모르는 첫 단계를 짚고, 끝까지 가면 멈춘다", () => {
  for (let no = 0; no < 12; no++) {
    const c = story(no), told = new Set(); let n = 0, h; while ((h = hint(c, {}, new Set(), told)).step) { assert.equal(h.k, n++); told.add(h.k); } assert.ok(h.done); assert.equal(n, c.proof.steps.length);
    const fixes = Object.fromEntries(c.says.map((q, j) => [j, KINDS[q.kind].fix(c, q, c.truth)])), left = hint(c, fixes, new Set(), new Set()); assert.ok(left.done, "다 고쳤으면 알려 줄 것이 없다");
    const q = c.says[0], [s] = KINDS[q.kind].slots, bad = Object.keys(fixes[0]).length === 1 && Object.keys(fixes[0])[0] === s && KINDS[q.kind].slots[1]; if (bad) assert.equal(hint(c, { 0: { [bad]: null } }, new Set(), new Set()).wrong, 0);
  }
});
test("수첩은 손으로 적은 것만 남는다", () => { let n = press({}, "room", 0, 1); assert.deepEqual(n, { "room,0,1": 1 }); n = press(n, "room", 0, 1); assert.deepEqual(n, { "room,0,1": 2 }); assert.deepEqual(press(n, "room", 0, 1), {}); assert.equal(tag({ room: 1, time: 2 }), tag({ time: 2, room: 1 })); });
