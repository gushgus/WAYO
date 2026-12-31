# WAYO

## 실행

Node 22.18 이상과 MySQL 8.0 이상이 필요합니다. WAYO 폴더에서 실행합니다(윈도우는 `npm` 대신 `npm.cmd`).

1. `npm install`
2. 처음 한 번: `npm run setup` (자세한 것은 `backend/README.md`)
3. `npm run dev` 화면과 백엔드가 함께 켜집니다. `http://localhost:5173` 을 엽니다.

## 서버에 올리기 (Railway)

`Dockerfile` 하나로 화면과 백엔드를 함께 켭니다. 켤 때 표를 준비하고, 직업·전공이 비어 있으면 커리어넷에서 받습니다.

1. Railway 에서 이 저장소로 서비스를 만들고, 같은 프로젝트에 MySQL 을 추가합니다.
2. 앱 서비스의 Variables 에 넣습니다. `MySQL` 은 데이터베이스 서비스 이름입니다.

```
DB_HOST=${{MySQL.MYSQLHOST}}
DB_PORT=${{MySQL.MYSQLPORT}}
DB_USER=${{MySQL.MYSQLUSER}}
DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
DB_NAME=${{MySQL.MYSQLDATABASE}}
GOOGLE_CLIENT_ID=
JWT_SECRET=
CAREERNET_API_KEY=
TRUST_PROXY=1
```

3. Settings > Networking 에서 도메인을 만들고, 그 주소를 구글 클라우드 콘솔의 "승인된 자바스크립트 원본"에 넣습니다.

## 커리어넷 직업·전공 가져오기 (MySQL)

커리어넷의 직업·전공 전체를 받아 MySQL 에 저장합니다. Node 22 이상이 필요합니다.

1. MySQL 에서 `CREATE DATABASE wayo CHARACTER SET utf8mb4;`
2. `.env.example` 을 `.env` 로 복사하고 커리어넷 인증키와 MySQL 접속 정보를 채웁니다. `.env` 는 깃에 올리지 않습니다.
3. `npm install`
4. `npm run careernet -- --limit=5` 로 시험한 뒤 `npm run careernet` 으로 전체를 저장합니다.

표(`scripts/careernet/schema.mysql.sql`)는 없으면 만듭니다. 다시 실행하면 직업·전공은 갱신되고, 가져온 항목의 관심·강점 값과 직업-전공 연결은 덮어씁니다.
관심·강점 값(`scripts/careernet/traits.mjs`)은 커리어넷 자료가 아닌 초안이라 검토가 필요합니다.
앱 화면은 백엔드를 거쳐 이 데이터를 읽습니다.

### 연결표

- `scripts/careernet/schema.mysql.sql`: 직업·전공 표와 흥미·강점 연결. `npm run careernet` 이 함께 만듭니다.
- `scripts/careernet/program_links.sql`: 프로그램(`youth_opportunities`)을 흥미 영역, 직업·전공, 학습 환경에 연결합니다. 가져오기와 프로그램 데이터 입력 뒤 같은 데이터베이스에서 실행합니다.
- `scripts/careernet/recommend.example.sql`: 추천 조회 예시.

직업·전공 및 학습 환경 연결 값은 팀 검토 전 초안입니다.
