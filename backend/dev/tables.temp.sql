-- 임시 파일: 팀의 schema.sql 이 올라오기 전에 로그인과 홈을 돌려 보려고 만든 표.
-- 팀 schema.sql 이 들어오면 지우고, 이름이 다르면 backend/README.md 의 마지막 항목을 보고 SQL 만 맞춘다.
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  google_sub VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT '구글 계정 고유 번호. 이메일은 바뀔 수 있어 이 값으로 찾는다',
  email VARCHAR(320) NOT NULL,
  name VARCHAR(50) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_google_sub (google_sub)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS user_consents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  consent_type ENUM('age_14', 'terms', 'privacy') NOT NULL,
  version VARCHAR(20) NOT NULL,
  agreed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_consents (user_id, consent_type, version),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  expires_at DATETIME NOT NULL,
  UNIQUE KEY uq_refresh_tokens_hash (token_hash),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  grade VARCHAR(4) NOT NULL,
  worry VARCHAR(60) NOT NULL DEFAULT '',
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS user_fields (
  user_id BIGINT UNSIGNED NOT NULL,
  field VARCHAR(20) NOT NULL,
  position TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, field),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS saved_items (
  user_id BIGINT UNSIGNED NOT NULL,
  type ENUM('careers', 'courses', 'programs') NOT NULL,
  item_id VARCHAR(40) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, type, item_id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 테스트 한 번이 한 줄. 끝난 결과는 문항이나 채점이 바뀌어도 그대로 보이도록 통째로 보관한다.
CREATE TABLE IF NOT EXISTS test_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  test_version SMALLINT UNSIGNED NOT NULL,
  result JSON NULL COMMENT 'NULL 이면 아직 하는 중',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL COMMENT 'UTC',
  KEY idx_test_sessions_user (user_id, test_version, id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS test_answers (
  session_id BIGINT UNSIGNED NOT NULL,
  question_id VARCHAR(8) NOT NULL,
  answer VARCHAR(40) NOT NULL COMMENT '고른 값. 셋 중 고르기는 "가장 중요,덜 중요"',
  answered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id, question_id),
  FOREIGN KEY (session_id) REFERENCES test_sessions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS activity_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  action ENUM('view', 'apply_click', 'save', 'unsave', 'test_start', 'test_complete') NOT NULL,
  target_type ENUM('careers', 'courses', 'programs', 'test') NOT NULL,
  target_id VARCHAR(40) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_activity_logs_user (user_id, action, id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
