// 모두 거짓말: 사건을 만들고, 답이 하나뿐이고 찍지 않고 풀리는지 직접 풀어 본 뒤에만 내보낸다. 화면을 모른다.
// 사람마다 방 하나, 시각 하나이고 서로 겹치지 않는다. 진술은 전부 거짓이다.
export function random(seed) { // 같은 씨앗이면 같은 판
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const PEOPLE = ["서윤", "도현", "하린", "민재", "가온"], ROOMS = ["서재", "주방", "온실", "다락", "거실"], TIMES = ["8시", "9시", "10시", "11시", "12시"];
const perms = (n) => { const out = []; const go = (a, left) => { if (!left.length) out.push(a); left.forEach((x, i) => go([...a, x], [...left.slice(0, i), ...left.slice(i + 1)])); }; go([], [...Array(n).keys()]); return out; };
const cache = {};
/** 있을 수 있는 모든 경우. who[r]은 그 방에 간 사람 */
function worlds(n) { return cache[n] ??= perms(n).flatMap((room) => { const who = room.map((_, r) => room.indexOf(r)); return perms(n).map((time) => ({ room, time, who })); }); }
const tail = (w) => (w.charCodeAt(w.length - 1) - 0xAC00) % 28;
/** 받침에 맞는 조사 */
export const josa = (w, a, b) => w + (tail(w) ? a : b);

// 단서를 적는 표는 셋이다. room[사람][방], time[사람][시각], both[방][시각]
// 뒤집은 사실(fact)은 다음 중 하나다.
//   no: 아닌 칸들   yes: 맞는 칸   among: 이 칸들 중 하나   late: 첫 줄이 둘째 줄보다 늦다   near / far: 두 줄이 한 시간 차이다 / 아니다
/** 진술 종류. is(세계)는 말한 내용이 참인지, say는 말한 문장, flip은 뒤집은 사실 */
const KINDS = {
  at: (x) => ({ is: (w) => w.room[x.a] === x.r, say: `${x.S} ${ROOMS[x.r]}에 갔어요.`, flip: `${x.N}: ${ROOMS[x.r]} 아님`, fact: { no: [["room", x.a, x.r]] } }),
  when: (x) => ({ is: (w) => w.time[x.a] === x.t, say: `${x.S} ${TIMES[x.t]}에 움직였어요.`, flip: `${x.N}: ${TIMES[x.t]} 아님`, fact: { no: [["time", x.a, x.t]] } }),
  notAt: (x) => ({ is: (w) => w.room[x.a] !== x.r, say: `${x.S} ${ROOMS[x.r]}에 가지 않았어요.`, flip: `${x.N}: ${ROOMS[x.r]}`, fact: { yes: ["room", x.a, x.r] }, plain: true }),
  notWhen: (x) => ({ is: (w) => w.time[x.a] !== x.t, say: `${x.S} ${TIMES[x.t]}에 움직이지 않았어요.`, flip: `${x.N}: ${TIMES[x.t]}`, fact: { yes: ["time", x.a, x.t] }, plain: true }),
  before: (x) => ({ is: (w) => w.time[x.a] < w.time[x.b], say: `${x.S} ${x.B}보다 먼저 움직였어요.`, flip: `${josa(x.N, "이", "가")} ${x.M}보다 늦음`, fact: { late: [["time", x.a], ["time", x.b]] } }),
  after: (x) => ({ is: (w) => w.time[x.a] > w.time[x.b], say: `${x.S} ${x.B}보다 늦게 움직였어요.`, flip: `${josa(x.M, "이", "가")} ${x.N}보다 늦음`, fact: { late: [["time", x.b], ["time", x.a]] } }),
  either: (x) => ({ is: (w) => w.room[x.a] === x.r || w.room[x.a] === x.q, say: `${x.S} ${josa(ROOMS[x.r], "이나", "나")} ${ROOMS[x.q]}에 갔어요.`, flip: `${x.N}: ${ROOMS[x.r]} 아님, ${ROOMS[x.q]} 아님`, fact: { no: [["room", x.a, x.r], ["room", x.a, x.q]] } }),
  neither: (x) => ({ is: (w) => w.room[x.a] !== x.r && w.room[x.a] !== x.q, say: `${x.S} ${ROOMS[x.r]}에도 ${ROOMS[x.q]}에도 가지 않았어요.`, flip: `${x.N}: ${josa(ROOMS[x.r], "과", "와")} ${ROOMS[x.q]} 중 하나`, fact: { among: [["room", x.a, x.r], ["room", x.a, x.q]] } }),
  eitherWhen: (x) => ({ is: (w) => w.time[x.a] === x.t || w.time[x.a] === x.u, say: `${x.S} ${TIMES[x.t]}나 ${TIMES[x.u]}에 움직였어요.`, flip: `${x.N}: ${TIMES[x.t]} 아님, ${TIMES[x.u]} 아님`, fact: { no: [["time", x.a, x.t], ["time", x.a, x.u]] } }),
  neitherWhen: (x) => ({ is: (w) => w.time[x.a] !== x.t && w.time[x.a] !== x.u, say: `${x.S} ${TIMES[x.t]}에도 ${TIMES[x.u]}에도 움직이지 않았어요.`, flip: `${x.N}: ${TIMES[x.t]}와 ${TIMES[x.u]} 중 하나`, fact: { among: [["time", x.a, x.t], ["time", x.a, x.u]] } }),
  both: (x) => ({ is: (w) => w.time[w.who[x.r]] === x.t, say: `${ROOMS[x.r]}에 간 사람은 ${TIMES[x.t]}에 움직였어요.`, flip: `${ROOMS[x.r]}: ${TIMES[x.t]} 아님`, fact: { no: [["both", x.r, x.t]] } }),
  notBoth: (x) => ({ is: (w) => w.time[w.who[x.r]] !== x.t, say: `${ROOMS[x.r]}에 간 사람은 ${TIMES[x.t]}에 움직이지 않았어요.`, flip: `${ROOMS[x.r]}: ${TIMES[x.t]}`, fact: { yes: ["both", x.r, x.t] } }),
  order: (x) => ({ is: (w) => w.time[w.who[x.r]] < w.time[w.who[x.q]], say: `${ROOMS[x.r]}에 간 사람이 ${ROOMS[x.q]}에 간 사람보다 먼저 움직였어요.`, flip: `${josa(ROOMS[x.r], "이", "가")} ${ROOMS[x.q]}보다 늦음`, fact: { late: [["both", x.r], ["both", x.q]] } }),
  near: (x) => ({ is: (w) => Math.abs(w.time[x.a] - w.time[x.b]) === 1, say: `${josa(x.A, "과", "와")} ${josa(x.B, "이", "가").replace("저가", "제가")} 움직인 시각은 한 시간 차이예요.`, flip: `${josa(x.N, "과", "와")} ${x.M}: 한 시간 차이 아님`, fact: { far: [["time", x.a], ["time", x.b]] } }),
  far: (x) => ({ is: (w) => Math.abs(w.time[x.a] - w.time[x.b]) !== 1, say: `${josa(x.A, "과", "와")} ${josa(x.B, "이", "가").replace("저가", "제가")} 움직인 시각은 한 시간 차이가 아니에요.`, flip: `${josa(x.N, "과", "와")} ${x.M}: 한 시간 차이`, fact: { near: [["time", x.a], ["time", x.b]] } }),
};

const FIRST = ["at", "when", "notAt", "notWhen"], ORDER = ["before", "after"], TWO = ["either", "neither", "eitherWhen", "neitherWhen"], LINK = ["both", "notBoth"], GAP = ["near", "far"];
// 뒤로 갈수록 사람이 늘고, 새로운 종류의 거짓말이 하나씩 섞인다. plain: 답을 바로 알려 주는 진술의 한도, steps~most: 범인까지 필요한 추리의 단계 수
export const STEPS = [
  { n: 3, kinds: [...FIRST], plain: 1, steps: 3, most: 5 },
  { n: 3, kinds: [...FIRST, ...ORDER, ...ORDER], plain: 1, steps: 3, most: 6 },
  { n: 4, kinds: [...FIRST, ...ORDER], plain: 1, steps: 4, most: 7 },
  { n: 4, kinds: [...FIRST, ...ORDER, ...TWO, ...TWO], plain: 0, steps: 5, most: 9 },
  { n: 4, kinds: [...FIRST, ...ORDER, ...LINK, ...LINK, ...LINK], plain: 1, steps: 5, most: 10 },
  { n: 4, kinds: ["at", "when", ...ORDER, ...LINK, "order", "order", ...TWO], plain: 0, steps: 6, most: 11 },
  { n: 4, kinds: ["at", "when", ...ORDER, ...GAP, ...GAP, ...TWO, ...LINK], plain: 0, steps: 6, most: 12 },
  { n: 5, kinds: [...FIRST, ...ORDER, ...TWO], plain: 1, steps: 6, most: 11 },
  { n: 5, kinds: [...FIRST, ...ORDER, ...TWO, ...LINK, ...LINK], plain: 1, steps: 7, most: 13 },
  { n: 5, kinds: ["at", "when", ...ORDER, ...TWO, ...LINK, "order", ...GAP], plain: 0, steps: 8, most: 15 },
  { n: 5, kinds: ["at", "when", ...ORDER, ...TWO, ...LINK, "order", "order", ...GAP, ...GAP], plain: 0, steps: 9, most: 17 },
  { n: 5, kinds: ["at", "when", ...ORDER, ...TWO, ...LINK, ...LINK, "order", "order", ...GAP, ...GAP], plain: 0, steps: 10, most: 20 },
];

function make(rnd, n, by, kinds) {
  const pick = (k) => Math.floor(rnd() * k), but = (no) => { let p; do p = pick(n); while (p === no); return p; };
  const a = rnd() < .45 ? by : but(by), b = but(a), r = pick(n), q = but(r), t = pick(n), u = but(t), name = (p) => (p === by ? "저" : PEOPLE[p]);
  const kind = kinds[pick(kinds.length)], x = { a, b, r, q, t: Math.min(t, u), u: Math.max(t, u), A: name(a), B: name(b), S: josa(name(a), "은", "는"), N: PEOPLE[a], M: PEOPLE[b] };
  return { by, kind, ...KINDS[kind](x) };
}

/** 단계(0부터)와 씨앗으로 사건 하나. 같은 값이면 언제나 같은 사건이다 */
export function create(seed, level) {
  const set = STEPS[Math.min(level, STEPS.length - 1)], { n } = set, rnd = random(seed), all = worlds(n);
  for (;;) {
    const truth = all[Math.floor(rnd() * all.length)];
    let left = all, says = [], plain = 0;
    for (let tries = 0; tries < 300 && left.length > 1 && says.length <= n * 2 + 1; tries++) {
      const c = make(rnd, n, says.length % n, set.kinds);
      if (c.is(truth) || (c.plain && plain >= set.plain) || says.some((q) => q.flip === c.flip)) continue;
      const next = left.filter((w) => !c.is(w));
      if (next.length === left.length || (left.length > 6 && next.length > left.length * .86)) continue;
      if (c.plain) plain++;
      left = next; says.push(c);
    }
    if (left.length !== 1) continue;
    const few = worldsNear(all, says); // 없어도 되는 말은 뺀다
    for (let k = says.length - 1; k >= 0; k--) { const rest = says.filter((_, j) => j !== k); if (few(rest) === 1) says = rest; }
    if (says.length > n * 2 || new Set(says.map((c) => c.by)).size < n) continue; // 모두 한마디씩은 한다
    says.sort((x, y) => x.by - y.by);
    const open = [...Array(n).keys()].filter((q) => !says.some((c) => c.fact.yes?.[0] === "room" && c.fact.yes[2] === q)); // 한마디로 범인이 드러나는 방은 피한다
    while (open.length) {
      const room = open.splice(Math.floor(rnd() * open.length), 1)[0], c = { n, says, truth, room, culprit: truth.who[room], linked: says.some((q) => q.kind === "both" || q.kind === "notBoth" || q.kind === "order") };
      const proof = deduce(c); if (proof && proof.length >= set.steps && proof.length <= set.most) return { ...c, proof };
    }
  }
}
const worldsNear = (all) => (rest) => { let k = 0; for (const w of all) { if (rest.every((c) => !c.is(w)) && ++k > 1) break; } return k; };
export const solutions = (c) => worlds(c.n).filter((w) => c.says.every((q) => !q.is(w)));
/** 진실을 표의 칸으로 물어본다 */
export const holds = (c, key, i, j) => (key === "both" ? c.truth.time[c.truth.who[i]] : c.truth[key][i]) === j;

// ---------- 사람처럼 풀기 ----------
// 표에 ✕와 ○를 하나씩 채워 가며 범인을 찾는다. 찍어서 맞추는 단계는 없다. 못 풀면 null
const ROWS = { room: PEOPLE, time: PEOPLE, both: ROOMS }, COLS = { room: ROOMS, time: TIMES, both: TIMES };
const naming = (key, i, j) => (key === "room" ? `${josa(PEOPLE[i], "은", "는")} ${ROOMS[j]}` : key === "time" ? `${josa(PEOPLE[i], "은", "는")} ${TIMES[j]}` : `${josa(ROOMS[i], "은", "는")} ${TIMES[j]}`);
const topic = (row) => josa(ROWS[row[0]][row[1]], "은", "는");

/** @returns {null | {why:string, say?:number, marks:[string,number,number,1|2][]}[]} 범인까지 필요한 단계만 */
export function deduce(c) {
  const { n } = c, N = [...Array(n).keys()], blank = () => N.map(() => Array(n).fill(0)), g = { room: blank(), time: blank(), both: blank() }, from = {}, log = [];
  const id = (m) => `${m[0]},${m[1]},${m[2]}`, at = (key, i, j) => g[key][i][j], no = (key, i, j) => at(key, i, j) === 1, yes = (key, i, j) => at(key, i, j) === 2;
  /** 새로 알게 된 칸을 적는다. 바뀐 것이 없으면 거짓 */
  const note = (why, uses, wish, say, tidy = true) => {
    const marks = []; const put = (key, i, j, v) => { if (g[key][i][j]) return; g[key][i][j] = v; marks.push([key, i, j, v]); };
    for (const [key, i, j, v] of wish) { put(key, i, j, v); if (v === 2 && tidy) for (const q of N) { if (q !== j) put(key, i, q, 1); if (q !== i) put(key, q, j, 1); } }
    if (!marks.length) return false;
    for (const m of marks) from[id(m)] = log.length;
    log.push({ why: typeof why === "function" ? why(marks) : why, say, marks, uses: uses.filter((m) => at(...m)).map((m) => from[id(m)]).filter((q) => q !== undefined && q !== log.length) }); return true;
  };
  const row = (r, j) => [r[0], r[1], j], list = (marks) => marks.map(([key, , j]) => COLS[key][j]).join(", ");
  const used = new Set();
  const direct = () => c.says.some((q, k) => {
    if (used.has(k)) return false; const f = q.fact; let wish;
    if (f.no) wish = f.no.map((m) => [...m, 1]); else if (f.yes) wish = [[...f.yes, 2]]; else if (f.among) wish = N.filter((j) => !f.among.some((m) => m[2] === j)).map((j) => [f.among[0][0], f.among[0][1], j, 1]); else return false;
    used.add(k); return note(`뒤집으면 "${q.flip}"입니다.`, [], wish, k);
  });
  const single = () => Object.keys(g).some((key) => (key === "both" && !c.linked ? false : N.some((i) => {
    const cols = N.filter((j) => !no(key, i, j)), rows = N.filter((q) => !no(key, q, i));
    if (cols.length === 1 && !yes(key, i, cols[0])) return note(`${josa(ROWS[key][i], "은", "는")} 다른 칸이 모두 지워졌습니다. 남은 것은 ${COLS[key][cols[0]]}뿐입니다.`, N.filter((j) => j !== cols[0]).map((j) => [key, i, j]), [[key, i, cols[0], 2]]);
    if (rows.length === 1 && !yes(key, rows[0], i)) return note(key === "room" ? `${ROOMS[i]}에 갈 수 있는 사람은 ${PEOPLE[rows[0]]}뿐입니다.` : key === "time" ? `${TIMES[i]}에 움직일 수 있는 사람은 ${PEOPLE[rows[0]]}뿐입니다.` : `${TIMES[i]}에 갈 수 있는 방은 ${ROOMS[rows[0]]}뿐입니다.`, N.filter((q) => q !== rows[0]).map((q) => [key, q, i]), [[key, rows[0], i, 2]]);
    return false;
  })));
  // 사람과 방이 이어지면 둘의 시각은 같다. 사람과 시각, 방과 시각이 이어질 때도 마찬가지다
  const link = () => c.linked && N.some((p) => N.some((q) => {
    const share = (sure, why, pairs) => { if (at(...sure) !== 2) return false; const copy = pairs.flatMap(([x, y]) => (at(...x) && !at(...y) ? [[x, y]] : at(...y) && !at(...x) ? [[y, x]] : [])); return copy.length > 0 && note(why, [sure, ...copy.map(([x]) => x)], copy.map(([x, y]) => [...y, at(...x)])); };
    return share(["room", p, q], `${josa(PEOPLE[p], "이", "가")} ${ROOMS[q]}에 갔으니, 두 줄의 시각은 같아야 합니다.`, N.map((t) => [["time", p, t], ["both", q, t]]))
      || share(["time", p, q], `${PEOPLE[p]}의 시각이 ${TIMES[q]}이니, ${TIMES[q]}에 사람이 간 방이 곧 ${PEOPLE[p]}의 방입니다.`, N.map((r) => [["room", p, r], ["both", r, q]]))
      || share(["both", p, q], `${ROOMS[p]}에 간 시각이 ${TIMES[q]}이니, ${TIMES[q]}에 움직인 사람이 곧 ${ROOMS[p]}에 간 사람입니다.`, N.map((r) => [["room", r, p], ["time", r, q]]));
  }));
  const relate = () => c.says.some((q, k) => {
    const f = q.fact, pair = f.late ?? f.near ?? f.far; if (!pair) return false; const [x, y] = pair, ok = f.late ? (s, t) => s > t : f.near ? (s, t) => Math.abs(s - t) === 1 : (s, t) => s !== t && Math.abs(s - t) !== 1;
    const cut = (r, o, fit) => { const bad = N.filter((s) => !no(...row(r, s)) && !N.some((t) => fit(s, t) && !no(...row(o, t)))); return bad.length && note((marks) => `뒤집으면 "${q.flip}"입니다. 그래서 ${topic(r)} ${josa(list(marks.filter((m) => m[1] === r[1])), "이", "가")} 될 수 없습니다.`, N.map((t) => row(o, t)).filter((m) => no(...m)), bad.map((s) => [...row(r, s), 1]), k); };
    return cut(x, y, ok) || cut(y, x, (s, t) => ok(t, s));
  });
  const twins = () => Object.keys(g).some((key) => (key === "both" && !c.linked ? false : N.some((i) => N.some((k) => {
    if (k <= i) return false; const a = N.filter((j) => !no(key, i, j)), b = N.filter((j) => !no(key, k, j)), d = N.filter((j) => !no(key, j, i)), e = N.filter((j) => !no(key, j, k));
    if (a.length === 2 && a.join() === b.join()) { const wish = N.filter((q) => q !== i && q !== k).flatMap((q) => a.map((j) => [key, q, j, 1])); if (note(`${josa(ROWS[key][i], "과", "와")} ${josa(ROWS[key][k], "이", "가")} ${josa(COLS[key][a[0]], "과", "와")} ${josa(COLS[key][a[1]], "을", "를")} 나눠 갖습니다. 다른 줄에서는 두 칸을 지웁니다.`, N.flatMap((j) => [[key, i, j], [key, k, j]]), wish)) return true; }
    if (d.length === 2 && d.join() === e.join()) { const wish = N.filter((q) => q !== i && q !== k).flatMap((q) => d.map((j) => [key, j, q, 1])); if (note(`${josa(COLS[key][i], "과", "와")} ${josa(COLS[key][k], "은", "는")} ${josa(ROWS[key][d[0]], "과", "와")} ${ROWS[key][d[1]]}의 몫입니다. 두 줄의 다른 칸을 지웁니다.`, N.flatMap((j) => [[key, j, i], [key, j, k]]), wish)) return true; }
    return false;
  }))));
  // 셋을 겹쳐 본다. 사람과 방에 함께 남은 시각이 없으면 그 사람은 그 방에 가지 않았다
  const cover = () => c.linked && N.some((p) => N.some((q) => {
    const none = (cell, why, pairs) => !at(...cell) && pairs.every(([x, y]) => no(...x) || no(...y)) && note(why, pairs.map(([x, y]) => (no(...x) ? x : y)), [[...cell, 1]]);
    return none(["room", p, q], `${josa(PEOPLE[p], "과", "와")} ${ROOMS[q]}에는 함께 남은 시각이 없습니다. ${josa(PEOPLE[p], "은", "는")} ${ROOMS[q]}에 가지 않았습니다.`, N.map((t) => [["time", p, t], ["both", q, t]]))
      || none(["time", p, q], `${TIMES[q]}에 사람이 간 방 가운데 ${josa(PEOPLE[p], "이", "가")} 갈 수 있는 곳이 없습니다. ${naming("time", p, q)}에 움직이지 않았습니다.`, N.map((r) => [["room", p, r], ["both", r, q]]))
      || none(["both", p, q], `${TIMES[q]}에 움직이고 ${ROOMS[p]}에 갈 수 있는 사람이 없습니다.`, N.map((r) => [["room", r, p], ["time", r, q]]));
  }));
  const found = () => N.find((p) => yes("room", p, c.room));
  while (found() === undefined) if (!(direct() || single() || link() || relate() || twins() || cover())) return null;
  // 범인을 찾는 데 쓰인 단계만 거슬러 올라가며 남긴다
  const need = new Set(), back = (k) => { if (need.has(k)) return; need.add(k); log[k].uses.forEach(back); }; back(from[`room,${found()},${c.room}`]);
  return [...need].sort((a, b) => a - b).map((k) => { const { why, say, marks } = log[k]; return { why, say, marks }; });
}
