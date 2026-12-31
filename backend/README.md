# WAYO 백엔드

Express, TypeScript, MySQL 8.0 이상, Node.js 22.18 이상(권장 24). 구글 가입·로그인, 기본 정보, 진로·프로그램 목록, 저장, 자기이해 테스트와 추천, 활동 기록, 관리자의 프로그램 등록·수정, 탈퇴가 있다.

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
| `GET /careers/:id` | 직업·전공 하나의 자세한 내용(하는 일, 환경, 전망, 관련·비슷한 진로, 출처)과 최근 결과에서 추천한 이유(`reasons`) |
| `PUT`, `DELETE /me/saved/:type/:id` | 저장과 취소. `type` 은 `careers`, `programs` |
| `POST /me/activities` | `{ action, type, id }`. `action` 은 `view`(상세 보기), `apply_click`(신청 페이지 열기). 저장·취소, 테스트 시작·완료는 서버가 직접 남긴다 |
| `GET /tests/current` | 문항 수와 걸리는 시간 |
| `POST /test-sessions` | 하던 테스트를 이어서 주거나 새로 시작한다. 문항과 지금까지의 답이 온다 |
| `PUT /test-sessions/:id/answers/:qid` | `{ answer }` 하나 저장. 끝난 테스트면 409 |
| `POST /test-sessions/:id/complete` | 채점하고 결과를 보관한다. 다시 불러도 처음 결과가 그대로다 |

화면은 아직 `/catalog` 와 `/me` 로 한꺼번에 받는다. 아래는 설계 초안의 주소대로 화면별로 나눠 받는 API 다.

| API | 하는 일 |
| --- | --- |
| `GET /fields` | 로그인 없이 볼 수 있다. 관심 분야(`fields`), 프로그램 분야, 직업·전공 분야. 이름이 곧 `id` 다 |
| `GET /home` | 다음 한 단계(`next`: `start_test`, `continue_test`, `careers`), 결과 요약, 추천 3개, 최근 저장 2개 |
| `GET /test-sessions/current` | 하던 테스트의 문항과 답. 없으면 404 `NO_CURRENT_TEST` |
| `GET /test-sessions` | 지난 결과 목록(최근 20번 안에서) |
| `GET /test-sessions/:id/result` | 결과와 근거가 된 답. 남의 것은 404, 끝내지 않았으면 409 |
| `GET /me/recommendations?kind=` | 최근 결과의 추천과 의외의 가능성, 이유. `kind` 는 `job`, `major` |
| `GET /careers?kind=&fieldId=&q=&cursor=&limit=` | 직업·전공 목록. `fieldId` 는 커리어넷 분야나 관심 분야 |
| `GET /me/saved?type=` | 저장 목록. `type` 은 `career`, `program` |
| `GET /programs?q=&fieldId=&category=&country=&online=&maxCostKrw=&grade=&status=&cursor=&limit=` | 마감이 가까운 순서. `status` 는 `open`, `soon`, `closed`. 비용을 모르거나 외화면 `maxCostKrw` 에서 빠진다 |
| `GET /me/program-recommendations` | 지금 내 학년이 신청할 수 있고 추천 진로나 학습 환경과 맞는 것 5개까지와 이유 |
| `GET /programs/:id` | 상세와 `status`. 마감됐으면 비슷한 프로그램 3개까지(`similar`) |

목록은 `{ items, total, nextCursor }` 이고 `nextCursor` 를 `cursor` 로 보내면 다음 장이 온다. `null` 이면 끝이다.

### 관리자

`users.role` 이 `admin` 인 회원만 쓸 수 있고 아니면 403 `FORBIDDEN`. 먼저 WAYO 에 로그인한 뒤 `npm run admin -- 이메일` 로 바꾼다(되돌리기는 뒤에 `--remove`). 화면은 마이의 "관리자"(`/admin`).

| API | 하는 일 |
| --- | --- |
| `GET /admin/programs/:id` | 고칠 때 채워 넣을 원래 값 |
| `POST /admin/programs` | 등록. 번호(P021~)는 서버가 정한다. 받는 값은 `src/admin-programs.ts` 의 `ProgramInput` |
| `PATCH /admin/programs/:id` | 보낸 값만 고치고 확인한 날짜를 오늘로 바꾼다. `{}` 를 보내면 날짜만 바뀐다 |
| `GET /admin/stale-items?days=30` | 그보다 오래 확인하지 않은 프로그램(마감된 것은 빼고)과 나라, 직업·전공 개수 |

