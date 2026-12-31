// 가입한 회원을 관리자로 바꾼다: npm run admin -- 이메일  (되돌리기: npm run admin -- 이메일 --remove)
import mysql, { type ResultSetHeader } from "mysql2/promise";
import { readConfig } from "../src/config.ts";

const [email, option] = process.argv.slice(2);
if (!email || (option && option !== "--remove")) {
  console.error("이렇게 써 주세요: npm run admin -- 이메일");
  process.exit(1);
}
const role = option ? "user" : "admin";
const db = await mysql.createConnection({ ...readConfig().db, charset: "utf8mb4" });
const [r] = await db.execute<ResultSetHeader>("UPDATE users SET role = ? WHERE email = ?", [role, email]);
await db.end();
if (!r.affectedRows) {
  console.error("그 이메일로 가입한 회원이 없어요. WAYO 에서 구글로 먼저 로그인해 주세요.");
  process.exitCode = 1;
} else console.log(role === "admin" ? "관리자가 됐어요. 화면을 새로고침하면 마이에 관리자 버튼이 보여요." : "관리자를 해제했어요.");
