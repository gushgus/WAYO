// 프로그램을 거르고 고르는 계산. DB 는 모른다.
import type { Result } from "../../src/types.ts";
import { envMatch } from "./env-match.ts";
import type { Program } from "./programs.ts";

export const koreaToday = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);

/** 시작일을 모르면("") 받는 중으로 본다. 화면의 status(src/ui.tsx)와 같다. */
export const programStatus = (p: Program, today: string) => (today < p.applyFrom ? "soon" : today > p.applyTo ? "closed" : "open");
export type Status = ReturnType<typeof programStatus>;

export type Filter = { q?: string; field?: string; category?: string; country?: string; online?: boolean; maxCost?: number; grade?: string; status?: Status };

/** 마감이 가까운 순서. 마감된 것은 뒤로 보낸다. 비용을 모르는 것은 비용으로 거를 때 뺀다. */
export function filterPrograms(programs: Program[], f: Filter, today: string) {
  const q = f.q?.trim().toLowerCase();
  return programs.filter(p =>
    (!q || `${p.name} ${p.org} ${p.category}`.toLowerCase().includes(q))
    && (!f.field || p.field === f.field)
    && (!f.category || p.category === f.category)
    && (!f.country || p.country === f.country)
    && (f.online === undefined || p.online === f.online)
    && (f.maxCost === undefined || (p.costWon !== null && p.costWon <= f.maxCost))
    && (!f.grade || p.grades.includes(f.grade))
    && (!f.status || programStatus(p, today) === f.status))
    .sort((a, b) => Number(programStatus(a, today) === "closed") - Number(programStatus(b, today) === "closed") || a.applyTo.localeCompare(b.applyTo) || a.id.localeCompare(b.id));
}

/** 아직 신청할 수 있고 주제가 겹치는 프로그램. 학년을 알면 그 학년이 신청할 수 있는 것만 고른다. */
export function similarPrograms(target: Program, programs: Program[], today: string, grade: string, limit = 3) {
  return filterPrograms(programs, {}, today)
    .filter(p => p.id !== target.id && programStatus(p, today) !== "closed" && (grade ? p.grades.includes(grade) : p.grades.some(g => target.grades.includes(g))))
    .map(p => {
      const field = p.field === target.field && p.field !== "여러 분야";
      const interests = p.interests.filter(i => target.interests.includes(i));
      const careers = p.careers.filter(c => target.careers.includes(c)).length;
      const topic = (field ? 3 : 0) + Math.min(careers, 2) * 2 + interests.length;
      const reason = field ? `같은 ‘${p.field}’ 분야예요` : interests.length ? `똑같이 ‘${interests.join(", ")}’ 활동이에요` : "같은 진로로 이어져요";
      return { ...p, topic, reason, score: topic + (p.category === target.category ? 1 : 0) };
    })
    .filter(p => p.topic > 0).sort((a, b) => b.score - a.score).slice(0, limit)
    .map(({ topic, score, ...p }) => p);
}

/** 지금 내 학년이 신청할 수 있고, 추천 진로와 이어지거나 학습 환경이 맞는 것. 고른 이유를 함께 준다. */
export function recommendPrograms(programs: Program[], result: Result | undefined, grade: string, careerName: (id: string) => string | undefined, today: string, limit = 5) {
  if (!result) return [];
  const mine = [...result.recommendations, ...result.surprise].map(r => r.id);
  return filterPrograms(programs, { grade: grade || undefined, status: "open" }, today)
    .map(p => {
      const career = mine.find(id => p.careers.includes(id) && careerName(id));
      const match = envMatch(result.env, p.env);
      const reasons = [
        ...(career ? [`추천 진로 ‘${careerName(career)}’와 이어지는 활동이에요`] : []),
        ...(match && match.score > 0 ? [`나와 맞는 방식: ${match.same.join(", ")}`] : []),
      ];
      return { ...p, match, reasons, linked: Boolean(career) };
    })
    .filter(p => p.reasons.length)
    .sort((a, b) => Number(b.linked) - Number(a.linked) || (b.match?.score ?? 0) - (a.match?.score ?? 0)).slice(0, limit)
    .map(({ linked, ...p }) => p);
}
