import { kit, calm } from "./kit.js";
import { PEOPLE, ROOMS, TIMES, create } from "./rules.js";

const FACE = ["seoyun", "dohyeon", "harin", "minjae", "gaon"], ROOM = ["library", "kitchen", "greenhouse", "attic", "parlor"];
const WHO = ["저택의 안주인", "사업가", "정원사", "집사", "소설가"];
const THINGS = ["은시계", "악보", "열쇠 꾸러미", "초대장", "망원경", "찻잔", "일기장", "우산"], NTH = ["첫", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
const art = (n) => new URL(`../art/${n}.webp`, import.meta.url).href, has = (w) => (w.charCodeAt(w.length - 1) - 0xAC00) % 28;
const load = (n) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = art(n); });

export async function start(root) {
  await Promise.all([load("title"), ...FACE.map(load)]);
  const k = kit(root, "all-liars", "모두 거짓말"); let c, level = 0, score = 0, chances = 2, flipped, note, locked, undo, begun = false;
  k.board.insertAdjacentHTML("beforebegin", `<div class="room" aria-hidden="true"><i></i><i></i></div><canvas class="rain" aria-hidden="true"></canvas><div class="shade" aria-hidden="true"></div>`);
  const [roomA, roomB] = root.querySelectorAll(".room i"), life = document.createElement("p"); life.className = "life"; life.setAttribute("role", "img"); root.querySelector(".hud").append(life);
  const back = k.button("되돌리기", () => { const u = undo.pop(); if (u) { note = u; draw(); } });
  let front = roomA; const backdrop = (n) => { const next = front === roomA ? roomB : roomA; load(n).then(() => { next.style.backgroundImage = `url(${art(n)})`; next.classList.add("on"); front.classList.remove("on"); front = next; }); };

  function begin() { level = 0; score = 0; chances = 2; k.score(0); next(); }
  function next() {
    c = create((Math.random() * 1e9) | 0, level); flipped = new Set(); locked = false; undo = []; const blank = () => Array.from({ length: c.n }, () => Array(c.n).fill(0)); note = { room: blank(), time: blank() };
    c.thing = THINGS[(Math.random() * THINGS.length) | 0]; backdrop(ROOM[c.room]); build(); draw(); k.board.scrollTop = 0; k.tip(level === 0 ? "말을 누르면 거짓말이 뒤집혀 사실이 됩니다. 알아낸 것은 수첩에 적으세요." : "");
  }
  function build() {
    const crowd = PEOPLE.slice(0, c.n), count = ["", "", "", "세", "네", "다섯"][c.n];
    k.board.innerHTML = `<div class="case" data-n="${c.n}">
      <header><p>${NTH[level] ?? level + 1} 번째 사건. ${ROOMS[c.room]}에서 ${c.thing}${has(c.thing) ? "이" : "가"} 사라졌습니다.</p><h2>${ROOMS[c.room]}에 간 사람은 누구일까요?</h2><p class="rule">${count} 사람은 서로 다른 시각에 서로 다른 방으로 갔습니다. <b>모두 거짓말만 합니다.</b></p></header>
      <ul class="line">${crowd.map((p, i) => `<li data-who="${i}" style="--i:${i}"><div class="bust"><img src="${art(FACE[i])}" alt=""><img class="lie" src="${art(FACE[i] + "-lie")}" alt=""></div><div class="words"><h3>${p}<small>${WHO[i]}</small></h3>${c.says.map((q, j) => (q.by === i ? `<button type="button" class="say" data-say="${j}" aria-pressed="false"><span>${q.say}</span><em hidden>${q.flip}</em></button>` : "")).join("")}<button type="button" class="accuse" data-accuse="${i}">${p}${has(p) ? "을" : "를"} 지목하기</button></div></li>`).join("")}</ul>
      <section class="book" aria-label="수첩">${[["room", ROOMS], ["time", TIMES]].map(([key, names]) => `<table><caption>${key === "room" ? "어느 방으로" : "몇 시에"}</caption><thead><tr><td></td>${names.slice(0, c.n).map((x, j) => `<th scope="col"${key === "room" && j === c.room ? ' class="hot"' : ""}>${x}</th>`).join("")}</tr></thead><tbody>${crowd.map((p, i) => `<tr><th scope="row">${p}</th>${names.slice(0, c.n).map((x, j) => `<td><button type="button" data-cell="${key},${i},${j}"></button></td>`).join("")}</tr>`).join("")}</tbody></table>`).join("")}</section></div>`;
  }
  function draw() {
    k.board.querySelectorAll("[data-who]").forEach((e) => { const n = c.says.filter((q, j) => q.by === +e.dataset.who && flipped.has(j)).length; e.classList.toggle("caught", n > 0); });
    k.board.querySelectorAll("[data-say]").forEach((e) => { const on = flipped.has(+e.dataset.say); e.setAttribute("aria-pressed", on); e.querySelector("em").hidden = !on; });
    k.board.querySelectorAll("[data-cell]").forEach((e) => { const [key, i, j] = e.dataset.cell.split(","), v = note[key][i][j]; e.className = ["", "no", "yes"][v]; e.setAttribute("aria-label", `${PEOPLE[i]}, ${(key === "room" ? ROOMS : TIMES)[j]}: ${["모름", "아님", "맞음"][v]}`); });
    life.innerHTML = [0, 1].map((i) => `<i class="${i < chances ? "on" : ""}"></i>`).join(""); life.setAttribute("aria-label", `남은 기회 ${chances}`); back.disabled = !undo.length;
  }
  function mark(key, i, j) {
    undo.push(structuredClone(note)); if (undo.length > 60) undo.shift(); const g = note[key], v = (g[i][j] + 1) % 3; g[i][j] = v;
    if (v === 2) for (let q = 0; q < c.n; q++) { if (q !== j) g[i][q] = 1; if (q !== i) g[q][j] = 1; } // 맞음을 적으면 같은 줄은 저절로 지워진다
    k.beep([200, 300, 520][v], .06, "triangle", .06); draw();
  }
  function accuse(i) {
    if (locked) return;
    if (i !== c.culprit) { chances--; draw(); k.beep(140, .35, "square", .05, .5); const e = k.board.querySelector(`[data-who="${i}"]`); e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake"); if (chances <= 0) return end(false); return k.tip(`${PEOPLE[i]}${has(PEOPLE[i]) ? "은" : "는"} 아닙니다. 기회가 한 번 남았습니다.`); }
    score += c.n * 10 + level * 5; k.score(score); [523, 659, 784].forEach((f, n) => setTimeout(() => k.beep(f, .3, "triangle", .07), n * 110)); end(true);
  }
  function end(win) {
    locked = true; k.tip(""); const p = PEOPLE[c.culprit], order = [...Array(c.n).keys()].sort((x, y) => c.truth.time[x] - c.truth.time[y]); bolt = 1;
    k.panel(`<div class="verdict"><img src="${art(FACE[c.culprit] + "-lie")}" alt="코가 길어진 ${p}"><div><p>${win ? "찾았습니다" : "놓쳤습니다"}</p><h2>범인은 ${p}${has(p) ? "이었" : "였"}습니다</h2><ol>${order.map((i) => `<li${i === c.culprit ? ' class="it"' : ""}><b>${TIMES[c.truth.time[i]]}</b>${PEOPLE[i]}${has(PEOPLE[i]) ? "이" : "가"} ${ROOMS[c.truth.room[i]]}${has(ROOMS[c.truth.room[i]]) % 8 ? "으로" : "로"} 갔습니다.</li>`).join("")}</ol><button type="button" class="btn">${win ? "다음 사건" : "처음부터"}</button></div></div>`, () => { if (win) { level++; if (chances < 2 && level % 3 === 0) chances++; next(); } else begin(); });
  }
  k.listen(k.board, "click", (e) => {
    const b = e.target.closest("button"); if (!b || locked) return;
    if (b.dataset.say) { const j = +b.dataset.say; flipped.has(j) ? flipped.delete(j) : flipped.add(j); k.beep(flipped.has(j) ? 620 : 380, .09, "sine", .06, 1.4); draw(); }
    else if (b.dataset.cell) { const [key, i, j] = b.dataset.cell.split(","); mark(key, +i, +j); } else if (b.dataset.accuse) accuse(+b.dataset.accuse);
  });

  // 비와 번개, 시선에 따라 움직이는 배경
  const cv = root.querySelector(".rain"), g = cv.getContext("2d"), shade = root.querySelector(".shade"); let drops = [], bolt = 0, wait = 6, mx = 0, my = 0, sx = 0, sy = 0;
  const size = () => { cv.width = root.clientWidth; cv.height = root.clientHeight; drops = Array.from({ length: Math.round(cv.width * cv.height / 9000) }, () => ({ x: Math.random() * cv.width * 1.2, y: Math.random() * cv.height, z: .4 + Math.random() * .6 })); }; size(); k.listen(window, "resize", size);
  k.listen(root, "pointermove", (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  k.loop((dt) => {
    if (!calm) { sx += (mx - sx) * Math.min(1, dt * 3); sy += (my - sy) * Math.min(1, dt * 3); root.style.setProperty("--mx", sx.toFixed(4)); root.style.setProperty("--my", sy.toFixed(4)); g.clearRect(0, 0, cv.width, cv.height); g.lineWidth = 1.1; for (const d of drops) { d.y += dt * 1150 * d.z; d.x -= dt * 150 * d.z; if (d.y > cv.height) { d.y = -40; d.x = Math.random() * cv.width * 1.2; } g.strokeStyle = `rgba(190,214,255,${.16 * d.z + bolt * .2})`; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x + 4 * d.z, d.y - 32 * d.z); g.stroke(); } if ((wait -= dt) < 0) { wait = 9 + Math.random() * 14; bolt = 1; k.beep(52, 1.4, "sawtooth", .035, .5); } }
    bolt = Math.max(0, bolt - dt * 1.5); shade.style.setProperty("--bolt", calm ? 0 : (bolt * (.6 + .4 * Math.sin(bolt * 40))).toFixed(3));
  });

  const title = document.createElement("div"); title.className = "title"; title.innerHTML = `<div class="key" style="background-image:url(${art("title")})"></div><div class="copy"><h2>모두 거짓말</h2><p>용의자 전원이 거짓말만 합니다.<br>뒤집어서 사실을 찾으세요.</p><button type="button" class="btn">수사 시작</button></div>`; root.append(title); root.classList.add("intro");
  const enter = () => { if (begun) return; begun = true; title.classList.add("off"); root.classList.remove("intro"); setTimeout(() => title.remove(), 900); begin(); k.beep(196, .6, "triangle", .07, .7); }; title.querySelector("button").addEventListener("click", enter); title.querySelector("button").focus({ preventScroll: true });
  return { stop: k.stop, enter, accuse, get state() { return c; } };
}
