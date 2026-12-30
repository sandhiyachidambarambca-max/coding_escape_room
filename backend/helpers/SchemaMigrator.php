<?php

declare(strict_types=1);

require_once __DIR__ . '/LevelGenerator.php';

class SchemaMigrator
{
    private static bool $checked = false;

    public static function ensure(PDO $pdo): void
    {
        if (self::$checked) {
            return;
        }
        self::$checked = true;

        $exists = $pdo->query("SHOW TABLES LIKE 'classes'")->fetchColumn();
        if ($exists === false) {
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS classes (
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
            ");

            $pdo->exec("
                CREATE TABLE IF NOT EXISTS class_levels (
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
            ");

            $pdo->exec("
                CREATE TABLE IF NOT EXISTS student_class_enrollments (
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
            ");

            $pdo->exec("
                CREATE TABLE IF NOT EXISTS student_level_progress (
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
            ");

            $pdo->exec("
                CREATE TABLE IF NOT EXISTS company_rewards (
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
            ");
        }

        LevelGenerator::seedDefaultClassesIfEmpty($pdo);

        $assignExists = $pdo->query("SHOW TABLES LIKE 'student_level_assignments'")->fetchColumn();
        if ($assignExists === false) {
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS student_level_assignments (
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
            ");

            // Backfill assignments for existing enrollments up to their current_level
            $pdo->exec("
                INSERT IGNORE INTO student_level_assignments
                    (enrollment_id, class_id, level_id, level_number, task_title, task_type, task_prompt, code_snippet, hint_text, expected_answer, points, assigned_by, status, completed_at)
                SELECT
                    e.id,
                    e.class_id,
                    cl.id,
                    cl.level_number,
                    cl.title,
                    cl.challenge_type,
                    cl.prompt,
                    cl.code_snippet,
                    cl.hint_text,
                    cl.expected_answer,
                    cl.points,
                    'Admin',
                    IF(cl.level_number <= e.completed_levels, 'Completed', 'Assigned'),
                    IF(cl.level_number <= e.completed_levels, NOW(), NULL)
                FROM student_class_enrollments e
                INNER JOIN class_levels cl
                    ON cl.class_id = e.class_id AND cl.level_number <= e.current_level
            ");
        }

        // Level Packs ("What students will play") + link column on classes ("Who will play")
        $colCheck = $pdo->query("SHOW COLUMNS FROM classes LIKE 'level_pack_id'")->fetchColumn();
        if ($colCheck === false) {
            $pdo->exec('ALTER TABLE classes ADD COLUMN level_pack_id INT UNSIGNED NULL AFTER batch');
        }

        $packsExist = $pdo->query("SHOW TABLES LIKE 'level_packs'")->fetchColumn();
        if ($packsExist === false) {
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS level_packs (
                  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                  pack_code VARCHAR(32) NOT NULL UNIQUE,
                  title VARCHAR(160) NOT NULL,
                  category VARCHAR(80) NOT NULL,
                  total_levels INT UNSIGNED NOT NULL DEFAULT 100,
                  description TEXT NOT NULL,
                  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB;
            ");

            $pdo->exec("
                CREATE TABLE IF NOT EXISTS level_pack_items (
                  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                  pack_id INT UNSIGNED NOT NULL,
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
                  CONSTRAINT fk_pack_item_pack FOREIGN KEY (pack_id) REFERENCES level_packs(id) ON DELETE CASCADE,
                  UNIQUE KEY uq_pack_level (pack_id, level_number)
                ) ENGINE=InnoDB;
            ");
        }

        LevelGenerator::seedDefaultLevelPacksIfEmpty($pdo);

        // Reward Catalog (XP Points, Badges, Trophies, Certificates) managed by Admin
        $catExist = $pdo->query("SHOW TABLES LIKE 'reward_catalog'")->fetchColumn();
        if ($catExist === false) {
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS reward_catalog (
                  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                  category ENUM('XP', 'Badge', 'Trophy', 'Certificate') NOT NULL DEFAULT 'Badge',
                  title VARCHAR(160) NOT NULL,
                  description VARCHAR(255) NOT NULL DEFAULT '',
                  reward_value VARCHAR(100) NOT NULL DEFAULT '+500 Bonus XP',
                  required_level INT UNSIGNED NOT NULL DEFAULT 25,
                  color VARCHAR(20) NOT NULL DEFAULT '#22d3ee',
                  is_active TINYINT(1) NOT NULL DEFAULT 1,
                  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB;
            ");

            $pdo->exec("
                INSERT INTO reward_catalog (category, title, description, reward_value, required_level, color) VALUES
                ('XP', 'Foundations Clear (L25)', 'Bonus XP unlocked at Level 25 checkpoint', '+500 Bonus XP', 25, '#22d3ee'),
                ('XP', 'Frontend Mastery (L50)', 'Bonus XP unlocked at Level 50 checkpoint', '+1,000 Bonus XP', 50, '#8b5cf6'),
                ('XP', 'Backend & SQL Vault (L75)', 'Bonus XP unlocked at Level 75 checkpoint', '+1,500 Bonus XP', 75, '#d946ef'),
                ('XP', 'Final Boss 100/100', 'Grand bonus XP upon clearing all 100 levels', '+3,000 Bonus XP', 100, '#fbbf24'),
                ('Badge', 'Arena Initiate', 'Joined the 100-Level Arena', 'Starter Badge', 0, '#22d3ee'),
                ('Badge', 'First Lock Cracked', 'Cleared Level 1 coding challenge', 'Level 1 Badge', 1, '#34d399'),
                ('Badge', 'Citadel Striker', 'Cleared 25+ coding levels', 'Tier 1 Badge', 25, '#8b5cf6'),
                ('Badge', 'Neon Grid Pro', 'Cleared 50+ coding levels', 'Tier 2 Badge', 50, '#06b6d4'),
                ('Badge', 'Vault Architect', 'Cleared 75+ coding levels', 'Tier 3 Badge', 75, '#d946ef'),
                ('Badge', '100-Level Legend', 'Cleared All 100 coding levels', 'Master Badge', 100, '#fbbf24'),
                ('Trophy', 'Zone 1 Citadel Cup', 'Awarded for conquering Zone 1', 'Bronze Cup', 25, '#22d3ee'),
                ('Trophy', 'SQL Vault Trophy', 'Awarded for mastering Backend & SQL', 'Silver Cup', 75, '#8b5cf6'),
                ('Trophy', 'Grandmaster 100 Cup', 'Awarded to 100/100 Champions', 'Gold Cup', 100, '#fbbf24'),
                ('Certificate', 'Foundations Coding Certificate', 'Verified certificate at 25 Levels', 'Verified PDF', 25, '#22d3ee'),
                ('Certificate', 'Full-Stack Mastery Certificate', 'Official completion certificate at 100 Levels', 'PPO + Certificate', 100, '#d946ef')
            ");
        }

        $claimsExist = $pdo->query("SHOW TABLES LIKE 'student_bonus_claims'")->fetchColumn();
        if ($claimsExist === false) {
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS student_bonus_claims (
                  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                  enrollment_id INT UNSIGNED NOT NULL,
                  catalog_id INT UNSIGNED NOT NULL,
                  bonus_xp INT UNSIGNED NOT NULL DEFAULT 500,
                  claimed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                  CONSTRAINT fk_bonus_enroll FOREIGN KEY (enrollment_id) REFERENCES student_class_enrollments(id) ON DELETE CASCADE,
                  UNIQUE KEY uq_enroll_bonus (enrollment_id, catalog_id)
                ) ENGINE=InnoDB;
            ");
        }

        // Ensure interns.track supports arbitrary domain names instead of legacy 4-value ENUM
        $trackCol = $pdo->query("SHOW COLUMNS FROM interns LIKE 'track'")->fetch();
        if ($trackCol && stripos((string) ($trackCol['Type'] ?? ''), 'enum') === 0) {
            $pdo->exec("ALTER TABLE interns MODIFY COLUMN track VARCHAR(80) NOT NULL DEFAULT 'Pending Domain'");
        }

        // Student Domain Selection & Admin Approval Workflow columns on interns
        $domCol = $pdo->query("SHOW COLUMNS FROM interns LIKE 'requested_domain'")->fetchColumn();
        if ($domCol === false) {
            $pdo->exec("
                ALTER TABLE interns
                ADD COLUMN requested_domain VARCHAR(80) NULL AFTER track,
                ADD COLUMN domain_status ENUM('not_selected', 'pending', 'approved', 'rejected') NOT NULL DEFAULT 'not_selected' AFTER requested_domain,
                ADD COLUMN domain_requested_at DATETIME NULL AFTER domain_status,
                ADD COLUMN domain_approved_at DATETIME NULL AFTER domain_requested_at
            ");

            // Backfill already-enrolled seeded interns so existing cohorts remain approved & playable
            $pdo->exec("
                UPDATE interns i
                SET
                    i.requested_domain = i.track,
                    i.domain_status = 'approved',
                    i.domain_approved_at = NOW()
                WHERE EXISTS (
                    SELECT 1 FROM student_class_enrollments e WHERE e.intern_id = i.id
                )
            ");
        }

        // Rename legacy seeded intern names to fresh names & courses cleanly (preserving added students & completed progress)
        $hasOldSeed = $pdo->query("SELECT id FROM interns WHERE intern_code = 'INT-2026-01' AND full_name = 'Kavya Ramanathan' LIMIT 1")->fetchColumn();
        if ($hasOldSeed !== false) {
            $renames = [
                ['INT-2026-01', 'Aarav Natarajan', 'aarav.n@interns.dev', 'Java'],
                ['INT-2026-02', 'Meera Sundaram', 'meera.s@interns.dev', 'Python'],
                ['INT-2026-03', 'Karthik Subhash', 'karthik.s@interns.dev', 'React.js'],
                ['INT-2026-04', 'Nandhini Raj', 'nandhini.r@interns.dev', 'DevOps'],
                ['INT-2026-05', 'Siddharth Menon', 'siddharth.m@interns.dev', 'Data Science'],
                ['INT-2026-06', 'Pooja Venkatesh', 'pooja.v@interns.dev', 'Python'],
                ['INT-2026-07', 'Deepak Raghuraman', 'deepak.r@interns.dev', 'AI'],
                ['INT-2026-08', 'Ishwarya Baskar', 'ishwarya.b@interns.dev', 'Machine Learning'],
            ];
            $updIntern = $pdo->prepare("
                UPDATE interns
                SET full_name = :name,
                    email = :email,
                    track = :track,
                    requested_domain = :dom,
                    domain_status = 'approved',
                    domain_approved_at = COALESCE(domain_approved_at, NOW())
                WHERE intern_code = :code
            ");
            foreach ($renames as [$code, $name, $email, $dom]) {
                $updIntern->execute([
                    ':name' => $name,
                    ':email' => $email,
                    ':track' => $dom,
                    ':dom' => $dom,
                    ':code' => $code,
                ]);
            }
        }

        // Convert legacy Backend PHP / Full-Stack classes & packs to user's domain courses (Python, Java, Web Development)
        $legacyClasses = $pdo->query("
            SELECT id, class_code, category
            FROM classes
            WHERE category IN ('Backend PHP', 'Full-Stack')
        ")->fetchAll();
        foreach ($legacyClasses as $lc) {
            $cid = (int) $lc['id'];
            if ($lc['category'] === 'Backend PHP') {
                $newDomain = 'Python';
                $newTitle = 'Python Engineering & Automation (100 Levels)';
                $newCode = ($lc['class_code'] === 'CLS-BE-100') ? 'CLS-PY-100' : $lc['class_code'];
                $newDesc = '100 sequential Python debugging, generators, async workflows, and FastAPI challenges.';
            } elseif ($lc['class_code'] === 'CLS-003-100') {
                $newDomain = 'Web Development';
                $newTitle = 'Web Development Mastery (100 Levels)';
                $newCode = $lc['class_code'];
                $newDesc = '100 sequential HTML5, CSS Grid, Fetch API, XSS security, and Service Worker challenges.';
            } else {
                $newDomain = 'Java';
                $newTitle = 'Java Enterprise Engineering (100 Levels)';
                $newCode = ($lc['class_code'] === 'CLS-FS-100') ? 'CLS-JAVA-100' : $lc['class_code'];
                $newDesc = 'Progressive 100-level Java coding curriculum from JVM basics to Collections, Spring Boot REST, and concurrency.';
            }
            $pdo->prepare("
                UPDATE classes
                SET class_code = :cc, title = :t, category = :cat, description = :d
                WHERE id = :id
            ")->execute([
                ':cc' => $newCode,
                ':t' => $newTitle,
                ':cat' => $newDomain,
                ':d' => $newDesc,
                ':id' => $cid,
            ]);
            LevelGenerator::regenerateDomainForClass($pdo, $cid, $newDomain);
        }

        $legacyPacks = $pdo->query("
            SELECT id, pack_code, category
            FROM level_packs
            WHERE category IN ('Backend PHP', 'Full-Stack')
        ")->fetchAll();
        foreach ($legacyPacks as $lp) {
            $pid = (int) $lp['id'];
            if ($lp['category'] === 'Backend PHP') {
                $pDomain = 'Python';
                $pTitle = 'Python 100 Coding Levels';
                $pCode = ($lp['pack_code'] === 'PACK-BE-100') ? 'PACK-PY-100' : $lp['pack_code'];
                $pDesc = '100 Python debugging, generators, decorators, asyncio, and FastAPI escape engineering levels.';
            } else {
                $pDomain = 'Java';
                $pTitle = 'Java 100 Coding Levels';
                $pCode = ($lp['pack_code'] === 'PACK-FS-100') ? 'PACK-JAVA-100' : $lp['pack_code'];
                $pDesc = '100 sequential Java challenges covering Core Java, OOP, Streams, Spring Boot, and JVM scale bosses.';
            }
            $pdo->prepare("
                UPDATE level_packs
                SET pack_code = :pc, title = :t, category = :cat, description = :d
                WHERE id = :id
            ")->execute([
                ':pc' => $pCode,
                ':t' => $pTitle,
                ':cat' => $pDomain,
                ':d' => $pDesc,
                ':id' => $pid,
            ]);
            LevelGenerator::regenerateDomainForPack($pdo, $pid, $pDomain);
        }

        // Normalize any leftover legacy student track labels to the 9 domains
        $pdo->exec("UPDATE interns SET track = 'Python', requested_domain = IF(requested_domain = 'Backend PHP', 'Python', requested_domain) WHERE track = 'Backend PHP'");
        $pdo->exec("UPDATE interns SET track = 'Java', requested_domain = IF(requested_domain = 'Full-Stack', 'Java', requested_domain) WHERE track = 'Full-Stack'");
        $pdo->exec("UPDATE interns SET track = 'React.js', requested_domain = IF(requested_domain = 'Frontend React', 'React.js', requested_domain) WHERE track = 'Frontend React'");
        $pdo->exec("UPDATE interns SET track = 'DevOps', requested_domain = IF(requested_domain = 'DevOps & DB', 'DevOps', requested_domain) WHERE track = 'DevOps & DB'");

        // Track very first domain selection timestamp for 2-day (48-hour) domain change window
        $firstDomCol = $pdo->query("SHOW COLUMNS FROM interns LIKE 'first_domain_chosen_at'")->fetchColumn();
        if ($firstDomCol === false) {
            $pdo->exec("ALTER TABLE interns ADD COLUMN first_domain_chosen_at DATETIME NULL AFTER domain_approved_at");
            $pdo->exec("
                UPDATE interns
                SET first_domain_chosen_at = COALESCE(domain_requested_at, domain_approved_at, NOW())
                WHERE first_domain_chosen_at IS NULL
                  AND requested_domain IS NOT NULL
                  AND requested_domain <> ''
            ");
        }
    }
}
