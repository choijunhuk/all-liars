// 모두 거짓말: 사건을 만들고, 답이 하나뿐인지 직접 풀어 보고 내보낸다.
// 사람마다 방 하나, 시각 하나, 방과 시각은 겹치지 않는다. 진술은 전부 거짓이다.
export function random(seed) { // 같은 씨앗이면 같은 판
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const PEOPLE = ["서윤", "도현", "하린", "민재", "가온"], ROOMS = ["서재", "주방", "온실", "다락", "거실"], TIMES = ["8시", "9시", "10시", "11시", "12시"];
const perms = (n) => { const out = []; const go = (a, left) => { if (!left.length) out.push(a); left.forEach((x, i) => go([...a, x], [...left.slice(0, i), ...left.slice(i + 1)])); }; go([], [...Array(n).keys()]); return out; };
const cache = {};
function worlds(n) { return cache[n] ??= perms(n).flatMap((room) => perms(n).map((time) => ({ room, time }))); }
const eun = (w) => ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? "은" : "는"), i = (w) => ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? "이" : "가");

/** 진술 종류. is(세계)는 말한 내용이 참인지, say는 말한 문장, flip은 뒤집은 사실 */
function make(rnd, n, by) {
  const pick = (k) => Math.floor(rnd() * k), who = (not) => { let p; do p = pick(n); while (p === not); return p; };
  const me = rnd() < .4, a = me ? by : who(by), A = me ? "나" : PEOPLE[a], N = PEOPLE[a], r = pick(n), t = pick(n), b = who(a), B = b === by ? "나" : PEOPLE[b];
  const S = A === "나" ? "저는" : A + eun(A);
  const K = [
    () => ({ is: (w) => w.room[a] === r, say: `${S} ${ROOMS[r]}에 있었어요.`, flip: `${N}: ${ROOMS[r]} 아님`, mark: ["room", a, r, false] }),
    () => ({ is: (w) => w.time[a] === t, say: `${S} ${TIMES[t]}에 움직였어요.`, flip: `${N}: ${TIMES[t]} 아님`, mark: ["time", a, t, false] }),
    () => ({ is: (w) => w.room[a] !== r, say: `${S} ${ROOMS[r]}에는 가지 않았어요.`, flip: `${N}: ${ROOMS[r]}`, mark: ["room", a, r, true], hard: 3 }),
    () => ({ is: (w) => w.time[a] !== t, say: `${S} ${TIMES[t]}에는 움직이지 않았어요.`, flip: `${N}: ${TIMES[t]}`, mark: ["time", a, t, true], hard: 3 }),
    () => ({ is: (w) => w.time[a] < w.time[b], say: `${S} ${B === "나" ? "저" : B}보다 먼저 움직였어요.`, flip: `${N}${i(N)} ${PEOPLE[b]}보다 늦음` }),
    () => ({ is: (w) => w.time[a] > w.time[b], say: `${S} ${B === "나" ? "저" : B}보다 늦게 움직였어요.`, flip: `${N}${i(N)} ${PEOPLE[b]}보다 먼저` }),
    () => ({ is: (w) => w.time[w.room.indexOf(r)] !== t, say: `${ROOMS[r]}에 간 사람은 ${TIMES[t]}에 움직이지 않았어요.`, flip: `${ROOMS[r]}에 간 사람은 ${TIMES[t]}` , hard: 2 }),
    () => ({ is: (w) => w.time[w.room.indexOf(r)] === t, say: `${ROOMS[r]}에 간 사람은 ${TIMES[t]}에 움직였어요.`, flip: `${ROOMS[r]}에 간 사람은 ${TIMES[t]} 아님` }),
  ];
  return { by, ...K[pick(K.length)]() };
}

/** level 0부터. 사람 수와 직접적인 단서의 비율이 달라진다 */
export function create(seed, level) {
  const n = level < 2 ? 3 : level < 6 ? 4 : 5, rnd = random(seed), all = worlds(n), plain = level < 1 ? 2 : level < 4 ? 1 : 0;
  for (let round = 0; round < 400; round++) {
    const truth = all[Math.floor(rnd() * all.length)];
    let left = all, says = [], direct = 0;
    for (let tries = 0; tries < 500 && left.length > 1; tries++) {
      const c = make(rnd, n, says.length % n);
      if (c.is(truth) || (c.hard === 3 && direct >= plain) || says.some((q) => q.flip === c.flip)) continue;
      const next = left.filter((w) => !c.is(w));
      if (next.length === left.length || (left.length > 6 && next.length > left.length * .86)) continue;
      if (c.hard === 3) direct++;
      left = next; says.push(c);
      if (says.length > n * 3) break;
    }
    if (left.length !== 1) continue;
    for (let k = says.length - 1; k >= 0; k--) { const rest = says.filter((_, j) => j !== k); if (all.filter((w) => rest.every((c) => !c.is(w))).length === 1) says = rest; } // 없어도 되는 말은 뺀다
    if (says.length > n * 2 || new Set(says.map((c) => c.by)).size < n) continue; // 모두 한마디씩은 한다
    const open = [...Array(n).keys()].filter((q) => level < 1 || !says.some((c) => c.mark?.[3] && c.mark[0] === "room" && c.mark[2] === q)); // 한마디로 끝나는 방은 피한다
    if (!open.length) continue;
    const room = open[Math.floor(rnd() * open.length)];
    return { n, says: says.sort((a, b) => a.by - b.by), truth, room, culprit: truth.room.indexOf(room) };
  }
  return create(seed + 1, level);
}
export const solutions = (c) => worlds(c.n).filter((w) => c.says.every((q) => !q.is(w)));
