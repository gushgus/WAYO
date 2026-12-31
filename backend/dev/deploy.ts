// 서버에서 켤 때 쓴다: 표를 준비한 뒤 API 와 빌드한 화면을 함께 켠다. 값은 서버의 환경 변수에서 읽는다.
import mysql from "mysql2/promise";
import { readConfig } from "../src/config.ts";
import { prepareTables } from "./tables.ts";

const { db: conn } = readConfig();
const db = mysql.createPool({ ...conn, charset: "utf8mb4", multipleStatements: true, connectionLimit: 1 });
try {
  // 커리어넷 자료는 비어 있을 때만 받는다. 처음 켤 때 몇 분 걸린다.
  if (await prepareTables(db, conn, async () => process.env.CAREERNET_API_KEY ?? "")) {
    console.error("커리어넷 자료를 받지 못해 예시 직업·전공으로 켭니다. 다시 켜면 이어서 받아요.");
  }
} finally {
  await db.end();
}
await import("../src/server.ts");
