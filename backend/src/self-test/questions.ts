// "WAYO 자기이해 테스트 문항과 결과 정의"(2026-12-23, 이예지) 그대로. 문항을 바꾸면 TEST_VERSION 을 올린다.
import type { Area, Kind, Question, Trait } from "../../../src/types.ts";

export const TEST_VERSION = 2;

export const INTERESTS = [
  { id: "make", label: "만들기", text: "손과 도구, 기술로 눈에 보이는 결과를 만드는 일에 끌려요.", fields: ["기계·로봇", "소프트웨어 개발", "건축", "조리", "농생명"] },
  { id: "inquire", label: "탐구하기", text: "‘왜 그럴까?’를 파고들어 답을 찾는 일에 끌려요.", fields: ["자연과학", "데이터 분석", "의·약학", "정보보안", "사회 연구"] },
  { id: "express", label: "표현하기", text: "생각과 느낌을 나만의 방식으로 보여주는 일에 끌려요.", fields: ["디자인", "영상·콘텐츠", "음악", "글쓰기", "게임 기획"] },
  { id: "help", label: "돕기", text: "사람이 배우고 나아지도록 돕는 일에 끌려요.", fields: ["교육", "상담·심리", "간호·보건", "사회복지"] },
  { id: "lead", label: "이끌기", text: "사람을 모으고 설득해서 일을 벌이는 데 끌려요.", fields: ["경영·창업", "마케팅", "행사 기획", "정치·외교", "법"] },
  { id: "organize", label: "정리하기", text: "정보와 일을 정확하고 체계적으로 다루는 데 끌려요.", fields: ["회계·금융", "행정", "품질 관리", "데이터 관리", "문헌정보"] },
];
/** INTERESTS 와 같은 순서로 하나씩 짝을 이룬다. */
export const STRENGTHS = [
  { id: "s_make", label: "다루는 힘", text: "도구와 기술을 빨리 익히고 직접 해결해요.", grow: "작은 작품 하나를 끝까지 완성해 보기" },
  { id: "s_analyze", label: "분석하는 힘", text: "정보를 따져 보고 핵심과 원인을 잘 찾아요.", grow: "궁금한 주제로 짧은 탐구 보고서 써 보기" },
  { id: "s_express", label: "표현하는 힘", text: "새로운 아이디어를 내고 나답게 전달해요.", grow: "작품을 모아 포트폴리오 만들기" },
  { id: "s_empathy", label: "공감하는 힘", text: "다른 사람의 마음을 읽고 잘 들어줘요.", grow: "또래 멘토링이나 봉사활동 해 보기" },
  { id: "s_lead", label: "이끄는 힘", text: "의견을 분명히 말하고 팀을 움직여요.", grow: "동아리나 모둠에서 진행 역할 맡아 보기" },
  { id: "s_care", label: "챙기는 힘", text: "계획을 세우고 꼼꼼하게 마무리해요.", grow: "행사 일정이나 예산 관리 맡아 보기" },
];

export const TRAITS: Trait[] = [
  ...INTERESTS.map(x => ({ id: x.id, area: "interest" as const, label: x.label, reason: `‘${x.label}’ 활동을 해 보고 싶다고 답했어요.` })),
  ...STRENGTHS.map(x => ({ id: x.id, area: "strength" as const, label: x.label, reason: `‘${x.label}’이 나와 비슷하다고 답했어요.` })),
];

export const VALUES = [
  { id: "growth", label: "성장", text: "배우고 발전하는 느낌이 중요해요.", question: "새로운 것을 배울 기회가 계속 있는가?" },
  { id: "auto", label: "자율", text: "스스로 정하고 내 방식대로 하는 것이 중요해요.", question: "내가 결정할 수 있는 부분이 얼마나 되는가?" },
  { id: "stable", label: "안정", text: "앞날을 예상할 수 있고 오래 할 수 있는 것이 중요해요.", question: "일자리가 꾸준히 필요한 분야인가?" },
  { id: "reward", label: "보상", text: "노력에 맞는 경제적 보상이 중요해요.", question: "수입은 어느 정도이고 어떻게 늘어나는가?" },
  { id: "contrib", label: "기여", text: "사람과 사회에 도움이 되는 것이 중요해요.", question: "이 일은 누구에게 어떤 도움을 주는가?" },
  { id: "recog", label: "인정", text: "실력과 노력을 인정받는 것이 중요해요.", question: "성과가 드러나고 평가받을 기회가 있는가?" },
  { id: "balance", label: "균형", text: "일과 내 생활을 함께 지키는 것이 중요해요.", question: "일하는 시간과 쉬는 시간은 어떤가?" },
];

