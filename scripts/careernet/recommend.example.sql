-- 추천 조회 예시. 첫 줄의 점수를 학생의 점수(0~100)로 바꿔 실행한다.
SET @scores = '{"만들기":92,"탐구하기":75,"표현하기":40,"돕기":33,"이끌기":25,"정리하기":30,"다루는 힘":83,"분석하는 힘":58,"표현하는 힘":40,"공감하는 힘":67,"이끄는 힘":30,"챙기는 힘":35}';

-- 1) 맞는 정도 60 이상인 직업·전공. 숫자는 학생에게 보여주지 않는다.
SELECT c.id, c.type, c.name,
       ROUND(SUM(t.weight * JSON_EXTRACT(@scores, CONCAT('$."', t.trait, '"'))) / SUM(t.weight)) AS fit
FROM careers c JOIN career_traits t ON t.career_id = c.id
GROUP BY c.id, c.type, c.name
HAVING fit >= 60
ORDER BY fit DESC, c.id
LIMIT 10;

-- 2) 고른 직업(번호 예: 1)과 이어지는 전공
SELECT m.id, m.name FROM career_relations r JOIN careers m ON m.id = r.major_id WHERE r.job_id = 1;

-- 3) 관심 영역에 맞는 프로그램. 학습 환경이 겹치는 것, 마감이 가까운 것이 먼저. 마감된 것은 뺀다.
SELECT y.id, y.name, y.application_deadline, COUNT(DISTINCT e.tag) AS env_match
FROM youth_opportunities y
JOIN program_traits pt ON pt.program_id = y.id AND pt.trait IN ('만들기','탐구하기')
LEFT JOIN program_env_tags e ON e.program_id = y.id AND e.tag IN ('함께','실습','깊게')
WHERE y.application_deadline >= CURDATE()
GROUP BY y.id, y.name, y.application_deadline
ORDER BY env_match DESC, y.application_deadline, y.id;

-- 4) 고른 직업·전공과 이어지는 프로그램
SELECT y.id, y.name, c.name AS career
FROM program_careers p JOIN youth_opportunities y ON y.id = p.program_id JOIN careers c ON c.id = p.career_id
WHERE c.name = '모바일앱개발자';
