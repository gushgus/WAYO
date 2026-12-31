-- MySQL 8.0 이상. 사용할 데이터베이스를 먼저 선택한 뒤 실행하세요.
-- 국가당 한 행입니다. 수치와 마지막 확인일은 제공된 자료 그대로이며 별도로 검증하지 않았습니다.
-- 같은 국가 코드가 이미 있으면 INSERT가 오류로 중단되며 기존 행을 덮어쓰지 않습니다.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `country_education_comparison` (
  `country_code` CHAR(2) NOT NULL COMMENT '국가 코드',
  `country_name` VARCHAR(30) NOT NULL COMMENT '국가명',
  `teaching_style` VARCHAR(255) NOT NULL COMMENT '교육 방식',
  `learning_environment` VARCHAR(255) NOT NULL COMMENT '학습 환경',
  `learning_preferences` VARCHAR(255) NOT NULL COMMENT '어울리는 학습 선호',
  `representative_fields` VARCHAR(255) NOT NULL COMMENT '대표 교육 분야',
  `instruction_language` VARCHAR(255) NOT NULL COMMENT '사용 언어',
  `annual_tuition` VARCHAR(255) NOT NULL COMMENT '평균 학비 (1년)',
  `living_cost` VARCHAR(255) NOT NULL COMMENT '생활비',
  `admission_requirements` VARCHAR(255) NOT NULL COMMENT '지원 조건',
  `bachelor_duration` VARCHAR(100) NOT NULL COMMENT '학사 기간',
  `academic_start` VARCHAR(100) NOT NULL COMMENT '학기 시작',
  `visa_requirements` VARCHAR(255) NOT NULL COMMENT '비자',
  `scholarships` VARCHAR(255) NOT NULL COMMENT '장학금',
  `degree_recognition_in_korea` VARCHAR(255) NOT NULL COMMENT '국내 학력 인정',
  `last_verified` DATE NOT NULL COMMENT '마지막 확인일(제공 자료 기준)',
  PRIMARY KEY (`country_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO `country_education_comparison` (
  `country_code`, `country_name`, `teaching_style`, `learning_environment`,
  `learning_preferences`, `representative_fields`, `instruction_language`,
  `annual_tuition`, `living_cost`, `admission_requirements`, `bachelor_duration`,
  `academic_start`, `visa_requirements`, `scholarships`,
  `degree_recognition_in_korea`, `last_verified`
) VALUES
('KR', '대한민국',
 '강의·이론 중심, 전공에 따라 실습', '개인 학습과 팀 과제', '개념, 안내',
 'IT, 반도체, 콘텐츠, 의료', '한국어',
 '국공립 425만 원, 사립 823만 원 (2026)', '지역과 기숙사 여부에 따라 다름',
 '고교 졸업(예정), 수시 또는 정시', '보통 4년', '3월',
 '필요 없음', '국가장학금, 교내 장학금', '해당 없음', '2026-12-29'),
('US', '미국',
 '토론·과제·프로젝트 중심', '팀 활동, 발표, 동아리·연구 참여', '함께, 다양하게',
 '컴퓨터, 경영, 예술, 생명과학', '영어 (TOEFL, IELTS 등)',
 '주립 32,730달러, 사립 46,350달러 (2026-27)', '기숙사·식비 연 약 14,430~16,570달러',
 '고교 성적, 영어 성적, 에세이, 추천서 등 (대학마다 다름)', '보통 4년', '8~9월',
 '학생 비자 (F-1)', '대학별 장학금', '대학 인증 여부 확인 필요', '2026-12-29'),
('DE', '독일',
 '종합대학은 이론, 응용과학대학은 실습 중심', '스스로 계획하는 개인 학습, 세미나', '자율, 깊게 (응용과학대학은 실습)',
 '기계, 자동차, 공학, 자연과학', '학사는 대부분 독일어, 일부 영어 과정',
 '국공립 대부분 무료 (일부 주·대학은 유료), 학기 등록비 약 150~400유로', '비자용 증명 금액 월 992유로 (2027)',
 '일반고는 수능 성적 조건 충족, 직업계고는 별도 조건', '보통 3~4년', '주로 10월',
 '학생 비자 또는 체류 허가', 'DAAD, 재단 장학금', '대학 인정 여부 확인 필요', '2026-12-29');

-- 확인용 조회 예시:
-- SELECT `country_name`, `annual_tuition`, `living_cost` FROM `country_education_comparison`;
