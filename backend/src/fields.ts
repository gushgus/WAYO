// 기본 정보에서 고르는 관심 분야. 화면의 src/types.ts 와 같은 목록이다. 이름이 곧 id 다.
export const FIELDS = ["기술", "디자인", "과학", "음악", "글과 말", "사람과 마음", "자연", "운동", "경제", "아직 모르겠어요"];
export const GRADES = ["중1", "중2", "중3", "고1", "고2", "고3"];
/** 프로그램에 붙이는 분야 */
export const PROGRAM_FIELDS = [...FIELDS.slice(0, -1), "여러 분야"];
