// 다섯 사람의 말투. 규칙이 정한 거짓말을 사람의 말로 옮긴다. 화면을 모른다.
import { KINDS, PEOPLE, ROOMS, TIMES, josa } from "./rules.js";

/** 서로를 부르는 말. CALL[말하는 사람][불리는 사람] */
const CALL = [
  ["저", "도현 씨", "하린 양", "민재 집사", "가온 씨"],
  ["서윤 부인", "저", "하린 양", "민재 집사", "가온 군"],
  ["서윤 부인", "도현 씨", "저", "민재 집사님", "가온 씨"],
  ["서윤 마님", "도현 사장님", "하린 양", "저", "가온 선생님"],
  ["서윤 씨", "도현 씨", "하린 씨", "민재 씨", "저"],
];
const ACT = [["안 가져갔답니다", "가져갔답니다"], ["안 가져갔습니다", "가져갔습니다"], ["안 가져갔어요", "가져갔어요"], ["안 가져갔습지요", "가져갔습지요"], ["안 가져갔거든요", "가져갔거든요"]];
/** 낱말 하나를 말하는 사람의 입에 맞게 적는다 */
export const word = (by, slot, v) => ({ time: TIMES, room: ROOMS, who: CALL[by], one: CALL[by], dir: ["먼저", "나중"], topic: ["시각", "방"], alike: ["같은", "다른"], act: ACT[by] })[slot][v];

// {낱말}은 바뀌는 자리, {은/는}은 앞 낱말의 받침을 따르는 조사다
const SAY = {
  act: ["제가 {act}.", "제가 {act}. 깔끔하게.", "저는 {act}.", "제가 {act}.", "제가 {act}."],
  alibi: ["저는 {time}에 {room}에 있었답니다.", "{time}에는 {room}에 있었습니다.", "{time}에 {room}에 있었다니까요.", "{time}라면 {room}에 있었습지요.", "{time}에 저는 {room}에 있었거든요."],
  place: ["{room}에서 {who}{을/를} 봤답니다.", "{who}{은/는} {room}에 있더군요.", "{who}{은/는} {room}에 있던데요.", "{room}에서 {who}{을/를} 뵈었습지요.", "{who}{은/는} {room}에 있었어요. 분명히."],
  clock: ["{time}에 {who}{을/를} 봤답니다.", "{who}{은/는} {time}에 움직이더군요.", "{who}{은/는} {time}에 봤는데요.", "{time}에 {who}{을/를} 뵈었습지요.", "{who}{은/는} {time}에 지나갔어요. 분명히."],
  seen: ["{time}에 {room}에서 {who}{을/를} 봤답니다.", "{time}에 {room}에 있던 건 {who}{이었/였}습니다.", "{time}에 {room}에서 {who}{을/를} 봤다니까요.", "{time}에 {room}에서 {who}{을/를} 뵈었습지요.", "{time}, {room}, 그리고 {who}. 똑똑히 봤어요."],
  order: ["제가 {who}보다 {dir}{이었/였}답니다.", "제가 {who}보다 {dir}{이었/였}습니다.", "제가 {who}보다 {dir}{이었/였}어요.", "제가 {who}보다 {dir}{이었/였}습지요.", "순서로는 제가 {who}보다 {dir}{이었/였}어요."],
  topic: ["{who}{은/는} {topic}을 속였답니다.", "{who}{은/는} {topic}을 속이더군요.", "{who}{은/는} {topic}을 속였어요.", "{who}{은/는} {topic}을 속였습지요.", "{who}의 거짓말은 {topic}이에요."],
  alike: ["{one}{과/와} {who}{은/는} {alike} 걸 속였답니다.", "{one}{과/와} {who}{은/는} {alike} 걸 속였지요.", "{one}{과/와} {who}{은/는} {alike} 걸 속였어요.", "{one}{과/와} {who}{은/는} {alike} 것을 속였습지요.", "{one}{과/와} {who}{은/는} {alike} 걸 속였거든요."],
};
/** 말을 조각으로 나눈다. slot이 있는 조각만 거짓일 수 있는 낱말이다. draft로 고친 낱말에는 조사도 따라간다 */
export function speak(q, draft = {}) {
  let last = ""; const slots = KINDS[q.kind].slots;
  return SAY[q.kind][q.by].split(/(\{[^}]+\})/).filter(Boolean).map((x) => {
    if (x[0] !== "{") return { text: x }; const k = x.slice(1, -1); if (k.includes("/")) { const [a, b] = k.split("/"); return { text: josa(last, a, b).slice(last.length) }; }
    last = word(q.by, k, draft[k] ?? q[k]); return slots.includes(k) ? { slot: k, text: word(q.by, k, q[k]) } : { text: last };
  });
}
export const plain = (q) => speak(q).map((x) => x.text).join("");

