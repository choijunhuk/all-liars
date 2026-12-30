// 모두 거짓말의 규칙. 사건을 만들고, 사람처럼 추론해서 풀리는 사건만 내보낸다. 화면도 말투도 모른다.
// 사람마다 시각 하나, 방 하나이고 서로 겹치지 않는다. 물건은 scene의 시각과 방에서 사라졌고, 그때 거기 있던 사람이 범인이다.
// 한마디에는 거짓 낱말이 꼭 하나 있다. bold인 사건에서는 범인만 알리바이의 두 낱말을 모두 속인다.
export function random(seed) { // 같은 씨앗이면 같은 판
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const PEOPLE = ["서윤", "도현", "하린", "민재", "가온"], ROOMS = ["서재", "주방", "온실", "다락", "거실"], TIMES = ["8시", "9시", "10시", "11시", "12시"];
/** 받침에 맞는 조사 */
export const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? a : b);
const range = (n) => [...Array(n).keys()];

// ---------- 말 ----------
// 말의 종류마다 slots는 거짓일 수 있는 낱말, fix(c, q, w)는 세계 w에서 고쳐야 할 낱말과 바른 값이다.
// 거짓이 규칙에 맞게 섞이지 않는 세계라면 fix는 null이다.
const alibi = (c, p) => c.says.find((q) => q.kind === "alibi" && q.by === p);
/** 알리바이에서 속인 것. 0 시각, 1 방, 2 둘 다 */
const lied = (q, t, r) => (t !== q.time && r !== q.room ? 2 : t !== q.time ? 0 : r !== q.room ? 1 : -1);
export const KINDS = {
  act: { slots: ["act"], fix: (c, q, w) => ((w.culprit === q.by) === !!q.act ? null : { act: +(w.culprit === q.by) }) },
  alibi: { slots: ["time", "room"], fix: (c, q, w) => {
    const t = w.time[q.by], r = w.room[q.by], k = lied(q, t, r), guilty = c.bold && t === c.scene.time;
    return guilty ? (k === 2 ? { time: t, room: r } : null) : k === 0 ? { time: t } : k === 1 ? { room: r } : null;
  } },
  place: { slots: ["room"], fix: (c, q, w) => (w.room[q.who] === q.room ? null : { room: w.room[q.who] }) },
  clock: { slots: ["time"], fix: (c, q, w) => (w.time[q.who] === q.time ? null : { time: w.time[q.who] }) },
  order: { slots: ["dir"], fix: (c, q, w) => (+(w.time[q.by] > w.time[q.who]) === q.dir ? null : { dir: 1 - q.dir }) },
  topic: { slots: ["topic"], fix: (c, q, w) => (lied(alibi(c, q.who), w.time[q.who], w.room[q.who]) === q.topic ? null : { topic: 1 - q.topic }) },
  alike: { slots: ["alike"], fix: (c, q, w) => { const [a, b] = [q.one, q.who].map((p) => lied(alibi(c, p), w.time[p], w.room[p])); return +(a !== b) === q.alike ? null : { alike: 1 - q.alike }; } },
  seen: { slots: ["time", "room", "who"], fix: (c, q, w) => {
    const t = w.time[q.who] === q.time, r = w.room[q.who] === q.room; if (t && r) return null;
    if (t) return { room: w.room[q.who] }; if (r) return { time: w.time[q.who] };
    const p = w.time.indexOf(q.time); return w.room[p] === q.room ? { who: p } : null;
  } },
};
/** fix가 null이 아닌지만 빠르게 본다. 사건을 만들 때 수백만 번 묻는다 */
function fits(c, q, w) {
  const { time, room } = w, kind = (p) => { const a = c.says.find((x) => x.kind === "alibi" && x.by === p); return lied(a, time[p], room[p]); };
  switch (q.kind) {
    case "act": return (w.culprit === q.by) !== !!q.act;
    case "alibi": { const t = time[q.by] !== q.time, r = room[q.by] !== q.room; return c.bold && w.culprit === q.by ? t && r : t !== r; }
    case "place": return room[q.who] !== q.room;
    case "clock": return time[q.who] !== q.time;
    case "order": return +(time[q.by] > time[q.who]) !== q.dir;
    case "topic": return kind(q.who) !== q.topic;
    case "alike": return +(kind(q.one) !== kind(q.who)) !== q.alike;
    case "seen": { const t = time[q.who] === q.time, r = room[q.who] === q.room; return t !== r || (!t && room[time.indexOf(q.time)] === q.room); }
  }
}
/** 낱말을 고칠 때 고를 수 있는 값 */
export const options = (c, q, slot) => (["time", "room", "who"].includes(slot) ? range(c.n) : [0, 1]).filter((v) => v !== q[slot]);
/** 고친 말이 맞는가. draft는 { 낱말: 값 } */
export const right = (c, q, draft) => { const f = KINDS[q.kind].fix(c, q, c.truth); return Object.keys(f).length === Object.keys(draft).length && Object.entries(f).every(([k, v]) => draft[k] === v); };
/** 이대로 들이대면 그 사람을 범인으로 지목하는 것인가 */
export const accuses = (c, q, draft) => (q.kind === "act" ? draft.act === 1 : q.kind === "alibi" && (draft.time ?? q.time) === c.scene.time && (draft.room ?? q.room) === c.scene.room);

