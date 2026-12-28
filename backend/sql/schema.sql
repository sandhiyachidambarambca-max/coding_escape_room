-- Internship Management CRM: Coding Escape Room Module
-- MySQL 8.0+ / MariaDB 10.4+ (XAMPP compatible)

CREATE DATABASE IF NOT EXISTS internship_crm
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE internship_crm;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS company_rewards;
DROP TABLE IF EXISTS student_level_progress;
DROP TABLE IF EXISTS student_level_assignments;
DROP TABLE IF EXISTS student_class_enrollments;
DROP TABLE IF EXISTS class_levels;
DROP TABLE IF EXISTS classes;
DROP TABLE IF EXISTS attempt_submissions;
DROP TABLE IF EXISTS intern_room_attempts;
DROP TABLE IF EXISTS room_stages;
DROP TABLE IF EXISTS escape_rooms;
DROP TABLE IF EXISTS interns;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Internship Students
CREATE TABLE interns (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  intern_code VARCHAR(20) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  college VARCHAR(150) NOT NULL,
  track ENUM('Full-Stack', 'Backend PHP', 'Frontend React', 'DevOps & DB') NOT NULL DEFAULT 'Full-Stack',
  mentor_name VARCHAR(120) NOT NULL,
  batch VARCHAR(60) NOT NULL,
  avatar_color VARCHAR(20) NOT NULL DEFAULT '#10b981',
  status ENUM('Active', 'Under Review', 'Cleared') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Coding Escape Rooms
CREATE TABLE escape_rooms (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_code VARCHAR(24) NOT NULL UNIQUE,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(80) NOT NULL,
  difficulty ENUM('Easy', 'Medium', 'Hard') NOT NULL DEFAULT 'Medium',
  time_limit_mins INT UNSIGNED NOT NULL DEFAULT 30,
  max_hints INT UNSIGNED NOT NULL DEFAULT 3,
  description TEXT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Progressive Stages / Locks inside each Escape Room
CREATE TABLE room_stages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id INT UNSIGNED NOT NULL,
  stage_order INT UNSIGNED NOT NULL,
  stage_title VARCHAR(150) NOT NULL,
  puzzle_type ENUM('Bug Fix', 'Output Trace', 'SQL Repair', 'Security Lock') NOT NULL DEFAULT 'Bug Fix',
  prompt TEXT NOT NULL,
  broken_code TEXT NOT NULL,
  hint_text VARCHAR(255) NOT NULL,
  expected_answer VARCHAR(255) NOT NULL,
  points INT UNSIGNED NOT NULL DEFAULT 100,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_stage_room FOREIGN KEY (room_id) REFERENCES escape_rooms(id) ON DELETE CASCADE,
  UNIQUE KEY uq_room_stage_order (room_id, stage_order)
) ENGINE=InnoDB;

-- 4. Intern Escape Room Attempts (CRM Pipeline Tracking)
CREATE TABLE intern_room_attempts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  intern_id INT UNSIGNED NOT NULL,
  room_id INT UNSIGNED NOT NULL,
  current_stage INT UNSIGNED NOT NULL DEFAULT 1,
  status ENUM('Not Started', 'In Progress', 'Escaped', 'Locked Out') NOT NULL DEFAULT 'Not Started',
  score INT NOT NULL DEFAULT 0,
  hints_used INT UNSIGNED NOT NULL DEFAULT 0,
  elapsed_seconds INT UNSIGNED NOT NULL DEFAULT 0,
  mentor_notes TEXT NULL,
  started_at DATETIME NULL,
  completed_at DATETIME NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_attempt_intern FOREIGN KEY (intern_id) REFERENCES interns(id) ON DELETE CASCADE,
  CONSTRAINT fk_attempt_room FOREIGN KEY (room_id) REFERENCES escape_rooms(id) ON DELETE CASCADE,
  UNIQUE KEY uq_intern_room (intern_id, room_id)
) ENGINE=InnoDB;

