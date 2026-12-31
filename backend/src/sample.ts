// 직업·전공·교육 과정은 확정 자료가 오기 전까지 화면에서 쓰던 예시(지어낸 자료)를 그대로 쓴다.
import { readFileSync } from "node:fs";
import type { Career, Course } from "../../src/types.ts";

export const sample = JSON.parse(readFileSync(new URL("../data/sample-catalog.json", import.meta.url), "utf8")) as { careers: Career[]; courses: Course[] };
