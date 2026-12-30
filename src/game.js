import { kit, makeSave, calm, touch } from "./kit.js";
import { PEOPLE, ROOMS, TIMES, STEPS, KINDS, create, options, josa } from "./rules.js";
import { brief, speak, word, confess, EXCUSE, REACT, MISS, LAST } from "./voices.js";
import { cell, press, strike, ready, main, threads, stance, shout, hint } from "./notes.js";
import { slot, upgrade, streak, lampsAfter } from "./progress.js";
import { CASES, THINGS, story, daily, endless } from "./cases.js";
import { makeSound } from "./sound.js";
import { makeLight, MOODS } from "./light.js";

const FACE = ["seoyun", "dohyeon", "harin", "minjae", "gaon"], ROOM = ["library", "kitchen", "greenhouse", "attic", "parlor"], WHO = ["저택의 안주인", "사업가", "정원사", "집사", "소설가"];
/** 얼굴마다 코가 돋는 자리 */
const ROOT = ["58.1% 33.5%", "55% 25.6%", "58.6% 33%", "62.8% 31.7%", "55% 37.2%"];
const TABLE = { time: ["몇 시에", TIMES], room: ["어느 방에", ROOMS] };
const art = (n) => new URL(`../art/${n}.webp`, import.meta.url).href, fetchArt = (n) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = art(n); });
const today = () => new Date().toLocaleDateString("sv-SE"), pause = (ms) => new Promise((ok) => setTimeout(ok, ms)), pickOne = (a) => a[Math.floor(Math.random() * a.length)];

// 낮은 단조 화음 위로 피아노가 드문드문 떨어진다
const CHORDS = [[110, 130.81, 164.81], [87.31, 130.81, 174.61], [73.42, 110, 146.83], [82.41, 123.47, 164.81]];
const song = ({ tone, noise, at }, n) => {
  const c = CHORDS[Math.floor(n / 8) % 4]; noise({ at, long: .03, vol: n % 2 ? .012 : .018, low: 2500, high: 6000, echo: .3 });
  if (n % 8 === 0) c.forEach((f, i) => { tone(f, { at, long: 9, attack: 2.5, type: "sawtooth", vol: .035, cut: 340, echo: .7 }); tone(f * 1.004, { at: at + i * .1, long: 9, attack: 3, type: "triangle", vol: .035, cut: 500 }); });
  if (Math.random() < (n % 8 < 4 ? .5 : .28)) { const f = c[Math.floor(Math.random() * 3)] * (Math.random() < .6 ? 4 : 2); tone(f, { at: at + Math.random() * .03, long: 2.8, vol: .05, echo: 1 }); tone(f * 2, { at, long: 1.2, vol: .014, echo: 1 }); }
};

