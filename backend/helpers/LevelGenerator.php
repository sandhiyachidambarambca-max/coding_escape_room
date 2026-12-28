<?php

declare(strict_types=1);

class LevelGenerator
{
    /**
     * Progressive challenge templates grouped by 4 tiers (25 levels each -> 100 levels total).
     */
    private static function getTemplates(): array
    {
        return [
            // Tier 1: Foundations & Logic (Levels 1-25)
            1 => [
                [
                    'title' => 'Strict Identity Operator',
                    'type' => 'Security Lock',
                    'prompt' => 'Which PHP operator checks both value AND type to avoid "0" == false bugs?',
                    'code' => "\$input = '0';\nif (\$input ___ 0) { /* strict match */ }",
                    'hint' => 'Three characters: equals signs.',
                    'answer' => '===',
                ],
                [
                    'title' => 'Array First Index',
                    'type' => 'Output Trace',
                    'prompt' => 'Given $levels = ["L1", "L2", "L3"], what index accesses "L1"?',
                    'code' => "\$levels = ['L1', 'L2', 'L3'];\necho \$levels[___];",
                    'hint' => 'Zero-based indexing.',
                    'answer' => '0',
                ],
                [
                    'title' => 'Const Reassignment Error',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which JavaScript keyword should replace `const` when a variable like `level` must be reassigned?',
                    'code' => "const level = 1;\nlevel = level + 1;",
                    'hint' => 'Three-letter block-scoped mutable variable keyword.',
                    'answer' => 'let',
                ],
                [
                    'title' => 'String Length Property',
                    'type' => 'Output Trace',
                    'prompt' => 'What is the output of `"CRM".length` in JavaScript?',
                    'code' => "console.log('CRM'.length);",
                    'hint' => 'Count the characters in CRM.',
                    'answer' => '3',
                ],
                [
                    'title' => 'PHP Variable Prefix',
                    'type' => 'Bug Fix',
                    'prompt' => 'What single symbol must precede every PHP variable name?',
                    'code' => "score = 100;\necho score;",
                    'hint' => 'Standard PHP sigil character.',
                    'answer' => '$',
                ],
                [
                    'title' => 'Boolean Negation',
                    'type' => 'Output Trace',
                    'prompt' => 'What does `!false` evaluate to in JavaScript and PHP?',
                    'code' => "const unlocked = !false;",
                    'hint' => 'Opposite of false.',
                    'answer' => 'true',
                ],
                [
                    'title' => 'JSON Parse Method',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which `JSON` method converts a JSON string into a JavaScript object?',
                    'code' => "const obj = JSON.___('{\"level\":1}');",
                    'hint' => 'Opposite of stringify.',
                    'answer' => 'parse',
                ],
            ],
            // Tier 2: Frontend & React Mastery (Levels 26-50)
            2 => [
                [
                    'title' => 'Mount-Only Effect',
                    'type' => 'Bug Fix',
                    'prompt' => 'Pass what exact syntax as the second argument of `useEffect` so it runs only once on mount?',
                    'code' => "useEffect(() => {\n  loadLevels();\n});",
                    'hint' => 'Empty dependency array.',
                    'answer' => '[]',
                ],
                [
                    'title' => 'List Reconciliation Prop',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which React prop name must be unique on mapped list items?',
                    'code' => "{levels.map((lvl) => (\n  <div ___={lvl.id}>{lvl.title}</div>\n))}",
                    'hint' => 'Three-letter prop name.',
                    'answer' => 'key',
                ],
                [
                    'title' => 'State Hook Name',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which React hook creates local reactive state in a function component?',
                    'code' => "const [level, setLevel] = ___(1);",
                    'hint' => 'Starts with useS...',
                    'answer' => 'useState',
                ],
                [
                    'title' => 'Prevent Form Reload',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which method on event `e` stops default HTML form submission refresh?',
                    'code' => "function onSubmit(e) {\n  e.___();\n}",
                    'hint' => 'prevent + Default',
                    'answer' => 'preventDefault',
                ],
                [
                    'title' => 'Button Double-Submit Guard',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which HTML button attribute prevents clicking while `saving` is true?',
                    'code' => "<button ___={saving}>Submit Level</button>",
                    'hint' => 'Standard HTML attribute for inactive buttons.',
                    'answer' => 'disabled',
                ],
                [
                    'title' => 'Fetch Response JSON',
                    'type' => 'Output Trace',
                    'prompt' => 'Which method on a Fetch `Response` parses the body as JSON?',
                    'code' => "const res = await fetch('/api/classes');\nconst data = await res.___();",
                    'hint' => '4-letter lowercase method.',
                    'answer' => 'json',
                ],
                [
                    'title' => 'Conditional CSS Class',
                    'type' => 'Output Trace',
                    'prompt' => 'What value does `isDone ? "unlocked" : "locked"` return when `isDone` is `true`?',
                    'code' => "const cls = true ? 'unlocked' : 'locked';",
                    'hint' => 'First branch of ternary.',
                    'answer' => 'unlocked',
                ],
            ],
            // Tier 3: Backend PHP & MySQL (Levels 51-75)
            3 => [
                [
                    'title' => 'Group Filter Clause',
                    'type' => 'SQL Repair',
                    'prompt' => 'Which SQL keyword filters aggregated rows after `GROUP BY` instead of `WHERE`?',
                    'code' => "SELECT intern_id, COUNT(*) AS cnt\nFROM student_level_progress\nGROUP BY intern_id\n___ cnt >= 100;",
                    'hint' => '6-letter SQL keyword.',
                    'answer' => 'HAVING',
                ],
                [
                    'title' => 'Null Comparison Operator',
                    'type' => 'SQL Repair',
                    'prompt' => 'What two-word SQL operator replaces `= NULL` when checking missing timestamps?',
                    'code' => "SELECT * FROM company_rewards WHERE issued_at = NULL;",
                    'hint' => 'IS ____',
                    'answer' => 'IS NULL',
                ],
                [
                    'title' => 'PDO Rollback Method',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which PDO method undoes partial SQL writes inside a `catch` block?',
                    'code' => "catch (Throwable \$e) {\n  \$pdo->___();\n}",
                    'hint' => 'camelCase: roll + Back',
                    'answer' => 'rollBack',
                ],
                [
                    'title' => 'Unique Enrollment Constraint',
                    'type' => 'SQL Repair',
                    'prompt' => 'Which SQL constraint prevents duplicate `(intern_id, class_id)` rows?',
                    'code' => "ALTER TABLE student_class_enrollments\nADD ______ KEY uq_sc (intern_id, class_id);",
                    'hint' => '6-letter uppercase SQL constraint.',
                    'answer' => 'UNIQUE',
                ],
                [
                    'title' => 'Unauthorized HTTP Code',
                    'type' => 'Security Lock',
                    'prompt' => 'Which 3-digit HTTP status code indicates missing/invalid authentication?',
                    'code' => "http_response_code(___); // Unauthorized",
                    'hint' => '401 or 403? Unauthorized is 40x.',
                    'answer' => '401',
                ],
                [
                    'title' => 'Conflict HTTP Code',
                    'type' => 'Security Lock',
                    'prompt' => 'Which 3-digit HTTP status code signals a duplicate/state conflict (e.g. level already locked)?',
                    'code' => "http_response_code(___); // Conflict",
                    'hint' => '409 means Conflict.',
                    'answer' => '409',
                ],
                [
                    'title' => 'Foreign Key Cascade',
                    'type' => 'SQL Repair',
                    'prompt' => 'Which `ON DELETE` action removes child level rows automatically when a class is deleted?',
                    'code' => "FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE _______",
                    'hint' => '7-letter SQL keyword.',
                    'answer' => 'CASCADE',
                ],
            ],
            // Tier 4: Architecture, Security & Scale (Levels 76-100)
            4 => [
                [
                    'title' => 'Prepared Statement Safety',
                    'type' => 'Security Lock',
                    'prompt' => 'Which PDO method prepares a parameterized SQL query to prevent SQL injection?',
                    'code' => "\$stmt = \$pdo->___('SELECT * FROM classes WHERE id = :id');",
                    'hint' => '7-letter method name.',
                    'answer' => 'prepare',
                ],
                [
                    'title' => 'Row Lock Clause',
                    'type' => 'System Design',
                    'prompt' => 'Which MySQL `SELECT ...` clause locks the selected row inside a transaction until commit?',
                    'code' => "SELECT * FROM student_class_enrollments WHERE id = :id FOR ______;",
                    'hint' => 'FOR + UPDATE',
                    'answer' => 'FOR UPDATE',
                ],
                [
                    'title' => 'Atomic Transaction Start',
                    'type' => 'Bug Fix',
                    'prompt' => 'Which PDO method starts an atomic transaction before completing Level 100 and issuing a reward?',
                    'code' => "\$pdo->___();\n// mark level 100 + unlock reward\n\$pdo->commit();",
                    'hint' => 'begin + Transaction',
                    'answer' => 'beginTransaction',
                ],
                [
                    'title' => 'Password Hashing Function',
                    'type' => 'Security Lock',
                    'prompt' => 'Which built-in PHP function securely hashes passwords using bcrypt/argon2?',
                    'code' => "\$hash = ___(\$plain, PASSWORD_DEFAULT);",
                    'hint' => 'password_hash',
                    'answer' => 'password_hash',
                ],
                [
                    'title' => 'Idempotency Guarantee',
                    'type' => 'System Design',
                    'prompt' => 'Which HTTP method is inherently idempotent when updating an existing resource state: POST or PUT?',
                    'code' => "// Updating reward dispatch state safely\nMethod: ___",
                    'hint' => '3-letter HTTP method.',
                    'answer' => 'PUT',
                ],
                [
                    'title' => 'Final Boss: Level 100 Unlock Key',
                    'type' => 'System Design',
                    'prompt' => 'To complete the 100-level progression and unlock the Company Reward, what keyword commits the final transaction in SQL?',
                    'code' => "START TRANSACTION;\nUPDATE student_class_enrollments SET completed_levels = 100, status = 'Completed';\nINSERT INTO company_rewards (...);\n______;",
                    'hint' => '6-letter SQL keyword to finalize a transaction.',
                    'answer' => 'COMMIT',
                ],
            ],
        ];
    }

