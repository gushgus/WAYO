# WAYO API 문서

화면에서 백엔드를 부를 때 보는 문서예요. 2026-12-31 코드 기준이고 API 는 모두 32개예요. 예시 응답은 서버에서 실제로 받은 값이고, 긴 부분은 `…` 로 줄였어요. 회원 정보는 지어낸 예시예요.

1. [공통 규칙](#1-공통-규칙)
2. [한눈에 보기](#2-한눈에-보기)
3. [로그인과 동의](#3-로그인과-동의)
4. [내 정보와 홈](#4-내-정보와-홈)
5. [자기이해 테스트](#5-자기이해-테스트)
6. [직업과 전공](#6-직업과-전공)
7. [프로그램](#7-프로그램)
8. [저장과 활동 기록](#8-저장과-활동-기록)
9. [관리자](#9-관리자)
10. [데이터 모양](#10-데이터-모양)
11. [오류 코드](#11-오류-코드)

## 1. 공통 규칙

- **주소**: 모든 API 앞에 `/api/v1` 이 붙어요. 예: `GET /api/v1/home`. 내 컴퓨터에서 백엔드의 기본 주소는 `http://localhost:8787/api/v1` 이에요. 화면에서는 `/api/v1/...` 처럼 앞부분 없이 불러야 로그인 쿠키가 함께 가요.
- **보내는 값**: JSON 이고 `Content-Type: application/json` 을 붙여요. 최대 100KB 예요.
- **로그인**: 아래 표에서 "로그인"이 필요한 API 는 헤더에 토큰을 넣어요.

  ```http
  Authorization: Bearer <token>
  ```

- **성공**: 200 이에요. 프로그램 등록만 201 이에요. 돌려줄 내용이 없으면 `{ "ok": true }` 가 와요.
- **오류**: 모양이 늘 같아요. `message` 는 화면에 그대로 보여 줘도 되는 문장이에요. `error` 는 지금 화면이 읽는 이름이라 같은 문장을 한 번 더 보내는 것이니, 새 코드에서는 `message` 를 쓰세요.

  ```json
  { "code": "UNAUTHORIZED", "message": "로그인이 필요해요", "error": "로그인이 필요해요" }
  ```

- **날짜**: 날짜는 `2026-12-31`(한국 날짜), 시각은 `2026-12-31T07:54:50Z`(세계 표준시)예요.
- **나눠 받는 목록**: `GET /careers`, `GET /programs` 는 `{ items, total, nextCursor }` 를 줘요. `nextCursor` 를 `cursor` 로 보내면 다음 장이 오고, `null` 이면 끝이에요. `limit` 은 기본 20, 최대 100 이에요.

## 2. 한눈에 보기

| API | 하는 일 | 필요한 것 |
| --- | --- | --- |
| `GET /config` | 구글 클라이언트 ID | 없음 |
| `GET /fields` | 분야 목록 | 없음 |
| `POST /auth/google` | 가입, 로그인 | 없음 |
| `POST /auth/refresh` | 토큰 새로 받기 | 쿠키 |
| `POST /auth/logout` | 로그아웃 | 없음 |
| `PUT /me/consents` | 바뀐 안내에 다시 동의 | 로그인 |
| `GET /me` | 내 정보 모두 | 로그인, 동의 |
| `PUT /me/profile` | 기본 정보 저장 | 로그인, 동의 |
| `DELETE /me` | 탈퇴 | 로그인 |
| `GET /home` | 홈 화면 | 로그인, 동의 |
| `GET /catalog` | 직업·전공, 나라, 프로그램 전체 | 로그인, 동의 |
| `GET /tests/current` | 문항 수와 걸리는 시간 | 로그인, 동의 |
| `POST /test-sessions` | 테스트 시작, 이어 하기 | 로그인, 동의 |
| `GET /test-sessions/current` | 하던 테스트 | 로그인, 동의 |
| `PUT /test-sessions/:id/answers/:qid` | 답 하나 저장 | 로그인, 동의 |
| `POST /test-sessions/:id/complete` | 끝내고 채점 | 로그인, 동의 |
| `GET /test-sessions` | 지난 결과 목록 | 로그인, 동의 |
| `GET /test-sessions/:id/result` | 결과 하나 | 로그인, 동의 |
| `GET /me/recommendations` | 추천 직업·전공 | 로그인, 동의 |
| `GET /careers` | 직업·전공 목록, 검색 | 로그인, 동의 |
| `GET /careers/:id` | 직업·전공 상세 | 로그인, 동의 |
| `GET /programs` | 프로그램 목록, 검색 | 로그인, 동의 |
| `GET /programs/:id` | 프로그램 상세 | 로그인, 동의 |
| `GET /me/program-recommendations` | 추천 프로그램 | 로그인, 동의 |
| `GET /me/saved` | 저장 목록 | 로그인, 동의 |
| `PUT /me/saved/:type/:id` | 저장 | 로그인, 동의 |
| `DELETE /me/saved/:type/:id` | 저장 취소 | 로그인, 동의 |
| `POST /me/activities` | 활동 기록 | 로그인, 동의 |
| `GET /admin/programs/:id` | 고칠 프로그램 불러오기 | 관리자 |
| `POST /admin/programs` | 프로그램 등록 | 관리자 |
| `PATCH /admin/programs/:id` | 프로그램 수정 | 관리자 |
| `GET /admin/stale-items` | 다시 확인할 자료 | 관리자 |

"동의"는 지금 판의 안내에 모두 동의했다는 뜻이에요. 약관이 바뀌어 아직 동의하지 않았으면 403 `CONSENT_REQUIRED` 가 와요.

지금 화면은 `GET /me` 와 `GET /catalog` 로 한꺼번에 받아요. `GET /home`, `GET /careers`, `GET /programs` 등은 화면별로 필요한 만큼만 받을 때 써요.

학교 과정·기관 API 는 팀에서 빼기로 해서 없어요.

## 3. 로그인과 동의

로그인 순서:

1. `GET /config` 로 받은 ID 로 구글 버튼을 띄워요.
2. 구글이 준 `credential` 을 `POST /auth/google` 로 보내요.
3. 받은 `token` 을 다음 요청부터 헤더에 넣어요. 1시간 동안 쓸 수 있어요.
4. 401 이 오면 `POST /auth/refresh` 를 한 번 부르고, 새 `token` 으로 다시 요청해요. `src/api.ts` 가 이미 이렇게 해요.

### `GET /config`

```json
{ "googleClientId": "0000-example.apps.googleusercontent.com" }
```

### `POST /auth/google`

처음 온 계정이면 가입, 아니면 로그인이에요.

| 값 | 종류 | 설명 |
| --- | --- | --- |
| `credential` | 글 | 필수. 구글이 준 값 그대로 |
| `agreed` | 참/거짓 | 필수 안내에 모두 동의했으면 `true`. 가입할 때는 꼭 필요해요 |

```json
{ "token": "eyJhbGciOi…", "isNew": true, "needsProfile": true }
```

- `isNew`: 방금 가입했는지
- `needsProfile`: 기본 정보를 아직 안 적었는지. `true` 면 기본 정보 화면으로 보내요
- 연장용 쿠키 `wayo_refresh`(30일)도 함께 와요. 자바스크립트로는 읽을 수 없어요.

| 오류 | 언제 |
| --- | --- |
| 400 `BAD_REQUEST` | `credential` 이 없음 |
| 401 `GOOGLE_INVALID` | 구글 확인 실패 |
| 409 `CONSENT_REQUIRED` | 새 계정인데 `agreed` 가 `true` 가 아님 |
| 429 `TOO_MANY_REQUESTS` | 같은 곳에서 10분에 20번 넘게 시도 |

### `POST /auth/refresh`

보내는 값은 없어요. 쿠키를 보고 `POST /auth/google` 과 같은 모양으로 답해요(`isNew` 는 늘 `false`). 쿠키는 한 번만 쓸 수 있고 새것으로 바뀌므로 **동시에 두 번 부르면 안 돼요**. 쿠키가 없거나 끝났으면 401 `UNAUTHORIZED` 예요.

### `POST /auth/logout`

연장용 쿠키를 지워요. 답은 `{ "ok": true }`. 이미 받은 `token` 은 최대 1시간 뒤에 끝나니 화면에서도 지워 주세요.

### `PUT /me/consents`

다른 API 가 아래처럼 답하면 바뀐 안내를 보여 주고 이 API 를 불러요.

```json
{ "code": "CONSENT_REQUIRED", "message": "바뀐 안내를 확인하고 동의해 주세요", "error": "…", "missing": ["privacy"] }
```

보내는 값은 동의한 것의 목록이에요. `missing` 에 있던 것이 모두 들어 있어야 해요. 종류는 `age_14`(만 14세 이상), `terms`(이용약관), `privacy`(개인정보)예요.

```json
{ "agreed": ["privacy"] }
```

빠진 것이 있으면 400 `CONSENT_REQUIRED` 와 `missing` 이 와요.

## 4. 내 정보와 홈

### `GET /me`

```json
{
  "id": 2, "email": "minji@example.com", "name": "김민지", "role": "user", "needsProfile": false,
  "profile": { "id": 2, "name": "김민지", "grade": "고1", "worry": "경험해 볼 기회가 부족해요", "fields": ["기술", "과학"] },
  "saved": { "careers": ["321"], "programs": ["P003"] },
  "tests": [{ "id": 2, "completed_at": "2026-12-31T07:54:50Z", "result": { "…": "10장의 Result" } }],
  "inProgress": false,
  "recent": [{ "type": "careers", "id": "321" }]
}
```

- `role`: `user` 또는 `admin`
- `saved`: 저장한 것의 id. 최근에 저장한 것이 먼저예요
- `tests`: 끝낸 테스트. 최근 것이 먼저예요
- `inProgress`: 하던 테스트가 있는지
- `recent`: 최근에 본 것 5개까지
- 기본 정보를 아직 안 적었으면 `grade`, `worry` 는 `""`, `fields` 는 `[]` 예요

### `PUT /me/profile`

| 값 | 종류 | 설명 |
| --- | --- | --- |
| `grade` | 글 | 필수. `중1` `중2` `중3` `고1` `고2` `고3` |
| `fields` | 글 목록 | `GET /fields` 의 `fields` 에 있는 이름. 없으면 `[]` |
| `worry` | 글 | 아래 네 문장 가운데 하나. 없으면 `""` |

`worry` 에 쓸 수 있는 문장: `내가 뭘 잘하는지 모르겠어요`, `관심은 있는데 어떤 직업인지 몰라요`, `주변의 기대와 내 생각이 달라요`, `경험해 볼 기회가 부족해요`

```json
{ "grade": "고1", "fields": ["기술", "과학"], "worry": "경험해 볼 기회가 부족해요" }
```

세 값을 통째로 바꿔요. `fields` 나 `worry` 를 빼고 보내면 비워져요. 오류는 400 `INVALID_GRADE`, `INVALID_FIELDS`, `INVALID_WORRY` 예요.

### `DELETE /me`

탈퇴예요. 테스트, 저장, 활동 기록까지 회원의 모든 기록을 지우고 **되돌릴 수 없어요**. 답은 `{ "ok": true }`.

### `GET /fields`

이름이 곧 `id` 예요.

```json
{
  "fields": [{ "id": "기술", "name": "기술" }, "…모두 10개"],
  "programFields": ["…10개"], "jobFields": ["…19개"], "majorFields": ["…7개"]
}
```

- `fields`: 기본 정보에서 고르는 관심 분야
- `programFields`: 프로그램 분야
- `jobFields`, `majorFields`: 커리어넷의 직업 분야와 전공 계열

### `GET /home`

```json
{
  "next": "careers",
  "headline": "만들기, 탐구하기에 관심이 높게 나타났어요",
  "keywords": [{ "area": "interest", "label": "만들기" }, "…5개"],
  "recommendations": [{ "id": "321", "name": "시스템소프트웨어개발자", "reasons": ["‘만들기’ 활동을 해 보고 싶다고 답했어요.", "…"], "…": "Career" }],
  "recentSaved": [{ "id": "321", "…": "Career" }]
}
```

- `next`: 다음에 할 일. `start_test`(테스트 시작), `continue_test`(이어 하기), `careers`(진로 둘러보기)
- `recommendations` 는 3개까지, `recentSaved` 는 최근 저장한 직업·전공 2개까지예요
- 테스트를 끝낸 적이 없으면 `headline` 은 `null`, `keywords` 와 `recommendations` 는 `[]` 예요

### `GET /catalog`

지금 화면이 쓰는 전체 자료예요. 직업·전공이 1,100개가 넘어 커요. 새 화면은 `GET /careers`, `GET /programs` 를 쓰는 편이 가벼워요. 나라 비교 자료는 여기에만 있어요.

```json
{ "careers": ["…Career"], "countries": ["…Country"], "programs": ["…Program"], "today": "2026-12-31" }
```

## 5. 자기이해 테스트

순서: `POST /test-sessions` → 답할 때마다 `PUT …/answers/:qid` → `POST …/complete` → `GET …/result`

### `GET /tests/current`

```json
{ "count": 59, "minutes": 12 }
```

### `POST /test-sessions`

보내는 값은 없어요. 하던 테스트가 있으면 그것을, 없으면 새로 만들어 줘요.

```json
{
  "id": 2,
  "answers": { "q2": "5" },
  "questions": [{
    "id": "q2", "chapter": "interest", "kind": "scale",
    "text": "코딩 키트나 3D 프린터로 움직이는 물건 만들어 보기",
    "options": [{ "value": "1", "text": "전혀 안 하고 싶다" }, "…5개"]
  }, "…59개"],
  "chapters": { "interest": "잘하는지는 생각하지 말고, 얼마나 해 보고 싶은지만 골라 주세요.", "…": "5개" }
}
```

- `answers`: 지금까지 고른 답
- `questions`: 섞인 순서 그대로 보여 주면 돼요. 같은 테스트는 늘 같은 순서예요
- `chapters`: 영역마다 앞에 보여 줄 안내. `interest`(흥미), `strength`(강점), `value`(가치관), `env`(학습 환경), `explore`(탐색 성향)

### `GET /test-sessions/current`

위와 같은 모양이지만 새로 만들지는 않아요. 없으면 404 `NO_CURRENT_TEST` 예요.

### `PUT /test-sessions/:id/answers/:qid`

답 하나를 저장해요. 다시 보내면 바뀌어요. `answer` 는 숫자도 **글로** 보내요(`5` 가 아니라 `"5"`).

| `kind` | `answer` | 예 |
| --- | --- | --- |
| `scale` | 고른 `value` | `"5"` |
| `single` | 고른 `value` | `"growth"` |
| `ab` | 고른 `value`. A 쪽이 `-2`, B 쪽이 `2`. 글은 줄바꿈으로 A와 B를 나눠요 | `"-1"` |
| `triple` | `가장 중요,가장 덜 중요`. 서로 달라야 해요 | `"growth,reward"` |

```json
{ "answer": "growth,reward" }
```

| 오류 | 언제 |
| --- | --- |
| 400 `INVALID_ANSWER` | 없는 문항이거나 없는 선택지 |
| 404 `NOT_FOUND` | 없거나 남의 테스트 |
| 409 `TEST_COMPLETED` | 이미 끝난 테스트 |

### `POST /test-sessions/:id/complete`

채점하고 결과를 보관해요. 답은 `{ "id": 2 }` 이고, 결과는 `GET …/result` 로 받아요. 다시 불러도 처음 결과가 그대로예요. 답하지 않은 문항이 있으면 400 `TEST_INCOMPLETE` 예요.

### `GET /test-sessions`

최근 20번 안에서 끝낸 테스트예요.

```json
{ "items": [{ "id": 2, "completed_at": "2026-12-31T07:54:50Z", "headline": "만들기, 탐구하기에 관심이 높게 나타났어요", "keywords": [{ "area": "interest", "label": "만들기" }, "…"] }] }
```

### `GET /test-sessions/:id/result`

```json
{ "id": 2, "completed_at": "2026-12-31T07:54:50Z", "result": { "…": "10장의 Result" } }
```

없거나 남의 것이면 404 `NOT_FOUND`, 아직 끝내지 않았으면 409 `TEST_INCOMPLETE` 예요.

## 6. 직업과 전공

### `GET /careers`

| 물음표 뒤 값 | 설명 |
| --- | --- |
| `kind` | `job`(직업), `major`(전공). 빼면 둘 다 |
| `fieldId` | 커리어넷 분야(`IT/SW`)나 관심 분야(`기술`) |
| `q` | 이름과 한 줄 소개에서 찾기. 띄어쓰기는 상관없어요 |
| `cursor`, `limit` | [공통 규칙](#1-공통-규칙) |

`GET /careers?kind=job&fieldId=기술&q=로봇&limit=2`

```json
{
  "items": [
    { "id": "492", "kind": "job", "name": "로봇 윤리학자", "field": "AI/로봇", "icon": "rocket", "…": "Career" },
    { "id": "44", "kind": "job", "name": "로봇연구원", "field": "AI/로봇", "icon": "rocket", "…": "Career" }
  ],
  "total": 5, "nextCursor": "44"
}
```

한글과 `/` 는 `encodeURIComponent` 나 `URLSearchParams` 로 바꿔 보내세요. 값이 이상하면 400 `INVALID_QUERY`, `cursor` 가 목록에 없으면 400 `INVALID_CURSOR` 예요.

### `GET /careers/:id`

목록에는 비어 있던 자세한 내용까지 와요.

```json
{
  "id": "321", "kind": "job", "name": "시스템소프트웨어개발자", "field": "IT/SW", "icon": "rocket",
  "summary": "시스템소프트웨어개발자는 컴퓨터를 작동시키고 …",
  "traits": [["make", 3], ["inquire", 2], "…"],
  "list": ["국내외의 시장을 조사하고 …", "…"],
  "env": [["필요한 능력", "기술 설계, 전산, 기술 분석, 설치"], "…"],
  "future": "향후 5년간 시스템소프트웨어개발자의 일자리 규모는 다소 증가할 전망입니다. …",
  "related": ["977", "1053", "…"], "similar": ["296", "294", "…"],
  "source": "커리어넷, 2023-02-22 수정",
  "reasons": ["‘만들기’ 활동을 해 보고 싶다고 답했어요.", "…"]
}
```

`reasons` 는 최근 테스트에서 추천한 이유예요. 추천한 것이 아니면 `[]` 예요. 없는 id 면 404 `NOT_FOUND` 예요.

### `GET /me/recommendations`

`?kind=job` 이나 `?kind=major` 로 하나만 받을 수 있어요.

```json
{
  "testId": 2,
  "recommendations": [{ "id": "977", "kind": "major", "name": "컴퓨터공학과", "reasons": ["…"], "…": "Career" }],
  "surprise": [{ "id": "634", "kind": "major", "name": "기타아시아어학과", "reasons": ["…"], "…": "Career" }]
}
```

- `recommendations`: 직업 5개, 전공 5개까지
- `surprise`: 의외의 가능성. 2개까지
- 끝낸 테스트가 없으면 `testId` 는 `null`, 목록은 `[]` 예요

## 7. 프로그램

### `GET /programs`

마감이 가까운 순서이고, 마감된 것은 맨 뒤예요. 모든 조건은 빼도 돼요.

| 물음표 뒤 값 | 설명 |
| --- | --- |
| `q` | 이름, 주최 기관, 종류에서 찾기 |
| `fieldId` | `GET /fields` 의 `programFields` |
| `category` | 종류. 예: `공모전` |
| `country` | 나라 이름. 예: `대한민국` |
| `online` | `true`, `false` |
| `maxCostKrw` | 이 금액(원) 이하. 외화이거나 비용을 모르는 것은 빠져요 |
| `grade` | `중1` ~ `고3` |
| `status` | `open`(받는 중), `soon`(시작 전), `closed`(마감) |
| `cursor`, `limit` | [공통 규칙](#1-공통-규칙) |

`GET /programs?limit=1&status=open`

```json
{
  "items": [{ "id": "P005", "name": "2027년 상상인 신춘문예 공모", "applyTo": "2027-01-05", "status": "open", "match": null, "…": "Program" }],
  "total": 17, "nextCursor": "P005"
}
```

오류는 400 `INVALID_QUERY`, `INVALID_CURSOR` 예요.

### `GET /programs/:id`

`Program` 에 아래 세 가지가 더 있어요. 없는 id 면 404 `NOT_FOUND` 예요.

- `status`: 위와 같아요
- `match`: 나와 학습 방식이 맞는 정도
- `similar`: 마감된 프로그램일 때만 비슷한 것 3개까지. 고른 이유가 `reason` 에 있어요. 아니면 `[]`

```json
{
  "status": "closed", "match": null,
  "similar": [{ "id": "P007", "name": "Technovation Challenge 2027", "reason": "같은 ‘기술’ 분야예요", "…": "Program" }],
  "…": "Program"
}
```

### `GET /me/program-recommendations`

지금 신청할 수 있고 내 학년에 맞는 것 가운데, 추천 진로와 이어지거나 학습 방식이 맞는 것 5개까지예요. 끝낸 테스트가 없으면 `testId` 는 `null`, `items` 는 `[]` 예요.

```json
{ "testId": 2, "items": [{ "id": "P008", "name": "The Earth Prize 2027", "reasons": ["추천 진로 ‘환경공학과’와 이어지는 활동이에요"], "…": "Program" }] }
```

## 8. 저장과 활동 기록

> **헷갈리기 쉬워요.** 저장하고 취소할 때는 `careers`, `programs`(뒤에 s), 저장 목록을 볼 때는 `career`, `program` 이에요.

### `PUT /me/saved/:type/:id`, `DELETE /me/saved/:type/:id`

저장과 취소예요. 예: `PUT /me/saved/careers/321`, `DELETE /me/saved/programs/P003`. 답은 `{ "ok": true }` 이고 여러 번 불러도 괜찮아요. 없는 항목이면 404 `NOT_FOUND` 예요.

### `GET /me/saved?type=`

`type` 은 꼭 필요해요. `career` 또는 `program`. 최근에 저장한 것이 먼저예요. 없으면 400 `INVALID_QUERY` 예요.

```json
{ "items": [{ "id": "321", "name": "시스템소프트웨어개발자", "…": "Career" }] }
```

### `POST /me/activities`

| 값 | 설명 |
| --- | --- |
| `action` | `view`(상세 보기), `apply_click`(신청 페이지 열기) |
| `type` | `careers`, `programs` |
| `id` | 항목의 id |

```json
{ "action": "view", "type": "careers", "id": "321" }
```

저장·취소, 테스트 시작·완료는 서버가 알아서 남기니 보내지 마세요. 1분 안의 같은 행동은 한 번만 남아요. 오류는 400 `INVALID_ACTION`, 404 `NOT_FOUND` 예요.

## 9. 관리자

`role` 이 `admin` 인 회원만 쓸 수 있고, 아니면 403 `FORBIDDEN` 이에요. 관리자로 지정하는 방법은 [README](../README.md#관리자)에 있어요.

### `GET /admin/programs/:id`

수정 화면에 채워 넣을 원래 값(`ProgramInput`)이에요.

### `POST /admin/programs`

`ProgramInput` 을 보내면 등록하고 201 과 새 번호를 줘요. 번호는 서버가 정해요.

```json
{ "id": "P022" }
```

### `PATCH /admin/programs/:id`

바꿀 값만 보내면 돼요. 확인한 날짜는 오늘로 바뀌어요. 내용은 그대로이고 확인만 했다면 `{}` 를 보내세요.

```json
{ "id": "P003", "checkedAt": "2026-12-31" }
```

### ProgramInput

글은 모두 필수예요. 모르면 `확인 필요` 라고 적어요.

| 값 | 설명 | 최대 글자 |
| --- | --- | --- |
| `name` | 이름 | 255 |
| `category` | 종류 | 30 |
| `summary` | 한 줄 소개 | 500 |
| `country` | 나라 | 100 |
| `organizer` | 주최 기관 | 255 |
| `eligibility` | 지원 자격 | 5000 |
| `participation` | 참가 방식 | 255 |
| `place` | 장소. `온라인` 이나 `온라인 접수` 면 온라인으로 봐요 | 255 |
| `language` | 사용 언어 | 255 |
| `cost` | 비용. `무료` 나 `90,000원` 처럼 시작해야 금액으로 거를 수 있어요 | 255 |
| `benefits` | 혜택 | 5000 |
| `period` | 활동 기간 | 255 |
| `guardianConsent` | 보호자 동의 | 255 |
| `url` | 공식 링크. `http://` 나 `https://` 로 시작 | 2048 |
| `applyFrom` | 신청 시작일. 모르면 `null` | |
| `applyTo` | 신청 마감일. 필수 | |
| `field` | `programFields` 가운데 하나 | |
| `gradeFrom`, `gradeTo` | 대상 학년. `중1` ~ `고3` | |
| `interests` | 하나 이상. `만들기` `탐구하기` `표현하기` `돕기` `이끌기` `정리하기` | |
| `careers` | 이어지는 직업·전공 id 목록. 등록할 때 빼면 `[]` | |
| `envTags` | `혼자` `함께` `개념` `실습` `안내` `자율` `다양하게` `깊게`. 등록할 때 빼면 `[]` | |

값이 잘못되면 어느 칸인지 `field` 로 알려 줘요.

```json
{ "code": "INVALID_PROGRAM", "message": "공식 링크는 https:// 로 시작하는 주소여야 해요", "error": "…", "field": "url" }
```

없는 번호면 404 `NOT_FOUND`, 번호를 P999 까지 다 썼으면 409 `PROGRAM_LIMIT` 이에요.

### `GET /admin/stale-items?days=30`

`days` 일 넘게 확인하지 않은 자료예요. 빼면 30 이에요. 마감된 프로그램은 나오지 않아요.

```json
{
  "days": 0,
  "items": [{ "type": "country", "id": "de", "name": "독일", "checkedAt": "2026-12-29" }, "…"],
  "careers": { "count": 0, "oldest": null }
}
```

`type` 은 `program` 또는 `country` 예요. 직업·전공은 많아서 개수(`count`)와 가장 오래된 날짜(`oldest`)만 줘요.

## 10. 데이터 모양

타입은 `src/types.ts` 에 있어요.

### Career (직업·전공)

| 값 | 설명 |
| --- | --- |
| `id` | 숫자로 된 글. 예: `"321"` |
| `kind` | `job`, `major` |
| `name`, `field`, `summary` | 이름, 커리어넷 분야, 한 줄 소개 |
| `icon` | `rocket` `planet` `flask` `palette` `note` `plane` |
| `traits` | `[특성, 가중치 1~3]` 목록 |
| `list` | 직업은 하는 일, 전공은 배우는 과목 |
| `env` | `[제목, 내용]` 목록 |
| `future` | 전망. 직업에만 있고 없을 수도 있어요 |
| `related` | 직업이면 관련 전공, 전공이면 관련 직업의 id |
| `similar` | 비슷한 직업이나 전공의 id |
| `source` | 자료 출처와 날짜 |

목록에서는 `list`, `related`, `similar` 가 `[]` 이고 `env`, `future`, `source` 가 없어요. **상세(`GET /careers/:id`)에서만** 채워져요.

### Program (프로그램)

```json
{
  "id": "P008", "name": "The Earth Prize 2027", "org": "The Earth Foundation",
  "category": "공모전", "field": "자연", "icon": "planet", "interests": ["탐구하기", "돕기"],
  "country": "스위스", "online": true, "place": "온라인",
  "target": "중2~고3", "grades": ["중2", "중3", "고1", "고2", "고3"],
  "cost": "무료", "costWon": 0, "applyFrom": "2026-01-11", "applyTo": "2027-01-10",
  "eligibility": "만 13~19세 중등교육 과정 학생", "language": "모든 언어, 내장 AI 번역 도구",
  "activity": "2027-01-31 작품 제출 마감", "intro": "환경 문제를 해결할 아이디어를 제안하는 국제 대회",
  "todo": ["참가 방식: 모두 가능", "혜택: 총 104,500달러 규모 상금", "…"],
  "reason": "", "careers": ["355", "367", "…"], "env": ["둘 다", null, "…"],
  "url": "https://www.theearthprize.org/competition", "checkedAt": "2026-12-29"
}
```

- `costWon`: 무료는 `0`, 외화이거나 모르면 `null`. `null` 을 무료로 보여 주면 안 돼요
- `applyFrom`: 시작일을 모르면 `""`
- `env`: `[혼자/함께, 개념/실습, 안내/자율, 다양하게/깊게]` 순서. 둘 다 되면 `둘 다`, 모르면 `null`
- `match`: `{ "score": 숫자, "same": ["실습"] }` 또는 `null`(비교할 결과가 없음). `score` 는 순서를 정할 때만 쓰고 화면에 숫자로 보여 주지 않아요
- `reason`: 비슷한 프로그램(`similar`)에서만 채워져요

API 마다 더 붙는 값이 달라요.

| API | `status` | `match` | `reasons` |
| --- | --- | --- | --- |
| `GET /programs`, `GET /programs/:id` | 있음 | 있음 | 없음 |
| `GET /catalog` | 없음 | 있음 | 없음 |
| `GET /me/program-recommendations` | 없음(모두 받는 중) | 있음 | 있음 |
| `GET /me/saved?type=program`, `similar` | 없음 | 없음 | 없음 |

### Country (나라)

`{ code, name, summary, tags, info }`. `code` 는 `kr`, `us`, `de` 이고 `info` 는 `{ "1년 학비": "…", "언어": "…" }` 처럼 제목과 내용이에요.

### Result (테스트 결과)

| 값 | 설명 |
| --- | --- |
| `headline`, `summary` | 한 줄 결과와 강점 요약 |
| `keywords` | 영역별 대표 낱말 `{ area, label }` |
| `interest`, `strength` | `{ all, top, note }`. `all` 은 높은 순서의 `{ id, label, sum, score }`(`score` 는 0~100), `top` 은 대표 id. `note` 가 있으면 `top` 은 `[]` 이니 `note` 를 보여 줘요 |
| `overlap` | 흥미와 강점을 겹쳐 본 결과 `{ name, label, text }` |
| `fields` | 흥미와 이어지는 분야 이름 |
| `values` | 중요하게 여기는 가치 `{ id, label, text, question }` |
| `expectation` | 주변의 기대에 관한 안내. 없으면 `""` |
| `env` | 학습 환경 네 가지 `{ left, right, score, label, text, place }` |
| `explore` | 탐색 성향 `{ curiosity, action, state, text, next }` |
| `retake` | 너무 빨리 답했거나 같은 답만 골랐으면 `true`. 다시 해 보라고 권할 때 써요 |
| `answers` | 영역별 질문과 답 `{ q, a }` |
| `recommendations`, `surprise` | `{ id, reasons }`. 이름까지 필요하면 `GET /me/recommendations` |

## 11. 오류 코드

| 상태 | `code` | 뜻 | 화면에서 할 일 |
| --- | --- | --- | --- |
| 400 | `BAD_REQUEST` | 보낸 형식이 잘못됨. 너무 크면 413 | 보내는 코드 확인 |
| 400 | `INVALID_…` | 값이 잘못됨 | `message` 보여 주기 |
| 400 | `CONSENT_REQUIRED` | 다시 동의할 때 빠진 것이 있음 | `missing` 의 안내 보여 주기 |
| 400, 409 | `TEST_INCOMPLETE` | 테스트를 아직 끝내지 않음 | 테스트로 보내기 |
| 401 | `UNAUTHORIZED` | 로그인이 없거나 끝남 | 토큰을 한 번 연장하고, 안 되면 로그인으로 |
| 401 | `GOOGLE_INVALID` | 구글 확인 실패 | 다시 로그인 |
| 403 | `CONSENT_REQUIRED` | 바뀐 안내에 동의가 필요함 | `missing` 의 안내 보여 주기 |
| 403 | `FORBIDDEN` | 관리자가 아님 | 홈으로 |
| 404 | `NOT_FOUND` | 없는 항목이나 주소 | `message` 보여 주기 |
| 404 | `NO_CURRENT_TEST` | 하던 테스트가 없음 | 테스트 시작 보여 주기 |
| 409 | `CONSENT_REQUIRED` | 가입하려면 동의가 필요함 | 가입 동의 화면으로 |
| 409 | `TEST_COMPLETED` | 이미 끝난 테스트 | 결과로 보내기 |
| 409 | `PROGRAM_LIMIT` | 프로그램 번호를 다 씀 | 개발팀에 알리기 |
| 429 | `TOO_MANY_REQUESTS` | 로그인을 너무 자주 시도함 | 잠시 뒤 다시 |
| 500 | `INTERNAL` | 서버 문제 | 잠시 뒤 다시. 계속되면 백엔드 담당에게 |
