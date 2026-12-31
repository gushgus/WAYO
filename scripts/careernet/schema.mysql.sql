CREATE TABLE IF NOT EXISTS career_fields (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE          -- IT, 디자인, 의료 ...
) DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS careers (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  type        ENUM('job','major') NOT NULL,
  source_code VARCHAR(20) NOT NULL,         -- 커리어넷 직업·학과 코드
  field_id    INT NULL,
  name        VARCHAR(100) NOT NULL,
  summary     TEXT,                         -- 하는 일 / 학과 소개
  detail      JSON,                         -- 직업·전공마다 다른 정보
  checked_at  DATE,
  UNIQUE (type, source_code),
  FOREIGN KEY (field_id) REFERENCES career_fields(id)
) DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS career_traits (
  career_id  INT NOT NULL,
  trait_type ENUM('interest','strength') NOT NULL,
  trait      VARCHAR(20) NOT NULL,          -- 만들기, 다루는 힘 ...
  reason     VARCHAR(200) NOT NULL,         -- 추천 이유 문장
  weight     TINYINT NOT NULL DEFAULT 2,    -- 맞는 정도를 낼 때의 가중치 1~3
  PRIMARY KEY (career_id, trait_type, trait),
  FOREIGN KEY (career_id) REFERENCES careers(id)
) DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS career_relations (
  job_id   INT NOT NULL,
  major_id INT NOT NULL,
  PRIMARY KEY (job_id, major_id),
  FOREIGN KEY (job_id) REFERENCES careers(id),
  FOREIGN KEY (major_id) REFERENCES careers(id)
) DEFAULT CHARSET = utf8mb4;

-- 테스트의 흥미·강점 12개 영역(문항과 결과 정의 2026-12-23)
CREATE TABLE IF NOT EXISTS traits (
  trait_type  ENUM('interest','strength') NOT NULL,
  trait       VARCHAR(20) NOT NULL,
  pair_trait  VARCHAR(20) NOT NULL,          -- 짝이 되는 흥미 또는 강점
  description VARCHAR(200) NOT NULL,         -- 높을 때 보여줄 결과
  PRIMARY KEY (trait_type, trait)
) DEFAULT CHARSET = utf8mb4;

INSERT IGNORE INTO traits (trait_type, trait, pair_trait, description) VALUES
  ('interest', '만들기', '다루는 힘', '손과 도구, 기술로 눈에 보이는 결과를 만드는 일에 끌려요.'),
  ('strength', '다루는 힘', '만들기', '도구와 기술을 빨리 익히고 직접 해결해요.'),
  ('interest', '탐구하기', '분석하는 힘', '‘왜 그럴까?’를 파고들어 답을 찾는 일에 끌려요.'),
  ('strength', '분석하는 힘', '탐구하기', '정보를 따져 보고 핵심과 원인을 잘 찾아요.'),
  ('interest', '표현하기', '표현하는 힘', '생각과 느낌을 나만의 방식으로 보여주는 일에 끌려요.'),
  ('strength', '표현하는 힘', '표현하기', '새로운 아이디어를 내고 나답게 전달해요.'),
  ('interest', '돕기', '공감하는 힘', '사람이 배우고 나아지도록 돕는 일에 끌려요.'),
  ('strength', '공감하는 힘', '돕기', '다른 사람의 마음을 읽고 잘 들어줘요.'),
  ('interest', '이끌기', '이끄는 힘', '사람을 모으고 설득해서 일을 벌이는 데 끌려요.'),
  ('strength', '이끄는 힘', '이끌기', '의견을 분명히 말하고 팀을 움직여요.'),
  ('interest', '정리하기', '챙기는 힘', '정보와 일을 정확하고 체계적으로 다루는 데 끌려요.'),
  ('strength', '챙기는 힘', '정리하기', '계획을 세우고 꼼꼼하게 마무리해요.');
