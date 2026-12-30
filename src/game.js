import { kit, makeSave, calm, touch } from "./kit.js";
import { PEOPLE, ROOMS, TIMES, STEPS, KINDS, create, options, right, accuses, josa } from "./rules.js";
import { speak, word, confess, EXCUSE, REACT, MISS, LAST } from "./voices.js";
import { cell, press, strike, ready, tag, hint } from "./notes.js";
import { slot, upgrade, streak, lampsAfter } from "./progress.js";
import { CASES, THINGS, story, daily, endless } from "./cases.js";
import { makeSound } from "./sound.js";
import { makeLight } from "./light.js";

const FACE = ["seoyun", "dohyeon", "harin", "minjae", "gaon"], ROOM = ["library", "kitchen", "greenhouse", "attic", "parlor"], WHO = ["저택의 안주인", "사업가", "정원사", "집사", "소설가"];
const TABLE = { time: ["몇 시에", TIMES], room: ["어느 방에", ROOMS] }, COUNT = ["", "", "", "세", "네", "다섯"];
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
    heart: (at) => { sound.tone(58, { at, long: .22, vol: .5, slide: .6, echo: .2 }); sound.tone(52, { at: at + .24, long: .24, vol: .36, slide: .6, echo: .2 }); }, nose: () => { sound.tone(170, { long: .5, vol: .16, slide: 3.4, type: "triangle", echo: .4 }); sound.tone(90, { long: .16, vol: .4, slide: .6 }); sound.noise({ long: .08, vol: .16, low: 300, high: 3000 }); }, blow: () => sound.noise({ long: .7, vol: .16, low: 200, high: 2600, attack: .06, sweep: .2, echo: .5 }),
    thunder: (vol = .3) => { sound.noise({ long: 3.2, vol, low: 20, high: 420, attack: .02, sweep: .2, echo: .8 }); sound.noise({ at: .3, long: 2.4, vol: vol * .6, low: 20, high: 200, attack: .2, echo: .8 }); },
    stamp: () => { sound.tone(92, { long: .3, vol: .6, slide: .5 }); sound.noise({ long: .12, vol: .3, low: 100, high: 1600 }); }, win: () => [220, 261.6, 329.6, 440, 523.3].forEach((f, i) => { sound.tone(f, { at: .25 + i * .13, long: 2.4, vol: .09, echo: 1 }); sound.tone(f * 2, { at: .25 + i * .13, long: 1.4, vol: .03, echo: 1 }); }), lose: () => [220, 207.7, 174.6, 146.8].forEach((f, i) => sound.tone(f, { at: i * .22, long: 1.6, vol: .1, type: "triangle", echo: 1 })), pick: () => sound.tone(196, { long: .5, vol: .1, slide: .75, type: "triangle" }), tick: () => sound.tone(880, { long: .08, vol: .03 }),
  };

  // c: 사건, drafts: 고쳐 쓰는 중인 말, caught: 들통난 말, tried: 헛짚은 고침, now: 손에 들고 있는 말
  let c, mode, drafts, caught, tried, notes, chances, hinted, told, asked = -1, now = -1, book = !!save.get().book, locked = true, busy = false, titled = true;
  k.hand.innerHTML = `<div class="flat"></div><canvas class="light" aria-hidden="true"></canvas><div class="shade" aria-hidden="true"></div>`;
  const flat = k.q(".flat"), canvas = k.q(".light"), light = makeLight(canvas, art); if (!light) canvas.hidden = true;
  let shot = 0; // 새 그림이 늦으면 앞 장면 대신 밑그림을 보여 준다
  const scene = (name, still) => { flat.style.backgroundImage = `url(${art(name)})`; if (!light) return; const mine = ++shot, late = setTimeout(() => { if (mine === shot) canvas.style.opacity = 0; }, 150); light.show(name, name === "title" && innerWidth < innerHeight ? .4 : .5, still || calm).then(() => { clearTimeout(late); if (mine === shot) canvas.style.opacity = 1; }); };

  // ---------- 사건 열기 ----------
  const caseNo = () => Object.keys(save.get().done).length ? CASES.findIndex((_, i) => !save.get().done[i]) : 0;
  const roomOf = () => (c.scene ? c.scene.room : 0);
  /** mode: { type: case | daily | endless, thing, no?, seed?, level?, run? }. old는 하다 만 사건의 기록 */
  function open(next, old) {
    mode = next; c = mode.type === "case" ? story(mode.no) : create(mode.seed, mode.level);
    drafts = { ...old?.drafts }; caught = new Set(old?.caught ?? []); tried = { ...old?.tried }; notes = old?.notes ?? {}; chances = old?.chances ?? 2; hinted = old?.hinted ?? false; told = new Set(old?.told ?? []); asked = now = -1; locked = busy = false;
    if (mode.type === "case" && save.get().renew) save.set({ renew: false }); scene(ROOM[roomOf()]); build(); store(); k.board.scrollTop = 0; ROOM.forEach((r) => light?.load(r)); guide(); if (!calm) { k.board.classList.remove("enter"); void k.board.offsetWidth; k.board.classList.add("enter"); }
  }
  const left = (key) => save.get().now[key], put = (key, rec) => save.set({ now: { ...save.get().now, [key]: rec } }); // 하다 만 수사. 종류마다 따로 남는다
  const openCase = (no) => open({ type: "case", no, thing: CASES[no][0] }, left(`case${no}`));
  const openDaily = () => { const old = left("daily"); if (old?.mode.date === today()) return open(old.mode, old); const d = daily(new Date()); open({ type: "daily", date: today(), ...d, thing: THINGS[d.seed % THINGS.length] }); };
  const round = (run, chances) => ({ mode: { type: "endless", run, seed: (Math.random() * 1e9) | 0, level: endless(run, STEPS.length - 1), thing: pickOne(THINGS) }, chances });
  const openEndless = () => { const r = left("endless") ?? round(0, 2); if (r.mode.level === undefined) r.mode = { ...r.mode, level: endless(r.mode.run, STEPS.length - 1) }; open(r.mode, r); };
  const again = () => (mode.type === "endless" ? openEndless() : open(mode));
  const resume = () => { if (save.get().renew) return openCase(0); const { story: at } = save.get(), n = left(`case${at}`) ? at : caseNo(); n < 0 ? (title(), list()) : openCase(n); };
  const label = () => (mode.type === "case" ? `${mode.no + 1}번째 사건` : mode.type === "daily" ? "오늘의 사건" : `끝없는 수사, ${mode.run + 1}번째`);
  const store = () => { if (locked) return; put(slot(mode), { mode, drafts, caught: [...caught], tried, notes, chances, hinted, told: [...told] }); if (mode.type === "case") save.set({ story: mode.no }); };

  // ---------- 그리기 ----------
  const strikeText = (q, x, d) => { const v = d[x.slot]; return x.slot in d ? `<s>${x.text}</s> <b>${v === null ? "?" : word(q.by, x.slot, v)}</b>` : x.text; };
  /** 고친 말을 글로만. 들통난 말과 되짚기에 쓴다 */
  const written = (q, d) => speak(q, d).map((x) => (x.slot ? strikeText(q, x, d) : x.text)).join("");
  function card(j) {
    const q = c.says[j], d = drafts[j] ?? {}, extra = q.kind === "alibi";
    if (caught.has(j)) return `<p class="said"><span class="sr">들통난 거짓말. </span>${written(q, d)}</p><p class="owned">${confess(q, d)}</p>`;
    const said = speak(q, d).map((x) => { if (!x.slot) return x.text; const on = x.slot in d, v = d[x.slot]; return `<button type="button" class="word" data-word="${x.slot}" aria-pressed="${on}"${on ? ` aria-label="${x.text}, 거짓으로 짚음"` : ""}>${x.text}</button>${on ? `<button type="button" class="new" data-refill="${x.slot}" aria-label="${v === null ? "바른 낱말을 고르세요" : `${word(q.by, x.slot, v)}, 고친 낱말`}">${v === null ? "?" : word(q.by, x.slot, v)}</button>` : ""}`; }).join("");
    let act = "";
    if (now === j) {
      const empty = Object.keys(d).find((s) => d[s] === null);
      if (empty) { const bad = new Set(tried[j] ?? []); act = `<div class="act" role="group" aria-label="사실은 무엇일까요">${options(c, q, empty).map((v) => `<button type="button" class="pick" data-put="${v}"${bad.has(tag({ ...d, [empty]: v })) ? " disabled" : ""}>${word(q.by, empty, v)}</button>`).join("")}</div>`; }
      else if (ready(d)) { const blame = accuses(c, q, d), bad = (tried[j] ?? []).includes(tag(d)); act = `<div class="act"><button type="button" class="call${blame ? " blame" : ""}" data-call${bad ? " disabled" : ""}>${blame ? "범인으로 지목" : "거짓말!"}</button></div>`; }
    }
    return `<p class="said">${said}${extra ? ` <span class="why">${EXCUSE[q.by][q.room]}</span>` : ""}</p>${act}`;
  }
  const table = (key) => `<table><caption>${TABLE[key][0]}</caption><thead><tr><td></td>${TABLE[key][1].slice(0, c.n).map((x, j) => `<th scope="col"${j === c.scene[key] ? ' class="hot"' : ""}>${x}</th>`).join("")}</tr></thead><tbody>${PEOPLE.slice(0, c.n).map((x, i) => `<tr><th scope="row">${x}</th>${Array.from({ length: c.n }, (_, j) => `<td><button type="button" data-cell="${cell(key, i, j)}"></button></td>`).join("")}</tr>`).join("")}</tbody></table>`;
  function build() {
    const gone = josa(mode.thing, "이", "가"), h = c.scene ? `<em>${TIMES[c.scene.time]}</em>에 <em>${ROOMS[c.scene.room]}</em>에서 ${gone} 사라졌습니다` : `${ROOMS[0]}에서 ${gone} 사라졌습니다`;
    const rule = !c.scene ? "" : `<p class="rule">${COUNT[c.n]} 사람은 서로 다른 시각, 서로 다른 방에 있었습니다. ${c.bold ? "<b>이번 범인은 시각도 방도 속였습니다.</b> 다른 말에는 거짓이 한 낱말씩 있습니다." : "<b>한마디에 거짓은 한 낱말입니다.</b>"}</p>`;
    k.board.innerHTML = `<div class="case" data-n="${c.n}">
      <header><p>${label()}</p><h2>${h}</h2>${rule}</header>
      <ul class="line">${PEOPLE.slice(0, c.n).map((p, i) => `<li data-who="${i}" style="--i:${i}"><div class="bust"><div class="body"><img src="${art(FACE[i])}" alt=""><img class="lie" src="${art(FACE[i] + "-lie")}" alt=""><i style="--face:url(${art(FACE[i])})"></i></div></div><p class="murmur" role="status"></p><div class="words"><h3>${p}<small>${WHO[i]}</small></h3>${c.says.map((q, j) => (q.by === i ? `<div class="say" data-say="${j}"></div>` : "")).join("")}</div></li>`).join("")}</ul>
      ${c.scene ? `<section class="book" aria-label="수첩" tabindex="-1" style="--rows:${c.n * 2};--tables:2">${table("time")}${table("room")}</section>` : ""}</div>`;
    draw(); drawBook(); place();
  }
  const shown = {}; // 바뀐 말만 다시 그린다
  function draw() {
    c.says.forEach((q, j) => { const e = k.q(`.board [data-say="${j}"]`), html = card(j); e.classList.toggle("caught", caught.has(j)); e.classList.toggle("held", now === j && !caught.has(j)); e.classList.toggle("fixed", !caught.has(j) && ready(drafts[j] ?? {})); if (shown[j]?.e === e && shown[j].html === html) return; shown[j] = { e, html }; const at = e.contains(document.activeElement) ? document.activeElement.dataset : null; e.innerHTML = html; if (at) (e.querySelector(at.word ? `[data-word="${at.word}"]` : "[data-call]:not(:disabled), .pick:not(:disabled), [data-refill], [data-word]"))?.focus({ preventScroll: true }); });
    k.board.querySelectorAll("[data-who]").forEach((e) => { const i = +e.dataset.who; e.classList.toggle("caught", c.says.some((q, j) => q.by === i && caught.has(j))); });
    k.mid.innerHTML = `<p class="lamps" role="img" aria-label="남은 등불 ${chances}">${[0, 1].map((i) => `<i class="${i < chances ? "on" : ""}"></i>`).join("")}</p>`; bookB.hidden = !c.scene; k.board.classList.toggle("open", book && !!c.scene); bookB.setAttribute("aria-pressed", book); store();
  }
  function drawBook() { k.board.querySelectorAll("[data-cell]").forEach((e) => { const [key, i, j] = e.dataset.cell.split(","), v = notes[e.dataset.cell] ?? 0; e.dataset.v = v; e.setAttribute("aria-label", `${PEOPLE[i]}, ${TABLE[key][1][j]}: ${["모름", "아님", "맞음"][v]}`); }); }
  /** 첫 사건은 글 대신 짚을 곳을 밝혀 준다 */
  function guide() { k.tip(""); k.board.classList.toggle("first", mode.type === "case" && mode.no === 0 && !caught.size); }

  // ---------- 조작 ----------
  const clear = () => k.board.querySelectorAll(".point").forEach((e) => e.classList.remove("point"));
  /** 고르던 낱말을 비워 둔 채 다른 말로 넘어가면 짚은 줄만 남는다 */
  const hold = (j) => { now = j; clear(); };
  const flinch = (i) => { if (calm) return; const e = k.q(`[data-who="${i}"] .body`); e.classList.remove("flinch"); void e.offsetWidth; e.classList.add("flinch"); };
  /** 짚인 사람의 대꾸. 한 번에 한 사람만 입을 연다 */
  const quote = (i, t = "") => k.board.querySelectorAll(".murmur").forEach((e, x) => { e.textContent = x === i && t ? `"${t}"` : ""; });
  function touchWord(j, s) { const q = c.says[j]; hold(j); drafts = { ...drafts, [j]: strike(c, q, drafts[j] ?? {}, s) }; if (!Object.keys(drafts[j]).length) { delete drafts[j]; fx.rub(); quote(-1); } else { fx.pen(1); k.tip(""); flinch(q.by); quote(q.by, pickOne(REACT[q.by])); } draw(); reach(j); }
  function putWord(j, v) { const s = Object.keys(drafts[j]).find((x) => drafts[j][x] === null); drafts = { ...drafts, [j]: { ...drafts[j], [s]: v } }; fx.pen(2); quote(-1); draw(); reach(j); }
  function refill(j, s) { hold(j); if (options(c, c.says[j], s).length > 1 && Object.keys(drafts[j]).length === 1) drafts = { ...drafts, [j]: { [s]: null } }; draw(); reach(j); }
  const reach = (j) => k.q(`.board [data-say="${j}"]`)?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  function call(j) {
    if (busy || locked) return; const q = c.says[j], d = drafts[j]; if (!ready(d)) return; if (accuses(c, q, d)) return confront(q.by, j);
    if (right(c, q, d)) { caught.add(j); now = -1; fx.nose(); if (navigator.vibrate && touch) navigator.vibrate(30); draw(); const e = k.q(`[data-who="${q.by}"] .bust`); if (!calm) { e.classList.remove("pop"); void e.offsetWidth; e.classList.add("pop"); } guide(); quote(-1); const next = k.q(".board .word"); if (document.activeElement === document.body || !document.activeElement) next?.focus({ preventScroll: true }); return; }
    chances--; tried = { ...tried, [j]: [...(tried[j] ?? []), tag(d)] }; delete drafts[j]; fx.blow(); fx.lose(); if (chances <= 0) locked = true; draw(); const e = k.q(`.board [data-say="${j}"]`); if (!calm) { e.classList.remove("no"); void e.offsetWidth; e.classList.add("no"); }
    if (locked) { put(slot(mode), undefined); return verdict(q.by, false, false, true); } quote(q.by, MISS[q.by]); k.tip("등불이 하나 꺼졌습니다. 한 번 더 틀리면 끝입니다."); e.querySelector(".word")?.focus({ preventScroll: true });
  }
  const tipB = k.button("귀띔", () => {
    const h = hint(c, drafts, caught, told); fx.tick(); clear(); const light = (says) => { says.forEach((j) => k.q(`.board [data-say="${j}"]`)?.classList.add("point")); if (says.length) reach(says[0]); };
    if (h.done) return k.tip("이제 범인을 지목할 수 있습니다."); hinted = true;
    if (h.wrong !== undefined) { light([h.wrong]); k.tip(`${PEOPLE[c.says[h.wrong].by]}의 말을 잘못 고쳤습니다. 다시 보세요.`); }
    else { light(h.step.say); if (asked === h.k) { told.add(h.k); asked = -1; k.tip(h.step.why); } else { asked = h.k; const names = [...new Set(h.step.say.map((j) => PEOPLE[c.says[j].by]))]; k.tip(names.length > 1 ? `${names.join(", ")}의 말을 맞대어 보세요. 한 번 더 누르면 풀어 드립니다.` : `${names[0]}의 말을 보세요. 한 번 더 누르면 풀어 드립니다.`); } } store();
  }, "quiet");
  const bookB = k.button("수첩", () => {
    const e = k.q(".book"), narrow = matchMedia("(max-width: 900px)").matches, seen = book && (!narrow || e.getBoundingClientRect().top < innerHeight * .5);
    book = !seen; save.set({ book }); fx.paper(); draw(); if (narrow) k.board.scrollTo({ top: book ? e.offsetTop - 8 : 0, behavior: calm ? "auto" : "smooth" }); if (book && k.board.contains(e)) e.focus({ preventScroll: true }); place();
  }, "quiet");
  k.listen(k.board, "click", (e) => {
    const b = e.target.closest("button"); if (!b || locked) return; const j = +b.closest(".say")?.dataset.say;
    if (b.dataset.word) touchWord(j, b.dataset.word); else if (b.dataset.refill) refill(j, b.dataset.refill); else if (b.dataset.put) putWord(j, +b.dataset.put); else if (b.dataset.call !== undefined) call(j);
    else if (b.dataset.cell) { const [key, i, x] = b.dataset.cell.split(","); notes = press(notes, key, +i, +x); notes[b.dataset.cell] ? fx.pen(notes[b.dataset.cell]) : fx.rub(); drawBook(); store(); }
  });
  k.listen(window, "keydown", (e) => {
    if (titled || e.ctrlKey || e.metaKey || e.altKey) return; const way = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.code];
    if (k.paused) { const b = way && k.q(`.review [data-go="${way[1] > 0 || way[0] > 0 ? "next" : "prev"}"]`); if (b && !b.disabled) { e.preventDefault(); b.click(); } return; }
    const at = document.activeElement;
    if (way && at?.dataset.cell) { const all = [...k.board.querySelectorAll("[data-cell]")], q = all.indexOf(at) + way[1] + way[0] * c.n; if (all[q]) { e.preventDefault(); all[q].focus(); } }
    else if (way && !at?.closest(".foot, .corner")) { // 좌우는 옆 낱말, 위아래는 옆 말
      const all = [...k.board.querySelectorAll(way[1] ? ".say button:not(:disabled)" : ".say:not(.caught)")]; if (!all.length) return; const q = all.indexOf(way[1] ? at : at?.closest(".say")), t = all[q < 0 ? 0 : (q + way[0] + way[1] + all.length) % all.length]; e.preventDefault(); const f = way[1] ? t : t.querySelector("button:not(:disabled)"); f?.focus(); f?.scrollIntoView({ block: "nearest" });
    } else if (e.repeat) return; else if (e.code === "Escape") menu(); else if (e.code === "KeyH") tipB.click(); else if (e.code === "KeyN" && !bookB.hidden) bookB.click();
  });

  // ---------- 지목 ----------
  const face = (i, cls = "", mark = "") => `<div class="face ${cls}"><img src="${art(FACE[i])}" alt="${PEOPLE[i]}"><img class="lie" src="${art(FACE[i] + "-lie")}" alt="">${mark}</div>`;
  function confront(i, j) {
    if (busy || locked) return; fx.pick(); const first = !c.scene;
    k.panel(`<div class="trial">${face(i)}<div class="talk"><p>${WHO[i]}</p><h2>${josa(PEOPLE[i], "이", "가")} 범인입니까?</h2><p class="said">${written(c.says[j], drafts[j])}</p>${first ? "" : `<p class="line2">지목은 한 번뿐입니다. 틀리면 수사가 끝납니다.</p>`}<div class="row"><button type="button" class="btn" data-go="yes">지목하기</button><button type="button" class="ghost" data-go="no" data-first>다시 생각하기</button></div></div></div>`, (v) => { if (v === "yes") { reveal(i, j); return true; } if (busy) return true; }, { esc: "no", kind: "court" });
  }
  async function reveal(i, j) {
    if (busy) return; busy = true; const o = k.q(".over"), win = i === c.culprit; o.classList.add("dark"); o.querySelector(".talk").inert = true; fx.heart(.1); fx.heart(.85); if (!calm) await pause(1650); if (!k.q(".trial")) return;
    locked = true; now = -1; if (win) { caught.add(j); bolt = 1; fx.thunder(.4); fx.stamp(); fx.nose(); fx.win(); if (navigator.vibrate && touch) navigator.vibrate(60); } else { chances = 0; delete drafts[j]; fx.blow(); fx.lose(); }
    draw(); put(slot(mode), undefined); const all = win && finish(); busy = false; verdict(i, win, all);
  }
  /** 결과를 저장한다. 방금 열두 사건을 모두 끝냈으면 참 */
  function finish() {
    const s = save.get(), clean = chances === 2 && !hinted, ends = () => CASES.every((_, n) => save.get().done[n]), was = ends(); let part = {};
    if (mode.type === "case") part.done = { ...s.done, [mode.no]: Math.max(s.done[mode.no] ?? 0, clean ? 2 : 1) };
    if (mode.type === "daily") part = { day: mode.date, streak: streak(s, mode.date) };
    if (mode.type === "endless") { part.best = Math.max(s.best, mode.run + 1); put("endless", round(mode.run + 1, lampsAfter(chances, mode.run + 1))); } save.set(part); return !was && ends();
  }
  /** slip이면 지목이 아니라 낱말을 두 번 잘못 짚어 끝난 것이다 */
  function verdict(i, win, last, slip) {
    const clean = chances === 2 && !hinted, p = PEOPLE[i], s = save.get(), said = slip ? MISS[i] : `제가 ${LAST[i][win ? 0 : 1]}.`.replace("제가 안", "저는 안"); // 여기서도 모두 거짓말만 한다
    const order = c.scene ? [...Array(c.n).keys()].sort((x, y) => c.truth.time[x] - c.truth.time[y]) : [];
    const note = win ? (mode.type === "daily" ? `오늘의 사건을 해결했습니다. 연속 ${s.streak}일째입니다.` : mode.type === "endless" ? `${mode.run + 1}건을 이어서 해결했습니다. 최고 기록은 ${s.best}건입니다.` : clean && c.scene ? "한 번에, 귀띔 없이 해결했습니다." : "") : mode.type === "endless" ? `${mode.run}건을 해결하고 등불이 모두 꺼졌습니다.` : "등불이 모두 꺼졌습니다.";
    const next = win ? (mode.type === "case" ? (last ? "마지막 장면" : mode.no < CASES.length - 1 ? "다음 사건" : "사건 목록") : mode.type === "endless" ? "다음 사건" : "처음 화면") : "다시 수사하기";
    k.panel(`<div class="trial ${win ? "win" : "miss"}">${face(i, win ? "guilty" : "", slip ? "" : `<b class="stamp">${win ? "범인" : "범인 아님"}</b>`)}<div class="talk"><p class="quote">"${said}"</p><h2>${win ? `범인은 ${josa(p, "이었", "였")}습니다` : slip ? "거짓말을 놓쳤습니다" : `${josa(p, "은", "는")} 범인이 아닙니다`}</h2>${win && c.scene ? `<ol>${order.map((x) => `<li${x === c.culprit ? ' class="it"' : ""}><b>${TIMES[c.truth.time[x]]}</b>${josa(PEOPLE[x], "은", "는")} ${ROOMS[c.truth.room[x]]}에 있었습니다.</li>`).join("")}</ol>` : win ? `<p class="line2">가져갔다는 말도, 안 가져갔다는 말도 거짓이었습니다.</p>` : slip ? "" : `<p class="line2">이 말도 거짓말이기 때문입니다.</p>`}${note ? `<p class="line2">${note}</p>` : ""}<div class="row"><button type="button" class="btn" data-go="next">${next}</button>${c.scene ? `<button type="button" class="ghost" data-go="review">추리 되짚기</button>` : ""}</div></div></div>`, (v) => {
      if (v === "review") { review(0, () => verdict(i, win, last, slip)); return true; } if (!win) return void again();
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
  function menu() { k.panel(`<div class="menu"><h2>잠시 멈춤</h2>${k.volume()}<button type="button" class="btn" data-go="back">계속하기</button><button type="button" class="ghost" data-go="again">고친 말 지우기<small>등불과 들통난 거짓말은 그대로입니다</small></button><button type="button" class="ghost" data-go="list">사건 목록</button><button type="button" class="ghost" data-go="rules">규칙과 조작</button><button type="button" class="ghost" data-go="title">처음 화면</button>${link}</div>`, (v) => { if (v === "again") { drafts = Object.fromEntries(Object.entries(drafts).filter(([j]) => caught.has(+j))); notes = {}; now = -1; draw(); drawBook(); guide(); return; } if (v === "list") { list(menu); return true; } if (v === "rules") { rules(menu); return true; } if (v === "title") title(); }, { esc: "back", kind: "plain" }); }
  function rules(done) { k.panel(`<div class="rules"><h2>규칙과 조작</h2><ul><li>한 사람은 한 시각에 한 방에 있었습니다. 시각도 방도 겹치지 않습니다.</li><li>밑줄 친 낱말 가운데 거짓은 하나뿐입니다. 짚고, 바른 낱말로 고치고, 거짓말이라고 외치세요. 범인이 시각도 방도 속인 사건에서는 두 낱말을 모두 짚습니다.</li><li>범인은 물건이 사라진 시각에 그 방에 있던 사람입니다. 그렇게 고치면 지목하게 됩니다.</li><li>두 번 헛짚거나 범인을 잘못 지목하면 수사가 끝납니다.</li><li>수첩은 필요할 때만 펴세요. 직접 적은 것만 남습니다.</li></ul>${touch ? "" : `<p class="line2">화살표 키로 낱말 이동, Enter 짚기, H 귀띔, N 수첩, M 소리</p>`}<div class="row"><button type="button" class="btn" data-go="ok">닫기</button></div></div>`, () => { if (done) { done(); return true; } }, { esc: "ok", kind: "plain" }); }
  function list(done) {
    const s = save.get(), count = Object.keys(s.done).length, clean = Object.values(s.done).filter((v) => v === 2).length;
    k.panel(`<div class="files"><h2>사건 목록</h2><p class="line2">${count ? `${count}건을 해결했습니다.${clean ? ` 그중 ${clean}건은 한 번에, 귀띔 없이 해결했습니다.` : ""}` : "사건을 두 개씩 미리 열어 볼 수 있습니다."}</p><ul>${CASES.map(([thing], i) => { const v = s.done[i] ?? 0, shut = !v && i > count + 1; return `<li><button type="button" data-go="${i}"${shut ? " disabled" : ""}${i === Math.max(0, caseNo()) ? " data-first" : ""}><b>${i + 1}</b><span>${shut ? "잠긴 사건" : `사라진 ${thing}`}</span>${v ? `<i class="seal${v === 2 ? " gold" : ""}">해결</i>` : ""}</button></li>`; }).join("")}</ul><div class="row"><button type="button" class="ghost" data-go="daily">오늘의 사건${left("daily")?.mode.date === today() ? ", 이어서" : s.day === today() ? ", 해결함" : ""}</button><button type="button" class="ghost" data-go="endless">끝없는 수사${left("endless") ? ", 이어서" : s.best ? `, 최고 ${s.best}건` : ""}</button><button type="button" class="ghost" data-go="back">닫기</button></div></div>`, (v) => { if (v === "back") { if (titled) return void title(); if (done) { done(); return true; } if (locked) return void title(); return; } go(v); }, { esc: "back", kind: "plain" });
  }
  const go = (v) => { hideTitle(); v === "daily" ? openDaily() : v === "endless" ? openEndless() : v === "resume" ? resume() : openCase(+v); };
  const cover = document.createElement("div"); cover.className = "title"; root.insertBefore(cover, k.q(".over"));
  const hideTitle = () => { if (!titled) return; titled = false; cover.classList.add("off"); cover.inert = true; root.classList.remove("intro"); };
  function title() {
    titled = true; locked = true; scene("title"); const s = save.get(), old = left(`case${s.story}`) || Object.keys(s.done).length; root.classList.add("intro"); cover.classList.remove("off"); cover.inert = false;
    cover.innerHTML = `<div class="copy"><h2>모두 거짓말</h2><p>용의자 전원이 거짓말을 합니다.<br>어느 낱말이 거짓인지 짚으세요.</p></div><nav><button type="button" class="btn" data-go="resume">${s.renew ? "바뀐 규칙으로 수사" : old ? "이어서 수사" : "수사 시작"}</button><button type="button" class="ghost" data-go="daily">오늘의 사건</button><button type="button" class="ghost" data-go="list">사건 목록</button></nav>`; cover.querySelector(".btn").focus({ preventScroll: true });
  }
  cover.addEventListener("click", (e) => { const v = e.target.closest("[data-go]")?.dataset.go; if (!v) return; sound.start(); fx.pick(); v === "list" ? list() : go(v); }); k.q("[data-menu]").addEventListener("click", () => (titled ? 0 : menu()));

  // ---------- 빛 ----------
  let bolt = 0, wait = 5, mx = .5, my = .42, lx = .5, ly = .42, hush = 0, open_ = 0, busts = [], frame = 0; const shade = k.q(".shade");
  function place() { busts = [...k.board.querySelectorAll(".bust")].map((e) => { const b = e.getBoundingClientRect(); return { e, x: b.left, y: b.top, w: b.width }; }); }
  const size = () => { light?.size(); place(); }; size(); k.listen(window, "resize", size); k.listen(k.board, "scroll", place, { passive: true });
  k.listen(window, "pointermove", (e) => { if (e.pointerType === "touch") return; mx = e.clientX / innerWidth; my = e.clientY / innerHeight; });
  k.loop((dt, t) => {
    if (calm && frame++ % 12) return; // 움직임을 줄인 설정에서는 가끔만 다시 그린다
    if (touch && !calm) { mx = .5 + Math.sin(t * .21) * .3; my = .38 + Math.sin(t * .33) * .12; } let gx = mx, gy = my; if (now >= 0 && !titled) { const b = busts[c.says[now].by]; if (b) { gx = gx * .4 + .6 * (b.x + b.w / 2) / innerWidth; gy = gy * .4 + .6 * (b.y + b.w * .4) / innerHeight; } } // 붙들린 사람 쪽으로 등불이 기운다
    const e = calm ? 1 : Math.min(1, dt * 4); lx += (gx - lx) * e; ly += (gy - ly) * e; hush += ((k.paused && !titled ? 1 : 0) - hush) * (calm ? 1 : Math.min(1, dt * 5)); open_ = calm ? 1 : Math.min(1, open_ + dt * 1.2);
    const flick = calm ? 1 : 1 + Math.sin(t * 9.7) * .05 + Math.sin(t * 23.1) * .04 + Math.sin(t * 3.1) * .07 + (Math.random() - .5) * .05; bolt = Math.max(0, bolt - dt * 1.3); if (!calm && (wait -= dt) < 0) { wait = 11 + Math.random() * 16; bolt = 1; sound.later(500 + Math.random() * 900, () => fx.thunder(.16)); }
    const flash = calm ? 0 : bolt * (.55 + .45 * Math.sin(bolt * 38)); light?.draw(dt, { t, flick, bolt: flash, hush, open: open_, lamp: [lx, ly], par: calm ? [0, 0] : [(lx - .5) * .035, (ly - .5) * .022] });
    shade.style.opacity = 1 - flash * .35; for (const b of busts) { b.e.style.setProperty("--gx", `${(lx * innerWidth - b.x).toFixed(0)}px`); b.e.style.setProperty("--gy", `${(ly * innerHeight - b.y).toFixed(0)}px`); b.e.style.setProperty("--f", (flick * .9 - .1 + flash * .6).toFixed(3)); if (!calm) b.e.style.setProperty("--sx", `${((.5 - lx) * 14).toFixed(1)}px`); }
  });
  await light?.load("title"); title();
  return { stop: () => { light?.stop(); k.stop(); }, go, open, title, list, menu, get state() { return { c, drafts, caught, notes, chances, mode, locked, titled, busy }; } };
}
