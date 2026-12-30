<?php

declare(strict_types=1);

require_once __DIR__ . '/../helpers/LevelGenerator.php';

class ClassController
{
    public static function index(PDO $pdo): void
    {
        $classes = $pdo->query("
            SELECT
                c.*,
                lp.pack_code AS level_pack_code,
                lp.title AS level_pack_title,
                (SELECT COUNT(*) FROM class_levels cl WHERE cl.class_id = c.id) AS level_count,
                (SELECT COUNT(*) FROM student_class_enrollments e WHERE e.class_id = c.id) AS enrolled_count,
                (SELECT COUNT(*) FROM student_class_enrollments e WHERE e.class_id = c.id AND e.status = 'Completed') AS completed_students,
                (SELECT COUNT(*) FROM company_rewards r WHERE r.class_id = c.id) AS rewards_unlocked
            FROM classes c
            LEFT JOIN level_packs lp ON lp.id = c.level_pack_id
            ORDER BY c.id DESC
        ")->fetchAll();

        foreach ($classes as &$cls) {
            $cls['is_active'] = (int) $cls['is_active'];
            $cls['total_levels'] = (int) $cls['total_levels'];
            $cls['level_pack_id'] = $cls['level_pack_id'] !== null ? (int) $cls['level_pack_id'] : null;
            $cls['level_count'] = (int) $cls['level_count'];
            $cls['enrolled_count'] = (int) $cls['enrolled_count'];
            $cls['completed_students'] = (int) $cls['completed_students'];
            $cls['rewards_unlocked'] = (int) $cls['rewards_unlocked'];
        }

        jsonResponse(['ok' => true, 'classes' => $classes]);
    }

    public static function show(PDO $pdo, int $id): void
    {
        $stmt = $pdo->prepare("
            SELECT c.*, lp.pack_code AS level_pack_code, lp.title AS level_pack_title
            FROM classes c
            LEFT JOIN level_packs lp ON lp.id = c.level_pack_id
            WHERE c.id = :id
        ");
        $stmt->execute([':id' => $id]);
        $cls = $stmt->fetch();
        if (!$cls) {
            jsonError('Class not found.', 404);
        }

        $cls['is_active'] = (int) $cls['is_active'];
        $cls['total_levels'] = (int) $cls['total_levels'];
        $cls['level_pack_id'] = $cls['level_pack_id'] !== null ? (int) $cls['level_pack_id'] : null;

        $lvlStmt = $pdo->prepare("
            SELECT id, class_id, level_number, tier_name, title, challenge_type, prompt, code_snippet, hint_text, expected_answer, points
            FROM class_levels
            WHERE class_id = :id
            ORDER BY level_number ASC
        ");
        $lvlStmt->execute([':id' => $id]);
        $levels = $lvlStmt->fetchAll();

        $enrollStmt = $pdo->prepare("
            SELECT
                e.*,
                i.intern_code,
                i.full_name AS intern_name,
                i.email AS intern_email,
                i.track,
                i.avatar_color,
                cr.id AS reward_id,
                cr.reward_code,
                cr.status AS reward_status,
                (SELECT COUNT(*) FROM student_level_assignments sla WHERE sla.enrollment_id = e.id) AS assigned_count,
                (SELECT COUNT(*) FROM student_level_assignments sla WHERE sla.enrollment_id = e.id AND sla.level_number = e.current_level) AS current_level_assigned,
                (SELECT sla.task_title FROM student_level_assignments sla WHERE sla.enrollment_id = e.id AND sla.level_number = e.current_level LIMIT 1) AS current_task_title
            FROM student_class_enrollments e
            INNER JOIN interns i ON i.id = e.intern_id
            LEFT JOIN company_rewards cr ON cr.enrollment_id = e.id
            WHERE e.class_id = :id
            ORDER BY e.completed_levels DESC, e.total_score DESC, e.id ASC
        ");
        $enrollStmt->execute([':id' => $id]);

        jsonResponse([
            'ok' => true,
            'class' => $cls,
            'levels' => $levels,
            'enrollments' => $enrollStmt->fetchAll(),
        ]);
    }

    public static function store(PDO $pdo): void
    {
        $body = getJsonBody();
        requireFields($body, ['title', 'category', 'instructor_name', 'batch', 'reward_title', 'reward_value']);

        $totalLevels = isset($body['total_levels']) ? max(1, min(100, (int) $body['total_levels'])) : 100;
        $levelPackId = !empty($body['level_pack_id']) ? (int) $body['level_pack_id'] : null;
        $deferLevels = !empty($body['defer_levels']);
        $nextNum = (int) $pdo->query('SELECT COALESCE(MAX(id), 0) + 1 FROM classes')->fetchColumn();
        $classCode = trim((string) ($body['class_code'] ?? ''));
        if ($classCode === '') {
            $classCode = sprintf('CLS-%03d-%d', $nextNum, $totalLevels);
        }

        $rewardType = trim((string) ($body['reward_type'] ?? 'PPO Offer'));
        $allowedRewards = ['PPO Offer', 'Cash Bonus', 'Tech Kit & Swag', 'Certificate & Stipend'];
        if (!in_array($rewardType, $allowedRewards, true)) {
            $rewardType = 'PPO Offer';
        }

        $pdo->beginTransaction();
        try {
            $ins = $pdo->prepare("
                INSERT INTO classes
                    (class_code, title, category, instructor_name, batch, level_pack_id, total_levels, reward_title, reward_type, reward_value, company_name, description, is_active)
                VALUES
                    (:code, :title, :category, :instructor, :batch, :pack_id, :total_levels, :reward_title, :reward_type, :reward_value, :company_name, :description, 1)
            ");
            $ins->execute([
                ':code' => $classCode,
                ':title' => trim((string) $body['title']),
                ':category' => trim((string) $body['category']),
                ':instructor' => trim((string) $body['instructor_name']),
                ':batch' => trim((string) $body['batch']),
                ':pack_id' => $levelPackId,
                ':total_levels' => $totalLevels,
                ':reward_title' => trim((string) $body['reward_title']),
                ':reward_type' => $rewardType,
                ':reward_value' => trim((string) $body['reward_value']),
                ':company_name' => trim((string) ($body['company_name'] ?? 'EscapeOps Tech Pvt Ltd')),
                ':description' => trim((string) ($body['description'] ?? 'Sequential 100-level coding track with company reward upon completion.')),
            ]);
            $classId = (int) $pdo->lastInsertId();

            if ($levelPackId) {
                self::copyPackItemsToClass($pdo, $classId, $levelPackId);
            } elseif (!$deferLevels) {
                LevelGenerator::generateLevelsForClass(
                    $pdo,
                    $classId,
                    trim((string) $body['category']),
                    $totalLevels
                );
            }

            // Optional bulk student enrollment during class creation
            if (!empty($body['enroll_intern_ids']) && is_array($body['enroll_intern_ids'])) {
                $enrollStmt = $pdo->prepare("
                    INSERT IGNORE INTO student_class_enrollments (intern_id, class_id, current_level, completed_levels, total_score, status)
                    VALUES (:iid, :cid, 1, 0, 0, 'In Progress')
                ");
                foreach ($body['enroll_intern_ids'] as $iid) {
                    $internId = (int) $iid;
                    if ($internId > 0) {
                        $enrollStmt->execute([':iid' => $internId, ':cid' => $classId]);
                        if (!$deferLevels || $levelPackId) {
                            $eRow = $pdo->prepare('SELECT id FROM student_class_enrollments WHERE intern_id = :iid AND class_id = :cid');
                            $eRow->execute([':iid' => $internId, ':cid' => $classId]);
                            $newEid = (int) $eRow->fetchColumn();
                            if ($newEid > 0) {
                                self::ensureLevelAssigned($pdo, $newEid, $classId, 1);
                            }
                        }
                    }
                }
            }

            $pdo->commit();
            self::show($pdo, $classId);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if ($e instanceof PDOException && (int) $e->getCode() === 23000) {
                jsonError('A class with that class code already exists.', 409);
            }
            throw $e;
        }
    }

    public static function assignPack(PDO $pdo, int $classId): void
    {
        $body = getJsonBody();
        $packId = isset($body['level_pack_id']) ? (int) $body['level_pack_id'] : 0;
        if ($packId <= 0) {
            jsonError('Valid level_pack_id is required.', 422);
        }

        $clsStmt = $pdo->prepare('SELECT id FROM classes WHERE id = :id');
        $clsStmt->execute([':id' => $classId]);
        if (!$clsStmt->fetch()) {
            jsonError('Class not found.', 404);
        }

        $packStmt = $pdo->prepare('SELECT id, total_levels FROM level_packs WHERE id = :pid');
        $packStmt->execute([':pid' => $packId]);
        $pack = $packStmt->fetch();
        if (!$pack) {
            jsonError('100-Level Pack not found.', 404);
        }

        $pdo->beginTransaction();
        try {
            $copiedCount = self::copyPackItemsToClass($pdo, $classId, $packId);
            $pdo->prepare('UPDATE classes SET level_pack_id = :pid, total_levels = :tot WHERE id = :cid')
                ->execute([
                    ':pid' => $packId,
                    ':tot' => max(1, $copiedCount ?: (int) $pack['total_levels']),
                    ':cid' => $classId,
                ]);

            // Ensure existing enrollments have their current level assigned
            $eRows = $pdo->prepare('SELECT id, current_level, status FROM student_class_enrollments WHERE class_id = :cid');
            $eRows->execute([':cid' => $classId]);
            foreach ($eRows->fetchAll() as $er) {
                if ($er['status'] !== 'Completed') {
                    self::ensureLevelAssigned($pdo, (int) $er['id'], $classId, (int) $er['current_level']);
                }
            }

            $pdo->commit();
            self::show($pdo, $classId);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    private static function copyPackItemsToClass(PDO $pdo, int $classId, int $packId): int
    {
        $itemsStmt = $pdo->prepare('SELECT * FROM level_pack_items WHERE pack_id = :pid ORDER BY level_number ASC');
        $itemsStmt->execute([':pid' => $packId]);
        $items = $itemsStmt->fetchAll();

        $upsert = $pdo->prepare("
            INSERT INTO class_levels
                (class_id, level_number, tier_name, title, challenge_type, prompt, code_snippet, hint_text, expected_answer, points)
            VALUES
                (:cid, :lnum, :tier, :title, :ctype, :prompt, :code, :hint, :ans, :pts)
            ON DUPLICATE KEY UPDATE
                tier_name = VALUES(tier_name),
                title = VALUES(title),
                challenge_type = VALUES(challenge_type),
                prompt = VALUES(prompt),
                code_snippet = VALUES(code_snippet),
                hint_text = VALUES(hint_text),
                expected_answer = VALUES(expected_answer),
                points = VALUES(points)
        ");

        foreach ($items as $it) {
            $upsert->execute([
                ':cid' => $classId,
                ':lnum' => (int) $it['level_number'],
                ':tier' => $it['tier_name'],
                ':title' => $it['title'],
                ':ctype' => $it['challenge_type'],
                ':prompt' => $it['prompt'],
                ':code' => $it['code_snippet'],
                ':hint' => $it['hint_text'],
                ':ans' => $it['expected_answer'],
                ':pts' => (int) $it['points'],
            ]);
        }

        return count($items);
    }

    public static function toggle(PDO $pdo, int $id): void
    {
        $stmt = $pdo->prepare('UPDATE classes SET is_active = 1 - is_active WHERE id = :id');
        $stmt->execute([':id' => $id]);
        if ($stmt->rowCount() === 0) {
            jsonError('Class not found.', 404);
        }
        self::show($pdo, $id);
    }

    public static function destroy(PDO $pdo, int $id): void
    {
        $stmt = $pdo->prepare('DELETE FROM classes WHERE id = :id');
        $stmt->execute([':id' => $id]);
        if ($stmt->rowCount() === 0) {
            jsonError('Class not found.', 404);
        }
        jsonResponse(['ok' => true, 'deleted_id' => $id]);
    }

    public static function updateLevel(PDO $pdo, int $classId, int $levelNumber): void
    {
        $body = getJsonBody();
        $allowed = ['title', 'challenge_type', 'prompt', 'code_snippet', 'hint_text', 'expected_answer', 'points'];
        $sets = [];
        $params = [':cid' => $classId, ':lnum' => $levelNumber];

        foreach ($allowed as $col) {
            if (array_key_exists($col, $body)) {
                $sets[] = "{$col} = :{$col}";
                $params[":{$col}"] = $col === 'points' ? max(10, (int) $body[$col]) : trim((string) $body[$col]);
            }
        }

        if ($sets === []) {
            jsonError('No valid fields supplied to update level.', 422);
        }

        $sql = 'UPDATE class_levels SET ' . implode(', ', $sets) . ' WHERE class_id = :cid AND level_number = :lnum';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        $row = $pdo->prepare('SELECT * FROM class_levels WHERE class_id = :cid AND level_number = :lnum');
        $row->execute([':cid' => $classId, ':lnum' => $levelNumber]);
        $level = $row->fetch();
        if (!$level) {
            jsonError('Level not found.', 404);
        }

        jsonResponse(['ok' => true, 'level' => $level]);
    }

    public static function enroll(PDO $pdo, int $classId): void
    {
        $body = getJsonBody();
        $clsStmt = $pdo->prepare('SELECT id, category FROM classes WHERE id = :id');
        $clsStmt->execute([':id' => $classId]);
        $cls = $clsStmt->fetch();
        if (!$cls) {
            jsonError('Class not found.', 404);
        }

        $internIds = [];
        if (!empty($body['intern_ids']) && is_array($body['intern_ids'])) {
            $internIds = array_map('intval', $body['intern_ids']);
        } elseif (!empty($body['intern_id'])) {
            $internIds = [(int) $body['intern_id']];
        }

        $internIds = array_values(array_filter(array_unique($internIds), static fn($v) => $v > 0));
        if ($internIds === []) {
            jsonError('Provide at least one student (intern_id or intern_ids) to enroll.', 422);
        }

        $ins = $pdo->prepare("
            INSERT IGNORE INTO student_class_enrollments (intern_id, class_id, current_level, completed_levels, total_score, status)
            VALUES (:iid, :cid, 1, 0, 0, 'In Progress')
        ");
        $updDom = $pdo->prepare("
            UPDATE interns
            SET requested_domain = :dom,
                track = :track,
                domain_status = 'approved',
                domain_approved_at = COALESCE(domain_approved_at, NOW()),
                first_domain_chosen_at = COALESCE(first_domain_chosen_at, domain_requested_at, NOW())
            WHERE id = :iid
        ");

        $enrolled = 0;
        $cat = trim((string) ($cls['category'] ?? '')) ?: 'Java';
        foreach ($internIds as $iid) {
            $ins->execute([':iid' => $iid, ':cid' => $classId]);
            $enrolled += $ins->rowCount();
            $updDom->execute([':dom' => $cat, ':track' => $cat, ':iid' => $iid]);
            $eRow = $pdo->prepare('SELECT id FROM student_class_enrollments WHERE intern_id = :iid AND class_id = :cid');
            $eRow->execute([':iid' => $iid, ':cid' => $classId]);
            $newEid = (int) $eRow->fetchColumn();
            if ($newEid > 0) {
                self::ensureLevelAssigned($pdo, $newEid, $classId, 1);
            }
        }

        // Return first enrollment state if single student
        if (count($internIds) === 1) {
            $eStmt = $pdo->prepare('SELECT id FROM student_class_enrollments WHERE intern_id = :iid AND class_id = :cid');
            $eStmt->execute([':iid' => $internIds[0], ':cid' => $classId]);
            $eid = (int) $eStmt->fetchColumn();
            if ($eid > 0) {
                self::enrollmentDetail($pdo, $eid);
                return;
            }
        }

        jsonResponse(['ok' => true, 'enrolled_new' => $enrolled]);
    }

    public static function listEnrollments(PDO $pdo): void
    {
        $classId = (int) ($_GET['class_id'] ?? 0);
        $internId = (int) ($_GET['intern_id'] ?? 0);

        $sql = "
            SELECT
                e.*,
                i.intern_code,
                i.full_name AS intern_name,
                i.email AS intern_email,
                i.track,
                i.batch AS intern_batch,
                i.avatar_color,
                c.class_code,
                c.title AS class_title,
                c.category,
                c.instructor_name,
                c.total_levels,
                c.reward_title,
                c.reward_type,
                c.reward_value,
                c.company_name,
                cr.id AS reward_id,
                cr.reward_code,
                cr.status AS reward_status,
                (SELECT COUNT(*) FROM student_level_assignments sla WHERE sla.enrollment_id = e.id) AS assigned_count,
                (SELECT COUNT(*) FROM student_level_assignments sla WHERE sla.enrollment_id = e.id AND sla.level_number = e.current_level) AS current_level_assigned,
                (SELECT sla.task_title FROM student_level_assignments sla WHERE sla.enrollment_id = e.id AND sla.level_number = e.current_level LIMIT 1) AS current_task_title
            FROM student_class_enrollments e
            INNER JOIN interns i ON i.id = e.intern_id
            INNER JOIN classes c ON c.id = e.class_id
            LEFT JOIN company_rewards cr ON cr.enrollment_id = e.id
            WHERE 1=1
        ";
        $params = [];

        if ($classId > 0) {
            $sql .= ' AND e.class_id = :cid';
            $params[':cid'] = $classId;
        }
        if ($internId > 0) {
            $sql .= ' AND e.intern_id = :iid';
            $params[':iid'] = $internId;
        }

        $sql .= ' ORDER BY e.completed_levels DESC, e.updated_at DESC, e.id DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        jsonResponse(['ok' => true, 'enrollments' => $stmt->fetchAll()]);
    }

    public static function enrollmentDetail(PDO $pdo, int $enrollmentId): void
    {
        $stmt = $pdo->prepare("
            SELECT
                e.*,
                i.intern_code,
                i.full_name AS intern_name,
                i.email AS intern_email,
                i.track,
                i.avatar_color,
                c.class_code,
                c.title AS class_title,
                c.category,
                c.instructor_name,
                c.batch AS class_batch,
                c.total_levels,
                c.reward_title,
                c.reward_type,
                c.reward_value,
                c.company_name,
                c.description AS class_description
            FROM student_class_enrollments e
            INNER JOIN interns i ON i.id = e.intern_id
            INNER JOIN classes c ON c.id = e.class_id
            WHERE e.id = :id
        ");
        $stmt->execute([':id' => $enrollmentId]);
        $enrollment = $stmt->fetch();
        if (!$enrollment) {
            jsonError('Enrollment not found.', 404);
        }

        $currentLevel = (int) $enrollment['current_level'];
        $isAllDone = $enrollment['status'] === 'Completed';
        if (!$isAllDone) {
            self::ensureLevelAssigned($pdo, $enrollmentId, (int) $enrollment['class_id'], $currentLevel);
        }

        $lvlStmt = $pdo->prepare("
            SELECT
                cl.id,
                cl.class_id,
                cl.level_number,
                cl.tier_name,
                COALESCE(sla.task_title, cl.title) AS title,
                COALESCE(sla.task_type, cl.challenge_type) AS challenge_type,
                COALESCE(sla.task_prompt, cl.prompt) AS prompt,
                COALESCE(sla.code_snippet, cl.code_snippet) AS code_snippet,
                COALESCE(sla.hint_text, cl.hint_text) AS hint_text,
                COALESCE(sla.expected_answer, cl.expected_answer) AS _expected_answer,
                COALESCE(sla.points, cl.points) AS points,
                sla.id AS assignment_id,
                sla.due_date,
                sla.assigned_by,
                sla.assigned_at,
                sla.status AS assignment_status,
                slp.submitted_answer,
                slp.points_earned,
                slp.verified_by,
                slp.completed_at AS level_completed_at
            FROM class_levels cl
            LEFT JOIN student_level_assignments sla
                ON sla.enrollment_id = :eid1 AND sla.level_number = cl.level_number
            LEFT JOIN student_level_progress slp
                ON slp.enrollment_id = :eid2 AND slp.level_number = cl.level_number
            WHERE cl.class_id = :cid
            ORDER BY cl.level_number ASC
        ");
        $lvlStmt->execute([
            ':eid1' => $enrollmentId,
            ':eid2' => $enrollmentId,
            ':cid' => (int) $enrollment['class_id'],
        ]);
        $levels = $lvlStmt->fetchAll();

        $assignedCount = 0;
        $currentAssigned = false;

        foreach ($levels as &$lvl) {
            $num = (int) $lvl['level_number'];
            $isAssigned = $lvl['assignment_id'] !== null;
            if ($isAssigned) {
                $assignedCount++;
            }
            $isCompleted = $lvl['level_completed_at'] !== null;
            $isCurrent = !$isAllDone && $num === $currentLevel;
            if ($isCurrent && $isAssigned) {
                $currentAssigned = true;
            }
            // A level is only unlocked if completed OR (it is the current sequential level AND Admin assigned it)
            $isUnlocked = $isCompleted || ($isCurrent && $isAssigned);

            $lvl['level_number'] = $num;
            $lvl['points'] = (int) $lvl['points'];
            $lvl['is_assigned'] = $isAssigned;
            $lvl['is_completed'] = $isCompleted;
            $lvl['is_unlocked'] = $isUnlocked;
            $lvl['is_current'] = $isCurrent;
            $lvl['awaiting_admin_assign'] = $isCurrent && !$isAssigned;
            // Only reveal hint and room clues for unlocked levels
            if (!$isUnlocked) {
                $lvl['hint_text'] = null;
                $lvl['room_clues'] = null;
            } else {
                $lvl['room_clues'] = self::buildRoomClues(
                    (string) ($lvl['_expected_answer'] ?? ''),
                    (string) ($lvl['challenge_type'] ?? 'Bug Fix'),
                    (string) ($lvl['hint_text'] ?? ''),
                    $num
                );
            }
            unset($lvl['_expected_answer']);
        }

        $enrollment['assigned_count'] = $assignedCount;
        $enrollment['current_level_assigned'] = $currentAssigned;

        $rewardStmt = $pdo->prepare('SELECT * FROM company_rewards WHERE enrollment_id = :eid');
        $rewardStmt->execute([':eid' => $enrollmentId]);
        $reward = $rewardStmt->fetch() ?: null;

        jsonResponse([
            'ok' => true,
            'enrollment' => $enrollment,
            'levels' => $levels,
            'reward' => $reward,
        ]);
    }

    public static function completeLevel(PDO $pdo, int $enrollmentId): void
    {
        $body = getJsonBody();
        $levelNumber = isset($body['level_number']) ? (int) $body['level_number'] : 0;
        $answer = trim((string) ($body['answer'] ?? ''));
        $adminOverride = !empty($body['admin_override']);

        if ($levelNumber <= 0) {
            jsonError('Valid level_number is required.', 422);
        }
        if (!$adminOverride && $answer === '') {
            jsonError('Please enter your solution answer to complete this level.', 422);
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("
                SELECT e.*, c.total_levels, c.company_name, c.reward_title, c.reward_type, c.reward_value
                FROM student_class_enrollments e
                INNER JOIN classes c ON c.id = e.class_id
                WHERE e.id = :id
                FOR UPDATE
            ");
            $stmt->execute([':id' => $enrollmentId]);
            $enrollment = $stmt->fetch();
            if (!$enrollment) {
                $pdo->rollBack();
                jsonError('Enrollment not found.', 404);
            }

            $totalLevels = (int) $enrollment['total_levels'];
            $currentLevel = (int) $enrollment['current_level'];

            if ($enrollment['status'] === 'Completed' || (int) $enrollment['completed_levels'] >= $totalLevels) {
                $pdo->rollBack();
                jsonError("All {$totalLevels} levels are already completed and Company Reward is unlocked!", 409);
            }

            if ($levelNumber > $currentLevel) {
                $pdo->rollBack();
                jsonError("Level {$levelNumber} is locked! Complete Level {$currentLevel} first.", 409);
            }
            if ($levelNumber < $currentLevel) {
                $pdo->rollBack();
                jsonError("Level {$levelNumber} is already completed. Proceed to Level {$currentLevel}.", 409);
            }

            $lvlStmt = $pdo->prepare('SELECT * FROM class_levels WHERE class_id = :cid AND level_number = :lnum');
            $lvlStmt->execute([':cid' => (int) $enrollment['class_id'], ':lnum' => $levelNumber]);
            $level = $lvlStmt->fetch();
            if (!$level) {
                $pdo->rollBack();
                jsonError('Class level definition not found.', 404);
            }

            $assignStmt = $pdo->prepare('SELECT * FROM student_level_assignments WHERE enrollment_id = :eid AND level_number = :lnum');
            $assignStmt->execute([':eid' => $enrollmentId, ':lnum' => $levelNumber]);
            $assignment = $assignStmt->fetch();
            if (!$assignment) {
                self::ensureLevelAssigned($pdo, $enrollmentId, (int) $enrollment['class_id'], $levelNumber);
                $assignStmt->execute([':eid' => $enrollmentId, ':lnum' => $levelNumber]);
                $assignment = $assignStmt->fetch();
            }

            $expected = trim((string) $assignment['expected_answer']);
            $isCorrect = $adminOverride || strcasecmp($answer, $expected) === 0;

            if (!$isCorrect) {
                $pdo->rollBack();
                jsonResponse([
                    'ok' => true,
                    'is_correct' => false,
                    'message' => "Incorrect answer for Level {$levelNumber}. Check the assigned task or use the hint!",
                ]);
                return;
            }

            $points = (int) $assignment['points'];
            $submittedVal = $adminOverride ? $expected : $answer;
            $verifiedBy = $adminOverride ? 'Admin' : 'Student';

            $progIns = $pdo->prepare("
                INSERT INTO student_level_progress (enrollment_id, level_id, level_number, submitted_answer, points_earned, verified_by)
                VALUES (:eid, :lid, :lnum, :ans, :pts, :vby)
            ");
            $progIns->execute([
                ':eid' => $enrollmentId,
                ':lid' => (int) $level['id'],
                ':lnum' => $levelNumber,
                ':ans' => $submittedVal,
                ':pts' => $points,
                ':vby' => $verifiedBy,
            ]);

            $pdo->prepare("
                UPDATE student_level_assignments
                SET status = 'Completed', completed_at = NOW()
                WHERE id = :aid
            ")->execute([':aid' => (int) $assignment['id']]);

            $newCompleted = (int) $enrollment['completed_levels'] + 1;
            $completedAll = $newCompleted >= $totalLevels;
            $nextLevel = $completedAll ? $totalLevels : ($levelNumber + 1);
            $newStatus = $completedAll ? 'Completed' : 'In Progress';
            $newScore = (int) $enrollment['total_score'] + $points;

            $upd = $pdo->prepare("
                UPDATE student_class_enrollments
                SET current_level = :curr,
                    completed_levels = :comp,
                    total_score = :score,
                    status = :status,
                    completed_at = IF(:is_done = 1, NOW(), NULL)
                WHERE id = :id
            ");
            $upd->execute([
                ':curr' => $nextLevel,
                ':comp' => $newCompleted,
                ':score' => $newScore,
                ':status' => $newStatus,
                ':is_done' => $completedAll ? 1 : 0,
                ':id' => $enrollmentId,
            ]);

            $reward = null;
            if ($completedAll) {
                $rewardCode = sprintf('RWD-%s-%04d', date('Y'), $enrollmentId);
                $rewIns = $pdo->prepare("
                    INSERT IGNORE INTO company_rewards
                        (reward_code, enrollment_id, intern_id, class_id, company_name, reward_title, reward_type, reward_value, status, company_notes)
                    VALUES
                        (:rcode, :eid, :iid, :cid, :cname, :rtitle, :rtype, :rval, 'Unlocked - Pending Approval', :notes)
                ");
                $rewIns->execute([
                    ':rcode' => $rewardCode,
                    ':eid' => $enrollmentId,
                    ':iid' => (int) $enrollment['intern_id'],
                    ':cid' => (int) $enrollment['class_id'],
                    ':cname' => $enrollment['company_name'],
                    ':rtitle' => $enrollment['reward_title'],
                    ':rtype' => $enrollment['reward_type'],
                    ':rval' => $enrollment['reward_value'],
                    ':notes' => "Completed all {$totalLevels}/{$totalLevels} levels! Automatically unlocked for Company HR dispatch.",
                ]);

                // Also mark student CRM status as Cleared on completing all 100 levels
                $pdo->prepare("UPDATE interns SET status = 'Cleared' WHERE id = :iid")
                    ->execute([':iid' => (int) $enrollment['intern_id']]);

                $rewRow = $pdo->prepare('SELECT * FROM company_rewards WHERE enrollment_id = :eid');
                $rewRow->execute([':eid' => $enrollmentId]);
                $reward = $rewRow->fetch() ?: null;
            }

            if (!$completedAll) {
                self::ensureLevelAssigned($pdo, $enrollmentId, (int) $enrollment['class_id'], $nextLevel);
            }

            $nextAssignedStmt = $pdo->prepare('SELECT COUNT(*) FROM student_level_assignments WHERE enrollment_id = :eid AND level_number = :lnum');
            $nextAssignedStmt->execute([':eid' => $enrollmentId, ':lnum' => $nextLevel]);
            $nextIsAssigned = (int) $nextAssignedStmt->fetchColumn() > 0;

            $pdo->commit();

            jsonResponse([
                'ok' => true,
                'is_correct' => true,
                'completed_all' => $completedAll,
                'unlocked_level' => $nextLevel,
                'next_is_assigned' => $nextIsAssigned,
                'reward' => $reward,
                'message' => $completedAll
                    ? "Congratulations! All {$totalLevels}/{$totalLevels} levels completed! Company Reward ({$enrollment['reward_title']}) has been unlocked!"
                    : "Level {$levelNumber} cleared (+{$points} XP)! Level {$nextLevel} card is now unlocked!",
            ]);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function resetEnrollment(PDO $pdo, int $enrollmentId): void
    {
        $checkStmt = $pdo->prepare('SELECT id, class_id FROM student_class_enrollments WHERE id = :eid');
        $checkStmt->execute([':eid' => $enrollmentId]);
        $existing = $checkStmt->fetch();
        if (!$existing) {
            jsonError('Enrollment not found.', 404);
        }

        $pdo->beginTransaction();
        try {
            $pdo->prepare('DELETE FROM student_level_progress WHERE enrollment_id = :eid')->execute([':eid' => $enrollmentId]);
            $pdo->prepare('DELETE FROM student_level_assignments WHERE enrollment_id = :eid')->execute([':eid' => $enrollmentId]);
            $pdo->prepare('DELETE FROM company_rewards WHERE enrollment_id = :eid')->execute([':eid' => $enrollmentId]);
            $upd = $pdo->prepare("
                UPDATE student_class_enrollments
                SET current_level = 1, completed_levels = 0, total_score = 0, status = 'In Progress', completed_at = NULL
                WHERE id = :eid
            ");
            $upd->execute([':eid' => $enrollmentId]);

            $cid = (int) $existing['class_id'];
            if ($cid > 0) {
                self::ensureLevelAssigned($pdo, $enrollmentId, $cid, 1);
            }
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        self::enrollmentDetail($pdo, $enrollmentId);
    }

    public static function assignLevel(PDO $pdo, int $enrollmentId): void
    {
        $body = getJsonBody();
        $stmt = $pdo->prepare('SELECT * FROM student_class_enrollments WHERE id = :id');
        $stmt->execute([':id' => $enrollmentId]);
        $enrollment = $stmt->fetch();
        if (!$enrollment) {
            jsonError('Enrollment not found.', 404);
        }

        $levelNumber = isset($body['level_number']) ? (int) $body['level_number'] : (int) $enrollment['current_level'];
        if ($levelNumber < 1 || $levelNumber > 100) {
            jsonError('level_number must be between 1 and 100.', 422);
        }

        $lvlStmt = $pdo->prepare('SELECT * FROM class_levels WHERE class_id = :cid AND level_number = :lnum');
        $lvlStmt->execute([':cid' => (int) $enrollment['class_id'], ':lnum' => $levelNumber]);
        $level = $lvlStmt->fetch();
        if (!$level) {
            jsonError("Level {$levelNumber} does not exist in this class.", 404);
        }

        $taskTitle = trim((string) ($body['task_title'] ?? '')) ?: $level['title'];
        $taskType = trim((string) ($body['task_type'] ?? '')) ?: $level['challenge_type'];
        $taskPrompt = trim((string) ($body['task_prompt'] ?? '')) ?: $level['prompt'];
        $codeSnippet = array_key_exists('code_snippet', $body) && trim((string) $body['code_snippet']) !== ''
            ? (string) $body['code_snippet']
            : $level['code_snippet'];
        $hintText = trim((string) ($body['hint_text'] ?? '')) ?: $level['hint_text'];
        $expectedAnswer = trim((string) ($body['expected_answer'] ?? '')) ?: $level['expected_answer'];
        $points = isset($body['points']) && (int) $body['points'] > 0 ? (int) $body['points'] : (int) $level['points'];
        $dueDate = !empty($body['due_date']) ? trim((string) $body['due_date']) : null;
        $assignedBy = trim((string) ($body['assigned_by'] ?? '')) ?: 'Admin';

        $ins = $pdo->prepare("
            INSERT INTO student_level_assignments
                (enrollment_id, class_id, level_id, level_number, task_title, task_type, task_prompt, code_snippet, hint_text, expected_answer, points, due_date, assigned_by, status)
            VALUES
                (:eid, :cid, :lid, :lnum, :ttitle, :ttype, :tprompt, :code, :hint, :ans, :pts, :due, :aby, 'Assigned')
            ON DUPLICATE KEY UPDATE
                task_title = VALUES(task_title),
                task_type = VALUES(task_type),
                task_prompt = VALUES(task_prompt),
                code_snippet = VALUES(code_snippet),
                hint_text = VALUES(hint_text),
                expected_answer = VALUES(expected_answer),
                points = VALUES(points),
                due_date = VALUES(due_date),
                assigned_by = VALUES(assigned_by)
        ");
        $ins->execute([
            ':eid' => $enrollmentId,
            ':cid' => (int) $enrollment['class_id'],
            ':lid' => (int) $level['id'],
            ':lnum' => $levelNumber,
            ':ttitle' => $taskTitle,
            ':ttype' => $taskType,
            ':tprompt' => $taskPrompt,
            ':code' => $codeSnippet,
            ':hint' => $hintText,
            ':ans' => $expectedAnswer,
            ':pts' => $points,
            ':due' => $dueDate,
            ':aby' => $assignedBy,
        ]);

        self::enrollmentDetail($pdo, $enrollmentId);
    }

    public static function assignClassTask(PDO $pdo, int $classId): void
    {
        $body = getJsonBody();
        $levelNumber = isset($body['level_number']) ? (int) $body['level_number'] : 0;
        if ($levelNumber < 1 || $levelNumber > 100) {
            jsonError('Valid level_number (1-100) is required.', 422);
        }

        $lvlStmt = $pdo->prepare('SELECT * FROM class_levels WHERE class_id = :cid AND level_number = :lnum');
        $lvlStmt->execute([':cid' => $classId, ':lnum' => $levelNumber]);
        $level = $lvlStmt->fetch();
        if (!$level) {
            jsonError("Level {$levelNumber} not found in this class.", 404);
        }

        // Target specific enrollment_ids or all enrollments in class
        $enrollmentIds = [];
        if (!empty($body['enrollment_ids']) && is_array($body['enrollment_ids'])) {
            $enrollmentIds = array_map('intval', $body['enrollment_ids']);
        } elseif (!empty($body['enrollment_id'])) {
            $enrollmentIds = [(int) $body['enrollment_id']];
        } else {
            $enrollmentIds = $pdo->prepare('SELECT id FROM student_class_enrollments WHERE class_id = :cid');
            $enrollmentIds->execute([':cid' => $classId]);
            $enrollmentIds = array_map('intval', $enrollmentIds->fetchAll(PDO::FETCH_COLUMN));
        }

        $enrollmentIds = array_values(array_filter(array_unique($enrollmentIds), static fn($v) => $v > 0));
        if ($enrollmentIds === []) {
            jsonError('No enrolled students found to assign this level & task.', 422);
        }

        $taskTitle = trim((string) ($body['task_title'] ?? '')) ?: $level['title'];
        $taskType = trim((string) ($body['task_type'] ?? '')) ?: $level['challenge_type'];
        $taskPrompt = trim((string) ($body['task_prompt'] ?? '')) ?: $level['prompt'];
        $codeSnippet = array_key_exists('code_snippet', $body) && trim((string) $body['code_snippet']) !== ''
            ? (string) $body['code_snippet']
            : $level['code_snippet'];
        $hintText = trim((string) ($body['hint_text'] ?? '')) ?: $level['hint_text'];
        $expectedAnswer = trim((string) ($body['expected_answer'] ?? '')) ?: $level['expected_answer'];
        $points = isset($body['points']) && (int) $body['points'] > 0 ? (int) $body['points'] : (int) $level['points'];
        $dueDate = !empty($body['due_date']) ? trim((string) $body['due_date']) : null;
        $assignedBy = trim((string) ($body['assigned_by'] ?? '')) ?: 'Admin';

        $ins = $pdo->prepare("
            INSERT INTO student_level_assignments
                (enrollment_id, class_id, level_id, level_number, task_title, task_type, task_prompt, code_snippet, hint_text, expected_answer, points, due_date, assigned_by, status)
            VALUES
                (:eid, :cid, :lid, :lnum, :ttitle, :ttype, :tprompt, :code, :hint, :ans, :pts, :due, :aby, 'Assigned')
            ON DUPLICATE KEY UPDATE
                task_title = VALUES(task_title),
                task_type = VALUES(task_type),
                task_prompt = VALUES(task_prompt),
                code_snippet = VALUES(code_snippet),
                hint_text = VALUES(hint_text),
                expected_answer = VALUES(expected_answer),
                points = VALUES(points),
                due_date = VALUES(due_date),
                assigned_by = VALUES(assigned_by)
        ");

        foreach ($enrollmentIds as $eid) {
            $ins->execute([
                ':eid' => $eid,
                ':cid' => $classId,
                ':lid' => (int) $level['id'],
                ':lnum' => $levelNumber,
                ':ttitle' => $taskTitle,
                ':ttype' => $taskType,
                ':tprompt' => $taskPrompt,
                ':code' => $codeSnippet,
                ':hint' => $hintText,
                ':ans' => $expectedAnswer,
                ':pts' => $points,
                ':due' => $dueDate,
                ':aby' => $assignedBy,
            ]);
        }

        jsonResponse([
            'ok' => true,
            'assigned_count' => count($enrollmentIds),
            'level_number' => $levelNumber,
            'message' => "Admin assigned Level {$levelNumber} task (\"{$taskTitle}\") to " . count($enrollmentIds) . ' student(s).',
        ]);
    }

    private static function ensureLevelAssigned(PDO $pdo, int $enrollmentId, int $classId, int $levelNumber): void
    {
        $ins = $pdo->prepare("
            INSERT IGNORE INTO student_level_assignments
                (enrollment_id, class_id, level_id, level_number, task_title, task_type, task_prompt, code_snippet, hint_text, expected_answer, points, assigned_by, status)
            SELECT
                :eid,
                :cid,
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
                'Assigned'
            FROM class_levels cl
            WHERE cl.class_id = :cid2 AND cl.level_number = :lnum
            LIMIT 1
        ");
        $ins->execute([
            ':eid' => $enrollmentId,
            ':cid' => $classId,
            ':cid2' => $classId,
            ':lnum' => $levelNumber,
        ]);
    }

    private static function buildRoomClues(
        string $expectedAnswer,
        string $challengeType,
        string $hintText,
        int $levelNumber
    ): array {
        $ans = trim($expectedAnswer);
        $lower = strtolower($ans);

        $siblingMap = [
            '===' => ['==', '!==', '='],
            '0' => ['1', '-1', '2'],
            'let' => ['const', 'var', 'static'],
            '3' => ['2', '4', '0'],
            '$' => ['@', '#', '&'],
            'true' => ['false', 'null', '1'],
            'parse' => ['stringify', 'decode', 'from'],
            '[]' => ['[0]', 'null', '{}'],
            'key' => ['id', 'ref', 'index'],
            'usestate' => ['useEffect', 'useRef', 'useMemo'],
            'preventdefault' => ['stopPropagation', 'cancelBubble', 'returnFalse'],
            'disabled' => ['readonly', 'hidden', 'required'],
            'json' => ['text', 'blob', 'parse'],
            'unlocked' => ['locked', 'true', 'false'],
            'having' => ['WHERE', 'GROUP BY', 'ORDER BY'],
            'is null' => ['= NULL', 'NOT NULL', 'IS EMPTY'],
            'rollback' => ['commit', 'reset', 'undo'],
            'unique' => ['PRIMARY', 'INDEX', 'CHECK'],
            '401' => ['200', '403', '404'],
            '409' => ['400', '404', '500'],
            'cascade' => ['RESTRICT', 'SET NULL', 'NO ACTION'],
            'prepare' => ['query', 'exec', 'execute'],
            'for update' => ['LOCK IN SHARE', 'ORDER BY', 'LIMIT 1'],
            'begintransaction' => ['startTransaction', 'commit', 'openSession'],
            'password_hash' => ['md5', 'sha1', 'crypt'],
            'put' => ['POST', 'GET', 'PATCH'],
            'commit' => ['ROLLBACK', 'SAVEPOINT', 'BEGIN'],
            'void' => ['int', 'String', 'boolean'],
            'equals' => ['==', 'compareTo', 'matches'],
            'final' => ['static', 'const', 'abstract'],
            'arraylist' => ['LinkedList', 'HashSet', 'Vector'],
            'extends' => ['implements', 'super', 'inherits'],
            'implements' => ['extends', 'overrides', 'imports'],
            'hashmap' => ['TreeMap', 'ArrayList', 'HashSet'],
            'override' => ['Deprecated', 'SuppressWarnings', 'FunctionalInterface'],
            'catch' => ['finally', 'throw', 'except'],
            'restcontroller' => ['Service', 'Repository', 'Component'],
            'synchronized' => ['volatile', 'transient', 'atomic'],
            'findone' => ['findMany', 'getOne', 'selectOne'],
            '$set' => ['$push', '$inc', '$unset'],
            '$match' => ['$group', '$project', '$sort'],
            'verify' => ['sign', 'decode', 'encrypt'],
            'read_csv' => ['load_csv', 'open_csv', 'import_csv'],
            'dropna' => ['fillna', 'isna', 'drop'],
            'groupby' => ['sort_values', 'pivot', 'filter'],
            'temperature' => ['top_k', 'seed', 'max_tokens'],
            'rag' => ['FineTuning', 'Dropout', 'PCA'],
            'cosine' => ['manhattan', 'hamming', 'jaccard'],
            'attention' => ['Convolution', 'Pooling', 'Recurrence'],
            'def' => ['func', 'function', 'lambda'],
            'len' => ['size', 'count', 'length'],
            'lambda' => ['def', 'yield', 'async'],
            'train_test_split' => ['cross_val_score', 'GridSearchCV', 'fit_transform'],
            'standardscaler' => ['MinMaxScaler', 'PCA', 'LabelEncoder'],
            'overfitting' => ['underfitting', 'vanishing', 'drift'],
            'from' => ['RUN', 'CMD', 'COPY'],
            'build' => ['run', 'push', 'exec'],
            'chmod' => ['chown', 'chgrp', 'sudo'],
            'proxy_pass' => ['listen', 'root', 'rewrite'],
            'flex' => ['block', 'inline', 'float'],
            'queryselector' => ['getElementById', 'getElementsByClass', 'createElement'],
            'localstorage' => ['sessionStorage', 'cookies', 'indexedDB'],
            'textcontent' => ['innerHTML', 'outerHTML', 'value'],
        ];

        $typeFallbacks = [
            'Security Lock' => ['===', '401', 'prepare', 'password_hash', 'TOKEN_OK'],
            'SQL Repair' => ['HAVING', 'IS NULL', 'UNIQUE', 'CASCADE', 'FOR UPDATE'],
            'Output Trace' => ['0', 'true', 'json', 'unlocked', '3'],
            'System Design' => ['PUT', 'COMMIT', 'FOR UPDATE', 'beginTransaction', 'idempotent'],
            'Bug Fix' => ['let', '[]', 'key', 'disabled', 'rollBack'],
        ];

        $decoys = $siblingMap[$lower] ?? [];
        if ($decoys === [] && is_numeric($ans)) {
            $n = (int) $ans;
            $decoys = [(string) ($n + 1), (string) max(0, $n - 1), (string) ($n + 2)];
        }
        if (count($decoys) < 3) {
            $pool = $typeFallbacks[$challengeType] ?? $typeFallbacks['Bug Fix'];
            foreach ($pool as $cand) {
                if (strcasecmp($cand, $ans) !== 0 && !in_array($cand, $decoys, true)) {
                    $decoys[] = $cand;
                }
                if (count($decoys) >= 3) {
                    break;
                }
            }
        }
        $decoys = array_slice($decoys, 0, 3);

        // Combine real answer + 3 realistic decoys and deterministically shuffle by level number
        $tokens = $ans !== '' ? array_merge([$ans], $decoys) : $decoys;
        $seed = abs(crc32("room-{$levelNumber}-{$ans}"));
        $count = count($tokens);
        if ($count > 1) {
            for ($i = $count - 1; $i > 0; $i--) {
                $j = ($seed + $i * 7) % ($i + 1);
                $tmp = $tokens[$i];
                $tokens[$i] = $tokens[$j];
                $tokens[$j] = $tmp;
            }
        }

        $slotLabels = ['Bay A', 'Bay B', 'Bay C', 'Bay D'];
        $keycards = [];
        foreach ($tokens as $idx => $tok) {
            $keycards[] = [
                'slot' => $slotLabels[$idx] ?? ('Bay ' . ($idx + 1)),
                'token' => $tok,
            ];
        }

        $roomZone = $levelNumber <= 25
            ? 'Server Citadel · Chamber ' . $levelNumber
            : ($levelNumber <= 50
                ? 'Neon React Lab · Chamber ' . $levelNumber
                : ($levelNumber <= 75
                    ? 'SQL Vault · Chamber ' . $levelNumber
                    : 'Boss Spire · Chamber ' . $levelNumber));

        return [
            'chamber_name' => $roomZone,
            'sticky_note' => 'Recovered Sticky Note on Desk — Only ONE of these tokens fits the Exit Door Lock: ' . implode('  |  ', $tokens),
            'server_log' => "[TRACE L{$levelNumber}] Lock anomaly in {$challengeType} module. Engineer Clue: {$hintText}",
            'keycards' => $keycards,
        ];
    }
}
