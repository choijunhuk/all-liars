import { kit } from "./kit.js";
import { PEOPLE, ROOMS, TIMES, create } from "./rules.js";

const LOOK = [ // 머리 모양, 머리색, 옷
  ["M16 40c-3-24 12-32 24-32s27 8 24 32c-2 6-6 8-6 8s3-16-6-22c-8 4-22 3-26 0-7 8-4 22-4 22s-4-2-6-8z", "#4a3a35", "#c8174c"],
  ["M18 34c-2-18 8-26 22-26s24 8 22 26c-4-4-5-10-7-12-10 3-22 2-30-1-3 3-4 9-7 13z", "#231f20", "#3f6fb5"],
  ["M14 58c-2-30 4-50 26-50s28 20 26 50c-6 2-9 0-9 0s4-24-5-32c-6 5-18 6-24 3-8 9-5 29-5 29s-4 2-9 0z", "#8a5a3c", "#3b8f7a"],
  ["M17 32l3-14 7 4 4-12 9 8 10-8 3 12 8-3 2 13c-5-2-7-6-9-8-9 3-20 3-28 0-3 2-5 6-9 8z", "#6b6467", "#d98b2b"],
  ["M18 36c-4-14 2-28 22-28s26 14 22 28c-3-3-3-9-6-13-9-4-24-4-32 0-3 4-3 10-6 13z", "#2d3550", "#7a5bb0"],
];
const face = (i, nose) => `<svg viewBox="0 0 96 80" aria-hidden="true"><path d="M12 80c2-14 14-20 28-20s26 6 28 20z" fill="${LOOK[i][2]}"/><path d="M33 52h14v12c-4 4-10 4-14 0z" fill="#e8bfa5"/><ellipse cx="40" cy="38" rx="20" ry="22" fill="#f3d2bb"/><path d="${LOOK[i][0]}" fill="${LOOK[i][1]}"/><circle cx="33" cy="38" r="2.4" fill="#231f20"/><circle cx="47" cy="38" r="2.4" fill="#231f20"/><path d="M41 41h${5 + nose * 8}a3 3 0 0 1 0 6h-${5 + nose * 8}z" fill="#e3a98a" class="nose"/><path d="M34 52q5 3 10 0" stroke="#a8604e" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
const THINGS = ["은시계", "악보", "열쇠 꾸러미", "초대장", "망원경", "찻잔", "일기장", "우산"];

export async function start(root) {
  const k = kit(root, "all-liars", "모두 거짓말");
  let c, level = 0, score = 0, chances = 2, flipped, note, locked, undo;
  const lifeEl = document.createElement("p"); lifeEl.className = "life"; lifeEl.setAttribute("role", "img"); root.querySelector(".hud").append(lifeEl);
  const back = k.button("되돌리기", () => { const u = undo.pop(); if (u) { note = u; draw(); } });
  const has = (w) => (w.charCodeAt(w.length - 1) - 0xAC00) % 28;

  function begin() { level = 0; score = 0; chances = 2; k.score(0); next(); }
  function next() {
    c = create((Math.random() * 1e9) | 0, level); flipped = new Set(); locked = false; undo = [];
    note = { room: Array.from({ length: c.n }, () => Array(c.n).fill(0)), time: Array.from({ length: c.n }, () => Array(c.n).fill(0)) };
    c.thing = THINGS[(Math.random() * THINGS.length) | 0];
    build(); draw(); k.board.scrollTop = 0;
    k.tip(level === 0 ? "말을 누르면 뒤집힌 사실이 나옵니다. 알아낸 것은 표에 적으세요." : "");
  }
  function build() {
    k.board.innerHTML = `<div class="case">
      <p class="story-line">${level + 1}번째 사건. 어젯밤 <b>${ROOMS[c.room]}</b>에서 ${c.thing}${has(c.thing) ? "이" : "가"} 사라졌습니다. ${["", "", "", "세", "네", "다섯"][c.n]} 사람은 서로 다른 시각에 서로 다른 방으로 갔고, <b>모두 거짓말만 합니다.</b> ${ROOMS[c.room]}에 간 사람은 누구일까요?</p>
      <ul class="says">${PEOPLE.slice(0, c.n).map((p, i) => `<li><div class="who" data-face="${i}"></div><div><b>${p}</b>${c.says.map((q, j) => (q.by === i ? `<button type="button" class="say" data-say="${j}" aria-pressed="false"><span>${q.say}</span></button>` : "")).join("")}</div></li>`).join("")}</ul>
      <div class="notes-area">${[["room", ROOMS], ["time", TIMES]].map(([key, names]) => `<table data-table="${key}"><caption>${key === "room" ? "어느 방" : "몇 시"}</caption><thead><tr><td></td>${names.slice(0, c.n).map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${PEOPLE.slice(0, c.n).map((p, i) => `<tr><th scope="row">${p}</th>${names.slice(0, c.n).map((x, j) => `<td><button type="button" data-cell="${key},${i},${j}"></button></td>`).join("")}</tr>`).join("")}</tbody></table>`).join("")}</div>
      <div class="accuse"><p>${ROOMS[c.room]}에 간 사람은</p><div>${PEOPLE.slice(0, c.n).map((p, i) => `<button type="button" data-accuse="${i}">${p}</button>`).join("")}</div></div>
    </div>`;
  }
  function draw() {
    k.board.querySelectorAll("[data-face]").forEach((e) => { const i = +e.dataset.face, n = c.says.filter((q, j) => q.by === i && flipped.has(j)).length; if (e.dataset.n !== String(n)) { e.dataset.n = n; e.innerHTML = face(i, n); } });
    k.board.querySelectorAll("[data-say]").forEach((e) => {
      const on = flipped.has(+e.dataset.say); if ((e.getAttribute("aria-pressed") === "true") === on) return;
      e.setAttribute("aria-pressed", on); const q = c.says[+e.dataset.say]; e.innerHTML = `<span>${q.say}</span>${on ? `<em>${q.flip}</em>` : ""}`;
    });
    k.board.querySelectorAll("[data-cell]").forEach((e) => { const [key, i, j] = e.dataset.cell.split(","), v = note[key][i][j]; e.textContent = ["", "✕", "○"][v]; e.className = ["", "no", "yes"][v]; e.setAttribute("aria-label", `${PEOPLE[i]}, ${(key === "room" ? ROOMS : TIMES)[j]}: ${["모름", "아님", "맞음"][v]}`); });
    lifeEl.textContent = "●".repeat(chances) + "○".repeat(2 - chances); lifeEl.setAttribute("aria-label", `남은 기회 ${chances}`); back.disabled = !undo.length;
  }
  function mark(key, i, j) {
    undo.push(structuredClone(note)); if (undo.length > 60) undo.shift();
    const g = note[key], v = (g[i][j] + 1) % 3; g[i][j] = v;
    if (v === 2) for (let q = 0; q < c.n; q++) { if (q !== j) g[i][q] = 1; if (q !== i) g[q][j] = 1; } // 맞음을 적으면 같은 줄은 저절로 지워진다
    k.beep([200, 300, 520][v], .06, "triangle", .06); draw();
  }
  function accuse(i) {
    if (locked) return;
    if (i !== c.culprit) {
      chances--; draw(); k.beep(140, .35, "square", .05, .5);
      if (chances <= 0) return end(false);
      return k.tip(`${PEOPLE[i]}${has(PEOPLE[i]) ? "은" : "는"} 아닙니다. 기회가 한 번 남았습니다.`);
    }
    score += c.n * 10 + level * 5; k.score(score); [523, 659, 784].forEach((f, n) => setTimeout(() => k.beep(f, .3, "triangle", .07), n * 110)); end(true);
  }
  function end(win) {
    locked = true; c.says.forEach((_, j) => flipped.add(j)); draw(); k.tip("");
    const a = k.board.querySelector(".accuse"), order = [...Array(c.n).keys()].sort((x, y) => c.truth.time[x] - c.truth.time[y]);
    a.className = "accuse truth";
    a.innerHTML = `<h2>${win ? `${PEOPLE[c.culprit]}, 맞습니다` : `범인은 ${PEOPLE[c.culprit]}${has(PEOPLE[c.culprit]) ? "이었" : "였"}습니다`}</h2><ol>${order.map((i) => `<li${i === c.culprit ? ' class="it"' : ""}><b>${TIMES[c.truth.time[i]]}</b><span>${PEOPLE[i]}${has(PEOPLE[i]) ? "이" : "가"} ${ROOMS[c.truth.room[i]]}${has(ROOMS[c.truth.room[i]]) % 8 ? "으로" : "로"} 갔습니다.</span></li>`).join("")}</ol><button type="button" class="btn">${win ? "다음 사건" : "처음부터"}</button>`;
    const b = a.querySelector("button"); b.addEventListener("click", () => { if (win) { level++; if (chances < 2 && level % 3 === 0) chances++; next(); } else begin(); });
    a.scrollIntoView({ block: "end" }); setTimeout(() => b.focus({ preventScroll: true }), 300);
  }
  k.listen(k.board, "click", (e) => {
    const b = e.target.closest("button"); if (!b || locked) return;
    if (b.dataset.say) { const j = +b.dataset.say; flipped.has(j) ? flipped.delete(j) : flipped.add(j); k.beep(flipped.has(j) ? 620 : 380, .09, "sine", .06, 1.4); draw(); }
    else if (b.dataset.cell) { const [key, i, j] = b.dataset.cell.split(","); mark(key, +i, +j); }
    else if (b.dataset.accuse) accuse(+b.dataset.accuse);
  });
  begin();
  return { stop: k.stop, get state() { return c; } };
}