// ---------- 있을 수 있는 모든 경우 ----------
const perms = (n) => { const out = []; const go = (a, left) => { if (!left.length) out.push(a); left.forEach((x, i) => go([...a, x], [...left.slice(0, i), ...left.slice(i + 1)])); }; go([], range(n)); return out; }, cache = {};
export function worlds(n, scene) {
  if (!scene) return range(n).map((culprit) => ({ culprit }));
  return cache[`${n},${scene.time},${scene.room}`] ??= perms(n).flatMap((time) => { const culprit = time.indexOf(scene.time); return perms(n).filter((room) => room[culprit] === scene.room).map((room) => ({ time, room, culprit })); });
}
export const solutions = (c, says = c.says) => worlds(c.n, c.scene).filter((w) => says.every((q) => fits(c, q, w)));
/** 알리바이만으로 남는 경우. solutions와 답이 같고 훨씬 빠르다 */
export function fromAlibis(c) {
  const out = [], own = range(c.n).map((p) => alibi(c, p)), time = [], room = [];
  const go = (p) => {
    if (p === c.n) { out.push({ time: [...time], room: [...room], culprit: time.indexOf(c.scene.time) }); return; }
    for (let t = 0; t < c.n; t++) if (!time.includes(t)) for (let r = 0; r < c.n; r++) {
      if (room.includes(r) || (t === c.scene.time) !== (r === c.scene.room)) continue; const a = t !== own[p].time, b = r !== own[p].room;
      if (c.bold && t === c.scene.time ? !(a && b) : a === b) continue; time.push(t); room.push(r); go(p + 1); time.pop(); room.pop();
    }
  };
  go(0); return out;
}

// ---------- 사람처럼 풀기 ----------
// 사람마다 아직 가능한 (시각, 방) 짝만 남겨 가며 푼다. 한 단계에는 한 사람의 말이나 두 사람의 말만 맞댄다.
// 그래도 막히면 "이 낱말이 참이라면" 하고 따라가 보고, 모순이 나면 거짓으로 적는다. 찍는 단계는 없다.
const LIE = ["시각", "방"], quote = (q, k) => (k ? ROOMS[q.room] : TIMES[q.time]);
const s = (p, a, b) => josa(PEOPLE[p], a, b);

