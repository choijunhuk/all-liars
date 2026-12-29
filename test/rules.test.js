import test from "node:test";
import assert from "node:assert/strict";
import { create, solutions } from "../src/rules.js";
const cases = Array.from({ length: 9 }, (_, level) => Array.from({ length: 60 }, (_, i) => [level, create(i * 991 + level, level)])).flat();

test("답은 언제나 하나뿐이고, 그 답이 범인이다", () => {
  for (const [level, c] of cases) { const s = solutions(c); assert.equal(s.length, 1, `${level}단계`); assert.equal(s[0].room.indexOf(c.room), c.culprit); }
});
test("모든 진술은 거짓이다", () => { for (const [, c] of cases) for (const q of c.says) assert.equal(q.is(c.truth), false, q.say); });
test("모두 한마디씩은 하고, 빼도 되는 진술은 없다", () => {
  for (const [, c] of cases) {
    assert.equal(new Set(c.says.map((q) => q.by)).size, c.n);
    c.says.forEach((_, k) => assert.ok(solutions({ ...c, says: c.says.filter((_, j) => j !== k) }).length > 1));
  }
});
test("두 번째 사건부터는 한마디로 범인이 드러나지 않는다", () => {
  for (const [level, c] of cases) if (level) assert.ok(!c.says.some((q) => q.mark?.[3] && q.mark[0] === "room" && q.mark[2] === c.room));
});
