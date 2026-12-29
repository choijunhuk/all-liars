import test from "node:test";
import assert from "node:assert/strict";
import { create, solutions, deduce, holds, STEPS, josa } from "../src/rules.js";
import { CASES, daily } from "../src/cases.js";
import { seen, press, write, record, hint, about, cell } from "../src/notes.js";

const PER = 20, cases = STEPS.flatMap((_, level) => Array.from({ length: PER }, (_, i) => [level, create(i * 991 + level, level)]));
const story = CASES.map(([seed], level) => [level, create(seed, level)]), all = [...cases, ...story];
const week = Array.from({ length: 14 }, (_, i) => daily(new Date(2026, 11, 28 + i))).map((d) => [d.level, create(d.seed, d.level)]);

test("답은 언제나 하나뿐이고, 그 답이 범인이다", () => {
  for (const [level, c] of [...all, ...week]) { const s = solutions(c); assert.equal(s.length, 1, `${level}단계`); assert.equal(s[0].room.indexOf(c.room), c.culprit); }
});
test("모든 진술은 거짓이고, 뒤집은 사실은 모두 참이다", () => {
  for (const [, c] of all) for (const q of c.says) {
    assert.equal(q.is(c.truth), false, q.say); const f = q.fact, when = ([key, i]) => (key === "time" ? c.truth.time[i] : c.truth.time[c.truth.who[i]]);
    if (f.no) assert.ok(f.no.every((m) => !holds(c, ...m)), q.flip); if (f.yes) assert.ok(holds(c, ...f.yes), q.flip); if (f.among) assert.ok(f.among.some((m) => holds(c, ...m)), q.flip);
    if (f.late) assert.ok(when(f.late[0]) > when(f.late[1]), q.flip); if (f.near) assert.equal(Math.abs(when(f.near[0]) - when(f.near[1])), 1, q.flip); if (f.far) assert.notEqual(Math.abs(when(f.far[0]) - when(f.far[1])), 1, q.flip);
  }
});
test("모두 한마디씩은 하고, 빼도 되는 진술은 없다", () => {
  for (const [, c] of all) { assert.equal(new Set(c.says.map((q) => q.by)).size, c.n); c.says.forEach((_, k) => assert.ok(solutions({ ...c, says: c.says.filter((_, j) => j !== k) }).length > 1)); }
});
test("한마디로 범인이 드러나지 않는다", () => { for (const [, c] of all) assert.ok(!c.says.some((q) => q.fact.yes?.[0] === "room" && q.fact.yes[2] === c.room)); });
test("찍지 않고 풀린다: 추리의 모든 단계가 진실과 맞고, 마지막 단계가 범인을 가리킨다", () => {
  for (const [level, c] of all) {
    const proof = deduce(c); assert.ok(proof.length >= STEPS[level].steps && proof.length <= STEPS[level].most);
    for (const s of proof) for (const [key, i, j, v] of s.marks) assert.equal(holds(c, key, i, j), v === 2, s.why);
    assert.ok(proof.at(-1).marks.some(([key, i, j, v]) => key === "room" && i === c.culprit && j === c.room && v === 2));
  }
});
test("같은 씨앗은 같은 사건이고, 거짓말의 종류는 단계에 정한 것만 나온다", () => {
  for (const [level, c] of cases.slice(0, 40)) assert.ok(c.says.every((q) => STEPS[level].kinds.includes(q.kind)));
  assert.deepEqual(create(77, 6).says.map((q) => q.say), create(77, 6).says.map((q) => q.say)); assert.deepEqual(daily(new Date(2026, 11, 29)), daily(new Date(2026, 11, 29, 23, 59)));
  const kinds = new Set(cases.flatMap(([, c]) => c.says.map((q) => q.kind))); assert.equal(kinds.size, 15);
});
test("말에 어색한 조사가 없다", () => { assert.equal(josa("서재", "은", "는"), "서재는"); for (const [, c] of all) for (const q of c.says) assert.doesNotMatch(q.say + q.flip, /서재(은|이나|이 |과)|저가|저이|undefined|(현|윤|린|온)(는|가|와) /, q.say); });

test("수첩: ○를 옮기면 저절로 지워졌던 칸도 함께 풀린다", () => {
  let n = {}; n = write(n, 3, "room", 0, 0, 2); assert.equal(seen(n, 3, "room", 1, 0), 3); assert.equal(seen(n, 3, "room", 0, 2), 3);
  n = press(n, 3, "room", 0, 1); assert.equal(seen(n, 3, "room", 0, 1), 2); assert.equal(seen(n, 3, "room", 0, 0), 3); assert.equal(seen(n, 3, "room", 1, 0), 0); assert.equal(seen(n, 3, "room", 2, 0), 0);
  n = press(n, 3, "room", 0, 1); assert.deepEqual(n, {}); assert.equal(seen(n, 3, "time", 0, 0), 0);
});
test("수첩: 빈칸, ✕, ○ 순서로 돌고 직접 적은 ✕는 남는다", () => {
  let n = press({}, 4, "time", 2, 2); assert.equal(seen(n, 4, "time", 2, 2), 1); n = press(n, 4, "time", 2, 3); n = press(n, 4, "time", 2, 3); assert.equal(seen(n, 4, "time", 2, 3), 2); n = press(n, 4, "time", 2, 3); assert.equal(seen(n, 4, "time", 2, 2), 1);
});
test("귀띔을 따라 적기만 해도 모든 사건이 풀리고, 틀린 칸은 짚어 준다", () => {
  for (const [, c] of all) {
    let n = {}; for (const q of c.says) if (!about(c.n, q.fact).length) assert.fail(); let guard = 0;
    for (;;) { const h = hint(c, n, holds); if (h.done) break; assert.ok(h.step, "틀린 칸이 없어야 한다"); assert.ok(++guard < 40); for (const [key, i, j, v] of h.step.marks) if (v === 2 || !seen(n, c.n, key, i, j)) n = write(n, c.n, key, i, j, v); }
    assert.equal(seen(n, c.n, "room", c.culprit, c.room), 2);
    const bad = write({}, c.n, "room", c.culprit, c.room, 1); assert.deepEqual(hint(c, bad, holds).wrong, ["room", c.culprit, c.room]);
  }
});
test("뒤집은 진술이 수첩에 적는 칸은 모두 맞다", () => {
  for (const [, c] of all) { let n = {}; for (const q of c.says) n = record(n, c.n, q.fact); for (const [id, v] of Object.entries(n)) { const [key, i, j] = id.split(","); assert.equal(holds(c, key, +i, +j), v === 2); } assert.ok(cell("room", 0, 0)); }
});
