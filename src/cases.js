// 열두 사건. 처음 다섯은 손으로 썼고, 사건마다 새 생각이 하나씩 있다. 나머지는 규칙에 맞춰 고른 씨앗이다.
import { build, create } from "./rules.js";
const say = (by, time, room) => ({ by, kind: "alibi", time, room });
const HAND = [
  // 가져갔다는 사람은 가져가지 않았다
  { n: 3, says: [{ by: 0, kind: "act", act: 1 }, { by: 1, kind: "act", act: 1 }, { by: 2, kind: "act", act: 0 }] },
  // 거짓은 한 낱말뿐이다. 범인도 반은 참말을 한다
  { n: 3, scene: { time: 2, room: 1 }, says: [say(0, 0, 0), say(1, 2, 2), say(2, 1, 2), { by: 2, kind: "place", who: 0, room: 0 }] },
  // 한 사람의 낱말이 정해지면 옆 사람의 낱말이 넘어간다
  { n: 3, scene: { time: 2, room: 2 }, says: [say(0, 2, 0), say(1, 2, 1), say(2, 1, 1), { by: 2, kind: "order", who: 1, dir: 0 }] },
  // 두 사람이 똑같은 말을 하면, 하나씩 나눠 가진다
  { n: 4, scene: { time: 2, room: 3 }, says: [say(0, 1, 2), { by: 0, kind: "order", who: 2, dir: 0 }, say(1, 1, 2), say(2, 1, 3), say(3, 2, 0)] },
  // 거짓말에 대한 거짓말
  { n: 4, scene: { time: 1, room: 0 }, says: [say(0, 1, 1), { by: 0, kind: "topic", who: 2, topic: 0 }, say(1, 0, 0), say(2, 0, 2), say(3, 3, 0)] },
];
/** [사라진 물건, 씨앗]. 다섯 번째까지는 씨앗이 없다 */
export const CASES = [["은시계"], ["찻잔"], ["초대장"], ["열쇠 꾸러미"], ["악보"], ["일기장", 2], ["망원경", 2], ["브로치", 2], ["오르골", 18], ["편지칼", 6], ["체스 말", 10], ["유언장", 39]];
export const THINGS = CASES.map((c) => c[0]);
/** 여섯 번째 사건부터 쓰는 단계 */
export const LEVEL = [3, 4, 5, 6, 7, 8, 9];
export const story = (no) => (HAND[no] ? build({ bold: false, ...HAND[no] }) : create(CASES[no][1], LEVEL[no - HAND.length]));
/** 오늘의 사건. 날짜가 같으면 누구에게나 같은 사건이고, 월요일에 쉽고 일요일에 가장 어렵다 */
export const daily = (d) => ({ seed: d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), level: [9, 0, 1, 2, 4, 6, 7][d.getDay()] });
/** 끝없는 수사의 단계 */
export const endless = (run, last) => Math.min(last, run);