/** 얼굴 밑에 놓는 짧은 줄. 조각마다 { slot, v, text } */
export function brief(q, draft = {}) {
  const w = (k) => ({ slot: k, v: k in draft ? draft[k] : q[k], text: k in draft && draft[k] === null ? "?" : word(4, k, draft[k] ?? q[k]), fixed: k in draft }), who = (p) => ({ text: PEOPLE[p] });
  return { act: () => [{ text: (draft.act ?? q.act) ? "가져갔다" : "안 가져갔다", fixed: "act" in draft }], alibi: () => [w("time"), w("room")], place: () => [who(q.who), w("room")], clock: () => [who(q.who), w("time")], seen: () => [{ ...who(draft.who ?? q.who), fixed: "who" in draft }, w("time"), w("room")], order: () => [{ text: `${PEOPLE[q.who]}보다` }, w("dir")], topic: () => [{ text: `${PEOPLE[q.who]}의` }, w("topic")], alike: () => [{ text: `${q.one === q.by ? "나" : PEOPLE[q.one]}, ${PEOPLE[q.who]}` }, { ...w("alike"), text: ["같음", "다름"][draft.alike ?? q.alike] }] }[q.kind]();
}

/** 알리바이에 덧붙이는 그럴듯한 구실. EXCUSE[사람][말한 방] */
export const EXCUSE = [
  ["읽던 책이 있었거든요.", "차를 우리던 참이었어요.", "장미를 보고 싶었거든요.", "옛 앨범을 찾았답니다.", "벽난로가 따뜻했거든요."],
  ["급한 서류가 있었지요.", "얼음이 필요했습니다.", "바람을 쐬고 있었지요.", "별이 잘 보이더군요.", "신문을 읽었습니다."],
  ["화분에 물 줬어요.", "물 마셨어요.", "거기가 제 일터잖아요.", "비 새는 데 봤어요.", "화병 갈았어요."],
  ["책 먼지를 털던 참입니다.", "은식기를 닦던 참입니다.", "문단속을 하던 참입니다.", "짐을 정리하던 참입니다.", "촛불을 갈던 참입니다."],
  ["자료를 찾았어요.", "커피 없이는 못 쓰거든요.", "묘사할 꽃이 필요했어요.", "글은 다락에서 써야죠.", "첫 문장을 고민했어요."],
];
const TRUE_ROOM = [
  ["서재에서 남의 편지를 읽었어요.", "주방에서 혼자 케이크를 먹었답니다.", "온실에서 잠깐 울었어요.", "다락에서 옛 드레스를 입어 봤답니다.", "거실에서 깜빡 졸았답니다."],
  ["서재에서 장부를 고쳤습니다.", "주방에서 위스키를 찾았습니다.", "온실에서 담배를 피웠습니다.", "다락에서 팔 만한 물건을 찾았습니다.", "거실에서 빚쟁이와 통화했습니다."],
  ["서재에서 낮에 깬 유리를 치웠어요.", "주방에서 남은 빵을 챙겼어요.", "온실에서 난초를 말려 죽였어요.", "다락에서 잤어요.", "거실 소파에 흙을 묻혔어요."],
  ["서재의 술을 한 모금 마셨습지요.", "주방에서 접시를 깨뜨렸습지요.", "온실에서 마님 흉을 보았습지요.", "다락에서 사직서를 썼습지요.", "거실에서 몰래 쉬었습지요."],
  ["서재에서 남의 글을 베꼈어요.", "주방에서 밤참을 훔쳐 먹었어요.", "온실에서 주인공 흉내를 냈어요.", "다락에서 원고를 태웠어요.", "거실에서 한 줄도 못 썼어요."],
];
const TRUE_TIME = ["시각쯤은 넘어가 주실 줄 알았어요.", "시계를 안 보시는 줄 알았습니다.", "네, 시각은 지어냈어요.", "시각만은 숨기고 싶었습지요.", "시각은 고쳐 썼어요."];
const TRUE_ACT = ["가져간 척해 보고 싶었답니다.", "범인이 더 멋있어 보였습니다.", "그냥 한 말이에요.", "제 탓이려니 했습지요.", "이야기가 재미있어지잖아요."];
/** 거짓말을 들킨 사람이 털어놓는 말 */
export const confess = (q, fix) => (q.kind === "act" ? TRUE_ACT : fix.room !== undefined ? TRUE_ROOM.map((x) => x[fix.room]) : TRUE_TIME)[q.by];
/** 낱말을 짚었을 때의 대꾸. 맞았는지는 알려 주지 않는다 */
export const REACT = [["그 말이 어때서요?", "어머, 저를 의심하세요?"], ["허허, 잘 들으셨는데요.", "그 낱말이 마음에 걸리십니까?"], ["왜요.", "들은 대로예요."], ["틀림없습니다만.", "제 말을 못 믿으시는지요."], ["거기요? 정말 거기요?", "흥미로운 전개네요."]];
/** 헛짚었을 때 */
export const MISS = ["어머, 헛짚으셨네요.", "하하, 그건 아니지요.", "틀렸는데요.", "애석하게도 아닙니다.", "그 줄거리는 틀렸어요."];
/** 마지막 말도 거짓말이다. [아니라고 우기는 범인, 했다고 우기는 결백한 사람] */
export const LAST = ACT;
