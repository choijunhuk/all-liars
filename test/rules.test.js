import test from "node:test";
import assert from "node:assert/strict";
import { create, solutions, fromAlibis, deduce, options, right, accuses, KINDS, STEPS, PEOPLE } from "../src/rules.js";
import { CASES, story, daily, endless } from "../src/cases.js";
import { speak, plain, confess, word, EXCUSE, REACT, MISS, LAST } from "../src/voices.js";

const PER = 25, made = STEPS.flatMap((_, level) => Array.from({ length: PER }, (_, i) => [level, create(i * 991 + level, level)]));
const cases = CASES.map((_, no) => story(no)), week = Array.from({ length: 14 }, (_, i) => daily(new Date(2026, 11, 28 + i))).map((d) => create(d.seed, d.level));
const all = [...cases, ...made.map((m) => m[1]), ...week], scened = all.filter((c) => c.scene);
const swap = (q, d) => ({ ...q, ...d });
/** 규칙 코드와 따로, 말이 글자 그대로 참인지 본다 */
const literal = (c, q) => {
  const { time: T, room: R } = c.truth, lie = (p) => { const a = c.says.find((x) => x.kind === "alibi" && x.by === p); return a.time !== T[p] ? 0 : 1; };
  return { act: () => (c.culprit === q.by) === !!q.act, alibi: () => T[q.by] === q.time && R[q.by] === q.room, place: () => R[q.who] === q.room, clock: () => T[q.who] === q.time, seen: () => T[q.who] === q.time && R[q.who] === q.room, order: () => (q.dir ? T[q.by] > T[q.who] : T[q.by] < T[q.who]), topic: () => lie(q.who) === q.topic, alike: () => (lie(q.one) === lie(q.who)) === !q.alike }[q.kind]();
};

test("답은 언제나 하나뿐이고, 그 답이 범인이다", () => { for (const c of all) { const s = solutions(c); assert.equal(s.length, 1); assert.equal(s[0].culprit, c.culprit); if (c.scene) assert.deepEqual([c.truth.time[c.culprit], c.truth.room[c.culprit]], [c.scene.time, c.scene.room]); } });
test("모든 말은 거짓이고, 정한 만큼의 낱말만 고치면 참이 된다. 고치는 방법도 하나뿐이다", () => {
  for (const c of all) for (const q of c.says) {
    assert.equal(literal(c, q), false, plain(q)); const f = KINDS[q.kind].fix(c, q, c.truth), both = c.bold && q.kind === "alibi" && q.by === c.culprit;
    assert.equal(Object.keys(f).length, both ? 2 : 1); assert.ok(literal(c, swap(q, f)), plain(q)); assert.ok(right(c, q, f)); assert.equal(accuses(c, q, f), ["alibi", "act"].includes(q.kind) && q.by === c.culprit);
    const ways = KINDS[q.kind].slots.flatMap((s) => options(c, q, s).filter((v) => literal(c, swap(q, { [s]: v })))); assert.equal(ways.length, both ? 0 : 1, plain(q));
  }
});
test("찍지 않고 풀린다: 한 사람이나 두 사람의 말만 맞대는 추론과 짧은 가정만으로 모든 말을 고칠 수 있다", () => {
  for (const c of scened) {
    const p = deduce(c); assert.ok(p); assert.deepEqual(p.found, { time: c.truth.time, room: c.truth.room });
    for (const s of p.all) { const t = c.truth.time[s.about], r = c.truth.room[s.about], a = c.says.find((q) => q.kind === "alibi" && q.by === s.about); if (s.lie >= 0) assert.equal(s.lie, t !== a.time && r !== a.room ? 2 : t !== a.time ? 0 : 1, s.why); }
    assert.equal(p.steps.at(-1).about, c.culprit); assert.ok(p.steps.at(-1).sure); assert.equal(p.score, p.steps.reduce((x, s) => x + s.cost, 0));
  }
  for (const [level, c] of made) assert.ok(c.proof.all.every((s) => s.cost <= STEPS[level].chain + 1), "가정은 정한 길이 안에서 끝난다");
});
test("난이도는 범인까지 드는 추론의 양이고, 뒤로 갈수록 커진다", () => {
  for (const [level, c] of made) assert.ok(c.proof.score >= STEPS[level].score[0] && c.proof.score <= STEPS[level].score[1]);
  const mean = STEPS.map((_, l) => made.filter((m) => m[0] === l).reduce((a, m) => a + m[1].proof.score, 0) / PER); for (const k of [2, 4, 6, 8, 9]) assert.ok(mean[k] > mean[k - 2], `${k + 1}단계`);
});
test("모두 알리바이를 대고, 만든 사건에 빼도 되는 말은 없다", () => {
  for (const c of scened) assert.equal(c.says.filter((q) => q.kind === "alibi").length, c.n);
  for (const c of [...made.map((m) => m[1]), ...week, ...cases.slice(1)]) c.says.forEach((q, k) => { if (q.kind !== "alibi") assert.ok(solutions(c, c.says.filter((_, j) => j !== k)).length > 1, plain(q)); });
});
test("빠른 풀이는 모든 경우를 늘어놓은 것과 같다", () => { const key = (w) => `${w.time}|${w.room}`; for (const c of scened.slice(0, 80)) assert.deepEqual(fromAlibis(c).map(key).sort(), solutions(c, c.says.filter((q) => q.kind === "alibi")).map(key).sort()); });