export const ENV_AXES = [
  { left: "혼자", right: "함께", leftText: "혼자 집중: 내 속도로 조용히 몰입할 때 잘 배워요.", rightText: "함께 배우기: 이야기를 나누고 협력할 때 잘 배워요.", leftPlace: "개인 학습·온라인 과정", rightPlace: "팀 프로젝트·토론 수업" },
  { left: "개념", right: "실습", leftText: "개념 먼저: 원리를 이해하고 나서 움직일 때 편해요.", rightText: "실습 먼저: 직접 해 보면서 깨달을 때 잘 배워요.", leftPlace: "강의·이론 중심", rightPlace: "실험·실습 중심" },
  { left: "안내", right: "자율", leftText: "안내받으며: 순서와 기준이 분명할 때 힘이 나요.", rightText: "스스로 정하며: 주제와 방법을 직접 고를 때 힘이 나요.", leftPlace: "단계별 교육 과정", rightPlace: "자유 주제·탐구 과정" },
  { left: "다양하게", right: "깊게", leftText: "다양하게: 여러 가지를 번갈아 배울 때 집중이 잘 돼요.", rightText: "깊게: 한 가지를 오래 파고들 때 집중이 잘 돼요.", leftPlace: "짧은 체험·융합 과정", rightPlace: "장기 프로젝트·연구 활동" },
];

export const CHAPTERS: Record<Area, string> = {
  interest: "잘하는지는 생각하지 말고, 얼마나 해 보고 싶은지만 골라 주세요.",
  strength: "최근 1년 동안의 나를 떠올려 보세요. 나와 얼마나 비슷한가요?",
  value: "미래의 내 일을 상상해 보세요. 셋 중 가장 중요한 것 하나와 가장 덜 중요한 것 하나를 골라 주세요.",
  env: "A와 B 중 나에게 더 가까운 쪽을 골라 주세요. 둘 다 좋은 방법이에요.",
  explore: "나와 얼마나 비슷한가요?",
};

const q = (n: number, chapter: Area, kind: Kind, text: string, labels: string[], values = labels.map((_, i) => String(i + 1))): Question =>
  ({ id: `q${n}`, chapter, kind, text, options: labels.map((t, i) => ({ value: values[i], text: t })) });
const WANT = ["전혀 안 하고 싶다", "별로", "보통", "해 보고 싶다", "꼭 해 보고 싶다"];
const LIKE = ["전혀 다르다", "조금 다르다", "반반이다", "비슷하다", "아주 비슷하다"];
const scales = (from: number, chapter: Area, labels: string[], list: string[]) => list.map((t, i) => q(from + i, chapter, "scale", t, labels));

const interest = scales(1, "interest", WANT, [
  "고장 난 물건을 분해해서 고쳐 보기", "코딩 키트나 3D 프린터로 움직이는 물건 만들어 보기", "텃밭 가꾸기나 무대 설치처럼 몸을 움직여 결과를 만드는 일 해 보기",
  "궁금한 현상을 실험으로 직접 확인해 보기", "데이터를 살펴보며 숨은 규칙 찾아보기", "어려운 문제를 오래 붙잡고 원리 알아내기",
  "그림, 영상, 음악, 글로 내 생각 표현하기", "포스터나 앱 화면을 보기 좋게 디자인하기", "새로운 이야기나 캐릭터 지어내기",
  "친구가 모르는 내용을 이해할 때까지 알려 주기", "고민이 있는 사람의 이야기를 들어 주기", "봉사활동에서 어린 동생들을 돌보기",
  "팀을 이끌어 행사나 프로젝트 진행하기", "내 아이디어를 발표해서 사람들을 설득하기", "축제 부스에서 팔 물건을 기획하고 판매하기",
  "흩어진 자료를 표나 폴더로 깔끔하게 정리하기", "용돈이나 동아리 예산을 꼼꼼히 기록하고 관리하기", "체크리스트를 만들어 빠진 것이 없는지 확인하기",
]);
const strength = scales(19, "strength", LIKE, [
  "새로운 기기나 프로그램의 사용법을 금방 익힌다.", "설명서나 영상을 보고 따라 만드는 일을 잘 해낸다.", "기기나 프로그램이 안 될 때 이것저것 해 보며 해결한다.",
  "복잡한 글에서도 핵심을 잘 찾아낸다.", "문제가 생기면 원인을 하나씩 따져 본다.", "뉴스나 SNS 글을 볼 때 근거가 맞는지 확인한다.",
  "같은 주제라도 남들과 다른 아이디어를 자주 낸다.", "내 생각을 글, 그림, 영상 등으로 잘 전달한다.", "과제나 작품을 나만의 방식으로 색다르게 완성한다.",
  "친구의 표정이나 말투만 봐도 기분을 잘 알아차린다.", "친구들이 고민이 있을 때 나를 자주 찾는다.", "나와 의견이 다른 친구의 말도 끝까지 듣는다.",
  "모둠 활동에서 먼저 나서서 역할을 나눈다.", "여러 사람 앞에서 내 의견을 분명하게 말한다.", "친구들이 결정을 못 할 때 방향을 정하도록 돕는다.",
  "큰 과제는 할 일을 나누어 미리 계획한다.", "제출하기 전에 틀린 곳이 없는지 다시 확인한다.", "준비물이나 약속을 잊지 않고 잘 챙긴다.",
]);

