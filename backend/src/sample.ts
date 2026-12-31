// 커리어넷 자료를 받기 전에만 쓰는 직업·전공 예시(지어낸 자료).
import { readFileSync } from "node:fs";
import type { Career } from "../../src/types.ts";

export const sample = JSON.parse(readFileSync(new URL("../data/sample-catalog.json", import.meta.url), "utf8")) as { careers: Career[] };
