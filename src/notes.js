// 수첩과 고쳐 쓰기. 화면을 모른다.
import { KINDS, accuses, options, right } from "./rules.js";

// ---------- 고쳐 쓰기 ----------
// 고친 말은 { 낱말: 값 }이다. 값이 null이면 거짓이라고만 짚고 바른 낱말은 아직 비워 둔 것이다
/** 낱말을 짚는다. 거짓은 한 낱말뿐이라 다른 낱말을 짚으면 줄이 옮겨 간다. 범인이 둘 다 속이는 사건의 알리바이만 두 낱말을 함께 짚을 수 있고, 그때는 사건의 시각과 방이 된다 */
export function strike(c, q, draft, slot) {
  if (slot in draft) { const rest = Object.keys(draft).filter((k) => k !== slot); return rest.length ? { [rest[0]]: null } : {}; }
  if (c.bold && q.kind === "alibi" && Object.keys(draft).length) return { time: c.scene.time, room: c.scene.room };
  const can = options(c, q, slot); return { [slot]: can.length === 1 ? can[0] : null };
}
export const ready = (draft) => Object.keys(draft).length > 0 && Object.values(draft).every((v) => v !== null);
export const tag = (draft) => Object.keys(draft).sort().map((k) => `${k}:${draft[k]}`).join();

// ---------- 맞대기 ----------
// 무대에는 두 사람까지 선다. 외치려면 맞댄 두 사람의 알리바이를 모두 고쳐야 한다. 서로가 서로의 근거다
/** 그 사람이 스스로에 대해 한 말의 번호 */
export const main = (c, p) => c.says.findIndex((q) => q.by === p && (q.kind === "alibi" || q.kind === "act"));
/** 지금 그 낱말이 가리키는 값. 거짓으로 짚고 아직 고치지 않았으면 null */
export const now = (q, draft, slot) => (draft && slot in draft ? draft[slot] : q[slot]);
/** 두 사람의 말에서 같은 시각이나 같은 방을 말한 낱말끼리 잇는다. 고친 낱말은 고친 값으로 본다. 맞는 말인지는 알려 주지 않는다 */
export function threads(c, drafts, a, b) {
  if (a === null || b === null || a === undefined || b === undefined || !c.scene) return []; const of = (p) => c.says.flatMap((q, j) => (q.by === p ? ["time", "room"].filter((s) => s in q).map((slot) => ({ j, slot, v: now(q, drafts[j], slot) })) : [])).filter((x) => x.v !== null);
  return of(a).flatMap((x) => of(b).filter((y) => y.slot === x.slot && y.v === x.v).map((y) => ({ from: x, to: y, slot: x.slot, v: x.v })));
}
/** 외칠 수 있는가. ok, alone 혼자 섰음, open 덜 고친 말이 있음, clash 고친 알리바이가 아직 부딪힘, done 둘 다 이미 들통남 */
export function stance(c, drafts, caught, a, b) {
  const x = main(c, a), i = b === null ? -1 : main(c, b), fixed = (j) => caught.has(j) || ready(drafts[j] ?? {});
  if (!c.scene) return caught.has(x) ? "done" : fixed(x) ? "ok" : "open"; if (i < 0) return "alone"; if (caught.has(x) && caught.has(i)) return "done"; if (!fixed(x) || !fixed(i)) return "open";
  return ["time", "room"].some((s) => now(c.says[x], drafts[x], s) === now(c.says[i], drafts[i], s)) ? "clash" : "ok";
}
/** 이대로 외치면 어떻게 되는가. blame은 지목하는 사람 */
export function shout(c, drafts, a, b) {
  const on = [a, ...(b === null || !c.scene ? [] : [b])], js = on.map((p) => main(c, p)), hits = js.map((j) => right(c, c.says[j], drafts[j])), k = js.findIndex((j) => accuses(c, c.says[j], drafts[j]));
  return { js, hits, right: hits.every(Boolean), blame: k < 0 ? null : on[k], tag: js.map((j) => `${j}=${tag(drafts[j])}`).sort().join("|") };
}

/** 귀띔: 틀리게 고친 말이 있으면 그것부터, 없으면 아직 모르는 다음 단계. told는 이미 풀어 준 단계 */
export function hint(c, drafts, caught, told) {
  const wrong = c.says.findIndex((q, j) => { const d = drafts[j]; if (!d || caught.has(j)) return false; const f = KINDS[q.kind].fix(c, q, c.truth); return Object.entries(d).some(([k, v]) => !(k in f) || (v !== null && v !== f[k])); });
  if (wrong >= 0) return { wrong };
  const known = (s) => { const j = main(c, s.about), d = drafts[j]; return caught.has(j) || (d && ready(d) && right(c, c.says[j], d)) || (!s.sure && s.lie >= 0 && !!d && Object.keys(d).length > 0); };
  const k = c.proof.steps.findIndex((s, i) => !told.has(i) && !known(s)); return k < 0 ? { done: true } : { step: c.proof.steps[k], k };
}

// ---------- 수첩 ----------
// 손으로 적은 표시만 저장한다. notes는 { "room,0,1": 1 | 2 }. 1은 ✕, 2는 ○. 게임이 대신 적어 주는 칸은 없다
export const cell = (key, i, j) => `${key},${i},${j}`;
/** 누를 때마다 빈칸, ✕, ○ 순서로 바뀐다 */
export function press(notes, key, i, j) { const id = cell(key, i, j), next = { ...notes }, v = ((next[id] ?? 0) + 1) % 3; delete next[id]; if (v) next[id] = v; return next; }