export async function start(root) {
  await Promise.all([fetchArt("title"), ...FACE.map(fetchArt)]);
  const sound = makeSound({ beat: 1, song, bed: (s) => { s.drone({ low: 500, high: 5200, vol: .035 }); s.drone({ low: 60, high: 260, vol: .05 }); } }), k = kit(root, "all-liars", "모두 거짓말", sound);
  const save = makeSave("all-liars", { done: {}, now: {}, story: 0, day: "", streak: 0, best: 0 }); save.set(upgrade(save.get()));
  const fx = {
    paper: () => { sound.noise({ long: .16, vol: .16, low: 900, high: 7000, attack: .03, sweep: .4 }); sound.noise({ at: .09, long: .1, vol: .1, low: 1500, high: 8000 }); },
    pen: (v) => { for (let i = 0; i < (v === 2 ? 3 : 2); i++) sound.noise({ at: i * .07, long: .06, vol: .09, low: 2200, high: 6500, attack: .015, echo: .1 }); }, rub: () => sound.noise({ long: .14, vol: .06, low: 500, high: 2200, attack: .04, echo: .1 }),
    heart: (at) => { sound.tone(58, { at, long: .22, vol: .5, slide: .6, echo: .2 }); sound.tone(52, { at: at + .24, long: .24, vol: .36, slide: .6, echo: .2 }); }, step: () => { sound.tone(120, { long: .16, vol: .16, slide: .7 }); sound.noise({ long: .22, vol: .06, low: 300, high: 1800, attack: .05 }); }, string: () => sound.tone(740, { long: .5, vol: .05, slide: .97, type: "triangle", echo: .6 }), nose: () => { sound.tone(170, { long: .5, vol: .16, slide: 3.4, type: "triangle", echo: .4 }); sound.tone(90, { long: .16, vol: .4, slide: .6 }); sound.noise({ long: .08, vol: .16, low: 300, high: 3000 }); }, blow: () => sound.noise({ long: .7, vol: .16, low: 200, high: 2600, attack: .06, sweep: .2, echo: .5 }),
    thunder: (vol = .3) => { sound.noise({ long: 3.2, vol, low: 20, high: 420, attack: .02, sweep: .2, echo: .8 }); sound.noise({ at: .3, long: 2.4, vol: vol * .6, low: 20, high: 200, attack: .2, echo: .8 }); },
    stamp: () => { sound.tone(92, { long: .3, vol: .6, slide: .5 }); sound.noise({ long: .12, vol: .3, low: 100, high: 1600 }); }, win: () => [220, 261.6, 329.6, 440, 523.3].forEach((f, i) => { sound.tone(f, { at: .25 + i * .13, long: 2.4, vol: .09, echo: 1 }); sound.tone(f * 2, { at: .25 + i * .13, long: 1.4, vol: .03, echo: 1 }); }), lose: () => [220, 207.7, 174.6, 146.8].forEach((f, i) => sound.tone(f, { at: i * .22, long: 1.6, vol: .1, type: "triangle", echo: 1 })), pick: () => sound.tone(196, { long: .5, vol: .1, slide: .75, type: "triangle" }), tick: () => sound.tone(880, { long: .08, vol: .03 }),
  };

  // c: 사건, drafts: 고쳐 쓰는 중인 말, caught: 들통난 말, tried: 헛외친 고침, seats: 무대에 선 두 사람, stale: 다음에 비켜 줄 자리, hand: 바른 낱말을 고르는 중인 말
  let bolt = 0, c, mode, drafts, caught, tried, notes, chances, hinted, told, asked = -1, seats = [0, null], stale = 1, hand = -1, book = !!save.get().book, locked = true, busy = false, titled = true, mood = MOODS[0], gust = 0;
  k.hand.innerHTML = `<div class="flat"></div><canvas class="light" aria-hidden="true"></canvas><div class="shade" aria-hidden="true"></div>`;
  const flat = k.q(".flat"), canvas = k.q(".light"), light = makeLight(canvas, art); if (!light) canvas.hidden = true;
  let shot = 0; // 새 그림이 늦으면 앞 장면 대신 밑그림을 보여 준다
  const scene = (name, still) => { flat.style.backgroundImage = `url(${art(name)})`; if (!light) return; const mine = ++shot, late = setTimeout(() => { if (mine === shot) canvas.style.opacity = 0; }, 150); light.show(name, name === "title" && innerWidth < innerHeight ? .4 : .5, still || calm).then(() => { clearTimeout(late); if (mine === shot) canvas.style.opacity = 1; }); };
  /** 사건마다 방의 빛이 다르다. 비, 달빛, 난롯불, 폭풍, 안개, 정전 */
  const lightUp = (n) => { mood = MOODS[n % MOODS.length]; const [a, b, br, veil] = mood.css; for (const [x, v] of [["--g1", a], ["--g2", b], ["--br", br], ["--veil", veil]]) root.style.setProperty(x, v); };

  // ---------- 사건 열기 ----------
  const caseNo = () => Object.keys(save.get().done).length ? CASES.findIndex((_, i) => !save.get().done[i]) : 0;
  const roomOf = () => (c.scene ? c.scene.room : 0), LIGHT = [0, 1, 2, 4, 3, 5, 1, 0, 2, 3, 4, 5];
  /** mode: { type: case | daily | endless, thing, no?, seed?, level?, run? }. old는 하다 만 사건의 기록 */
  function open(next, old) {
    mode = next; c = mode.type === "case" ? story(mode.no) : create(mode.seed, mode.level);
    drafts = { ...old?.drafts }; caught = new Set((old?.caught ?? []).filter((j) => ["alibi", "act"].includes(c.says[j]?.kind))); tried = Array.isArray(old?.tried) ? old.tried : []; notes = old?.notes ?? {}; chances = old?.chances ?? 2; hinted = old?.hinted ?? false; told = new Set(old?.told ?? []); seats = old?.seats ?? [0, null]; stale = 1; asked = hand = -1; locked = busy = false;
    if (mode.type === "case" && save.get().renew) save.set({ renew: false }); lightUp(mode.type === "case" ? LIGHT[mode.no] : Math.abs(mode.seed)); scene(ROOM[roomOf()]); build(); store(); k.board.scrollTop = 0; ROOM.forEach((r) => light?.load(r)); coach(); if (!calm) { k.board.classList.remove("enter"); void k.board.offsetWidth; k.board.classList.add("enter"); }
  }
  const left = (key) => save.get().now[key], put = (key, rec) => save.set({ now: { ...save.get().now, [key]: rec } }); // 하다 만 수사. 종류마다 따로 남는다
  const openCase = (no) => open({ type: "case", no, thing: CASES[no][0] }, left(`case${no}`));
  const openDaily = () => { const old = left("daily"); if (old?.mode.date === today()) return open(old.mode, old); const d = daily(new Date()); open({ type: "daily", date: today(), ...d, thing: THINGS[d.seed % THINGS.length] }); };
  const round = (run, chances) => ({ mode: { type: "endless", run, seed: (Math.random() * 1e9) | 0, level: endless(run, STEPS.length - 1), thing: pickOne(THINGS) }, chances });
  const openEndless = () => { const r = left("endless") ?? round(0, 2); if (r.mode.level === undefined) r.mode = { ...r.mode, level: endless(r.mode.run, STEPS.length - 1) }; open(r.mode, r); };
  const again = () => (mode.type === "endless" ? openEndless() : open(mode));
  const resume = () => { if (save.get().renew) return openCase(0); const { story: at } = save.get(), n = left(`case${at}`) ? at : caseNo(); n < 0 ? (title(), list()) : openCase(n); };
  const label = () => (mode.type === "case" ? `${mode.no + 1}번째 사건` : mode.type === "daily" ? "오늘의 사건" : `끝없는 수사, ${mode.run + 1}번째`);
  const store = () => { if (locked) return; put(slot(mode), { mode, drafts, caught: [...caught], tried, notes, chances, hinted, told: [...told], seats }); if (mode.type === "case") save.set({ story: mode.no }); };

  // ---------- 그리기 ----------
  const portrait = (i) => `<div class="body" style="--root:${ROOT[i]}"><img class="calm" src="${art(FACE[i])}" alt=""><img class="lie" src="${art(FACE[i] + "-lie")}" alt=""><i style="--face:url(${art(FACE[i])})"></i><img class="nose" src="${art(FACE[i] + "-nose")}" alt=""></div>`;
  const strikeText = (q, x, d) => { const v = d[x.slot]; return x.slot in d ? `<s>${x.text}</s> <b>${v === null ? "?" : word(q.by, x.slot, v)}</b>` : x.text; };
  /** 고친 말을 글로만. 들통난 말과 되짚기에 쓴다 */
  const written = (q, d) => speak(q, d).map((x) => (x.slot ? strikeText(q, x, d) : x.text)).join("");
  /** 무대에서 크게 하는 말 하나 */
  function line(j) {
    const q = c.says[j], d = drafts[j] ?? {}; if (caught.has(j)) return `<p class="said"><span class="sr">들통난 거짓말. </span>${speak(q, d).map((x) => (x.slot ? `<span data-tie="${j},${x.slot}">${strikeText(q, x, d)}</span>` : x.text)).join("")}</p>`;
    const said = speak(q, d).map((x) => { if (!x.slot) return x.text; const on = x.slot in d, v = d[x.slot]; return `<span class="slot" data-tie="${j},${x.slot}"><button type="button" class="word" data-word="${x.slot}" aria-pressed="${on}"${on ? ` aria-label="${x.text}, 거짓으로 짚음"` : ""}>${x.text}</button>${on ? `<button type="button" class="new" data-refill="${x.slot}" aria-label="${v === null ? "바른 낱말을 고르세요" : `${word(q.by, x.slot, v)}, 고친 낱말`}">${v === null ? "?" : word(q.by, x.slot, v)}</button>` : ""}</span>`; }).join("");
    const empty = hand === j && Object.keys(d).find((s) => d[s] === null); return `<p class="said">${said}</p>${empty ? `<div class="act" role="group" aria-label="사실은 무엇일까요">${options(c, q, empty).map((v) => `<button type="button" class="pick" data-put="${v}">${word(q.by, empty, v)}</button>`).join("")}</div>` : ""}`;
  }
  const hot = (s, v) => c.scene && s in c.scene && c.scene[s] === v;
  const cast = (i) => c.says.flatMap((q, j) => (q.by === i ? [`<span class="brief${caught.has(j) ? " known" : ""}">${brief(q, drafts[j]).map((x) => `<span class="${x.fixed ? "mine" : ""}${hot(x.slot, x.v) ? " hot" : ""}">${x.text}</span>`).join(" ")}</span>`] : [])).join("");
  const table = (key) => `<table><caption>${TABLE[key][0]}</caption><thead><tr><td></td>${TABLE[key][1].slice(0, c.n).map((x, j) => `<th scope="col"${j === c.scene[key] ? ' class="hot"' : ""}>${x}</th>`).join("")}</tr></thead><tbody>${PEOPLE.slice(0, c.n).map((x, i) => `<tr><th scope="row">${x}</th>${Array.from({ length: c.n }, (_, j) => `<td><button type="button" data-cell="${cell(key, i, j)}"></button></td>`).join("")}</tr>`).join("")}</tbody></table>`;
  function build() {
    const gone = josa(mode.thing, "이", "가"), h = c.scene ? `<em>${TIMES[c.scene.time]}</em>에 <em>${ROOMS[c.scene.room]}</em>에서 ${gone} 사라졌습니다` : `${ROOMS[0]}에서 ${gone} 사라졌습니다`;
    const rule = !c.scene ? "" : `<p class="rule">${c.bold ? "<b>범인은 시각도 방도 속였습니다.</b> 다른 말에는 거짓이 한 낱말씩입니다." : "한마디에 <b>거짓은 한 낱말</b>입니다. 시각도 방도 겹치지 않습니다."}</p>`;
    k.board.innerHTML = `<div class="case" data-n="${c.n}">
      <header><h2>${h}</h2>${rule}</header>
      <div class="duel">${[0, 1].map((s) => `<article class="seat" data-seat="${s}" hidden><div class="bust"></div><p class="murmur" role="status"></p><div class="speech"></div></article>`).join("")}<svg class="tie" aria-hidden="true"></svg><p class="sr" data-tied role="status"></p><div class="clash"></div></div>
      <ul class="cast">${PEOPLE.slice(0, c.n).map((p, i) => `<li><button type="button" data-person="${i}"><img src="${art(FACE[i])}" alt=""><span class="who">${p}</span><span class="lines"></span></button></li>`).join("")}</ul>
      ${c.scene ? `<section class="book" aria-label="수첩" tabindex="-1" style="--rows:${c.n * 2};--tables:2">${table("time")}${table("room")}</section>` : ""}</div>`;
    shown.clear(); draw(); drawBook();
  }
  const shown = new Map(), swap = (e, html) => { if (shown.get(e) === html) return false; shown.set(e, html); e.innerHTML = html; return true; }; // 바뀐 곳만 다시 그린다
  function draw() {
    const at = document.activeElement?.closest?.(".speech, .clash") ? { ...document.activeElement.dataset, line: document.activeElement.closest("[data-say]")?.dataset.say } : null, two = seats[1] !== null; k.q(".duel").dataset.seats = two ? 2 : 1;
    seats.forEach((p, s) => {
      const e = k.q(`[data-seat="${s}"]`); e.hidden = p === null; if (p === null) { e.dataset.who = ""; return; } const says = c.says.map((q, j) => j).filter((j) => c.says[j].by === p).sort((x, y) => (x === main(c, p)) - (y === main(c, p))); // 알리바이를 맨 아래에 두어 실이 다른 말을 가리지 않게 한다
      if (e.dataset.who !== String(p)) { e.dataset.who = p; e.querySelector(".bust").innerHTML = portrait(p); e.querySelector(".murmur").textContent = ""; if (!calm) { e.classList.remove("near"); void e.offsetWidth; e.classList.add("near"); } } e.classList.toggle("caught", caught.has(main(c, p)));
      swap(e.querySelector(".speech"), `<h3>${PEOPLE[p]}<small>${WHO[p]}</small></h3>${says.map((j) => `<div class="say${j === main(c, p) ? "" : " more"}${caught.has(j) ? " caught" : ""}" data-say="${j}">${line(j)}</div>`).join("")}`);
    });
    k.board.querySelectorAll("[data-person]").forEach((e) => { const i = +e.dataset.person; e.setAttribute("aria-pressed", seats.includes(i)); e.classList.toggle("caught", caught.has(main(c, i))); swap(e.querySelector(".lines"), cast(i)); });
    const st = stance(c, drafts, caught, ...seats), go = st === "ok" ? shout(c, drafts, ...seats) : null, stop = go && tried.includes(go.tag); k.q(".clash").dataset.on = +!!go; swap(k.q(".clash"), go ? `<button type="button" class="call${go.blame !== null ? " blame" : ""}" data-call${stop ? " disabled" : ""}>${stop ? "이미 틀린 말" : go.blame !== null ? "범인으로 지목" : "거짓말!"}</button>` : "");
    k.mid.innerHTML = `<p class="lamps" role="img" aria-label="남은 등불 ${chances}">${[0, 1].map((i) => `<i class="${i < chances ? "on" : ""}"></i>`).join("")}</p><p class="label">${label()}</p>`; bookB.hidden = !c.scene; k.board.classList.toggle("open", book && !!c.scene); bookB.setAttribute("aria-pressed", book); store();
    if (at) { const box = at.line !== undefined && k.q(`.speech [data-say="${at.line}"]`), to = (box && (box.querySelector(".pick") ?? (at.word && !k.q("[data-call]:not(:disabled)") && box.querySelector(`[data-word="${at.word}"]`)))) || k.q("[data-call]:not(:disabled)") || box?.querySelector?.("button") || k.q(".speech button") || k.q("[data-person]"); to?.focus({ preventScroll: true }); }
    place(); tie(true);
  }
  function drawBook() { k.board.querySelectorAll("[data-cell]").forEach((e) => { const [key, i, j] = e.dataset.cell.split(","), v = notes[e.dataset.cell] ?? 0; e.dataset.v = v; e.setAttribute("aria-label", `${PEOPLE[i]}, ${TABLE[key][1][j]}: ${["모름", "아님", "맞음"][v]}`); }); }
  /** 같은 시각이나 같은 방을 말한 낱말끼리 붉은 실로 잇는다 */
  let tied = "";
  function tie(fresh) {
    const svg = k.q(".tie"); if (!svg) return; const list = threads(c, drafts, ...seats), box = k.q(".duel").getBoundingClientRect(), sig = list.map((x) => `${x.from.j}${x.from.slot}${x.to.j}`).join() + seats.join(), grow = fresh && sig !== tied && list.length; tied = sig; k.board.querySelectorAll(".tied").forEach((e) => e.classList.remove("tied")); let out = "";
    for (const x of list) {
      const [a, b] = [x.from, x.to].map((y) => k.q(`[data-tie="${y.j},${y.slot}"]`)); if (!a || !b) continue; a.classList.add("tied"); b.classList.add("tied"); const p = [a, b].map((e) => { const h = (e.querySelector(".new, b") ?? e.querySelector(".word") ?? e).getBoundingClientRect(); return { x: h.left - box.left + h.width / 2, t: h.top - box.top, b: h.bottom - box.top }; }), stack = Math.abs(p[0].b - p[1].b) > 130, y0 = p[0].b + 1, y1 = stack ? p[1].t - 1 : p[1].b + 1, sag = stack ? 0 : 20 + Math.abs(p[1].x - p[0].x) * .05;
      const d = stack ? `M${p[0].x} ${y0}C${p[0].x + 16} ${y0 + (y1 - y0) * .45} ${p[1].x - 20} ${y1 - (y1 - y0) * .4} ${p[1].x} ${y1}` : `M${p[0].x} ${y0}C${p[0].x + (p[1].x - p[0].x) * .28} ${y0 + sag} ${p[1].x - (p[1].x - p[0].x) * .28} ${y1 + sag} ${p[1].x} ${y1}`; out += `<g class="${grow ? "grow" : ""}"><path class="dark" d="${d}"/><path class="red" pathLength="1" d="${d}"/><path class="twist" d="${d}"/>${[[p[0].x, y0], [p[1].x, y1]].map(([X, Y]) => `<circle cx="${X}" cy="${Y}" r="5"/>`).join("")}</g>`;
    }
    svg.innerHTML = out; const say = list.map((x) => `둘 다 ${josa(x.slot === "time" ? TIMES[x.v] : ROOMS[x.v], "을", "를")} 말했습니다.`).join(" "), t = k.q("[data-tied]"); if (t.textContent !== say) t.textContent = say; if (grow) fx.string();
  }
  /** 첫 사건은 글 대신 짚을 곳을 밝혀 준다. 그 뒤로는 막힌 까닭만 한 줄로 알린다 */
  function coach() {
    const no = mode.type === "case" ? mode.no : 99, st = stance(c, drafts, caught, ...seats), any = seats.some((p) => p !== null && !caught.has(main(c, p)) && ready(drafts[main(c, p)] ?? {})), touched = Object.keys(drafts).length > 0; k.board.classList.toggle("first", no === 0 && !caught.size); k.board.classList.toggle("lead", no < 3 && !!c.scene && seats[1] === null); if (!c.scene) return k.tip(no === 0 && !touched && !caught.size ? "모두 거짓말입니다. 노란 말을 뒤집으세요." : "");
    k.tip(st === "clash" ? "붉은 실이 남았습니다. 두 사람이 같은 때나 같은 방에 있을 수는 없습니다." : st === "alone" && (any || (no < 3 && !touched)) ? (any ? "다른 얼굴을 눌러 맞세우세요. 그 말까지 고치면 외칠 수 있습니다." : "다른 얼굴을 누르면 두 말을 맞댑니다.") : st === "open" && any ? "맞댄 사람의 말도 고쳐야 외칠 수 있습니다. 서로가 서로의 근거입니다." : st === "open" && no < 3 && !touched ? "거짓인 낱말을 짚으세요." : "");
  }

  // ---------- 조작 ----------
  const jolt = (e, name) => { if (calm || !e) return; e.classList.remove(name); void e.offsetWidth; e.classList.add(name); }, seatOf = (p) => k.q(`[data-seat="${seats.indexOf(p)}"]`);
  /** 짚인 사람의 대꾸. 얼굴 곁에 뜬다 */
  const quote = (p, t = "") => k.board.querySelectorAll(".seat").forEach((e) => { const on = e.dataset.who === String(p) && t; e.querySelector(".murmur").textContent = on ? `"${t}"` : ""; if (on) jolt(e.querySelector(".murmur"), "say-in"); });
  /** 얼굴을 누르면 무대로 나온다. 둘이 차 있으면 먼저 나온 사람이 비켜선다. 무대에 있는 사람을 누르면 물러난다 */
  function seat(p) {
    const s = seats.indexOf(p); hand = -1; if (!c.scene) { if (s === 0) return; seats = [p, null]; stale = 1; } // 첫 사건은 맞대지 않고 한 사람씩 본다
    else if (s >= 0) { if (seats[1] === null) return; seats = [seats[1 - s], null]; stale = 1; } else if (seats[1] === null) { seats = [seats[0], p]; stale = 0; } else { seats = seats.map((x, i) => (i === stale ? p : x)); stale = 1 - stale; }
    fx.step(); draw(); const own = c.says[main(c, p)]; if (s < 0) quote(p, caught.has(main(c, p)) ? confess(own, drafts[main(c, p)]) : own.kind === "alibi" ? EXCUSE[p][own.room] : pickOne(REACT[p])); else quote(-1); coach(); clear(); reach();
  }
  const clear = () => k.board.querySelectorAll(".point").forEach((e) => e.classList.remove("point"));
  const touchSeat = (p) => { const s = seats.indexOf(p); if (seats[1] !== null) stale = 1 - s; };
  function touchWord(j, s) { const q = c.says[j]; touchSeat(q.by); hand = j; drafts = { ...drafts, [j]: strike(c, q, drafts[j] ?? {}, s) }; if (!Object.keys(drafts[j]).length) { delete drafts[j]; fx.rub(); quote(-1); } else { fx.pen(1); jolt(seatOf(q.by)?.querySelector(".body"), "flinch"); quote(q.by, pickOne(REACT[q.by])); } draw(); coach(); }
  function putWord(j, v) { const s = Object.keys(drafts[j]).find((x) => drafts[j][x] === null); drafts = { ...drafts, [j]: { ...drafts[j], [s]: v } }; hand = -1; fx.pen(2); quote(-1); draw(); coach(); }
  function refill(j, s) { hand = j; if (options(c, c.says[j], s).length > 1 && Object.keys(drafts[j]).length === 1) drafts = { ...drafts, [j]: { [s]: null } }; draw(); coach(); }
  const reach = () => k.board.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  function call() {
    if (busy || locked || stance(c, drafts, caught, ...seats) !== "ok") return; const s = shout(c, drafts, ...seats); if (tried.includes(s.tag)) return; if (s.blame !== null) return confront(s);
    if (s.right) return expose(s.js, () => { coach(); quote(-1); s.js.forEach((j) => { const p = c.says[j].by; seatOf(p).querySelector(".murmur").textContent = `"${confess(c.says[j], drafts[j])}"`; }); });
    chances--; tried = [...tried, s.tag]; if (chances <= 0) locked = true; gust = 1; fx.blow(); fx.lose(); draw(); k.board.querySelectorAll(".seat:not([hidden])").forEach((e) => jolt(e, "no")); const p = c.says[s.js[0]].by;
    if (locked) { put(slot(mode), undefined); return verdict(p, false, false, true); } quote(p, MISS[p]); k.tip(s.js.length > 1 ? "둘 가운데 틀린 말이 있습니다. 등불이 하나 꺼졌습니다." : "등불이 하나 꺼졌습니다."); k.q(".speech .word")?.focus({ preventScroll: true });
  }
  /** 거짓말이 들통난다. 촛불이 흔들리고 코가 차례로 자란다 */
  function expose(js, then) {
    js = js.filter((j) => !caught.has(j)); js.forEach((j) => caught.add(j)); hand = -1; gust = 1; fx.stamp(); if (navigator.vibrate && touch) navigator.vibrate(40); const cry = document.createElement("p"); cry.className = "cry"; cry.setAttribute("aria-hidden", "true"); cry.textContent = "거짓말!"; k.q(".duel").append(cry); setTimeout(() => cry.remove(), calm ? 500 : 900); draw();
    js.forEach((j, n) => { const e = seatOf(c.says[j].by); e?.style.setProperty("--wait", `${n * .28}s`); jolt(e, "pop"); sound.later(calm ? 0 : 180 + n * 280, () => fx.nose()); }); then?.(); if (!document.activeElement || document.activeElement === document.body) k.q("[data-person]:not(.caught)")?.focus({ preventScroll: true });
  }
  const tipB = k.button("귀띔", () => {
    const h = hint(c, drafts, caught, told); fx.tick(); clear(); const point = (says) => [...new Set(says.map((j) => c.says[j].by))].map((p) => { k.q(`[data-person="${p}"]`)?.classList.add("point"); return p; });
    if (h.done) return k.tip(c.scene ? "범인과 다른 한 사람을 맞세우고 지목하세요." : "이제 범인을 지목할 수 있습니다."); hinted = true;
    if (h.wrong !== undefined) { const [p] = point([h.wrong]); k.tip(`${PEOPLE[p]}의 말을 잘못 고쳤습니다. 다시 보세요.`); }
    else { const ps = point(h.step.say), names = ps.map((p) => PEOPLE[p]).join(", "); if (asked === h.k) { told.add(h.k); asked = -1; if (c.scene) { const on = [...new Set([h.step.about, ...ps])].slice(0, 2); seats = [on[0], on[1] ?? null]; stale = 1; hand = -1; draw(); quote(-1); point(h.step.say); } k.tip(h.step.why); } else { asked = h.k; k.tip(ps.length > 1 ? `${names}의 말을 맞대어 보세요. 한 번 더 누르면 풀어 드립니다.` : `${names}의 말을 보세요. 한 번 더 누르면 풀어 드립니다.`); } } store();
  }, "quiet");
  const bookB = k.button("수첩", () => {
    const e = k.q(".book"), narrow = matchMedia("(max-width: 900px)").matches, seen = book && (!narrow || e.getBoundingClientRect().top < innerHeight * .5);
    book = !seen; save.set({ book }); fx.paper(); draw(); if (narrow) k.board.scrollTo({ top: book ? e.offsetTop - 8 : 0, behavior: calm ? "auto" : "smooth" }); if (book) e.focus({ preventScroll: true });
  }, "quiet");
  k.listen(k.board, "click", (e) => {
    const b = e.target.closest("button"); if (!b || locked || busy) return; const j = +b.closest("[data-say]")?.dataset.say;
    if (b.dataset.person) seat(+b.dataset.person); else if (b.dataset.word) touchWord(j, b.dataset.word); else if (b.dataset.refill) refill(j, b.dataset.refill); else if (b.dataset.put) putWord(j, +b.dataset.put); else if (b.dataset.call !== undefined) call();
    else if (b.dataset.cell) { const [key, i, x] = b.dataset.cell.split(","); notes = press(notes, key, +i, +x); notes[b.dataset.cell] ? fx.pen(notes[b.dataset.cell]) : fx.rub(); drawBook(); store(); }
  });
  k.listen(k.board, "transitionend", () => tie()); k.listen(k.board, "animationend", (e) => { if (e.target.closest?.(".seat")) tie(); });
  k.listen(window, "keydown", (e) => {
    if (titled || e.ctrlKey || e.metaKey || e.altKey) return; const way = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.code];
    if (k.paused) { const b = way && k.q(`.review [data-go="${way[1] > 0 || way[0] > 0 ? "next" : "prev"}"]`); if (b && !b.disabled) { e.preventDefault(); b.click(); } return; }
    const at = document.activeElement, all = (s) => [...k.board.querySelectorAll(s)];
    if (way && at?.dataset.cell) { const list = all("[data-cell]"), q = list.indexOf(at) + way[1] + way[0] * c.n; if (list[q]) { e.preventDefault(); list[q].focus(); } }
    else if (way && !at?.closest(".foot, .corner")) { // 좌우는 옆 낱말이나 옆 얼굴, 위아래는 말과 얼굴 사이
      e.preventDefault(); const faces = all("[data-person]"), words = all(".speech button, [data-call]:not(:disabled)"), low = faces.includes(at); if (way[1]) { const l = low ? faces : words, q = l.indexOf(at); l[q < 0 ? 0 : (q + way[1] + l.length) % l.length]?.focus(); } else (low ? words[0] : faces[seats[0]] ?? faces[0])?.focus();
    } else if (e.repeat) return; else if (e.code === "Escape") menu(); else if (e.code === "KeyH") tipB.click(); else if (e.code === "KeyN" && !bookB.hidden) bookB.click(); else if (+e.key >= 1 && +e.key <= c.n) { seat(+e.key - 1); k.q(".speech button")?.focus({ preventScroll: true }); }
  });

  // ---------- 지목 ----------
  const face = (i, cls = "", mark = "") => `<div class="face ${cls}">${portrait(i)}<span class="sr">${PEOPLE[i]}</span>${mark}</div>`;
  /** s는 shout의 결과. 지목은 두 말이 모두 맞아야 통한다 */
  function confront(s) {
    if (busy || locked) return; fx.pick(); const i = s.blame, other = s.js.map((j) => c.says[j].by).find((p) => p !== i), own = main(c, i);
    k.panel(`<div class="trial">${face(i)}<div class="talk"><p>${WHO[i]}</p><h2>${josa(PEOPLE[i], "이", "가")} 범인입니까?</h2><p class="said">${written(c.says[own], drafts[own])}</p>${other === undefined ? "" : `<p class="said proof"><small>근거로 든 ${PEOPLE[other]}의 말</small>${written(c.says[main(c, other)], drafts[main(c, other)])}</p><p class="line2">지목은 한 번뿐입니다. 둘 가운데 하나라도 틀리면 수사가 끝납니다.</p>`}<div class="row"><button type="button" class="btn" data-go="yes">지목하기</button><button type="button" class="ghost" data-go="no" data-first>다시 생각하기</button></div></div></div>`, (v) => { if (v === "yes") { reveal(s, other); return true; } if (busy) return true; }, { esc: "no", kind: "court" });
  }
  async function reveal(s, other) {
    if (busy) return; busy = true; const o = k.q(".over"), i = s.blame, win = s.right; o.classList.add("dark"); o.querySelector(".talk").inert = true; fx.heart(.1); fx.heart(.85); if (!calm) await pause(1650); if (!k.q(".trial")) return;
    locked = true; hand = -1; if (win) { s.js.forEach((j) => caught.add(j)); bolt = 1; gust = 1; fx.thunder(.4); fx.stamp(); sound.later(550, () => fx.nose()); fx.win(); if (navigator.vibrate && touch) navigator.vibrate(60); } else { chances = 0; fx.blow(); fx.lose(); }
    draw(); put(slot(mode), undefined); const all = win && finish(); busy = false; verdict(i, win, all, false, !win && i === c.culprit ? other : undefined);
  }
  /** 결과를 저장한다. 방금 열두 사건을 모두 끝냈으면 참 */
  function finish() {
    const s = save.get(), clean = chances === 2 && !hinted, ends = () => CASES.every((_, n) => save.get().done[n]), was = ends(); let part = {};
    if (mode.type === "case") part.done = { ...s.done, [mode.no]: Math.max(s.done[mode.no] ?? 0, clean ? 2 : 1) };
    if (mode.type === "daily") part = { day: mode.date, streak: streak(s, mode.date) };
    if (mode.type === "endless") { part.best = Math.max(s.best, mode.run + 1); put("endless", round(mode.run + 1, lampsAfter(chances, mode.run + 1))); } save.set(part); return !was && ends();
  }
  /** slip이면 지목이 아니라 낱말을 두 번 잘못 짚어 끝난 것이다 */
  function verdict(i, win, last, slip, weak) {
    const clean = chances === 2 && !hinted, p = PEOPLE[i], s = save.get(), said = slip || weak !== undefined ? MISS[i] : `제가 ${LAST[i][win ? 0 : 1]}.`.replace("제가 안", "저는 안"); // 여기서도 모두 거짓말만 한다
    const order = c.scene ? [...Array(c.n).keys()].sort((x, y) => c.truth.time[x] - c.truth.time[y]) : [];
    const note = win ? (mode.type === "daily" ? `오늘의 사건을 해결했습니다. 연속 ${s.streak}일째입니다.` : mode.type === "endless" ? `${mode.run + 1}건을 이어서 해결했습니다. 최고 기록은 ${s.best}건입니다.` : clean && c.scene ? "한 번에, 귀띔 없이 해결했습니다." : "") : mode.type === "endless" ? `${mode.run}건을 해결하고 등불이 모두 꺼졌습니다.` : "등불이 모두 꺼졌습니다.";
    const next = win ? (mode.type === "case" ? (last ? "마지막 장면" : mode.no < CASES.length - 1 ? "다음 사건" : "사건 목록") : mode.type === "endless" ? "다음 사건" : "처음 화면") : "다시 수사하기";
    k.panel(`<div class="trial ${win ? "win" : "miss"}">${face(i, win ? "guilty" : "", slip ? "" : `<b class="stamp">${win ? "범인" : weak !== undefined ? "근거 틀림" : "범인 아님"}</b>`)}<div class="talk"><p class="quote">"${said}"</p><h2>${win ? `범인은 ${josa(p, "이었", "였")}습니다` : slip ? "거짓말을 놓쳤습니다" : weak !== undefined ? "근거가 무너졌습니다" : `${josa(p, "은", "는")} 범인이 아닙니다`}</h2>${win && c.scene ? `<ol>${order.map((x) => `<li${x === c.culprit ? ' class="it"' : ""}><b>${TIMES[c.truth.time[x]]}</b>${josa(PEOPLE[x], "은", "는")} ${ROOMS[c.truth.room[x]]}에 있었습니다.</li>`).join("")}</ol>` : win ? `<p class="line2">가져갔다는 말도, 안 가져갔다는 말도 거짓이었습니다.</p>` : slip ? "" : weak !== undefined ? `<p class="line2">${PEOPLE[weak]}의 말을 잘못 고쳤습니다. ${josa(p, "은", "는")} 빠져나갔습니다.</p>` : `<p class="line2">이 말도 거짓말이기 때문입니다.</p>`}${note ? `<p class="line2">${note}</p>` : ""}<div class="row"><button type="button" class="btn" data-go="next">${next}</button>${c.scene ? `<button type="button" class="ghost" data-go="review">추리 되짚기</button>` : ""}</div></div></div>`, (v) => {
      if (v === "review") { review(0, () => verdict(i, win, last, slip, weak)); return true; } if (!win) return void again();
      if (mode.type === "endless") return void openEndless(); if (mode.type === "daily") return void title(); if (last) { ending(); return true; } if (mode.no < CASES.length - 1) return void openCase(mode.no + 1); list(); return true;
    }, { kind: "court", wait: win && !calm ? 1500 : 500, esc: "next" });
  }
  /** 범인까지 가는 추리를 한 단계씩 보여 준다. 표 대신 그 단계에 쓰인 말을 나란히 놓는다 */
  function review(n, done) {
    const { steps } = c.proof, s = steps[n], lies = {}; steps.slice(0, n + 1).forEach((x) => { if (x.lie >= 0) lies[x.about] = x.lie; }); fx.pen(1); const end = n === steps.length - 1;
    const mark = (q) => { const f = KINDS[q.kind].fix(c, q, c.truth); if (q.kind !== "alibi") return KINDS[q.kind].slots.length > 1 ? {} : ["place", "clock"].includes(q.kind) ? { [KINDS[q.kind].slots[0]]: null } : f; const v = lies[q.by]; if (v === undefined) return {}; const sure = steps.slice(0, n + 1).some((x) => x.about === q.by && x.sure); return Object.fromEntries((v === 2 ? ["time", "room"] : [["time", "room"][v]]).map((x) => [x, sure ? f[x] : null])); };
    k.panel(`<div class="review"><p class="count">추리 되짚기, ${steps.length}단계 중 ${n + 1}단계</p><ul>${s.say.map((j) => { const q = c.says[j]; return `<li><img src="${art(FACE[q.by])}" alt="${PEOPLE[q.by]}"><p class="say said">${written(q, mark(q))}</p></li>`; }).join("")}</ul><h2>${s.why}</h2>${end ? `<p class="line2">${ROOMS[c.scene.room]}에 있던 사람은 ${PEOPLE[c.culprit]}입니다.</p>` : ""}<div class="row"><button type="button" class="ghost" data-go="prev"${n ? "" : " disabled"}>이전</button><button type="button" class="btn" data-go="${end ? "done" : "next"}" data-first>${end ? "닫기" : "다음"}</button>${end ? "" : `<button type="button" class="ghost" data-go="done">닫기</button>`}</div></div>`, (v) => { v === "done" ? done() : review(n + (v === "next" ? 1 : -1), done); return true; }, { esc: "done", kind: "study", wait: 0 });
  }
  function ending() { scene("title"); fx.win(); k.panel(`<div class="last"><h2>열두 사건을 모두 해결했습니다</h2><p class="quote">"이 저택에서는 아무 일도 없었어요."</p><p class="line2">다섯 사람이 입을 모아 말했습니다.</p><div class="row"><button type="button" class="btn" data-go="endless">끝없는 수사 시작하기</button><button type="button" class="ghost" data-go="title">처음 화면</button></div></div>`, (v) => (v === "endless" ? openEndless() : title()), { kind: "end" }); }

  // ---------- 메뉴와 시작 화면 ----------
  const link = `<a href="https://github.com/choijunhuk/all-liars">코드 보기</a>`;
  function menu() { k.panel(`<div class="menu"><h2>잠시 멈춤</h2>${k.volume()}<button type="button" class="btn" data-go="back">계속하기</button><button type="button" class="ghost" data-go="again">고친 말 지우기<small>등불과 들통난 거짓말은 그대로입니다</small></button><button type="button" class="ghost" data-go="list">사건 목록</button><button type="button" class="ghost" data-go="rules">규칙과 조작</button><button type="button" class="ghost" data-go="title">처음 화면</button>${link}</div>`, (v) => { if (v === "again") { drafts = Object.fromEntries(Object.entries(drafts).filter(([j]) => caught.has(+j))); notes = {}; hand = -1; draw(); drawBook(); coach(); return; } if (v === "list") { list(menu); return true; } if (v === "rules") { rules(menu); return true; } if (v === "title") title(); }, { esc: "back", kind: "plain" }); }
  function rules(done) { k.panel(`<div class="rules"><h2>규칙과 조작</h2><ul><li>모두 거짓말을 합니다. 한마디에 거짓은 한 낱말입니다.</li><li>한 사람은 한 시각에 한 방에 있었습니다. 시각도 방도 서로 겹치지 않습니다.</li><li>얼굴을 누르면 무대로 나옵니다. 두 사람을 맞대면 같은 시각이나 같은 방을 말한 낱말이 붉은 실로 이어집니다.</li><li>두 사람의 알리바이를 모두 고쳐야 외칠 수 있습니다. 서로가 서로의 근거입니다.</li><li>헛외치면 등불이 하나 꺼집니다. 두 번이면 끝입니다. 범인 지목은 한 번뿐입니다.</li><li>범인은 물건이 사라진 시각에 그 방에 있던 사람입니다.</li></ul>${touch ? "" : `<p class="line2">1에서 5 사람 부르기, 화살표 이동, Enter 짚기, H 귀띔, N 수첩, M 소리</p>`}<div class="row"><button type="button" class="btn" data-go="ok">닫기</button></div></div>`, () => { if (done) { done(); return true; } }, { esc: "ok", kind: "plain" }); }
  function list(done) {
    const s = save.get(), count = Object.keys(s.done).length, clean = Object.values(s.done).filter((v) => v === 2).length;
    k.panel(`<div class="files"><h2>사건 목록</h2><p class="line2">${count ? `${count}건을 해결했습니다.${clean ? ` 그중 ${clean}건은 한 번에, 귀띔 없이 해결했습니다.` : ""}` : "사건을 두 개씩 미리 열어 볼 수 있습니다."}</p><ul>${CASES.map(([thing], i) => { const v = s.done[i] ?? 0, shut = !v && i > count + 1; return `<li><button type="button" data-go="${i}"${shut ? " disabled" : ""}${i === Math.max(0, caseNo()) ? " data-first" : ""}><b>${i + 1}</b><span>${shut ? "잠긴 사건" : `사라진 ${thing}`}</span>${v ? `<i class="seal${v === 2 ? " gold" : ""}">해결</i>` : ""}</button></li>`; }).join("")}</ul><div class="row"><button type="button" class="ghost" data-go="daily">오늘의 사건${left("daily")?.mode.date === today() ? ", 이어서" : s.day === today() ? ", 해결함" : ""}</button><button type="button" class="ghost" data-go="endless">끝없는 수사${left("endless") ? ", 이어서" : s.best ? `, 최고 ${s.best}건` : ""}</button><button type="button" class="ghost" data-go="back">닫기</button></div></div>`, (v) => { if (v === "back") { if (titled) return void title(); if (done) { done(); return true; } if (locked) return void title(); return; } go(v); }, { esc: "back", kind: "plain" });
  }
  const go = (v) => { hideTitle(); v === "daily" ? openDaily() : v === "endless" ? openEndless() : v === "resume" ? resume() : openCase(+v); };
  const cover = document.createElement("div"); cover.className = "title"; root.insertBefore(cover, k.q(".over"));
  const hideTitle = () => { if (!titled) return; titled = false; cover.classList.add("off"); cover.inert = true; root.classList.remove("intro"); };
  function title() {
    titled = true; locked = true; lightUp(0); scene("title"); const s = save.get(), old = left(`case${s.story}`) || Object.keys(s.done).length; root.classList.add("intro"); cover.classList.remove("off"); cover.inert = false;
    cover.innerHTML = `<div class="copy"><h2>모두 거짓말</h2><p>용의자 전원이 거짓말을 합니다.<br>두 말을 맞대어 거짓을 깨뜨리세요.</p></div><nav><button type="button" class="btn" data-go="resume">${s.renew ? "바뀐 규칙으로 수사" : old ? "이어서 수사" : "수사 시작"}</button><button type="button" class="ghost" data-go="daily">오늘의 사건</button><button type="button" class="ghost" data-go="list">사건 목록</button></nav>`; cover.querySelector(".btn").focus({ preventScroll: true });
  }
  cover.addEventListener("click", (e) => { const v = e.target.closest("[data-go]")?.dataset.go; if (!v) return; sound.start(); fx.pick(); v === "list" ? list() : go(v); }); k.q("[data-menu]").addEventListener("click", () => (titled ? 0 : menu()));

  // ---------- 빛 ----------
  let wait = 5, mx = .5, my = .42, lx = .5, ly = .42, hush = 0, open_ = 0, busts = [], frame = 0; const shade = k.q(".shade");
  function place() { busts = [...k.board.querySelectorAll(".seat:not([hidden]) .bust")].map((e) => { const b = e.getBoundingClientRect(); return { e, x: b.left, y: b.top, w: b.width }; }); }
  const size = () => { light?.size(); place(); if (!titled) tie(); }; size(); k.listen(window, "resize", size); k.listen(k.board, "scroll", () => place(), { passive: true });
  k.listen(window, "pointermove", (e) => { if (e.pointerType === "touch") return; mx = e.clientX / innerWidth; my = e.clientY / innerHeight; });
  const gustNow = (t) => (gust > 0 ? gust * (.42 + .3 * Math.sin(t * 31) + .2 * Math.sin(t * 53)) : 0); // 바람에 촛불이 눕는다
  k.loop((dt, t) => { gust = Math.max(0, gust - dt * .95);
    if (calm && frame++ % 12) return; // 움직임을 줄인 설정에서는 가끔만 다시 그린다
    if (touch && !calm) { mx = .5 + Math.sin(t * .21) * .3; my = .38 + Math.sin(t * .33) * .12; } let gx = mx, gy = my; if (!titled && busts.length) { const b = busts[Math.max(0, busts.length - 1 - stale)] ?? busts[0]; gx = gx * .45 + .55 * (b.x + b.w / 2) / innerWidth; gy = gy * .45 + .55 * (b.y + b.w * .45) / innerHeight; } // 막 나온 사람 쪽으로 등불이 기운다
    const e = calm ? 1 : Math.min(1, dt * 4); lx += (gx - lx) * e; ly += (gy - ly) * e; hush += ((k.paused && !titled ? 1 : 0) - hush) * (calm ? 1 : Math.min(1, dt * 5)); open_ = calm ? 1 : Math.min(1, open_ + dt * 1.2);
    const flick = calm ? 1 : 1 + Math.sin(t * 9.7) * .05 + Math.sin(t * 23.1) * .04 + Math.sin(t * 3.1) * .07 + (Math.random() - .5) * .05 - gustNow(t); bolt = Math.max(0, bolt - dt * 1.3); if (!calm && mood.bolt && (wait -= dt) < 0) { wait = mood.bolt * (.8 + Math.random()); bolt = 1; sound.later(500 + Math.random() * 900, () => fx.thunder(.16)); }
    const flash = calm ? 0 : bolt * (.55 + .45 * Math.sin(bolt * 38)); light?.draw(dt, { t, flick, mood: titled ? MOODS[0] : mood, bolt: flash, hush, open: open_, lamp: [lx, ly], par: calm ? [0, 0] : [(lx - .5) * .035, (ly - .5) * .022] });
    shade.style.opacity = 1 - flash * .35; for (const b of busts) { b.e.style.setProperty("--gx", `${(lx * innerWidth - b.x).toFixed(0)}px`); b.e.style.setProperty("--gy", `${(ly * innerHeight - b.y).toFixed(0)}px`); b.e.style.setProperty("--f", (flick * .9 - .1 + flash * .6).toFixed(3)); if (!calm) b.e.style.setProperty("--sx", `${((.5 - lx) * 14).toFixed(1)}px`); }
  });
  await light?.load("title"); title();
  return { stop: () => { light?.stop(); k.stop(); }, go, open, title, list, menu, get state() { return { c, seats, tried, drafts, caught, notes, chances, mode, locked, titled, busy }; } };
}
