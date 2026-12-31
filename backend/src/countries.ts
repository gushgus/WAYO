// 나라별 교육 표(country_education_comparison) 한 줄을 나라 비교 화면의 모양으로 바꾼다.
import type { RowDataPacket } from "mysql2/promise";
import type { Country } from "../../src/types.ts";

const TAGS = ["혼자", "함께", "개념", "실습", "안내", "자율", "다양하게", "깊게"];

export function toCountry(r: RowDataPacket): Country {
  return {
    code: r.country_code.toLowerCase(), name: r.country_name, summary: r.teaching_style,
    // 화면은 "개념"을 "이론"으로 적는다.
    tags: TAGS.filter(t => r.learning_preferences.includes(t)).map(t => (t === "개념" ? "이론" : t)),
    info: {
      "교육 방식": r.teaching_style, "학습 환경": r.learning_environment, "대표 분야": r.representative_fields, "언어": r.instruction_language,
      "1년 학비": r.annual_tuition, "생활비": r.living_cost, "지원 조건": r.admission_requirements, "기간": r.bachelor_duration,
      "학기 시작": r.academic_start, "비자": r.visa_requirements, "장학금": r.scholarships, "국내 학력 인정": r.degree_recognition_in_korea,
    },
  };
}
