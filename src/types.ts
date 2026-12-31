export type Area = "interest" | "strength" | "value" | "env" | "explore";
export type Icon = "rocket" | "planet" | "flask" | "palette" | "note" | "plane";

export type Trait = {
  id: string;
  area: "interest" | "strength";
  label: string;
  reason: string;
};
export type Kind = "scale" | "triple" | "single" | "ab";
/** 화면에 보내는 문항. 어느 영역을 재는지는 담지 않는다. */
export type Question = {
  id: string;
  chapter: Area;
  kind: Kind;
  text: string;
  options: { value: string; text: string }[];
};

export type Career = {
  id: string;
  kind: "job" | "major";
  name: string;
  field: string;
  icon: Icon;
  summary: string;
  /** [특성, 가중치 1~3, 낮은 점수 쪽이 맞으면 true] */
  traits: [string, number, boolean?][];
  list: string[];
  env?: [string, string][];
  future?: string;
  methods?: string;
  related: string[];
  similar: string[];
};

export type Course = {
  id: string;
  majorId: string;
  name: string;
  school: string;
  country: string;
  icon: Icon;
  years: string;
  style: string;
  tags: string[];
  together: number;
  practice: number;
  language: string;
  tuition: string;
  tuitionWon: number | null;
  living: string;
  requirement: string;
  period: string;
  dorm: string;
  learn: string[];
  checkedAt: string;
};

export type Program = {
  id: string;
  name: string;
  org: string;
  category: string;
  field: string;
  icon: Icon;
  country: string;
  online: boolean;
  target: string;
  grades: string[];
  cost: string;
  costWon: number | null;
  applyFrom: string;
  applyTo: string;
  eligibility: string;
  language: string;
  activity: string;
  intro: string;
  todo: string[];
  reason: string;
  careers: string[];
  checkedAt: string;
  /** 실제 공고에만 있다. 예시 프로그램에는 없다. */
  url?: string;
  place?: string;
  /** 학습 환경 태그. 모르는 기준은 null */
  env?: (string | null)[];
  /** 최근 테스트의 학습 환경 결과와 맞는 정도. 비교할 결과가 없으면 null */
  match?: { score: number; same: string[] } | null;
};

export type Score = { id: string; label: string; sum: number; score: number };
export type Ranked = { all: Score[]; top: string[]; note: string };
export type Result = {
  headline: string;
  summary: string;
  interest: Ranked;
  strength: Ranked;
  overlap: { name: string; label: string; text: string }[];
  fields: string[];
  values: { id: string; label: string; text: string; question: string }[];
  expectation: string;
  env: {
    left: string;
    right: string;
    score: number;
    label: string;
    text: string;
    place: string;
  }[];
  together: number;
  practice: number;
  explore: {
    curiosity: number;
    action: number;
    state: string;
    text: string;
    next: string;
  };
  retake: boolean;
  keywords: { area: Area; label: string }[];
  answers: Record<Area, { q: string; a: string }[]>;
  recommendations: { id: string; reasons: string[] }[];
  surprise: { id: string; reasons: string[] }[];
};

export type Profile = {
  id: number;
  name: string;
  grade: string;
  fields: string[];
  worry: string;
};
export type TestRow = { id: number; completed_at: string; result: Result };
export type Saved = {
  careers: string[];
  courses: string[];
  programs: string[];
};
export type Catalog = {
  careers: Career[];
  courses: Course[];
  programs: Program[];
  today: string;
};

export const AREAS: { id: Area; label: string; desc: string }[] = [
  { id: "interest", label: "흥미", desc: "어떤 분야와 활동에 관심이 있는지" },
  { id: "strength", label: "강점", desc: "무엇을 잘하거나 쉽게 익히는지" },
  { id: "value", label: "가치관", desc: "일에서 무엇을 중요하게 생각하는지" },
  { id: "env", label: "학습 환경", desc: "혼자 또는 함께, 이론 또는 실습" },
  {
    id: "explore",
    label: "탐색 성향",
    desc: "새로운 분야를 만나는 걸 즐기는지",
  },
];
export const GRADES = ["중1", "중2", "중3", "고1", "고2", "고3"];
export const FIELDS = [
  "기술",
  "디자인",
  "과학",
  "음악",
  "글과 말",
  "사람과 마음",
  "자연",
  "운동",
  "경제",
  "아직 모르겠어요",
];
export const WORRIES = [
  "내가 뭘 잘하는지 모르겠어요",
  "관심은 있는데 어떤 직업인지 몰라요",
  "주변의 기대와 내 생각이 달라요",
  "경험해 볼 기회가 부족해요",
];
