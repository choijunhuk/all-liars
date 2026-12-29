import { kit, makeSave, calm, touch } from "./kit.js";
import { PEOPLE, ROOMS, TIMES, STEPS, create, holds, josa } from "./rules.js";
import { cell, seen, press, write, cross, record, about, hint } from "./notes.js";
import { slot, upgrade, streak, lampsAfter } from "./progress.js";
import { CASES, THINGS, daily } from "./cases.js";
import { makeSound } from "./sound.js";
import { makeLight } from "./light.js";

const FACE = ["seoyun", "dohyeon", "harin", "minjae", "gaon"], ROOM = ["library", "kitchen", "greenhouse", "attic", "parlor"], WHO = ["저택의 안주인", "사업가", "정원사", "집사", "소설가"];
const TABLE = { room: ["어느 방으로", PEOPLE, ROOMS], time: ["몇 시에", PEOPLE, TIMES], both: ["그 방에는 몇 시에", ROOMS, TIMES] }, COUNT = ["", "", "", "세", "네", "다섯"];
const art = (n) => new URL(`../art/${n}.webp`, import.meta.url).href, fetchArt = (n) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = art(n); });
const to = (w) => w + ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 % 8 ? "으로" : "로"), today = () => new Date().toLocaleDateString("sv-SE"), pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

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
    heart: (at) => { sound.tone(58, { at, long: .22, vol: .5, slide: .6, echo: .2 }); sound.tone(52, { at: at + .24, long: .24, vol: .36, slide: .6, echo: .2 }); }, blow: () => sound.noise({ long: .7, vol: .16, low: 200, high: 2600, attack: .06, sweep: .2, echo: .5 }),
    thunder: (vol = .3) => { sound.noise({ long: 3.2, vol, low: 20, high: 420, attack: .02, sweep: .2, echo: .8 }); sound.noise({ at: .3, long: 2.4, vol: vol * .6, low: 20, high: 200, attack: .2, echo: .8 }); },
    stamp: () => { sound.tone(92, { long: .3, vol: .6, slide: .5 }); sound.noise({ long: .12, vol: .3, low: 100, high: 1600 }); }, win: () => [220, 261.6, 329.6, 440, 523.3].forEach((f, i) => { sound.tone(f, { at: .25 + i * .13, long: 2.4, vol: .09, echo: 1 }); sound.tone(f * 2, { at: .25 + i * .13, long: 1.4, vol: .03, echo: 1 }); }), lose: () => [220, 207.7, 174.6, 146.8].forEach((f, i) => sound.tone(f, { at: i * .22, long: 1.6, vol: .1, type: "triangle", echo: 1 })), pick: () => sound.tone(196, { long: .5, vol: .1, slide: .75, type: "triangle" }), tick: () => sound.tone(880, { long: .08, vol: .03 }),
  };

  let c, mode, notes, flipped, out, chances, hinted, undo, locked = true, accusing = false, busy = false, stepNo = 0, titled = true, target = null;
  k.hand.innerHTML = `<div class="flat"></div><canvas class="light" aria-hidden="true"></canvas><div class="shade" aria-hidden="true"></div>`;
  const flat = k.q(".flat"), canvas = k.q(".light"), light = makeLight(canvas, art); if (!light) canvas.hidden = true;
  const scene = (name, still) => { flat.style.backgroundImage = `url(${art(name)})`; light?.show(name, name === "title" && innerWidth < innerHeight ? .4 : .5, still || calm); };

  // ---------- 사건 열기 ----------
  const caseNo = () => Object.keys(save.get().done).length ? CASES.findIndex((_, i) => !save.get().done[i]) : 0;
  /** mode: { type: case | daily | endless, seed, level, thing, no?, run? }. old는 하다 만 사건의 기록 */
  function open(next, old) {
    mode = next; c = create(mode.seed, mode.level); notes = old?.notes ?? {}; flipped = new Map(old?.flipped ?? []); out = new Set(old?.out ?? []); chances = old?.chances ?? 2; hinted = old?.hinted ?? false; undo = []; locked = busy = false; accuseMode(false);
    scene(ROOM[c.room]); build(); draw(); k.board.scrollTop = 0; syncJump(); ROOM.forEach((r) => light?.load(r)); guide(); if (!calm) { k.board.classList.remove("enter"); void k.board.offsetWidth; k.board.classList.add("enter"); }
  }
  const left = (key) => save.get().now[key], put = (key, rec) => save.set({ now: { ...save.get().now, [key]: rec } }); // 하다 만 수사. 종류마다 따로 남는다
  const openCase = (no) => { const old = left(`case${no}`); open(old?.mode ?? { type: "case", no, seed: CASES[no][0], level: no, thing: CASES[no][1] }, old); };
  const openDaily = () => { const old = left("daily"); if (old?.mode.date === today()) return open(old.mode, old); const d = daily(new Date()); open({ type: "daily", date: today(), ...d, thing: THINGS[d.seed % THINGS.length] }); };
  const round = (run, chances) => ({ mode: { type: "endless", run, seed: (Math.random() * 1e9) | 0, level: Math.min(STEPS.length - 1, 2 + run), thing: THINGS[(Math.random() * THINGS.length) | 0] }, chances }), openEndless = () => { const r = left("endless") ?? round(0, 2); open(r.mode, r); };
  const again = () => (mode.type === "endless" ? openEndless() : open(mode));
  const resume = () => { const { story } = save.get(), n = left(`case${story}`) ? story : caseNo(); n < 0 ? (title(), list()) : openCase(n); };
  const label = () => (mode.type === "case" ? `${mode.no + 1}번째 사건` : mode.type === "daily" ? "오늘의 사건" : `끝없는 수사, ${mode.run + 1}번째`);

  const tables = (put) => (c.linked ? ["room", "time", "both"] : ["room", "time"]).map((key) => { const [name, rows, cols] = TABLE[key]; return `<table><caption>${name}</caption><thead><tr><td></td>${cols.slice(0, c.n).map((x, j) => `<th scope="col"${key === "room" && j === c.room ? ' class="hot"' : ""}>${x}</th>`).join("")}</tr></thead><tbody>${rows.slice(0, c.n).map((x, i) => `<tr><th scope="row"${key === "both" && i === c.room ? ' class="hot"' : ""}>${x}</th>${cols.slice(0, c.n).map((_, j) => `<td>${put(key, i, j)}</td>`).join("")}</tr>`).join("")}</tbody></table>`; }).join("");
  function build() {
    const t = c.linked ? 3 : 2;
    k.board.innerHTML = `<div class="case" data-n="${c.n}" style="--rows:${c.n * t};--tables:${t}">
      <header><p>${label()}</p><h2>${ROOMS[c.room]}에서 ${josa(mode.thing, "이", "가")} 사라졌습니다</h2><p class="rule">${COUNT[c.n]} 사람은 서로 다른 시각에 서로 다른 방으로 갔습니다. ${ROOMS[c.room]}에 간 사람이 범인입니다. <b>모두 거짓말만 합니다.</b></p></header>
      <ul class="line">${PEOPLE.slice(0, c.n).map((p, i) => `<li data-who="${i}" style="--i:${i}"><div class="bust"><div class="body"><img src="${art(FACE[i])}" alt=""><img class="lie" src="${art(FACE[i] + "-lie")}" alt=""><i style="--face:url(${art(FACE[i])})"></i></div></div><button type="button" class="choose" data-accuse="${i}" aria-label="${p} 지목하기"></button><div class="words"><h3>${p}<small>${WHO[i]}</small></h3>${c.says.map((q, j) => (q.by === i ? `<button type="button" class="say" data-say="${j}"><span class="said">${q.say}</span><span class="fact">${q.flip}</span><span class="sr" data-how></span></button>` : "")).join("")}</div></li>`).join("")}</ul>
      <section class="book" aria-label="수첩" tabindex="-1">${tables((key, i, j) => `<button type="button" data-cell="${cell(key, i, j)}"></button>`)}</section></div>`;
    place();
  }
  function draw() {
    k.board.querySelectorAll("[data-who]").forEach((e) => { const i = +e.dataset.who; e.classList.toggle("caught", c.says.some((q, j) => q.by === i && flipped.has(j))); e.classList.toggle("out", out.has(i)); e.querySelector(".choose").disabled = out.has(i); });
    k.board.querySelectorAll("[data-say]").forEach((e) => { const v = flipped.get(+e.dataset.say) ?? 0; e.dataset.v = v; e.querySelector("[data-how]").textContent = ["", "뒤집은 말", "다 본 말"][v]; });
    k.board.querySelectorAll("[data-cell]").forEach((e) => { const [key, i, j] = e.dataset.cell.split(","), v = seen(notes, c.n, key, +i, +j), was = e.dataset.v; if (was !== undefined && was !== String(v)) e.classList.add("fresh"); e.dataset.v = v; e.setAttribute("aria-label", `${TABLE[key][1][i]}, ${TABLE[key][2][j]}: ${["모름", "아님", "맞음", "아님"][v]}`); });
    k.mid.innerHTML = `<p class="lamps" role="img" aria-label="남은 등불 ${chances}">${[0, 1].map((i) => `<i class="${i < chances ? "on" : ""}"></i>`).join("")}</p>`; back.disabled = !undo.length || accusing;
    if (!locked) { put(slot(mode), { mode, notes, flipped: [...flipped], out: [...out], chances, hinted }); if (mode.type === "case") save.set({ story: mode.no }); }
  }
  /** 첫 사건에서만 할 일을 차례로 알려 준다 */
  function guide() {
    if (mode.type !== "case" || mode.no > 0) return k.tip("");
    k.tip(!flipped.size ? "모두 거짓말입니다. 말을 눌러 뒤집어 보세요." : flipped.size < c.says.length ? "뒤집은 사실은 수첩에 적힙니다. 나머지 말도 뒤집어 보세요." : seenYes() ? "범인을 알아냈다면 지목하세요." : "수첩의 칸을 눌러 ✕나 ○를 적으세요. 한 줄에 한 칸만 남으면 그곳이 답입니다.");
  }
  const seenYes = () => PEOPLE.slice(0, c.n).some((_, i) => notes[cell("room", i, c.room)] === 2);
  const remember = () => { undo.push({ notes, flipped: new Map(flipped) }); if (undo.length > 80) undo.shift(); };

  // ---------- 조작 ----------
  function turn(j) {
    remember(); const f = c.says[j].fact, v = flipped.get(j), plain = f.no || f.yes || f.among;
    if (!v) { flipped.set(j, plain ? 2 : 1); if (plain) { notes = record(notes, c.n, f); sound.later(160, () => fx.pen(1)); } } else flipped.set(j, 3 - v);
    fx.paper(); draw(); guide(); glow(about(c.n, f));
  }
  function mark(key, i, j) { remember(); if (k.board.querySelector(".stay")) clearGlow(); notes = press(notes, c.n, key, i, j); const v = seen(notes, c.n, key, i, j); v ? fx.pen(v) : fx.rub(); draw(); guide(); }
  const back = k.button("되돌리기", () => { const u = undo.pop(); if (u) { ({ notes, flipped } = u); notes = cross(notes, c.n, out, c.room); fx.rub(); draw(); guide(); } }, "quiet");
  const tipB = k.button("귀띔", () => {
    const h = hint(c, notes, holds); if (!h.done) hinted = true; fx.tick(); clearGlow(); draw();
    if (h.wrong) { const [key, i, j] = h.wrong; k.tip(`수첩에 틀린 칸이 있습니다. ${TABLE[key][1][i]}, ${TABLE[key][2][j]} 칸을 다시 보세요.`); return glow([h.wrong], true); }
    if (h.done) return k.tip("수첩에 답이 있습니다. 범인을 지목하세요.");
    const { step } = h; k.tip(step.say !== undefined ? `${PEOPLE[c.says[step.say].by]}의 말을 보세요. ${step.why}` : step.why); const sure = step.marks.filter((m) => m[3] === 2); glow(sure.length ? sure : step.marks.filter((m) => !seen(notes, c.n, m[0], m[1], m[2])), true); const s = step.say !== undefined && k.board.querySelector(`[data-say="${step.say}"]`); if (s) { s.classList.add("point"); s.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }); }
  }, "quiet");
  const jump = k.button("수첩 보기", () => { const book = k.q(".book"), onBook = book.getBoundingClientRect().top < k.board.getBoundingClientRect().top + k.board.clientHeight * .5; k.board.scrollTo({ top: onBook ? 0 : book.offsetTop - 8, behavior: calm ? "auto" : "smooth" }); }, "jump");
  const point = k.button("지목하기", () => accuseMode(!accusing), "main");
  function syncJump() { const b = k.q(".book"); if (b && !accusing) jump.textContent = b.getBoundingClientRect().top < k.board.getBoundingClientRect().top + k.board.clientHeight * .5 ? "진술 보기" : "수첩 보기"; }
  k.listen(k.board, "scroll", syncJump, { passive: true });
  function accuseMode(on) {
    accusing = on; root.classList.toggle("accusing", on); point.textContent = on ? "그만두기" : "지목하기"; tipB.disabled = on; jump.disabled = on; target = null; if (!c) return;
    k.board.querySelectorAll(".words, .book").forEach((e) => { e.inert = on; }); back.disabled = on || !undo.length; k.tip(on ? (chances > 1 ? "누구를 지목할까요?" : "누구를 지목할까요? 이번에 틀리면 끝입니다.") : ""); if (on) { fx.blow(); k.board.scrollTo({ top: 0 }); k.board.querySelector(".choose:not(:disabled)")?.focus({ preventScroll: true }); } else { guide(); syncJump(); }
  }
  const clearGlow = () => k.board.querySelectorAll(".glow, .point").forEach((e) => e.classList.remove("glow", "point", "stay"));
  function glow(cells, stay = false) { clearGlow(); for (const [key, i, j] of cells) k.board.querySelector(`[data-cell="${cell(key, i, j)}"]`)?.classList.add("glow", ...(stay ? ["stay"] : [])); }
  k.listen(k.board, "click", (e) => {
    const b = e.target.closest("button"); if (!b || locked) return;
    if (b.dataset.say) turn(+b.dataset.say); else if (b.dataset.cell) { const [key, i, j] = b.dataset.cell.split(","); mark(key, +i, +j); } else if (b.dataset.accuse && accusing) confront(+b.dataset.accuse);
  });
  // 말에 마우스를 올리면 그 말이 가리키는 칸이, 칸에 올리면 그 칸을 말하는 진술이 밝아진다
  const over = (e) => {
    const b = e.target.closest?.("button"); if (accusing) { target = b?.dataset.accuse ? b.closest("li") : null; k.board.querySelectorAll("li").forEach((l) => l.classList.toggle("lit", l === target)); return; }
    if (k.board.querySelector(".stay") && !(b?.dataset.say || b?.dataset.cell)) return; clearGlow(); if (b?.dataset.say) glow(about(c.n, c.says[b.dataset.say].fact));
    else if (b?.dataset.cell) c.says.forEach((q, j) => { if (about(c.n, q.fact).some((m) => cell(...m) === b.dataset.cell)) k.board.querySelector(`[data-say="${j}"]`).classList.add("point"); });
  };
  if (!touch) k.listen(k.board, "pointerover", over); k.listen(k.board, "focusin", (e) => { if (e.target.matches(":focus-visible")) over(e); }); k.listen(k.board, "animationend", (e) => e.target.classList.remove("fresh"));
  k.listen(window, "keydown", (e) => {
    if (titled || e.ctrlKey || e.metaKey || e.altKey) return; const once = !e.repeat, way = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.code];
    if (k.paused) { const b = way && k.q(`.review [data-go="${way[1] > 0 || way[0] > 0 ? "next" : "prev"}"]`); if (b && !b.disabled) { e.preventDefault(); b.click(); } return; }
    const at = document.activeElement?.dataset;
    if (way && at?.cell) { const all = [...k.board.querySelectorAll("[data-cell]")], q = all.indexOf(document.activeElement) + way[1] + way[0] * c.n; if (all[q]) { e.preventDefault(); all[q].focus(); } }
    else if (way && accusing) { const all = [...k.board.querySelectorAll(".choose:not(:disabled)")], q = all.indexOf(document.activeElement) + (way[1] || way[0]); e.preventDefault(); all[(q + all.length) % all.length]?.focus(); }
    else if (e.code === "KeyZ" && !back.disabled) back.click(); else if (!once) return; else if (e.code === "Escape") accusing ? accuseMode(false) : menu(); else if (e.code === "KeyH" && !tipB.disabled) tipB.click(); else if (e.code === "KeyG") point.click();
  });

  // ---------- 지목 ----------
  const face = (i, cls = "") => `<div class="face ${cls}"><img src="${art(FACE[i])}" alt="${PEOPLE[i]}"><img class="lie" src="${art(FACE[i] + "-lie")}" alt="">`;
  function confront(i) {
    if (busy || locked) return; fx.pick();
    k.panel(`<div class="trial">${face(i)}</div><div class="talk"><p>${WHO[i]}</p><h2>${josa(PEOPLE[i], "이", "가")} 범인입니까?</h2><p class="line2">${chances > 1 ? `틀리면 등불이 하나 꺼집니다.` : "마지막 등불입니다. 틀리면 끝입니다."}</p><div class="row"><button type="button" class="btn" data-go="yes">지목하기</button><button type="button" class="ghost" data-go="no" data-first>다시 생각하기</button></div></div></div>`, (v) => { if (v === "yes") { reveal(i); return true; } if (busy) return true; }, { esc: "no", kind: "court" });
  }
  async function reveal(i) {
    if (busy) return; busy = true; const o = k.q(".over"), win = i === c.culprit; o.classList.add("dark"); o.querySelector(".talk").inert = true; fx.heart(.1); fx.heart(.85); if (!calm) await pause(1650); if (!k.q(".trial")) return;
    out.add(i); accuseMode(false); if (win) { locked = true; bolt = 1; fx.thunder(.4); fx.stamp(); fx.win(); if (navigator.vibrate && touch) navigator.vibrate(60); } else { chances--; fx.blow(); fx.lose(); notes = cross(notes, c.n, out, c.room); if (chances <= 0) locked = true; }
    draw(); if (locked) put(slot(mode), undefined); const all = win && finish(); busy = false; verdict(i, win, all);
  }
  /** 결과를 저장한다. 방금 열두 사건을 모두 끝냈으면 참 */
  function finish() {
    const s = save.get(), clean = chances === 2 && !hinted, ends = () => CASES.every((_, n) => save.get().done[n]), was = ends(); let part = {};
    if (mode.type === "case") part.done = { ...s.done, [mode.no]: Math.max(s.done[mode.no] ?? 0, clean ? 2 : 1) };
    if (mode.type === "daily") part = { day: mode.date, streak: streak(s, mode.date) };
    if (mode.type === "endless") { part.best = Math.max(s.best, mode.run + 1); put("endless", round(mode.run + 1, lampsAfter(chances, mode.run + 1))); } save.set(part); return !was && ends();
  }
  function verdict(i, win, last) {
    const lost = !win && locked, clean = chances === 2 && !hinted, p = PEOPLE[i], order = [...Array(c.n).keys()].sort((x, y) => c.truth.time[x] - c.truth.time[y]), s = save.get();
    const said = win ? "저는 가져가지 않았어요." : "네, 제가 가져갔어요."; // 여기서도 모두 거짓말만 한다
    const note = win ? (mode.type === "daily" ? `오늘의 사건을 해결했습니다. 연속 ${s.streak}일째입니다.` : mode.type === "endless" ? `${mode.run + 1}건을 이어서 해결했습니다. 최고 기록은 ${s.best}건입니다.` : clean ? "한 번에, 귀띔 없이 해결했습니다." : "") : lost ? (mode.type === "endless" ? `${mode.run}건을 해결하고 등불이 모두 꺼졌습니다.` : "등불이 모두 꺼졌습니다.") : "등불이 하나 꺼졌습니다. 하나 남았습니다.";
    const next = win ? (mode.type === "case" ? (last ? "마지막 장면" : mode.no < CASES.length - 1 ? "다음 사건" : "사건 목록") : mode.type === "endless" ? "다음 사건" : "처음 화면") : lost ? "다시 수사하기" : "수사 계속하기";
    k.panel(`<div class="trial ${win ? "win" : "miss"}">${face(i, win ? "guilty" : "")}<b class="stamp">${win ? "범인" : "범인 아님"}</b></div><div class="talk"><p class="quote">"${said}"</p><h2>${win ? `범인은 ${josa(p, "이었", "였")}습니다` : `${josa(p, "은", "는")} 범인이 아닙니다`}</h2>${win ? `<ol>${order.map((x) => `<li${x === c.culprit ? ' class="it"' : ""}><b>${TIMES[c.truth.time[x]]}</b>${josa(PEOPLE[x], "이", "가")} ${to(ROOMS[c.truth.room[x]])} 갔습니다.</li>`).join("")}</ol>` : `<p class="line2">이 말도 거짓말이기 때문입니다.</p>`}${note ? `<p class="line2">${note}</p>` : ""}<div class="row"><button type="button" class="btn" data-go="next">${next}</button>${locked ? `<button type="button" class="ghost" data-go="review">추리 되짚기</button>` : ""}</div></div></div>`, (v) => {
      if (v === "review") { review(0, () => verdict(i, win, last)); return true; } if (!win) return void (lost ? again() : 0);
      if (mode.type === "endless") return void openEndless(); if (mode.type === "daily") return void title(); if (last) { ending(); return true; } if (mode.no < CASES.length - 1) return void openCase(mode.no + 1); list(); return true;
    }, { kind: "court", wait: win && !calm ? 1500 : 500, esc: win || lost ? null : "next" });
  }
  /** 답까지 가는 추리를 한 단계씩 보여 준다 */
  function review(n, done) {
    stepNo = n; const steps = c.proof, s = steps[n], q = s.say !== undefined ? c.says[s.say] : null, now = {}, fresh = new Set(s.marks.map((m) => cell(m[0], m[1], m[2]))); steps.slice(0, n + 1).forEach((x) => x.marks.forEach(([key, i, j, v]) => { now[cell(key, i, j)] = v; })); fx.pen(1); const end = n === steps.length - 1;
    k.panel(`<div class="review" data-n="${c.n}"><div class="book" style="--rows:${c.n * (c.linked ? 3 : 2)};--tables:${c.linked ? 3 : 2}">${tables((key, i, j) => { const id = cell(key, i, j), v = now[id] ?? 0; return `<span data-v="${v}"${fresh.has(id) ? ' class="glow stay"' : ""}>${v ? `<span class="sr">${v === 2 ? "맞음" : "아님"}</span>` : ""}</span>`; })}</div><div class="talk"><p>추리 되짚기, ${steps.length}단계 중 ${n + 1}단계</p>${q ? `<div class="who"><img src="${art(FACE[q.by])}" alt=""><p class="say" data-v="1"><span class="said">${q.say}</span><span class="fact">${q.flip}</span></p></div>` : ""}<h2>${s.why}</h2>${end ? `<p class="line2">${ROOMS[c.room]}에 간 사람은 ${PEOPLE[c.culprit]}입니다.</p>` : ""}<div class="row"><button type="button" class="ghost" data-go="prev"${n ? "" : " disabled"}>이전</button><button type="button" class="btn" data-go="${end ? "done" : "next"}" data-first>${end ? "닫기" : "다음"}</button>${end ? "" : `<button type="button" class="ghost" data-go="done">닫기</button>`}</div></div></div>`, (v) => { v === "done" ? done() : review(n + (v === "next" ? 1 : -1), done); return true; }, { esc: "done", kind: "study", wait: 0 });
  }
  function ending() { scene("title"); fx.win(); k.panel(`<div class="last"><h2>열두 사건을 모두 해결했습니다</h2><p class="quote">"이 저택에서는 아무 일도 없었어요."</p><p class="line2">다섯 사람이 입을 모아 말했습니다.</p><div class="row"><button type="button" class="btn" data-go="endless">끝없는 수사 시작하기</button><button type="button" class="ghost" data-go="title">처음 화면</button></div></div>`, (v) => (v === "endless" ? openEndless() : title()), { kind: "end" }); }

  // ---------- 메뉴와 시작 화면 ----------
  const link = `<a href="https://github.com/choijunhuk/all-liars">코드 보기</a>`;
  function menu() { k.panel(`<div class="menu"><h2>잠시 멈춤</h2>${k.volume()}<button type="button" class="btn" data-go="back">계속하기</button><button type="button" class="ghost" data-go="again">수첩 비우기<small>등불과 귀띔 기록은 그대로입니다</small></button><button type="button" class="ghost" data-go="list">사건 목록</button><button type="button" class="ghost" data-go="rules">규칙과 조작</button><button type="button" class="ghost" data-go="title">처음 화면</button>${link}</div>`, (v) => { if (v === "again") { open({ ...mode }, { chances, out: [...out], hinted, notes: cross({}, c.n, out, c.room), flipped: [] }); return; } if (v === "list") { list(menu); return true; } if (v === "rules") { rules(menu); return true; } if (v === "title") title(); }, { esc: "back", kind: "plain" }); }
  function rules(done) { k.panel(`<div class="rules"><h2>규칙과 조작</h2><ul><li>사람마다 방 하나, 시각 하나입니다. 방도 시각도 겹치지 않습니다.</li><li>모든 말은 거짓입니다. "서재에 갔어요"는 가지 않았다는 뜻이고, "서재에 가지 않았어요"는 갔다는 뜻입니다.</li><li>수첩의 칸을 누르면 ✕, ○, 빈칸 순서로 바뀝니다. ○를 적으면 같은 줄은 저절로 지워집니다.</li><li>뒤집은 말을 다시 누르면 다 본 말로 접어 둘 수 있습니다.</li><li>두 번 잘못 지목하면 수사가 끝납니다.</li></ul>${touch ? "" : `<p class="line2">G 지목하기, H 귀띔, Z 되돌리기, M 소리, 화살표 키로 수첩 칸 이동</p>`}<div class="row"><button type="button" class="btn" data-go="ok">닫기</button></div></div>`, () => { if (done) { done(); return true; } }, { esc: "ok", kind: "plain" }); }
  function list(done) {
    const s = save.get(), count = Object.keys(s.done).length, clean = Object.values(s.done).filter((v) => v === 2).length;
    k.panel(`<div class="files"><h2>사건 목록</h2><p class="line2">${count ? `${count}건을 해결했습니다.${clean ? ` 그중 ${clean}건은 한 번에, 귀띔 없이 해결했습니다.` : ""}` : "사건을 두 개씩 미리 열어 볼 수 있습니다."}</p><ul>${CASES.map(([, thing], i) => { const v = s.done[i] ?? 0, shut = !v && i > count + 1; return `<li><button type="button" data-go="${i}"${shut ? " disabled" : ""}${i === Math.max(0, caseNo()) ? " data-first" : ""}><b>${i + 1}</b><span>${shut ? "잠긴 사건" : `사라진 ${thing}`}</span>${v ? `<i class="seal${v === 2 ? " gold" : ""}">해결</i>` : ""}</button></li>`; }).join("")}</ul><div class="row"><button type="button" class="ghost" data-go="daily">오늘의 사건${left("daily")?.mode.date === today() ? ", 이어서" : s.day === today() ? ", 해결함" : ""}</button><button type="button" class="ghost" data-go="endless">끝없는 수사${left("endless") ? ", 이어서" : s.best ? `, 최고 ${s.best}건` : ""}</button><button type="button" class="ghost" data-go="back">닫기</button></div></div>`, (v) => { if (v === "back") { if (titled) return void title(); if (done) { done(); return true; } if (locked) return void title(); return; } go(v); }, { esc: "back", kind: "plain" });
  }
  const go = (v) => { hideTitle(); v === "daily" ? openDaily() : v === "endless" ? openEndless() : v === "resume" ? resume() : openCase(+v); };
  const cover = document.createElement("div"); cover.className = "title"; root.insertBefore(cover, k.q(".over"));
  const hideTitle = () => { if (!titled) return; titled = false; cover.classList.add("off"); cover.inert = true; root.classList.remove("intro"); };
  function title() {
    titled = true; locked = true; accuseMode(false); scene("title"); const s = save.get(), old = left(`case${s.story}`) || Object.keys(s.done).length; root.classList.add("intro"); cover.classList.remove("off"); cover.inert = false;
    cover.innerHTML = `<div class="copy"><h2>모두 거짓말</h2><p>용의자 전원이 거짓말만 합니다.<br>뒤집어서 사실을 찾으세요.</p></div><nav><button type="button" class="btn" data-go="resume">${old ? "이어서 수사" : "수사 시작"}</button><button type="button" class="ghost" data-go="daily">오늘의 사건</button><button type="button" class="ghost" data-go="list">사건 목록</button></nav>`; cover.querySelector(".btn").focus({ preventScroll: true });
  }
  cover.addEventListener("click", (e) => { const v = e.target.closest("[data-go]")?.dataset.go; if (!v) return; sound.start(); fx.pick(); v === "list" ? list() : go(v); }); k.q("[data-menu]").addEventListener("click", () => (titled ? 0 : menu()));

  // ---------- 빛 ----------
  let bolt = 0, wait = 5, mx = .5, my = .42, lx = .5, ly = .42, hush = 0, open_ = 0, busts = [], frame = 0; const shade = k.q(".shade");
  function place() { busts = [...k.board.querySelectorAll(".bust")].map((e) => { const b = e.getBoundingClientRect(); return { e, x: b.left, y: b.top, w: b.width }; }); }
  const size = () => { light?.size(); place(); }; size(); k.listen(window, "resize", size); k.listen(k.board, "scroll", place, { passive: true });
  k.listen(window, "pointermove", (e) => { if (e.pointerType === "touch") return; mx = e.clientX / innerWidth; my = e.clientY / innerHeight; });
  k.loop((dt, t) => {
    if (calm && frame++ % 12) return; // 움직임을 줄인 설정에서는 가끔만 다시 그린다
    if (touch && !calm) { mx = .5 + Math.sin(t * .21) * .3; my = .38 + Math.sin(t * .33) * .12; } let gx = mx, gy = my; if (accusing && target) { const b = target.getBoundingClientRect(); gx = (b.left + b.width / 2) / innerWidth; gy = (b.top + b.height * .3) / innerHeight; }
    const e = calm ? 1 : Math.min(1, dt * 4); lx += (gx - lx) * e; ly += (gy - ly) * e; hush += ((accusing || (k.paused && !titled) ? 1 : 0) - hush) * (calm ? 1 : Math.min(1, dt * 5)); open_ = calm ? 1 : Math.min(1, open_ + dt * 1.2);
    const flick = calm ? 1 : 1 + Math.sin(t * 9.7) * .05 + Math.sin(t * 23.1) * .04 + Math.sin(t * 3.1) * .07 + (Math.random() - .5) * .05; bolt = Math.max(0, bolt - dt * 1.3); if (!calm && (wait -= dt) < 0) { wait = 11 + Math.random() * 16; bolt = 1; sound.later(500 + Math.random() * 900, () => fx.thunder(.16)); }
    const flash = calm ? 0 : bolt * (.55 + .45 * Math.sin(bolt * 38)); light?.draw(dt, { t, flick, bolt: flash, hush, open: open_, lamp: [lx, ly], par: calm ? [0, 0] : [(lx - .5) * .035, (ly - .5) * .022] });
    shade.style.opacity = 1 - flash * .35; for (const b of busts) { b.e.style.setProperty("--gx", `${(lx * innerWidth - b.x).toFixed(0)}px`); b.e.style.setProperty("--gy", `${(ly * innerHeight - b.y).toFixed(0)}px`); b.e.style.setProperty("--f", (flick * .9 - .1 + flash * .6).toFixed(3)); if (!calm) b.e.style.setProperty("--sx", `${((.5 - lx) * 14).toFixed(1)}px`); }
  });
  await light?.load("title"); title();
  return { stop: () => { light?.stop(); k.stop(); }, go, open, turn, mark, confront, title, list, menu, get state() { return { ...c, notes, chances, mode, locked, titled, busy, flipped }; } };
}
