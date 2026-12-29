import test from "node:test";
import assert from "node:assert/strict";
import { slot, upgrade, dayBefore, streak, lampsAfter } from "../src/progress.js";
import { cross, seen, write } from "../src/notes.js";

test("하다 만 수사는 종류와 번호마다 따로 저장한다", () => {
  const names = [{ type: "case", no: 0 }, { type: "case", no: 4 }, { type: "daily", date: "2027-01-05" }, { type: "endless", run: 3 }].map(slot); assert.deepEqual(names, ["case0", "case4", "daily", "endless"]);
});
test("하나만 저장하던 예전 기록을 잃지 않는다", () => {
  const old = { done: { 0: 2 }, now: { mode: { type: "case", no: 3 }, notes: { "room,0,1": 1 } }, best: 5 }, d = upgrade(old);
  assert.deepEqual(d.now.case3, old.now); assert.equal(d.story, 3); assert.equal(d.best, 5); assert.deepEqual(upgrade(d), d); assert.deepEqual(upgrade({ now: null }).now, {});
});
test("연속 기록은 사건의 날짜로 세어 자정을 넘겨도 이어진다", () => {
  assert.equal(dayBefore("2027-03-01"), "2027-02-28"); assert.equal(dayBefore("2027-01-01"), "2026-12-31");
  assert.equal(streak({ day: "2027-01-04", streak: 4 }, "2027-01-05"), 5); assert.equal(streak({ day: "2027-01-03", streak: 4 }, "2027-01-05"), 1); assert.equal(streak({ day: "2027-01-05", streak: 4 }, "2027-01-05"), 4); assert.equal(streak({ day: "", streak: 0 }, "2027-01-05"), 1);
});
test("끝없는 수사는 세 건마다 등불을 하나 되찾는다", () => { assert.equal(lampsAfter(1, 2), 1); assert.equal(lampsAfter(1, 3), 2); assert.equal(lampsAfter(2, 3), 2); });
test("틀린 지목으로 지워진 사람은 되돌려도 ✕로 남는다", () => {
  const before = write({}, 3, "room", 1, 2, 2), n = cross(before, 3, new Set([1]), 2); assert.equal(seen(n, 3, "room", 1, 2), 1); assert.equal(seen(n, 3, "room", 0, 2), 0); assert.deepEqual(cross(n, 3, [1], 2), n);
});
