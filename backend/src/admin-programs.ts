// 관리자가 보낸 프로그램 값을 확인하고 표의 칸에 맞춘다. DB 는 모른다.
import { HttpError } from "./errors.ts";
import { GRADES, PROGRAM_FIELDS } from "./fields.ts";

const INTERESTS = ["만들기", "탐구하기", "표현하기", "돕기", "이끌기", "정리하기"];
const ENV_TAGS = ["혼자", "함께", "개념", "실습", "안내", "자율", "다양하게", "깊게"];

/** 글로 받는 값: [공고 표의 칸, 최대 글자 수, 화면 이름] */
export const TEXTS = {
  name: ["name", 255, "이름"], category: ["category", 30, "종류"], summary: ["summary", 500, "한 줄 소개"], country: ["country", 100, "국가"],
  organizer: ["organizer", 255, "주최 기관"], eligibility: ["eligibility", 5000, "지원 자격"], participation: ["participation_type", 255, "참가 방식"],
  place: ["location_or_online", 255, "장소"], language: ["language", 255, "사용 언어"], cost: ["cost", 255, "비용"], benefits: ["benefits", 5000, "혜택"],
  period: ["program_period", 255, "활동 기간"], guardianConsent: ["guardian_consent", 255, "보호자 동의"], url: ["official_url", 2048, "공식 링크"],
} as const satisfies Record<string, readonly [string, number, string]>;
type TextKey = keyof typeof TEXTS;

export type ProgramInput = Record<TextKey, string> & {
  /** 모르면 null */
  applyFrom: string | null; applyTo: string;
  field: string; gradeFrom: string; gradeTo: string;
  interests: string[]; careers: string[]; envTags: string[];
};

const fail = (field: string, message: string) => new HttpError(400, "INVALID_PROGRAM", message, { field });
const isDate = (v: unknown): v is string => typeof v === "string" && /^20\d\d-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

/** old 가 있으면 수정이라 보낸 값만 바꾼다. */
export function readProgram(body: unknown, careerIds: Set<string>, old?: ProgramInput): ProgramInput {
  const input = { ...(old ?? { applyFrom: null, careers: [], envTags: [] }), ...(body && typeof body === "object" ? body : {}) } as Record<string, unknown>;
  const p = {} as ProgramInput;
  for (const [key, [, max, label]] of Object.entries(TEXTS) as [TextKey, readonly [string, number, string]][]) {
    const v = input[key];
    if (typeof v !== "string" || !v.trim()) throw fail(key, `${label} 칸을 채워 주세요. 모르면 ‘확인 필요’라고 적어 주세요`);
    if (v.trim().length > max) throw fail(key, `${label} 칸은 ${max}자까지 쓸 수 있어요`);
    p[key] = v.trim();
  }
  if (!/^https?:\/\/[^\s/]+\.[^\s]+$/.test(p.url)) throw fail("url", "공식 링크는 https:// 로 시작하는 주소여야 해요");

  if (input.applyFrom !== null && input.applyFrom !== "" && !isDate(input.applyFrom)) throw fail("applyFrom", "신청 시작일을 다시 골라 주세요");
  if (!isDate(input.applyTo)) throw fail("applyTo", "신청 마감일을 골라 주세요");
  p.applyFrom = (input.applyFrom as string) || null;
  p.applyTo = input.applyTo;
  if (p.applyFrom && p.applyFrom > p.applyTo) throw fail("applyTo", "신청 마감일이 시작일보다 빨라요");

  const pick = (key: "field" | "gradeFrom" | "gradeTo", values: string[], message: string) => {
    if (!values.includes(input[key] as string)) throw fail(key, message);
    p[key] = input[key] as string;
  };
  pick("field", PROGRAM_FIELDS, "분야를 골라 주세요");
  pick("gradeFrom", GRADES, "대상 학년을 골라 주세요");
  pick("gradeTo", GRADES, "대상 학년을 골라 주세요");
  if (GRADES.indexOf(p.gradeFrom) > GRADES.indexOf(p.gradeTo)) throw fail("gradeTo", "대상 학년의 순서를 확인해 주세요");

  const picks = (key: "interests" | "careers" | "envTags", ok: (v: string) => boolean, message: string) => {
    const v = input[key];
    if (!Array.isArray(v) || v.length > 100 || v.some(x => typeof x !== "string" || !ok(x))) throw fail(key, message);
    p[key] = [...new Set<string>(v)];
  };
  picks("interests", v => INTERESTS.includes(v), "활동 종류를 다시 골라 주세요");
  if (!p.interests.length) throw fail("interests", "활동 종류를 하나 이상 골라 주세요");
  picks("envTags", v => ENV_TAGS.includes(v), "학습 환경을 다시 골라 주세요");
  // 이미 이어져 있던 진로는 그대로 둘 수 있다.
  picks("careers", v => (/^\d+$/.test(v) && careerIds.has(v)) || Boolean(old?.careers.includes(v)), "이어지는 진로를 다시 골라 주세요");
  return p;
}
