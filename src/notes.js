// 수첩과 고쳐 쓰기. 화면을 모른다.
import { KINDS, options, right } from "./rules.js";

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

/** 귀띔: 틀리게 고친 말이 있으면 그것부터, 없으면 아직 모르는 다음 단계. told는 이미 풀어 준 단계 */
export function hint(c, drafts, caught, told) {
  const wrong = c.says.findIndex((q, j) => { const d = drafts[j]; if (!d || caught.has(j)) return false; const f = KINDS[q.kind].fix(c, q, c.truth); return Object.entries(d).some(([k, v]) => !(k in f) || (v !== null && v !== f[k])); });
  if (wrong >= 0) return { wrong };
  const main = (p) => c.says.findIndex((q) => q.by === p && (q.kind === "alibi" || q.kind === "act"));
  const known = (s) => { const j = main(s.about), d = drafts[j]; return caught.has(j) || (d && ready(d) && right(c, c.says[j], d)) || (!s.sure && s.lie >= 0 && !!d && Object.keys(d).length > 0); };
  const k = c.proof.steps.findIndex((s, i) => !told.has(i) && !known(s)); return k < 0 ? { done: true } : { step: c.proof.steps[k], k };
}

// ---------- 수첩 ----------
// 손으로 적은 표시만 저장한다. notes는 { "room,0,1": 1 | 2 }. 1은 ✕, 2는 ○. 게임이 대신 적어 주는 칸은 없다
export const cell = (key, i, j) => `${key},${i},${j}`;
/** 누를 때마다 빈칸, ✕, ○ 순서로 바뀐다 */
export function press(notes, key, i, j) { const id = cell(key, i, j), next = { ...notes }, v = ((next[id] ?? 0) + 1) % 3; delete next[id]; if (v) next[id] = v; return next; }
