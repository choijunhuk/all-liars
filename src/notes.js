// 수첩: 직접 적은 표시만 저장하고, ○ 때문에 저절로 지워지는 칸은 볼 때마다 새로 계산한다. 화면을 모른다.
// notes는 { "room,0,1": 1 | 2 }. 1은 ✕, 2는 ○
export const cell = (key, i, j) => `${key},${i},${j}`;

/** 화면에 보일 값. 0 빈칸, 1 직접 적은 ✕, 2 ○, 3 저절로 지워진 칸 */
export function seen(notes, n, key, i, j) {
  const own = notes[cell(key, i, j)] ?? 0; if (own === 2) return 2;
  for (let q = 0; q < n; q++) if ((q !== j && notes[cell(key, i, q)] === 2) || (q !== i && notes[cell(key, q, j)] === 2)) return 3;
  return own;
}
/** 칸에 값을 적는다. ○는 한 줄에 하나뿐이라 같은 줄의 다른 ○는 지운다 */
export function write(notes, n, key, i, j, v) {
  const next = { ...notes }; delete next[cell(key, i, j)];
  if (v === 2) for (let q = 0; q < n; q++) { if (next[cell(key, i, q)] === 2) delete next[cell(key, i, q)]; if (next[cell(key, q, j)] === 2) delete next[cell(key, q, j)]; }
  if (v) next[cell(key, i, j)] = v;
  return next;
}
/** 누를 때마다 빈칸, ✕, ○ 순서로 바뀐다. 저절로 지워진 칸을 누르면 ○를 그리로 옮긴다 */
export const press = (notes, n, key, i, j) => write(notes, n, key, i, j, [1, 2, 0, 2][seen(notes, n, key, i, j)]);

/** 뒤집은 진술에서 바로 알 수 있는 칸을 적는다 */
export function record(notes, n, fact) {
  const all = [...Array(n).keys()];
  if (fact.yes) return write(notes, n, ...fact.yes, 2);
  const out = fact.no ?? (fact.among ? all.filter((j) => !fact.among.some((m) => m[2] === j)).map((j) => [fact.among[0][0], fact.among[0][1], j]) : []);
  return out.reduce((s, m) => write(s, n, ...m, 1), notes);
}
/** 진술이 말하는 칸들. 마우스를 올리면 수첩에서 밝혀 준다 */
export function about(n, fact) {
  if (fact.yes) return [fact.yes]; if (fact.no) return fact.no; if (fact.among) return fact.among;
  return (fact.late ?? fact.near ?? fact.far).flatMap(([key, i]) => [...Array(n).keys()].map((j) => [key, i, j]));
}
/** 귀띔: 틀리게 적은 칸이 있으면 그것부터, 없으면 아직 적지 않은 다음 단계 */
export function hint(c, notes, holds) {
  for (const [id, v] of Object.entries(notes)) { const [key, i, j] = id.split(","); if ((v === 2) !== holds(c, key, +i, +j)) return { wrong: [key, +i, +j] }; }
  const step = c.proof.find((s) => s.marks.some(([key, i, j, v]) => { const now = seen(notes, c.n, key, i, j); return v === 2 ? now !== 2 : !now; }));
  return step ? { step } : { done: true };
}
/** 범인이 아닌 것으로 드러난 사람의 ✕. 되돌리기를 해도 남는다 */
export const cross = (notes, n, out, room) => [...out].reduce((s, i) => (s[cell("room", i, room)] === 1 ? s : write(s, n, "room", i, room, 1)), notes);