-- 5. Stage Submission Audit Log
CREATE TABLE attempt_submissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  attempt_id INT UNSIGNED NOT NULL,
  stage_id INT UNSIGNED NOT NULL,
  submitted_answer VARCHAR(255) NOT NULL,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_sub_attempt FOREIGN KEY (attempt_id) REFERENCES intern_room_attempts(id) ON DELETE CASCADE,
  CONSTRAINT fk_sub_stage FOREIGN KEY (stage_id) REFERENCES room_stages(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Admin-Created Classes (100 Progressive Levels + Company Reward)
CREATE TABLE classes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  class_code VARCHAR(30) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(80) NOT NULL,
  instructor_name VARCHAR(120) NOT NULL,
  batch VARCHAR(60) NOT NULL,
  total_levels INT UNSIGNED NOT NULL DEFAULT 100,
  reward_title VARCHAR(160) NOT NULL,
  reward_type ENUM('PPO Offer', 'Cash Bonus', 'Tech Kit & Swag', 'Certificate & Stipend') NOT NULL DEFAULT 'PPO Offer',
  reward_value VARCHAR(100) NOT NULL,
  company_name VARCHAR(120) NOT NULL DEFAULT 'EscapeOps Tech Pvt Ltd',
  description TEXT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 7. 100 Progressive Levels per Class
CREATE TABLE class_levels (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  class_id INT UNSIGNED NOT NULL,
  level_number INT UNSIGNED NOT NULL,
  tier_name VARCHAR(60) NOT NULL,
  title VARCHAR(160) NOT NULL,
  challenge_type ENUM('Bug Fix', 'Output Trace', 'SQL Repair', 'Security Lock', 'System Design') NOT NULL DEFAULT 'Bug Fix',
  prompt TEXT NOT NULL,
  code_snippet TEXT NOT NULL,
  hint_text VARCHAR(255) NOT NULL,
  expected_answer VARCHAR(255) NOT NULL,
  points INT UNSIGNED NOT NULL DEFAULT 50,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_level_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  UNIQUE KEY uq_class_level (class_id, level_number)
) ENGINE=InnoDB;

-- 8. Student Class Enrollments & Sequential Level Unlock State
CREATE TABLE student_class_enrollments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  intern_id INT UNSIGNED NOT NULL,
  class_id INT UNSIGNED NOT NULL,
  current_level INT UNSIGNED NOT NULL DEFAULT 1,
  completed_levels INT UNSIGNED NOT NULL DEFAULT 0,
  total_score INT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('In Progress', 'Completed') NOT NULL DEFAULT 'In Progress',
  enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_enroll_intern FOREIGN KEY (intern_id) REFERENCES interns(id) ON DELETE CASCADE,
  CONSTRAINT fk_enroll_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  UNIQUE KEY uq_student_class (intern_id, class_id)
) ENGINE=InnoDB;

-- 9. Admin-Assigned Tasks & Levels per Student Enrollment
CREATE TABLE student_level_assignments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  enrollment_id INT UNSIGNED NOT NULL,
  class_id INT UNSIGNED NOT NULL,
  level_id INT UNSIGNED NOT NULL,
  level_number INT UNSIGNED NOT NULL,
  task_title VARCHAR(160) NOT NULL,
  task_type VARCHAR(40) NOT NULL DEFAULT 'Bug Fix',
  task_prompt TEXT NOT NULL,
  code_snippet TEXT NOT NULL,
  hint_text VARCHAR(255) NOT NULL,
  expected_answer VARCHAR(255) NOT NULL,
  points INT UNSIGNED NOT NULL DEFAULT 50,
  due_date DATE NULL,
  assigned_by VARCHAR(120) NOT NULL DEFAULT 'Admin',
  status ENUM('Assigned', 'Completed') NOT NULL DEFAULT 'Assigned',
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  CONSTRAINT fk_assign_enroll FOREIGN KEY (enrollment_id) REFERENCES student_class_enrollments(id) ON DELETE CASCADE,
  CONSTRAINT fk_assign_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  CONSTRAINT fk_assign_level FOREIGN KEY (level_id) REFERENCES class_levels(id) ON DELETE CASCADE,
  UNIQUE KEY uq_enroll_level_assign (enrollment_id, level_number)
) ENGINE=InnoDB;

