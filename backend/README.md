# WAYO 백엔드

Express, TypeScript, MySQL 8.0 이상, Node.js 22.18 이상(권장 24). 구글 가입·로그인, 기본 정보, 진로·프로그램 목록, 저장, 탈퇴가 있다. 테스트와 추천은 아직 없다.

## 실행

1. `npm install`
2. `npm run setup`: 구글 클라이언트 ID 와 MySQL root 비밀번호를 물어보고, `wayo` 데이터베이스와 전용 계정, 임시 표, `.env` 를 만든다. root 비밀번호는 저장하지 않는다.
3. `npm run dev`

직접 하려면 `.env.example` 을 `.env` 로 복사해 채우고 `dev/tables.temp.sql` 을 실행한다.

`GOOGLE_CLIENT_ID` 는 구글 클라우드 콘솔에서 OAuth 클라이언트 ID(웹 애플리케이션)로 만들고, "승인된 자바스크립트 원본"에 화면 주소(예: `http://localhost`, `http://localhost:5173`)를 넣는다.

테스트: `npm test`. 임시 데이터베이스를 만들었다가 지우므로 `.env` 의 DB 계정에 CREATE/DROP 권한이 필요하다.

## API (앞에 `/api/v1`)

| API | 하는 일 |
| --- | --- |
| `GET /config` | 화면이 쓸 구글 클라이언트 ID |
| `POST /auth/google` | `{ credential, agreed }`. 처음이면 가입, 아니면 로그인. `{ token, isNew, needsProfile }` 와 연장용 쿠키를 준다. 새 계정인데 동의가 없으면 409 `CONSENT_REQUIRED` |
| `POST /auth/refresh` | 쿠키로 새 `token` 을 받는다. 쿠키도 새것으로 바뀐다 |
| `POST /auth/logout` | 연장용 쿠키를 지운다. 받은 `token` 은 최대 1시간 뒤 끝난다 |
| `GET /me` | 계정, 기본 정보(`profile`), 저장 목록. `tests` 와 `inProgress` 는 테스트를 만들기 전이라 비어 있다 |
| `PUT /me/profile` | `{ grade, fields, worry }` 저장 |
| `DELETE /me` | 탈퇴. 회원의 모든 기록을 지운다 |
| `GET /catalog` | 직업·전공·교육 과정(지어낸 예시, `data/sample-catalog.json`), 프로그램(`youth_opportunities` 표의 공고), 한국 날짜 |
| `PUT`, `DELETE /me/saved/:type/:id` | 저장과 취소. `type` 은 `careers`, `courses`, `programs` |

`/config` 와 `/auth` 말고는 모두 `Authorization: Bearer <token>` 이 필요하다. 프로그램의 `applyFrom` 이 `""` 이면 시작일을 모르는 공고, `costWon` 이 `null` 이면 외화이거나 확인이 필요한 비용이다. 분야·학년·이어지는 진로는 공고 표에 없어 `src/programs.ts` 에 손으로 정해 두었다.

`token` 은 1시간, 쿠키는 30일. 오류는 `{ code, message }` 이고, 지금 화면이 읽는 `error` 도 같은 문장으로 함께 보낸다.

## 화면 담당과 맞출 것

- `token` 이 1시간이면 끝나므로 401 을 받으면 `/auth/refresh` 를 한 번 부르고 다시 요청해야 한다. 여러 요청이 동시에 401 이어도 연장은 한 번만 부른다.
- 화면과 API 는 같은 주소에서 열려야 쿠키가 간다(개발 때는 Vite 프록시).
- 테스트(`/tests/current`, `/test-sessions`)는 아직 없어 "나 알아보기" 를 시작하면 오류가 난다.

## 팀 schema.sql 이 오면

`src/auth-repository.ts` 와 `src/member-repository.ts` 의 SQL 을 실제 이름에 맞추고 `dev/tables.temp.sql` 을 지운다. 필요한 것은 구글 고유 번호(유일), 이메일, 이름, 역할, 동의 기록, 연장 토큰 해시와 만료 시각, 기본 정보가 있는지 여부다.
