<?php

declare(strict_types=1);

class RewardController
{
    public static function index(PDO $pdo): void
    {
        $status = trim((string) ($_GET['status'] ?? ''));

        $sql = "
            SELECT
                cr.*,
                i.intern_code,
                i.full_name AS intern_name,
                i.email AS intern_email,
                i.college,
                i.track,
                i.avatar_color,
                c.class_code,
                c.title AS class_title,
                c.total_levels,
                e.completed_levels,
                e.total_score,
                e.completed_at AS track_completed_at
            FROM company_rewards cr
            INNER JOIN interns i ON i.id = cr.intern_id
            INNER JOIN classes c ON c.id = cr.class_id
            INNER JOIN student_class_enrollments e ON e.id = cr.enrollment_id
            WHERE 1=1
        ";
        $params = [];

        if ($status !== '' && $status !== 'All') {
            $sql .= ' AND cr.status = :status';
            $params[':status'] = $status;
        }

        $sql .= ' ORDER BY cr.unlocked_at DESC, cr.id DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rewards = $stmt->fetchAll();

        $summary = $pdo->query("
            SELECT
                COUNT(*) AS total_rewards,
                SUM(CASE WHEN status = 'Unlocked - Pending Approval' THEN 1 ELSE 0 END) AS pending_count,
                SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) AS approved_count,
                SUM(CASE WHEN status = 'Dispatched' THEN 1 ELSE 0 END) AS dispatched_count
            FROM company_rewards
        ")->fetch();

        $approaching = $pdo->query("
            SELECT
                e.id AS enrollment_id,
                e.current_level,
                e.completed_levels,
                e.total_score,
                i.intern_code,
                i.full_name AS intern_name,
                i.avatar_color,
                c.class_code,
                c.title AS class_title,
                c.total_levels,
                c.reward_title
            FROM student_class_enrollments e
            INNER JOIN interns i ON i.id = e.intern_id
            INNER JOIN classes c ON c.id = e.class_id
            WHERE e.status = 'In Progress'
            ORDER BY e.completed_levels DESC
            LIMIT 8
        ")->fetchAll();

        $catalog = $pdo->query("
            SELECT *
            FROM reward_catalog
            ORDER BY FIELD(category, 'XP', 'Badge', 'Trophy', 'Certificate'), required_level ASC, id ASC
        ")->fetchAll();

        foreach ($catalog as &$item) {
            $item['id'] = (int) $item['id'];
            $item['required_level'] = (int) $item['required_level'];
            $item['is_active'] = (int) $item['is_active'];
        }

        $claims = $pdo->query('SELECT enrollment_id, catalog_id, bonus_xp, claimed_at FROM student_bonus_claims')->fetchAll();

        jsonResponse([
            'ok' => true,
            'rewards' => $rewards,
            'catalog' => $catalog,
            'bonus_claims' => $claims,
            'summary' => [
                'total_rewards' => (int) ($summary['total_rewards'] ?? 0),
                'pending_count' => (int) ($summary['pending_count'] ?? 0),
                'approved_count' => (int) ($summary['approved_count'] ?? 0),
                'dispatched_count' => (int) ($summary['dispatched_count'] ?? 0),
            ],
            'approaching' => $approaching,
        ]);
    }

    public static function storeCatalogItem(PDO $pdo): void
    {
        $body = getJsonBody();
        requireFields($body, ['category', 'title', 'reward_value']);

        $category = trim((string) $body['category']);
        $allowedCategories = ['XP', 'Badge', 'Trophy', 'Certificate'];
        if (!in_array($category, $allowedCategories, true)) {
            jsonError('category must be XP, Badge, Trophy, or Certificate.', 422);
        }

        $ins = $pdo->prepare("
            INSERT INTO reward_catalog (category, title, description, reward_value, required_level, color, is_active)
            VALUES (:cat, :title, :desc, :val, :req, :color, :active)
        ");
        $ins->execute([
            ':cat' => $category,
            ':title' => trim((string) $body['title']),
            ':desc' => trim((string) ($body['description'] ?? '')),
            ':val' => trim((string) $body['reward_value']),
            ':req' => max(0, min(100, (int) ($body['required_level'] ?? 25))),
            ':color' => trim((string) ($body['color'] ?? '#22d3ee')),
            ':active' => array_key_exists('is_active', $body) ? ((int) !empty($body['is_active'])) : 1,
        ]);

        $id = (int) $pdo->lastInsertId();
        $row = $pdo->prepare('SELECT * FROM reward_catalog WHERE id = :id');
        $row->execute([':id' => $id]);
        jsonResponse(['ok' => true, 'item' => $row->fetch()], 201);
    }

    public static function updateCatalogItem(PDO $pdo, int $id): void
    {
        $body = getJsonBody();
        $allowedCategories = ['XP', 'Badge', 'Trophy', 'Certificate'];
        $sets = [];
        $params = [':id' => $id];

        if (array_key_exists('category', $body)) {
            $cat = trim((string) $body['category']);
            if (!in_array($cat, $allowedCategories, true)) {
                jsonError('Invalid reward category.', 422);
            }
            $sets[] = 'category = :category';
            $params[':category'] = $cat;
        }
        foreach (['title', 'description', 'reward_value', 'color'] as $col) {
            if (array_key_exists($col, $body)) {
                $sets[] = "{$col} = :{$col}";
                $params[":{$col}"] = trim((string) $body[$col]);
            }
        }
        if (array_key_exists('required_level', $body)) {
            $sets[] = 'required_level = :required_level';
            $params[':required_level'] = max(0, min(100, (int) $body['required_level']));
        }
        if (array_key_exists('is_active', $body)) {
            $sets[] = 'is_active = :is_active';
            $params[':is_active'] = !empty($body['is_active']) ? 1 : 0;
        }

        if ($sets === []) {
            jsonError('No valid fields supplied.', 422);
        }

        $pdo->prepare('UPDATE reward_catalog SET ' . implode(', ', $sets) . ' WHERE id = :id')
            ->execute($params);

        $row = $pdo->prepare('SELECT * FROM reward_catalog WHERE id = :id');
        $row->execute([':id' => $id]);
        $item = $row->fetch();
        if (!$item) {
            jsonError('Reward item not found.', 404);
        }
        jsonResponse(['ok' => true, 'item' => $item]);
    }

    public static function destroyCatalogItem(PDO $pdo, int $id): void
    {
        $stmt = $pdo->prepare('DELETE FROM reward_catalog WHERE id = :id');
        $stmt->execute([':id' => $id]);
        if ($stmt->rowCount() === 0) {
            jsonError('Reward item not found.', 404);
        }
        jsonResponse(['ok' => true, 'deleted_id' => $id]);
    }

    public static function claimBonus(PDO $pdo, int $enrollmentId): void
    {
        $body = getJsonBody();
        $catalogId = isset($body['catalog_id']) ? (int) $body['catalog_id'] : 0;
        if ($catalogId <= 0) {
            jsonError('Valid catalog_id is required.', 422);
        }

        $pdo->beginTransaction();
        try {
            $eStmt = $pdo->prepare('SELECT * FROM student_class_enrollments WHERE id = :eid FOR UPDATE');
            $eStmt->execute([':eid' => $enrollmentId]);
            $enr = $eStmt->fetch();
            if (!$enr) {
                $pdo->rollBack();
                jsonError('Enrollment not found.', 404);
            }

            $cStmt = $pdo->prepare('SELECT * FROM reward_catalog WHERE id = :cid');
            $cStmt->execute([':cid' => $catalogId]);
            $cat = $cStmt->fetch();
            if (!$cat) {
                $pdo->rollBack();
                jsonError('Milestone reward not found.', 404);
            }

            $req = (int) $cat['required_level'];
            if ((int) $enr['completed_levels'] < $req) {
                $pdo->rollBack();
                jsonError("Complete Level {$req} first to unlock this Bonus XP!", 409);
            }

            preg_match('/\d[\d,]*/', (string) $cat['reward_value'], $m);
            $bonusXp = !empty($m[0]) ? (int) str_replace(',', '', $m[0]) : 500;
            if ($bonusXp <= 0) {
                $bonusXp = 500;
            }

            $ins = $pdo->prepare('INSERT IGNORE INTO student_bonus_claims (enrollment_id, catalog_id, bonus_xp) VALUES (:eid, :cid, :xp)');
            $ins->execute([':eid' => $enrollmentId, ':cid' => $catalogId, ':xp' => $bonusXp]);

            if ($ins->rowCount() > 0) {
                $pdo->prepare('UPDATE student_class_enrollments SET total_score = total_score + :xp WHERE id = :eid')
                    ->execute([':xp' => $bonusXp, ':eid' => $enrollmentId]);
            }

            $pdo->commit();
            jsonResponse([
                'ok' => true,
                'already_claimed' => $ins->rowCount() === 0,
                'bonus_xp' => $bonusXp,
                'message' => $ins->rowCount() > 0
                    ? "+{$bonusXp} Bonus XP added to your account for {$cat['title']}!"
                    : "Bonus XP for {$cat['title']} was already claimed.",
            ]);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function update(PDO $pdo, int $rewardId): void
    {
        $body = getJsonBody();
        $allowedStatuses = ['Unlocked - Pending Approval', 'Approved', 'Dispatched'];

        $stmt = $pdo->prepare('SELECT * FROM company_rewards WHERE id = :id');
        $stmt->execute([':id' => $rewardId]);
        $existing = $stmt->fetch();
        if (!$existing) {
            jsonError('Company reward record not found.', 404);
        }

        $sets = [];
        $params = [':id' => $rewardId];

        if (array_key_exists('status', $body)) {
            $newStatus = trim((string) $body['status']);
            if (!in_array($newStatus, $allowedStatuses, true)) {
                jsonError('Invalid reward status.', 422);
            }
            $sets[] = 'status = :status';
            $params[':status'] = $newStatus;
            if (in_array($newStatus, ['Approved', 'Dispatched'], true) && empty($existing['issued_at'])) {
                $sets[] = 'issued_at = NOW()';
            }
        }

        foreach (['company_notes', 'approved_by', 'reward_title', 'reward_value', 'company_name'] as $col) {
            if (array_key_exists($col, $body)) {
                $sets[] = "{$col} = :{$col}";
                $params[":{$col}"] = trim((string) $body[$col]);
            }
        }

        if (array_key_exists('reward_type', $body)) {
            $allowedTypes = ['PPO Offer', 'Cash Bonus', 'Tech Kit & Swag', 'Certificate & Stipend'];
            $rt = trim((string) $body['reward_type']);
            if (in_array($rt, $allowedTypes, true)) {
                $sets[] = 'reward_type = :reward_type';
                $params[':reward_type'] = $rt;
            }
        }

        if ($sets === []) {
            jsonError('No valid fields supplied to update reward.', 422);
        }

        $sql = 'UPDATE company_rewards SET ' . implode(', ', $sets) . ' WHERE id = :id';
        $pdo->prepare($sql)->execute($params);

        $row = $pdo->prepare('SELECT * FROM company_rewards WHERE id = :id');
        $row->execute([':id' => $rewardId]);

        jsonResponse(['ok' => true, 'reward' => $row->fetch()]);
    }
}