/** @returns {null | {steps:{who:number[], say:number[], why:string, about:number, cost:number, sure:boolean, lie:number}[], all:object[], score:number}} steps는 범인까지, all은 모든 말을 고칠 때까지. chain은 가정해서 따라가는 길이의 한도 */
export function deduce(c, chain = 5) {
  const { n, scene } = c, N = range(n);
  if (!scene) { // 가져갔다는 말뿐인 첫 사건
    const p = c.says.findIndex((q) => !q.act), steps = [{ who: [c.says[p].by], say: [p], about: c.says[p].by, cost: 1, sure: true, lie: -1, why: `모두 거짓말입니다. 가져갔다는 말도 거짓입니다. 그러니 안 가져갔다는 ${s(c.says[p].by, "이", "가")} 범인입니다.` }];
    return solutions(c).length === 1 ? { steps, all: steps, found: null, score: 1 } : null;
  }
  const own = N.map((p) => alibi(c, p)), at = N.map((p) => c.says.indexOf(own[p])), type = (p, v) => lied(own[p], v[0], v[1]), isScene = (v) => v[0] === scene.time && v[1] === scene.room;
  const legal = (p, v) => { const k = type(p, v), here = isScene(v); if ((v[0] === scene.time) !== (v[1] === scene.room) || k < 0) return false; return c.bold && here ? k === 2 : k !== 2; };
  const pairs = N.flatMap((t) => N.map((r) => [t, r]));
  // 장면만 보고 지울 수 있는 "범인일 가능성"은 첫 단계로 남긴다
  let D = N.map((p) => pairs.filter((v) => legal(p, v) || isScene(v))); const start = D.map((d) => [...d]), gone = N.map(() => new Map()), log = [], id = (v) => v[0] * 9 + v[1];
  const two = []; // 두 사람을 맞대는 규칙. ok(앞사람의 값, 뒷사람의 값)
  const differ = (u, v) => u[0] !== v[0] && u[1] !== v[1];
  for (const a of N) for (const b of N) if (a < b) two.push({ a, b, say: null, ok: differ });
  c.says.forEach((q, i) => {
    if (q.kind === "order") two.push({ a: q.by, b: q.who, say: i, ok: (u, v) => differ(u, v) && +(u[0] > v[0]) !== q.dir, text: `${s(q.by, "은", "는")} ${PEOPLE[q.who]}보다 ${q.dir ? "먼저" : "나중"}입니다.` });
    if (q.kind === "alike") two.push({ a: q.one, b: q.who, say: i, ok: (u, v) => differ(u, v) && +(type(q.one, u) !== type(q.who, v)) !== q.alike, text: `${s(q.one, "과", "와")} ${s(q.who, "은", "는")} ${q.alike ? "같은" : "다른"} 것을 속였습니다.` });
    if (q.kind === "seen") for (const x of N) if (x !== q.who) two.push({ a: x, b: q.who, say: i, text: `"${TIMES[q.time]}, ${ROOMS[q.room]}, ${PEOPLE[q.who]}" 가운데 거짓은 하나뿐입니다.`, ok: (u, v) => {
      if (!differ(u, v)) return false; const t = v[0] === q.time, r = v[1] === q.room; if (t && r) return false; if (t || r) return true; return (u[0] === q.time) === (u[1] === q.room);
    } });
  });
  const kept = (d, k) => new Set(d.map((v) => v[k])), types = (p, d) => new Set(d.map((v) => type(p, v)));
  /** 이 단계로 새로 알게 된 것을 말로 옮긴다 */
  const learn = (p, was, now) => {
    if (now.length === 1) return `${s(p, "은", "는")} ${TIMES[now[0][0]]}에 ${ROOMS[now[0][1]]}에 있었습니다.`;
    const a = types(p, was), b = types(p, now), free = was.some(isScene) && !now.some(isScene) ? `${s(p, "은", "는")} 범인이 아닙니다.` : "";
    if (b.size === 1 && a.size > 1 && !b.has(2)) { const k = [...b][0]; return `${PEOPLE[p]}의 말에서 ${josa(quote(own[p], k), "은", "는")} 거짓, ${josa(quote(own[p], 1 - k), "은", "는")} 참입니다.`; }
    if (free) return free;
    const out = [0, 1].flatMap((k) => [...kept(was, k)].filter((v) => !kept(now, k).has(v)).map((v) => [TIMES, ROOMS][k][v]));
    if (out.length) return `${s(p, "은", "는")} ${josa(out.join(", "), "이", "가")} 아닙니다.`;
    return was.filter((v) => !now.includes(v)).slice(0, 2).map((v) => `${TIMES[v[0]]} ${ROOMS[v[1]]}`).join(", ") + `에 있던 사람은 ${s(p, "이", "가")} 아닙니다.`;
  };
  const weight = (p, was, now) => (now.length === 1 ? 0 : types(p, now).size < types(p, was).size ? 1 : was.some(isScene) && !now.some(isScene) ? 2 : 3);
  const know = (p, d) => { // 상대에 대해 아는 것을 짧게
    if (d.length === 1) return `${s(p, "이", "가")} ${TIMES[d[0][0]]}에 ${ROOMS[d[0][1]]}에 있었으니, `;
    const t = kept(d, 0), r = kept(d, 1); if (t.size === 1) return `${TIMES[[...t][0]]}는 ${PEOPLE[p]}의 시각이니, `; if (r.size === 1) return `${josa(ROOMS[[...r][0]], "은", "는")} ${s(p, "이", "가")} 있던 방이니, `;
    return "";
  };
  /** 지금 할 수 있는 한 걸음을 모두 찾는다 */
  function moves(d) {
    const out = [], add = (p, now, make) => { if (now.length < d[p].length) out.push({ p, now, rank: weight(p, d[p], now), ...make() }); };
    for (const p of N) {
      if (d[p].some(isScene) && !legal(p, [scene.time, scene.room])) add(p, d[p].filter((v) => !isScene(v)), () => ({ cost: 1, need: [], say: [at[p]], who: [p], first: true, text: c.bold ? `범인은 시각도 방도 속였습니다. ${s(p, "은", "는")} ${josa(own[p].time === scene.time ? TIMES[scene.time] : ROOMS[scene.room], "이라고", "라고")} 바로 말했으니 범인이 아닙니다. ` : `${s(p, "이", "가")} 범인이라면 ${TIMES[own[p].time]}도 ${ROOMS[own[p].room]}도 거짓이라 거짓이 둘이 됩니다. ` }));
    }
    c.says.forEach((q, i) => {
      const p = q.who, w = p === undefined ? null : PEOPLE[p];
      if (q.kind === "place") add(p, d[p].filter((v) => v[1] !== q.room), () => ({ cost: 1, need: [], say: [i, at[p]], who: [q.by, p], text: `${s(q.by, "의", "의")} 말이 거짓이니 ${josa(w, "은", "는")} ${ROOMS[q.room]}에 없었습니다. ` }));
      if (q.kind === "clock") add(p, d[p].filter((v) => v[0] !== q.time), () => ({ cost: 1, need: [], say: [i, at[p]], who: [q.by, p], text: `${s(q.by, "의", "의")} 말이 거짓이니 ${w}의 시각은 ${josa(TIMES[q.time], "이", "가")} 아닙니다. ` }));
      if (q.kind === "topic") add(p, d[p].filter((v) => type(p, v) !== q.topic), () => ({ cost: 1, need: [], say: [i, at[p]], who: [q.by, p], text: `${LIE[q.topic]}을 속였다는 말도 거짓입니다. ${josa(w, "은", "는")} ${LIE[1 - q.topic]}을 속였습니다. ` }));
      if (q.kind === "seen") add(p, d[p].filter((v) => { const t = v[0] === q.time, r = v[1] === q.room; return t !== r || (!t && N.some((x) => x !== p && d[x].some((u) => u[0] === q.time && u[1] === q.room))); }), () => ({ cost: 1, need: N.filter((x) => x !== p).flatMap((x) => start[x].filter((u) => u[0] === q.time && u[1] === q.room).map((u) => [x, u])), say: [i, at[p]], who: [q.by, p], text: `${PEOPLE[q.by]}의 말에서 거짓은 한 낱말뿐입니다. ` }));
    });
    // 토씨까지 같은 알리바이: 거짓이 한 낱말씩이니 한 사람은 시각이, 다른 사람은 방이 참이다. 다른 사람은 그 시각에도 그 방에도 없었다
    for (const a of N) for (const b of N) if (a < b && own[a].time === own[b].time && own[a].room === own[b].room && !(c.bold && [a, b].some((p) => d[p].some(isScene)))) for (const p of N) if (p !== a && p !== b) add(p, d[p].filter((v) => v[0] !== own[a].time && v[1] !== own[a].room), () => ({ first: true, cost: 1, need: c.bold ? [a, b].map((x) => [x, [scene.time, scene.room]]) : [], say: [at[a], at[b], at[p]], who: [a, b, p], text: `${s(a, "과", "와")} ${s(b, "은", "는")} 똑같은 말을 했습니다. 한 사람은 시각이, 한 사람은 방이 참입니다. ${josa(TIMES[own[a].time], "과", "와")} ${josa(ROOMS[own[a].room], "은", "는")} 두 사람의 것입니다. ` }));
    for (const { a, b, say, ok, text } of two) for (const [p, o, fit] of [[a, b, ok], [b, a, (u, v) => ok(v, u)]]) {
      const now = d[p].filter((u) => d[o].some((v) => fit(u, v))); if (now.length === d[p].length) continue;
      const lost = d[p].filter((u) => !now.includes(u));
      add(p, now, () => ({ cost: 1, need: lost.flatMap((u) => start[o].filter((v) => fit(u, v)).map((v) => [o, v])), say: [...(say === null ? [] : [say]), at[o], at[p]], who: [...new Set(say === null ? [o, p] : [c.says[say].by, o, p])], text: (text ? text + " " : "") + (know(o, d[o]) || (text ? "" : `${s(o, "과", "와")} ${PEOPLE[p]}의 말을 맞대면, `)) }));
    }
    for (const k of [0, 1]) for (const x of N) { const can = N.filter((p) => d[p].some((v) => v[k] === x)); if (can.length === 1) { const p = can[0]; add(p, d[p].filter((v) => v[k] === x), () => ({ cost: 1, need: N.filter((q) => q !== p).flatMap((q) => start[q].filter((v) => v[k] === x).map((v) => [q, v])), say: [at[p]], who: [p], text: `${k ? ROOMS[x] : TIMES[x]}에 있을 수 있는 사람은 ${PEOPLE[p]}뿐입니다. ` })); } }
    return out.sort((x, y) => !!y.first - !!x.first || x.rank - y.rank || x.now.length - y.now.length);
  }
  const dead = (d) => { const p = N.find((x) => !d[x].length); return p === undefined ? -1 : p; };
  /** 한 사람의 낱말 하나를 참이라고 하고 끝까지 따라가 본다. 모순이 나는 가장 짧은 길을 찾는다 */
  function suppose(d) {
    let best = null;
    for (const p of N) for (const k of types(p, d[p])) {
      if (types(p, d[p]).size < 2) continue;
      let e = d.map((x) => [...x]); e[p] = e[p].filter((v) => type(p, v) === k); const seen = new Set([p]), need = [], says = new Set([at[p]]), lines = []; let len = 0;
      while (dead(e) < 0 && len < chain) { const m = moves(e).filter((x) => x.now.length === 0)[0] ?? moves(e)[0]; if (!m) break; len++; need.push(...m.need); m.who.forEach((x) => seen.add(x)); m.say.forEach((x) => says.add(x)); if (m.now.length && m.rank < 2) lines.push(learn(m.p, e[m.p], m.now)); e = e.map((x, q) => (q === m.p ? m.now : x)); }
      const x = dead(e); if (x < 0 || (best && best.len <= len)) continue;
      best = { len, p, now: d[p].filter((v) => type(p, v) !== k), cost: 1 + len, need, say: [...says], who: [...seen], text: `${k === 2 ? `${s(p, "이", "가")} 범인이라고` : `${PEOPLE[p]}의 ${josa(quote(own[p], 1 - k), "이", "가")} 참이라고`} 해 봅시다. ${lines.slice(0, 3).join(" ")} 그러면 ${s(x, "은", "는")} 있을 자리가 없습니다. ` };
    }
    return best;
  }
  const settled = () => D.every((d) => d.length === 1);
  let caught = -1;
  while (!settled()) {
    const m = moves(D)[0] ?? suppose(D); if (!m || !m.now.length) return null;
    const was = D[m.p], k = log.length, uses = new Set(); for (const [p, v] of m.need) { const g = gone[p].get(id(v)); if (g !== undefined) uses.add(g); }
    was.filter((v) => !m.now.includes(v)).forEach((v) => gone[m.p].set(id(v), k));
    log.push({ who: m.who, say: m.say, about: m.p, cost: m.cost, uses: [...uses], sure: m.now.length === 1, lie: types(m.p, m.now).size === 1 ? type(m.p, m.now[0]) : -1, why: (m.text + learn(m.p, was, m.now)).replace(/\s+/g, " ") }); D = D.map((d, q) => (q === m.p ? m.now : d));
    if (caught < 0) { const p = N.find((x) => D[x].every(isScene)); if (p !== undefined) caught = k; }
  }
  // 범인을 찾는 데 쓰인 단계만 거슬러 올라가며 남긴다. 범인 자신의 후보를 지운 단계는 모두 쓰인다
  const need = new Set(), back = (k) => { if (need.has(k)) return; need.add(k); log[k].uses.forEach(back); }, guilty = N.find((p) => isScene(D[p][0]));
  start[guilty].forEach((v) => { const g = gone[guilty].get(id(v)); if (g !== undefined) back(g); });
  const tidy = ({ uses, ...x }) => x, steps = [...need].sort((a, b) => a - b).map((k) => tidy(log[k])), all = log.map(tidy);
  return { steps, all, found: { time: D.map((d) => d[0][0]), room: D.map((d) => d[0][1]) }, score: steps.reduce((x, y) => x + y.cost, 0) };
}

