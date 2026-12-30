# WAYO 백엔드

Express, TypeScript, MySQL 8.0 이상, Node.js 22.18 이상(권장 24). 지금은 구글 가입·로그인만 있다.

## 실행

1. MySQL 에 데이터베이스를 만들고 표를 넣는다. 팀 `schema.sql` 이 올라오기 전에는 임시 파일을 쓴다.
   `mysql -u root -p -e "CREATE DATABASE wayo"` → MySQL 에서 `USE wayo; SOURCE dev/auth-tables.temp.sql;`
2. `.env.example` 을 `.env` 로 복사해 값을 채운다.
3. `npm install` → `npm run dev`

`GOOGLE_CLIENT_ID` 는 구글 클라우드 콘솔에서 OAuth 클라이언트 ID(웹 애플리케이션)로 만들고, "승인된 자바스크립트 원본"에 화면 주소(예: `http://localhost`, `http://localhost:5173`)를 넣는다.

테스트: `npm test`. 임시 데이터베이스를 만들었다가 지우므로 `.env` 의 DB 계정에 CREATE/DROP 권한이 필요하다.

## API (앞에 `/api/v1`)

| API | 하는 일 |
| --- | --- |
| `GET /config` | 화면이 쓸 구글 클라이언트 ID |
| `POST /auth/google` | `{ credential, agreed }`. 처음이면 가입, 아니면 로그인. `{ token, isNew, needsProfile }` 와 연장용 쿠키를 준다. 새 계정인데 동의가 없으면 409 `CONSENT_REQUIRED` |
| `POST /auth/refresh` | 쿠키로 새 `token` 을 받는다. 쿠키도 새것으로 바뀐다 |
| `POST /auth/logout` | 연장용 쿠키를 지운다. 받은 `token` 은 최대 1시간 뒤 끝난다 |
| `GET /me` | 내 계정. `Authorization: Bearer <token>` |

`token` 은 1시간, 쿠키는 30일. 오류는 `{ code, message }` 이고, 지금 화면이 읽는 `error` 도 같은 문장으로 함께 보낸다.

## 화면 담당과 맞출 것

- `token` 이 1시간이면 끝나므로 401 을 받으면 `/auth/refresh` 를 한 번 부르고 다시 요청해야 한다. 여러 요청이 동시에 401 이어도 연장은 한 번만 부른다.
- 화면과 API 는 같은 주소에서 열려야 쿠키가 간다(개발 때는 Vite 프록시).
- 지금 화면은 로그인 뒤 `/catalog` 와, 프로필·저장·테스트 결과가 든 `/me` 를 부른다. 이 백엔드에는 아직 없다.

## 팀 schema.sql 이 오면

`src/auth-repository.ts` 의 SQL 을 실제 이름에 맞추고 `dev/auth-tables.temp.sql` 을 지운다. 필요한 것은 구글 고유 번호(유일), 이메일, 이름, 역할, 동의 기록, 연장 토큰 해시와 만료 시각, 기본 정보가 있는지 여부다.
