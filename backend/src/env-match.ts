// 테스트의 학습 환경 결과와 프로그램 태그를 비교한다.
import type { Result } from "../../src/types.ts";

/** 테스트의 ENV_AXES 와 같은 순서. 값이 null 이면 공고만으로 알 수 없는 것. */
export type EnvTags = [social: string | null, study: string | null, guidance: string | null, focus: string | null];

const AXES = [["혼자", "함께"], ["개념", "실습"], ["안내", "자율"], ["다양하게", "깊게"]];
/** 태그 목록(program_env_tags)을 기준별 값으로 바꾼다. 두 태그가 모두 있으면 "둘 다". */
export function toEnvTags(tags: string[]) {
  return AXES.map(axis => {
    const found = axis.filter(t => tags.includes(t));
    return found.length === 2 ? "둘 다" : found[0] ?? null;
  }) as EnvTags;
}

/**
 * 방향이 뚜렷한 기준(결과가 "둘 다"가 아닌 것)만 쓴다. 같은 쪽이면 뚜렷한 만큼 더하고 반대쪽이면 뺀다.
 * 태그가 "둘 다"이거나 모르는 값이면 0. 비교할 기준이 하나도 없으면 null.
 */
export function envMatch(env: Result["env"] | undefined, tags: EnvTags) {
  const clear = (env ?? []).map((axis, i) => ({ axis, tag: tags[i] })).filter(x => x.axis.label !== "둘 다");
  if (!clear.length) return null;
  let score = 0;
  const same: string[] = [];
  for (const { axis, tag } of clear) {
    if (tag === axis.label) { score += Math.abs(axis.score); same.push(tag); }
    else if (tag === axis.left || tag === axis.right) score -= Math.abs(axis.score);
  }
  return { score, same };
}
