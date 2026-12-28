<?php

declare(strict_types=1);

require_once __DIR__ . '/../helpers/LevelGenerator.php';

class LevelPackController
{
    public static function index(PDO $pdo): void
    {
        $packs = $pdo->query("
            SELECT
                lp.*,
                (SELECT COUNT(*) FROM level_pack_items lpi WHERE lpi.pack_id = lp.id) AS item_count,
                (SELECT COUNT(*) FROM classes c WHERE c.level_pack_id = lp.id) AS assigned_classes_count
            FROM level_packs lp
            ORDER BY lp.id DESC
        ")->fetchAll();

        foreach ($packs as &$p) {
            $p['id'] = (int) $p['id'];
            $p['total_levels'] = (int) $p['total_levels'];
            $p['item_count'] = (int) $p['item_count'];
            $p['assigned_classes_count'] = (int) $p['assigned_classes_count'];
        }

        jsonResponse(['ok' => true, 'packs' => $packs]);
    }

    public static function show(PDO $pdo, int $id): void
    {
        $stmt = $pdo->prepare("
            SELECT
                lp.*,
                (SELECT COUNT(*) FROM classes c WHERE c.level_pack_id = lp.id) AS assigned_classes_count
            FROM level_packs lp
            WHERE lp.id = :id
        ");
        $stmt->execute([':id' => $id]);
        $pack = $stmt->fetch();
        if (!$pack) {
            jsonError('100-Level Pack not found.', 404);
        }

        $pack['id'] = (int) $pack['id'];
        $pack['total_levels'] = (int) $pack['total_levels'];
        $pack['assigned_classes_count'] = (int) $pack['assigned_classes_count'];

        $itemsStmt = $pdo->prepare("
            SELECT id, pack_id, level_number, tier_name, title, challenge_type, prompt, code_snippet, hint_text, expected_answer, points
            FROM level_pack_items
            WHERE pack_id = :pid
            ORDER BY level_number ASC
        ");
        $itemsStmt->execute([':pid' => $id]);

        jsonResponse([
            'ok' => true,
            'pack' => $pack,
            'levels' => $itemsStmt->fetchAll(),
        ]);
    }

    public static function store(PDO $pdo): void
    {
        $body = getJsonBody();
        requireFields($body, ['title', 'category']);

        $totalLevels = isset($body['total_levels']) ? max(1, min(100, (int) $body['total_levels'])) : 100;
        $nextNum = (int) $pdo->query('SELECT COALESCE(MAX(id), 0) + 1 FROM level_packs')->fetchColumn();
        $packCode = trim((string) ($body['pack_code'] ?? ''));
        if ($packCode === '') {
            $packCode = sprintf('PACK-%03d-%d', $nextNum, $totalLevels);
        }

        $pdo->beginTransaction();
        try {
            $ins = $pdo->prepare("
                INSERT INTO level_packs (pack_code, title, category, total_levels, description)
                VALUES (:code, :title, :category, :total_levels, :description)
            ");
            $ins->execute([
                ':code' => $packCode,
                ':title' => trim((string) $body['title']),
                ':category' => trim((string) $body['category']),
                ':total_levels' => $totalLevels,
                ':description' => trim((string) ($body['description'] ?? '100 sequential coding levels created by Admin.')),
            ]);
            $packId = (int) $pdo->lastInsertId();

            LevelGenerator::generateLevelsForPack(
                $pdo,
                $packId,
                trim((string) $body['category']),
                $totalLevels
            );

            $pdo->commit();
            self::show($pdo, $packId);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if ($e instanceof PDOException && (int) $e->getCode() === 23000) {
                jsonError('A 100-level pack with that code already exists.', 409);
            }
            throw $e;
        }
    }

    public static function upsertLevel(PDO $pdo, int $packId, int $levelNumber): void
    {
        $body = getJsonBody();
        requireFields($body, ['title', 'prompt', 'expected_answer']);

        if ($levelNumber < 1 || $levelNumber > 100) {
            jsonError('level_number must be between 1 and 100.', 422);
        }

        $packCheck = $pdo->prepare('SELECT id FROM level_packs WHERE id = :id');
        $packCheck->execute([':id' => $packId]);
        if (!$packCheck->fetch()) {
            jsonError('100-Level Pack not found.', 404);
        }

        $tierName = LevelGenerator::tierNameForLevel($levelNumber);
        $challengeType = trim((string) ($body['challenge_type'] ?? 'Bug Fix'));
        $allowedTypes = ['Bug Fix', 'Output Trace', 'SQL Repair', 'Security Lock', 'System Design'];
        if (!in_array($challengeType, $allowedTypes, true)) {
            $challengeType = 'Bug Fix';
        }

        $ins = $pdo->prepare("
            INSERT INTO level_pack_items
                (pack_id, level_number, tier_name, title, challenge_type, prompt, code_snippet, hint_text, expected_answer, points)
            VALUES
                (:pid, :lnum, :tier, :title, :ctype, :prompt, :code, :hint, :ans, :pts)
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
        $ins->execute([
            ':pid' => $packId,
            ':lnum' => $levelNumber,
            ':tier' => $tierName,
            ':title' => trim((string) $body['title']),
            ':ctype' => $challengeType,
            ':prompt' => trim((string) $body['prompt']),
            ':code' => (string) ($body['code_snippet'] ?? ''),
            ':hint' => trim((string) ($body['hint_text'] ?? 'Review the question and code snippet carefully.')),
            ':ans' => trim((string) $body['expected_answer']),
            ':pts' => max(10, (int) ($body['points'] ?? 50)),
        ]);

        // Also sync updated count on pack header
        $pdo->prepare('UPDATE level_packs SET total_levels = GREATEST(total_levels, :lnum) WHERE id = :pid')
            ->execute([':lnum' => $levelNumber, ':pid' => $packId]);

        $row = $pdo->prepare('SELECT * FROM level_pack_items WHERE pack_id = :pid AND level_number = :lnum');
        $row->execute([':pid' => $packId, ':lnum' => $levelNumber]);

        jsonResponse(['ok' => true, 'level' => $row->fetch()]);
    }

    public static function destroyLevel(PDO $pdo, int $packId, int $levelNumber): void
    {
        $stmt = $pdo->prepare('DELETE FROM level_pack_items WHERE pack_id = :pid AND level_number = :lnum');
        $stmt->execute([':pid' => $packId, ':lnum' => $levelNumber]);
        if ($stmt->rowCount() === 0) {
            jsonError("Level {$levelNumber} not found in pack.", 404);
        }
        $cntStmt = $pdo->prepare('SELECT COUNT(*) FROM level_pack_items WHERE pack_id = :pid');
        $cntStmt->execute([':pid' => $packId]);
        $remaining = (int) $cntStmt->fetchColumn();
        $pdo->prepare('UPDATE level_packs SET total_levels = :tot WHERE id = :pid')
            ->execute([':tot' => max(1, $remaining), ':pid' => $packId]);

        jsonResponse(['ok' => true, 'deleted_level' => $levelNumber, 'remaining_levels' => $remaining]);
    }

    public static function destroy(PDO $pdo, int $id): void
    {
        $pdo->prepare('UPDATE classes SET level_pack_id = NULL WHERE level_pack_id = :id')->execute([':id' => $id]);
        $stmt = $pdo->prepare('DELETE FROM level_packs WHERE id = :id');
        $stmt->execute([':id' => $id]);
        if ($stmt->rowCount() === 0) {
            jsonError('100-Level Pack not found.', 404);
        }
        jsonResponse(['ok' => true, 'deleted_id' => $id]);
    }
}
