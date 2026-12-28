<?php

declare(strict_types=1);

class DashboardController
{
    public static function summary(PDO $pdo): void
    {
        $totals = $pdo->query("
            SELECT
                (SELECT COUNT(*) FROM interns) AS total_interns,
                (SELECT COUNT(*) FROM interns WHERE status = 'Cleared') AS cleared_interns,
                (SELECT COUNT(*) FROM escape_rooms WHERE is_active = 1) AS active_rooms,
                (SELECT COUNT(*) FROM escape_rooms) AS total_rooms,
                (SELECT COUNT(*) FROM intern_room_attempts) AS total_attempts,
                (SELECT COUNT(*) FROM intern_room_attempts WHERE status = 'Escaped') AS escaped_attempts,
                (SELECT COUNT(*) FROM intern_room_attempts WHERE status = 'In Progress') AS in_progress_attempts,
                (SELECT COUNT(*) FROM intern_room_attempts WHERE status = 'Locked Out') AS locked_out_attempts,
                (SELECT COALESCE(ROUND(AVG(elapsed_seconds)), 0) FROM intern_room_attempts WHERE status = 'Escaped') AS avg_escape_seconds,
                (SELECT COALESCE(SUM(hints_used), 0) FROM intern_room_attempts) AS total_hints_used,
                (SELECT COUNT(*) FROM classes WHERE is_active = 1) AS active_classes,
                (SELECT COUNT(*) FROM classes) AS total_classes,
                (SELECT COUNT(*) FROM student_class_enrollments) AS total_class_enrollments,
                (SELECT COUNT(*) FROM student_class_enrollments WHERE status = 'Completed') AS completed_100_students,
                (SELECT COUNT(*) FROM company_rewards) AS total_company_rewards,
                (SELECT COUNT(*) FROM company_rewards WHERE status = 'Dispatched') AS dispatched_rewards
        ")->fetch();

        $totalAttempts = (int) ($totals['total_attempts'] ?? 0);
        $escapedAttempts = (int) ($totals['escaped_attempts'] ?? 0);
        $escapeRate = $totalAttempts > 0 ? round(($escapedAttempts / $totalAttempts) * 100, 1) : 0.0;

        $trackBreakdown = $pdo->query("
            SELECT
                i.track,
                COUNT(DISTINCT i.id) AS intern_count,
                COUNT(a.id) AS attempt_count,
                SUM(CASE WHEN a.status = 'Escaped' THEN 1 ELSE 0 END) AS escaped_count,
                COALESCE(ROUND(AVG(NULLIF(a.score, 0))), 0) AS avg_score
            FROM interns i
            LEFT JOIN intern_room_attempts a ON a.intern_id = i.id
            GROUP BY i.track
            ORDER BY escaped_count DESC, intern_count DESC
        ")->fetchAll();

        $leaderboard = $pdo->query("
            SELECT
                i.id,
                i.intern_code,
                i.full_name,
                i.track,
                i.batch,
                i.avatar_color,
                i.status,
                COUNT(CASE WHEN a.status = 'Escaped' THEN 1 END) AS rooms_escaped,
                COALESCE(SUM(a.score), 0) AS total_score,
                COALESCE(MIN(CASE WHEN a.status = 'Escaped' THEN a.elapsed_seconds END), 0) AS best_time_seconds
            FROM interns i
            LEFT JOIN intern_room_attempts a ON a.intern_id = i.id
            GROUP BY i.id
            ORDER BY total_score DESC, rooms_escaped DESC, best_time_seconds ASC
            LIMIT 6
        ")->fetchAll();

        $recentActivity = $pdo->query("
            SELECT
                a.id AS attempt_id,
                a.status,
                a.current_stage,
                a.score,
                a.hints_used,
                a.elapsed_seconds,
                a.updated_at,
                i.full_name AS intern_name,
                i.intern_code,
                i.track,
                i.avatar_color,
                r.room_code,
                r.title AS room_title,
                (SELECT COUNT(*) FROM room_stages rs WHERE rs.room_id = r.id) AS total_stages
            FROM intern_room_attempts a
            INNER JOIN interns i ON i.id = a.intern_id
            INNER JOIN escape_rooms r ON r.id = a.room_id
            ORDER BY a.updated_at DESC
            LIMIT 8
        ")->fetchAll();

        $recentLevelActivity = $pdo->query("
            SELECT
                slp.id,
                slp.enrollment_id,
                e.intern_id,
                slp.level_number,
                slp.points_earned,
                slp.verified_by,
                slp.completed_at AS activity_at,
                COALESCE(sla.task_title, cl.title) AS title,
                COALESCE(sla.task_type, cl.challenge_type) AS challenge_type,
                i.full_name AS intern_name,
                c.class_code,
                c.title AS class_title,
                'completed' AS activity_type
            FROM student_level_progress slp
            INNER JOIN student_class_enrollments e ON e.id = slp.enrollment_id
            INNER JOIN interns i ON i.id = e.intern_id
            INNER JOIN classes c ON c.id = e.class_id
            INNER JOIN class_levels cl ON cl.id = slp.level_id
            LEFT JOIN student_level_assignments sla
                ON sla.enrollment_id = slp.enrollment_id AND sla.level_number = slp.level_number
            ORDER BY slp.level_number DESC, slp.completed_at DESC
            LIMIT 30
        ")->fetchAll();

        $recentAssignedTasks = $pdo->query("
            SELECT
                sla.id,
                sla.enrollment_id,
                e.intern_id,
                sla.level_number,
                sla.points AS points_earned,
                sla.assigned_by,
                sla.task_title AS title,
                sla.task_type AS challenge_type,
                sla.status,
                sla.assigned_at AS activity_at,
                i.full_name AS intern_name,
                c.class_code
            FROM student_level_assignments sla
            INNER JOIN student_class_enrollments e ON e.id = sla.enrollment_id
            INNER JOIN interns i ON i.id = e.intern_id
            INNER JOIN classes c ON c.id = sla.class_id
            WHERE sla.status = 'Assigned'
            ORDER BY sla.assigned_at DESC, sla.id DESC
            LIMIT 20
        ")->fetchAll();

        $periodRankings = $pdo->query("
            SELECT
                i.id AS intern_id,
                COALESCE((
                    SELECT SUM(slp.points_earned)
                    FROM student_level_progress slp
                    INNER JOIN student_class_enrollments sce ON sce.id = slp.enrollment_id
                    WHERE sce.intern_id = i.id AND slp.completed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
                ), 0) +
                COALESCE((
                    SELECT SUM(a.score)
                    FROM intern_room_attempts a
                    WHERE a.intern_id = i.id AND a.updated_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
                ), 0) AS weekly_xp,
                COALESCE((
                    SELECT SUM(slp.points_earned)
                    FROM student_level_progress slp
                    INNER JOIN student_class_enrollments sce ON sce.id = slp.enrollment_id
                    WHERE sce.intern_id = i.id AND slp.completed_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                ), 0) +
                COALESCE((
                    SELECT SUM(a.score)
                    FROM intern_room_attempts a
                    WHERE a.intern_id = i.id AND a.updated_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                ), 0) AS monthly_xp,
                COALESCE((
                    SELECT COUNT(*)
                    FROM student_level_progress slp
                    INNER JOIN student_class_enrollments sce ON sce.id = slp.enrollment_id
                    WHERE sce.intern_id = i.id AND slp.completed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
                ), 0) AS weekly_levels,
                COALESCE((
                    SELECT COUNT(*)
                    FROM student_level_progress slp
                    INNER JOIN student_class_enrollments sce ON sce.id = slp.enrollment_id
                    WHERE sce.intern_id = i.id AND slp.completed_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                ), 0) AS monthly_levels,
                COALESCE((
                    SELECT COUNT(*)
                    FROM student_level_progress slp
                    INNER JOIN student_class_enrollments sce ON sce.id = slp.enrollment_id
                    WHERE sce.intern_id = i.id AND DATE(slp.completed_at) = CURDATE()
                ), 0) AS today_levels
            FROM interns i
        ")->fetchAll();

        jsonResponse([
            'ok' => true,
            'kpis' => [
                'total_interns' => (int) $totals['total_interns'],
                'cleared_interns' => (int) $totals['cleared_interns'],
                'active_rooms' => (int) $totals['active_rooms'],
                'total_rooms' => (int) $totals['total_rooms'],
                'total_attempts' => $totalAttempts,
                'escaped_attempts' => $escapedAttempts,
                'in_progress_attempts' => (int) $totals['in_progress_attempts'],
                'locked_out_attempts' => (int) $totals['locked_out_attempts'],
                'escape_rate' => $escapeRate,
                'avg_escape_seconds' => (int) $totals['avg_escape_seconds'],
                'total_hints_used' => (int) $totals['total_hints_used'],
                'active_classes' => (int) $totals['active_classes'],
                'total_classes' => (int) $totals['total_classes'],
                'total_class_enrollments' => (int) $totals['total_class_enrollments'],
                'completed_100_students' => (int) $totals['completed_100_students'],
                'total_company_rewards' => (int) $totals['total_company_rewards'],
                'dispatched_rewards' => (int) $totals['dispatched_rewards'],
            ],
            'track_breakdown' => $trackBreakdown,
            'leaderboard' => $leaderboard,
            'period_rankings' => $periodRankings,
            'recent_activity' => $recentActivity,
            'recent_level_activity' => $recentLevelActivity,
            'recent_assigned_tasks' => $recentAssignedTasks,
        ]);
    }
}
