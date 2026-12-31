// 공고 표(youth_opportunities) 한 줄을 화면이 쓰는 프로그램 모양으로 바꾼다.
import type { RowDataPacket } from "mysql2/promise";
import type { Icon } from "../../src/types.ts";
import { toEnvTags } from "./env-match.ts";
import { GRADES } from "./fields.ts";

const MIDDLE = "중1~중3", HIGH = "고1~고3", ALL = "중1~고3";

const ICONS: Record<string, Icon> = {
  "기술": "rocket", "디자인": "palette", "과학": "flask", "음악": "note", "글과 말": "palette", "사람과 마음": "plane", "자연": "planet", "운동": "plane", "경제": "plane",
};

/** 커리어넷 자료를 받기 전에만 쓰는, 이어지는 예시 진로 */
const SAMPLE_CAREERS: Record<string, string[]> = {
  P001: ["event"], P002: ["editor", "media"], P003: ["sw-dev", "data", "computer"], P006: ["sw-dev", "app-planner", "computer"], P007: ["app-planner", "sw-dev", "computer"],
  P008: ["marine", "marine-bio"], P009: ["business"], P012: ["data", "computer", "statistics"], P018: ["editor", "media"], P020: ["event"],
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
  const field: string = r.field ?? "여러 분야", icon = ICONS[field] ?? "planet";
  const range = r.grade_from ? `${r.grade_from}~${r.grade_to}` : ALL;
  const online = /^온라인( 접수)?$/.test(r.location_or_online);
  // 원본에 '무료'처럼 동의 여부로 읽을 수 없는 값이 있다.
  const consent = /필요|안내|동의/.test(r.guardian_consent) ? r.guardian_consent : "확인 필요";
  // 진짜 진로 표가 있으면 팀 연결표(program_careers)를 쓴다.
  const careers: string[] = r.has_careers ? (r.career_ids ?? "").split(",").filter(Boolean) : SAMPLE_CAREERS[r.id] ?? [];
  return {
    id: r.id as string, name: r.name, org: r.organizer, category: r.category as string, field, icon,
    interests: r.interest_areas.split(/,\s*/) as string[],
    country: r.country as string, online, place: r.location_or_online,
    target: targetLabel(range), grades: gradeList(range),
    cost: r.cost, costWon: costWon(r.cost),
    applyFrom: r.application_start ?? "", applyTo: r.application_deadline as string,
    eligibility: r.eligibility, language: r.language, activity: r.program_period,
    intro: r.summary, todo: [`참가 방식: ${r.participation_type}`, `혜택: ${r.benefits}`, `보호자 동의: ${consent}`],
    reason: "", careers, env: toEnvTags((r.env_tags ?? "").split(",")), url: r.official_url, checkedAt: r.last_verified,
  };
}
export type Program = ReturnType<typeof toProgram>;
