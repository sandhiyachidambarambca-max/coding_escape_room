<?php

declare(strict_types=1);

class AttemptController
{
    public static function index(PDO $pdo): void
    {
        $status = trim((string) ($_GET['status'] ?? ''));
        $roomId = (int) ($_GET['room_id'] ?? 0);
        $internId = (int) ($_GET['intern_id'] ?? 0);

        $sql = "
            SELECT
                a.*,
                i.intern_code,
                i.full_name AS intern_name,
                i.email AS intern_email,
                i.track,
                i.batch,
                i.mentor_name,
                i.avatar_color,
                r.room_code,
                r.title AS room_title,
                r.category,
                r.difficulty,
                r.time_limit_mins,
                r.max_hints,
                (SELECT COUNT(*) FROM room_stages rs WHERE rs.room_id = r.id) AS total_stages,
                (SELECT COALESCE(SUM(rs.points), 0) FROM room_stages rs WHERE rs.room_id = r.id) AS max_points
            FROM intern_room_attempts a
            INNER JOIN interns i ON i.id = a.intern_id
            INNER JOIN escape_rooms r ON r.id = a.room_id
            WHERE 1=1
        ";
        $params = [];

        if ($status !== '' && $status !== 'All') {
            $sql .= ' AND a.status = :status';
            $params[':status'] = $status;
        }
        if ($roomId > 0) {
            $sql .= ' AND a.room_id = :room_id';
            $params[':room_id'] = $roomId;
        }
        if ($internId > 0) {
            $sql .= ' AND a.intern_id = :intern_id';
            $params[':intern_id'] = $internId;
        }

        $sql .= ' ORDER BY a.updated_at DESC, a.id DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        jsonResponse([
            'ok' => true,
            'attempts' => $stmt->fetchAll(),
        ]);
    }

    public static function start(PDO $pdo): void
    {
        $body = getJsonBody();
        requireFields($body, ['intern_id', 'room_id']);
        $internId = (int) $body['intern_id'];
        $roomId = (int) $body['room_id'];
        $reset = !empty($body['reset']);
        $initialStatus = $body['status'] ?? 'In Progress';
        if (!in_array($initialStatus, ['Not Started', 'In Progress'], true)) {
            $initialStatus = 'In Progress';
        }

        $existingStmt = $pdo->prepare('SELECT * FROM intern_room_attempts WHERE intern_id = :intern_id AND room_id = :room_id');
        $existingStmt->execute([':intern_id' => $internId, ':room_id' => $roomId]);
        $existing = $existingStmt->fetch();

        if ($existing) {
            $attemptId = (int) $existing['id'];
            if ($reset) {
                $pdo->prepare('DELETE FROM attempt_submissions WHERE attempt_id = :id')->execute([':id' => $attemptId]);
                $upd = $pdo->prepare("
                    UPDATE intern_room_attempts
                    SET current_stage = 1, status = :status, score = 0, hints_used = 0, elapsed_seconds = 0,
                        started_at = IF(:s1 = 'In Progress', NOW(), NULL), completed_at = NULL
                    WHERE id = :id
                ");
                $upd->execute([':status' => $initialStatus, ':s1' => $initialStatus, ':id' => $attemptId]);
            } elseif ($existing['status'] === 'Not Started' && $initialStatus === 'In Progress') {
                $pdo->prepare("
                    UPDATE intern_room_attempts
                    SET status = 'In Progress', started_at = COALESCE(started_at, NOW())
                    WHERE id = :id
                ")->execute([':id' => $attemptId]);
            }
            self::playState($pdo, $attemptId);
            return;
        }

        $ins = $pdo->prepare("
            INSERT INTO intern_room_attempts (intern_id, room_id, current_stage, status, score, hints_used, elapsed_seconds, mentor_notes, started_at)
            VALUES (:intern_id, :room_id, 1, :status, 0, 0, 0, :notes, IF(:s1 = 'In Progress', NOW(), NULL))
        ");
        $ins->execute([
            ':intern_id' => $internId,
            ':room_id' => $roomId,
            ':status' => $initialStatus,
            ':notes' => trim((string) ($body['mentor_notes'] ?? '')),
            ':s1' => $initialStatus,
        ]);

        self::playState($pdo, (int) $pdo->lastInsertId());
    }

    public static function playState(PDO $pdo, int $attemptId): void
    {
        $stmt = $pdo->prepare("
            SELECT
                a.*,
                i.intern_code,
                i.full_name AS intern_name,
                i.track,
                i.batch,
                i.avatar_color,
                r.room_code,
                r.title AS room_title,
                r.category,
                r.difficulty,
                r.time_limit_mins,
                r.max_hints,
                r.description
            FROM intern_room_attempts a
            INNER JOIN interns i ON i.id = a.intern_id
            INNER JOIN escape_rooms r ON r.id = a.room_id
            WHERE a.id = :id
        ");
        $stmt->execute([':id' => $attemptId]);
        $attempt = $stmt->fetch();
        if (!$attempt) {
            jsonError('Attempt not found.', 404);
        }

        $stageStmt = $pdo->prepare("
            SELECT id, room_id, stage_order, stage_title, puzzle_type, prompt, broken_code, points
            FROM room_stages
            WHERE room_id = :room_id
            ORDER BY stage_order ASC
        ");
        $stageStmt->execute([':room_id' => (int) $attempt['room_id']]);
        $stages = $stageStmt->fetchAll();

        $subStmt = $pdo->prepare("
            SELECT s.id, s.stage_id, s.submitted_answer, s.is_correct, s.submitted_at, rs.stage_order, rs.stage_title
            FROM attempt_submissions s
            INNER JOIN room_stages rs ON rs.id = s.stage_id
            WHERE s.attempt_id = :attempt_id
            ORDER BY s.id DESC
            LIMIT 20
        ");
        $subStmt->execute([':attempt_id' => $attemptId]);

        jsonResponse([
            'ok' => true,
            'attempt' => $attempt,
            'stages' => $stages,
            'submissions' => $subStmt->fetchAll(),
        ]);
    }

    public static function submitStage(PDO $pdo, int $attemptId): void
    {
        $body = getJsonBody();
        requireFields($body, ['answer']);
        $answer = trim((string) $body['answer']);
        $elapsed = isset($body['elapsed_seconds']) ? max(0, (int) $body['elapsed_seconds']) : null;

        $stmt = $pdo->prepare('SELECT * FROM intern_room_attempts WHERE id = :id');
        $stmt->execute([':id' => $attemptId]);
        $attempt = $stmt->fetch();
        if (!$attempt) {
            jsonError('Attempt not found.', 404);
        }

        if ($attempt['status'] === 'Escaped') {
            jsonError('Intern has already escaped this room.', 409);
        }
        if ($attempt['status'] === 'Locked Out') {
            jsonError('Attempt is locked out. Ask a mentor to unlock or reset it.', 409);
        }

        $roomId = (int) $attempt['room_id'];
        $currentOrder = (int) $attempt['current_stage'];

        $stageStmt = $pdo->prepare('SELECT * FROM room_stages WHERE room_id = :room_id AND stage_order = :stage_order');
        $stageStmt->execute([':room_id' => $roomId, ':stage_order' => $currentOrder]);
        $stage = $stageStmt->fetch();
        if (!$stage) {
            jsonError('Current stage not found.', 404);
        }

        $cntStmt = $pdo->prepare('SELECT COUNT(*) FROM room_stages WHERE room_id = :r');
        $cntStmt->execute([':r' => $roomId]);
        $totalStages = (int) $cntStmt->fetchColumn();

        $expected = trim((string) $stage['expected_answer']);
        $isCorrect = strcasecmp($answer, $expected) === 0 ? 1 : 0;

        $pdo->beginTransaction();
        try {
            $logStmt = $pdo->prepare("
                INSERT INTO attempt_submissions (attempt_id, stage_id, submitted_answer, is_correct)
                VALUES (:attempt_id, :stage_id, :submitted_answer, :is_correct)
            ");
            $logStmt->execute([
                ':attempt_id' => $attemptId,
                ':stage_id' => (int) $stage['id'],
                ':submitted_answer' => $answer,
                ':is_correct' => $isCorrect,
            ]);

            $newElapsed = $elapsed !== null ? max((int) $attempt['elapsed_seconds'], $elapsed) : (int) $attempt['elapsed_seconds'];

            if ($isCorrect === 1) {
                $newScore = (int) $attempt['score'] + (int) $stage['points'];
                $escaped = $currentOrder >= $totalStages;
                $newStage = $escaped ? $totalStages : $currentOrder + 1;
                $newStatus = $escaped ? 'Escaped' : 'In Progress';

                $upd = $pdo->prepare("
                    UPDATE intern_room_attempts
                    SET current_stage = :stage,
                        status = :status,
                        score = :score,
                        elapsed_seconds = :elapsed,
                        started_at = COALESCE(started_at, NOW()),
                        completed_at = IF(:is_escaped = 1, NOW(), NULL)
                    WHERE id = :id
                ");
                $upd->execute([
                    ':stage' => $newStage,
                    ':status' => $newStatus,
                    ':score' => $newScore,
                    ':elapsed' => $newElapsed,
                    ':is_escaped' => $escaped ? 1 : 0,
                    ':id' => $attemptId,
                ]);
            } else {
                $upd = $pdo->prepare("
                    UPDATE intern_room_attempts
                    SET status = 'In Progress',
                        elapsed_seconds = :elapsed,
                        started_at = COALESCE(started_at, NOW())
                    WHERE id = :id
                ");
                $upd->execute([
                    ':elapsed' => $newElapsed,
                    ':id' => $attemptId,
                ]);
            }

            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        // Return updated state + verdict
        $stateStmt = $pdo->prepare('SELECT * FROM intern_room_attempts WHERE id = :id');
        $stateStmt->execute([':id' => $attemptId]);
        $updated = $stateStmt->fetch();

        jsonResponse([
            'ok' => true,
            'is_correct' => (bool) $isCorrect,
            'message' => $isCorrect
                ? ($updated['status'] === 'Escaped'
                    ? 'All locks cracked! Intern escaped the Coding Escape Room.'
                    : 'Lock opened! Advancing to next stage.')
                : 'Incorrect key. Inspect the code snippet or use a hint.',
            'attempt' => $updated,
        ]);
    }

    public static function useHint(PDO $pdo, int $attemptId): void
    {
        $stmt = $pdo->prepare("
            SELECT a.*, r.max_hints
            FROM intern_room_attempts a
            INNER JOIN escape_rooms r ON r.id = a.room_id
            WHERE a.id = :id
        ");
        $stmt->execute([':id' => $attemptId]);
        $attempt = $stmt->fetch();
        if (!$attempt) {
            jsonError('Attempt not found.', 404);
        }

        if ((int) $attempt['hints_used'] >= (int) $attempt['max_hints']) {
            jsonError('Maximum hints already used for this escape room.', 422);
        }

        $stageStmt = $pdo->prepare('SELECT stage_title, hint_text FROM room_stages WHERE room_id = :room_id AND stage_order = :stage_order');
        $stageStmt->execute([
            ':room_id' => (int) $attempt['room_id'],
            ':stage_order' => (int) $attempt['current_stage'],
        ]);
        $stage = $stageStmt->fetch();
        if (!$stage) {
            jsonError('Current stage not found.', 404);
        }

        $newScore = max(0, (int) $attempt['score'] - 15);
        $upd = $pdo->prepare("
            UPDATE intern_room_attempts
            SET hints_used = hints_used + 1,
                score = :score,
                status = IF(status = 'Not Started', 'In Progress', status),
                started_at = COALESCE(started_at, NOW())
            WHERE id = :id
        ");
        $upd->execute([':score' => $newScore, ':id' => $attemptId]);

        jsonResponse([
            'ok' => true,
            'hint_text' => $stage['hint_text'],
            'hints_used' => (int) $attempt['hints_used'] + 1,
            'max_hints' => (int) $attempt['max_hints'],
            'score' => $newScore,
        ]);
    }

    public static function update(PDO $pdo, int $attemptId): void
    {
        $body = getJsonBody();

        if (!empty($body['reset'])) {
            $pdo->prepare('DELETE FROM attempt_submissions WHERE attempt_id = :id')->execute([':id' => $attemptId]);
            $pdo->prepare("
                UPDATE intern_room_attempts
                SET current_stage = 1, status = 'Not Started', score = 0, hints_used = 0, elapsed_seconds = 0,
                    started_at = NULL, completed_at = NULL
                WHERE id = :id
            ")->execute([':id' => $attemptId]);
        }

        $sets = [];
        $params = [':id' => $attemptId];
        if (array_key_exists('mentor_notes', $body)) {
            $sets[] = 'mentor_notes = :mentor_notes';
            $params[':mentor_notes'] = trim((string) $body['mentor_notes']);
        }
        if (array_key_exists('status', $body) && in_array($body['status'], ['Not Started', 'In Progress', 'Escaped', 'Locked Out'], true)) {
            $sets[] = 'status = :status';
            $params[':status'] = $body['status'];
        }
        if ($sets !== []) {
            $sql = 'UPDATE intern_room_attempts SET ' . implode(', ', $sets) . ' WHERE id = :id';
            $pdo->prepare($sql)->execute($params);
        }

        self::playState($pdo, $attemptId);
    }
}