test("첫 사건: 가져갔다는 두 사람이 결백하고, 안 가져갔다는 사람이 범인이다. 낱말마다 고칠 길이 하나라 틀릴 수 없다", () => { const c = cases[0]; assert.deepEqual(c.says.map((q) => q.act), [1, 1, 0]); assert.equal(c.culprit, 2); for (const q of c.says) assert.equal(options(c, q, "act").length, 1); });
test("둘째 사건: 사건의 시각이나 방을 말한 사람은 하나뿐이고, 그 사람이 범인이다", () => { const c = cases[1], s = c.says.filter((q) => q.kind === "alibi" && (q.time === c.scene.time || q.room === c.scene.room)); assert.deepEqual(s.map((q) => q.by), [c.culprit]); });
test("셋째 사건: 같은 시각을 댄 두 사람을 가르려면 다른 사람의 말부터 풀어야 한다", () => { const c = cases[2]; assert.equal(c.says.filter((q) => q.kind === "alibi" && q.time === c.scene.time).length, 2); assert.ok(new Set(c.proof.steps.map((s) => s.about)).size >= 2); });
test("넷째 사건: 똑같은 알리바이 둘만으로 범인이 드러난다", () => { const c = cases[3], [a, b] = c.says.filter((q) => q.kind === "alibi"); assert.deepEqual([a.time, a.room], [b.time, b.room]); assert.equal(c.proof.steps.length, 1); assert.ok(fromAlibis(c).every((w) => w.culprit === c.culprit)); });
test("다섯째 사건: 거짓말에 대한 거짓말을 풀어야 범인이 정해진다", () => { const c = cases[4]; assert.ok(new Set(solutions(c, c.says.filter((q) => q.kind !== "topic")).map((w) => w.culprit)).size > 1); assert.ok(c.proof.steps.some((s) => s.say.some((j) => c.says[j].kind === "topic"))); });
test("첫 다섯 사건은 세 걸음 안에 풀려 수첩이 필요 없고, 여섯째부터 새 말이 섞인다", () => { for (const c of cases.slice(0, 5)) assert.ok(c.proof.score <= 3); assert.ok(cases[5].says.some((q) => q.kind === "seen")); assert.ok(cases[6].says.some((q) => q.kind === "alike")); assert.equal(cases[7].n, 5); assert.ok(cases[8].bold && cases[11].bold); });
test("열두 사건의 답은 바뀌지 않는다", () => assert.deepEqual(cases.map((c) => PEOPLE[c.culprit]), ["하린", "도현", "서윤", "하린", "도현", "서윤", "민재", "가온", "서윤", "가온", "도현", "민재"]));
test("같은 씨앗은 같은 사건이고, 끝없는 수사는 마지막 단계에서 멈춘다", () => { for (const [level, c] of made.slice(0, 60)) assert.ok(level >= 0 && c); assert.deepEqual(create(7, 4).says, create(7, 4).says); assert.equal(endless(0, 9), 0); assert.equal(endless(40, 9), 9); });

test("다섯 사람의 말투는 모두 다르고, 짚을 수 있는 낱말은 규칙과 같다", () => {
  for (const c of all) for (const q of c.says) { const parts = speak(q); assert.deepEqual(parts.filter((x) => x.slot).map((x) => x.slot).sort(), [...KINDS[q.kind].slots].sort()); assert.doesNotMatch(plain(q), /[{}·→—]|undefined/); }
  const same = PEOPLE.map((_, by) => plain({ by, kind: "alibi", time: 0, room: 0 })); assert.equal(new Set(same).size, 5);
  for (const list of [EXCUSE.flat(), REACT.flat(), MISS]) assert.equal(new Set(list).size, list.length);
  assert.doesNotMatch([EXCUSE, REACT, MISS, LAST].flat(3).join(""), /[·→—]/);
});
test("고친 낱말에 조사가 따라간다", () => {
  const text = (q, d) => speak(q, d).map((x) => (x.slot && x.slot in d ? word(q.by, x.slot, d[x.slot]) : x.text)).join("");
  const q = { by: 0, kind: "seen", time: 0, room: 1, who: 1 }; assert.equal(plain(q), "8시에 주방에서 도현 씨를 봤답니다."); assert.equal(text(q, { who: 2 }), "8시에 주방에서 하린 양을 봤답니다.");
  assert.equal(text({ by: 2, kind: "order", who: 0, dir: 0 }, { dir: 1 }), "제가 서윤 부인보다 나중이었어요.");
});
test("들킨 사람은 진짜 있던 방을 털어놓는다", () => { for (const c of scened) for (const q of c.says) { const f = KINDS[q.kind].fix(c, q, c.truth), t = confess(q, f); assert.ok(t); if (q.kind === "alibi" && f.room !== undefined) assert.ok(t.startsWith(["서재", "주방", "온실", "다락", "거실"][f.room]), t); } });
