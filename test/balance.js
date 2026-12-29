// npm run balance: 단계별로 어떤 문제가 나오는지 표로 보여 준다
import { create, STEPS } from "../src/rules.js";
const rows = {};
for (let level = 0; level < STEPS.length; level++) {
  const made = Array.from({ length: 60 }, (_, i) => { const t = performance.now(); const c = create(i * 991 + level, level); return { c, ms: performance.now() - t }; }), count = made.map((m) => m.c.says.length);
  rows[`${level + 1}번째 사건`] = { 사람: made[0].c.n, 진술: `${Math.min(...count)}~${Math.max(...count)}`, 추리: `${Math.min(...made.map((m) => m.c.proof.length))}~${Math.max(...made.map((m) => m.c.proof.length))}단계`, "만드는 데 걸린 최대 시간": Math.max(...made.map((m) => m.ms)).toFixed(0) + "ms" };
}
console.table(rows);