/** 37~43번: [보기 글, 가치] 셋 */
const TRIPLES: [string, string][][] = [
  [["새로운 것을 계속 배우는 일", "growth"], ["일하는 방법을 내가 정하는 일", "auto"], ["노력한 만큼 돈을 많이 버는 일", "reward"]],
  [["내 아이디어대로 해 볼 수 있는 일", "auto"], ["오래 걱정 없이 다닐 수 있는 일", "stable"], ["어려운 사람에게 도움이 되는 일", "contrib"]],
  [["일자리를 잃을 걱정이 적은 일", "stable"], ["또래보다 수입이 높은 일", "reward"], ["실력을 인정받는 일", "recog"]],
  [["갖고 싶은 것을 살 만큼 넉넉히 버는 일", "reward"], ["사회 문제 해결에 보탬이 되는 일", "contrib"], ["퇴근 후 내 시간이 충분한 일", "balance"]],
  [["세상을 더 좋게 바꾸는 일", "contrib"], ["많은 사람에게 이름이 알려지는 일", "recog"], ["내 실력이 눈에 띄게 느는 일", "growth"]],
  [["주변 사람들이 자랑스러워하는 일", "recog"], ["취미를 즐길 여유가 있는 일", "balance"], ["간섭받지 않고 스스로 결정하는 일", "auto"]],
  [["무리하지 않고 건강하게 할 수 있는 일", "balance"], ["어려운 과제에 도전하며 발전하는 일", "growth"], ["앞날을 예상하고 계획할 수 있는 일", "stable"]],
];
const value: Question[] = [
  ...TRIPLES.map((t, i) => q(37 + i, "value", "triple", "셋 중에서 골라 주세요", t.map(x => x[0]), t.map(x => x[1]))),
  q(44, "value", "single", "딱 하나만 지킬 수 있다면 무엇을 고를래요?", VALUES.map(v => v.label), VALUES.map(v => v.id)),
  q(45, "value", "single", "방금 고른 답은 누구의 생각에 더 가까운가요?", ["거의 내 생각", "내 생각과 주변의 기대가 반반", "주변의 기대에 더 가까움", "잘 모르겠음"]),
];

/** [A, B, 기준, +점수 쪽이 B 인지] */
export const AB: [string, string, number, boolean][] = [
  ["시험공부는 혼자 조용히 할 때 잘 된다.", "시험공부는 친구와 묻고 답할 때 잘 된다.", 0, true],
  ["과제는 여럿이 함께 완성하고 싶다.", "과제는 처음부터 끝까지 혼자 맡고 싶다.", 0, false],
  ["원리를 먼저 이해한 뒤에 해 본다.", "일단 해 보면서 원리를 알아간다.", 1, true],
  ["직접 만들거나 실험하는 수업이 좋다.", "설명이 잘 정리된 수업이 좋다.", 1, false],
  ["선생님이 순서와 방법을 알려 주면 편하다.", "목표만 듣고 방법은 내가 정하면 편하다.", 2, true],
  ["주제를 스스로 정하는 과제가 좋다.", "주제와 기준이 정해진 과제가 좋다.", 2, false],
  ["여러 과목을 바꿔 가며 할 때 집중이 잘 된다.", "한 가지를 오래 파고들 때 집중이 잘 된다.", 3, true],
  ["한 학기 동안 프로젝트 하나를 완성하고 싶다.", "한 학기 동안 짧은 활동을 여러 개 하고 싶다.", 3, false],
];
const env = AB.map(([a, b], i) => q(46 + i, "env", "ab", `${a}\n${b}`,
  ["A에 아주 가깝다", "A에 조금 가깝다", "반반이다", "B에 조금 가깝다", "B에 아주 가깝다"], ["-2", "-1", "0", "1", "2"]));

const explore = scales(54, "explore", LIKE, [
  "처음 듣는 직업이나 분야가 나오면 찾아본다.", "평소 관심 없던 주제의 영상이나 책도 재미있게 본다.", "‘저 일은 실제로 어떻게 하는 걸까?’ 하고 궁금할 때가 많다.",
  "흥미로운 동아리나 체험, 대회가 있으면 신청해 본다.", "잘할 자신이 없어도 처음 해 보는 활동에 도전한다.", "해 보고 싶은 일이 생기면 작은 것부터 바로 시작한다.",
]);

export const QUESTIONS: Question[] = [...interest, ...strength, ...value, ...env, ...explore];

export function validAnswer(question: Question, answer: unknown) {
  if (typeof answer !== "string") return false;
  const values = question.options.map(o => o.value);
  if (question.kind !== "triple") return values.includes(answer);
  const [best, worst, extra] = answer.split(",");
  return !extra && best !== worst && values.includes(best) && values.includes(worst);
}

/** 챕터 안에서 순서를 섞는다. 같은 테스트는 늘 같은 순서. 44·45번은 앞 답을 가리켜서 끝에 둔다. */
export function shuffled(seed: number) {
  let s = seed * 2654435761 % 4294967296;
  const next = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  return (Object.keys(CHAPTERS) as Area[]).flatMap(chapter => {
    const list = QUESTIONS.filter(x => x.chapter === chapter);
    const fixed = list.filter(x => x.kind === "single");
    const mixed = list.filter(x => x.kind !== "single").map(x => [next(), x] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    return [...mixed, ...fixed];
  });
}
