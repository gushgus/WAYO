// 점수와 결과: "WAYO 자기이해 테스트 문항과 결과 정의"의 채점 규칙.
import type { Area, Career, Question, Ranked, Result, Score, Trait } from "../../../src/types.ts";
import type { RankedCareer } from "../careers.ts";
import { AB, CHAPTERS, ENV_AXES, INTERESTS, STRENGTHS, TRAITS, VALUES } from "./questions.ts";

const HIGH = 11;
type Answers = Record<string, string>;
const num = (answers: Answers, n: number) => Number(answers[`q${n}`] ?? 0);
const sum3 = (answers: Answers, from: number) => num(answers, from) + num(answers, from + 1) + num(answers, from + 2);

/** 3~15점 여섯 영역. 상위 두 영역, 두 번째와 동점이면 함께. */
function rank(list: { id: string; label: string }[], answers: Answers, from: number) {
  const all: Score[] = list.map((x, i) => {
    const sum = sum3(answers, from + i * 3);
    return { id: x.id, label: x.label, sum, score: Math.round(((sum - 3) / 12) * 100) };
  });
  const sorted = [...all].sort((a, b) => b.sum - a.sum);
  return { all: sorted, top: sorted.filter(x => x.sum >= sorted[1].sum).map(x => x.id), note: "" } satisfies Ranked;
}

export function scoreValues(answers: Answers) {
  const score: Record<string, number> = Object.fromEntries(VALUES.map(v => [v.id, 0]));
  for (let n = 37; n <= 43; n++) {
    const [best, worst] = (answers[`q${n}`] ?? "").split(",");
    if (best in score) score[best]++;
    if (worst in score) score[worst]--;
  }
  const key = (id: string) => score[id] * 2 + (answers.q44 === id ? 1 : 0);
  const sorted = [...VALUES].sort((a, b) => key(b.id) - key(a.id));
  return { score, top: sorted.filter(v => key(v.id) >= key(sorted[1].id)) };
}

export function scoreEnv(answers: Answers) {
  const score = [0, 0, 0, 0];
  AB.forEach(([, , axis, plusIsB], i) => { score[axis] += num(answers, 46 + i) * (plusIsB ? 1 : -1); });
  return score;
}

export function explore(answers: Answers): Result["explore"] {
  const curiosity = sum3(answers, 54), action = sum3(answers, 57);
  const [state, text, next] = curiosity >= HIGH
    ? action >= HIGH
      ? ["활발히 탐색하는 중", "궁금한 것을 찾고 직접 해 보고 있어요.", "경험을 기록하고, 더 깊은 프로젝트나 캠프에 도전하기"]
      : ["둘러보는 중", "관심은 넓은데 아직 해 볼 기회가 적었어요.", "하루 체험이나 무료 온라인 강의 하나 신청하기"]
    : action >= HIGH
      ? ["해 보며 찾는 중", "기회가 오면 일단 해 보는 편이에요.", "해 본 활동을 돌아보고, 평소와 다른 분야 하나 골라 보기"]
      : ["천천히 준비하는 중", "익숙한 것부터 차근차근 알아가는 편이에요.", "이미 좋아하는 것과 연결된 직업 영상 하나 보기"];
  return { curiosity, action, state, text, next };
}

function fit(career: Career, scores: Record<string, number>, traits: Trait[], skipInterest: boolean) {
  const parts = career.traits
    .filter(([id]) => !skipInterest || traits.find(t => t.id === id)?.area !== "interest")
    .map(([id, weight]) => ({ id, weight, value: scores[id] ?? 0 }));
  const total = parts.reduce((a, p) => a + p.weight, 0);
  const score = total ? parts.reduce((a, p) => a + p.weight * p.value, 0) / total : 0;
  const reasons = parts.filter(p => p.value >= 50).sort((a, b) => b.value * b.weight - a.value * a.weight).slice(0, 2)
    .map(p => traits.find(t => t.id === p.id)!.reason);
  // 더하는 순서에 따라 생기는 아주 작은 차이는 없앤다.
  return { id: career.id, score: Math.round(score * 1000) / 1000, reasons };
}

/** 흥미와 강점만 쓴다. 가치관은 직업을 빼는 데 쓰지 않는다. */
export function recommend(careers: RankedCareer[], traits: Trait[], scores: Record<string, number>, topInterest: string[], chosenFields: string[]) {
  const byId = new Map(careers.map(c => [c.id, c]));
  const chosen = (c: RankedCareer) => (c.interests ?? [c.field]).some(f => chosenFields.includes(f));
  const near = (c: RankedCareer) => chosen(c) || c.traits.some(([id, weight]) => weight === 3 && topInterest.includes(id));
  // 커리어넷 특성은 직업군 단위라 같은 점수가 많다. 고른 관심 분야, 이어지는 프로그램이 있는 것, 많이 찾아본 것 순으로 가르고 한 직업군은 두 개까지만 고른다.
  const order = (a: { id: string; score: number }, b: { id: string; score: number }) => {
    const x = byId.get(a.id)!, y = byId.get(b.id)!;
    return b.score - a.score || Number(chosen(y)) - Number(chosen(x)) || Number(y.hasProgram ?? false) - Number(x.hasProgram ?? false) || (y.popularity ?? 0) - (x.popularity ?? 0);
  };
  const inside = careers.filter(near).map(c => fit(c, scores, traits, false)).sort(order);
  const pick = (kind: Career["kind"]) => {
    const groups = new Map<string, number>();
    return inside.filter(r => {
      const c = byId.get(r.id)!;
      if (r.score < 60 || c.kind !== kind) return false;
      if (!c.group) return true;
      groups.set(c.group, (groups.get(c.group) ?? 0) + 1);
      return groups.get(c.group)! <= 2;
    }).slice(0, 5);
  };
  const surprise = careers.filter(c => !near(c)).map(c => fit(c, scores, traits, true))
    .filter(r => r.score >= 60 && r.reasons.length).sort(order).slice(0, 2);
  // 맞는 정도 숫자는 정답처럼 보이지 않게 밖으로 내보내지 않는다.
  const strip = ({ id, reasons }: { id: string; reasons: string[] }) => ({ id, reasons });
  return { recommendations: [...pick("job"), ...pick("major")].map(strip), surprise: surprise.map(strip) };
}