잘못된 값은 400 `INVALID_PROGRAM` 이고 `field` 에 그 칸 이름이 온다. 설계의 기관·교육 과정 API 는 표와 자료가 정해지지 않아 아직 없다.

문항과 채점(`src/self-test/questions.ts`, `score.ts`)은 `worker/` 의 것을 옮겨 왔다. `worker/` 를 없애기 전에 고치면 두 곳을 함께 고친다.

`npm run setup` 은 팀 SQL 을 모두 넣는다: `db/mysql/`(공고, 나라 비교, 태그와 이유), `scripts/careernet/`(진로 표와 연결표). 진로 표가 비어 있으면 커리어넷 자료를 받고, 예시 진로로 남긴 저장·활동 기록·추천을 실제 진로로 옮긴다. 나중에 내용만 새로 받을 때는 WAYO 폴더에서 `npm run careernet` 을 쓴다.

추천 순서(`src/self-test/score.ts`): 점수, 고른 관심 분야, 이어지는 프로그램이 있는지, 커리어넷 조회 수. 커리어넷 특성은 직업군 단위라 같은 점수가 많아 한 직업군은 두 개까지만 고른다. 커리어넷 분야와 WAYO 관심 분야의 짝(`src/careers.ts` 의 `FIELDS`)은 초안이라 팀 검토가 필요하다.

학습 환경 태그(`program_env_tags`)는 공고에 적힌 값이 아니라 공고를 읽고 정한 초안이다. `/catalog` 의 `match` 는 최근 테스트의 학습 환경 결과와 태그를 비교한 값이다. 결과가 뚜렷한 기준만 써서 같은 쪽이면 더하고 반대쪽이면 뺀다(`src/env-match.ts`). 점수는 순서를 정하는 데만 쓰고 화면에는 숫자로 보이지 않는다.

약관이나 개인정보 안내를 바꾸면 `src/consents.ts` 에서 그 문서의 `version` 을 올리고, 화면 `src/pages/Auth.tsx` 의 문서와 `CHANGES`(바뀐 점)를 함께 고친다. 예전 판에 동의한 회원은 다시 동의할 때까지 탈퇴와 로그아웃 말고는 403 `CONSENT_REQUIRED`(`missing` 에 다시 물을 것)를 받는다. 예전 동의 기록은 지우지 않는다.

`/config`, `/fields`, `/auth` 말고는 모두 `Authorization: Bearer <token>` 이 필요하다. 프로그램의 `applyFrom` 이 `""` 이면 시작일을 모르는 공고, `costWon` 이 `null` 이면 외화이거나 확인이 필요한 비용이다. 공고 표에 없는 분야와 학년은 `program_details` 표(`db/mysql/program_details_mysql.sql`)에 있다. 관리자가 고친 프로그램(`edited_at`)의 진로·태그는 `npm run setup` 을 다시 해도 그대로다.

`token` 은 1시간, 쿠키는 30일. 오류는 `{ code, message }` 이고, 지금 화면이 읽는 `error` 도 같은 문장으로 함께 보낸다.

## 화면 담당과 맞출 것

- `token` 이 끝나 401 을 받으면 화면(`src/api.ts`)이 `/auth/refresh` 를 한 번 부르고 다시 요청한다. 연장용 쿠키는 한 번만 쓸 수 있어 여러 요청과 탭이 겹쳐도 연장은 한 번만 한다.
- 화면과 API 는 같은 주소에서 열려야 쿠키가 간다(개발 때는 Vite 프록시).

## 팀 schema.sql 이 오면

`src/*repository.ts`, `src/self-test/repository.ts`, `src/activity.ts` 의 SQL 을 실제 이름에 맞추고 `dev/tables.temp.sql` 을 지운다. 필요한 것은 구글 고유 번호(유일), 이메일, 이름, 역할, 동의 기록, 연장 토큰 해시와 만료 시각, 기본 정보가 있는지 여부, 테스트와 답변, 활동 기록, 프로그램 학습 환경 태그다.
