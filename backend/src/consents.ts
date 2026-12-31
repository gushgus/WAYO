// 가입할 때 받는 필수 동의. 문서 내용이 바뀌면 그 문서의 version 만 올린다. 예전 판에 동의한 회원에게 다시 묻는다.
export type Consent = { type: "age_14" | "terms" | "privacy"; version: string };

export const CONSENTS: Consent[] = [
  { type: "age_14", version: "2026-12-v1" },
  { type: "terms", version: "2026-12-v1" },
  // v2: 활동 기록(본 항목, 신청 페이지 클릭)을 모은다고 알림
  { type: "privacy", version: "2026-12-v2" },
];

/** 지금 판이나 그 뒤 판에 동의한 기록이 없는 것 */
export const missingConsents = (agreed: { type: string; version: string }[]) =>
  CONSENTS.filter(c => !agreed.some(a => a.type === c.type && a.version.localeCompare(c.version, "en", { numeric: true }) >= 0));