export function buildResult(questions: Question[], careers: RankedCareer[], answers: Answers, fields: string[], seconds: number): Result {
  const interest = rank(INTERESTS, answers, 1), strength = rank(STRENGTHS, answers, 19);
  if (interest.all.every(x => x.sum <= 6)) {
    interest.note = "아직 끌리는 활동을 만나지 못했을 수 있어요. 짧고 가벼운 체험부터 시작해 보세요.";
    interest.top = [];
  } else if (interest.all[0].sum - interest.all[5].sum <= 2) {
    interest.note = "여러 분야에 관심이 고르게 나타났어요. 하나로 좁히기보다 서로 다른 활동을 두세 가지 해 보며 비교해 보세요.";
    interest.top = [];
  }
  if (strength.all.every(x => x.sum <= 6)) {
    strength.note = "내 강점을 스스로 알아차리기는 어려울 수 있어요. 가까운 친구나 선생님께 “내가 잘하는 게 뭐라고 생각해?”라고 물어보세요.";
    strength.top = [];
  }

  const sumOf = (r: Ranked, id: string) => r.all.find(x => x.id === id)!.sum;
  const overlap = INTERESTS.flatMap((x, i) => {
    const likes = sumOf(interest, x.id) >= HIGH, can = sumOf(strength, STRENGTHS[i].id) >= HIGH;
    if (likes && can) return [{ name: "지금 깊게 해 볼 분야", label: x.label, text: "좋아하면서 자신도 있는 분야예요. 먼저 탐색해 보세요." }];
    if (likes) return [{ name: "배우며 키울 분야", label: x.label, text: "좋아하는 마음이 출발점이에요. 입문 활동부터 시작해 보세요." }];
    if (can) return [{ name: "숨은 카드", label: STRENGTHS[i].label, text: "잘하는데 아직 끌리지 않는 분야예요. 다른 관심사와 합쳐 보세요." }];
    return [];
  });

  const { top } = scoreValues(answers);
  const values = top.map(({ id, label, text, question }) => ({ id, label, text, question }));
  const expectation = ["2", "3"].includes(answers.q45)
    ? "주변의 기대도 소중한 정보예요. 다만 아무도 기대하지 않는다면 무엇을 고를지도 한번 생각해 보세요." : "";

  const envScore = scoreEnv(answers);
  const env = ENV_AXES.map((a, i) => {
    const score = envScore[i];
    const [label, text, place] = score >= 2 ? [a.right, a.rightText, a.rightPlace] : score <= -2 ? [a.left, a.leftText, a.leftPlace]
      : ["둘 다", "두 방식 모두 괜찮아요. 과목이나 상황에 따라 골라 쓸 수 있어요.", ""];
    return { left: a.left, right: a.right, score, label, text, place };
  });
  const state = explore(answers);

  const names = (r: Ranked) => r.top.map(id => r.all.find(x => x.id === id)!.label);
  const headline = interest.note ? interest.note.split(". ")[0] + "." : `${names(interest).join(", ")}에 관심이 높게 나타났어요`;
  const summary = strength.note ? "강점은 주변 사람에게 물어보며 천천히 찾아봐요." : `대표 강점은 ${names(strength).join(", ")}이에요.`;

  const answerText = (q: Question) => {
    const text = (v: string) => q.options.find(o => o.value === v)?.text ?? "";
    if (q.kind !== "triple") return text(answers[q.id]);
    const [best, worst] = (answers[q.id] ?? "").split(",");
    return `가장 중요: ${text(best)} / 덜 중요: ${text(worst)}`;
  };
  const byArea = Object.fromEntries((Object.keys(CHAPTERS) as Area[]).map(id => [id, questions.filter(q => q.chapter === id)
    .map(q => ({ q: q.kind === "triple" ? `보기: ${q.options.map(o => o.text).join(", ")}` : q.kind === "ab" ? q.text.replace(/^(.*)\n(.*)$/, "A. $1 / B. $2") : q.text, a: answerText(q) }))])) as Record<Area, { q: string; a: string }[]>;

  const same36 = new Set(Array.from({ length: 36 }, (_, i) => answers[`q${i + 1}`])).size === 1;
  const keywords: Result["keywords"] = [
    ...names(interest).slice(0, 1).map(label => ({ area: "interest" as const, label })),
    ...names(strength).slice(0, 1).map(label => ({ area: "strength" as const, label })),
    { area: "value", label: values[0].label },
    { area: "env", label: `${env[0].label}, ${env[1].label}` },
    { area: "explore", label: state.state },
  ];
  const scores = Object.fromEntries([...interest.all, ...strength.all].map(x => [x.id, x.score]));
  return {
    headline, summary, interest, strength, overlap, values, expectation, env, keywords, answers: byArea,
    fields: interest.top.flatMap(id => INTERESTS.find(x => x.id === id)!.fields),
    explore: state, retake: seconds < 180 || same36,
    ...recommend(careers, TRAITS, scores, interest.top, fields),
  };
}