-- 10. Individual Completed Level History (1..100)
CREATE TABLE student_level_progress (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  enrollment_id INT UNSIGNED NOT NULL,
  level_id INT UNSIGNED NOT NULL,
  level_number INT UNSIGNED NOT NULL,
  submitted_answer VARCHAR(255) NOT NULL,
  points_earned INT UNSIGNED NOT NULL DEFAULT 50,
  verified_by ENUM('Student', 'Admin') NOT NULL DEFAULT 'Student',
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_prog_enroll FOREIGN KEY (enrollment_id) REFERENCES student_class_enrollments(id) ON DELETE CASCADE,
  CONSTRAINT fk_prog_level FOREIGN KEY (level_id) REFERENCES class_levels(id) ON DELETE CASCADE,
  UNIQUE KEY uq_enrollment_level (enrollment_id, level_number)
) ENGINE=InnoDB;

-- 10. Company Rewards Unlocked Upon Completing All 100 Levels
CREATE TABLE company_rewards (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reward_code VARCHAR(36) NOT NULL UNIQUE,
  enrollment_id INT UNSIGNED NOT NULL UNIQUE,
  intern_id INT UNSIGNED NOT NULL,
  class_id INT UNSIGNED NOT NULL,
  company_name VARCHAR(120) NOT NULL,
  reward_title VARCHAR(160) NOT NULL,
  reward_type ENUM('PPO Offer', 'Cash Bonus', 'Tech Kit & Swag', 'Certificate & Stipend') NOT NULL DEFAULT 'PPO Offer',
  reward_value VARCHAR(100) NOT NULL,
  status ENUM('Unlocked - Pending Approval', 'Approved', 'Dispatched') NOT NULL DEFAULT 'Unlocked - Pending Approval',
  company_notes TEXT NULL,
  approved_by VARCHAR(120) NULL,
  unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  issued_at DATETIME NULL,
  CONSTRAINT fk_reward_enroll FOREIGN KEY (enrollment_id) REFERENCES student_class_enrollments(id) ON DELETE CASCADE,
  CONSTRAINT fk_reward_intern FOREIGN KEY (intern_id) REFERENCES interns(id) ON DELETE CASCADE,
  CONSTRAINT fk_reward_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- SEED DATA
-- ============================================================

INSERT INTO interns (intern_code, full_name, email, college, track, mentor_name, batch, avatar_color, status) VALUES
('INT-2026-01', 'Kavya Ramanathan', 'kavya.r@interns.dev', 'Anna University CEG', 'Full-Stack', 'Arjun Mehta', 'Winter-2026-A', '#10b981', 'Cleared'),
('INT-2026-02', 'Rohan Deshmukh', 'rohan.d@interns.dev', 'PSG Tech Coimbatore', 'Backend PHP', 'Priya Nair', 'Winter-2026-A', '#06b6d4', 'Active'),
('INT-2026-03', 'Sneha Krishnan', 'sneha.k@interns.dev', 'NIT Trichy', 'Frontend React', 'Arjun Mehta', 'Winter-2026-A', '#8b5cf6', 'Cleared'),
('INT-2026-04', 'Vikramaditya S', 'vikram.s@interns.dev', 'VIT Vellore', 'DevOps & DB', 'Karthik Raja', 'Winter-2026-A', '#f59e0b', 'Under Review'),
('INT-2026-05', 'Ananya Subramanian', 'ananya.s@interns.dev', 'SSN College of Engg', 'Full-Stack', 'Priya Nair', 'Winter-2026-B', '#ec4899', 'Active'),
('INT-2026-06', 'Harish Balaji', 'harish.b@interns.dev', 'MIT Chromepet', 'Backend PHP', 'Karthik Raja', 'Winter-2026-B', '#3b82f6', 'Active'),
('INT-2026-07', 'Divya Bharathi', 'divya.b@interns.dev', 'Thiagarajar College', 'Frontend React', 'Arjun Mehta', 'Winter-2026-B', '#14b8a6', 'Active'),
('INT-2026-08', 'Pranav Kulkarni', 'pranav.k@interns.dev', 'SRM Institute', 'Full-Stack', 'Priya Nair', 'Winter-2026-B', '#f97316', 'Under Review');

INSERT INTO escape_rooms (room_code, title, category, difficulty, time_limit_mins, max_hints, description, is_active) VALUES
('ROOM-AUTH-01', 'Vault 401: The Broken JWT Gate', 'API & PHP Security', 'Medium', 25, 3, 'An intern accidentally pushed a flawed PHP auth guard to staging. Crack all 3 security & logic locks to restore access before the token expires.', 1),
('ROOM-REACT-02', 'Loop Trap: Infinite Re-Render Lab', 'React State & Hooks', 'Easy', 20, 3, 'The internship dashboard froze in production due to hook misuse. Trace the state bugs and unlock each React console seal.', 1),
('ROOM-SQL-03', 'Deadlock Chamber: Payroll Query Panic', 'MySQL & Indexing', 'Hard', 35, 3, 'A reporting query is returning wrong totals and locking rows. Repair the SQL clauses and isolation logic to escape the DB chamber.', 1),
('ROOM-ASYNC-04', 'Race Corridor: Checkout Ghost', 'Full-Stack Concurrency', 'Medium', 30, 3, 'Double-clicks are creating duplicate internship stipends. Identify the race condition, idempotency key, and status guard.', 1);

-- Stages for ROOM 1 (Vault 401)
INSERT INTO room_stages (room_id, stage_order, stage_title, puzzle_type, prompt, broken_code, hint_text, expected_answer, points) VALUES
(1, 1, 'Lock 1: Weak Comparison Bypass', 'Security Lock',
 'In PHP 8, what strict operator replaces == to prevent type-juggling bypass when comparing $inputToken and $validToken?',
 "if ($_POST['token'] == $validToken) {\n  grantAccess();\n}",
 'Think about strict identity comparison (value AND type) in PHP.',
 '===', 100),
(1, 2, 'Lock 2: Missing HTTP Status Code', 'Bug Fix',
 'When an expired JWT is rejected by the API middleware, which exact 3-digit HTTP status code must be returned?',
 "http_response_code(200);\necho json_encode(['error' => 'Token expired']);",
 'Unauthorized client authentication failure uses 40x.',
 '401', 120),
(1, 3, 'Lock 3: Header Extraction Trace', 'Output Trace',
 'Given Authorization header "Bearer agy_9912", what does explode(" ", $header)[1] evaluate to?',
 "$header = 'Bearer agy_9912';\n$parts = explode(' ', $header);\necho $parts[1];",
 'explode splits by space; index 0 is Bearer.',
 'agy_9912', 150);

-- Stages for ROOM 2 (Loop Trap)
INSERT INTO room_stages (room_id, stage_order, stage_title, puzzle_type, prompt, broken_code, hint_text, expected_answer, points) VALUES
(2, 1, 'Seal 1: Missing Dependency Array', 'Bug Fix',
 'The useEffect below triggers an infinite fetch loop. What exact syntax should be added as the second argument so it runs only once on mount?',
 "useEffect(() => {\n  fetchInterns();\n});",
 'Pass an empty dependency array.',
 '[]', 100),
(2, 2, 'Seal 2: Stale State Counter', 'Output Trace',
 'If count starts at 0 and onClick calls setCount(count + 1) twice in the same render without functional updater, what value is rendered after 1 click?',
 "const [count, setCount] = useState(0);\nfunction handleClick() {\n  setCount(count + 1);\n  setCount(count + 1);\n}",
 'Both calls close over count = 0.',
 '1', 120),
(2, 3, 'Seal 3: List Key Prop', 'Bug Fix',
 'Which React prop name must be uniquely supplied on mapped <tr> elements to prevent state mix-ups?',
 "{interns.map((intern) => (\n  <tr><td>{intern.name}</td></tr>\n))}",
 'Three-letter prop name used by React reconciliation.',
 'key', 100);

-- Stages for ROOM 3 (Deadlock Chamber)
INSERT INTO room_stages (room_id, stage_order, stage_title, puzzle_type, prompt, broken_code, hint_text, expected_answer, points) VALUES
(3, 1, 'Gate 1: Aggregate Filter Keyword', 'SQL Repair',
 'Which SQL clause replaces WHERE when filtering groups after GROUP BY intern_id HAVING count > 2?',
 "SELECT intern_id, COUNT(*) AS c\nFROM attempt_submissions\nGROUP BY intern_id\nWHERE c > 2;",
 'Clause used specifically to filter aggregated groups.',
 'HAVING', 120),
(3, 2, 'Gate 2: NULL Check Trap', 'SQL Repair',
 'In MySQL, `WHERE completed_at = NULL` always returns 0 rows. What two-word operator fixes it?',
 "SELECT * FROM intern_room_attempts\nWHERE completed_at = NULL;",
 'Standard SQL null-check operator.',
 'IS NULL', 120),
(3, 3, 'Gate 3: Transaction Rollback', 'Bug Fix',
 'Inside a PDO transaction try/catch block, which PDO method undoes partial writes inside the catch block?',
 "try {\n  $pdo->beginTransaction();\n  // queries\n  $pdo->commit();\n} catch (Exception $e) {\n  $pdo->___();\n}",
 'CamelCase PDO method name (no parentheses needed).',
 'rollBack', 160);

-- Stages for ROOM 4 (Race Corridor)
INSERT INTO room_stages (room_id, stage_order, stage_title, puzzle_type, prompt, broken_code, hint_text, expected_answer, points) VALUES
(4, 1, 'Door 1: HTTP Idempotency Method', 'Security Lock',
 'Which HTTP status code (3 digits) is standard when rejecting a duplicate concurrent submission conflict?',
 "// Duplicate attempt detected for same intern + room\nhttp_response_code(???);",
 '409 means Conflict.',
 '409', 120),
(4, 2, 'Door 2: Unique DB Constraint', 'SQL Repair',
 'Which SQL constraint keyword guarantees one intern cannot have two rows for the same room_id?',
 "ALTER TABLE intern_room_attempts\nADD ______ KEY uq_intern_room (intern_id, room_id);",
 'Uppercase SQL constraint keyword.',
 'UNIQUE', 120),
(4, 3, 'Door 3: React Button Guard', 'Bug Fix',
 'Which boolean HTML button attribute prevents double-submit while `isSubmitting` is true?',
 "<button onClick={submitStage}>Submit Lock</button>",
 'Standard HTML attribute on <button>.',
 'disabled', 110);

-- Attempts (CRM Pipeline)
INSERT INTO intern_room_attempts (intern_id, room_id, current_stage, status, score, hints_used, elapsed_seconds, mentor_notes, started_at, completed_at) VALUES
(1, 1, 3, 'Escaped', 370, 0, 742, 'Solved all 3 PHP auth locks cleanly without hints. Ready for backend sprint.', DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY)),
(1, 2, 3, 'Escaped', 300, 1, 515, 'Fast React debugging. Minor hint on stale closure.', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 1, 2, 'In Progress', 100, 1, 610, 'Cleared strict comparison lock; currently inspecting 401 middleware.', DATE_SUB(NOW(), INTERVAL 3 HOUR), NULL),
(3, 2, 3, 'Escaped', 320, 0, 480, 'Top time in React Loop Trap. Recommended for UI component ownership.', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY)),
(4, 3, 1, 'Locked Out', 0, 3, 2100, 'Timed out on HAVING vs WHERE stage; scheduled 1-on-1 SQL review.', DATE_SUB(NOW(), INTERVAL 5 HOUR), NULL),
(5, 1, 3, 'Escaped', 330, 2, 920, 'Solid persistence and clean reasoning on explode() output.', DATE_SUB(NOW(), INTERVAL 6 HOUR), DATE_SUB(NOW(), INTERVAL 6 HOUR)),
(6, 3, 2, 'In Progress', 120, 0, 890, 'Strong SQL fundamentals so far.', DATE_SUB(NOW(), INTERVAL 1 HOUR), NULL),
(7, 2, 1, 'Not Started', 0, 0, 0, 'Assigned for today afternoon evaluation.', NULL, NULL),
(8, 4, 1, 'In Progress', 120, 1, 540, 'Working through unique constraint lock.', DATE_SUB(NOW(), INTERVAL 40 MINUTE), NULL);

INSERT INTO attempt_submissions (attempt_id, stage_id, submitted_answer, is_correct) VALUES
(1, 1, '===', 1),
(1, 2, '401', 1),
(1, 3, 'agy_9912', 1),
(3, 1, '==', 0),
(3, 1, '===', 1),
(4, 4, '[]', 1),
(4, 5, '1', 1),
(4, 6, 'key', 1),
(5, 7, 'FILTER', 0),
(5, 7, 'GROUP', 0),
(7, 7, 'HAVING', 1);