    public static function tierNameForLevel(int $levelNumber): string
    {
        if ($levelNumber <= 25) {
            return 'Tier 1: Foundations (1-25)';
        }
        if ($levelNumber <= 50) {
            return 'Tier 2: Frontend & UI (26-50)';
        }
        if ($levelNumber <= 75) {
            return 'Tier 3: Backend & SQL (51-75)';
        }
        return 'Tier 4: Architecture & Scale (76-100)';
    }

    public static function generateLevelsForClass(
        PDO $pdo,
        int $classId,
        string $category = 'Full-Stack',
        int $totalLevels = 100
    ): void {
        self::generateLevelsIntoTable($pdo, 'class_levels', 'class_id', $classId, $category, $totalLevels);
    }

    public static function generateLevelsForPack(
        PDO $pdo,
        int $packId,
        string $category = 'Full-Stack',
        int $totalLevels = 100
    ): void {
        self::generateLevelsIntoTable($pdo, 'level_pack_items', 'pack_id', $packId, $category, $totalLevels);
    }

    private static function generateLevelsIntoTable(
        PDO $pdo,
        string $tableName,
        string $fkColumn,
        int $fkId,
        string $category = 'Full-Stack',
        int $totalLevels = 100
    ): void {
        $totalLevels = max(1, min(100, $totalLevels));
        $templates = self::getTemplates();

        $stmt = $pdo->prepare("
            INSERT INTO {$tableName}
                ({$fkColumn}, level_number, tier_name, title, challenge_type, prompt, code_snippet, hint_text, expected_answer, points)
            VALUES
                (:fk_id, :level_number, :tier_name, :title, :challenge_type, :prompt, :code_snippet, :hint_text, :expected_answer, :points)
        ");

        for ($lvl = 1; $lvl <= $totalLevels; $lvl++) {
            $tier = $lvl <= 25 ? 1 : ($lvl <= 50 ? 2 : ($lvl <= 75 ? 3 : 4));
            $pool = $templates[$tier];

            // Ensure Level 100 always gets the Final Boss template
            if ($lvl === 100 && $tier === 4) {
                $tpl = $pool[count($pool) - 1];
            } else {
                $tpl = $pool[($lvl - 1) % count($pool)];
            }

            $points = 50 + ($tier - 1) * 25;
            if ($lvl === 100) {
                $points = 500;
            }

            $stmt->execute([
                ':fk_id' => $fkId,
                ':level_number' => $lvl,
                ':tier_name' => self::tierNameForLevel($lvl),
                ':title' => sprintf('Level %d: %s', $lvl, $tpl['title']),
                ':challenge_type' => $tpl['type'],
                ':prompt' => sprintf('[%s · L%d/%d] %s', $category, $lvl, $totalLevels, $tpl['prompt']),
                ':code_snippet' => $tpl['code'],
                ':hint_text' => $tpl['hint'],
                ':expected_answer' => $tpl['answer'],
                ':points' => $points,
            ]);
        }
    }

    public static function seedDefaultLevelPacksIfEmpty(PDO $pdo): void
    {
        $packCount = (int) $pdo->query('SELECT COUNT(*) FROM level_packs')->fetchColumn();
        if ($packCount > 0) {
            return;
        }

        $ins = $pdo->prepare("
            INSERT INTO level_packs (pack_code, title, category, total_levels, description)
            VALUES (:code, :title, :category, :total_levels, :description)
        ");

        $ins->execute([
            ':code' => 'PACK-FS-100',
            ':title' => 'Full-Stack 100 Coding Levels',
            ':category' => 'Full-Stack',
            ':total_levels' => 100,
            ':description' => '100 sequential coding challenges covering Foundations (1-25), React UI (26-50), PHP & MySQL (51-75), and System Architecture Bosses (76-100).',
        ]);
        $pack1Id = (int) $pdo->lastInsertId();
        self::generateLevelsForPack($pdo, $pack1Id, 'Full-Stack', 100);

        $ins->execute([
            ':code' => 'PACK-BE-100',
            ':title' => 'Backend PHP & SQL 100 Levels',
            ':category' => 'Backend PHP',
            ':total_levels' => 100,
            ':description' => '100 backend debugging, API security, query optimization, and scale engineering levels.',
        ]);
        $pack2Id = (int) $pdo->lastInsertId();
        self::generateLevelsForPack($pdo, $pack2Id, 'Backend PHP', 100);

        // Link existing seeded classes to matching starter packs when unset
        $pdo->prepare('UPDATE classes SET level_pack_id = :pid WHERE level_pack_id IS NULL AND category = :cat')
            ->execute([':pid' => $pack1Id, ':cat' => 'Full-Stack']);
        $pdo->prepare('UPDATE classes SET level_pack_id = :pid WHERE level_pack_id IS NULL AND category = :cat')
            ->execute([':pid' => $pack2Id, ':cat' => 'Backend PHP']);
    }

    public static function seedDefaultClassesIfEmpty(PDO $pdo): void
    {
        $classCount = (int) $pdo->query('SELECT COUNT(*) FROM classes')->fetchColumn();
        if ($classCount > 0) {
            return;
        }

        $internRows = $pdo->query('SELECT id, full_name FROM interns ORDER BY id ASC LIMIT 8')->fetchAll();
        if (count($internRows) === 0) {
            return;
        }

        $pdo->beginTransaction();
        try {
            $insertClass = $pdo->prepare("
                INSERT INTO classes
                    (class_code, title, category, instructor_name, batch, total_levels, reward_title, reward_type, reward_value, company_name, description, is_active)
                VALUES
                    (:code, :title, :category, :instructor, :batch, 100, :reward_title, :reward_type, :reward_value, :company_name, :description, 1)
            ");

            // Class 1
            $insertClass->execute([
                ':code' => 'CLS-FS-100',
                ':title' => 'Full-Stack Engineering Mastery (100 Levels)',
                ':category' => 'Full-Stack',
                ':instructor' => 'Arjun Mehta',
                ':batch' => 'Winter-2026-A',
                ':reward_title' => 'Full-Time PPO Offer + ₹50,000 Bonus & MacBook Kit',
                ':reward_type' => 'PPO Offer',
                ':reward_value' => '₹50,000 + PPO Offer',
                ':company_name' => 'EscapeOps Tech Pvt Ltd',
                ':description' => 'Progressive 100-level coding curriculum from PHP/JS basics to React, MySQL transactions, and production architecture. Complete all 100 levels sequentially to unlock Company PPO & Bonus Rewards.',
            ]);
            $class1Id = (int) $pdo->lastInsertId();
            self::generateLevelsForClass($pdo, $class1Id, 'Full-Stack', 100);

            // Class 2
            $insertClass->execute([
                ':code' => 'CLS-BE-100',
                ':title' => 'Backend PHP & MySQL Scale Track (100 Levels)',
                ':category' => 'Backend PHP',
                ':instructor' => 'Priya Nair',
                ':batch' => 'Winter-2026-B',
                ':reward_title' => '₹25,000 Performance Bonus + Gold Tech Swag Kit',
                ':reward_type' => 'Cash Bonus',
                ':reward_value' => '₹25,000 Cash + Swag',
                ':company_name' => 'EscapeOps Tech Pvt Ltd',
                ':description' => '100 sequential backend debugging, PDO security, and query tuning challenges. Finish Level 100 to claim your company cash bonus and verified completion badge.',
            ]);
            $class2Id = (int) $pdo->lastInsertId();
            self::generateLevelsForClass($pdo, $class2Id, 'Backend PHP', 100);

            // Helper to enroll and backfill completed levels
            $enrollStudent = function (int $internId, int $classId, int $completedCount, string $rewardStatus = '') use ($pdo): void {
                $isCompleted = $completedCount >= 100;
                $currentLevel = $isCompleted ? 100 : ($completedCount + 1);
                $status = $isCompleted ? 'Completed' : 'In Progress';

                $levelRows = $pdo->prepare('SELECT * FROM class_levels WHERE class_id = :cid AND level_number <= :max_lvl ORDER BY level_number ASC');
                $levelRows->execute([':cid' => $classId, ':max_lvl' => $currentLevel]);
                $assignRows = $levelRows->fetchAll();

                $completedRows = array_filter($assignRows, static fn($r) => (int) $r['level_number'] <= $completedCount);

                $totalScore = 0;
                foreach ($completedRows as $r) {
                    $totalScore += (int) $r['points'];
                }

                $insEnroll = $pdo->prepare("
                    INSERT INTO student_class_enrollments (intern_id, class_id, current_level, completed_levels, total_score, status, completed_at)
                    VALUES (:iid, :cid, :curr, :comp, :score, :status, IF(:is_comp = 1, NOW(), NULL))
                ");
                $insEnroll->execute([
                    ':iid' => $internId,
                    ':cid' => $classId,
                    ':curr' => $currentLevel,
                    ':comp' => $completedCount,
                    ':score' => $totalScore,
                    ':status' => $status,
                    ':is_comp' => $isCompleted ? 1 : 0,
                ]);
                $enrollmentId = (int) $pdo->lastInsertId();

                if ($assignRows !== []) {
                    $insAssign = $pdo->prepare("
                        INSERT INTO student_level_assignments
                            (enrollment_id, class_id, level_id, level_number, task_title, task_type, task_prompt, code_snippet, hint_text, expected_answer, points, assigned_by, status, completed_at)
                        VALUES
                            (:eid, :cid, :lid, :lnum, :ttitle, :ttype, :tprompt, :code, :hint, :ans, :pts, 'Admin', :astatus, IF(:is_done = 1, NOW(), NULL))
                    ");
                    foreach ($assignRows as $r) {
                        $lnum = (int) $r['level_number'];
                        $doneRow = $lnum <= $completedCount;
                        $insAssign->execute([
                            ':eid' => $enrollmentId,
                            ':cid' => $classId,
                            ':lid' => (int) $r['id'],
                            ':lnum' => $lnum,
                            ':ttitle' => $r['title'],
                            ':ttype' => $r['challenge_type'],
                            ':tprompt' => $r['prompt'],
                            ':code' => $r['code_snippet'],
                            ':hint' => $r['hint_text'],
                            ':ans' => $r['expected_answer'],
                            ':pts' => (int) $r['points'],
                            ':astatus' => $doneRow ? 'Completed' : 'Assigned',
                            ':is_done' => $doneRow ? 1 : 0,
                        ]);
                    }
                }

                if ($completedRows !== []) {
                    $insProg = $pdo->prepare("
                        INSERT INTO student_level_progress (enrollment_id, level_id, level_number, submitted_answer, points_earned, verified_by)
                        VALUES (:eid, :lid, :lnum, :ans, :pts, 'Student')
                    ");
                    foreach ($completedRows as $r) {
                        $insProg->execute([
                            ':eid' => $enrollmentId,
                            ':lid' => (int) $r['id'],
                            ':lnum' => (int) $r['level_number'],
                            ':ans' => $r['expected_answer'],
                            ':pts' => (int) $r['points'],
                        ]);
                    }
                }

                if ($isCompleted) {
                    $clsStmt = $pdo->prepare('SELECT company_name, reward_title, reward_type, reward_value FROM classes WHERE id = :cid');
                    $clsStmt->execute([':cid' => $classId]);
                    $cls = $clsStmt->fetch();

                    $finalStatus = $rewardStatus !== '' ? $rewardStatus : 'Unlocked - Pending Approval';
                    $isIssued = in_array($finalStatus, ['Approved', 'Dispatched'], true);

                    $insReward = $pdo->prepare("
                        INSERT INTO company_rewards
                            (reward_code, enrollment_id, intern_id, class_id, company_name, reward_title, reward_type, reward_value, status, company_notes, approved_by, issued_at)
                        VALUES
                            (:rcode, :eid, :iid, :cid, :cname, :rtitle, :rtype, :rval, :status, :notes, :approved_by, IF(:is_issued = 1, NOW(), NULL))
                    ");
                    $insReward->execute([
                        ':rcode' => sprintf('RWD-2026-%04d', $enrollmentId),
                        ':eid' => $enrollmentId,
                        ':iid' => $internId,
                        ':cid' => $classId,
                        ':cname' => $cls['company_name'],
                        ':rtitle' => $cls['reward_title'],
                        ':rtype' => $cls['reward_type'],
                        ':rval' => $cls['reward_value'],
                        ':status' => $finalStatus,
                        ':notes' => $isIssued
                            ? 'Successfully cleared all 100/100 sequential levels. Company HR verified and dispatched reward.'
                            : 'Completed 100/100 levels! Ready for Company HR reward approval.',
                        ':approved_by' => $isIssued ? 'HR & Engineering Lead' : null,
                        ':is_issued' => $isIssued ? 1 : 0,
                    ]);
                }
            };

            // Seed varied progress across interns
            $ids = array_map(static fn($r) => (int) $r['id'], $internRows);
            if (isset($ids[0])) {
                $enrollStudent($ids[0], $class1Id, 100, 'Dispatched'); // 100/100 + Dispatched Reward
            }
            if (isset($ids[1])) {
                $enrollStudent($ids[1], $class1Id, 99); // At Level 100! 1 level away from Company Reward!
            }
            if (isset($ids[2])) {
                $enrollStudent($ids[2], $class1Id, 41); // At Level 42
            }
            if (isset($ids[4])) {
                $enrollStudent($ids[4], $class1Id, 0);  // At Level 1 (fresh)
            }
            if (isset($ids[3])) {
                $enrollStudent($ids[3], $class2Id, 100, 'Unlocked - Pending Approval'); // 100/100 awaiting Company approval
            }
            if (isset($ids[5])) {
                $enrollStudent($ids[5], $class2Id, 14); // At Level 15
            }

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
