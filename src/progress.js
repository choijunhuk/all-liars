// 저장한 진행을 다루는 규칙. 화면을 모른다
/** 하다 만 수사를 넣어 두는 칸. 정해진 사건은 번호마다, 오늘의 사건과 끝없는 수사는 하나씩 */
export const slot = (mode) => (mode.type === "case" ? `case${mode.no}` : mode.type);
/** 예전 기록을 옮긴다. 해결한 사건, 연속 기록, 최고 기록은 그대로 두고, 표를 채우던 때의 하다 만 수사는 사건이 달라졌으니 새로 연다. 끝없는 수사는 이어 온 횟수와 등불을 지킨다. 해 본 사람에게는 renew를 남겨 바뀐 규칙을 첫 사건부터 다시 만나게 한다 */
export function upgrade(d) {
  if (d.v === 3) return d; const now = !d.now ? {} : d.now.mode ? { [slot(d.now.mode)]: d.now } : d.now, run = now.endless;
  return { ...d, v: 3, renew: Object.keys(d.done ?? {}).length > 0 || Object.keys(now).length > 0, story: d.now?.mode?.no ?? d.story ?? 0, now: run?.mode ? { endless: { mode: { ...run.mode, level: undefined }, chances: run.chances ?? 2 } } : {} };
}
/** "2027-01-05"의 하루 전 */
export function dayBefore(date) { const [y, m, d] = date.split("-").map(Number); return new Date(y, m - 1, d - 1).toLocaleDateString("sv-SE"); }
/** 사건의 날짜로 센다. 자정을 넘겨 풀어도 이어진다 */
export const streak = (s, date) => (s.day === date ? s.streak : s.day === dayBefore(date) ? s.streak + 1 : 1);
/** 끝없는 수사에서 다음 사건으로 넘어갈 때 남는 등불. 세 건마다 하나 되찾는다 */
export const lampsAfter = (chances, solved) => Math.min(2, chances + (solved % 3 === 0 ? 1 : 0));
