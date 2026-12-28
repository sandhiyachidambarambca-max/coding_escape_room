<?php

declare(strict_types=1);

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
        requireFields($body, ['full_name', 'email', 'college', 'track', 'mentor_name', 'batch']);

        $palette = ['#10b981', '#06b6d4', '#8b5cf6', '#f59e0b', '#ec4899', '#3b82f6', '#14b8a6'];
        $color = $body['avatar_color'] ?? $palette[array_rand($palette)];

        $nextNum = (int) $pdo->query('SELECT COALESCE(MAX(id), 0) + 1 FROM interns')->fetchColumn();
        $code = trim((string) ($body['intern_code'] ?? ''));
        if ($code === '') {
            $code = sprintf('INT-2026-%02d', $nextNum);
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
                ':track' => trim((string) $body['track']),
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
}
