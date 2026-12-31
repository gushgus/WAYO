// 공고 표(youth_opportunities) 한 줄을 화면이 쓰는 프로그램 모양으로 바꾼다.
import type { RowDataPacket } from "mysql2/promise";
import { toEnvTags } from "./env-match.ts";

const GRADES = ["중1", "중2", "중3", "고1", "고2", "고3"];
const MIDDLE = "중1~중3", HIGH = "고1~고3", ALL = "중1~고3";

/** 공고 표에 없어서 지원 자격과 소개를 읽고 손으로 정한 값: [분야, 그림, 학년, 이어지는 예시 진로] */
const EXTRA: Record<string, [field: string, icon: string, grades: string, careers: string[]]> = {
  P001: ["사람과 마음", "plane", ALL, ["event"]],
  P002: ["과학", "flask", ALL, ["editor", "media"]],
  P003: ["기술", "rocket", MIDDLE, ["sw-dev", "data", "computer"]],
  P004: ["글과 말", "palette", ALL, []],
  P005: ["글과 말", "palette", ALL, []],
  P006: ["기술", "rocket", "중2~고3", ["sw-dev", "app-planner", "computer"]],
  P007: ["기술", "rocket", ALL, ["app-planner", "sw-dev", "computer"]],
  P008: ["자연", "planet", "중2~고3", ["marine", "marine-bio"]],
  P009: ["경제", "plane", HIGH, ["business"]],
  P010: ["자연", "planet", ALL, []],
  P011: ["과학", "flask", "고1~고2", []],
  P012: ["기술", "rocket", HIGH, ["data", "computer", "statistics"]],
  P013: ["글과 말", "palette", HIGH, []],
  P014: ["여러 분야", "planet", "중2~고2", []],
  P015: ["여러 분야", "planet", HIGH, []],
  P016: ["여러 분야", "planet", HIGH, []],
  P017: ["과학", "flask", MIDDLE, []],
  P018: ["글과 말", "palette", ALL, ["editor", "media"]],
  P019: ["사람과 마음", "plane", ALL, []],
  P020: ["사람과 마음", "plane", "중2~고3", ["event"]],
};

function gradeList(range: string) {
  const [from, to] = range.split("~");
  return GRADES.slice(GRADES.indexOf(from), GRADES.indexOf(to) + 1);
}
const targetLabel = (range: string) => ({ [MIDDLE]: "중학생", [HIGH]: "고등학생", [ALL]: "중·고등학생" })[range] ?? range;

/** 무료는 0, 원화는 숫자, 외화나 모르는 값은 null(확인 필요). */
export function costWon(cost: string) {
  if (cost.startsWith("무료")) return 0;
  const won = /^([\d,]+)원/.exec(cost);
  return won ? Number(won[1].replaceAll(",", "")) : null;
}

export function toProgram(r: RowDataPacket) {
  const [field, icon, range, sampleCareers] = EXTRA[r.id] ?? ["여러 분야", "planet", ALL, []];
  const online = /^온라인( 접수)?$/.test(r.location_or_online);
  // 원본에 '무료'처럼 동의 여부로 읽을 수 없는 값이 있다.
  const consent = /필요|안내|동의/.test(r.guardian_consent) ? r.guardian_consent : "확인 필요";
  // 진짜 진로 표가 있으면 팀 연결표(program_careers)를 쓴다.
  const careers: string[] = r.has_careers ? (r.career_ids ?? "").split(",").filter(Boolean) : sampleCareers;
  return {
    id: r.id as string, name: r.name, org: r.organizer, category: r.category, field, icon,
    country: r.country, online, place: r.location_or_online,
    target: targetLabel(range), grades: gradeList(range),
    cost: r.cost, costWon: costWon(r.cost),
    applyFrom: r.application_start ?? "", applyTo: r.application_deadline as string,
    eligibility: r.eligibility, language: r.language, activity: r.program_period,
    intro: r.summary, todo: [`참가 방식: ${r.participation_type}`, `혜택: ${r.benefits}`, `보호자 동의: ${consent}`],
    reason: "", careers, env: toEnvTags((r.env_tags ?? "").split(",")), url: r.official_url, checkedAt: r.last_verified,
  };
}
export type Program = ReturnType<typeof toProgram>;
