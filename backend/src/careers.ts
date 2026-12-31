// 커리어넷 직업·전공 표(careers) 한 줄을 화면이 쓰는 진로 모양으로 바꾼다. DB 는 모른다.
import type { RowDataPacket } from "mysql2/promise";
import type { Career, Icon } from "../../src/types.ts";

/** 추천 순서를 정할 때만 쓰고 화면에는 보내지 않는 값 */
export type RankedCareer = Career & {
  /** 이어지는 WAYO 관심 분야(기본 정보에서 고르는 것) */
  interests?: string[];
  /** 커리어넷 적성 직업군. 같은 군은 특성이 똑같다. */
  group?: string;
  hasProgram?: boolean;
  popularity?: number;
};

/** 커리어넷 분야 → [WAYO 관심 분야, 그림]. 팀 검토가 필요한 초안이다. */
const FIELDS: Record<string, [interests: string[], icon: Icon]> = {
  "AI/로봇": [["기술"], "rocket"], "IT/SW": [["기술"], "rocket"], "게임": [["기술", "디자인"], "rocket"], "공학": [["기술"], "rocket"],
  "우주/항공": [["기술", "과학"], "planet"], "의료/바이오": [["과학"], "flask"], "환경/생태": [["자연"], "planet"], "동물": [["자연"], "planet"],
  "교육": [["사람과 마음"], "plane"], "사회복지": [["사람과 마음"], "plane"], "법/수사": [["사람과 마음"], "plane"], "여행": [["사람과 마음"], "plane"],
  "금융": [["경제"], "plane"], "스포츠": [["운동"], "plane"], "음악": [["음악"], "note"],
  "디자인": [["디자인"], "palette"], "미용/패션": [["디자인"], "palette"], "음식": [[], "palette"],
  "방송": [["글과 말"], "palette"], "영화/드라마": [["글과 말", "디자인"], "palette"],
  "공학계열": [["기술"], "rocket"], "자연계열": [["과학", "자연"], "planet"], "의약계열": [["과학"], "flask"],
  "인문계열": [["글과 말"], "plane"], "사회계열": [["경제", "사람과 마음"], "plane"], "교육계열": [["사람과 마음"], "plane"], "예체능계열": [[], "palette"],
};
const TRAIT_IDS: Record<string, string> = {
  "만들기": "make", "탐구하기": "inquire", "표현하기": "express", "돕기": "help", "이끌기": "lead", "정리하기": "organize",
  "다루는 힘": "s_make", "분석하는 힘": "s_analyze", "표현하는 힘": "s_express", "공감하는 힘": "s_empathy", "이끄는 힘": "s_lead", "챙기는 힘": "s_care",
};

export const clean = (v: unknown) => String(v ?? "").replace(/<\/?(?:br|p|div|li|ul|ol|tr|td)\b[^>]*>/gi, " ").replace(/<\/?[a-z][^>]*>/gi, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
/** 커리어넷은 하나뿐이면 배열이 아니고, 없으면 "" 나 [null] 을 준다. */
const list = (v: any): any[] => (Array.isArray(v) ? v : [v]).filter(x => x != null && x !== "");
const texts = (v: any, key: string) => [...new Set(list(v).map(x => clean(x[key]).replace(/^[-·]\s*/, "")).filter(Boolean))];

/** 목록에는 첫 문장만 보낸다. */
function short(text: string) {
  const first = clean(text).split(/(?<=[.?!])\s/)[0];
  return first.length > 70 ? `${first.slice(0, 68).trimEnd()}…` : first;
}

export function toCareer(r: RowDataPacket): RankedCareer {
  const field = r.field ?? "그 밖의 분야";
  const themes: string[] = r.themes ?? [];
  return {
    id: String(r.id), kind: r.type, name: r.name + (r.school === "고등학교" ? " (고등학교)" : ""), field,
    icon: FIELDS[field]?.[1] ?? "plane", summary: short(r.summary),
    traits: list(r.traits).filter(t => TRAIT_IDS[t.trait]).map(t => [TRAIT_IDS[t.trait], t.weight]),
    list: [], related: [], similar: [],
    interests: [...new Set([...themes, field].flatMap(t => FIELDS[t]?.[0] ?? []))],
    group: r.aptitude ?? undefined, hasProgram: Boolean(r.has_program), popularity: Number(r.popularity),
  };
}

/** 상세 화면에만 필요한 내용. detail 은 커리어넷 응답 그대로다. */
export function toDetail(r: RowDataPacket): Partial<Career> {
  const v = r.detail.view ?? {};
  const rows = (pairs: [string, string[]][]) => pairs.filter(([, x]) => x.length).map(([k, x]) => [k, x.join(", ")] as [string, string]);
  const summary = clean(r.summary);
  if (r.type === "job") {
    const top = (key: string, name: string) => texts(list(v.performList?.[key]).slice(0, 4), name);
    return {
      summary, list: texts(v.workList, "work").filter(x => x !== summary),
      env: rows([["두드러진 환경", top("environment", "environment")], ["필요한 능력", top("perform", "perform")], ["필요한 지식", top("knowledge", "knowledge")], ["관련 자격증", texts(v.certiList, "certi").slice(0, 5)]]),
      future: texts(v.forecastList, "forecast").join(" ") || undefined,
      source: `커리어넷, ${v.baseInfo?.edit_dt ? `${v.baseInfo.edit_dt} 수정` : `${r.checked_at} 확인`}`,
    };
  }
  const subjects = list(v.main_subject).map(s => [clean(s.SBJECT_NM), clean(s.SBJECT_SUMRY)].filter(Boolean).join(": ")).filter(Boolean);
  return {
    summary, list: subjects.length ? subjects : texts([v], "purpose"),
    env: rows([
      ["고등학교 과목", [...new Set(list(v.relate_subject_2022).filter(s => /선택/.test(s.subject_name)).flatMap(s => clean(s.subject_description).split(/,\s*/)).map(x => x.replace(/\s등$/, "")).filter(Boolean))]],
      ["나아가는 곳", texts(v.enter_field, "gradeuate").slice(0, 4)],
      ["관련 자격증", clean(v.qualifications).split(/,\s*/).filter(Boolean).slice(0, 5)],
    ]),
    source: `커리어넷, ${r.checked_at} 확인`,
  };
}
