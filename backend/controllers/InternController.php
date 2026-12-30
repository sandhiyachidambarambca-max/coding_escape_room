<?php

declare(strict_types=1);

require_once __DIR__ . '/../helpers/LevelGenerator.php';

class InternController
{
    public static function index(PDO $pdo): void
    {
        $search = trim((string) ($_GET['search'] ?? ''));
        $track = trim((string) ($_GET['track'] ?? ''));
        $status = trim((string) ($_GET['status'] ?? ''));

        $sql = "
            SELECT
                i.*,
                DATE_ADD(i.first_domain_chosen_at, INTERVAL 2 DAY) AS domain_change_deadline,
                CASE
                    WHEN i.first_domain_chosen_at IS NULL THEN NULL
                    ELSE GREATEST(0, TIMESTAMPDIFF(SECOND, NOW(), DATE_ADD(i.first_domain_chosen_at, INTERVAL 2 DAY)))
                END AS domain_change_seconds_left,
                CASE
                    WHEN i.first_domain_chosen_at IS NULL OR NOW() <= DATE_ADD(i.first_domain_chosen_at, INTERVAL 2 DAY) THEN 1
                    ELSE 0
                END AS can_change_domain,
                COUNT(a.id) AS assigned_rooms,
                SUM(CASE WHEN a.status = 'Escaped' THEN 1 ELSE 0 END) AS escaped_rooms,
                SUM(CASE WHEN a.status = 'In Progress' THEN 1 ELSE 0 END) AS active_rooms,
                COALESCE(SUM(a.score), 0) AS total_score
            FROM interns i
            LEFT JOIN intern_room_attempts a ON a.intern_id = i.id
            WHERE 1=1
        ";
        $params = [];

        if ($search !== '') {
            $sql .= ' AND (i.full_name LIKE :s1 OR i.intern_code LIKE :s2 OR i.email LIKE :s3 OR i.college LIKE :s4)';
            $like = '%' . $search . '%';
            $params[':s1'] = $like;
            $params[':s2'] = $like;
            $params[':s3'] = $like;
            $params[':s4'] = $like;
        }
        if ($track !== '' && $track !== 'All') {
            $sql .= ' AND i.track = :track';
            $params[':track'] = $track;
        }
        if ($status !== '' && $status !== 'All') {
            $sql .= ' AND i.status = :status';
            $params[':status'] = $status;
        }

        $sql .= ' GROUP BY i.id ORDER BY i.id DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        jsonResponse([
            'ok' => true,
            'interns' => $stmt->fetchAll(),
        ]);
    }

    public static function store(PDO $pdo): void
    {
        $body = getJsonBody();
        requireFields($body, ['full_name', 'email', 'college', 'mentor_name', 'batch']);

        $palette = ['#10b981', '#06b6d4', '#8b5cf6', '#f59e0b', '#ec4899', '#3b82f6', '#14b8a6'];
        $color = $body['avatar_color'] ?? $palette[array_rand($palette)];

        $nextNum = (int) $pdo->query('SELECT COALESCE(MAX(id), 0) + 1 FROM interns')->fetchColumn();
        $code = trim((string) ($body['intern_code'] ?? ''));
        if ($code === '') {
            $code = sprintf('INT-2026-%02d', $nextNum);
        }

        $trackVal = trim((string) ($body['track'] ?? ''));
        if ($trackVal === '') {
            $trackVal = 'Pending Domain';
        }

        $stmt = $pdo->prepare("
            INSERT INTO interns (intern_code, full_name, email, college, track, mentor_name, batch, avatar_color, status)
            VALUES (:code, :full_name, :email, :college, :track, :mentor_name, :batch, :avatar_color, :status)
        ");

        try {
            $stmt->execute([
                ':code' => $code,
                ':full_name' => trim((string) $body['full_name']),
                ':email' => trim((string) $body['email']),
                ':college' => trim((string) $body['college']),
                ':track' => $trackVal,
                ':mentor_name' => trim((string) $body['mentor_name']),
                ':batch' => trim((string) $body['batch']),
                ':avatar_color' => $color,
                ':status' => $body['status'] ?? 'Active',
            ]);
        } catch (PDOException $e) {
            if ((int) $e->getCode() === 23000) {
                jsonError('An intern with that email or intern code already exists.', 409);
            }
            throw $e;
        }

        $id = (int) $pdo->lastInsertId();
        $created = $pdo->prepare('SELECT * FROM interns WHERE id = :id');
        $created->execute([':id' => $id]);

        jsonResponse(['ok' => true, 'intern' => $created->fetch()], 201);
    }

    public static function update(PDO $pdo, int $id): void
    {
        $body = getJsonBody();
        $allowed = ['full_name', 'email', 'college', 'track', 'mentor_name', 'batch', 'status', 'avatar_color'];
        $sets = [];
        $params = [':id' => $id];

        foreach ($allowed as $col) {
            if (array_key_exists($col, $body)) {
                $sets[] = "{$col} = :{$col}";
                $params[":{$col}"] = trim((string) $body[$col]);
            }
        }

        if ($sets === []) {
            jsonError('No valid fields supplied for update.', 422);
        }

        $sql = 'UPDATE interns SET ' . implode(', ', $sets) . ' WHERE id = :id';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        $row = $pdo->prepare('SELECT * FROM interns WHERE id = :id');
        $row->execute([':id' => $id]);
        $intern = $row->fetch();
        if (!$intern) {
            jsonError('Intern not found.', 404);
        }

        jsonResponse(['ok' => true, 'intern' => $intern]);
    }

    public static function destroy(PDO $pdo, int $id): void
    {
        $stmt = $pdo->prepare('DELETE FROM interns WHERE id = :id');
        $stmt->execute([':id' => $id]);
        if ($stmt->rowCount() === 0) {
            jsonError('Intern not found.', 404);
        }
        jsonResponse(['ok' => true, 'deleted_id' => $id]);
    }

    public static function requestDomain(PDO $pdo, int $id): void
    {
        $body = getJsonBody();
        requireFields($body, ['domain']);

        $domain = LevelGenerator::normalizeDomain((string) $body['domain']);
        if (!in_array($domain, LevelGenerator::ALLOWED_DOMAINS, true)) {
            jsonError('Unsupported domain selected. Please choose from the available course list.', 422);
        }

        $chk = $pdo->prepare("
            SELECT
                *,
                TIMESTAMPDIFF(SECOND, NOW(), DATE_ADD(first_domain_chosen_at, INTERVAL 2 DAY)) AS secs_left
            FROM interns
            WHERE id = :id
        ");
        $chk->execute([':id' => $id]);
        $intern = $chk->fetch();
        if (!$intern) {
            jsonError('Student not found.', 404);
        }

        if (!empty($intern['first_domain_chosen_at']) && (int) $intern['secs_left'] <= 0) {
            $chosenDate = date('d M Y, h:i A', strtotime((string) $intern['first_domain_chosen_at']));
            jsonError(
                "Domain change locked! You first chose your domain on {$chosenDate}. You can only change your domain within 2 days (48 hours) of your first selection.",
                403
            );
        }

        $upd = $pdo->prepare("
            UPDATE interns
            SET requested_domain = :dom,
                domain_status = 'pending',
                domain_requested_at = NOW(),
                first_domain_chosen_at = COALESCE(first_domain_chosen_at, NOW())
            WHERE id = :id
        ");
        $upd->execute([':dom' => $domain, ':id' => $id]);

        $row = $pdo->prepare('SELECT * FROM interns WHERE id = :id');
        $row->execute([':id' => $id]);

        jsonResponse([
            'ok' => true,
            'message' => "Domain \"{$domain}\" requested. Waiting for Admin approval.",
            'intern' => $row->fetch(),
        ]);
    }

    public static function approveDomain(PDO $pdo, int $id): void
    {
        $body = getJsonBody();
        $action = strtolower(trim((string) ($body['action'] ?? 'approve')));

        $chk = $pdo->prepare('SELECT * FROM interns WHERE id = :id');
        $chk->execute([':id' => $id]);
        $intern = $chk->fetch();
        if (!$intern) {
            jsonError('Student not found.', 404);
        }

        if ($action === 'reject') {
            $pdo->prepare("UPDATE interns SET domain_status = 'rejected' WHERE id = :id")
                ->execute([':id' => $id]);
            $row = $pdo->prepare('SELECT * FROM interns WHERE id = :id');
            $row->execute([':id' => $id]);
            jsonResponse([
                'ok' => true,
                'message' => 'Domain request rejected. Student can pick another domain.',
                'intern' => $row->fetch(),
            ]);
        }

        $rawDomain = trim((string) ($body['domain'] ?? $intern['requested_domain'] ?? $intern['track'] ?? ''));
        if ($rawDomain === '') {
            jsonError('No domain specified or requested by student yet.', 422);
        }
        $domain = LevelGenerator::normalizeDomain($rawDomain);

        $pdo->beginTransaction();
        try {
            $upd = $pdo->prepare("
                UPDATE interns
                SET requested_domain = :dom,
                    track = :track,
                    domain_status = 'approved',
                    domain_approved_at = NOW(),
                    first_domain_chosen_at = COALESCE(first_domain_chosen_at, domain_requested_at, NOW())
                WHERE id = :id
            ");
            $upd->execute([':dom' => $domain, ':track' => $domain, ':id' => $id]);

            $provisioned = LevelGenerator::ensureDomainClassAndEnroll($pdo, $id, $domain);
            $pdo->commit();

            $row = $pdo->prepare('SELECT * FROM interns WHERE id = :id');
            $row->execute([':id' => $id]);

            jsonResponse([
                'ok' => true,
                'message' => "Approved \"{$domain}\" and unlocked 100 {$domain} coding levels for student.",
                'intern' => $row->fetch(),
                'class' => $provisioned['class'],
                'enrollment' => $provisioned['enrollment'],
            ]);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