// ---------- 사건 만들기 ----------
// extra: 알리바이 말고 섞을 말, must: 꼭 하나는 나올 말, score: 범인까지 드는 추론의 양, chain: 가정해서 따라가는 길이의 한도, suspects: 처음에 범인일 수 있는 사람 수의 하한
export const STEPS = [
  { n: 3, extra: ["place", "clock", "order"], score: [2, 5], chain: 2, suspects: 2 },
  { n: 4, extra: ["place", "clock", "order"], score: [4, 7], chain: 2, suspects: 2 },
  { n: 4, extra: ["place", "clock", "order", "topic"], must: "topic", score: [5, 8], chain: 3, suspects: 2 },
  { n: 4, extra: ["place", "order", "seen", "seen"], must: "seen", score: [6, 10], chain: 3, suspects: 2 },
  { n: 4, extra: ["order", "topic", "alike", "alike"], must: "alike", score: [7, 12], chain: 4, suspects: 3 },
  { n: 5, extra: ["place", "clock", "order", "topic"], score: [8, 12], chain: 3, suspects: 2 },
  { n: 5, extra: ["place", "clock", "order", "seen"], bold: true, score: [9, 14], chain: 3, suspects: 2 },
  { n: 5, extra: ["order", "topic", "alike", "seen"], score: [11, 16], chain: 4, suspects: 3 },
  { n: 5, extra: ["order", "topic", "alike", "seen", "place"], score: [13, 21], chain: 4, suspects: 3 },
  { n: 5, extra: ["order", "seen", "seen", "clock"], bold: true, score: [15, 26], chain: 5, suspects: 3 },
];
/** 단계와 씨앗으로 사건 하나. 같은 값이면 언제나 같은 사건이다 */
export function create(seed, level) {
  const set = STEPS[Math.min(level, STEPS.length - 1)], { n } = set, rnd = random(seed), pick = (k) => Math.floor(rnd() * k), but = (k, no) => { let v; do v = pick(k); while (v === no); return v; };
  for (;;) {
    const scene = { time: pick(n), room: pick(n) }, all = worlds(n, scene), truth = all[pick(all.length)], c = { n, scene, bold: !!set.bold, truth, culprit: truth.culprit, says: [] };
    for (let p = 0; p < n; p++) { // 무고한 사람도 사건의 시각이나 방을 즐겨 입에 올린다
      const t = truth.time[p], r = truth.room[p], bait = rnd() < .45; let q = { by: p, kind: "alibi", time: t, room: r };
      if (c.bold && p === c.culprit) q = { ...q, time: but(n, t), room: but(n, r) }; else if (rnd() < .5) q.time = bait && t !== scene.time ? scene.time : but(n, t); else q.room = bait && r !== scene.room ? scene.room : but(n, r);
      c.says.push(q);
    }
    const could = c.says.filter((q) => (c.bold ? q.time !== scene.time && q.room !== scene.room : q.time === scene.time || q.room === scene.room)).length; if (could < set.suspects) continue;
    const base = fromAlibis(c); let left = base; const most = n + Math.min(n - 1, 3), load = Array(n).fill(0);
    for (let tries = 0; tries < 60 && left.length > 1 && c.says.length < most; tries++) {
      const by = pick(n), who = but(n, by), kind = set.extra[pick(set.extra.length)], one = rnd() < .4 ? by : but(n, who); if (load[by]) continue;
      const q = { by, kind, who }; if (kind === "place" || kind === "seen") q.room = pick(n); if (kind === "clock" || kind === "seen") q.time = pick(n); if (kind === "order") q.dir = pick(2); if (kind === "topic") q.topic = pick(2); if (kind === "alike") { q.alike = pick(2); q.one = one; }
      const f = KINDS[kind].fix(c, q, truth); if (!f || f.who === by || (kind === "seen" && (q.time === scene.time) !== (q.room === scene.room) && rnd() < .7)) continue;
      const next = left.filter((w) => fits(c, q, w)); if (next.length === left.length) continue; left = next; c.says.push(q); load[by]++;
    }
    if (left.length !== 1) continue;
    for (let k = c.says.length - 1; k >= n; k--) { const rest = c.says.filter((_, j) => j !== k); if (base.filter((w) => rest.every((q) => q.kind === "alibi" || fits(c, q, w))).length === 1) c.says = rest; } // 없어도 되는 말은 뺀다
    if (set.must && !c.says.some((q) => q.kind === set.must)) continue;
    c.says.sort((x, y) => x.by - y.by); const proof = deduce(c, set.chain); if (proof && proof.score >= set.score[0] && proof.score <= set.score[1]) return { ...c, proof };
  }
}
/** 손으로 쓴 사건을 규칙에 맞는지 확인하며 연다 */
export function build(c) { const [truth, more] = solutions(c); if (!truth || more) throw new Error("답이 하나가 아닙니다"); const full = { ...c, truth, culprit: truth.culprit }, proof = deduce(full); if (!proof) throw new Error("추론만으로 풀리지 않습니다"); return { ...full, proof }; }
