import assert from "node:assert/strict";
import { test } from "node:test";
import { costWon } from "../src/programs.ts";

test("비용: 무료는 0, 원화는 숫자, 외화와 모르는 값은 null", () => {
  assert.deepEqual(["무료", "90,000원", "7,500달러 (지원비 100달러 별도)", "확인 필요", "안내에 없음"].map(costWon), [0, 90000, null, null, null]);
});
