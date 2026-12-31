-- 프로그램(youth_opportunities) 연결표
-- 실행 순서: 1) npm run careernet  2) 프로그램 SQL(youth_opportunities)  3) 이 파일
-- 여러 번 실행해도 중복되지 않는다.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS program_traits (
  program_id CHAR(4) NOT NULL,
  trait_type ENUM('interest','strength') NOT NULL,
  trait      VARCHAR(20) NOT NULL,
  PRIMARY KEY (program_id, trait_type, trait),
  FOREIGN KEY (program_id) REFERENCES youth_opportunities(id)
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS program_careers (
  program_id CHAR(4) NOT NULL,
  career_id  INT NOT NULL,
  PRIMARY KEY (program_id, career_id),
  FOREIGN KEY (program_id) REFERENCES youth_opportunities(id),
  FOREIGN KEY (career_id) REFERENCES careers(id)
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS program_env_tags (
  program_id CHAR(4) NOT NULL,
  tag        ENUM('혼자','함께','개념','실습','안내','자율','다양하게','깊게') NOT NULL,
  PRIMARY KEY (program_id, tag),
  FOREIGN KEY (program_id) REFERENCES youth_opportunities(id)
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 영역 ↔ 프로그램: 프로그램 표의 '흥미 영역' 칸에서 그대로 만든다.
INSERT IGNORE INTO program_traits (program_id, trait_type, trait)
SELECT p.id, t.trait_type, t.trait
FROM youth_opportunities p
JOIN traits t ON t.trait_type = 'interest' AND FIND_IN_SET(t.trait, REPLACE(p.interest_areas, ', ', ','));

-- 아래 두 가지는 프로그램 소개를 보고 정한 초안이다. 팀에서 확인하고 고친다.
-- 직업·전공 ↔ 프로그램
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P001', id FROM careers WHERE (type = 'job' AND name IN ('사회복지사')) OR (type = 'major' AND name IN ('사회복지학과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P002', id FROM careers WHERE (type = 'job' AND name IN ('개인미디어 콘텐츠제작자(크리에이터)')) OR (type = 'major' AND name IN ('방송영상과', '영상제작과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P003', id FROM careers WHERE (type = 'job' AND name IN ('인공지능 엔지니어')) OR (type = 'major' AND name IN ('컴퓨터공학과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P004', id FROM careers WHERE (type = 'job' AND name IN ('드라마작가', '극작가', '구성작가')) OR (type = 'major' AND name IN ('문예창작학과', '문예창작과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P005', id FROM careers WHERE (type = 'job' AND name IN ('작가', '시인', '소설가')) OR (type = 'major' AND name IN ('문예창작학과', '문예창작과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P006', id FROM careers WHERE (type = 'job' AND name IN ('모바일앱개발자')) OR (type = 'major' AND name IN ('응용소프트웨어공학과', '컴퓨터공학과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P007', id FROM careers WHERE (type = 'job' AND name IN ('모바일앱개발자', '인공지능 엔지니어', '창업컨설턴트')) OR (type = 'major' AND name IN ('컴퓨터공학과', '창업경영과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P008', id FROM careers WHERE (type = 'job' AND name IN ('환경공학기술자 및 연구원', '환경컨설턴트')) OR (type = 'major' AND name IN ('환경공학과', '환경과학과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P009', id FROM careers WHERE (type = 'job' AND name IN ('창업컨설턴트', '경영컨설턴트')) OR (type = 'major' AND name IN ('벤처창업학과', '창업경영과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P010', id FROM careers WHERE (type = 'job' AND name IN ('환경컨설턴트', '기상연구원')) OR (type = 'major' AND name IN ('환경과학과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P011', id FROM careers WHERE (type = 'job' AND name IN ('국제개발협력전문가')) OR (type = 'major' AND name IN ('국제관계학과', '국제학부'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P012', id FROM careers WHERE (type = 'job' AND name IN ('인공지능 엔지니어', '시스템소프트웨어개발자')) OR (type = 'major' AND name IN ('컴퓨터공학과', '소프트웨어공학과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P013', id FROM careers WHERE (type = 'job' AND name IN ('작가', '시인', '소설가')) OR (type = 'major' AND name IN ('문예창작학과', '문예창작과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P018', id FROM careers WHERE (type = 'job' AND name IN ('기자', '사진기자')) OR (type = 'major' AND name IN ('미디어영상학과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P019', id FROM careers WHERE (type = 'major' AND name IN ('행정학과'));
INSERT IGNORE INTO program_careers (program_id, career_id)
  SELECT 'P020', id FROM careers WHERE (type = 'major' AND name IN ('청소년지도학과'));

-- 프로그램 ↔ 학습 환경
INSERT IGNORE INTO program_env_tags (program_id, tag) VALUES
  ('P001', '자율'),
  ('P002', '실습'), ('P002', '자율'),
  ('P003', '혼자'),
  ('P004', '실습'),
  ('P005', '혼자'), ('P005', '실습'),
  ('P006', '혼자'), ('P006', '실습'),
  ('P007', '실습'), ('P007', '자율'), ('P007', '깊게'),
  ('P008', '자율'),
  ('P009', '자율'),
  ('P010', '실습'), ('P010', '자율'),
  ('P011', '다양하게'),
  ('P012', '실습'), ('P012', '깊게'),
  ('P013', '실습'),
  ('P014', '개념'), ('P014', '안내'),
  ('P015', '개념'), ('P015', '안내'),
  ('P016', '다양하게'),
  ('P017', '실습'), ('P017', '안내'),
  ('P018', '함께'), ('P018', '실습'), ('P018', '깊게'),
  ('P019', '함께'), ('P019', '자율'), ('P019', '깊게'),
  ('P020', '함께'), ('P020', '실습'), ('P020', '자율');
