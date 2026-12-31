# WAYO 백엔드

Express, TypeScript, MySQL 8.0 이상, Node.js 22.18 이상(권장 24). 구글 가입·로그인, 기본 정보, 진로·프로그램 목록, 저장, 자기이해 테스트와 추천, 활동 기록, 탈퇴가 있다.

## 실행

1. `npm install`
2. `npm run setup`: 구글 클라이언트 ID, MySQL root 비밀번호, 커리어넷 인증키(처음 한 번, 없으면 Enter)를 물어보고, `wayo` 데이터베이스와 전용 계정, 임시 표, `.env` 를 만든다. root 비밀번호와 인증키는 저장하지 않는다. 직업·전공을 받는 데 2~5분 걸린다.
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
| `PUT /me/consents` | `{ agreed: ["privacy"] }`. 바뀐 안내에 다시 동의 |
| `GET /me` | 계정, 기본 정보(`profile`), 저장 목록, 끝낸 테스트 결과(`tests`), 하던 테스트가 있는지(`inProgress`), 최근에 본 것 5개(`recent`) |
| `PUT /me/profile` | `{ grade, fields, worry }` 저장 |
| `DELETE /me` | 탈퇴. 회원의 모든 기록을 지운다 |
| `GET /catalog` | 직업·전공(커리어넷 `careers` 표. 비어 있으면 지어낸 예시 `data/sample-catalog.json`), 나라별 교육(`country_education_comparison` 표), 프로그램(`youth_opportunities` 표의 공고), 한국 날짜 |
| `GET /careers/:id` | 직업·전공 하나의 자세한 내용(하는 일, 환경, 전망, 관련·비슷한 진로, 출처) |
| `PUT`, `DELETE /me/saved/:type/:id` | 저장과 취소. `type` 은 `careers`, `programs` |
| `POST /me/activities` | `{ action, type, id }`. `action` 은 `view`(상세 보기), `apply_click`(신청 페이지 열기). 저장·취소, 테스트 시작·완료는 서버가 직접 남긴다 |
| `GET /tests/current` | 문항 수와 걸리는 시간 |
| `POST /test-sessions` | 하던 테스트를 이어서 주거나 새로 시작한다. 문항과 지금까지의 답이 온다 |
| `PUT /test-sessions/:id/answers/:qid` | `{ answer }` 하나 저장. 끝난 테스트면 409 |
| `POST /test-sessions/:id/complete` | 채점하고 결과를 보관한다. 다시 불러도 처음 결과가 그대로다 |

문항과 채점(`src/self-test/questions.ts`, `score.ts`)은 `worker/` 의 것을 옮겨 왔다. `worker/` 를 없애기 전에 고치면 두 곳을 함께 고친다.

`npm run setup` 은 팀 SQL 을 모두 넣는다: `db/mysql/`(공고, 나라 비교, 태그와 이유), `scripts/careernet/`(진로 표와 연결표). 진로 표가 비어 있으면 커리어넷 자료를 받고, 예시 진로로 남긴 저장·활동 기록·추천을 실제 진로로 옮긴다. 나중에 내용만 새로 받을 때는 WAYO 폴더에서 `npm run careernet` 을 쓴다.

추천 순서(`src/self-test/score.ts`): 점수, 고른 관심 분야, 이어지는 프로그램이 있는지, 커리어넷 조회 수. 커리어넷 특성은 직업군 단위라 같은 점수가 많아 한 직업군은 두 개까지만 고른다. 커리어넷 분야와 WAYO 관심 분야의 짝(`src/careers.ts` 의 `FIELDS`)은 초안이라 팀 검토가 필요하다.

학습 환경 태그(`program_env_tags`)는 공고에 적힌 값이 아니라 공고를 읽고 정한 초안이다. `/catalog` 의 `match` 는 최근 테스트의 학습 환경 결과와 태그를 비교한 값이다. 결과가 뚜렷한 기준만 써서 같은 쪽이면 더하고 반대쪽이면 뺀다(`src/env-match.ts`). 점수는 순서를 정하는 데만 쓰고 화면에는 숫자로 보이지 않는다.

약관이나 개인정보 안내를 바꾸면 `src/consents.ts` 에서 그 문서의 `version` 을 올리고, 화면 `src/pages/Auth.tsx` 의 문서와 `CHANGES`(바뀐 점)를 함께 고친다. 예전 판에 동의한 회원은 다시 동의할 때까지 탈퇴와 로그아웃 말고는 403 `CONSENT_REQUIRED`(`missing` 에 다시 물을 것)를 받는다. 예전 동의 기록은 지우지 않는다.

`/config` 와 `/auth` 말고는 모두 `Authorization: Bearer <token>` 이 필요하다. 프로그램의 `applyFrom` 이 `""` 이면 시작일을 모르는 공고, `costWon` 이 `null` 이면 외화이거나 확인이 필요한 비용이다. 분야·학년·이어지는 진로는 공고 표에 없어 `src/programs.ts` 에 손으로 정해 두었다.

`token` 은 1시간, 쿠키는 30일. 오류는 `{ code, message }` 이고, 지금 화면이 읽는 `error` 도 같은 문장으로 함께 보낸다.

## 화면 담당과 맞출 것

- `token` 이 끝나 401 을 받으면 화면(`src/api.ts`)이 `/auth/refresh` 를 한 번 부르고 다시 요청한다. 연장용 쿠키는 한 번만 쓸 수 있어 여러 요청과 탭이 겹쳐도 연장은 한 번만 한다.
- 화면과 API 는 같은 주소에서 열려야 쿠키가 간다(개발 때는 Vite 프록시).

## 팀 schema.sql 이 오면

`src/*repository.ts`, `src/self-test/repository.ts`, `src/activity.ts` 의 SQL 을 실제 이름에 맞추고 `dev/tables.temp.sql` 을 지운다. 필요한 것은 구글 고유 번호(유일), 이메일, 이름, 역할, 동의 기록, 연장 토큰 해시와 만료 시각, 기본 정보가 있는지 여부, 테스트와 답변, 활동 기록, 프로그램 학습 환경 태그다.
