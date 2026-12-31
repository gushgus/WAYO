// 표를 만들고 팀 SQL 을 넣는다. 내 컴퓨터의 setup.ts 와 서버의 deploy.ts 가 함께 쓴다. 다시 실행해도 회원 자료는 지우지 않는다.
// 임시 표를 쓰므로 db 는 연결이 하나(connectionLimit 1)이고 multipleStatements 여야 한다.
import { readFileSync } from "node:fs";
import type { Pool, RowDataPacket } from "mysql2/promise";
import { countCareers, importCareers, moveFromSamples } from "./careers.ts";

const file = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

/** 커리어넷 자료를 받다가 실패했으면 true */
export async function prepareTables(db: Pool, conn: Parameters<typeof importCareers>[1], careerKey: () => Promise<string>) {
  let careersFailed = false;
  await db.query(file("tables.temp.sql"));
  // 처음 버전으로 설치한 컴퓨터에는 고민 칸이 없다.
  const [worry] = await db.query<RowDataPacket[]>("SHOW COLUMNS FROM user_profiles LIKE 'worry'");
  if (!worry.length) await db.query("ALTER TABLE user_profiles ADD COLUMN worry VARCHAR(60) NOT NULL DEFAULT ''");
  // 잠깐 쓰던 옛 태그 표. 회원 자료가 아니라 아래에서 새 구조로 다시 채운다.
  const [oldTags] = await db.query<RowDataPacket[]>("SHOW TABLES LIKE 'program_env_tags'");
  if (oldTags.length && (await db.query<RowDataPacket[]>("SHOW COLUMNS FROM program_env_tags LIKE 'social'"))[0].length) await db.query("DROP TABLE program_env_tags");
  for (const table of ["youth_opportunities", "country_education_comparison"]) {
    const [found] = await db.query<RowDataPacket[]>("SHOW TABLES LIKE ?", [table]);
    if (!found.length) await db.query(file(`../../db/mysql/${table}_mysql.sql`));
  }
  await db.query(file("../../scripts/careernet/schema.mysql.sql"));
  if (!await countCareers(db)) {
    const key = await careerKey();
    // 자료를 못 받아도 나머지 설치는 끝낸다. 화면에는 예시 직업·전공이 나온다.
    if (key) try {
      console.log("커리어넷에서 직업과 전공을 받아요. 2~5분 걸려요.");
      importCareers(key, conn);
    } catch {
      careersFailed = true;
    }
  }
  await db.query(file("../../db/mysql/program_details_mysql.sql"));
  const LINKS = ["program_careers", "program_env_tags", "program_traits"];
  const EDITED = "program_id IN (SELECT program_id FROM program_details WHERE edited_at IS NOT NULL)";
  // 아래 팀 SQL 은 빠진 연결을 다시 채운다. 관리자가 고친 프로그램은 고친 그대로 두려고 따로 두었다가 되돌린다.
  const [editedRows] = await db.query<RowDataPacket[]>("SELECT program_id FROM program_details WHERE edited_at IS NOT NULL LIMIT 1");
  if (editedRows.length) for (const t of LINKS) await db.query(`CREATE TEMPORARY TABLE keep_${t} AS SELECT * FROM ${t} WHERE ${EDITED}`);
  await db.query(file("../../scripts/careernet/program_links.sql"));
  if (await countCareers(db)) await moveFromSamples(db);
  await db.query(file("../../db/mysql/program_env_tags_mysql.sql"));
  if (editedRows.length) for (const t of LINKS) await db.query(`DELETE FROM ${t} WHERE ${EDITED}; INSERT INTO ${t} SELECT * FROM keep_${t}`);
  return careersFailed;
}
