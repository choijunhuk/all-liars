// npm run balance: 단계별로 어떤 사건이 나오는지 표로 보여 준다
import { create, STEPS } from "../src/rules.js";
import { CASES, story } from "../src/cases.js";
const span = (a) => (Math.min(...a) === Math.max(...a) ? `${a[0]}` : `${Math.min(...a)}~${Math.max(...a)}`), rows = {};
CASES.forEach((_, no) => { const c = story(no); rows[`${no + 1}번째 사건`] = { 사람: c.n, 말: c.says.length, "범인까지 추론": c.proof.score, "가정이 드는 걸음": c.proof.steps.filter((s) => s.cost > 1).length }; }); console.table(rows);
const table = {};
STEPS.forEach((s, level) => { const made = Array.from({ length: 60 }, (_, i) => { const t = performance.now(), c = create(i * 991 + level, level); return { c, ms: performance.now() - t }; }); table[`${level + 1}단계`] = { 사람: s.n, 말: span(made.map((m) => m.c.says.length)), "범인까지 추론": span(made.map((m) => m.c.proof.score)), "가정이 드는 사건": `${made.filter((m) => m.c.proof.steps.some((x) => x.cost > 1)).length}/60`, "만드는 데 걸린 최대 시간": Math.max(...made.map((m) => m.ms)).toFixed(0) + "ms" }; }); console.table(table);
