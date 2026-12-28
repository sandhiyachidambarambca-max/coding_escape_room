<?php

declare(strict_types=1);

class RoomController
{
    public static function index(PDO $pdo): void
    {
        $rooms = $pdo->query("
            SELECT
                r.*,
                (SELECT COUNT(*) FROM room_stages rs WHERE rs.room_id = r.id) AS stage_count,
                (SELECT COALESCE(SUM(rs.points), 0) FROM room_stages rs WHERE rs.room_id = r.id) AS max_points,
                (SELECT COUNT(*) FROM intern_room_attempts a WHERE a.room_id = r.id) AS attempt_count,
                (SELECT COUNT(*) FROM intern_room_attempts a WHERE a.room_id = r.id AND a.status = 'Escaped') AS escaped_count
            FROM escape_rooms r
            ORDER BY r.id ASC
        ")->fetchAll();

        $stageStmt = $pdo->query("
            SELECT id, room_id, stage_order, stage_title, puzzle_type, prompt, broken_code, hint_text, expected_answer, points
            FROM room_stages
            ORDER BY room_id ASC, stage_order ASC
        ");
        $stagesByRoom = [];
        foreach ($stageStmt->fetchAll() as $stage) {
            $stagesByRoom[(int) $stage['room_id']][] = $stage;
        }

        foreach ($rooms as &$room) {
            $rid = (int) $room['id'];
            $room['is_active'] = (int) $room['is_active'];
            $room['stages'] = $stagesByRoom[$rid] ?? [];
        }

        jsonResponse([
            'ok' => true,
            'rooms' => $rooms,
        ]);
    }

    public static function show(PDO $pdo, int $id): void
    {
        $stmt = $pdo->prepare('SELECT * FROM escape_rooms WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $room = $stmt->fetch();
        if (!$room) {
            jsonError('Escape room not found.', 404);
        }

        $mode = $_GET['mode'] ?? 'admin';
        $cols = $mode === 'play'
            ? 'id, room_id, stage_order, stage_title, puzzle_type, prompt, broken_code, points'
            : 'id, room_id, stage_order, stage_title, puzzle_type, prompt, broken_code, hint_text, expected_answer, points';

        $stageStmt = $pdo->prepare("SELECT {$cols} FROM room_stages WHERE room_id = :id ORDER BY stage_order ASC");
        $stageStmt->execute([':id' => $id]);

        $room['is_active'] = (int) $room['is_active'];
        $room['stages'] = $stageStmt->fetchAll();

        jsonResponse(['ok' => true, 'room' => $room]);
    }

    public static function store(PDO $pdo): void
    {
        $body = getJsonBody();
        requireFields($body, ['title', 'category', 'difficulty', 'time_limit_mins', 'description']);

        $stages = $body['stages'] ?? [];
        if (!is_array($stages) || count($stages) === 0) {
            jsonError('At least one escape stage/lock is required.', 422);
        }

        $nextNum = (int) $pdo->query('SELECT COALESCE(MAX(id), 0) + 1 FROM escape_rooms')->fetchColumn();
        $roomCode = trim((string) ($body['room_code'] ?? ''));
        if ($roomCode === '') {
            $roomCode = sprintf('ROOM-MOD-%02d', $nextNum);
        }

        $pdo->beginTransaction();
        try {
            $roomStmt = $pdo->prepare("
                INSERT INTO escape_rooms (room_code, title, category, difficulty, time_limit_mins, max_hints, description, is_active)
                VALUES (:room_code, :title, :category, :difficulty, :time_limit_mins, :max_hints, :description, :is_active)
            ");
            $roomStmt->execute([
                ':room_code' => $roomCode,
                ':title' => trim((string) $body['title']),
                ':category' => trim((string) $body['category']),
                ':difficulty' => trim((string) $body['difficulty']),
                ':time_limit_mins' => (int) $body['time_limit_mins'],
                ':max_hints' => (int) ($body['max_hints'] ?? 3),
                ':description' => trim((string) $body['description']),
                ':is_active' => isset($body['is_active']) ? (int) (bool) $body['is_active'] : 1,
            ]);

            $roomId = (int) $pdo->lastInsertId();
            $stageStmt = $pdo->prepare("
                INSERT INTO room_stages (room_id, stage_order, stage_title, puzzle_type, prompt, broken_code, hint_text, expected_answer, points)
                VALUES (:room_id, :stage_order, :stage_title, :puzzle_type, :prompt, :broken_code, :hint_text, :expected_answer, :points)
            ");

            foreach ($stages as $idx => $stage) {
                $stageStmt->execute([
                    ':room_id' => $roomId,
                    ':stage_order' => $idx + 1,
                    ':stage_title' => trim((string) ($stage['stage_title'] ?? ('Lock ' . ($idx + 1)))),
                    ':puzzle_type' => trim((string) ($stage['puzzle_type'] ?? 'Bug Fix')),
                    ':prompt' => trim((string) ($stage['prompt'] ?? '')),
                    ':broken_code' => (string) ($stage['broken_code'] ?? ''),
                    ':hint_text' => trim((string) ($stage['hint_text'] ?? 'Inspect the syntax carefully.')),
                    ':expected_answer' => trim((string) ($stage['expected_answer'] ?? '')),
                    ':points' => (int) ($stage['points'] ?? 100),
                ]);
            }

            $pdo->commit();
            self::show($pdo, $roomId);
        } catch (Throwable $e) {
            $pdo->rollBack();
            if ($e instanceof PDOException && (int) $e->getCode() === 23000) {
                jsonError('A room with that room code already exists.', 409);
            }
            throw $e;
        }
    }

    public static function toggle(PDO $pdo, int $id): void
    {
        $stmt = $pdo->prepare('UPDATE escape_rooms SET is_active = 1 - is_active WHERE id = :id');
        $stmt->execute([':id' => $id]);
        if ($stmt->rowCount() === 0) {
            jsonError('Escape room not found.', 404);
        }
        self::show($pdo, $id);
    }
}
