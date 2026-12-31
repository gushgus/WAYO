-- 공고 표(youth_opportunities)에 없는 분야와 학년. youth_opportunities_mysql.sql 을 먼저 실행한다.
-- P001~P020 의 값은 지원 자격과 소개를 읽고 정한 초안이다. 이미 있는 줄은 그대로 둔다.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS program_details (
  program_id CHAR(4) NOT NULL PRIMARY KEY,
  field      VARCHAR(20) NOT NULL,           -- 기본 정보의 관심 분야 또는 '여러 분야'
  grade_from ENUM('중1','중2','중3','고1','고2','고3') NOT NULL,
  grade_to   ENUM('중1','중2','중3','고1','고2','고3') NOT NULL,
  edited_at  DATETIME NULL,                  -- 관리자가 마지막으로 등록·수정한 때(UTC)
  FOREIGN KEY (program_id) REFERENCES youth_opportunities(id)
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

INSERT IGNORE INTO program_details (program_id, field, grade_from, grade_to) VALUES
  ('P001', '사람과 마음', '중1', '고3'), ('P002', '과학', '중1', '고3'), ('P003', '기술', '중1', '중3'), ('P004', '글과 말', '중1', '고3'),
  ('P005', '글과 말', '중1', '고3'), ('P006', '기술', '중2', '고3'), ('P007', '기술', '중1', '고3'), ('P008', '자연', '중2', '고3'),
  ('P009', '경제', '고1', '고3'), ('P010', '자연', '중1', '고3'), ('P011', '과학', '고1', '고2'), ('P012', '기술', '고1', '고3'),
  ('P013', '글과 말', '고1', '고3'), ('P014', '여러 분야', '중2', '고2'), ('P015', '여러 분야', '고1', '고3'), ('P016', '여러 분야', '고1', '고3'),
  ('P017', '과학', '중1', '중3'), ('P018', '글과 말', '중1', '고3'), ('P019', '사람과 마음', '중1', '고3'), ('P020', '사람과 마음', '중2', '고3');
